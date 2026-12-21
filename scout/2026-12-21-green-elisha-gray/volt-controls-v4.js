// GREEN PHONE EDIT: High Energy controls v4, website build. Adds the BPM readout, tap tempo and speed lock. Kept loops save in the browser when the Claude page tools are missing. Adds the Effects pedal, matched effect levels, live meters, speaker and smoke.
"use strict";
{
const $ = id => document.getElementById(id), el = (t, txt, on) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (on) e.onclick = on; return e; };
const DEFAULT = { kick: "9.9.......9.....", snare: "....9.......9...", hat: "8.6.8.6.8.6.8.6.", perc: "...6..6....6..6.", bass: "9.....9...9.....", lead: "9.....7.....7...", texture: "9..............." };
let loop = null, name = "", cur = 0, live = null, next = null, ac = null, playing = false, job = 0, pass = 0, bar = 0, bucket = "drums", N = null, tune;
let bend = { hit: null, job: "snare", steps: "", pitch: 0, stretch: 1, crush: 0, drive: 0, length: 4, reverse: false, volume: 1 }, edit = -1, db = null, sample = null, kept = [], busy = false;
const say = m => $("now").textContent = m, fail = (m, e) => { console.error(e); say(m); };

/* sound out: no echo and no reverb anywhere in this chain */
function audio() {
  if (!ac) {
    ac = new AudioContext({ sampleRate: Volt.SR });
    const G = v => { const g = ac.createGain(); g.gain.value = v; return g; }, F = (t, f) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; return b; };
    N = { main: G(1), fx: G(1), trim: G(1), ear: ac.createAnalyser(), lowEar: ac.createAnalyser(), low: F("lowpass", 140), cut: F("highpass", 10), filt: F("lowpass", 18000), shaper: ac.createWaveShaper(), chop: G(1), chopAmt: G(0), bass: F("lowshelf", 130), vol: G(.7), lim: ac.createDynamicsCompressor(), safe: ac.createWaveShaper() };
    N.safe.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, a = Math.abs(x); return a < .7 ? x : Math.sign(x) * (.7 + .27 * Math.tanh((a - .7) / .27)); }); // never clips
    N.lim.threshold.value = -6; N.lim.ratio.value = 12; N.lim.attack.value = .002; N.lim.release.value = .06; N.bass.gain.value = 0;
    [N.main, N.cut, N.filt, N.shaper, N.trim, N.chop, N.bass, N.vol, N.lim, N.safe, ac.destination].reduce((x, y) => (x.connect(y), y));
    N.ear.fftSize = N.lowEar.fftSize = 1024; N.safe.connect(N.ear); N.safe.connect(N.low); N.low.connect(N.lowEar); N.fx.connect(N.cut); N.fx.gain.value = fxGain(); // the meters and the speaker follow the real output
    N.chopAmt.connect(N.chop.gain); K.slice(5).forEach(k => k.set()); // the first five change the loop itself
  }
  if (ac.state !== "running") ac.resume(); return ac;
}
const to = (p, v) => p.setTargetAtTime(v, ac.currentTime, .012);
const phaseOf = (v, t) => (((t - v.t0) / v.buf.duration) % 1 + 1) % 1, phase = () => playing && live ? phaseOf(live, ac.currentTime) : 0;
const kill = v => { if (v && v.src) { for (const s of [v.src, v.gate]) { try { s.stop(); } catch (e) {} s.disconnect(); } v.src = null; } };
function play(v, at, p) { // v is {buf, gateBuf, recipe}. It starts at time at, from point p in the loop
  const mk = (b, d) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(d); s.start(at, p * b.duration); return s; };
  v.src = mk(v.buf, N.main); v.gate = mk(v.gateBuf, N.chopAmt); v.t0 = at - p * v.buf.duration; return v;
}
function stop() { kill(live); kill(next); next = null; playing = false; pass++; letGo(); lamp(); }
function start(v, p) { audio(); kill(live); kill(next); next = null; live = play(v, ac.currentTime + .01, p); playing = true; seen = null; lamp(); queue(); }
function lamp() { $("app").classList.toggle("on", playing); $("stomp").setAttribute("aria-pressed", playing); }
const mod = () => ({ tight: knob("Tight").v, soul: knob("Soul").v, sparks: knob("Sparks").v, fx: fxGain() });
function loud(x) { let s = 0, n = 0; for (let i = 0; i < x.length; i += x.length > 20000 ? 5 : 1) { s += x[i] * x[i]; n++; } return Math.sqrt(s / n); }
async function cookUp(recipe) {
  const buf = await Volt.render(recipe, mod()), gateBuf = new AudioBuffer({ numberOfChannels: 1, length: buf.length, sampleRate: buf.sampleRate }), g = gateBuf.getChannelData(0), st = buf.length / (recipe.bars * 16);
  for (let i = 0; i < g.length; i++) { const f = i / st % 1; g[i] = f < .5 ? 0 : -Math.min(1, (f - .5) * 25, (1 - f) * 25); } // Chop follows the 16ths
  return { buf, gateBuf, recipe, rms: loud(buf.getChannelData(0)) };
}
let lane = Promise.resolve();
async function build(go) { // newest request wins
  const me = ++job;
  try { const wait = lane; let done; lane = new Promise(f => done = f); await wait; let v; try { if (me !== job) return; v = await cookUp(loop); } finally { done(); } if (me !== job) return; // one render at a time, stale ones are skipped
    if (go || playing) start(v, playing ? phase() : 0); else live = v; say(name); } // the readout shows the speed now
  catch (e) { if (me === job) fail("A sound did not load. Tap again to retry.", e); }
}
async function queue() { // while one pass plays, the next one is chopped up and lined up on the seam
  const me = ++pass, c = knob("Chaos").v; if (c < .02 && live.recipe === loop) return;
  try { const v = await cookUp(c < .02 ? loop : Volt.mutate(loop, c)); if (me !== pass || !playing || !live) return;
    const d = live.buf.duration, at = live.t0 + Math.ceil((ac.currentTime + .06 - live.t0) / d) * d; live.src.stop(at); live.gate.stop(at); next = play(v, at, 0); }
  catch (e) { console.error(e); }
}
function turnOver() { if (next && ac.currentTime >= next.t0) { const old = live; live = next; next = null; setTimeout(() => kill(old), 200); queue(); } }
function use(r, n, go) { loop = Volt.clean(r); if (lockBpm !== null) loop.bpm = lockBpm; name = n; bar = 0; edit = -1; const s = knob("Speed"); s.v = loop.bpm; s.set(true); showBpm(); build(go); tracks(); paintBend(); }
$("stomp").onclick = () => { audio(); if (playing) stop(); else if (live) start(live, 0); else if (loop) build(true); };

/* knobs: drag up or down, or arrow keys */
class Knob {
  constructor(n, lo, hi, v, at, c, fn) { Object.assign(this, { n, lo, hi, v, fn, zero: v }); const w = el("div"); w.className = "k"; w.style.cssText = `left:${at[0] / 4}%;top:${at[1] / 6.36}%;--c:${c};--m:${c === "#fff" || c === "#ffe500" ? "#ff4a1c" : "#fff"}`; this.i = el("i"); w.append(this.i, el("span", n)); this.w = w; w.tabIndex = 0; w.setAttribute("role", "slider"); w.setAttribute("aria-label", n); w.setAttribute("aria-valuemin", lo); w.setAttribute("aria-valuemax", hi); $("knobs").append(w);
    let y, x, s; w.onpointerdown = e => { w.setPointerCapture(e.pointerId); y = e.clientY; x = e.clientX; s = this.v; }; w.onpointermove = e => { if (y == null) return; this.v = Math.min(hi, Math.max(lo, s + (y - e.clientY + e.clientX - x) / 140 * (hi - lo))); this.set(); }; w.onpointerup = w.onpointercancel = () => y = null;
    w.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); this.v = Math.min(hi, Math.max(lo, this.v + d * (hi - lo) / 40)); this.set(); } }; this.set(true); }
  set(quiet) { this.i.style.transform = `rotate(${-135 + 270 * (this.v - this.lo) / (this.hi - this.lo)}deg)`; this.w.setAttribute("aria-valuenow", Math.round(this.v * 100) / 100); if (!quiet) this.fn(this.v); }
}
const retune = () => { clearTimeout(tune); tune = setTimeout(() => build(), 160); }, knob = n => K.find(k => k.n === n);
function curve(c, d) { const q = 2 ** (6 - 4.6 * c), g = 1 + d * 20; return x => { if (d >= .03) x = Math.tanh(x * g); return c >= .03 ? Math.round(x * q) / q : x; }; }
function shape() { // Voltage and Crush add dirt, then get pulled back to the level that went in
  if (!ac) return; const c = knob("Crush").v, d = knob("Voltage").v, f = curve(c, d), dirty = c >= .03 || d >= .03; let a = 0, b = 0;
  N.shaper.curve = dirty ? Float32Array.from({ length: 4097 }, (_, i) => f(i / 2048 - 1)) : null;
  for (let x = -.9; x <= .9; x += .01) { const w = Math.exp(-x * x / .18); a += w * x * x; b += w * f(x) ** 2; } // the beat sits near 0.3 on average
  const sq = knob("Squeal").v, wet = Math.max(c, d, sq * .7), fit = (dirty ? Math.sqrt(a / Math.max(b, 1e-6)) * (1 - .25 * d) : 1) * (1 - .5 * sq); to(N.trim.gain, fit * (1 + wet * (fxGain() - 1)));
}
const fx = f => v => { if (ac) f(v); }, B = "#1f35ff", O = "#ff4a1c", Y = "#ffe500", W = "#fff", X = [56, 113.6, 171.2, 228.8, 286.4, 344];
const K = [
  new Knob("Speed", 100, 220, 172, [X[0], 273], O, v => { if (lockBpm !== null) lockBpm = Math.round(v); showBpm(); if (!loop || Math.round(v) === Math.round(loop.bpm)) return; loop.bpm = Math.round(v); retune(); }),
  new Knob("Chaos", 0, 1, .35, [X[1], 273], Y, () => { if (playing) { clearTimeout(tune); tune = setTimeout(() => { if (playing && !next) queue(); }, 200); } }),
  new Knob("Tight", 0, 1, .2, [X[2], 273], B, retune),
  new Knob("Soul", 0, 2, 1, [X[3], 273], O, retune),
  new Knob("Sparks", 0, 2, 1, [X[4], 273], Y, retune),
  new Knob("Volume", 0, 1, .85, [X[5], 273], W, fx(v => to(N.vol.gain, v * v))),
  new Knob("Filter", 0, 1, 1, [X[0], 330], B, fx(v => to(N.filt.frequency, 120 * 2 ** (v * 7.2)))),
  new Knob("Squeal", 0, 1, 0, [X[1], 330], W, fx(v => { to(N.filt.Q, v * 14); shape(); })),
  new Knob("Voltage", 0, 1, 0, [X[2], 330], Y, shape),
  new Knob("Crush", 0, 1, 0, [X[3], 330], B, shape),
  new Knob("Bass", -1, 1, 0, [X[4], 330], W, fx(v => to(N.bass.gain, v * 11))),
  new Knob("Chop", 0, 1, 0, [X[5], 330], O, fx(v => to(N.chopAmt.gain, v)))];
$("zero").onclick = () => K.forEach(k => { if (k.n === "Speed" || k.v === k.zero) return; k.v = k.zero; k.set(); }) || setPedal(.6);

/* BPM readout: tap it twice or more to set the speed, hold it to lock the speed across beats. GREEN PHONE EDIT */
let lockBpm = null, taps = [], pressT, longDone = false;
function showBpm() { const b = $("bpm"); b.firstChild.textContent = Math.round(knob("Speed").v); b.lastChild.textContent = lockBpm !== null ? "LOCK" : "BPM"; b.classList.toggle("lock", lockBpm !== null); b.setAttribute("aria-pressed", lockBpm !== null); }
function setBpm(v) { const s = knob("Speed"); s.v = Math.round(Math.min(220, Math.max(100, v))); s.set(); }
function tap() {
  const t = performance.now(), b = $("bpm"); if (taps.length && t - taps[taps.length - 1] > 1500) taps = []; taps.push(t); if (taps.length > 6) taps.shift();
  b.classList.add("tap"); setTimeout(() => b.classList.remove("tap"), 90); if (taps.length < 2) return say("Tap again");
  const gap = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); let v = 60000 / gap; while (v < 100) v *= 2; while (v > 220) v /= 2; setBpm(v); // slow taps count double, for half time
}
function lockIt() { lockBpm = lockBpm === null ? Math.round(knob("Speed").v) : null; taps = []; showBpm(); say(lockBpm !== null ? "Speed locked at " + lockBpm : "Speed unlocked"); }
{ const b = $("bpm"); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); longDone = false; clearTimeout(pressT); pressT = setTimeout(() => { longDone = true; lockIt(); }, 600); };
  b.onpointerup = () => { clearTimeout(pressT); if (!longDone) tap(); }; b.onpointercancel = () => clearTimeout(pressT); b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) tap(); } else if (e.key === "l" || e.key === "L") lockIt(); }; }

/* Effects pedal: rock it up or down. The marked spot is level with the beat */
let pedal = .6, pt; const fxGain = () => (pedal / .6) ** 1.6;
function setPedal(v, quiet) {
  pedal = Math.min(1, Math.max(0, v)); const p = $("pedal"), t = pedal, y0 = 4 + t * 26, y1 = 74 + t * 8, a = 6 + t * 12, b = 14 - t * 5; // the far edge drops as the toe goes down
  p.setAttribute("aria-valuenow", Math.round(pedal * 100)); $("plate").setAttribute("d", `M${a} ${y0}H${58 - a + 2}L${60 - b + 2} ${y1}H${b - 2}Z`);
  $("ribs").setAttribute("d", [.16, .3, .44, .58, .72, .86].map(k => { const l = a + (b - 2 - a) * k + 5, r = 60 - a + (62 - b - 60 + a) * k - 5; return `M${l} ${y0 + (y1 - y0) * k}H${r}`; }).join("")); $("level").setAttribute("y", 80 - 72 * t); $("level").setAttribute("height", 72 * t);
  if (quiet) return; if (ac) { to(N.fx.gain, fxGain()); shape(); } clearTimeout(pt); pt = setTimeout(() => { if (loop && loop.tracks.some(t => Volt.byId[t.hit].bucket === "electric")) build(); }, 250);
}
{ const p = $("pedal"); let y = null, v0; p.onpointerdown = e => { p.setPointerCapture(e.pointerId); y = e.clientY; v0 = pedal; }; p.onpointermove = e => { if (y !== null) setPedal(v0 + (y - e.clientY) / 110); }; p.onpointerup = p.onpointercancel = () => y = null;
  p.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setPedal(pedal + d * .05); } }; setPedal(.6, true); }

/* hold buttons: the loop keeps running silently underneath, so letting go lands back in time */
let held = null;
function letGo() { if (!held) return; try { held.s.stop(ac.currentTime + .004); } catch (e) {} held.b.classList.remove("hit"); held = null; N.main.gain.cancelScheduledValues(ac.currentTime); N.main.gain.setTargetAtTime(1, ac.currentTime, .002); }
function grab(b, kind) {
  audio(); letGo(); if (!playing || !live) return say("Hit POWER first");
  const buf = live.buf, n = loop.bars * 16, st = buf.length / n, p = phase(), from = Math.floor(Math.floor(p * n) * st), s = ac.createBufferSource(), now = ac.currentTime; b.classList.add("hit");
  if (kind === "Back") { if (!live.rev) { live.rev = new AudioBuffer({ numberOfChannels: 2, length: buf.length, sampleRate: buf.sampleRate }); for (let c = 0; c < 2; c++) live.rev.copyToChannel(buf.getChannelData(c).slice().reverse(), c); } s.buffer = live.rev; s.loop = true; s.start(now, (1 - p) % 1 * buf.duration); }
  else if (kind === "Half") { s.buffer = buf; s.loop = true; s.playbackRate.value = .5; s.start(now, p * buf.duration); }
  else { const len = Math.max(64, Math.round(st / { Stutter: 1, Drill: 2, Buzz: 4, Zap: 16 }[kind])), y = new AudioBuffer({ numberOfChannels: 2, length: len, sampleRate: buf.sampleRate }), f = Math.min(40, len >> 3);
    for (let c = 0; c < 2; c++) { const x = new Float32Array(len), d = buf.getChannelData(c); for (let i = 0; i < len; i++) x[i] = d[(from + i) % d.length] * Math.min(1, i / f, (len - i) / f); y.copyToChannel(x, c); }
    s.buffer = y; s.loop = true; if (kind === "Zap") { s.playbackRate.setValueAtTime(4, now); s.playbackRate.exponentialRampToValueAtTime(.3, now + 1.2); } s.start(now); }
  const lv = ac.createGain(), slice = kind === "Back" || kind === "Half" ? 0 : loud(s.buffer.getChannelData(0)); lv.gain.value = !slice ? .9 : Math.min(1.3, .85 * live.rms / Math.max(slice, .02)) * (kind === "Zap" ? .72 : kind === "Buzz" ? .8 : 1); // a repeated slice is matched to the beat
  s.connect(lv); lv.connect(N.fx); N.main.gain.cancelScheduledValues(now); N.main.gain.setTargetAtTime(0, now, .002); held = { s, b }; strike(5); puff(6);
}
["Stutter", "Drill", "Buzz", "Zap", "Back", "Half"].forEach(k => { const b = el("button", k); b.setAttribute("aria-label", "Hold for " + k); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); grab(b, k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (held && held.b === b) letGo(); }; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); grab(b, k); } }; b.onkeyup = b.onblur = () => { if (held && held.b === b) letGo(); }; $("holds").append(b); });

/* sockets: each one plays a sound live, through the knobs */
[["Kick", "break-kick-01"], ["Snare", "break-snare-01"], ["Crack", "tight-snare-01"], ["Hat", "break-hat-01"], ["Open", "break-hat-open"], ["Tom", "tom-low-01"], ["Print", "dot-matrix-01"], ["Zap", "zap-01"], ["Coil", "coil-note-01"], ["Storm", "lightning-01"], ["Am9", "soul-chord-am9"], ["Fmaj", "soul-chord-fmaj9"], ["Em9", "soul-chord-em9"], ["Bass", "modem-56k-01"]].forEach(([t, id]) => { const b = el("button", t); b.setAttribute("aria-label", "Socket " + t + ", plays a sound"); b.onpointerdown = () => { b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 140); poke(id, b); }; b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); poke(id, b); } }; $("ports").append(b); });
async function poke(id, b) { audio(); const r = b.getBoundingClientRect(); bolt(...spot(200, 40), r.x + r.width / 2, r.y + r.height / 2, 3, 130); try { const t = Volt.clean({ tracks: [{ hit: id, steps: "9", ...(id === "modem-56k-01" ? { lowpass: 420, drive: .4, pitch: 33 - Volt.byId[id].note } : {}) }] }).tracks[0], x = await Volt.cook(t, ac), s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = Volt.byId[id].brightness > 2500 ? .9 : 1.3; s.buffer = x; s.playbackRate.value = 2 ** (t.pitch / 12); s.connect(g); g.connect(N.fx); s.start(); } catch (e) { fail("That socket blew. Tap it again.", e); } }

/* lightning: every drum hit throws a bolt, drawn over the whole page */
const cv = $("bolts"), cx = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), rnd = (a, b) => a + Math.random() * (b - a); let bolts = [], seen = null, idle = 0, dirty = false;
const spot = (x, y) => { const r = $("beast").getBoundingClientRect(); return [r.x + x / 400 * r.width, r.y + y / 636 * r.height]; };
function zig(x0, y0, x1, y1, rough) { let p = [[x0, y0], [x1, y1]]; for (let d = Math.hypot(x1 - x0, y1 - y0) * rough; d > 4; d /= 2) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = rnd(-d, d); q.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) / L * o, (a[1] + b[1]) / 2 + (b[0] - a[0]) / L * o], b); } p = q; } return p; }
function bolt(x0, y0, x1, y1, w, ms) { if (still.matches) return; const main = zig(x0, y0, x1, y1, .16), L = Math.hypot(x1 - x0, y1 - y0), parts = [[main, w]]; for (let i = 0; i < (w > 2 ? 3 : 1); i++) { const s = main[Math.floor(rnd(.2, .9) * main.length)], a = Math.atan2(y1 - y0, x1 - x0) + rnd(-1, 1); parts.push([zig(s[0], s[1], s[0] + Math.cos(a) * L * rnd(.15, .35), s[1] + Math.sin(a) * L * rnd(.15, .35), .18), w * .55]); } bolts.push({ parts, end: performance.now() + ms, ms }); if (bolts.length > 22) bolts.shift(); }
function strike(n) { for (let i = 0; i < n; i++) bolt(...spot(200 + rnd(-70, 70), 38), rnd(0, innerWidth), rnd(innerHeight * .2, innerHeight), 3, 160); }
function hit(j, c, v) {
  if (j === "kick") bolt(...spot(200, 58), ...spot(rnd(110, 290), 448), 4 * v + 1, 130);
  else if (j === "snare") { const s = Math.random() < .5 ? -1 : 1; bolt(...spot(200 + s * 74, 38), ...(Math.random() < .5 ? spot(200 + s * 140, 46) : [s < 0 ? 0 : innerWidth, rnd(0, innerHeight)]), 3.4 * v + .6, 140); }
  else if (j === "hat") { const s = Math.random() < .5 ? 60 : 340; bolt(...spot(s, 46), ...spot(s + rnd(-55, 55), rnd(-4, 120)), 1.5, 70); }
  else if (j === "perc") bolt(...spot(rnd(30, 370), 516), ...spot(rnd(0, 400), rnd(476, 656)), 2, 100);
  else if (j === "bass") { bolt(...spot(20, rnd(160, 596)), ...spot(rnd(-30, 8), rnd(160, 616)), 2.4, 150); bolt(...spot(380, rnd(160, 596)), ...spot(rnd(392, 430), rnd(160, 616)), 2.4, 150); }
  else bolt(...spot(60, 46), ...spot(340, 46), 2.6, 220);
  if ("qzuv".includes(c)) strike(2);
}
/* meters, speaker and smoke all follow the sound that is really coming out */
const wave = new Float32Array(1024), peak = a => { a.getFloatTimeDomainData(wave); let m = 0; for (const v of wave) m = Math.max(m, Math.abs(v)); return m; };
let vol = 0, thud = 0, rings = [], lastRing = 0, puffs = [], nextPuff = 0, shown = 0;
$("bars12").innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--c:${i > 9 ? "#ff4a1c" : i > 6 ? "#e08a00" : "#1f35ff"}"></i>`).join(""); const lamps = [...$("bars12").children];
const cloud = document.createElement("canvas"); cloud.width = cloud.height = 64; { const g = cloud.getContext("2d"), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, "#3f6dffcc"); q.addColorStop(.5, "#5f8bff77"); q.addColorStop(1, "#8fb0ff00"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
function puff(n, x = 284, y = 136) { if (still.matches) return; for (let i = 0; i < n && puffs.length < 46; i++) puffs.push({ x: x + rnd(-5, 5), y, r: rnd(6, 9), vx: rnd(-4, 7), vy: rnd(-30, -19), t: 0, life: rnd(2, 3.4), w: rnd(0, 6) }); }
function gauges(t, dt) {
  const a = playing && ac ? peak(N.ear) : 0, b = playing && ac ? Math.min(1, peak(N.lowEar) * 1.5) : 0, fall = Math.exp(-dt * 7); vol = Math.max(a, vol * fall); thud = Math.max(b, thud * Math.exp(-dt * 11));
  const rms = playing && ac ? Math.min(1, loud(wave) * 2.2) : 0, jit = playing ? rnd(-2, 2) : 0;
  if (t - shown > (still.matches ? 500 : 70)) { shown = t; $("volts").textContent = String(Math.round(vol * 48000 + (playing ? rnd(0, 900) : 0))).padStart(5, "0"); lamps.forEach((l, i) => l.classList.toggle("lit", vol * 12.4 > i)); }
  if (still.matches) return;
  $("needle1").style.transform = `rotate(${-52 + 100 * vol + jit}deg)`; $("needle2").style.transform = `rotate(${-52 + 104 * thud + jit}deg)`;
  $("cone").style.transform = `scale(${(1 + thud * .13).toFixed(3)})`; $("dome").style.transform = `scale(${(1 + thud * .3).toFixed(3)})`; $("speaker").style.transform = thud > .25 ? `translate(${rnd(-1.6, 1.6) * thud}px,${rnd(-1.6, 1.6) * thud}px)` : "";
  if (b > .5 && t - lastRing > 170) { lastRing = t; rings.push(t); }
  if (playing && t > nextPuff) { puff(held ? 2 : 1); if (held) puff(1, rnd(60, 340), 406); nextPuff = t + (held ? 90 : 420 - 200 * vol); }
  rings = rings.filter(x => t - x < 420); for (const p of puffs) { p.t += dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.t * 3 + p.w) * 9) * dt; p.r += 8 * dt; } puffs = puffs.filter(p => p.t < p.life);
}
function air(t) { // smoke, and the rings coming off the speaker
  const k = $("beast").getBoundingClientRect().width / 400; for (const p of puffs) { const [x, y] = spot(p.x, p.y), r = p.r * k; cx.globalAlpha = Math.min(1, p.t * 5) * (1 - p.t / p.life) * .9; cx.drawImage(cloud, x - r, y - r, r * 2, r * 2); } cx.globalAlpha = 1;
  const [sx, sy] = spot(74, 210); cx.strokeStyle = "#14163a"; for (const q of rings) { const z = (t - q) / 420; cx.globalAlpha = 1 - z; cx.lineWidth = 2.5; for (const s of [0, Math.PI]) { cx.beginPath(); cx.arc(sx, sy, (44 + z * 34) * k, s + Math.PI - .5, s + Math.PI + .5); cx.stroke(); } } cx.globalAlpha = 1;
}
function watch() { // which steps have been heard since the last frame
  const v = live, S = v.recipe.bars * 16, lag = Math.min(.4, ac.outputLatency || ac.baseLatency || 0), now = phaseOf(v, ac.currentTime - lag) * S; let was = seen === null ? now - .01 : seen; if (was > now) was -= S; seen = now; if (now - was > 4) return;
  const jobs = {}; for (let i = Math.ceil(was); i <= now; i++) { const s = (i + S) % S; v.recipe.tracks.forEach(t => { const c = t.steps[s]; if (!t.mute && c !== ".") { const g = Volt.ROLL[c] ? 1 : c / 9; if (!jobs[t.job] || jobs[t.job][1] < g) jobs[t.job] = [c, g]; } }); }
  for (const j in jobs) hit(j, ...jobs[j]);
}
let before = 0;
(function tick(t) {
  const dt = Math.min(.1, Math.max(0, (t - before) / 1000)); before = t; gauges(t, dt);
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
const tab = n => [0, 1, 2].forEach(i => { $("t" + i).setAttribute("aria-selected", i === n); $("p" + i).hidden = i !== n; });
[0, 1, 2].forEach(i => $("t" + i).onclick = () => tab(i));

/* beats */
BEATS.forEach((b, i) => $("beats").append(el("button", "Beat " + (i + 1), () => { audio(); cur = i; mark(i); use(b, "Beat " + (i + 1), true); })));
const mark = i => [...$("beats").children].forEach((c, j) => c.setAttribute("aria-pressed", i === j)); mark(0);
$("mash").onclick = () => { // same rhythm, different sounds doing each job
  if (!loop) return; audio(); const pick = a => a[Math.floor(Math.random() * a.length)];
  const r = structuredClone(loop); r.tracks.forEach(t => { const o = Volt.hits().filter(h => h.job === Volt.byId[t.hit].job && h.bucket !== "soul" && Volt.byId[t.hit].bucket !== "soul" && h.id !== t.hit && (!t.notes || h.note !== null)); if (o.length) t.hit = pick(o).id; });
  mark(-1); use(r, "Mashed loop", true); };

/* kept loops live in the page database */
$("keep").onclick = async () => { if (!loop || !db) return; $("keep").disabled = true; const n = kept.reduce((m, k) => Math.max(m, k.n), 0) + 1;
  try { await db.doc("loops/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).set({ n, at: Date.now(), recipe: JSON.stringify(loop) }); say("Kept as Loop " + n); } catch (e) { fail("That loop did not save.", e); } $("keep").disabled = false; };
function listKept() { $("kh").hidden = !kept.length; $("kept").replaceChildren(...kept.map(k => { const d = el("div"); d.className = "kept"; const x = el("button", "Delete", async () => { if (x.textContent === "Delete") { x.textContent = "Sure?"; setTimeout(() => x.textContent = "Delete", 2500); return; } try { await db.doc("loops/" + k.id).delete(); } catch (e) { fail("That loop did not delete.", e); } });
  d.append(el("button", "Loop " + k.n, () => { audio(); mark(-1); try { use(JSON.parse(k.recipe), "Loop " + k.n, true); } catch (e) { fail("That loop could not be read.", e); } }), x); return d; })); }

/* sounds and bending */
function pads() { const bs = [...new Set(Volt.hits().map(h => h.bucket))];
  $("buckets").replaceChildren(...bs.map(b => { const x = el("button", b[0].toUpperCase() + b.slice(1), () => { bucket = b; pads(); }); x.setAttribute("aria-pressed", b === bucket); return x; }));
  $("pads").replaceChildren(...Volt.hits().filter(h => h.bucket === bucket).map(h => { const x = el("button", h.label, () => { edit = -1; bend = { ...bend, hit: h.id, job: h.job, pitch: 0, stretch: 1, crush: 0, drive: 0, length: 4, volume: 1, reverse: false, thump: 0, notes: null, pan: 0, lowpass: 18000, highpass: 20, mute: false, steps: DEFAULT[h.job] }; pads(); paintBend(); hear(); }); x.setAttribute("aria-pressed", h.id === bend.hit); return x; })); }
const SL = [["pitch", "Pitch", -36, 24, 1], ["stretch", "Stretch", .25, 4, .05], ["crush", "Crush", 0, 1, .01], ["drive", "Drive", 0, 1, .01], ["volume", "Volume", 0, 2, .05]];
const sl = {}, js = el("select"); js.id = "job"; js.style.cssText = "width:100%;min-height:44px;border:2px solid;border-radius:12px;background:#fff;padding:0 8px"; js.setAttribute("aria-label", "Job in the beat");
Object.keys(Volt.JOBS).forEach(j => { const o = el("option", "Use it as " + j); o.value = j; js.append(o); });
SL.forEach(([k, n, a, b, s]) => { const r = el("label"), i = el("input"), o = el("span"); r.className = "sl"; Object.assign(i, { type: "range", min: a, max: b, step: s, id: "s-" + k }); r.append(el("b", n), i, o); $("bend").append(r); sl[k] = [i, o]; i.oninput = () => { bend[k] = +i.value; if (k === "pitch" && bend.notes) { const d = +i.value - (bend.shift || 0); bend.notes = bend.notes.map(v => Math.min(108, Math.max(20, v + d))); bend.shift = +i.value; } o.textContent = i.value; bent(); }; });
$("bend").append(js); js.onchange = () => { const old = DEFAULT[bend.job]; bend.job = js.value; if (edit < 0 || bend.steps === old) bend.steps = DEFAULT[js.value]; bent(); };
$("rev").onclick = () => { bend.reverse = !bend.reverse; paintBend(); bent(); };
let bt; const bent = () => { clearTimeout(bt); bt = setTimeout(() => { if (edit >= 0) build(); else hear(); }, 160); };
function paintBend() { SL.forEach(([k]) => { const v = bend[k] ?? 0; sl[k][0].value = v; sl[k][1].textContent = sl[k][0].value; }); js.value = bend.job; $("rev").setAttribute("aria-pressed", !!bend.reverse); $("drop").disabled = !bend.hit; $("sn").textContent = bend.hit ? (edit >= 0 ? "In the loop: " : "") + Volt.byId[bend.hit].label : "Tap a sound, then bend it"; $("drop").textContent = edit >= 0 ? "Back to the loop" : "Drop it in the loop"; }
async function hear() { if (!bend.hit) return; audio(); try { const t = Volt.clean({ tracks: [{ ...bend, notes: null }] }).tracks[0], b = await Volt.cook(t, ac), s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 2 * t.volume; s.buffer = b; s.playbackRate.value = 2 ** (t.pitch / 12); s.connect(g); g.connect(N.cut); s.start(); } catch (e) { fail("That sound did not load. Tap it again.", e); } }
$("drop").onclick = () => { if (edit < 0) { if (!loop || loop.tracks.length >= 18) return say("The loop is full at 18 sounds."); loop.tracks.push(Volt.clean({ bars: loop.bars, tracks: [bend] }).tracks[0]); build(true); } edit = -1; bend = { ...bend }; paintBend(); tracks(); tab(2); };

/* the loop grid */
function tracks() { if (!loop) return;
  $("bars").replaceChildren(...(loop.bars > 1 ? Array.from({ length: loop.bars }, (_, i) => { const b = el("button", "Bar " + (i + 1), () => { bar = i; tracks(); }); b.setAttribute("aria-pressed", i === bar); return b; }) : []));
  $("tracks").replaceChildren(...loop.tracks.map((t, n) => { const d = el("div"), h = el("div"), g = el("div"), lab = Volt.byId[t.hit].label; d.className = "tr"; h.className = "th"; g.className = "st";
    const m = el("button", "Mute", () => { t.mute = !t.mute; m.setAttribute("aria-pressed", t.mute); build(); }); m.setAttribute("aria-pressed", t.mute);
    h.append(el("button", lab + ", " + t.job, () => { edit = n; bend = t; t.shift = 0; bucket = Volt.byId[t.hit].bucket; pads(); paintBend(); tab(1); $("sn").scrollIntoView({ block: "center" }); }), m, el("button", "Remove", () => { if (loop.tracks.length < 2) return say("A loop needs one sound."); loop.tracks.splice(n, 1); edit = -1; build(); tracks(); }));
    for (let s = 0; s < 16; s++) { const i = bar * 16 + s, b = el("button"); const show = () => { const c = t.steps[i]; const m = Volt.ROLL[c]; b.className = m ? "y" : c !== "." ? "x" : s % 8 < 4 ? "b" : ""; b.textContent = m ? m[0] + (m[1] > 0 ? "\u2197" : m[1] < 0 ? "\u2198" : "") : ""; b.setAttribute("aria-label", lab + " step " + (i + 1) + (c === "." ? " off" : m ? " drill of " + m[0] : " on")); };
      b.onclick = () => { const c = t.steps[i], x = ".9rqzuv."[".9rqzuv".indexOf(/[1-9]/.test(c) ? "9" : c === "d" ? "r" : c) + 1]; t.steps = t.steps.slice(0, i) + x + t.steps.slice(i + 1); show(); build(); }; show(); g.append(b); }
    d.append(h, g); return d; })); }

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
    mark(-1); use(r, change ? "Changed beat" : "New beat", true); }
  catch (e) { const c = e && e.code; fail(c === "not_granted" ? "Claude was not allowed, so no beat was made." : c === "rate_limited" ? "Claude is at its limit. Wait a bit and tap again." : "Claude did not send a usable beat. Tap again.", e); }
  busy = false; $("mk").disabled = $("ch").disabled = false;
}
$("mk").onclick = () => ask(false); $("ch").onclick = () => ask(true);

/* start up, and keep state when a new version loads */
async function boot(s) {
  try { await Volt.load("2026-12-20-green-sound-archive-v2.json"); } catch (e) { return fail("The sound list did not load. Reload the page.", e); }
  $("cred").textContent = "Drums are Virtuosity Drums by Versilian Studios and Karoryfer Samples, CC0. Printer, scanner, typewriter and phone recordings are CC0, from Freesound. Electric piano is the Wurlitzer EP200 by Greg Sullivan, CC BY 3.0, trimmed, stacked into chords and driven here, github.com/sfzinstruments/GregSullivan.E-Pianos. Modem sounds are by ToneDeff BBS, CC BY 4.0, cut and leveled here, github.com/tonedeffbbs/modem-handshakes. Electric sounds are made from math.";
  if (s && Number.isFinite(s.pedal)) setPedal(s.pedal, true);
  if (s && Number.isFinite(s.lockBpm)) lockBpm = s.lockBpm;
  if (s && Array.isArray(s.knobs)) s.knobs.forEach((v, i) => { if (K[i] && i > 0 && Number.isFinite(v)) { K[i].v = v; K[i].set(true); } });
  pads(); if (s && s.say) $("say").value = s.say; try { use(s && s.loop || BEATS[0], s && s.name || "Beat 1", false); } catch (e) { use(BEATS[0], "Beat 1", false); }
}
$("ask").hidden = true; $("keep").hidden = true;
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ loop, name, knobs: K.map(k => k.v), pedal, lockBpm, say: $("say").value }));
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
