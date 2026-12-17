// G.711 µ-law mono, 16 kHz. 400 ms packets.
class Voice extends AudioWorkletProcessor {
  constructor() {
    super();
    this.packet = new Uint8Array(6400);
    this.i = 0;
    this.port.onmessage = () => {
      if (this.i) this.port.postMessage(this.packet.slice(0, this.i));
      this.i = 0;
      this.closed = true;
      this.port.postMessage(null);
    };
  }
  process(inputs) {
    if (this.closed) return false;
    for (const sample of inputs[0]?.[0] || []) {
      let x = Math.min(32635, Math.round(Math.abs(sample) * 32768)) + 132;
      let e = 31 - Math.clz32(x) - 7;
      this.packet[this.i++] = ~(
        (sample < 0 ? 128 : 0) |
        (e << 4) |
        ((x >> (e + 3)) & 15)
      );
      if (this.i === this.packet.length) {
        this.port.postMessage(this.packet);
        this.i = 0;
      }
    }
    return true;
  }
}
registerProcessor("voice", Voice);
