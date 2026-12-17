const clients = new Set();
function stream(req, res) {
  res.set({ "Content-Type": "text/event-stream", "X-Accel-Buffering": "no" });
  res.write("retry: 10000\n\n");
  clients.add(res);
  const timer = setInterval(() => res.write(": keepalive\n\n"), 25000);
  res.on("close", () => {
    clearInterval(timer);
    clients.delete(res);
  });
}
// Public invalidations only. Clients re-read data under their own permissions.
function emit(topic) {
  for (const client of clients)
    client.write("data: " + JSON.stringify({ topic }) + "\n\n");
}
module.exports = { stream, emit };
