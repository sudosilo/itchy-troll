/* 2026-12-17-green-sounds-v2.js
   GREEN PHONE EDIT: v2 adds a weapons bank and an action bank, 48 sounds in all. Every v1 name still works.
   GREEN PHONE EDIT: game and music sounds made live with Web Audio. No audio files, no outside packs.

   Use it in any game:
     <script src="2026-12-17-green-sounds-v2.js"></script>
     const ctx = new AudioContext();            // create or resume inside a tap
     GreenSounds.play(ctx, "punch");
     GreenSounds.play(ctx, "kick", { pitch: -3, vol: 0.8, when: ctx.currentTime + 0.1, dest: someNode });

   pitch is in semitones, vol is 0 to 1, when is AudioContext time.
   stretch spreads out or squeezes the hits inside a sound like the machine gun, 1 is normal.
   vary is how much each hit drifts in pitch so repeats do not sound copied, 0 turns it off.
   GreenSounds.names lists every sound, GreenSounds.list gives names with labels, banks and notes. */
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
  const t = v.t + (o.at || 0) * v.k, c = v.ctx, a = o.a || 0.001, os = c.createOscillator();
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
  const t = v.t + (o.at || 0) * v.k, c = v.ctx, a = o.a || 0.001, s = c.createBufferSource(), f = c.createBiquadFilter();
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

/* struck metal: a stack of partials that do not line up like a musical note */
function metal(v, f, d, g, at, parts) {
  (parts || [1, 1.48, 2.09, 2.76, 3.83]).forEach((m, i) => tone(v, { type: i % 2 ? "sine" : "triangle", f0: f * m, d: d / (1 + i * 0.45), g: g / (1 + i * 0.5), at: at || 0 }));
}
/* a short voice: a buzzing tone through two mouth shapes */
function voice(v, o) {
  const c = v.ctx, t = v.t + (o.at || 0) * v.k, os = c.createOscillator(), g = env(c, t, o.g, 0.018, o.d);
  os.type = "sawtooth"; os.frequency.setValueAtTime(o.f0 * v.r, t); os.frequency.exponentialRampToValueAtTime(o.f1 * v.r, t + o.d);
  o.mouth.forEach(m => { const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(m[0], t); f.frequency.exponentialRampToValueAtTime(m[1], t + o.d); f.Q.value = 5; os.connect(f); f.connect(g); });
  g.connect(v.out); os.start(t); os.stop(t + o.d + 0.05); v.last(os, t + o.d);
}
function shot(v, at, g) { hiss(v, { kind: "highpass", f0: 1800, d: 0.03, g: 1.2 * g, at: at }); hiss(v, { kind: "lowpass", f0: 3800, f1: 260, d: 0.2, g: 1.3 * g, at: at }); tone(v, { f0: 190, f1: 48, slide: 0.06, d: 0.13, g: 0.9 * g, at: at }); }
function clicks(v, list) { list.forEach(c => { hiss(v, { f0: c[1], d: c[2] || 0.02, g: c[3] || 1, q: 2.2, at: c[0] }); tone(v, { type: "square", f0: c[1] * 0.5, d: 0.015, g: 0.18, lp: 4000, at: c[0] }); }); }
function shards(v, n, from, span, lo, hi, g) { for (let i = 0; i < n; i++) { const f = lo * Math.pow(hi / lo, Math.random()); tone(v, { f0: f, d: 0.05 + Math.random() * 0.13, g: g * (1 - i / n * 0.7), at: from + span * i / n + Math.random() * 0.02 }); } }

const WEAPONS = {
  "sword-swing":  { label: "Sword swing", level: 1.4, lead: 0.1, make: v => { hiss(v, { f0: 900, peakF: 4200, f1: 1500, a: 0.1, d: 0.12, g: 1.3, q: 2.6 }); } },
  "sword-clash":  { label: "Sword clash", drive: 1.6, make: v => { metal(v, 1180, 0.7, 0.3); metal(v, 1430, 0.5, 0.2, 0.004); hiss(v, { kind: "highpass", f0: 4200, d: 0.05, g: 0.9 }); } },
  "sword-draw":   { label: "Sword draw", level: 1.2, lead: 0.22, make: v => { hiss(v, { f0: 2200, peakF: 6200, a: 0.22, d: 0.09, g: 1, q: 3 }); metal(v, 2100, 0.6, 0.14, 0.2); } },
  "stab":         { label: "Stab", make: v => { hiss(v, { f0: 3600, f1: 900, d: 0.045, g: 1.4, q: 1.2 }); hiss(v, { kind: "lowpass", f0: 950, f1: 220, d: 0.13, g: 1.4, at: 0.025 }); tone(v, { f0: 150, f1: 65, d: 0.1, g: 0.6, at: 0.025 }); } },
  "arrow":        { label: "Arrow", lead: 0.17, make: v => { tone(v, { type: "triangle", f0: 180, f1: 120, d: 0.08, g: 0.45 }); hiss(v, { f0: 1500, peakF: 3400, a: 0.14, d: 0.04, g: 0.7, q: 3 }); hiss(v, { f0: 1200, d: 0.04, g: 1.4, at: 0.17 }); tone(v, { type: "triangle", f0: 270, f1: 190, d: 0.14, g: 0.7, at: 0.17 }); } },
  "whip":         { label: "Whip crack", drive: 1.4, lead: 0.12, make: v => { hiss(v, { f0: 600, peakF: 3000, a: 0.11, d: 0.02, g: 0.5, q: 2 }); hiss(v, { kind: "highpass", f0: 2300, d: 0.045, g: 1.6, at: 0.12 }); tone(v, { f0: 2600, f1: 500, d: 0.03, g: 0.5, at: 0.12 }); } },
  "hammer":       { label: "Hammer", drive: 1.6, make: v => { metal(v, 520, 0.4, 0.34); tone(v, { f0: 130, f1: 55, d: 0.2, g: 0.9 }); hiss(v, { f0: 2400, d: 0.03, g: 1.1 }); } },
  "shield":       { label: "Shield", make: v => { metal(v, 310, 0.32, 0.36, 0, [1, 1.34, 1.93, 2.7]); hiss(v, { f0: 1300, d: 0.05, g: 1.1 }); } },
  "gunshot":      { label: "Gunshot", drive: 2.2, make: v => { shot(v, 0, 1); hiss(v, { kind: "lowpass", f0: 900, f1: 180, d: 0.45, g: 0.35, at: 0.04 }); } },
  "shotgun":      { label: "Shotgun", drive: 2.6, make: v => { hiss(v, { kind: "lowpass", f0: 5200, f1: 170, d: 0.42, g: 1.6 }); tone(v, { f0: 140, f1: 34, slide: 0.12, d: 0.3, g: 1 }); clicks(v, [[0.5, 1500, 0.03, 0.5], [0.62, 2100, 0.03, 0.5]]); } },
  "machine-gun":  { label: "Machine gun", drive: 2, make: v => { for (let i = 0; i < 5; i++) shot(v, i * 0.075, 0.85); } },
  "reload":       { label: "Reload", level: 1.5, make: v => { clicks(v, [[0, 1700, 0.03, 1.1], [0.13, 1100, 0.04, 1], [0.3, 2300, 0.03, 1.2], [0.37, 1500, 0.04, 1.3]]); } },
  "ricochet":     { label: "Ricochet", make: v => { hiss(v, { kind: "highpass", f0: 3000, d: 0.03, g: 0.8 }); tone(v, { type: "triangle", f0: 2900, f1: 700, d: 0.42, g: 0.5, at: 0.01 }); tone(v, { f0: 3080, f1: 760, d: 0.36, g: 0.25, at: 0.01 }); } },
  "rocket":       { label: "Rocket", drive: 1.5, make: v => { hiss(v, { kind: "lowpass", f0: 500, peakF: 3200, f1: 350, a: 0.12, d: 0.85, g: 1.3 }); tone(v, { type: "sawtooth", f0: 75, f1: 150, d: 0.7, a: 0.05, g: 0.35, lp: 600 }); } },
  "cannon":       { label: "Cannon", drive: 2.4, make: v => { hiss(v, { kind: "lowpass", f0: 1800, f1: 70, d: 0.9, g: 1.5 }); tone(v, { f0: 120, f1: 26, slide: 0.25, d: 0.7, g: 1 }); hiss(v, { f0: 1500, d: 0.03, g: 1 }); } },
  "plasma":       { label: "Plasma", level: 0.9, make: v => { tone(v, { type: "square", f0: 950, f1: 75, d: 0.3, g: 0.35, lp: 2600 }); tone(v, { type: "sawtooth", f0: 1430, f1: 110, d: 0.24, g: 0.3, lp: 3200 }); hiss(v, { f0: 2500, f1: 400, d: 0.18, g: 0.6 }); } }
};
const ACTION = {
  "jump":        { label: "Jump", level: 1.3, make: v => { tone(v, { type: "square", f0: 210, f1: 620, d: 0.17, g: 0.4, lp: 2600 }); hiss(v, { f0: 900, f1: 1800, d: 0.07, g: 0.4 }); } },
  "land":        { label: "Land", make: v => { tone(v, { f0: 125, f1: 50, d: 0.14, g: 1 }); hiss(v, { kind: "lowpass", f0: 900, f1: 200, d: 0.12, g: 1 }); } },
  "dash":        { label: "Dash", lead: 0.05, make: v => { hiss(v, { f0: 700, peakF: 3000, f1: 900, a: 0.05, d: 0.17, g: 1.5, q: 1.3 }); tone(v, { f0: 240, f1: 480, d: 0.12, g: 0.25 }); } },
  "footstep":    { label: "Footstep", make: v => { tone(v, { f0: 110, f1: 60, d: 0.06, g: 0.7 }); hiss(v, { f0: 950, f1: 500, d: 0.05, g: 1 }); hiss(v, { f0: 2100, d: 0.04, g: 0.6, at: 0.055 }); } },
  "skid":        { label: "Tire skid", level: 2, make: v => { hiss(v, { f0: 1500, f1: 1050, a: 0.03, d: 0.6, g: 1.5, q: 9 }); hiss(v, { f0: 2350, f1: 1700, a: 0.03, d: 0.5, g: 1, q: 12 }); tone(v, { type: "sawtooth", f0: 780, f1: 610, a: 0.03, d: 0.5, g: 0.16, lp: 2600 }); } },
  "glass":       { label: "Glass break", drive: 1.5, make: v => { hiss(v, { kind: "highpass", f0: 3600, d: 0.09, g: 1.2 }); shards(v, 16, 0.01, 0.45, 2200, 7200, 0.3); hiss(v, { kind: "highpass", f0: 5500, d: 0.4, g: 0.25, at: 0.03 }); } },
  "wood-smash":  { label: "Wood smash", drive: 1.6, make: v => { [0, 0.028, 0.07, 0.13].forEach((a, i) => { hiss(v, { f0: 1500 - i * 230, d: 0.05, g: 1.4 - i * 0.25, q: 1.6, at: a }); tone(v, { type: "triangle", f0: 330 - i * 45, f1: 190 - i * 20, d: 0.07, g: 0.6 - i * 0.1, at: a }); }); tone(v, { f0: 120, f1: 50, d: 0.16, g: 0.7 }); } },
  "metal-crash": { label: "Metal crash", drive: 1.7, make: v => { metal(v, 240, 0.9, 0.3); metal(v, 377, 0.7, 0.24, 0.03); hiss(v, { f0: 2600, f1: 1200, d: 0.5, g: 0.9, q: 0.5 }); tone(v, { f0: 110, f1: 40, d: 0.25, g: 0.8 }); } },
  "bone-crack":  { label: "Bone crack", make: v => { [0, 0.02, 0.052].forEach((a, i) => { hiss(v, { f0: 2700 - i * 600, d: 0.018, g: 1.8, q: 2, at: a }); tone(v, { type: "triangle", f0: 720 - i * 140, f1: 300, d: 0.022, g: 0.6, at: a }); }); hiss(v, { kind: "lowpass", f0: 600, f1: 200, d: 0.08, g: 0.8, at: 0.05 }); } },
  "splat":       { label: "Splat", drive: 1.3, make: v => { hiss(v, { kind: "lowpass", f0: 1700, f1: 260, d: 0.14, g: 1.6, q: 5 }); tone(v, { f0: 320, f1: 90, d: 0.1, g: 0.6 }); [0.07, 0.12, 0.19].forEach(a => tone(v, { f0: 420 + Math.random() * 350, f1: 900, d: 0.035, g: 0.25, at: a })); } },
  "zap":         { label: "Electric zap", make: v => { for (let i = 0; i < 9; i++) hiss(v, { f0: 1800 + Math.random() * 3200, d: 0.02 + Math.random() * 0.025, g: 1.2, q: 1.5, at: i * 0.033 + Math.random() * 0.012 }); tone(v, { type: "sawtooth", f0: 118, f1: 104, d: 0.32, g: 0.4, lp: 2400 }); } },
  "fire":        { label: "Fire burst", drive: 1.4, lead: 0.07, make: v => { hiss(v, { kind: "lowpass", f0: 350, peakF: 2400, f1: 240, a: 0.07, d: 0.6, g: 1.5 }); for (let i = 0; i < 7; i++) hiss(v, { f0: 3000 + Math.random() * 2000, d: 0.012, g: 0.6, q: 2, at: 0.12 + i * 0.06 + Math.random() * 0.03 }); } },
  "thunder":     { label: "Thunder", drive: 1.9, make: v => { hiss(v, { kind: "highpass", f0: 1400, d: 0.08, g: 1 }); hiss(v, { kind: "lowpass", f0: 1100, f1: 90, d: 0.8, g: 1.5 }); hiss(v, { kind: "lowpass", f0: 280, f1: 60, a: 0.12, d: 1.2, g: 1.5, at: 0.3 }); } },
  "grunt":       { label: "Grunt", level: 1.2, make: v => { voice(v, { f0: 165, f1: 88, d: 0.2, g: 1.5, mouth: [[680, 430], [1250, 900]] }); hiss(v, { f0: 1400, f1: 700, d: 0.1, g: 0.3 }); } },
  "ring-bell":   { label: "Ring bell", make: v => { metal(v, 860, 1.3, 0.42, 0, [1, 2.01, 2.74, 5.2]); hiss(v, { f0: 3500, d: 0.015, g: 0.7 }); } },
  "heartbeat":   { label: "Heartbeat", level: 0.9, make: v => { tone(v, { f0: 78, f1: 44, d: 0.15, g: 1 }); tone(v, { f0: 68, f1: 40, d: 0.19, g: 0.75, at: 0.2 }); hiss(v, { kind: "lowpass", f0: 180, d: 0.05, g: 0.6 }); } }
};
Object.keys(SOUNDS).forEach(k => { SOUNDS[k].bank = "Fight"; });
Object.keys(WEAPONS).forEach((k, i) => { SOUNDS[k] = Object.assign(WEAPONS[k], { bank: "Weapons", note: 73 + i }); });
Object.keys(ACTION).forEach((k, i) => { SOUNDS[k] = Object.assign(ACTION[k], { bank: "Action", note: 89 + i }); });

/* GREEN PHONE EDIT: seconds inside a sound that should fill one step, so its own hits land on the beat */
const GRID = { "machine-gun": 0.075, "heartbeat": 0.1, "power-up": 0.11, "zap": 0.066, "shotgun": 0.0833, "reload": 0.0925 };

function play(ctx, name, o) {
  const s = SOUNDS[name]; o = o || {};
  if (!s) return null;
  const vary = o.vary === undefined ? 0.25 : +o.vary;
  const out = ctx.createGain(), gain = ctx.createGain();
  const v = {
    ctx: ctx, out: out, k: +o.stretch || 1, t: Math.max(ctx.currentTime, o.when || 0), end: 0, node: null,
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
  version: 2,
  names: Object.keys(SOUNDS),
  list: Object.keys(SOUNDS).map(k => ({ name: k, label: SOUNDS[k].label, bank: SOUNDS[k].bank, note: SOUNDS[k].note, lead: SOUNDS[k].lead || 0, grid: GRID[k] || 0 })),
  play: play
};
})(typeof window !== "undefined" ? window : globalThis);
