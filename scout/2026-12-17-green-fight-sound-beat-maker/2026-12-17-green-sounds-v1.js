/* 2026-12-17-green-sounds-v1.js
   GREEN PHONE EDIT: game and music sounds made live with Web Audio. No audio files, no outside packs.

   Use it in any game:
     <script src="2026-12-17-green-sounds-v1.js"></script>
     const ctx = new AudioContext();            // create or resume inside a tap
     GreenSounds.play(ctx, "punch");
     GreenSounds.play(ctx, "kick", { pitch: -3, vol: 0.8, when: ctx.currentTime + 0.1, dest: someNode });

   pitch is in semitones, vol is 0 to 1, when is AudioContext time.
   vary is how much each hit drifts in pitch so repeats do not sound copied, 0 turns it off.
   GreenSounds.names lists every sound, GreenSounds.list gives names with labels and notes. */
(function (root) {
"use strict";

const noises = new WeakMap(), curves = {};
function noise(ctx) {
  let b = noises.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(ctx, b);
  }
  return b;
}
function curve(k) {
  if (!curves[k]) {
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * k) / Math.tanh(k);
    curves[k] = c;
  }
  return curves[k];
}
/* fast attack, then a fall to silence */
function env(ctx, t, peak, attack, decay) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(peak * 0.03, t + attack + decay * 0.75);
  g.gain.linearRampToValueAtTime(0, t + attack + decay);
  return g;
}
/* a tone that can slide from f0 to f1 */
function tone(v, o) {
  const t = v.t + (o.at || 0), c = v.ctx, a = o.a || 0.001, os = c.createOscillator();
  os.type = o.type || "sine";
  os.frequency.setValueAtTime(o.f0 * v.r, t);
  if (o.f1) os.frequency.exponentialRampToValueAtTime(o.f1 * v.r, t + (o.slide || o.d));
  const g = env(c, t, o.g, a, o.d);
  let n = os;
  if (o.lp) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp * v.r; n.connect(f); n = f; }
  n.connect(g); g.connect(v.out);
  os.start(t); os.stop(t + a + o.d + 0.03); v.last(os, t + a + o.d);
}
/* filtered noise, the filter can slide too */
function hiss(v, o) {
  const t = v.t + (o.at || 0), c = v.ctx, a = o.a || 0.001, s = c.createBufferSource(), f = c.createBiquadFilter();
  s.buffer = noise(c); s.loop = true;
  f.type = o.kind || "bandpass"; f.Q.value = o.q || 0.8;
  f.frequency.setValueAtTime(o.f0 * v.r, t);
  if (o.peakF) f.frequency.exponentialRampToValueAtTime(o.peakF * v.r, t + a);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1 * v.r, t + a + o.d);
  const g = env(c, t, o.g, a, o.d);
  s.connect(f); f.connect(g); g.connect(v.out);
  s.start(t, Math.random() * 1.5); s.stop(t + a + o.d + 0.03); v.last(s, t + a + o.d);
}

/* note is the MIDI note the sound stands for when it is sent to other music apps */
const SOUNDS = {
  "punch":       { label: "Punch",      note: 40, drive: 1.5, make: v => { hiss(v, { f0: 1900, f1: 500, d: 0.06, g: 1.5, q: 0.7 }); tone(v, { f0: 210, f1: 62, slide: 0.08, d: 0.16, g: 0.95 }); hiss(v, { kind: "lowpass", f0: 700, f1: 160, d: 0.11, g: 1.1 }); } },
  "punch-heavy": { label: "Big punch",  note: 41, drive: 2.4, make: v => { hiss(v, { f0: 1300, f1: 260, d: 0.09, g: 1.6, q: 0.6 }); tone(v, { f0: 160, f1: 38, slide: 0.13, d: 0.36, g: 1 }); hiss(v, { f0: 2600, d: 0.025, g: 0.9, at: 0.012 }); } },
  "kick":        { label: "Kick hit",   note: 43, drive: 1.5, make: v => { hiss(v, { kind: "highpass", f0: 2400, d: 0.018, g: 0.6 }); tone(v, { f0: 140, f1: 48, slide: 0.1, d: 0.24, g: 1 }); hiss(v, { kind: "lowpass", f0: 420, f1: 110, d: 0.15, g: 1.3 }); } },
  "roundhouse":  { label: "Roundhouse", note: 45, drive: 1.8, lead: 0.13, make: v => { hiss(v, { f0: 420, peakF: 2300, a: 0.11, d: 0.05, g: 0.75, q: 1.4 }); hiss(v, { f0: 1500, f1: 320, d: 0.09, g: 1.6, at: 0.13 }); tone(v, { f0: 170, f1: 44, slide: 0.11, d: 0.28, g: 1, at: 0.13 }); } },
  "slap":        { label: "Slap",       note: 39, make: v => { hiss(v, { f0: 2500, f1: 1300, d: 0.05, g: 2.2, q: 0.9 }); hiss(v, { f0: 1100, d: 0.09, g: 0.8, at: 0.006 }); } },
  "block":       { label: "Block",      note: 37, make: v => { tone(v, { type: "triangle", f0: 410, f1: 330, d: 0.12, g: 0.6 }); tone(v, { type: "square", f0: 873, d: 0.05, g: 0.2, lp: 3000 }); hiss(v, { f0: 1700, d: 0.03, g: 1.1 }); } },
  "body-fall":   { label: "Body fall",  note: 47, make: v => { tone(v, { f0: 105, f1: 40, slide: 0.12, d: 0.28, g: 0.95 }); hiss(v, { kind: "lowpass", f0: 560, f1: 120, d: 0.2, g: 1.2 }); tone(v, { f0: 90, f1: 42, d: 0.16, g: 0.5, at: 0.13 }); hiss(v, { kind: "lowpass", f0: 420, f1: 120, d: 0.12, g: 0.7, at: 0.13 }); } },
  "whoosh":      { label: "Whoosh",     note: 44, lead: 0.13, make: v => { hiss(v, { f0: 320, peakF: 1900, f1: 420, a: 0.13, d: 0.2, g: 1.5, q: 1.5 }); } },
  "bass-drum":   { label: "Bass drum",  note: 36, drive: 1.6, make: v => { tone(v, { f0: 190, f1: 46, slide: 0.07, d: 0.42, g: 1 }); hiss(v, { kind: "highpass", f0: 3000, d: 0.008, g: 0.35 }); } },
  "snare":       { label: "Snare",      note: 38, drive: 1.3, make: v => { tone(v, { type: "triangle", f0: 235, f1: 170, slide: 0.05, d: 0.11, g: 0.6 }); hiss(v, { kind: "highpass", f0: 1500, d: 0.17, g: 0.7 }); } },
  "hat":         { label: "Hat",        note: 42, make: v => { hiss(v, { kind: "highpass", f0: 7600, d: 0.045, g: 0.6 }); } },
  "open-hat":    { label: "Open hat",   note: 46, make: v => { hiss(v, { kind: "highpass", f0: 6800, d: 0.3, g: 0.5 }); } },
  "sub-drop":    { label: "Sub drop",   note: 35, drive: 1.5, make: v => { tone(v, { f0: 95, f1: 30, slide: 0.8, d: 1, a: 0.004, g: 1 }); } },
  "explosion":   { label: "Explosion",  note: 49, drive: 2, make: v => { hiss(v, { kind: "lowpass", f0: 3200, f1: 90, d: 1.1, g: 1.4 }); tone(v, { f0: 85, f1: 28, slide: 0.5, d: 0.75, g: 0.9 }); hiss(v, { kind: "highpass", f0: 2000, d: 0.05, g: 0.6 }); } },
  "laser":       { label: "Laser",      note: 60, level: 1.1, make: v => { tone(v, { type: "sawtooth", f0: 1500, f1: 130, d: 0.2, g: 0.45, lp: 4200 }); } },
  "power-up":    { label: "Power up",   note: 72, level: 1.3, make: v => { [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(v, { type: "square", f0: f, d: 0.11, g: 0.26, lp: 3800, at: i * 0.055 })); } }
};

function play(ctx, name, o) {
  const s = SOUNDS[name]; o = o || {};
  if (!s) return null;
  const vary = o.vary === undefined ? 0.25 : +o.vary;
  const out = ctx.createGain(), gain = ctx.createGain();
  const v = {
    ctx: ctx, out: out, t: Math.max(ctx.currentTime, o.when || 0), end: 0, node: null,
    r: Math.pow(2, ((+o.pitch || 0) + (Math.random() * 2 - 1) * vary) / 12),
    last: function (n, at) { if (at > v.end) { v.end = at; v.node = n; } }
  };
  if (s.drive) { const w = ctx.createWaveShaper(); w.curve = curve(s.drive); out.connect(w); w.connect(gain); } else out.connect(gain);
  gain.gain.value = Math.max(0, Math.min(1, o.vol === undefined ? 1 : +o.vol)) * (s.level || 0.7);
  gain.connect(o.dest || ctx.destination);
  s.make(v);
  v.node.onended = function () { gain.disconnect(); };
  return { end: v.end };
}

root.GreenSounds = {
  version: 1,
  names: Object.keys(SOUNDS),
  list: Object.keys(SOUNDS).map(k => ({ name: k, label: SOUNDS[k].label, note: SOUNDS[k].note, lead: SOUNDS[k].lead || 0 })),
  play: play
};
})(typeof window !== "undefined" ? window : globalThis);
