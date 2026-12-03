async function churchRequest(url, method = "GET", body) {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": body instanceof Blob ? "audio/webm" : "application/json" },
    body: body === undefined || body instanceof Blob ? body : JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "La requête a échoué.");
    error.status = response.status;
    throw error;
  }
  return result;
}
