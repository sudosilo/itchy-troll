// GREEN PHONE EDIT: WebAudio sounds. Browsers only allow sound after a tap, so every call is safe to ignore on failure.
let ctx = null;
export function ac() {
  try {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch (e) { return null; }
}
export let muted = false;
export const setMuted = m => { muted = m; };

export function tone(freq, dur = 0.12, type = "square", vol = 0.04, when = 0, freq2) {
  const c = ac(); if (!c || muted) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (freq2) o.frequency.linearRampToValueAtTime(freq2, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export function noise(dur = 0.4, vol = 0.03, when = 0, lo = 800, hi = 3000) {
  const c = ac(); if (!c || muted) return;
  const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b;
  const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = (lo + hi) / 2; f.Q.value = 0.8;
  const g = c.createGain(); const t0 = c.currentTime + when;
  g.gain.setValueAtTime(vol, t0); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0);
}
export function chime() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.35, "triangle", 0.06, i * 0.16)); }
export function ding() { tone(880, 0.25, "triangle", 0.06); tone(1320, 0.3, "triangle", 0.04, 0.08); }
export function errorSound() { tone(220, 0.18, "square", 0.05); tone(165, 0.3, "square", 0.05, 0.18); }
export function click() { tone(1200, 0.02, "square", 0.015); }
export function tada() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, "triangle", 0.06, i * 0.09)); tone(1047, 0.7, "triangle", 0.06, 0.4); }
export function shutdownChime() { [784, 659, 523, 392].forEach((f, i) => tone(f, 0.3, "triangle", 0.05, i * 0.2)); }

const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336] };
// the full handshake, about 9 seconds. returns total length in ms.
export function dialup() {
  const digits = "5551987".split("");
  tone(350, 0.6, "sine", 0.04); tone(440, 0.6, "sine", 0.04);              // dial tone
  digits.forEach((d, i) => { const [a, b] = DTMF[d]; tone(a, 0.09, "sine", 0.04, 0.7 + i * 0.14); tone(b, 0.09, "sine", 0.04, 0.7 + i * 0.14); });
  tone(440, 0.8, "sine", 0.035, 2.0); tone(480, 0.8, "sine", 0.035, 2.0);   // ring
  tone(2100, 0.7, "sine", 0.05, 3.4);                                        // answer tone
  tone(1200, 0.12, "square", 0.025, 4.2); tone(2400, 0.12, "square", 0.025, 4.34);
  for (let i = 0; i < 14; i++) tone(900 + Math.random() * 1800, 0.12, i % 2 ? "sawtooth" : "square", 0.03, 4.6 + i * 0.12, 600 + Math.random() * 2400);
  noise(2.4, 0.05, 6.2, 400, 3200);
  for (let i = 0; i < 8; i++) tone(1500 + Math.random() * 1500, 0.2, "sawtooth", 0.02, 6.4 + i * 0.2, 2400);
  return 8800;
}
