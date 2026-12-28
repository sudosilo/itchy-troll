// GREEN PHONE EDIT: High Energy controls v6. Adds microphone sampling and tilt. Six live layers with their own level, filter and dirt, eighteen knobs, twelve hold buttons, storm pad, pad recording, scenes, undo, sound recording and the Stompbox band.
"use strict";
{
const $ = id => document.getElementById(id), el = (t, txt, on) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (on) e.onclick = on; return e; };
const clip = (v, a, b) => Math.min(b, Math.max(a, v)), pick = a => a[Math.floor(Math.random() * a.length)], press = (b, on) => b.setAttribute("aria-pressed", !!on);
const DEFAULT = { kick: "9.9.......9.....", snare: "....9.......9...", hat: "8.6.8.6.8.6.8.6.", perc: "...6..6....6..6.", bass: "9.....9...9.....", lead: "9.....7.....7...", texture: "9..............." };
const COLORS = ["#ff4a1c", "#ffe500", "#ffffff", "#1f35ff", "#ff9a3c", "#7fd3ff"];
let loop = null, name = "", live = null, next = null, ac = null, playing = false, job = 0, pass = 0, bar = 0, bucket = "drums", N = null, tune, when = "bar";
let bend = { hit: null, job: "snare", steps: "", pitch: 0, stretch: 1, crush: 0, drive: 0, length: 4, reverse: false, volume: 1 }, edit = -1, db = null, sample = null, kept = [], busy = false;
const tilt = { on: false, pick: false, map: {}, zero: null, now: null, shake: 0, seen: 0 };
const strips = Volt.LAYERS.map(n => ({ n, on: true, solo: false, lock: false, level: 1, tone: 0, dirt: 0, src: 0, amp: 0 })); let key = 0;
const band = { on: false, state: null, seat: 0, count: 1, split: false, go: false, was: false };
const say = m => { $("now").textContent = m; $("now2").textContent = m; }, fail = (m, e) => { console.error(e); say(m); };

/* sound out: six layers into one glue stage, then the knobs. No echo and no reverb anywhere in this chain */
const VOWEL = [[730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240]];
function audio() {
  if (!ac) {
    ac = new AudioContext({ sampleRate: Volt.SR });
    const G = v => { const g = ac.createGain(); g.gain.value = v; return g; }, F = (t, f, q) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q) b.Q.value = q; return b; }, line = (...a) => a.reduce((x, y) => (x.connect(y), y)), O = f => { const o = ac.createOscillator(); o.frequency.value = f; o.start(); return o; }, E = () => { const a = ac.createAnalyser(); a.fftSize = 256; return a; };
    N = { sum: G(1 / 6), glue: ac.createWaveShaper(), norm: G(1), fx: G(1), trim: G(1), ear: ac.createAnalyser(), lowEar: ac.createAnalyser(), low: F("lowpass", 140), cut: F("highpass", 10), filt: F("lowpass", 18000), shaper: ac.createWaveShaper(), ring: G(1), ringAmt: G(0), ringOsc: O(90),
      flIn: G(1), flDry: G(1), flDelay: ac.createDelay(.05), flBack: G(0), flWet: G(0), flOut: G(1), flOsc: O(.25), flAmt: G(0), tkIn: G(1), tkDry: G(1), tkLow: F("lowpass", 170), tkLowAmt: G(0), tkWet: G(0), tkOut: G(1), tk: VOWEL[0].map((f, i) => F("bandpass", f, 7 + i * 2)),
      chop: G(1), chopAmt: G(0), perf: F("highpass", 10), bass: F("lowshelf", 130), vol: G(.7), lim: ac.createDynamicsCompressor(), safe: ac.createWaveShaper(), wobAmt: G(0) };
    N.glue.curve = Float32Array.from({ length: 16385 }, (_, i) => Math.tanh((i / 8192 - 1) * 6 * 1.8));
    N.safe.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, a = Math.abs(x); return a < .7 ? x : Math.sign(x) * (.7 + .27 * Math.tanh((a - .7) / .27)); }); // never clips
    N.lim.threshold.value = -6; N.lim.ratio.value = 12; N.lim.attack.value = .002; N.lim.release.value = .06; N.bass.gain.value = 0; N.flDelay.delayTime.value = .004;
    strips.forEach((s, g) => { s.gate = G(1); s.in = G(1 / 3); s.shaper = ac.createWaveShaper(); s.up = G(3); s.lp = F("lowpass", 18000); s.hp = F("highpass", 10); s.wob = F("lowpass", 18000); s.out = G(1); s.hold = G(1); s.ear = E(); line(s.gate, s.in, s.shaper, s.up, s.lp, s.hp, s.wob, s.out, s.hold, N.sum); s.hold.connect(s.ear); });
    N.wobAmt.connect(strips[3].wob.detune);
    line(N.sum, N.glue, N.norm, N.cut, N.filt, N.shaper, N.trim, N.ring, N.flIn, N.flDry, N.flOut, N.tkIn, N.tkDry, N.tkOut, N.chop, N.perf, N.bass, N.vol, N.lim, N.safe, ac.destination);
    N.ringOsc.connect(N.ringAmt); N.ringAmt.connect(N.ring.gain);
    line(N.flIn, N.flDelay, N.flWet, N.flOut); N.flDelay.connect(N.flBack); N.flBack.connect(N.flDelay); N.flOsc.connect(N.flAmt); N.flAmt.connect(N.flDelay.delayTime);
    N.tk.forEach(b => line(N.tkIn, b, N.tkWet)); N.tkWet.connect(N.tkOut); line(N.tkIn, N.tkLow, N.tkLowAmt, N.tkOut);
    N.ear.fftSize = N.lowEar.fftSize = 1024; N.safe.connect(N.ear); N.safe.connect(N.low); N.low.connect(N.lowEar); N.fx.connect(N.cut); N.fx.gain.value = fxGain(); // the meters and the speaker follow the real output
    N.chopAmt.connect(N.chop.gain); K.filter(k => !k.cooks).forEach(k => k.set()); strips.forEach(setStrip);
  }
  if (ac.state !== "running") ac.resume(); return ac;
}
const to = (p, v, t = .012) => { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, t); };
const pair = (amt, x = .28) => { const g = 1 + amt * 16; return { f: v => Math.tanh(v * g), fit: x / Math.tanh(x * g) }; };
function heardLayers() { const solo = strips.some(s => s.solo); return strips.map((s, g) => s.on && (!solo || s.solo) && (!band.split || band.count < 2 || g % band.count === band.seat % band.count)); }
function setStrip(s) { // one layer: dirt, a filter that closes to the left and thins to the right, and level
  if (!ac) return; const g = strips.indexOf(s), wob = g === 3 ? kv("Wobble") : 0, d = Math.max(s.dirt, wob * .3); if (s.dirty !== d) { s.dirty = d; const p = pair(d); s.shaper.curve = d < .02 ? null : Float32Array.from({ length: 4097 }, (_, i) => p.f((i / 2048 - 1) * 3) * p.fit * (1 - .2 * d) / 3); }
  to(s.lp.frequency, s.tone < 0 ? 18000 * (90 / 18000) ** -s.tone : 18000); to(s.hp.frequency, s.tone > 0 ? 10 * (6000 / 10) ** s.tone : 10); to(s.out.gain, heardLayers()[g] ? s.level * s.level : 0, .006);
}
function loud(x) { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); }
function gateOf(bars, len, f) { const b = new AudioBuffer({ numberOfChannels: 1, length: len, sampleRate: Volt.SR }), g = b.getChannelData(0), st = len / (bars * 16); for (let i = 0; i < len; i++) g[i] = f(i / st); return b; }
const RATES = [2, 3, 4, 6, 8, 12, 16, 24], wobCurve = r => x => .5 - .5 * Math.cos(2 * Math.PI * x / 16 * r);
const steps16 = v => v.recipe.bars * 16, phaseOf = (v, t) => (((t - v.t0) / v.dur) % 1 + 1) % 1, phase = () => playing && live ? phaseOf(live, ac.currentTime) : 0;
const kill = v => { if (v && v.src) { v.src.forEach(s => { try { s.stop(); } catch (e) {} s.disconnect(); }); v.src = null; } };
function loopSrc(b, d, v, at) { const s = ac.createBufferSource(), p = (((at - v.t0) / v.dur) % 1 + 1) % 1; s.buffer = b; s.loop = true; s.connect(d); s.start(at, p * b.duration); return s; }
function play(v, at, t0) { // every layer starts on the same sample. t0 is when position zero of this loop was or would have been
  at = Math.max(at, ac.currentTime + .004); v.t0 = t0; v.at = at; v.src = v.stems.map((b, g) => b && loopSrc(b, strips[g].gate, v, at)).filter(Boolean);
  v.src.push(loopSrc(v.gate, N.chopAmt, v, at)); v.wobSrc = loopSrc(v.wob, N.wobAmt, v, at); v.src.push(v.wobSrc); N.norm.gain.setValueAtTime(v.gain, at); return v;
}
const stopAt = (v, at) => v && v.src && v.src.forEach(s => { try { s.stop(at); } catch (e) {} });
function stop() { kill(live); kill(next); next = null; playing = false; pass++; letGo(true); lamp(); waiting(null); }
function lamp() { $("app").classList.toggle("on", playing); press($("stomp"), playing); press($("pow2"), playing); }
const mod = () => ({ tight: kv("Tight"), soul: kv("Soul"), sparks: kv("Sparks"), fx: fxGain(), punch: kv("Punch"), key });
async function cookUp(recipe) { const rate = RATES[Math.round(kv("Rate"))], v = await Volt.render(recipe, mod()); v.recipe = recipe; v.dur = v.length / Volt.SR;
  v.gate = gateOf(recipe.bars, v.length, x => { const f = x % 1; return f < .5 ? 0 : -Math.min(1, (f - .5) * 25, (1 - f) * 25); }); v.wob = gateOf(recipe.bars, v.length, wobCurve(rate)); return v; } // Chop and Wobble follow the loop
/* launch: puts a cooked loop on stage. how is "now", "beat", "bar" or "end" */
function launch(v, how) {
  audio(); const now = ac.currentTime;
  if (band.on && band.state && band.state.playing) return launchBand(v, how);
  if (!playing || !live) { kill(live); live = play(v, now + .02, now + .02); playing = true; seen = null; lamp(); arrive(v); queue(); return; }
  const S = steps16(live), st = live.dur / S, unit = { now: 0, beat: 4, bar: 16, end: S }[how]; let at = now + .014;
  if (unit) { const pos = (now + .03 - live.t0) / st; at = live.t0 + Math.ceil(pos / unit) * unit * st; }
  const pos = ((at - live.t0) / st) % steps16(v); swap(v, at, at - pos * v.dur / steps16(v));
}
function swap(v, at, t0) { pass++; kill(next); stopAt(live, at); next = play(v, at, t0); turnOver(); }
function turnOver() { if (next && ac.currentTime >= next.at - .003) { const old = live; live = next; next = null; seen = null; setTimeout(() => kill(old), 250); arrive(live); queue(); } }
function arrive(v) { if (v.then) { const f = v.then; v.then = null; f(); } waiting(null); }
let lane = Promise.resolve();
async function build(go, how = "now", then) { // newest request wins, one render at a time
  const me = ++job; let done; const wait = lane; lane = new Promise(f => done = f);
  try { await wait; if (me !== job) return; const v = await cookUp(loop); if (me !== job) return; v.then = then; if (go || playing) launch(v, how); else { live = v; arrive(v); } say(name); }
  catch (e) { if (me === job) fail("A sound did not load. Tap again to retry.", e); } finally { done(); }
}
let chain = false, passes = 0;
async function queue() { // while one pass plays, the next one is chopped up and lined up on the seam
  const me = ++pass, c = kv("Chaos"), full = scenes.map((s, i) => s ? i : -1).filter(i => i >= 0), step = chain && full.length > 1 ? full[(full.indexOf(sceneOn) + 1) % full.length] : -1;
  if (step < 0 && c < .02 && live.recipe === loop && !band.on) return;
  try { let v; if (step >= 0) { v = await cookUp(Volt.clean(tuned(scenes[step].loop))); v.then = () => wear(step, v.recipe); } else v = await cookUp(c < .02 ? loop : Volt.mutate(loop, c)); if (me !== pass || !playing || !live) return;
    if (band.on && band.state && band.state.playing) return launchBand(v, "end"); const at = live.t0 + Math.ceil((ac.currentTime + .05 - live.t0) / live.dur) * live.dur; stopAt(live, at); kill(next); next = play(v, at, at); }
  catch (e) { console.error(e); }
}
const tuned = r => lockBpm !== null || band.on ? { ...r, bpm: band.on ? loop.bpm : lockBpm } : r;
function full4(r) { // every loop is kept at four bars, so any layer fits any other
  if (r.bars === 4) return r; const n = 4 / r.bars; r.tracks.forEach(t => { spread(t); t.steps = t.steps.repeat(n); if (t.notes) { const o = t.notes; t.notes = []; for (let i = 0; i < n && t.notes.length < 64; i++) t.notes.push(...o); } }); r.bars = 4; return r; }
function spread(t) { if (!t.notes) return; const c = [...t.steps].filter(x => x !== ".").length; if (t.notes.length !== c && c) t.notes = Array.from({ length: Math.min(64, c) }, (_, i) => t.notes[i % t.notes.length]); }
function use(r, n, go, how, from) { const old = loop; loop = full4(Volt.clean(tuned(r))); name = n; edit = -1; strips.forEach((s, g) => { if (from !== undefined) s.src = from; });
  if (old && strips.some(s => s.lock)) strips.forEach((s, g) => { if (s.lock) { loop.tracks = loop.tracks.filter(t => Volt.layerOf(t) !== g).concat(old.tracks.filter(t => Volt.layerOf(t) === g)); s.src = -1; } });
  const s = knob("Speed"); s.v = loop.bpm; s.set(true); showBpm(); if (band.on && old && old.bpm !== loop.bpm) loop.bpm = old.bpm; build(go, how || when); redraw(); remember(); }
const redraw = () => { tracks(); paintBend(); mixer(); };
const wake = () => { if (edit < 0) paintBend(); };
$("stomp").onclick = $("pow2").onclick = () => { audio(); if (playing) stop(); else if (band.on) { bandGo(); } else if (live && live.recipe) { const v = live; live = null; launch({ ...v, src: null }, "now"); } else if (loop) build(true); };

/* undo: every change to the loop can be taken back */
let past = [], held0 = ""; const snap = () => JSON.stringify([loop, strips.map(s => s.src), name]);
function remember() { const s = snap(); if (s === held0) return; if (held0) { past.push(held0); if (past.length > 60) past.shift(); } held0 = s; $("undo").disabled = $("undo2").disabled = !past.length; store(); }
$("undo").onclick = $("undo2").onclick = () => { const s = past.pop(); if (!s) return; held0 = s; const [l, src, n] = JSON.parse(s), bpm = loop.bpm; loop = l; name = n; if (lockBpm !== null || band.on) loop.bpm = bpm; const k = knob("Speed"); k.v = loop.bpm; k.set(true); showBpm(); strips.forEach((x, i) => x.src = src[i]); edit = -1; $("undo").disabled = $("undo2").disabled = !past.length; build(); redraw(); store(); mark(BEATS.findIndex((_, i) => name === "Beat " + (i + 1))); };
const changed = (how = "now") => { build(false, how); remember(); };

/* knobs: drag up or down, or arrow keys. Double tap puts one back */
class Knob {
  constructor(n, lo, hi, v, at, c, fn) { Object.assign(this, { n, lo, hi, v, fn, zero: v }); const w = el("div"); w.className = "k"; w.style.cssText = `left:${at[0] / 4}%;top:${at[1] / 7.59}%;--c:${c};--m:${c === "#fff" || c === "#ffe500" ? "#ff4a1c" : "#fff"}`; this.i = el("i"); w.append(this.i, el("span", n)); this.w = w; w.tabIndex = 0; w.setAttribute("role", "slider"); w.setAttribute("aria-label", n); w.setAttribute("aria-valuemin", lo); w.setAttribute("aria-valuemax", hi); $("knobs").append(w);
    let y, x, s; w.onpointerdown = e => { if (tilt.pick) return tiltPick(this.n, w); w.setPointerCapture(e.pointerId); if (e.timeStamp - (this.tapped || 0) < 300) { this.v = this.zero; this.set(); } this.tapped = e.timeStamp; y = e.clientY; x = e.clientX; s = this.v; this.show(); }; w.onpointermove = e => { if (y == null) return; this.v = Math.min(hi, Math.max(lo, s + (y - e.clientY + e.clientX - x) / 140 * (hi - lo))); this.set(); this.show(); }; w.onpointerup = w.onpointercancel = () => { y = null; store(); };
    w.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); this.v = Math.min(hi, Math.max(lo, this.v + d * (hi - lo) / 40)); this.set(); this.show(); store(); } }; this.set(true); }
  show() { const v = this.v, t = { Speed: Math.round(v), Rate: RATES[this.v] + " a bar", Volume: Math.round(v * 100) }[this.n]; say(this.n + " " + (t ?? (this.lo < 0 && v > 0 ? "+" : "") + Math.round(v * 100))); }
  point(v) { this.i.style.transform = `rotate(${-135 + 270 * (v - this.lo) / (this.hi - this.lo)}deg)`; }
  set(quiet) { if (this.n === "Rate") this.v = Math.round(this.v); this.i.style.transform = `rotate(${-135 + 270 * (this.v - this.lo) / (this.hi - this.lo)}deg)`; this.w.setAttribute("aria-valuenow", Math.round(this.v * 100) / 100); if (!quiet) this.fn(this.v); }
}
const retune = () => { clearTimeout(tune); tune = setTimeout(() => build(), 160); }, knob = n => K.find(k => k.n === n);
function curve(c, d) { const q = 2 ** (6 - 4.6 * c), g = 1 + d * 20; return x => { if (d >= .03) x = Math.tanh(x * g); return c >= .03 ? Math.round(x * q) / q : x; }; }
const over = {}, lean = {}; const kv = n => over[n] ?? lean[n] ?? knob(n).v; // the storm pad can borrow a knob for a moment
let shaped = "";
function shape() { // Voltage and Crush add dirt, then get pulled back to the level that went in
  if (!ac) return; const c = kv("Crush"), d = kv("Voltage"), f = curve(c, d), dirty = c >= .03 || d >= .03, tag = c.toFixed(3) + d.toFixed(3);
  if (tag !== shaped) { shaped = tag; N.shaper.curve = dirty ? Float32Array.from({ length: 4097 }, (_, i) => f(i / 2048 - 1)) : null; let a = 0, b = 0; for (let x = -.9; x <= .9; x += .01) { const w = Math.exp(-x * x / .18); a += w * x * x; b += w * f(x) ** 2; } shape.fit = dirty ? Math.sqrt(a / Math.max(b, 1e-6)) * (1 - .25 * d) : 1; } // the beat sits near 0.3 on average
  const sq = kv("Squeal"), wet = Math.max(c, d, sq * .7); to(N.trim.gain, shape.fit * (1 - .5 * sq) * (1 + wet * (fxGain() - 1)));
}
function filter() { const f = over.sweep; if (f !== undefined) { to(N.filt.frequency, f < 0 ? 18000 * (110 / 18000) ** -f : 18000, .02); to(N.cut.frequency, f > 0 ? 10 * (5000 / 10) ** f : 10, .02); N.cut.Q.value = f > 0 ? kv("Squeal") * 12 : .7; } else { to(N.filt.frequency, 120 * 2 ** (kv("Filter") * 7.2)); to(N.cut.frequency, 10); N.cut.Q.value = .7; } to(N.filt.Q, kv("Squeal") * 14); shape(); }
function flange() { const v = kv("Flange"), g = Math.min(1.5, fxGain()); to(N.flWet.gain, v * .75 * g); to(N.flBack.gain, v * .68); to(N.flAmt.gain, v * .0032); to(N.flDry.gain, 1 - .36 * v); N.flOsc.frequency.setTargetAtTime(over.flRate ?? .22, ac.currentTime, .05); }
function talk() { const v = kv("Talk"), wet = Math.min(1, v * 5), p = (over.vowel ?? v) * 3.999, i = Math.floor(p), f = p - i; N.tk.forEach((b, n) => to(b.frequency, VOWEL[i][n] ** (1 - f) * VOWEL[i + 1][n] ** f, .02)); to(N.tkDry.gain, 1 - .8 * wet); to(N.tkWet.gain, wet * 1.9 * Math.min(1.5, fxGain())); to(N.tkLowAmt.gain, wet * .75); }
function wobble() { const v = kv("Wobble"), s = strips[3]; to(s.wob.frequency, 18000 * (95 / 18000) ** Math.min(1, v * 2.2)); to(s.wob.Q, .7 + v * 7); to(N.wobAmt.gain, v * 4300); setStrip(s); }
function rewob() { if (!live || !live.length) return; const r = RATES[Math.round(kv("Rate"))]; for (const v of [live, next]) if (v) { v.wob = gateOf(v.recipe.bars, v.length, wobCurve(r)); if (v.src && ac) { const at = Math.max(ac.currentTime + .01, v.at), o = v.wobSrc; try { o.stop(at); } catch (e) {} v.src = v.src.filter(x => x !== o); v.wobSrc = loopSrc(v.wob, N.wobAmt, v, at); v.src.push(v.wobSrc); } } }
const robot = () => { const v = kv("Robot"); to(N.ring.gain, 1 - v); to(N.ringAmt.gain, v * 1.25); to(N.ringOsc.frequency, 35 + v * 420); };
const fx = f => v => { if (ac) f(v); }, B = "#1f35ff", O = "#ff4a1c", Y = "#ffe500", W = "#fff", X = [56, 113.6, 171.2, 228.8, 286.4, 344];
const K = [
  new Knob("Speed", 100, 220, 172, [X[0], 273], O, v => { const t = Math.round(v); if (lockBpm !== null) lockBpm = t; showBpm(); if (!loop || t === Math.round(loop.bpm)) return; if (band.on) return bandTempo(t); loop.bpm = t; retune(); }),
  new Knob("Chaos", 0, 1, .35, [X[1], 273], Y, () => { if (playing) { clearTimeout(tune); tune = setTimeout(() => { if (playing) queue(); }, 200); } }),
  new Knob("Tight", 0, 1, .2, [X[2], 273], B, retune),
  new Knob("Punch", 0, 1, 0, [X[3], 273], O, retune),
  new Knob("Soul", 0, 2, 1, [X[4], 273], Y, retune),
  new Knob("Sparks", 0, 2, 1, [X[5], 273], W, retune),
  new Knob("Filter", 0, 1, 1, [X[0], 330], B, fx(filter)),
  new Knob("Squeal", 0, 1, 0, [X[1], 330], W, fx(filter)),
  new Knob("Voltage", 0, 1, 0, [X[2], 330], Y, v => { fx(shape)(v); fxNews(); }),
  new Knob("Crush", 0, 1, 0, [X[3], 330], B, fx(shape)),
  new Knob("Bass", -1, 1, 0, [X[4], 330], W, fx(v => to(N.bass.gain, v * 11))),
  new Knob("Volume", 0, 1, .85, [X[5], 330], O, fx(v => to(N.vol.gain, v * v))),
  new Knob("Wobble", 0, 1, 0, [X[0], 387], O, fx(wobble)),
  new Knob("Rate", 0, 7, 4, [X[1], 387], Y, rewob),
  new Knob("Talk", 0, 1, 0, [X[2], 387], B, v => { fx(talk)(v); fxNews(); }),
  new Knob("Flange", 0, 1, 0, [X[3], 387], W, v => { fx(flange)(v); fxNews(); }),
  new Knob("Robot", 0, 1, 0, [X[4], 387], Y, fx(robot)),
  new Knob("Chop", 0, 1, 0, [X[5], 387], O, v => { fx(() => to(N.chopAmt.gain, v))(v); fxNews(); })];
K.forEach(k => k.cooks = ["Speed", "Chaos", "Tight", "Punch", "Soul", "Sparks", "Rate"].includes(k.n));
$("zero").onclick = () => { K.forEach(k => { if (k.n === "Speed" || k.n === "Volume" || k.v === k.zero) return; k.v = k.zero; k.set(); }); setPedal(.6); strips.forEach(s => { s.level = 1; s.tone = s.dirt = 0; setStrip(s); }); mixer(); store(); };

/* BPM readout: tap it twice or more to set the speed, hold it to lock the speed across beats. GREEN PHONE EDIT */
let lockBpm = null, taps = [], pressT, longDone = false;
function showBpm() { const b = $("bpm"); b.firstChild.textContent = Math.round(knob("Speed").v); b.lastChild.textContent = lockBpm !== null ? "LOCK" : "BPM"; b.classList.toggle("lock", lockBpm !== null); b.setAttribute("aria-pressed", lockBpm !== null); $("bpm2").textContent = Math.round(knob("Speed").v) + (lockBpm !== null ? " LOCK" : " BPM"); }
function setBpm(v) { const s = knob("Speed"); s.v = Math.round(Math.min(220, Math.max(100, v))); s.set(); }
function tap() {
  const t = performance.now(), b = $("bpm"); if (taps.length && t - taps[taps.length - 1] > 1500) taps = []; taps.push(t); if (taps.length > 6) taps.shift();
  b.classList.add("tap"); setTimeout(() => b.classList.remove("tap"), 90); if (taps.length < 2) return say("Tap again");
  const gap = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); let v = 60000 / gap; while (v < 100) v *= 2; while (v > 220) v /= 2; setBpm(v); // slow taps count double, for half time
}
function lockIt() { lockBpm = lockBpm === null ? Math.round(knob("Speed").v) : null; taps = []; showBpm(); say(lockBpm !== null ? "Speed locked at " + lockBpm : "Speed unlocked"); store(); }
{ const b = $("bpm"); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); longDone = false; clearTimeout(pressT); pressT = setTimeout(() => { longDone = true; lockIt(); }, 600); };
  b.onpointerup = () => { clearTimeout(pressT); if (!longDone) tap(); }; b.onpointercancel = () => clearTimeout(pressT); b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) tap(); } else if (e.key === "l" || e.key === "L") lockIt(); }; }

/* Effects pedal: rock it up or down. The marked spot is level with the beat */
let pedal = .6, pt; const fxGain = () => (pedal / .6) ** 1.6;
function setPedal(v, quiet) {
  pedal = Math.min(1, Math.max(0, v)); const p = $("pedal"), t = pedal, y0 = 4 + t * 26, y1 = 74 + t * 8, a = 6 + t * 12, b = 14 - t * 5; // the far edge drops as the toe goes down
  p.setAttribute("aria-valuenow", Math.round(pedal * 100)); $("plate").setAttribute("d", `M${a} ${y0}H${58 - a + 2}L${60 - b + 2} ${y1}H${b - 2}Z`);
  $("ribs").setAttribute("d", [.16, .3, .44, .58, .72, .86].map(k => { const l = a + (b - 2 - a) * k + 5, r = 60 - a + (62 - b - 60 + a) * k - 5; return `M${l} ${y0 + (y1 - y0) * k}H${r}`; }).join("")); $("level").setAttribute("y", 80 - 72 * t); $("level").setAttribute("height", 72 * t);
  if (quiet) return; if (ac) { to(N.fx.gain, fxGain()); shape(); flange(); talk(); } store(); clearTimeout(pt); pt = setTimeout(() => { if (loop && loop.tracks.some(t => Volt.byId[t.hit].bucket === "electric")) build(); }, 250);
}
{ const p = $("pedal"); let y = null, v0; p.onpointerdown = e => { p.setPointerCapture(e.pointerId); y = e.clientY; v0 = pedal; }; p.onpointermove = e => { if (y !== null) setPedal(v0 + (y - e.clientY) / 110); }; p.onpointerup = p.onpointercancel = () => y = null;
  p.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setPedal(pedal + d * .05); } }; setPedal(.6, true); }

/* layer buttons on the face: tap to cut a layer in or out */
strips.forEach((s, g) => { const b = el("button"), i = el("i"); b.append(i, el("span", s.n)); b.setAttribute("aria-label", s.n + " layer"); b.onclick = () => { s.on = !s.on; if (s.on && strips.some(x => x.solo) && !s.solo) strips.forEach(x => x.solo = false); layers(); }; $("lay").append(b); s.face = b; s.lamp = i; });
function layers() { const h = heardLayers(); strips.forEach((s, g) => { press(s.face, h[g]); if (s.mb) { press(s.mb, !s.on); press(s.sb, s.solo); } setStrip(s); }); store(); }

/* hold buttons: the loop keeps running silently underneath, so letting go lands back in time. Double tap keeps one on */
let held = null;
const gates = f => strips.forEach((s, g) => { s.gate.gain.cancelScheduledValues(ac.currentTime); s.gate.gain.setTargetAtTime(f(g), ac.currentTime, .002); });
function letGo(quiet) { if (!held) return; const h = held; held = null; h.src.forEach(s => { try { s.stop(ac.currentTime + .004); } catch (e) {} }); if (h.b) h.b.classList.remove("hit", "latched"); gates(() => 1); strips.forEach(s => to(s.hold.gain, 1, .002)); to(N.perf.frequency, 10, .004); N.perf.Q.value = .7; if (h.kind === "Drop" && !quiet) { boom(); strike(9); } }
function slice(v, fromStep, make) { // cuts the same piece out of every layer. make(d, from, stepLength, y) fills y from d
  const st = v.length / steps16(v), from = Math.floor(fromStep * st), out = v.stems.map(b => { if (!b) return null; const len = make.len(st), y = new AudioBuffer({ numberOfChannels: 2, length: len, sampleRate: Volt.SR }), f = Math.min(40, len >> 3); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), x = y.getChannelData(c); for (let i = 0; i < len; i++) { const q = ((make.at(i, st, len) + from) % d.length + d.length) % d.length, w = q | 0; x[i] = (d[w] + ((d[w + 1 < d.length ? w + 1 : 0]) - d[w]) * (q - w)) * Math.min(1, i / f, (len - i) / f); } } return y; });
  const h = heardLayers(), n = make.len(st); let e = 0; for (let i = 0; i < n; i += 2) { let a = 0; out.forEach((b, g) => { if (b && h[g]) a += b.getChannelData(0)[i]; }); e += a * a; } return { out, rms: Math.sqrt(e / (n / 2)) };
}
function grab(b, kind, opt = {}) {
  audio(); letGo(true); if (!playing || !live) return say("Hit POWER first");
  const v = live, S = steps16(v), now = ac.currentTime, pos = phase() * S, src = [], wet = fxGain(); if (b) b.classList.add("hit"); held = { src, b, kind };
  const put = (buf, g, gain, f) => { const s = ac.createBufferSource(), k = ac.createGain(); s.buffer = buf; s.loop = true; k.gain.value = gain; s.connect(k); k.connect(strips[g].in); f(s); src.push(s); }, all = (gain, f) => v.stems.forEach((x, g) => x && put(x, g, gain, f));
  const cutUp = (from, make, k, f) => { const r = slice(v, from, make), lv = Math.min(1.3, .85 * v.raw / Math.max(r.rms, v.raw * .08)) * k * wet; r.out.forEach((x, g) => x && put(x, g, lv, f)); };
  const part = n => ({ len: st => Math.max(64, Math.round(st / n)), at: i => i });
  if (["Drums", "Drop", "Thin"].includes(kind)) { if (kind === "Drums") strips.forEach((s, g) => to(s.hold.gain, g < 3 ? 1 : 0, .003)); else if (kind === "Drop") { strips.forEach((s, g) => to(s.hold.gain, g === 0 || g === 3 ? 0 : 1, .003)); N.perf.frequency.setValueAtTime(60, now); N.perf.frequency.exponentialRampToValueAtTime(900, now + 6); } else { N.perf.Q.value = 5; N.perf.frequency.setValueAtTime(60, now); N.perf.frequency.exponentialRampToValueAtTime(1800, now + 1.2); } strike(4); puff(5); return; }
  if (kind === "Back") { if (!v.back) v.back = v.stems.map(x => { if (!x) return null; const y = new AudioBuffer({ numberOfChannels: 2, length: x.length, sampleRate: Volt.SR }); for (let c = 0; c < 2; c++) y.copyToChannel(x.getChannelData(c).slice().reverse(), c); return y; }); v.back.forEach((x, g) => x && put(x, g, .9 * wet, s => s.start(now, (1 - pos / S) % 1 * v.dur))); }
  else if (kind === "Half") all(.9 * wet, s => { s.playbackRate.value = .5; s.start(now, pos / S * v.dur); });
  else if (kind === "Tape") all(wet, s => { s.playbackRate.setValueAtTime(1, now); s.playbackRate.linearRampToValueAtTime(.001, now + .9); s.start(now, pos / S * v.dur); s.stop(now + .92); });
  else if (kind === "Scratch") cutUp(Math.floor(pos / 2) * 2, { len: st => Math.round(st * 4), at: (i, st, len) => st * 1.1 * (1 - Math.cos(2 * Math.PI * i / len * 2)) * (1 + .3 * Math.sin(2 * Math.PI * i / len)) }, 1, s => s.start(now, (pos % 4) / 4 * s.buffer.duration));
  else if (kind === "Climb") { cutUp(Math.floor(pos), part(1), .9, s => { s.playbackRate.setValueAtTime(1, now); s.playbackRate.exponentialRampToValueAtTime(4, now + 32 * v.dur / S); s.start(now); }); N.perf.frequency.setValueAtTime(40, now); N.perf.frequency.exponentialRampToValueAtTime(1200, now + 32 * v.dur / S); }
  else if (kind === "Slice") cutUp(opt.from, part(opt.n), 1, s => s.start(now));
  else cutUp(Math.floor(pos), part({ Stutter: 1, Drill: 2, Buzz: 4, Zap: 16 }[kind]), kind === "Zap" ? .8 : kind === "Buzz" ? .85 : 1, s => { if (kind === "Zap") { s.playbackRate.setValueAtTime(4, now); s.playbackRate.exponentialRampToValueAtTime(.3, now + 1.2); } s.start(now); });
  gates(() => 0); if (kind !== "Slice") { strike(5); puff(6); }
}
const HOLDS = ["Stutter", "Drill", "Buzz", "Zap", "Back", "Half", "Tape", "Climb", "Scratch", "Drums", "Thin", "Drop"];
HOLDS.forEach(k => { const b = el("button", k); let last = 0; const mine = () => held && held.b === b; b.setAttribute("aria-label", "Hold for " + k + ", double tap to keep it on");
  const down = t => { if (tilt.pick) return tiltPick("hold:" + k, b); if (mine() && b.classList.contains("latched")) { last = 0; return letGo(); } const two = t - last < 330; last = t; grab(b, k); if (two && mine()) { b.classList.add("latched"); say(k + " stays on"); } }, up = () => { if (mine() && !b.classList.contains("latched")) letGo(); };
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); down(e.timeStamp); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(e.timeStamp); } }; b.onkeyup = b.onblur = up; $("holds").append(b); });
async function voice(id, o = {}, gain = 1) { const t = Volt.clean({ tracks: [{ hit: id, steps: "9", ...o }] }).tracks[0], x = await Volt.cook(t, ac), s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = gain; s.buffer = x; s.playbackRate.value = 2 ** (t.pitch / 12); s.connect(g); g.connect(N.fx); s.start(); return s; }
function boom() { Promise.all([voice("breaker-kick-01", { thump: .8, drive: .4 }, 1.2), voice("crash-01", { job: "texture" }, 3), voice("sub-bass-01", { pitch: -5 + key }, .8)]).catch(e => console.error(e)); }

/* sockets: two banks. With Write pads on, what you play lands in the loop on the nearest 16th */
const BASS = { lowpass: 420, drive: .4, job: "bass" }, HITS = [["Kick", "break-kick-01"], ["Snare", "break-snare-01"], ["Crack", "tight-snare-01"], ["Hat", "break-hat-01"], ["Open", "break-hat-open"], ["Tom", "tom-low-01"], ["Print", "dot-matrix-01"], ["Zap", "zap-01"], ["Coil", "coil-note-01"], ["Storm", "lightning-01"], ["Am9", "soul-chord-am9"], ["Fmaj", "soul-chord-fmaj9"], ["Em9", "soul-chord-em9"], ["Bass", "modem-56k-01", 33, BASS]];
const NAMES = ["C", "C\u266f", "D", "E\u266d", "E", "F", "F\u266f", "G", "A\u266d", "A", "B\u266d", "B"], PENTA = [0, 3, 5, 7, 10], KEYS = [["Piano", 57, m => m < 66 ? "soul-key-middle" : "soul-key-high", { job: "lead", highpass: 170 }], ["Coil", 57, () => "coil-note-01", { job: "lead", length: .25 }], ["Bass", 33, () => "modem-56k-01", BASS]]; let bank = 0, writing = false, takes = [], takeOn = null;
function micKeys() { const t = takes[takes.length - 1], h = Volt.byId[t.id]; return ["Mic", 57 + 12 * Math.round((h.note - 63) / 12), () => t.id, { job: "lead", length: 1.2 }]; }
function sockets() { if (bank > 3 && !takes.length) bank = 0; const k = bank === 5 ? micKeys() : bank && bank < 4 ? KEYS[bank - 1] : null, t = takes.find(t => t.id === takeOn) || takes[takes.length - 1];
  const list = bank === 4 ? [...takes.slice(-7).map(t => ["Take " + t.n, t.id]), ...Array(7 - Math.min(7, takes.length)).fill(null), ...Array.from({ length: 7 }, (_, i) => i < t.cuts.length ? ["Cut " + (i + 1), t.id + "-c" + (i + 1)] : null)] : k ? Array.from({ length: 14 }, (_, i) => { const m = k[1] + Math.floor(i / 5) * 12 + PENTA[i % 5]; return [NAMES[(m + key + 120) % 12], k[2](m), m, k[3]]; }) : HITS;
  $("ports").classList.toggle("keys", !!k); $("bank").textContent = ["Play piano", "Play coil", "Play bass", takes.length ? "Play mic" : "Play hits", "Mic keys", "Play hits"][bank]; $("ports").replaceChildren(...list.map(x => { const [t, id, m, o] = x || [""], b = el("button", t); if (!x) { b.disabled = true; return b; } b.setAttribute("aria-label", "Socket " + t + ", plays a sound"); const go = () => { if (bank === 4 && !id.includes("-c")) { takeOn = id; setTimeout(sockets, 160); } b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 140); poke(id, b, m, o); }; b.onpointerdown = go; b.onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); go(); } }; return b; })); }
$("bank").onclick = () => { bank = (bank + 1) % (takes.length ? 6 : 4); sockets(); };
$("write").onclick = () => { writing = !writing; press($("write"), writing); $("write").classList.toggle("arm", writing); say(writing ? "Pads write into the loop" : "Pads just play"); };
function poke(id, b, m, o = {}) { audio(); const r = b.getBoundingClientRect(), h = Volt.byId[id]; bolt(...spot(200, 40), r.x + r.width / 2, r.y + r.height / 2, 3, 130);
  const up = (o.job || h.job) === "lead" || (o.job || h.job) === "bass" ? key : 0; voice(id, { ...o, pitch: (m !== undefined ? m - h.note : 0) + up }, h.brightness > 2500 ? .9 : 1.3).catch(e => fail("That socket blew. Tap it again.", e));
  note(m !== undefined ? m + key : { kick: 36, snare: 38, hat: 42, perc: 45, bass: 33, lead: 60, texture: 49 }[h.job], 110);
  if (writing && playing && live) { const S = loop.bars * 16, lag = ac.outputLatency || ac.baseLatency || 0, i = Math.round(phaseOf(live, ac.currentTime - lag) * S) % S; let t = loop.tracks.find(t => t.pad === id); if (!t) { if (loop.tracks.length >= 32) return say("The loop is full at 32 sounds."); t = Volt.clean({ bars: loop.bars, tracks: [{ hit: id, steps: ".", ...o, notes: m !== undefined ? [m] : null }] }).tracks[0]; t.pad = id; loop.tracks.push(t); } setStep(t, i, "9", m); own(t); changed(); tracks(); } }
function own(t) { const g = Volt.layerOf(t); strips[g].src = -1; if (strips[g].lab) strips[g].lab.textContent = "Your own"; }

/* record: captures what comes out of the pedal and hands it over as a WAV file */
let taking = null;
function toWav(b) { const n = b.length, c = Math.min(2, b.numberOfChannels), v = new DataView(new ArrayBuffer(44 + n * c * 2)), w = (o, s) => [...s].forEach((x, i) => v.setUint8(o + i, x.charCodeAt(0))); w(0, "RIFF"); v.setUint32(4, 36 + n * c * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * c * 2, true); const ch = Array.from({ length: c }, (_, i) => b.getChannelData(i)); for (let i = 0, p = 44; i < n; i++) for (let k = 0; k < c; k++, p += 2) v.setInt16(p, clip(ch[k][i], -1, 1) * 32767, true); return new Blob([v], { type: "audio/wav" }); }
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()); };
$("rec").onclick = async () => { audio(); const b = $("rec"); if (taking) { taking.stop(); return; }
  try { const d = ac.createMediaStreamDestination(), m = new MediaRecorder(d.stream), bits = [], t = Date.now(); N.safe.connect(d); m.ondataavailable = e => e.data.size && bits.push(e.data); const clock2 = setInterval(() => b.textContent = "Stop " + Math.floor((Date.now() - t) / 1000) + "s", 500);
    m.onstop = async () => { clearInterval(clock2); N.safe.disconnect(d); taking = null; press(b, false); b.classList.remove("arm"); b.textContent = "Record"; let f = new Blob(bits, { type: m.mimeType }), ext = /ogg/.test(m.mimeType) ? "ogg" : /mp4/.test(m.mimeType) ? "m4a" : "webm"; try { f = toWav(await ac.decodeAudioData(await f.arrayBuffer())); ext = "wav"; } catch (e) { console.error(e); }
      const a = el("a"), u = URL.createObjectURL(f); a.href = u; a.download = "high-energy-v6-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Math.round(loop.bpm) + "bpm-" + stamp() + "." + ext; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); say("Recording saved"); };
    m.start(1000); taking = m; press(b, true); b.classList.add("arm"); b.textContent = "Stop 0s"; if (!playing) $("stomp").click(); } catch (e) { fail("This browser cannot record.", e); } };

/* lightning: every drum hit throws a bolt, drawn over the whole page */
const cv = $("bolts"), cx = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), rnd = (a, b) => a + Math.random() * (b - a); let bolts = [], seen = null, idle = 0, dirty = false;
const spot = (x, y) => { const r = $("beast").getBoundingClientRect(); return [r.x + x / 400 * r.width, r.y + y / 759 * r.height]; };
function zig(x0, y0, x1, y1, rough) { let p = [[x0, y0], [x1, y1]]; for (let d = Math.hypot(x1 - x0, y1 - y0) * rough; d > 4; d /= 2) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = rnd(-d, d); q.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) / L * o, (a[1] + b[1]) / 2 + (b[0] - a[0]) / L * o], b); } p = q; } return p; }
function bolt(x0, y0, x1, y1, w, ms) { if (still.matches) return; const main = zig(x0, y0, x1, y1, .16), L = Math.hypot(x1 - x0, y1 - y0), parts = [[main, w]]; for (let i = 0; i < (w > 2 ? 3 : 1); i++) { const s = main[Math.floor(rnd(.2, .9) * main.length)], a = Math.atan2(y1 - y0, x1 - x0) + rnd(-1, 1); parts.push([zig(s[0], s[1], s[0] + Math.cos(a) * L * rnd(.15, .35), s[1] + Math.sin(a) * L * rnd(.15, .35), .18), w * .55]); } bolts.push({ parts, end: performance.now() + ms, ms }); if (bolts.length > 22) bolts.shift(); }
function strike(n) { for (let i = 0; i < n; i++) bolt(...spot(200 + rnd(-70, 70), 38), rnd(0, innerWidth), rnd(innerHeight * .2, innerHeight), 3, 160); }
function hit(j, c, v) {
  if (j === "kick") bolt(...spot(200, 58), ...spot(rnd(110, 290), 571), 4 * v + 1, 130);
  else if (j === "snare") { const s = Math.random() < .5 ? -1 : 1; bolt(...spot(200 + s * 74, 38), ...(Math.random() < .5 ? spot(200 + s * 140, 46) : [s < 0 ? 0 : innerWidth, rnd(0, innerHeight)]), 3.4 * v + .6, 140); }
  else if (j === "hat") { const s = Math.random() < .5 ? 60 : 340; bolt(...spot(s, 46), ...spot(s + rnd(-55, 55), rnd(-4, 120)), 1.5, 70); }
  else if (j === "perc") bolt(...spot(rnd(30, 370), 639), ...spot(rnd(0, 400), rnd(599, 779)), 2, 100);
  else if (j === "bass") { bolt(...spot(20, rnd(160, 719)), ...spot(rnd(-30, 8), rnd(160, 739)), 2.4, 150); bolt(...spot(380, rnd(160, 719)), ...spot(rnd(392, 430), rnd(160, 739)), 2.4, 150); }
  else bolt(...spot(60, 46), ...spot(340, 46), 2.6, 220);
  if ("qzuv".includes(c)) strike(2);
}
/* meters, speaker and smoke all follow the sound that is really coming out */
const small = new Float32Array(256), wave = new Float32Array(1024), peak = a => { a.getFloatTimeDomainData(wave); let m = 0; for (const v of wave) m = Math.max(m, Math.abs(v)); return m; };
let vol = 0, thud = 0, rings = [], lastRing = 0, puffs = [], nextPuff = 0, shown = 0;
$("bars12").innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--c:${i > 9 ? "#ff4a1c" : i > 6 ? "#e08a00" : "#1f35ff"}"></i>`).join(""); const lamps = [...$("bars12").children];
const cloud = document.createElement("canvas"); cloud.width = cloud.height = 64; { const g = cloud.getContext("2d"), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, "#3f6dffcc"); q.addColorStop(.5, "#5f8bff77"); q.addColorStop(1, "#8fb0ff00"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
function puff(n, x = 284, y = 136) { if (still.matches) return; for (let i = 0; i < n && puffs.length < 46; i++) puffs.push({ x: x + rnd(-5, 5), y, r: rnd(6, 9), vx: rnd(-4, 7), vy: rnd(-30, -19), t: 0, life: rnd(2, 3.4), w: rnd(0, 6) }); }
function gauges(t, dt) {
  const a = playing && ac ? peak(N.ear) : 0, b = playing && ac ? Math.min(1, peak(N.lowEar) * 1.5) : 0, fall = Math.exp(-dt * 7); vol = Math.max(a, vol * fall); thud = Math.max(b, thud * Math.exp(-dt * 11));
  const rms = playing && ac ? Math.min(1, loud(wave) * 2.2) : 0, jit = playing ? rnd(-2, 2) : 0;
  if (t - shown > (still.matches ? 500 : 70)) { shown = t; $("volts").textContent = String(Math.round(vol * 48000 + (playing ? rnd(0, 900) : 0))).padStart(5, "0"); lamps.forEach((l, i) => l.classList.toggle("lit", vol * 12.4 > i)); }
  const h = heardLayers(); strips.forEach(s => { let m = 0; if (playing && s.ear) { s.ear.getFloatTimeDomainData(small); for (const v of small) m = Math.max(m, Math.abs(v)); } s.amp = Math.max(Math.min(1, m), s.amp * fall); s.lamp.style.transform = `scaleX(${s.amp.toFixed(2)})`; if (s.met && !$("p1").hidden) s.met.style.transform = `scaleX(${s.amp.toFixed(2)})`; });
  if (still.matches) return;
  $("needle1").style.transform = `rotate(${-52 + 100 * vol + jit}deg)`; $("needle2").style.transform = `rotate(${-52 + 104 * thud + jit}deg)`;
  $("cone").style.transform = `scale(${(1 + thud * .13).toFixed(3)})`; $("dome").style.transform = `scale(${(1 + thud * .3).toFixed(3)})`; $("speaker").style.transform = thud > .25 ? `translate(${rnd(-1.6, 1.6) * thud}px,${rnd(-1.6, 1.6) * thud}px)` : "";
  if (b > .5 && t - lastRing > 170) { lastRing = t; rings.push(t); }
  if (playing && t > nextPuff) { puff(held ? 2 : 1); if (held) puff(1, rnd(60, 340), 529); nextPuff = t + (held ? 90 : 420 - 200 * vol); }
  rings = rings.filter(x => t - x < 420); for (const p of puffs) { p.t += dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.t * 3 + p.w) * 9) * dt; p.r += 8 * dt; } puffs = puffs.filter(p => p.t < p.life);
}
function air(t) { // smoke, and the rings coming off the speaker
  const k = $("beast").getBoundingClientRect().width / 400; for (const p of puffs) { const [x, y] = spot(p.x, p.y), r = p.r * k; cx.globalAlpha = Math.min(1, p.t * 5) * (1 - p.t / p.life) * .9; cx.drawImage(cloud, x - r, y - r, r * 2, r * 2); } cx.globalAlpha = 1;
  const [sx, sy] = spot(74, 210); cx.strokeStyle = "#14163a"; for (const q of rings) { const z = (t - q) / 420; cx.globalAlpha = 1 - z; cx.lineWidth = 2.5; for (const s of [0, Math.PI]) { cx.beginPath(); cx.arc(sx, sy, (44 + z * 34) * k, s + Math.PI - .5, s + Math.PI + .5); cx.stroke(); } } cx.globalAlpha = 1;
}
const NOTE = { kick: 36, snare: 38, hat: 42, perc: 45, texture: 49 };
function watch() { // which steps have been heard since the last frame
  const v = live, S = steps16(v), lag = Math.min(.4, ac.outputLatency || ac.baseLatency || 0), now = phaseOf(v, ac.currentTime - lag) * S; let was = seen === null ? now - .01 : seen; if (was > now) was -= S; seen = now; if (now - was > 4) return;
  const jobs = {}, h = heardLayers(); for (let i = Math.ceil(was); i <= now; i++) { const s = (i + S) % S; head(s); v.recipe.tracks.forEach(t => { const c = t.steps[s]; if (!t.mute && c !== "." && h[Volt.layerOf(t)]) { const g = Volt.ROLL[c] ? 1 : c / 9; if (!jobs[t.job] || jobs[t.job][1] < g) jobs[t.job] = [c, g, t, s]; } }); }
  for (const j in jobs) { const [c, g, t, s] = jobs[j]; hit(j, c, g); if (j === "kick" || j === "snare" || j === "bass" || j === "lead") note(NOTE[j] || (t.notes ? t.notes[[...t.steps.slice(0, s)].filter(x => x !== ".").length % t.notes.length] : 60) + key, Math.round(60 + 60 * g)); }
}
let cells = [], lit = -1;
function head(s) { if ($("p2").hidden) return; if (lit >= 0) cells.forEach(r => r[lit] && r[lit].classList.remove("ph")); lit = Math.floor(s / 16) === bar ? s % 16 : -1; if (lit >= 0) cells.forEach(r => r[lit] && r[lit].classList.add("ph")); }
let before = 0;
(function tick(t) {
  const dt = Math.min(.1, Math.max(0, (t - before) / 1000)); before = t; gauges(t, dt); lean1(t, dt); if (!$("p4").hidden) sky(t);
  if (playing && live) { turnOver(); if (!document.hidden) watch(); } else if (t - idle > 900) { idle = t; const s = Math.random() < .5 ? 60 : 340; bolt(...spot(s === 60 ? 126 : 274, 38), ...spot(s, 40), 2.4, 260); }
  bolts = bolts.filter(b => b.end > t);
  if (bolts.length || puffs.length || rings.length || dirty) {
    const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h); cx.lineJoin = cx.lineCap = "round"; dirty = bolts.length + puffs.length + rings.length > 0; air(t);
    for (const [c, more] of [["#14163a", 5], ["#3b52ff", 2.6], ["#fff", 0]]) { cx.strokeStyle = c; for (const b of bolts) { const z = Math.min(1, .35 + (b.end - t) / b.ms); for (const [p, k] of b.parts) { cx.lineWidth = (k + more) * z; cx.beginPath(); p.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); } } }
  }
  requestAnimationFrame(tick);
})(0);

/* tabs */
const TABS = [0, 1, 2, 3, 4, 5], tab = n => { TABS.forEach(i => { $("t" + i).setAttribute("aria-selected", i === n); $("p" + i).hidden = i !== n; }); if (n === 2) tracks(); if (n === 1) mixer(); }; TABS.forEach(i => $("t" + i).onclick = () => tab(i));
if (window.IntersectionObserver) new IntersectionObserver(e => $("top").classList.toggle("show", !e[0].isIntersecting && e[0].boundingClientRect.top < 0)).observe($("stomp"));
addEventListener("keydown", e => { if (e.target !== document.body) return; if (e.key === " ") { e.preventDefault(); $("stomp").click(); } else if (/^[1-9]$/.test(e.key)) $("beats").children[e.key - 1].click(); });

/* beats. While one plays, the next one comes in on the bar line */
let blink = null; function waiting(b) { if (blink) blink.classList.remove("wait"); blink = b; if (b) b.classList.add("wait"); }
BEATS.forEach((b, i) => $("beats").append(el("button", "Beat " + (i + 1), e => { audio(); mark(i); sceneOn = -1; showScenes(); if (playing) waiting(e.currentTarget); use(b, "Beat " + (i + 1), true, null, i); })));
const mark = i => [...$("beats").children].forEach((c, j) => press(c, i === j)); mark(0);
$("when").onclick = () => { when = { bar: "beat", beat: "now", now: "end", end: "bar" }[when]; $("when").textContent = "Switch on: " + ({ now: "tap", end: "loop end" }[when] || when); store(); };
$("mash").onclick = () => { // same rhythm, different sounds doing each job
  if (!loop) return; audio(); const r = structuredClone(loop); r.tracks.forEach(t => { if (strips[Volt.layerOf(t)].lock) return; const o = Volt.hits().filter(h => h.job === Volt.byId[t.hit].job && h.bucket !== "soul" && Volt.byId[t.hit].bucket !== "soul" && h.id !== t.hit && (!t.notes || h.note !== null)); if (o.length) t.hit = pick(o).id; });
  mark(-1); use(r, "Mashed loop", true, null, -1); };
/* invent: borrows drums from different beats, chops them for good, and writes a bass line and chords that agree */
const ROOTS = [[33, 29, 31, 28], [33, 33, 29, 31], [26, 33, 29, 28], [33, 31, 29, 28], [29, 31, 33, 33], [33, 28, 29, 26]], CHORD = { 33: "am9", 29: "fmaj9", 26: "dm9", 28: "e7", 31: "em9" }, LINES = ["9.....7...9.....", "9..7......9...8.", "9..9..9...7..8..", "9.......9..7..8.", "9.9...7.9.....7.", "9...........9.8."], STABS = ["8...............", "8.....6..7......", "........8..6....", "8..8..8.........", "......7.......6."];
function borrow(g, i) { return structuredClone(Volt.clean(BEATS[i]).tracks.filter(t => Volt.layerOf(t) === g)); }
$("invent").onclick = () => { audio(); const roots = pick(ROOTS), two = [pick(LINES), pick(LINES)], line = [two[0], two[1], two[0], two[1]].join(""), notes = []; [...line].forEach((c, i) => { if (c === ".") return; const r = roots[i >> 4]; notes.push(i % 16 === 0 ? r : pick([r, r, r + 12, r + 7, r + 12]) + 0); });
  const scale = new Set([0, 2, 4, 5, 7, 9, 11]), fit = notes.map(n => scale.has(n % 12) ? n : n - 1), a = Math.floor(Math.random() * 16), b = Math.random() < .5 ? a : Math.floor(Math.random() * 16);
  let dr = Volt.mutate({ bpm: 170, bars: 4, swing: 0, tracks: [...borrow(0, a), ...borrow(1, b), ...borrow(2, Math.floor(Math.random() * 16))] }, .45).tracks;
  const low = borrow(3, 0); low.forEach(t => { t.steps = line; t.notes = fit; t.drive = Math.min(1, t.drive * (.7 + Math.random())); t.lowpass = Math.round(350 + Math.random() * 500); }); const st = pick(STABS), soul = [...new Set(roots)].map(r => ({ hit: "soul-chord-" + CHORD[r], job: "lead", highpass: 170, volume: .9, steps: roots.map(x => x === r ? st : "................").join("") }));
  let sp = []; for (let i = 0; i < 9 && !sp.length; i++) sp = borrow(5, Math.floor(Math.random() * 16)); mark(-1); use({ bpm: pick([164, 168, 172, 174, 176, 180, 186]), bars: 4, swing: pick([0, 0, .06, .1, .16]), tracks: [...dr, ...low, ...soul, ...sp] }, "Invented beat", true, null, -1); };

/* scenes: the whole pedal, saved in eight slots */
let scenes = Array(8).fill(null), sceneOn = -1;
const FREE = ["Speed", "Volume"], grabAll = () => ({ loop: structuredClone(loop), name, key, pedal, tilts: { ...tilt.map }, knobs: Object.fromEntries(K.filter(k => !FREE.includes(k.n)).map(k => [k.n, k.v])), strips: strips.map(({ on, solo, level, tone, dirt, src }) => ({ on, solo, level, tone, dirt, src })) });
function dress(s) { if (s.tilts && typeof s.tilts === "object") { tilt.map = {}; for (const n in s.tilts) if (WAYS[s.tilts[n]] && (n.startsWith("hold:") ? HOLDS.includes(n.slice(5)) : knob(n))) tilt.map[n] = s.tilts[n]; badges(); } if (s.knobs) K.forEach(k => { const v = +s.knobs[k.n]; if (s.knobs[k.n] !== undefined && Number.isFinite(v)) { k.v = clip(v, k.lo, k.hi); k.set(k.cooks || !ac); } }); if (Number.isFinite(s.pedal)) setPedal(s.pedal, true); if (ac) to(N.fx.gain, fxGain()); key = clip(Math.round(+s.key || 0), -6, 6); if (Array.isArray(s.strips)) strips.forEach((x, i) => { const y = s.strips[i] || {}; x.on = y.on !== false; x.solo = !!y.solo; x.level = clip(Number.isFinite(y.level) ? y.level : 1, 0, 1.4); x.tone = clip(+y.tone || 0, -1, 1); x.dirt = clip(+y.dirt || 0, 0, 1); x.src = Number.isInteger(y.src) ? clip(y.src, -1, 15) : -1; }); showKey(); layers(); }
function wear(i, r) { const s = scenes[i]; if (!s) return; loop = r; name = s.name; sceneOn = i; edit = -1; dress(s); const k = knob("Speed"); k.v = loop.bpm; k.set(true); showBpm(); mark(-1); showScenes(); redraw(); say("Scene " + (i + 1) + ", " + name); remember(); }
function showScenes() { $("scenes").replaceChildren(...scenes.map((s, i) => { const b = el("button", s ? (i + 1) + ". " + s.name : "Save " + (i + 1)); b.className = s ? i === sceneOn ? "on" : "has" : ""; let t, long; b.onpointerdown = () => { long = false; clearTimeout(t); if (scenes[i]) t = setTimeout(() => { long = true; scenes[i] = null; if (sceneOn === i) sceneOn = -1; showScenes(); store(); say("Scene " + (i + 1) + " cleared"); }, 700); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(t); b.oncontextmenu = e => e.preventDefault();
    b.onclick = async () => { if (long) return; audio(); if (!scenes[i]) { scenes[i] = grabAll(); sceneOn = i; showScenes(); store(); return say("Saved scene " + (i + 1)); } const me = ++job, r = full4(Volt.clean(tuned(scenes[i].loop))), old = [key, ...K.filter(k => k.cooks && k.n !== "Speed").map(k => k.v)]; if (playing) waiting(b);
      const s = scenes[i]; try { K.forEach(k => { if (k.cooks && s.knobs[k.n] !== undefined) k.v = s.knobs[k.n]; }); key = s.key; const pr = cookUp(r); [key] = old; K.filter(k => k.cooks && k.n !== "Speed").forEach((k, n) => k.v = old[n + 1]); const v = await pr; if (me !== job) return; v.then = () => wear(i, r); launch(v, when); } catch (e) { fail("That scene did not load. Tap again.", e); } }; return b; })); }
$("chain").onclick = () => { chain = !chain; press($("chain"), chain); if (chain && scenes.filter(Boolean).length < 2) say("Save two scenes first"); if (playing) queue(); };

/* layers tab: a small mixer. Arrows pull that one layer out of any other beat */
function slot(s, id, label, lo, hi, get, set, fmt) { const r = el("label"), i = el("input"), o = el("span"); r.className = "sl"; Object.assign(i, { type: "range", min: lo, max: hi, step: .01, value: get(), id }); o.textContent = fmt(get()); i.oninput = () => { let v = +i.value; if (lo < 0 && Math.abs(v) < .05) v = 0; set(v); o.textContent = fmt(v); setStrip(s); }; i.onchange = store; r.append(el("b", label), i, o); return r; }
function mixer() { if (!loop || $("p1").hidden) return; $("mix").replaceChildren(...strips.map((s, g) => { const d = el("div"), h = el("div"), m = el("div"), src = el("div"), has = loop.tracks.some(t => Volt.layerOf(t) === g); d.className = "lr"; h.className = "h"; m.className = "lm"; src.className = "src"; s.met = el("i"); m.append(s.met);
    s.lab = el("span", !has ? "Empty" : s.src >= 0 ? s.n + " " + (s.src + 1) : "Your own"); const go = k => { let i = s.src < 0 ? (k > 0 ? -1 : 0) : s.src; for (let n = 0; n < 16; n++) { i = (i + k + 16) % 16; if (borrow(g, i).length) break; } loop.tracks = loop.tracks.filter(t => Volt.layerOf(t) !== g).concat(borrow(g, i)); s.src = i; s.lab.textContent = s.n + " " + (i + 1); mark(-1); edit = -1; name = "Mixed beat"; build(false, when); remember(); };
    const p = el("button", "\u25c0", () => go(-1)), q = el("button", "\u25b6", () => go(1)); p.setAttribute("aria-label", s.n + " from the beat before"); q.setAttribute("aria-label", s.n + " from the next beat"); src.append(p, s.lab, q);
    s.mb = el("button", "M", () => { s.on = !s.on; layers(); }); s.sb = el("button", "S", () => { s.solo = !s.solo; layers(); }); const k = el("button", "Lock", () => { s.lock = !s.lock; press(k, s.lock); }); press(s.mb, !s.on); press(s.sb, s.solo); press(k, s.lock); s.mb.setAttribute("aria-label", "Mute " + s.n); s.sb.setAttribute("aria-label", "Solo " + s.n); k.setAttribute("aria-label", "Keep " + s.n + " when the beat changes"); h.append(src, s.mb, s.sb, k);
    d.append(h, m, slot(s, "lv" + g, "Level", 0, 1.4, () => s.level, v => s.level = v, v => Math.round(v * 100)), slot(s, "to" + g, "Filter", -1, 1, () => s.tone, v => s.tone = v, v => v < 0 ? "dark " + Math.round(-v * 100) : v > 0 ? "thin " + Math.round(v * 100) : "open"), slot(s, "di" + g, "Dirt", 0, 1, () => s.dirt, v => s.dirt = v, v => Math.round(v * 100))); return d; })); }
const showKey = () => { $("key").textContent = NAMES[(9 + key + 12) % 12] + (key ? " " + (key > 0 ? "+" : "") + key : ""); sockets(); };
const shiftKey = d => { key = clip(key + d, -6, 6); showKey(); build(); store(); }; $("kd").onclick = () => shiftKey(-1); $("ku").onclick = () => shiftKey(1);

/* storm pad: a finger bends the whole beat, and lets go clean */
const sc = $("storm"), sx = sc.getContext("2d"), MODE = { Filter: "Left is dark, right is thin, up squeals.", Crush: "Right crushes, up adds voltage.", Talk: "Left to right says A, E, I, O, U. Up says it louder.", Flange: "Right spins faster, up goes deeper.", Slice: "Left to right picks a slice of the loop. Up makes it shorter." }; let mode = "Filter", tip = null, bins = null, sliced = "";
Object.keys(MODE).forEach(m => { const b = el("button", m, () => { calm(); mode = m; [...$("modes").children].forEach(c => press(c, c === b)); $("stormhelp").textContent = MODE[m]; }); press(b, m === mode); $("modes").append(b); }); $("stormhelp").textContent = MODE.Filter;
function calm() { tip = null; for (const k in over) delete over[k]; sliced = ""; if (held && held.kind === "Slice") letGo(true); if (ac) { filter(); talk(); flange(); } }
function feel(e) { const r = sc.getBoundingClientRect(), x = clip((e.clientX - r.x) / r.width, 0, 1), y = clip(1 - (e.clientY - r.y) / r.height, 0, 1); tip = [x, y]; if (!ac) return;
  if (mode === "Filter") { const s = x * 2 - 1; over.sweep = Math.abs(s) < .06 ? 0 : s; over.Squeal = y * .9; filter(); } else if (mode === "Crush") { over.Crush = x; over.Voltage = y; shape(); } else if (mode === "Talk") { over.vowel = x; over.Talk = .02 + y * .4; talk(); } else if (mode === "Flange") { over.flRate = .1 * 60 ** x; over.Flange = y; flange(); }
  else { const S = live ? steps16(live) : 64, n = [1, 1, 2, 4][Math.min(3, Math.floor(y * 4))], from = Math.floor(x * 15.99) + Math.floor(phase() * S / 16) * 16, tag = Math.floor(x * 15.99) + "/" + n; if (tag !== sliced && playing) { sliced = tag; grab(null, "Slice", { from, n }); } } }
sc.onpointerdown = e => { sc.setPointerCapture(e.pointerId); audio(); if (!playing) say("Hit POWER first"); feel(e); }; sc.onpointermove = e => { if (tip) feel(e); }; sc.onpointerup = sc.onpointercancel = calm; sc.oncontextmenu = e => e.preventDefault();
function sky(t) { const d = Math.min(2, devicePixelRatio || 1), w = sc.clientWidth, h = sc.clientHeight; if (!w) return; if (sc.width !== Math.round(w * d) || sc.height !== Math.round(h * d)) { sc.width = Math.round(w * d); sc.height = Math.round(h * d); } sx.setTransform(d, 0, 0, d, 0, 0); sx.fillStyle = "#1f35ff"; sx.fillRect(0, 0, w, h);
  if (N && playing) { bins = bins || new Uint8Array(512); N.ear.getByteFrequencyData(bins); const n = 32; sx.fillStyle = "#4f62ff"; for (let i = 0; i < n; i++) { const a = Math.floor(2 * 1.18 ** i), v = bins[Math.min(400, a)] / 255; sx.fillRect(i * w / n + 1, h - v * h * .8, w / n - 2, v * h * .8); } }
  sx.strokeStyle = "#7f90ff"; sx.lineWidth = 1; sx.beginPath(); const cols = mode === "Slice" ? 16 : mode === "Talk" ? 5 : 2; for (let i = 1; i < cols; i++) { sx.moveTo(i * w / cols, 0); sx.lineTo(i * w / cols, h); } if (mode === "Slice") for (let i = 2; i < 4; i++) { sx.moveTo(0, h - i * h / 4); sx.lineTo(w, h - i * h / 4); } sx.stroke();
  if (tip) { const x = tip[0] * w, y = (1 - tip[1]) * h, ends = [[0, 0], [w, 0], [0, h], [w, h]]; sx.lineJoin = sx.lineCap = "round"; const ps = ends.map(([a, b]) => still.matches ? [[a, b], [x, y]] : zig(a, b, x, y, .14)); for (const [c, k] of [["#14163a", 8], ["#ffe500", 5], ["#fff", 2]]) { sx.strokeStyle = c; sx.lineWidth = k; for (const p of ps) { sx.beginPath(); p.forEach(([a, b], i) => i ? sx.lineTo(a, b) : sx.moveTo(a, b)); sx.stroke(); } } sx.fillStyle = "#fff"; sx.beginPath(); sx.arc(x, y, 14 + vol * 14, 0, 7); sx.fill(); } }

/* kept loops live in the page database */
$("keep").onclick = async () => { if (!loop || !db) return; $("keep").disabled = true; const n = kept.reduce((m, k) => Math.max(m, k.n), 0) + 1;
  try { await db.doc("loops/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).set({ n, at: Date.now(), recipe: JSON.stringify(loop) }); say("Kept as Loop " + n); } catch (e) { fail("That loop did not save.", e); } $("keep").disabled = false; };
function listKept() { $("kh").hidden = !kept.length; $("kept").replaceChildren(...kept.map(k => { const d = el("div"); d.className = "kept"; const x = el("button", "Delete", async () => { if (x.textContent === "Delete") { x.textContent = "Sure?"; setTimeout(() => x.textContent = "Delete", 2500); return; } try { await db.doc("loops/" + k.id).delete(); } catch (e) { fail("That loop did not delete.", e); } });
  d.append(el("button", "Loop " + k.n, () => { audio(); mark(-1); try { use(JSON.parse(k.recipe), "Loop " + k.n, true, null, -1); } catch (e) { fail("That loop could not be read.", e); } }), x); return d; })); }

/* sounds and bending */
function pads() { $("mictools").hidden = bucket !== "mic"; const bs = [...new Set(Volt.hits().map(h => h.bucket))];
  $("buckets").replaceChildren(...bs.map(b => { const x = el("button", b[0].toUpperCase() + b.slice(1), () => { bucket = b; pads(); }); x.setAttribute("aria-pressed", b === bucket); return x; }));
  $("pads").replaceChildren(...Volt.hits().filter(h => h.bucket === bucket).map(h => { const x = el("button", h.label, () => { edit = -1; bend = { ...bend, hit: h.id, job: h.job, pitch: 0, stretch: 1, crush: 0, drive: 0, length: 4, volume: 1, reverse: false, thump: 0, notes: null, pan: 0, lowpass: 18000, highpass: 20, mute: false, steps: DEFAULT[h.job] }; pads(); paintBend(); hear(); }); x.setAttribute("aria-pressed", h.id === bend.hit); return x; })); }
const SL = [["pitch", "Pitch", -36, 24, 1], ["stretch", "Stretch", .25, 4, .05], ["crush", "Crush", 0, 1, .01], ["drive", "Drive", 0, 1, .01], ["volume", "Volume", 0, 2, .05], ["pan", "Side", -1, 1, .05], ["lowpass", "Low pass", 80, 18000, 10], ["highpass", "High pass", 20, 8000, 10], ["length", "Length", .02, 4, .01], ["thump", "Thump", 0, 1, .01]];
const sl = {}, js = el("select"); js.id = "job"; js.style.cssText = "width:100%;min-height:44px;border:2px solid;border-radius:12px;background:#fff;padding:0 8px"; js.setAttribute("aria-label", "Job in the beat");
Object.keys(Volt.JOBS).forEach(j => { const o = el("option", "Use it as " + j); o.value = j; js.append(o); });
SL.forEach(([k, n, a, b, s]) => { const r = el("label"), i = el("input"), o = el("span"); r.className = "sl"; Object.assign(i, { type: "range", min: a, max: b, step: s, id: "s-" + k }); r.append(el("b", n), i, o); $("bend").append(r); sl[k] = [i, o]; i.oninput = () => { bend[k] = +i.value; if (k === "pitch" && bend.notes) { const d = +i.value - (bend.shift || 0); bend.notes = bend.notes.map(v => Math.min(108, Math.max(20, v + d))); bend.shift = +i.value; } o.textContent = i.value; bent(); }; });
$("bend").append(js); js.onchange = () => { const old = DEFAULT[bend.job]; bend.job = js.value; if (edit < 0 || bend.steps === old) bend.steps = DEFAULT[js.value]; bent(); };
$("rev").onclick = () => { bend.reverse = !bend.reverse; paintBend(); bent(); };
let bt; const bent = () => { clearTimeout(bt); bt = setTimeout(() => { if (edit >= 0) { own(bend); changed(); } else hear(); }, 160); };
function paintBend() { SL.forEach(([k]) => { const v = bend[k] ?? 0; sl[k][0].value = v; sl[k][1].textContent = sl[k][0].value; }); js.value = bend.job; $("rev").setAttribute("aria-pressed", !!bend.reverse); $("drop").disabled = !bend.hit; $("sn").textContent = bend.hit ? (edit >= 0 ? "In the loop: " : "") + Volt.byId[bend.hit].label : "Tap a sound, then bend it"; $("drop").textContent = edit >= 0 ? "Back to the loop" : "Drop it in the loop"; }
async function hear() { if (!bend.hit) return; audio(); try { const t = Volt.clean({ tracks: [{ ...bend, notes: null }] }).tracks[0], b = await Volt.cook(t, ac), s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 2 * t.volume; s.buffer = b; s.playbackRate.value = 2 ** (t.pitch / 12); s.connect(g); g.connect(N.cut); s.start(); } catch (e) { fail("That sound did not load. Tap it again.", e); } }
$("drop").onclick = () => { if (edit < 0) { if (!loop || loop.tracks.length >= 32) return say("The loop is full at 32 sounds."); loop.tracks.push(Volt.clean({ bars: loop.bars, tracks: [bend] }).tracks[0]); own(loop.tracks[loop.tracks.length - 1]); build(true); remember(); } edit = -1; bend = { ...bend }; paintBend(); tracks(); tab(2); };

/* the step grid: pick what a tap writes, then tap or drag across */
const BR = [["9", "Hit"], ["6", "Soft"], ["3", "Ghost"], ["d", "2"], ["r", "3"], ["q", "4"], ["z", "8"], ["u", "4 up"], ["v", "4 down"], [".", "Erase"]]; let brush = "9", clipb = null, dragging = null;
BR.forEach(([c, t]) => { const b = el("button", t, () => { brush = c; [...$("brush").children].forEach(x => press(x, x === b)); }); press(b, c === brush); $("brush").append(b); });
function setStep(t, i, c, m) { const was = t.steps[i], k = [...t.steps.slice(0, i)].filter(x => x !== ".").length; if (t.notes) { spread(t); if (was === "." && c !== ".") t.notes.splice(k, 0, m ?? t.notes[Math.max(0, k - 1)] ?? 48); else if (was !== "." && c === ".") { t.notes.splice(k, 1); if (!t.notes.length) t.notes = [m ?? 33]; } else if (m !== undefined) t.notes[k] = m; } t.steps = t.steps.slice(0, i) + c + t.steps.slice(i + 1); }
function show(b, t, i) { const c = t.steps[i], m = Volt.ROLL[c]; b.className = m ? "y" : c !== "." ? "x" : i % 8 < 4 ? "b" : ""; b.style.opacity = c !== "." && !m ? .45 + .55 * c / 9 : 1; b.textContent = m ? m[0] + (m[1] > 0 ? "\u2197" : m[1] < 0 ? "\u2198" : "") : ""; b.setAttribute("aria-label", Volt.byId[t.hit].label + " step " + (i + 1) + (c === "." ? " off" : m ? " drill of " + m[0] : " on")); }
let late; const soon = () => { clearTimeout(late); late = setTimeout(() => changed(), 120); };
function tracks() { if (!loop || $("p2").hidden) return; $("swing").value = loop.swing; $("swv").textContent = Math.round(loop.swing * 100); cells = []; lit = -1; bar = Math.min(bar, loop.bars - 1);
  $("bars").replaceChildren(...Array.from({ length: loop.bars }, (_, i) => { const b = el("button", "Bar " + (i + 1), () => { bar = i; tracks(); }); press(b, i === bar); return b; }));
  $("tracks").replaceChildren(...loop.tracks.map((t, n) => [t, n]).sort((a, b) => Volt.layerOf(a[0]) - Volt.layerOf(b[0])).map(([t, n]) => { const d = el("div"), h = el("div"), g = el("div"), lab = Volt.byId[t.hit].label, row = []; d.className = "tr"; h.className = "th"; g.className = "st";
    const m = el("button", "Mute", () => { t.mute = !t.mute; press(m, t.mute); changed(); }); press(m, t.mute);
    h.append(el("button", lab + ", " + t.job, () => { edit = n; bend = t; t.shift = 0; bucket = Volt.byId[t.hit].bucket; pads(); paintBend(); tab(3); $("sn").scrollIntoView({ block: "center" }); }), m, el("button", "Remove", () => { if (loop.tracks.length < 2) return say("A loop needs one sound."); loop.tracks.splice(loop.tracks.indexOf(t), 1); edit = -1; own(t); changed(); tracks(); }));
    for (let s = 0; s < 16; s++) { const i = bar * 16 + s, b = el("button"); b.write = c => { if (t.steps[i] === c) return; setStep(t, i, c); show(b, t, i); own(t); soon(); }; b.onpointerdown = e => { dragging = t.steps[i] === brush ? "." : brush; if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); }; b.onclick = () => { if (b.done) { b.done = false; return; } b.write(t.steps[i] === brush ? "." : brush); }; b.onpointerleave = e => { if (dragging !== null && e.buttons) { if (!b.done) { b.write(dragging); } } }; b.onpointerenter = e => { if (dragging !== null && e.buttons) b.write(dragging); }; show(b, t, i); g.append(b); row.push(b); }
    cells.push(row); d.append(h, g); return d; })); }
addEventListener("pointerup", () => dragging = null); addEventListener("pointercancel", () => dragging = null);
$("swing").oninput = () => { loop.swing = +$("swing").value; $("swv").textContent = Math.round(loop.swing * 100); soon(); };
const inBar = (t, f) => { spread(t); const a = bar * 16, now = [...t.steps.slice(a, a + 16)], before = [...t.steps.slice(0, a)].filter(x => x !== ".").length; let k = before; const list = now.map(c => [c, t.notes && c !== "." ? t.notes[k++] : null]), to = f(list); t.steps = t.steps.slice(0, a) + to.map(x => x[0]).join("") + t.steps.slice(a + 16); if (t.notes) { t.notes.splice(before, k - before, ...to.filter(x => x[0] !== ".").map(x => x[1] ?? 33)); if (!t.notes.length) t.notes = [33]; } };
$("copy").onclick = () => { clipb = loop.tracks.map(t => { let r; inBar(t, l => (r = l.map(x => [...x]), l)); return [t, r]; }); $("paste").disabled = false; say("Copied bar " + (bar + 1)); };
$("paste").onclick = () => { clipb.forEach(([t, r]) => { if (loop.tracks.includes(t)) inBar(t, () => r); }); strips.forEach(s => s.src = -1); changed(); tracks(); };
$("slide").onclick = () => { loop.tracks.forEach(t => inBar(t, l => [l[15], ...l.slice(0, 15)])); strips.forEach(s => s.src = -1); changed(); tracks(); };
$("thin").onclick = () => { loop.tracks.forEach(t => inBar(t, l => l.map(() => [".", null]))); strips.forEach(s => s.src = -1); changed(); tracks(); };

/* the Stompbox band: one room, one clock, one tempo for every app that types the same room name */
const SCH = 1;
const sync = window.createBoardSync ? createBoardSync({ app: "high-energy", schema: SCH, url: window.HE_BAND_URL || "wss://stompbox-lab-api-production.up.railway.app", exportState: () => ({ v: 1 }), loadState: () => {}, applyChange: got, onStatus: st => { band.on = st === "live"; if (st === "live") clock.start(); else { clock.stop(); band.state = band.on ? band.state : null; } $("bandsay").textContent = { live: "In room " + sync0(), connecting: "Joining the room", reconnecting: "Lost the band, trying again", "no room": "Not in a room. Every app that types the same room name plays in time together.", off: "The band is off.", "update needed": "In room " + sync0() }[st] || st; $("inband").hidden = st !== "live"; } }) : null;
function sync0() { try { return sync.room; } catch (e) { return ""; } }
const clock = window.createServerClock ? createServerClock({ send: m => sync.send(m.type, m) }) : { start() {}, stop() {}, now: () => Date.now() }, barMs = t => 240000 / t;
const barPos = (s, t) => { const p = s.pending; if (p) { const at = s.epoch + (p.atBar - s.barOffset) * barMs(s.tempo); if (t >= at) return p.atBar + (t - at) / barMs(p.tempo); } return s.barOffset + (t - s.epoch) / barMs(s.tempo); };
const mine = t => { let k = 1; while (t * k <= 110) k *= 2; return k; }; // a slow band gets double time from this pedal
const later = () => (ac.outputLatency || ac.baseLatency || 0) * 1000, acAt = ms => ac.currentTime + (ms - clock.now() - later()) / 1000;
function gridZero(v, ms) { const s = band.state, t = s.pending && ms >= s.epoch + (s.pending.atBar - s.barOffset) * barMs(s.tempo) - 1 ? s.pending.tempo : s.tempo, b = barPos(s, ms) * mine(t), into = ((b % v.recipe.bars) + v.recipe.bars) % v.recipe.bars; return acAt(ms) - into / v.recipe.bars * v.dur; } // when this loop's first step falls on the band's clock
function launchBand(v, how) { const s = band.state, soon2 = clock.now() + 70 + later(); let ms = soon2; const turn = s.pending && s.epoch + (s.pending.atBar - s.barOffset) * barMs(s.tempo);
  if (turn && turn > soon2 && Math.round(s.pending.tempo * mine(s.pending.tempo)) === Math.round(v.recipe.bpm) && s.pending.tempo !== s.tempo) ms = turn; else if (how !== "now" && playing && live) { const k = mine(s.tempo) / (how === "beat" ? .25 : how === "end" ? v.recipe.bars : 1), b = Math.ceil(barPos(s, soon2) * k - 1e-6) / k; ms = s.epoch + (b - s.barOffset) * barMs(s.tempo); }
  const at = acAt(ms), t0 = gridZero(v, ms + .5) + .0005; if (!playing || !live) { kill(live); live = play(v, at, t0); playing = true; seen = null; lamp(); arrive(v); queue(); } else swap(v, at, t0); }
function onBand(s) { band.state = s; const t = (s.pending || s).tempo, want = Math.min(400, Math.round(t * mine(t))); if (!loop) return; $("grooves").childNodes.forEach(b => press(b, b.textContent === (s.pending || s).groove)); const k = knob("Speed"); if (loop.bpm !== want) { loop.bpm = want; k.v = clip(want, k.lo, k.hi); if (lockBpm !== null) lockBpm = want; k.set(true); showBpm(); if (playing || s.playing) build(playing || band.go, "bar"); else build(); }
  else if (s.playing && !playing && ac && band.go) build(true); if (!s.playing && playing && band.was) { stop(); say("The band stopped"); } else if (s.playing && playing && !band.was) build(true, "bar"); band.was = s.playing; }
function bandGo() { band.go = true; sync.send("beat"); if (band.state && band.state.playing) build(true); else sync.send("transport", { action: "start" }); }
let bt2; function bandTempo(t) { clearTimeout(bt2); bt2 = setTimeout(() => { const k = band.state ? mine(band.state.tempo) : 1; sync.send("transport", { action: "tempo", tempo: clip(Math.round(t / k), 50, 200) }); }, 220); }
let sent = 0; function note(n, v) { if (!band.on || !sync) return; const t = performance.now(); if (t - sent < 28) return; sent = t; sync.send("show-note", { n: clip(Math.round(n), 0, 127), v, at: clock.now(), patch: "volt", fx: fxNow() }); }
const fxNow = () => ({ wah: knob("Talk").v > .02, dist: knob("Voltage").v > .03, chorus: knob("Flange").v > .02, trem: knob("Chop").v > .02, drive: knob("Voltage").v }); let fn; function fxNews() { if (!band.on) return; clearTimeout(fn); fn = setTimeout(() => sync.send("show-fx", { fx: fxNow() }), 150); }
function got(path, v) { if (path === "loop" && v && v.loop) { try { const r = Volt.clean(v.loop); $("got").replaceChildren(el("button", "Play the loop another phone sent: " + String(v.name || "Loop").slice(0, 40), () => { audio(); mark(-1); use(r, String(v.name || "Loop").slice(0, 40), true, null, -1); $("got").replaceChildren(); })); $("got").firstChild.className = "go"; say("A loop came in from the band"); } catch (e) { console.error(e); } } else if (path === "split") { band.split = !!v; press($("split"), band.split); layers(); } }
if (sync) {
  sync.on("pong", m => clock.pong(m)); sync.on("loop", m => { if (Array.isArray(m.grooves) && !$("grooves").children.length) m.grooves.map(String).forEach(g => $("grooves").append(el("button", g, () => sync.send("transport", { action: "groove", groove: g })))); if (m.state) onBand(m.state); });
  sync.on("seat", m => { band.seat = Math.max(0, m.seat | 0); band.count = Math.max(1, m.count | 0); $("phones").textContent = "This is High Energy phone " + (band.seat + 1) + " of " + band.count + "."; layers(); }); sync.on("show-note", m => { strike(1); if (m.n < 40) puff(1); }); sync.on("show-fx", () => {}); sync.on("roster", () => {});
  $("joinf").onsubmit = e => { e.preventDefault(); audio(); $("room").value = sync.setRoom($("room").value); $("room").blur(); }; $("leave").onclick = () => { stop(); $("room").value = sync.setRoom(""); };
  $("bandstop").onclick = () => sync.send("transport", { action: "stop" }); $("give").onclick = () => { sync.change("loop", { name, loop }); say("Loop sent to the band"); };
  $("split").onclick = () => { band.split = !band.split; press($("split"), band.split); layers(); sync.change("split", band.split); say(band.split ? "Each phone plays its own layers" : "Every phone plays everything"); };
  setInterval(() => { if (band.on && playing) sync.send("beat"); }, 8000); $("room").value = sync.room;
} else $("bandsay").textContent = "The band is not available here.";

/* Claude writes the recipe */
const RULES = `You write recipes for High Energy, a drum and bass pedal in a fast, dry, kitchen sink jungle style with soul: tight chopped breaks, drill edits, no reverb or echo, deep bass and warm electric piano chords. You cannot hear the sounds, so use the measurements. Reply with only one JSON object.
Shape: {"bpm":50-220,"bars":1|2|4,"swing":0-0.6,"tracks":[{"hit":"<id>","job":"kick|snare|hat|perc|bass|lead|texture","steps":"...","notes":[midi],"pitch":semitones -36..24,"thump":0-1,"reverse":false,"stretch":0.25-4,"crush":0-1,"drive":0-1,"lowpass":Hz,"highpass":Hz,"length":seconds,"volume":0-2,"pan":-1..1}]}
steps has one character per 16th note: . is silent, 1 to 9 is how hard, and these split one 16th into a drill: r 3 hits, q 4, z 8, u 4 rising in pitch, v 4 falling. Its length is 16, or 16 times bars. Steps 0,4,8,12 are the quarter notes.
notes only works on hits that have a note. It gives one MIDI note per sounding step, in order. Bass sits at 24 to 45, leads at 55 to 84. Keep every note in one key. With notes, leave pitch out.
Levels are set by job automatically, so volume is only a trim. thump gives a kick its punch: use 0.5 to 0.9 on kicks with drive 0.3 to 0.6. A highpass of 180 or more cleans snares. Kick, snare, bass, lead and texture cut themselves off at their next step. Any hit can do any job.
Unless asked otherwise use 160 to 190 bpm, 4 bars and 10 to 16 tracks. Layer break-kick and break-snare from the drums bucket with machine hits such as typewriter-01 and dot-matrix-01. Put main snares on steps 4 and 12, ghost snares and off-grid snares between them, and drills in bars 2 and 4. The house bass is modem-56k-01 with lowpass 420 and drive 0.4, doubled by sub-bass-01 on the same notes. Soul chords are named by chord and are in A minor: leave their pitch at 0, give them highpass 170, and use them in stabs. Use sounds from the electric bucket sparingly as zaps between hits. Keep everything short. Follow the words of the request first.`;
async function ask(change) {
  const words = $("say").value.trim(); if (!words || busy) { if (!words) say("Type what you want first."); return; }
  audio(); busy = true; $("mk").disabled = $("ch").disabled = true; say("Claude is building it");
  const list = Volt.hits().map(h => [h.id, h.bucket, h.job, h.seconds + "s", "brightness " + h.brightness + "Hz", h.note === null ? "no note" : "note " + h.note].join(" | ")).join("\n");
  try { const r = await sample.json(RULES + "\n\nSounds:\n" + list + (change ? "\n\nCurrent recipe, change only what the request asks for and return all of it:\n" + JSON.stringify(loop) : "") + "\n\nRequest from the player:\n" + words, { modelTier: "complex", cache: false });
    mark(-1); use(r, change ? "Changed beat" : "New beat", true, null, -1); }
  catch (e) { const c = e && e.code; fail(c === "not_granted" ? "Claude was not allowed, so no beat was made." : c === "rate_limited" ? "Claude is at its limit. Wait a bit and tap again." : "Claude did not send a usable beat. Tap again.", e); }
  busy = false; $("mk").disabled = $("ch").disabled = false;
}
$("mk").onclick = () => ask(false); $("ch").onclick = () => ask(true);

/* tilt: any knob or yellow button can follow the phone. A knob moves from where it is set toward its far end */
const WAYS = { right: ["\u25b6", "tilt right"], left: ["\u25c0", "tilt left"], away: ["\u25b2", "tip away"], near: ["\u25bc", "tip toward you"], shake: ["\u2248", "shake"] };
function badges() { const put = (w, n) => { let u = w.querySelector("u"); if (!tilt.map[n]) return u && u.remove(); if (!u) { u = el("u"); w.append(u); } u.textContent = WAYS[tilt.map[n]][0] + "\ufe0e"; }; K.forEach(k => put(k.w, k.n)); [...$("holds").children].forEach((b, i) => put(b, "hold:" + HOLDS[i])); }
function tiltPick(n, w) { const o = [undefined, ...Object.keys(WAYS)], v = o[(o.indexOf(tilt.map[n]) + 1) % o.length]; if (v) tilt.map[n] = v; else delete tilt.map[n]; badges(); say(n.replace("hold:", "") + ": " + (v ? WAYS[v][1] : "no tilt")); }
function feelMotion(e) { const g = e.accelerationIncludingGravity; if (!g || g.x == null) return; tilt.seen = performance.now(); const m = Math.hypot(g.x, g.y, g.z), a = tilt.now, k = a ? .25 : 1, f = (n, v) => a ? a[n] + (v - a[n]) * k : v; tilt.now = { x: f("x", g.x), y: f("y", g.y), z: f("z", g.z) }; if (Math.abs(m - 9.8) > 9) tilt.shake = 1; }
function lay() { let { x, y, z } = tilt.now; const s = tilt.sign || 1; x *= s; y *= s; z *= s; const a = ((screen.orientation && screen.orientation.angle) || 0) * Math.PI / 180, X = x * Math.cos(a) + y * Math.sin(a), Y = y * Math.cos(a) - x * Math.sin(a), d = 180 / Math.PI; return { roll: Math.atan2(-X, Math.hypot(Y, z)) * d, pitch: Math.atan2(Y, z) * d }; }
let awakeLock = null; async function stayAwake(on) { try { if (on && navigator.wakeLock) awakeLock = await navigator.wakeLock.request("screen"); else if (!on && awakeLock) { await awakeLock.release(); awakeLock = null; } } catch (e) {} }
function sense(on) { removeEventListener("devicemotion", feelMotion); if (on) addEventListener("devicemotion", feelMotion); }
function tiltOff() { tilt.on = false; for (const n in lean) { delete lean[n]; settle(n); } tilt.fired = null; if (held && held.tilted) letGo(); stayAwake(false); }
$("tilt").onclick = async () => { const b = $("tilt"); audio();
  if (tilt.on) { tiltOff(); sense(false); say("Tilt off"); } else if (!tilt.pick) { try { if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch (e) { console.warn(e); } tilt.seen = 0; tilt.now = null; sense(true); tilt.pick = true; say("Tap a knob or yellow button"); }
  else { tilt.pick = false; if (!Object.keys(tilt.map).length) { sense(false); say("Nothing picked for tilt"); } else if (!tilt.seen || performance.now() - tilt.seen > 1500) { sense(false); say("The phone sent no motion"); } else { tilt.sign = tilt.now.z < -2 ? -1 : 1; tilt.zero = lay(); tilt.on = true; tilt.shake = 0; stayAwake(true); say("Tilt is on from here"); } store(); }
  $("app").classList.toggle("picking", tilt.pick); b.classList.toggle("arm", tilt.pick); press(b, tilt.on); b.textContent = tilt.pick ? "Done, hold it level" : tilt.on ? "Tilt on" : "Tilt"; };
let cooked1 = 0, cookLater; function recook(n) { clearTimeout(cookLater); const go = () => { cooked1 = performance.now(); if (n === "Speed") { if (band.on) return; loop.bpm = Math.round(kv("Speed")); $("bpm").firstChild.textContent = $("bpm2").textContent = loop.bpm; } build(); }; const w = 450 - (performance.now() - cooked1); if (w <= 0) go(); else cookLater = setTimeout(go, w); } // these knobs change the loop itself, so they follow a moment behind
function settle(n) { const k = knob(n), v = kv(n); k.point(v); if (!ac || !loop) return; if (n === "Chaos") return; if (n === "Rate") { if (settle.rate !== Math.round(v)) { settle.rate = Math.round(v); rewob(); } } else if (k.cooks) recook(n); else k.fn(v); if (n === "Speed" && lean[n] === undefined) showBpm(); }
function lean1(t, dt) { tilt.shake = Math.max(0, tilt.shake - dt * 2.2); if (!tilt.on || !tilt.now) return; const p = lay(), z = tilt.zero; let pd = z.pitch - p.pitch; pd = ((pd + 540) % 360) - 180; const r = p.roll - z.roll, a = v => clip((v - 5) / 28, 0, 1), w = { right: a(r), left: a(-r), away: a(pd), near: a(-pd), shake: Math.min(1, tilt.shake * 1.6) }; let want = null;
  for (const n in tilt.map) { const m = w[tilt.map[n]]; if (n.startsWith("hold:")) { if (m > (tilt.fired === n ? .3 : .55) && !want) want = n; continue; }
    const k = knob(n), end = k.v > (k.lo + k.hi) / 2 + 1e-6 ? k.lo : k.hi, steps = { Speed: 24, Rate: k.hi - k.lo }[n] || (k.cooks ? 10 : 0); let v = k.v + (end - k.v) * m; if (steps) v = k.lo + Math.round((v - k.lo) / (k.hi - k.lo) * steps) / steps * (k.hi - k.lo); if (m === 0) { if (lean[n] !== undefined) { delete lean[n]; settle(n); } } else if (lean[n] === undefined || Math.abs(lean[n] - v) > (k.hi - k.lo) * .004) { lean[n] = v; settle(n); } }
  if (want !== (tilt.fired || null)) { if (held && held.tilted) letGo(); tilt.fired = want; if (want && playing && !held) { const i = HOLDS.indexOf(want.slice(5)); grab($("holds").children[i], HOLDS[i]); if (held) held.tilted = true; } } }

/* microphone: hold the button to sample, or tap it to start and tap again to stop. Takes are trimmed, leveled, cut on their hits and kept on this phone */
const LISTEN = 'registerProcessor("ears", class extends AudioWorkletProcessor { process(i) { if (i[0][0]) this.port.postMessage(i[0][0].slice()); return true; } });';
let ears = null, bits = null, latched = false, pressedAt = 0, down1 = false, shutLater, hushed = true, liveMic = false, bridge = 0, frac = 0, lastS = 0;
async function openMic() { if (ears) return ears; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("no mic");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), c = new AudioContext(), src = c.createMediaStreamSource(stream), mute = c.createGain(); mute.gain.value = 0; if (c.state !== "running") await c.resume(); let node; // its own context, because Firefox will not join a mic to one running at another rate
  try { const u = URL.createObjectURL(new Blob([LISTEN], { type: "text/javascript" })); await c.audioWorklet.addModule(u); URL.revokeObjectURL(u); node = new AudioWorkletNode(c, "ears"); node.port.onmessage = e => heard(e.data, c.sampleRate); } catch (e) { node = c.createScriptProcessor(2048, 1, 1); node.onaudioprocess = e => heard(e.inputBuffer.getChannelData(0).slice(), c.sampleRate); }
  src.connect(node); node.connect(mute); mute.connect(c.destination); return ears = { stream, c, rate: c.sampleRate }; }
function shutMic() { clearTimeout(shutLater); if (!ears || bits || liveMic) return; ears.stream.getTracks().forEach(t => t.stop()); ears.c.close(); ears = null; }
let chunk = []; function heard(x, rate) { if (bits) { bits.push(x); bits.n += x.length; if (bits.n > rate * 8) endTake(); }
  if (!liveMic || !ac) return; const step = rate / Volt.SR, all = new Float32Array(x.length + 1); all[0] = lastS; all.set(x, 1); let p = frac; for (; p < x.length; p += step) { const i = p | 0; chunk.push(all[i] + (all[i + 1] - all[i]) * (p - i)); } frac = p - x.length; lastS = x[x.length - 1];
  if (chunk.length < 1024) return; const b = new AudioBuffer({ numberOfChannels: 1, length: chunk.length, sampleRate: Volt.SR }), s = ac.createBufferSource(); b.copyToChannel(Float32Array.from(chunk), 0); chunk = []; const now = Math.ceil(ac.currentTime * Volt.SR); if (bridge < now || bridge > now + Volt.SR * .25) bridge = now + 1400; s.buffer = b; s.connect(N.live || (N.live = Object.assign(ac.createGain(), {}), N.live.connect(N.fx), N.live)); s.start(bridge / Volt.SR); bridge += b.length; }
function beginTake() { bits = []; bits.n = 0; clearTimeout(shutLater); if (hushed && ac) to(N.vol.gain, 0, .004); const b = $("mic"); b.classList.add("arm"); say("Sampling"); const t = performance.now(); clearInterval(beginTake.c); beginTake.c = setInterval(() => b.textContent = "Listening " + ((performance.now() - t) / 1000).toFixed(1), 100); b.textContent = "Listening 0.0"; }
function endTake() { if (!bits) return; const all = new Float32Array(bits.n); let p = 0; for (const x of bits) { all.set(x, p); p += x.length; } bits = null; latched = false; clearInterval(beginTake.c); const b = $("mic"); b.classList.remove("arm"); b.textContent = "Hold to sample"; if (ac) to(N.vol.gain, kv("Volume") ** 2, .01); clearTimeout(shutLater); shutLater = setTimeout(shutMic, 20000); keepTake(all, ears.rate); }
{ const b = $("mic"); b.oncontextmenu = e => e.preventDefault(); const go = async () => { audio(); if (bits) { endTake(); down1 = false; return; } down1 = true; pressedAt = performance.now(); if (ears) { ears.c.resume(); return beginTake(); } say("Opening the mic"); try { await openMic(); if (down1) { pressedAt = performance.now(); beginTake(); } else { say("Mic is ready, hold to sample"); shutLater = setTimeout(shutMic, 20000); } } catch (e) { down1 = false; fail(e && e.name === "NotAllowedError" ? "The mic was not allowed" : "No mic was found", e); } };
  const off = () => { if (!down1) return; down1 = false; if (!bits) return; if (performance.now() - pressedAt < 300) { latched = true; say("Tap again to stop"); } else endTake(); };
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); go(); }; b.onpointerup = b.onpointercancel = off; b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); go(); } }; b.onkeyup = e => { if (e.key === " " || e.key === "Enter") off(); }; }
function onsets(x) { const w = 256, n = Math.floor(x.length / w), e = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += x[j] * x[j]; return Math.sqrt(s / w); }), top = Math.max(...e), c = []; let last = -99; for (let i = 1; i < n; i++) { const before = (e[i - 1] + (e[i - 2] || 0) + (e[i - 3] || 0)) / 3; if (e[i] > top * .12 && e[i] > before * 1.7 + top * .02 && i - last > 13) { c.push([Math.max(0, (i - 1) * w), e[i] - before]); last = i; } }
  if (!c.length || c[0][0] > w * 8) c.unshift([0, 9]); return c.sort((a, b) => b[1] - a[1]).slice(0, 7).map(a => a[0]).sort((a, b) => a - b); }
function pitchOf(x) { const n = 2048, a = Math.min(Math.max(0, x.length - n * 2), Math.floor(x.length * .25)); if (x.length < n * 2) return null; let best = 0, at = 0, e = 0; for (let i = 0; i < n; i++) e += x[a + i] ** 2; const c = []; for (let l = 40; l < 700; l++) { let s = 0, f = 0; for (let i = 0; i < n; i++) { s += x[a + i] * x[a + i + l]; f += x[a + i + l] ** 2; } c[l] = s / Math.sqrt(e * f + 1e-9); if (c[l] > best) { best = c[l]; at = l; } } if (best < .6) return null; for (let l = 41; l < at; l++) if (c[l] > best * .93 && c[l] >= c[l - 1] && c[l] >= c[l + 1]) { at = l; break; } return Math.round(69 + 12 * Math.log2(Volt.SR / at / 440)); }
function keepTake(raw, rate) { const n = Math.floor(raw.length * Volt.SR / rate); let x = new Float32Array(n), dc = 0; for (const v of raw) dc += v; dc /= raw.length || 1; for (let i = 0; i < n; i++) { const p = i * rate / Volt.SR, w = p | 0; x[i] = raw[w] + ((raw[w + 1] ?? raw[w]) - raw[w]) * (p - w) - dc; }
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (n < 2000 || m < .004) return say("Too quiet, nothing kept"); let a = 0, b = n - 1; while (Math.abs(x[a]) < m * .07) a++; while (Math.abs(x[b]) < m * .025) b--; a = Math.max(0, a - 90); b = Math.min(n, b + 900); x = x.slice(a, b); if (x.length < 1200) return say("Too short, nothing kept"); for (let i = 0; i < x.length; i++) x[i] *= .9 / m * Math.min(1, i / 60, (x.length - i) / 300);
  const t = { id: "mic-" + Date.now().toString(36), n: takes.reduce((k, t) => Math.max(k, t.n), 0) + 1, data: x, cuts: onsets(x), note: pitchOf(x) ?? 60 }; if (takes.length >= 24) forget(takes[0]); addTake(t); shelf("readwrite", s => s.put(t)).catch(e => { console.error(e); say("Take " + t.n + " is only here until you close"); }); takeOn = t.id; bank = 4; bucket = "mic"; sockets(); pads(); strike(6); puff(8); say("Take " + t.n + ", " + t.cuts.length + (t.cuts.length === 1 ? " hit" : " hits")); }
function addTake(t) { takes.push(t); const L = t.data.length, z = (a, b) => { let c = 0; for (let i = a + 1; i < b; i++) if (t.data[i] > 0 !== t.data[i - 1] > 0) c++; return Math.round(c / 2 / ((b - a) / Volt.SR)); }, h = (id, label, job, a, b) => ({ id, label, bucket: "mic", job, at: a, samples: b - a, seconds: Math.round((b - a) / Volt.SR * 100) / 100, brightness: z(a, b), note: t.note }); Volt.addTake(t.id, t.data, [h(t.id, "Take " + t.n, "lead", 0, L), ...t.cuts.map((c, i) => h(t.id + "-c" + (i + 1), "Take " + t.n + " cut " + (i + 1), "perc", c, Math.min(L, i + 1 < t.cuts.length ? t.cuts[i + 1] : L)))]); }
function forget(t) { takes = takes.filter(x => x !== t); const mine = q => q.hit === t.id || q.hit.startsWith(t.id + "-c"); if (loop && loop.tracks.some(mine)) { loop.tracks = loop.tracks.filter(q => !mine(q)); if (!loop.tracks.length) loop = full4(Volt.clean(BEATS[0])); build(); remember(); } past = past.filter(s => !s.includes(t.id)); $("undo").disabled = $("undo2").disabled = !past.length; Volt.dropTake(t.id); shelf("readwrite", s => s.delete(t.id)).catch(e => console.error(e)); }
function shelf(how, f) { return new Promise((ok, no) => { const q = indexedDB.open("high-energy-mic", 1); q.onupgradeneeded = () => q.result.createObjectStore("takes", { keyPath: "id" }); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, t = d.transaction("takes", how), r = f(t.objectStore("takes")); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; }); }
async function loadTakes() { try { (await shelf("readonly", s => s.getAll())).sort((a, b) => a.n - b.n).forEach(addTake); } catch (e) { console.error(e); } }
$("hush").onclick = () => { hushed = !hushed; press($("hush"), hushed); };
$("livemic").onclick = async () => { audio(); if (!liveMic) { try { await openMic(); } catch (e) { return fail("The mic was not allowed", e); } liveMic = true; bridge = 0; say("Live mic, use headphones"); } else { liveMic = false; shutMic(); say("Live mic off"); } press($("livemic"), liveMic); };
$("droptake").onclick = () => { const b = $("droptake"), t = takes.find(t => t.id === takeOn) || takes[takes.length - 1]; if (!t) return say("No take to delete"); if (b.textContent !== "Sure?") { b.textContent = "Sure?"; setTimeout(() => b.textContent = "Delete this take", 2500); return; } b.textContent = "Delete this take"; forget(t); takeOn = null; if (bend.hit && !Volt.byId[bend.hit]) bend = { ...bend, hit: null }; if (!takes.length) bucket = "drums"; sockets(); redraw(); pads(); say("Take " + t.n + " deleted"); };
$("chopin").onclick = () => { const t = takes.find(t => t.id === takeOn) || takes[takes.length - 1]; if (!t) return say("Sample something first"); audio(); const n = t.cuts.length, grid = Array.from({ length: n }, () => Array(64).fill(".")), order = Array.from({ length: 8 }, (_, i) => i % n); let at = 0;
  for (let s = 0; s < 64; s++) { const b = s % 16, end = s % 32 >= 28; if (Math.random() > (b % 4 === 0 ? .55 : b % 2 === 0 ? .7 : end ? .55 : .16)) continue; if (Math.random() < .25) at = Math.floor(Math.random() * 8); grid[order[at % 8]][s] = end && Math.random() < .5 ? pick("rquv") : pick("9987"); at++; }
  loop.tracks = loop.tracks.filter(q => !(q.chop && q.hit.startsWith("mic-"))); grid.forEach((g, i) => { if (loop.tracks.length < 32 && g.some(c => c !== ".")) { const q = Volt.clean({ bars: 4, tracks: [{ hit: t.id + "-c" + (i + 1), job: "perc", steps: g.join(""), pan: (i % 2 ? .25 : -.25), volume: 1.25 }] }).tracks[0]; q.chop = 1; loop.tracks.push(q); } }); strips[2].src = -1; mark(-1); build(true, "bar"); remember(); redraw(); say("Take " + t.n + " is in the beat"); };
addEventListener("pagehide", () => { liveMic = false; bits = null; shutMic(); });

/* memory: the pedal comes back the way it was left */
const MEM = "elisha-gray-session"; let st0; function store() { clearTimeout(st0); st0 = setTimeout(() => { if (!loop) return; try { localStorage.setItem(MEM, JSON.stringify({ ...grabAll(), volume: knob("Volume").v, lockBpm, when, scenes, sceneOn })); } catch (e) {} }, 400); }
const recall = () => { try { return JSON.parse(localStorage.getItem(MEM)); } catch (e) { return null; } };
/* start up, and keep state when a new version loads */
async function boot(s) {
  try { await Volt.load("2026-12-20-green-sound-archive-v2.json"); } catch (e) { return fail("The sound list did not load. Reload the page.", e); }
  $("cred").textContent = "Drums are Virtuosity Drums by Versilian Studios and Karoryfer Samples, CC0. Printer, scanner, typewriter and phone recordings are CC0, from Freesound. Electric piano is the Wurlitzer EP200 by Greg Sullivan, CC BY 3.0, trimmed, stacked into chords and driven here, github.com/sfzinstruments/GregSullivan.E-Pianos. Modem sounds are by ToneDeff BBS, CC BY 4.0, cut and leveled here, github.com/tonedeffbbs/modem-handshakes. Electric sounds are made from math.";
  await loadTakes();
  s = s && s.loop ? s : recall(); pads(); showKey(); let ok = false;
  if (s && s.loop) try { if (Array.isArray(s.scenes)) scenes = Array.from({ length: 8 }, (_, i) => { const x = s.scenes[i]; try { return x && x.loop ? { ...x, name: String(x.name).slice(0, 40), knobs: x.knobs || {}, loop: full4(Volt.clean(x.loop)) } : null; } catch (e) { return null; } }); if (["bar", "beat", "now", "end"].includes(s.when)) { when = s.when; $("when").textContent = "Switch on: " + ({ now: "tap", end: "loop end" }[when] || when); } if (Number.isFinite(s.volume)) { knob("Volume").v = clip(s.volume, 0, 1); knob("Volume").set(true); } dress(s); const l = Number.isFinite(s.lockBpm) ? clip(s.lockBpm, 100, 220) : null, n = String(s.name || "Your loop").slice(0, 40); use(s.loop, n, false); lockBpm = l; showBpm(); const i = BEATS.findIndex((_, j) => n === "Beat " + (j + 1)); mark(i); ok = true; } catch (e) { console.error(e); }
  if (!ok) use(BEATS[0], "Beat 1", false, null, 0); past = []; $("undo").disabled = $("undo2").disabled = true; if (s && s.say) $("say").value = s.say; showScenes(); layers(); if (sync) sync.connect();
}
$("ask").hidden = true; $("keep").hidden = true;
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ ...grabAll(), volume: knob("Volume").v, lockBpm, when, scenes, say: $("say").value }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
if (window.claude && claude.use) {
  claude.use("sample").then(x => { sample = x; $("ask").hidden = !x; });
  claude.use("db").then(x => { db = x; if (!x) return; $("keep").hidden = false; x.collection("loops").onSnapshot(q => { kept = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.n - b.n); listKept(); }, e => fail("Kept loops did not load.", e)); });
}else { // GREEN PHONE EDIT: on the website, kept loops live in this browser
  const K0 = "elisha-gray-loops", all = () => { try { return JSON.parse(localStorage.getItem(K0)) || {}; } catch (e) { return {}; } }, cbs = [];
  const tell = () => { const a = all(); cbs.forEach(f => f({ docs: Object.keys(a).map(id => ({ id, data: () => a[id] })) })); }, save = a => { localStorage.setItem(K0, JSON.stringify(a)); tell(); };
  db = { doc: path => { const id = path.split("/")[1]; return { set: async v => { const a = all(); a[id] = v; save(a); }, delete: async () => { const a = all(); delete a[id]; save(a); } }; },
    collection: () => ({ onSnapshot: f => { cbs.push(d => { kept = d.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => a.n - b.n); listKept(); }); tell(); } }) };
  try { localStorage.setItem(K0 + "-test", "1"); localStorage.removeItem(K0 + "-test"); $("keep").hidden = false; db.collection("loops").onSnapshot(); } catch (e) { db = null; }
}

}
