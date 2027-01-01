// ORANGE PHONE EDIT
class Rec extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Int16Array(24000); this.n = 0; this.on = false; this.peak = 0; this.tick = 0;
    this.port.onmessage = e => {
      if (e.data === 'start') { this.n = 0; this.on = true; }
      if (e.data === 'stop') { this.flush(); this.on = false; this.port.postMessage({ done: true }); }
    };
  }
  flush() {
    if (!this.n) return;
    const c = this.buf.slice(0, this.n); this.n = 0;
    this.port.postMessage({ pcm: c.buffer }, [c.buffer]);
  }
  process(inputs) {
    const ch = inputs[0], a = ch && ch[0], len = a ? a.length : 128;
    for (let i = 0; i < len; i++) {
      let v = a ? a[i] : 0;
      const m = Math.abs(v); if (m > this.peak) this.peak = m;
      if (this.on) {
        v = Math.max(-1, Math.min(1, v));
        this.buf[this.n++] = Math.round(v * 32767);
        if (this.n === this.buf.length) this.flush();
      }
    }
    if (++this.tick % 40 === 0) { this.port.postMessage({ level: this.peak }); this.peak = 0; }
    return true;
  }
}
registerProcessor('rec', Rec);
