/* dustdevil-v5-app.js
   BLUE PHONE: v4 engine. Dust Devil was called Looper up to v3.
   BLUE PHONE: v5 songs with backup and restore, every loop as its own file, offline play, private room codes.

   A loop is a list of taps, not a recording of sound. Every tap keeps its sound, its spot in the loop and its pitch.
   So all eight loops play together, a tempo change never bends the pitch, long sounds ring past the end of the loop,
   and every loop survives closing the page.

   Positions are counted in bars, as one number that keeps rising while the loops run.
     solo   the phone's audio clock counts the bars
     band   the shared server clock counts the bars, the same way as in v2 and v3 */
"use strict";
const VERSION = "v5";
const $ = id => document.getElementById(id);
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const getJson = (k, d) => { try { return JSON.parse(get(k, "")) || d; } catch (e) { return d; } };

/* ---------- sounds ---------- */
const RATE = 48000, MINE = 12;
const shop = { sampleRate: RATE, createBuffer: (c, n, r) => new AudioBuffer({ numberOfChannels: c, length: Math.max(1, Math.floor(n)), sampleRate: r }) };
const byId = {}, bufs = {}, envs = {};
SOUNDS.forEach(s => { byId[s.id] = s; });
for (let i = 0; i < MINE; i++) byId["mine" + i] = { id: "mine" + i, name: "MINE " + (i + 1), cat: "mine", root: null };

/* The loudness of a sound every ten milliseconds. Drawn on the pads and the loop cards. */
function envelope(buf) {
  const d = buf.getChannelData(0), step = Math.floor(buf.sampleRate / 100), out = [];
  for (let i = 0; i < d.length; i += step) { let m = 0; for (let j = i; j < i + step && j < d.length; j += 3) { const a = Math.abs(d[j]); if (a > m) m = a; } out.push(m); }
  return out;
}
function sound(id) {
  if (!bufs[id] && byId[id] && byId[id].render) {
    bufs[id] = byId[id].render(shop);
    envs[id] = envelope(bufs[id]);
  }
  return bufs[id];
}

/* ---------- state ---------- */
const N = 8;
const blank = () => ({ layers: [], bars: 0, anchor: 0 });
let slots = Array.from({ length: N }, blank);      // never edited in place, always replaced, so undo is only a list of old arrays
let mix = Array.from({ length: N }, () => ({ on: true, vol: 0.8 }));
let sel = 0;
let running = false, onBand = false, sawPlaying = false;
let solo = { playing: true, tempo: 100, epoch: 0, barOffset: 0, pending: null };
let cursor = null, startPos = 0;
let rec = null;        // the take in progress: { mode:"rec"|"dub", slot, ev, start, armed, free, t0, snap }
let groove = null;
let hist = [], fut = [];
const DEFAULTS = { grid: false, countIn: true, click: true, snap: 16, len: 0, key: 9, scale: "minor penta", oct: 0, note: "kalimba",
  volume: 0.85, grooveVol: 0.75, dub: 1, echo: 0, room: 0.12, filter: 0 };
let set = Object.assign({}, DEFAULTS);
let trim = clamp(Math.round(+get("dustdevil-trim", 0)) || 0, -300, 300);
let favs = getJson("dustdevil-favs", []);
if (!Array.isArray(favs)) favs = [];
favs = favs.filter(id => byId[id]);

const filled = i => slots[i].layers.length > 0;
const anyFilled = () => slots.some(s => s.layers.length);

/* ---------- saving ----------
   The open song is written on every change. A quick copy sits in localStorage and the song itself in IndexedDB,
   next to its own microphone pads. There is no save button to forget. */
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
let songId = "", songName = "Song 1", songWhen = 0;
function pack() {
  return { v: 1, id: songId, name: songName, when: songWhen, tempo: solo.tempo, set: set, sel: sel, mix: mix, slots: slots.map(s => ({ bars: s.bars, anchor: s.bars ? mod(s.anchor, s.bars) : 0,
    layers: s.layers.map(l => ({ snap: l.snap, gain: l.gain, ev: l.ev.map(e => [e.s, +e.p.toFixed(6), e.n || 0]) })) })) };
}
/* Reads a song into the app. Anything missing or broken in it falls back to a blank. */
function unpack(o) {
  o = o && typeof o === "object" ? o : {};
  const num = (v, a, b, d) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : d;
  solo = { playing: true, tempo: num(o.tempo, 40, 220, 100), epoch: 0, barOffset: 0, pending: null };
  set = Object.assign({}, DEFAULTS);
  Object.keys(DEFAULTS).forEach(k => { if (o.set && typeof o.set[k] === typeof DEFAULTS[k]) set[k] = o.set[k]; });
  if (!byId[set.note]) set.note = DEFAULTS.note;
  sel = num(o.sel, 0, N - 1, 0) | 0;
  mix = Array.from({ length: N }, (_, i) => { const m = Array.isArray(o.mix) && o.mix[i]; return m ? { on: !!m.on, vol: num(m.vol, 0, 1, 0.8) } : { on: true, vol: 0.8 }; });
  slots = Array.from({ length: N }, (_, i) => {
    const q = Array.isArray(o.slots) && o.slots[i];
    if (!q || !(q.bars > 0 && q.bars <= 512) || !Array.isArray(q.layers)) return blank();
    const layers = q.layers.filter(l => l && Array.isArray(l.ev)).map(l => ({ snap: num(l.snap, 0, 64, 0), gain: num(l.gain, 0, 1, 1),
      ev: l.ev.filter(e => Array.isArray(e) && byId[e[0]] && e[1] >= 0).map(e => ({ s: e[0], p: +e[1], n: num(e[2], -60, 60, 0) })) })).filter(l => l.ev.length);
    return layers.length ? { bars: +q.bars, anchor: num(q.anchor, 0, 512, 0), layers: layers } : blank();
  });
  songId = typeof o.id === "string" && o.id ? o.id : newId();
  songName = typeof o.name === "string" && o.name.trim() ? o.name.trim().slice(0, 40) : "Song 1";
  songWhen = num(o.when, 0, 9e15, 0);
}
let saveTimer = null;
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  songWhen = Date.now();
  const o = pack();
  put("dustdevil-session", JSON.stringify(o));
  return store("songs", "readwrite", s => s.put(JSON.parse(JSON.stringify(o)), o.id)).catch(() => {});
}
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
unpack(getJson("dustdevil-session", null));

/* ---------- audio graph ---------- */
let ctx = null, bus = null, padG, loopG, grooveG, clickG, slotG = [];
/* Pads and loops go into one bus: filter, echo, room, limiter, volume. The export builds the same bus. */
function makeBus(c) {
  const b = { in: c.createGain(), lp: c.createBiquadFilter(), hp: c.createBiquadFilter(), echo: c.createGain(), delay: c.createDelay(3), back: c.createGain(),
    soft: c.createBiquadFilter(), room: c.createGain(), hall: c.createConvolver(), lim: c.createDynamicsCompressor(), round: c.createWaveShaper(), out: c.createGain() };
  b.lp.type = "lowpass"; b.hp.type = "highpass"; b.soft.type = "lowpass"; b.soft.frequency.value = 3500; b.back.gain.value = 0.45;
  const n = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  b.hall.buffer = ir;
  b.lim.threshold.value = -9; b.lim.ratio.value = 8; b.lim.attack.value = 0.003; b.lim.release.value = 0.15;
  b.in.connect(b.lp); b.lp.connect(b.hp); b.hp.connect(b.lim);
  b.hp.connect(b.echo); b.echo.connect(b.delay); b.delay.connect(b.soft); b.soft.connect(b.back); b.back.connect(b.delay); b.soft.connect(b.lim);
  b.hp.connect(b.room); b.room.connect(b.hall); b.hall.connect(b.lim);
  /* The last stage bends the top of a peak instead of letting it crack. */
  const bend = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); bend[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); }
  b.round.curve = bend; b.in.gain.value = 0.75;
  b.lim.connect(b.round); b.round.connect(b.out); b.out.connect(c.destination);
  return b;
}
function tuneBus(b, tempo, now) {
  const f = set.filter, to = (p, v) => now == null ? (p.value = v) : p.setTargetAtTime(v, now, 0.03);
  to(b.lp.frequency, f < 0 ? 18000 * Math.pow(220 / 18000, -f) : 20000);
  to(b.hp.frequency, f > 0 ? 20 * Math.pow(200, f) : 10);
  to(b.echo.gain, set.echo * 0.8); to(b.room.gain, set.room * 1.1); to(b.out.gain, set.volume);
  to(b.delay.delayTime, clamp(45 / tempo, 0.05, 2.9));
}
function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    bus = makeBus(ctx);
    const g = () => { const x = ctx.createGain(); return x; };
    padG = g(); loopG = g(); grooveG = g(); clickG = g(); clickG.gain.value = 0.6;
    padG.connect(bus.in); loopG.connect(bus.in); grooveG.connect(loopG); clickG.connect(ctx.destination);
    for (let i = 0; i < N; i++) { slotG[i] = g(); slotG[i].connect(loopG); }
    tuneBus(bus, tempoNow());
    levels();
  }
  if (ctx.state !== "running") ctx.resume();
  return ctx;
}
function levels() {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (let i = 0; i < N; i++) slotG[i].gain.setTargetAtTime(mix[i].on && !(rec && rec.mode === "rec" && rec.slot === i && !rec.armed) ? mix[i].vol : 0, t, 0.01);
  grooveG.gain.setTargetAtTime(set.grooveVol, t, 0.01);
  tuneBus(bus, tempoNow(), t); station.volume(set.volume);
}
const sounding = new Set();
function play(c, id, when, semis, gain, dest, keep) {
  const buf = sound(id);
  if (!buf) return null;
  const src = c.createBufferSource();
  src.buffer = buf;
  if (semis) src.playbackRate.value = Math.pow(2, semis / 12);
  if (gain != null && gain !== 1) { const g = c.createGain(); g.gain.value = gain; src.connect(g); g.connect(dest); } else src.connect(dest);
  src.start(when);
  if (keep) { sounding.add(src); src.onended = () => sounding.delete(src); }
  return src;
}
const lateness = () => ctx ? clamp((ctx.outputLatency || ctx.baseLatency || 0), 0, 0.4) : 0;

/* ---------- counting bars ---------- */
const barMs = tempo => 240000 / tempo;
const pendingAt = s => s.epoch + (s.pending.atBar - s.barOffset) * barMs(s.tempo);
function posAt(s, t) {
  if (s.pending) { const at = pendingAt(s); if (t >= at) return s.pending.atBar + (t - at) / barMs(s.pending.tempo); }
  return s.barOffset + (t - s.epoch) / barMs(s.tempo);
}
function timeAt(s, pos) {
  if (s.pending && pos >= s.pending.atBar) return pendingAt(s) + (pos - s.pending.atBar) * barMs(s.pending.tempo);
  return s.epoch + (pos - s.barOffset) * barMs(s.tempo);
}
const tempoAt = (s, pos) => s.pending && pos >= s.pending.atBar ? s.pending.tempo : s.tempo;
let bandRoom = null, lastRoom = null, bandPhones = 0;
const roomNow = () => onBand ? (bandRoom || lastRoom) : solo;
const clockNow = () => onBand ? bandClock.now() : ctx.currentTime * 1000;
function tempoNow() {
  const r = bandReady() ? bandRoom : solo;
  return r.pending ? r.pending.tempo : r.tempo;
}
/* The gap between the server clock and the audio clock. The middle of the last second of readings, so one jumpy reading moves nothing. */
let gaps = [], gap = 0;
function readGap() {
  const g = bandClock.now() - ctx.currentTime * 1000;
  if (gaps.length && Math.abs(g - gap) > 60) gaps = [];
  gaps.push(g); if (gaps.length > 40) gaps.shift();
  gap = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1];
}
/* The audio clock time, in seconds, for a bar position. */
function audioAt(pos) {
  const t = timeAt(roomNow(), pos);
  return onBand ? (t - gap + trim) / 1000 - lateness() : t / 1000;
}
/* The bar position the player is hearing right now. A tap belongs here. */
function heardPos() {
  if (onBand) return posAt(roomNow(), clockNow() - trim);
  const quiet = !anyFilled() && !groove && !(rec && rec.ticks);
  return posAt(solo, clockNow() - trim - (quiet ? 0 : lateness() * 1000));
}
/* Where the longest loop begins, so PLAY always starts from the top. */
function lead() {
  let best = null;
  slots.forEach(s => { if (s.layers.length && (!best || s.bars > best.bars)) best = s; });
  return best ? mod(best.anchor, best.bars) : 0;
}

/* ---------- grooves ----------
   BLUE PHONE: v3 patterns run in double time, two bars of 32 steps. v4 patterns are two bars of 16 steps.
   x is a full hit, o is a soft hit. The bass line uses digits for steps of the minor scale above the root. */
const GROOVE_SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15];
/* Semitones from A for the root of each room groove, so the sub bass sits in the same key. */
const GROOVE_ROOTS = { "Pocket": 0, "Four Floor": -5, "Half Time": 5, "Click": 0, "House": 0, "Jungle": 5, "Disco": 3, "Funk": -5, "Boom Bap": 3, "Trap": 3, "Reggaeton": 0, "Rock": -5 };
const GROOVES = {
  "TWO STEP": { tempo: 87, t: {
    kick1: "x.........x.....x.........x.....x.........x.....x.........x..x..",
    snare1:"....x.......x.......x.......x.......x.......x.......x.......x.o.",
    hhc:   "x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.",
    hho:   "......x.......x.......x.......x.......x.......x.......x.......x.",
    bass:  "0.........0.....0.......3...2...0.........0.....5.......4...3..." } },
  "AMEN": { tempo: 85, t: {
    kick1: "x.x.......xx....x.x.......x.....x.x.......xx....x.x.......x..x..",
    snare1:"....x..o.o..x..o....x..o.o....x.....x..o.o..x..o....x..o.o..x.xo",
    ride:  "x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.",
    crash: "x...............................................................",
    bass:  "0.....0...0.......0.....3.......0.....0...0.......5.....4...3..." } },
  "ROLLER": { tempo: 87, t: {
    kick3: "x.........x...x.x.........x.....x.........x...x.x.........x..x..",
    snare1:"....x..o....x.......x..o....x.......x..o....x.......x..o....x...",
    hhc:   "xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo",
    shaker:"..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.",
    bass:  "0.0...0.0...0...0.0...0.0...3...0.0...0.0...0...0.0...5.4...3..." } },
  "LIQUID": { tempo: 86, t: {
    kick1: "x.........x.....x.........x.....x.........x.....x.........x.....",
    snare3:"....x.......x.......x.......x.......x.......x.......x.......x...",
    clap:  "....o.......o.......o.......o.......o.......o.......o.......o...",
    shaker:"xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo",
    ride:  "..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x.",
    bass:  "0...............4...........3...2...............5.......4......." } },
  "HALFTIME": { tempo: 80, t: {
    kick3: "x.....................x.........x.................x.....x.......",
    snare1:"................x...............................x...............",
    hhc:   "x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...",
    hho:   "..............x...............x...............x.............x...",
    bass:  "0.....................0.........3.................2.....0......." } },
  "HOUSE": { tempo: 122, low: "reese", t: {
    kick1: "x...x...x...x...x...x...x...x...",
    clap:  "....x.......x.......x.......x...",
    hho:   "..o...o...o...o...o...o...o...o.",
    shaker:"xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo",
    bass:  "..0..0....0..3....0..0....4..3.." } },
  "BOOM BAP": { tempo: 90, swing: 0.3, low: "upright", t: {
    kick1: "x.....x..x......x.....x...x.....",
    snare1:"....x.......x.......x.......x..o",
    hhc:   "x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.xo",
    bass:  "0.....0..2......0.....4...3....." } },
  "TRAP": { tempo: 70, t: {
    kick2: "x......x..x.....x..x......x.....",
    snare1:"........x...............x.......",
    clap:  "........x...............x.......",
    hhc:   "xoxoxoxoxoxoxoxoxoxoxoxoxxxxxoxo",
    bass:  "0......0..2.....0..0......5....." } },
  "DEMBOW": { tempo: 94, low: "reese", t: {
    kick1: "x...x...x...x...x...x...x...x...",
    snare2:"...x..x....x..x....x..x....x..x.",
    snare1:"...o..o....o..o....o..o....o..o.",
    shaker:"x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.",
    bass:  "0..0..0.5..5..5.2..2..2.6..6..6." } },
  "BOSSA": { tempo: 126, low: "upright", t: {
    kick1: "x..ox..ox..ox..ox..ox..ox..ox..o",
    snare2:"x..x..x...x..x..x..x..x...x..x..",
    shaker:"xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo",
    bass:  "0..00..40..00..43..33..04..44..0" } },
  "MOTORIK": { tempo: 144, low: "bass3", t: {
    kick1: "x.x...x.x.x...x.x.x...x.x.x...x.",
    snare1:"....x.......x.......x.......x...",
    hhc:   "x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.",
    crash: "x...............................",
    bass:  "0.0.0.0.0.0.0.0.2.2.2.2.2.2.6.6." } },
  "LO FI": { tempo: 76, swing: 0.25, low: "upright", t: {
    kick3: "x......x..x.....x......x..x...o.",
    snare3:"....x.......x.......x.......x...",
    hhc:   "o.o.o.o.o.o.o.o.o.o.o.o.o.o.o.oo",
    vinyl: "o...............o...............",
    bass:  "0......0..4.....5......3..2....." } }
};
const grooveBars = 2;

/* ---------- scheduler ----------
   Hands every hit between two bar positions to the audio clock. The live loop and the WAV export both use it. */
const snapped = (p, snap) => snap ? Math.round(p * snap) / snap : p;
function takeLayer(i) { return rec && rec.mode === "dub" && rec.slot === i && rec.ev.length ? { ev: rec.ev, snap: rec.snap, gain: set.dub } : null; }
function hitsOf(slot, layers, from, to, fn) {
  const B = slot.bars;
  layers.forEach(l => l.ev.forEach(e => {
    const base = slot.anchor + mod(snapped(e.p, l.snap), B);
    for (let k = Math.ceil((from - base) / B - 1e-9), x = base + k * B; x < to; x = base + (++k) * B) {
      /* A tap was already heard live, so it sits out until the loop comes round again. */
      if (x >= from && !(e.born != null && x < e.born + 0.25)) fn(e, l, x);
    }
  }));
}
function grooveHits(c, dest, from, to, at, keep, state) {
  const g = GROOVES[groove];
  if (!g) return;
  const root = onBand && keep ? GROOVE_ROOTS[(bandRoom && (bandRoom.pending || bandRoom).groove)] || 0 : mod(set.key - 9 + 5, 12) - 5;
  for (let bar = Math.floor(from); bar < to; bar++) {
    const half = mod(bar, grooveBars);
    Object.keys(g.t).forEach(track => {
      const pat = g.t[track], steps = pat.length / grooveBars;
      for (let k = 0; k < steps; k++) {
        const ch = pat[half * steps + k];
        if (ch === ".") continue;
        const x = bar + (k + (g.swing && k % 2 ? g.swing : 0)) / steps;
        if (x < from || x >= to || x < startPos) continue;
        const when = Math.max(c.currentTime, at(x));
        if (track === "bass") {
          const low = g.low || "bass2", n = root + GROOVE_SCALE[+ch] + (33 - byId[low].root);
          /* The bass is one voice: a new note cuts the one before it. */
          if (state.bass) { try { state.bass.stop(when + 0.01); } catch (e) {} }
          state.bass = play(c, low, when, n, 1, dest, keep);
        } else {
          play(c, track, when, 0, ch === "o" ? 0.45 : 1, dest, keep);
          if (keep) flashes.push({ t: when, id: track, slot: -1 });
        }
      }
    });
  }
}
const liveGroove = { bass: null };
let flashes = [];
function schedule(from, to) {
  for (let i = 0; i < N; i++) {
    const s = slots[i], pend = takeLayer(i);
    if (!s.bars || !mix[i].on || (rec && rec.mode === "rec" && rec.slot === i)) continue;
    hitsOf(s, pend ? s.layers.concat(pend) : s.layers, from, to, (e, l, x) => {
      if (x < startPos) return;
      const when = Math.max(ctx.currentTime, audioAt(x));
      play(ctx, e.s, when, e.n, l.gain, slotG[i], true);
      flashes.push({ t: when, id: e.s, slot: i });
    });
  }
  if (groove) grooveHits(ctx, grooveG, from, to, audioAt, true, liveGroove);
  /* The click is a wood block, tick on the bar and tock on the beats. It only sounds while a take is on. */
  if (rec && rec.ticks) for (let q = Math.ceil(from * 4 - 1e-9); q / 4 < to; q++) {
    if (q / 4 < from || (q / 4 >= rec.start && !set.click)) continue;
    play(ctx, "block", Math.max(ctx.currentTime, audioAt(q / 4)), mod(q, 4) ? -5 : 0, mod(q, 4) ? 0.6 : 1, clickG, true);
  }
}
function tick() {
  if (!ctx || !running) return;
  if (onBand && !bandReady()) leaveBand();
  else if (!onBand && !rec && bandReady()) joinBand();
  if (onBand) { if (!bandRoom.playing) return; sawPlaying = true; readGap(); }
  const r = roomNow(), n = clockNow(), here = posAt(r, n), far = posAt(r, n + (document.hidden ? 1300 : 160));
  if (rec && rec.start == null && !rec.armed && !rec.free) rec.start = Math.floor(here + 0.25);
  if (cursor == null || cursor < here - 0.15 || cursor > far + 1) cursor = here;
  if (far > cursor) { const a = cursor; cursor = far; schedule(a, far); }
  if (rec && rec.mode === "rec" && rec.start != null && set.grid && set.len && here >= rec.start + set.len) stopTake();
}

/* ---------- start and stop ---------- */
function forgetBorn() { slots.forEach(s => s.layers.forEach(l => l.ev.forEach(e => { e.born = null; }))); }
function start(from, count) {
  audio(); forgetBorn(); flashes = [];
  loopG.gain.cancelScheduledValues(0); loopG.gain.setValueAtTime(1, ctx.currentTime);
  sawPlaying = false;
  if (bandReady()) {
    onBand = true; startPos = -Infinity; cursor = null; gaps = [];
    if (!bandRoom.playing) bandSync.send("transport", { action: "start" });
  } else {
    onBand = false; startPos = from;
    solo = { playing: true, tempo: solo.tempo, epoch: ctx.currentTime * 1000 + 60, barOffset: from - (count ? 1 : 0), pending: null };
    cursor = solo.barOffset;
  }
  running = true; levels(); bandBeat(); stayAwake(true); paint();
}
function hush() {
  sounding.forEach(s => { try { s.stop(ctx.currentTime + 0.03); } catch (e) {} });
  loopG.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
}
function halt() {
  if (!running) return;
  running = false; cursor = null; groove = null; station.listen(false); liveGroove.bass = null; flashes = [];
  hush(); stayAwake(false);
  cards.forEach(c => { c.head.style.transform = ""; });
  paint();
}
function joinBand() {
  onBand = true; sawPlaying = false; startPos = -Infinity; cursor = null; gaps = []; forgetBorn();
  if (!bandRoom.playing) bandSync.send("transport", { action: "start" });
  bandBeat(); paint();
}
/* The room dropped out, so the phone carries on alone from the same spot. */
function leaveBand() {
  const p = posAt(lastRoom, bandClock.now());
  solo = { playing: true, tempo: tempoAt(lastRoom, p), epoch: ctx.currentTime * 1000, barOffset: p, pending: null };
  onBand = false; paint();
}

/* ---------- takes ---------- */
function newTake(mode) { return { mode: mode, slot: sel, ev: [], start: null, armed: false, free: false, t0: 0, snap: set.grid ? set.snap : 0, ticks: false }; }
function pressRecord() {
  if (rec) { if (rec.mode === "rec") stopTake(); return; }
  audio();
  rec = newTake("rec");
  if (running) {
    const p = heardPos();
    rec.start = onBand && !bandRoom.playing ? null : Math.max(startPos, p % 1 > 0.75 ? Math.ceil(p) : Math.floor(p));
    rec.ticks = set.grid;
  } else if (bandReady()) { rec.ticks = set.grid; start(0); }
  else if (set.grid && set.countIn) { rec.start = lead(); rec.ticks = true; start(rec.start, true); }
  else if (anyFilled() && slots.some((s, i) => s.layers.length && i !== sel)) { rec.start = lead(); rec.ticks = set.grid; start(rec.start); }
  else rec.armed = true;
  levels(); bandBeat(); paint();
}
function pressDub() {
  if (rec) { if (rec.mode === "dub") stopTake(); return; }
  if (!filled(sel)) return pressRecord();
  rec = newTake("dub"); rec.start = 0; rec.ticks = set.grid;
  mix[sel].on = true;
  if (!running) start(lead()); else levels();
  bandBeat(); paint();
}
function takeTap(id, n) {
  if (!rec) return;
  const t = ctx.currentTime * 1000;
  if (rec.armed) {
    rec.armed = false; rec.t0 = t;
    if (!set.grid) { rec.free = true; }
    else {
      solo = { playing: true, tempo: solo.tempo, epoch: t, barOffset: 0, pending: null };
      onBand = false; startPos = 0; cursor = 0; running = true; rec.start = 0; rec.ticks = true;
      loopG.gain.cancelScheduledValues(0); loopG.gain.setValueAtTime(1, ctx.currentTime);
      stayAwake(true);
    }
    rec.ev.push({ s: id, n: n, t: 0, p: 0 }); levels(); paint(); return;
  }
  if (rec.free) { rec.ev.push({ s: id, n: n, t: t - rec.t0, p: 0 }); return; }
  if (onBand && !bandRoom.playing || rec.start == null) return;
  const p = heardPos();
  if (rec.mode === "rec") {
    if (p < rec.start - 0.25) return;
    rec.ev.push({ s: id, n: n, p: Math.max(p, rec.start) });
  } else { const s = slots[rec.slot]; rec.ev.push({ s: id, n: n, p: mod(p - s.anchor, s.bars), born: p }); }
}
function stopTake() {
  const r = rec; rec = null;
  if (!r) return;
  if (!r.ev.length) {
    if (!running || (!anyFilled() && !groove && !onBand)) halt();
    levels(); paint(); return;
  }
  if (r.mode === "dub") {
    const s = slots[r.slot];
    remember();
    setSlot(r.slot, { bars: s.bars, anchor: s.anchor, layers: s.layers.concat({ ev: r.ev, snap: r.snap, gain: set.dub }) });
  } else if (r.free) {
    /* The first loop sets the tempo. The length is split into bars so the tempo lands between 75 and 150. */
    const D = Math.max(300, ctx.currentTime * 1000 - r.t0);
    let b = 1, bpm = 240000 / D;
    while (bpm < 75) { b *= 2; bpm *= 2; }
    while (bpm >= 150 && bpm / 2 >= 75) { b /= 2; bpm /= 2; }
    remember();
    solo = { playing: true, tempo: bpm, epoch: r.t0, barOffset: 0, pending: null };
    setSlot(r.slot, { bars: b, anchor: 0, layers: [{ snap: 0, gain: 1, ev: r.ev.map(e => ({ s: e.s, n: e.n, p: e.t / D * b })) }] });
    onBand = false; startPos = 0; cursor = b; running = true; flashes = [];
    loopG.gain.cancelScheduledValues(0); loopG.gain.setValueAtTime(1, ctx.currentTime);
    stayAwake(true);
  } else {
    const B = set.grid && set.len ? set.len : Math.max(1, Math.round(heardPos() - r.start));
    remember();
    setSlot(r.slot, { bars: B, anchor: r.start, layers: [{ snap: r.snap, gain: 1, ev: r.ev.map(e => ({ s: e.s, n: e.n, p: mod(e.p - r.start, B), born: e.p })) }] });
  }
  mix[r.slot].on = true;
  levels(); tick(); paint();
}
function setSlot(i, s) { slots = slots.map((q, k) => k === i ? s : q); drawCard(i); save(); }

function remember() { hist.push({ slots: slots, tempo: solo.tempo }); if (hist.length > 80) hist.shift(); fut = []; }
function travel(from, to) {
  if (rec || !from.length) return;
  to.push({ slots: slots, tempo: solo.tempo });
  const h = from.pop();
  slots = h.slots; forgetBorn();
  if (h.tempo !== solo.tempo && !onBand) setTempo(h.tempo, true);
  settle();
}
/* After slots changed as a whole. */
function settle() {
  if (running && !onBand && !anyFilled() && !groove) halt();
  for (let i = 0; i < N; i++) drawCard(i);
  levels(); save(); paint();
}
function pressClear() { if (rec || !filled(sel)) return; remember(); setSlot(sel, blank()); settle(); say("Loop " + (sel + 1) + " cleared. UNDO brings it back."); }
function pressPlay() {
  audio();
  if (filled(sel) && !mix[sel].on) { mix[sel].on = true; levels(); save(); }
  if (running) { paint(); return; }
  if (!anyFilled() && !bandReady()) { say("Nothing to play yet. Hit RECORD, then a pad."); return; }
  start(lead());
}
function pressStop() { if (rec) { const armed = rec.armed; stopTake(); if (armed) halt(); } else halt(); }

function setTempo(t, exact) {
  t = exact ? clamp(t, 40, 220) : clamp(Math.round(t), 50, 200);
  if (rec && rec.free) return;
  if (bandReady()) { bandSync.send("transport", { action: "tempo", tempo: Math.round(t) }); return; }
  if (running && ctx) { const n = ctx.currentTime * 1000, p = posAt(solo, n); solo = { playing: true, tempo: t, epoch: n, barOffset: p, pending: null }; }
  else solo.tempo = t;
  levels(); save(); paint();
}
let tapsAt = [];
function tapTempo() {
  const n = performance.now();
  if (tapsAt.length && n - tapsAt[tapsAt.length - 1] > 2000) tapsAt = [];
  tapsAt.push(n); if (tapsAt.length > 6) tapsAt.shift();
  if (tapsAt.length > 2) setTempo(60000 * (tapsAt.length - 1) / (n - tapsAt[0]));
}
function pickGroove(name) {
  audio();
  if (!name || groove === name) {
    groove = null;
    if (liveGroove.bass) { try { liveGroove.bass.stop(); } catch (e) {} liveGroove.bass = null; }
    if (running && !rec && !anyFilled() && !onBand) halt();
    paint(); return;
  }
  Object.keys(GROOVES[name].t).forEach(k => k !== "bass" && sound(k)); sound(GROOVES[name].low || "bass2");
  if (!anyFilled() && !rec && !bandReady()) setTempo(GROOVES[name].tempo);
  groove = name;
  if (!running) start(lead());
  bandBeat(); paint();
}

/* ---------- pads ---------- */
const CATS = ["fav", "all", "drums", "perc", "bass", "synth", "keys", "fx", "foley", "vox", "mine"];
const CAT_NAMES = { fav: "\u2605", all: "ALL" };
const COLORS = { drums: "#ff7566", perc: "#ffad33", bass: "#46c97d", synth: "#58a6ff", keys: "#b397ff", fx: "#34c8cf", foley: "#ff94bf", vox: "#ffd23f", mine: "#a9b8cc" };
let cat = CATS.includes(get("dustdevil-cat", "drums")) ? get("dustdevil-cat", "drums") : "drums", page = 0;
let padEls = [], noteEls = [];
function listOf(c) {
  if (c === "fav") return favs;
  if (c === "mine") return Array.from({ length: MINE }, (_, i) => "mine" + i);
  return SOUNDS.filter(s => c === "all" || s.cat === c).map(s => s.id);
}
function wave(canvas, env, color, bins) {
  const d = window.devicePixelRatio || 1, w = canvas.width = Math.max(1, Math.round(canvas.clientWidth * d)), h = canvas.height = Math.max(1, Math.round(canvas.clientHeight * d)), g = canvas.getContext("2d");
  if (!env || !env.length) return;
  const b = w / bins;
  g.fillStyle = color;
  for (let i = 0; i < bins; i++) {
    let m = 0; const a = Math.floor(i * env.length / bins), z = Math.max(a + 1, Math.floor((i + 1) * env.length / bins));
    for (let j = a; j < z; j++) if (env[j] > m) m = env[j];
    const y = Math.max(d, Math.min(1, m) * h);
    g.fillRect(i * b, (h - y) / 2, Math.max(1, b * 0.62), y);
  }
}
let ink = "#0b0d12", dark = false;
function firePad(id, n, box) {
  audio();
  play(ctx, id, 0, n, 1, padG);
  takeTap(id, n);
  if (box) flash(box);
  if (id !== set.note && box && box.dataset.id) { set.note = id; paintNotes(); save(); }
}
function flash(box) { box.classList.add("hit"); clearTimeout(box._t); box._t = setTimeout(() => box.classList.remove("hit"), 110); }
/* A pad fires the moment a finger lands. A keyboard press on a focused pad arrives as a click with no pointer. */
function onHit(box, fn) {
  box.addEventListener("pointerdown", e => { if (e.target.closest(".corner")) return; if (e.button) return; fn(); });
  box.addEventListener("click", e => { if (e.detail === 0 && !e.target.closest(".corner")) fn(); });
}
function buildPads() {
  const box = $("pads"), all = listOf(cat), pages = Math.max(1, Math.ceil(all.length / 12));
  page = mod(page, pages);
  box.textContent = ""; padEls = [];
  const show = all.slice(page * 12, page * 12 + 12);
  for (let i = 0; i < 12; i++) {
    const id = show[i];
    if (!id) { const e = el("div", "pad none"); if (cat === "fav" && !all.length && i === 0) { e.className = "pad none note"; e.textContent = "Tap the star on any pad to put it here."; } box.appendChild(e); continue; }
    const s = byId[id], b = el("div", "pad"), mine = s.cat === "mine", has = !mine || bufs[id];
    b.setAttribute("role", "button"); b.tabIndex = 0; b.dataset.id = id;
    b.style.setProperty("--c", COLORS[s.cat]);
    const cv = el("canvas"); b.appendChild(cv);
    b.appendChild(el("span", "nm", has ? s.name : sampling === id ? "STOP" : "+ MIC"));
    if (has) {
      const c = el("button", "corner", mine ? "\u2715" : "\u2605");
      c.setAttribute("aria-label", mine ? "Erase " + s.name : "Favorite " + s.name);
      if (!mine) { c.setAttribute("aria-pressed", favs.includes(id)); c.addEventListener("click", () => star(id)); }
      else c.addEventListener("click", () => { if (c.dataset.sure) eraseMine(id); else { c.dataset.sure = 1; c.textContent = "SURE?"; setTimeout(() => { delete c.dataset.sure; c.textContent = "\u2715"; }, 2500); } });
      b.appendChild(c);
    } else b.classList.add("empty");
    if (sampling === id) b.classList.add("live");
    onHit(b, () => { if (mine && !bufs[id]) sample(id); else firePad(id, 0, b); });
    b.addEventListener("keydown", e => { if (e.key === "Enter" && e.target === b) firePad(id, 0, b); });
    box.appendChild(b); padEls.push(b);
    b._wave = () => wave(cv, envs[id], dark ? COLORS[s.cat] : ink, 18);
    if (envs[id]) b._wave();
  }
  document.querySelectorAll("#cats button[data-c]").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === cat));
  $("more").disabled = pages < 2;
  $("more").textContent = pages < 2 ? "\u203A" : (page + 1) + "/" + pages + " \u203A";
}
function star(id) {
  favs = favs.includes(id) ? favs.filter(f => f !== id) : favs.concat(id);
  put("dustdevil-favs", JSON.stringify(favs));
  buildPads();
}

/* ---------- notes: any sound, played in key ---------- */
const KEYS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const SCALES = { "major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10], "major penta": [0, 2, 4, 7, 9], "minor penta": [0, 3, 5, 7, 10], "blues": [0, 3, 5, 6, 7, 10], "dorian": [0, 2, 3, 5, 7, 9, 10], "every note": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };
function noteSemis(i) {
  const sc = SCALES[set.scale] || SCALES.minor, r = byId[set.note].root == null ? 60 : byId[set.note].root;
  const home = mod(set.key - r + 6, 12) - 6;
  return home + sc[i % sc.length] + 12 * Math.floor(i / sc.length) + 12 * set.oct;
}
function buildNotes() {
  const box = $("notes"); noteEls = [];
  /* Low notes sit at the bottom, high notes at the top. */
  for (let row = 2; row >= 0; row--) for (let c = 0; c < 4; c++) {
    const i = row * 4 + c, b = el("div", "pad key");
    b.setAttribute("role", "button"); b.tabIndex = 0;
    b.appendChild(el("span", "big")); b.appendChild(el("span", "nm"));
    onHit(b, () => firePad(set.note, noteSemis(i), b));
    b.addEventListener("keydown", e => { if (e.key === "Enter") firePad(set.note, noteSemis(i), b); });
    box.appendChild(b); noteEls[i] = b;
  }
}
function paintNotes() {
  const s = byId[set.note], sc = SCALES[set.scale] || SCALES.minor;
  noteEls.forEach((b, i) => {
    b.style.setProperty("--c", COLORS[s.cat]);
    b.children[0].textContent = KEYS[mod(set.key + sc[i % sc.length], 12)];
    b.children[1].textContent = i % sc.length ? "" : "HOME";
    b.classList.toggle("home", i % sc.length === 0);
  });
  $("noteName").textContent = s.name;
  $("octOut").textContent = (set.oct > 0 ? "+" : "") + set.oct;
}

/* ---------- your own sounds ---------- */
let sampling = null, stopSample = null;
function store(name, mode, fn) {
  return new Promise((ok, no) => {
    const q = indexedDB.open("dustdevil-samples", 2);
    q.onupgradeneeded = () => ["s", "songs"].forEach(n => { if (!q.result.objectStoreNames.contains(n)) q.result.createObjectStore(n); });
    q.onerror = () => no(q.error);
    q.onsuccess = () => { const db = q.result, tx = db.transaction(name, mode), r = fn(tx.objectStore(name)); tx.oncomplete = () => { db.close(); ok(r && r.result); }; tx.onabort = tx.onerror = () => { db.close(); no(tx.error); }; };
  });
}
const padKey = (song, i) => song + "/mine" + i;
/* The microphone pads of one song, as a list with a gap for every empty pad. */
async function padsOf(song) {
  const got = [];
  await store("s", "readonly", s => { for (let i = 0; i < MINE; i++) { const q = s.get(padKey(song, i)); q.onsuccess = () => { got[i] = q.result && q.result.data ? q.result : null; }; } });
  return got;
}
const writePads = (song, list) => store("s", "readwrite", s => { list.forEach((r, i) => { if (r) s.put(r, padKey(song, i)); }); });
function keepSample(id, data, rate) {
  const b = shop.createBuffer(1, data.length, rate); b.copyToChannel(data, 0);
  bufs[id] = b; envs[id] = envelope(b);
}
async function loadMine() {
  const song = songId;
  let got = [];
  try { got = await padsOf(song); } catch (e) {}
  if (song !== songId) return;
  for (let i = 0; i < MINE; i++) { const id = "mine" + i; if (got[i]) keepSample(id, got[i].data, got[i].rate); else { delete bufs[id]; delete envs[id]; } }
  if (cat === "mine" || cat === "fav") buildPads();
  for (let i = 0; i < N; i++) drawCard(i);
}
async function sample(id) {
  if (sampling) { if (sampling === id && stopSample) stopSample(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { say("This browser gives pages no microphone."); return; }
  const song = songId;
  audio(); sampling = id; buildPads(); say("Opening the microphone");
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const mr = new MediaRecorder(stream), parts = [];
    const done = new Promise(ok => { mr.ondataavailable = e => parts.push(e.data); mr.onstop = ok; });
    mr.start();
    say("Make a noise, then tap the pad again", 4200);
    const timer = setTimeout(() => stopSample && stopSample(), 4000);
    stopSample = () => { clearTimeout(timer); stopSample = null; if (mr.state !== "inactive") mr.stop(); };
    await done;
    stream.getTracks().forEach(t => t.stop()); stream = null;
    const got = await ctx.decodeAudioData(await new Blob(parts, { type: mr.mimeType }).arrayBuffer());
    const d = got.getChannelData(0); let top = 0;
    for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > top) top = Math.abs(d[i]);
    if (top < 0.003) throw new Error("silent");
    /* Cut the quiet off both ends and bring the level up. */
    let a = 0, z = d.length - 1;
    while (a < z && Math.abs(d[a]) < top * 0.08) a++;
    while (z > a && Math.abs(d[z]) < top * 0.02) z--;
    a = Math.max(0, a - Math.floor(got.sampleRate * 0.004));
    const out = d.slice(a, z + 1), f = Math.min(out.length >> 1, Math.floor(got.sampleRate * 0.008));
    for (let i = 0; i < out.length; i++) out[i] *= 0.9 / top * Math.min(1, (i + 1) / 32, (out.length - i) / Math.max(1, f));
    if (song === songId) keepSample(id, out, got.sampleRate);
    say(byId[id].name + " is on the pad");
    store("s", "readwrite", s => s.put({ data: out, rate: got.sampleRate }, song + "/" + id)).catch(() => say("Saved for now, this browser blocks storage"));
  } catch (e) {
    say(e && e.message === "silent" ? "Heard nothing. Tap the pad and try louder." : e && e.name === "NotAllowedError" ? "The microphone is blocked for this page" : "The microphone did not open");
  }
  if (stream) stream.getTracks().forEach(t => t.stop());
  sampling = null; stopSample = null;
  if (cat === "mine") buildPads();
}
function eraseMine(id) { delete bufs[id]; delete envs[id]; store("s", "readwrite", s => s.delete(songId + "/" + id)).catch(() => {}); buildPads(); for (let i = 0; i < N; i++) drawCard(i); }

/* ---------- export ---------- */
function stamp() { const d = new Date(), p = n => String(n).padStart(2, "0"); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }
/* Renders loops to a WAV that repeats without a seam: it plays a run up first, so echoes and long tails already ring at the start. */
async function render(which, withGroove, span) {
  const list = which.filter(filled), gcd = (a, b) => b > 1e-9 ? gcd(b, a % b) : a;
  let B = withGroove ? grooveBars : 0;
  list.forEach(i => { const b = slots[i].bars; B = B ? Math.min(64, B * b / gcd(B, b)) : b; });
  if (span) B = span;
  if (!B) return null;
  const tempo = tempoNow(), sec = 240 / tempo, run = Math.ceil(4 / sec / B) * B, from = (list.length ? lead() : 0) - run;
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, rate = 44100;
  const c = new OC(2, Math.ceil((run + B) * sec * rate) + 8, rate), b = makeBus(c), loop = c.createGain();
  tuneBus(b, tempo); b.out.gain.value = 0.9; loop.connect(b.in);
  const at = x => Math.max(0, (x - from) * sec);
  list.forEach(i => {
    const g = c.createGain(), s = slots[i]; g.gain.value = mix[i].vol; g.connect(loop);
    hitsOf({ bars: s.bars, anchor: s.anchor }, s.layers.map(l => ({ snap: l.snap, gain: l.gain, ev: l.ev.map(e => ({ s: e.s, p: e.p, n: e.n })) })), from, from + run + B, (e, l, x) => play(c, e.s, at(x), e.n, l.gain, g));
  });
  if (withGroove) { const keep = startPos; startPos = -Infinity; const g = c.createGain(); g.gain.value = set.grooveVol; g.connect(loop); grooveHits(c, g, from, from + run + B, at, false, {}); startPos = keep; }
  const out = await c.startRendering(), a = Math.round(run * sec * rate), n = Math.round(B * sec * rate);
  return { l: out.getChannelData(0).subarray(a, a + n), r: out.getChannelData(1).subarray(a, a + n), rate: rate, bars: B };
}
function wav(x) {
  const n = x.l.length, b = new ArrayBuffer(44 + n * 4), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, x.rate, true); v.setUint32(28, x.rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 4, true);
  for (let i = 0, o = 44; i < n; i++, o += 4) { v.setInt16(o, clamp(x.l[i], -1, 1) * 32767, true); v.setInt16(o + 2, clamp(x.r[i], -1, 1) * 32767, true); }
  return b;
}
/* Packs files into one zip with no squeezing, since sound barely shrinks. */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function zip(files) {
  const parts = [], index = []; let at = 0;
  const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  files.forEach(f => {
    const name = new TextEncoder().encode(f.name), data = new Uint8Array(f.data); let c = 0xFFFFFFFF;
    for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 255] ^ (c >>> 8);
    c = (c ^ 0xFFFFFFFF) >>> 0;
    const head = (size, central) => {
      const v = new DataView(new ArrayBuffer(size)); let o = 0; const two = x => { v.setUint16(o, x, true); o += 2; }, four = x => { v.setUint32(o, x, true); o += 4; };
      four(central ? 0x02014b50 : 0x04034b50); if (central) two(20); two(20); two(0x0800); two(0); two(time); two(day); four(c); four(data.length); four(data.length); two(name.length); two(0);
      if (central) { two(0); two(0); two(0); four(0); four(at); }
      return v.buffer;
    };
    index.push(head(46, true), name); parts.push(head(30, false), name, data); at += 30 + name.length + data.length;
  });
  const size = index.reduce((n, x) => n + x.byteLength, 0), v = new DataView(new ArrayBuffer(22));
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
  return new Blob(parts.concat(index, v.buffer), { type: "application/zip" });
}
function handOver(blob, name) {
  const a = document.createElement("a"), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const fileName = tail => "dustdevil-" + VERSION + "-" + (songName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "song") + "-" + tail;
/* Every loop as its own file, all the same length and all starting together, so they line up in any music program. */
async function exportParts() {
  if (saving || rec || (!anyFilled() && !groove)) return;
  saving = true; paint();
  try {
    const list = slots.map((s, i) => s.layers.length ? i : -1).filter(i => i >= 0), files = [], gcd = (a, b) => b > 1e-9 ? gcd(b, a % b) : a, mark = stamp();
    let B = groove ? grooveBars : 0;
    list.forEach(i => { const b = slots[i].bars; B = B ? Math.min(64, B * b / gcd(B, b)) : b; });
    for (const i of list) { say("Saving loop " + (i + 1), 60000); files.push({ name: fileName("loop" + (i + 1) + ".wav"), data: wav(await render([i], false, B)) }); }
    if (groove) { say("Saving the groove", 60000); files.push({ name: fileName("groove.wav"), data: wav(await render([], true, B)) }); }
    handOver(zip(files), fileName("parts-" + mark + ".zip"));
    say("Saved " + files.length + (files.length === 1 ? " part" : " parts") + " in one zip");
  } catch (e) { say("Those are too long for this phone to save"); }
  saving = false; paint();
}
let saving = false;
async function exportWav(mixdown) {
  if (saving || rec) return;
  saving = true; say(mixdown ? "Mixing" : "Saving loop " + (sel + 1)); paint();
  try {
    const x = mixdown ? await render(mix.map((m, i) => m.on ? i : -1).filter(i => i >= 0), !!groove) : await render([sel], false);
    if (!x) say("Nothing to save yet");
    else {
      handOver(new Blob([wav(x)], { type: "audio/wav" }), fileName((mixdown ? "mix" : "loop" + (sel + 1)) + "-" + stamp() + ".wav"));
      say("Saved " + (x.l.length / x.rate).toFixed(1) + " seconds");
    }
  } catch (e) { say("That one is too long for this phone to save"); }
  saving = false; paint();
}

/* ---------- songs ---------- */
let busy = false;   // one song change at a time
const allSongs = () => store("songs", "readonly", s => s.getAll()).then(l => (l || []).filter(o => o && o.id).sort((a, b) => b.when - a.when)).catch(() => []);
async function freshName(base) {
  const used = new Set((await allSongs()).map(o => o.name)); used.add(songName);
  if (base !== "Song" && !used.has(base)) return base;
  let n = base === "Song" ? 1 : 2; while (used.has(base + " " + n)) n++;
  return base + " " + n;
}
/* Shows a song that was just read in. */
function arrive() {
  hist = []; fut = []; cursor = null; onBand = false;
  $("songName").value = songName; $("songTag").textContent = songName;
  paintControls(); levels(); if (cat === "mine" || cat === "fav") buildPads();
  for (let i = 0; i < N; i++) drawCard(i);
  paint();
}
/* Leaves the open song and moves to another. The open one is written first, so nothing is lost on the way. */
async function moveTo(make) {
  if (rec || busy || sampling || saving) { say("Finish the take first"); return false; }
  busy = true;
  try {
    halt(); await saveNow();
    const o = await make();
    if (!o) return false;
    unpack(o); arrive(); await saveNow(); await loadMine();
    return true;
  } catch (e) { say("That song did not open"); return false; }
  finally { busy = false; listSongs(); }
}
const openSong = id => id === songId ? menu(false) : moveTo(() => store("songs", "readonly", s => s.get(id))).then(ok => { if (ok) say(songName + " is open"); });
/* A new song starts empty but brings your microphone pads and your take settings along. */
function newSong(base, copy) {
  return moveTo(async () => {
    const o = copy ? pack() : { set: { grid: set.grid, countIn: set.countIn, click: set.click, snap: set.snap, len: set.len, volume: set.volume } }, pads = await padsOf(songId).catch(() => []);
    o.name = await freshName(base); o.id = newId();
    await writePads(o.id, pads).catch(() => {});
    return o;
  });
}
async function dropSong() {
  if (rec || busy || sampling || saving) return;
  busy = true; halt(); clearTimeout(saveTimer);
  const gone = songId, name = songName;
  try {
    await store("songs", "readwrite", s => s.delete(gone));
    await store("s", "readwrite", s => { for (let i = 0; i < MINE; i++) s.delete(padKey(gone, i)); });
  } catch (e) {}
  const next = (await allSongs())[0];
  unpack(next || {}); arrive(); await saveNow(); await loadMine();
  busy = false; listSongs(); say(name + " is deleted");
}
async function listSongs() {
  const l = await allSongs(), box = $("songs");
  box.textContent = "";
  l.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).forEach(o => {
    const b = el("button", "song"), n = (o.slots || []).filter(s => s.layers && s.layers.length).length;
    b.append(el("span", "", o.name), el("small", "", n + (n === 1 ? " loop" : " loops") + ", " + new Date(o.when).toLocaleDateString()));
    b.setAttribute("aria-pressed", o.id === songId);
    b.addEventListener("click", () => openSong(o.id)); box.appendChild(b);
  });
}
/* Backup: every song and its microphone pads in one file. Restore adds the songs next to the ones already here. */
function toText(f) { const n = new Int16Array(f.length); for (let i = 0; i < f.length; i++) n[i] = clamp(f[i], -1, 1) * 32767; const b = new Uint8Array(n.buffer); let t = ""; for (let i = 0; i < b.length; i += 8190) t += btoa(String.fromCharCode.apply(null, b.subarray(i, i + 8190))); return t; }
function fromText(t) { const b = Uint8Array.from(atob(t), c => c.charCodeAt(0)), n = new Int16Array(b.buffer, 0, b.length >> 1), f = new Float32Array(n.length); for (let i = 0; i < n.length; i++) f[i] = n[i] / 32767; return f; }
async function backUp() {
  if (busy) return;
  busy = true; say("Backing up", 60000);
  try {
    await saveNow();
    const l = await allSongs(), out = [];
    for (const o of l) out.push({ song: o, pads: (await padsOf(o.id)).map(p => p && { rate: p.rate, data: toText(p.data) }) });
    handOver(new Blob([JSON.stringify({ app: "dustdevil", v: 1, songs: out })], { type: "application/json" }), "dustdevil-" + VERSION + "-backup-" + stamp() + ".json");
    say("Backed up " + l.length + (l.length === 1 ? " song" : " songs"));
  } catch (e) { say("The backup did not save"); }
  busy = false;
}
async function restore(file) {
  if (!file || busy) return;
  busy = true; say("Reading the backup", 60000);
  let n = 0;
  try {
    const o = JSON.parse(await file.text());
    if (o.app !== "dustdevil" || !Array.isArray(o.songs)) throw 0;
    for (const q of o.songs) {
      if (!q || !q.song || !Array.isArray(q.song.slots)) continue;
      const id = newId() + n, name = await freshName(String(q.song.name || "Song").trim().slice(0, 36) || "Song");
      const pads = (Array.isArray(q.pads) ? q.pads : []).slice(0, MINE).map(p => p && typeof p.data === "string" && p.data.length < 4e6 && p.rate >= 8000 && p.rate <= 192000 ? { rate: +p.rate, data: fromText(p.data) } : null);
      await writePads(id, pads);
      await store("songs", "readwrite", s => s.put(Object.assign({}, q.song, { id: id, name: name, when: +q.song.when || Date.now() }), id));
      n++;
    }
    say(n ? "Brought back " + n + (n === 1 ? " song" : " songs") : "No songs in that file");
  } catch (e) { say(n ? "Brought back " + n + ", then the file broke off" : "That is not a Dust Devil backup"); }
  busy = false; listSongs();
}
/* First start of v5: gives the loops from v4 a song of their own, moves their microphone pads in,
   and picks up the stored song when it is newer than the quick copy. */
async function settleIn() {
  try {
    const old = [];
    await store("s", "readwrite", s => { for (let i = 0; i < MINE; i++) { const q = s.get("mine" + i); q.onsuccess = () => { if (q.result) { old.push(i); s.put(q.result, padKey(songId, i)); s.delete("mine" + i); } }; } });
    const l = await allSongs(), here = l.find(o => o.id === songId);
    const newer = here ? here.when > songWhen && here : !songWhen && !anyFilled() && !old.length && l[0];
    if (newer && !running && !rec) { unpack(newer); arrive(); }
  } catch (e) {}
  await saveNow(); await loadMine(); listSongs();
}

/* ---------- demo ---------- */
/* The demo opens as a song of its own when the open song already has loops in it. */
async function demo() {
  if (rec || busy) return;
  audio();
  if (anyFilled() && !(await newSong("Demo"))) return;
  if (songName !== "Demo" && !songName.startsWith("Demo ")) rename(await freshName("Demo"));
  const line = (id, text, per) => { const ev = []; text.trim().split(/\s+/).forEach((w, i) => { if (w !== ".") w.split(",").forEach(x => ev.push({ s: id, p: i / per, n: x === "x" ? 0 : +x })); }); return ev; };
  const L = (bars, ...evs) => ({ bars: bars, anchor: 0, layers: evs.map(ev => ({ snap: 0, gain: 1, ev: ev })) });
  remember();
  slots = [
    L(2, line("kick1", "x . . . . . x . . x . . . . . . x . . . . . x . . . x . . . . .", 16), line("snare1", ". . . . x . . . . . . . x . . . . . . . x . . . . . . . x . . x", 16)),
    L(1, line("hhc", "x . x . x . x . x . x x x . x .", 16), line("tamb", ". . . . x . . . . . . . x . . .", 16)),
    L(4, line("upright", "0 . . . . . 0 . . . 3 . . . . . -4 . . . . . -4 . . . 0 . . . . . 3 . . . . . 3 . . . 7 . . . . . -2 . . . . . -2 . . . 2 . . . . .", 16)),
    L(4, line("epiano", ". . 5,8,12 . . . . 5,8,12 . . 1,5,8 . . . . 1,5,8 . . 3,8,12 . . . . 3,8,12 . . 3,7,10 . . . . 3,7,10", 8)),
    L(4, line("kalimba", "0 . . 3 . . 7 . 5 . 3 . 0 . . . -4 . . 0 . . 3 . 5 . 3 . 0 . . . 7 . . 10 . . 12 . 10 . 7 . 5 . . . 5 . . 7 . . 10 . 5 . 3 . -2 . . .", 16)),
    L(4, line("voxoo", "12 . . . 8 . . . 15 . . . 14 . . .", 4)),
    L(4, line("rattler", ". . . . . . . . . . . . . . x .", 4)),
    blank()
  ];
  mix = [0.85, 0.5, 0.9, 0.45, 0.6, 0.3, 0.4, 0.8].map(v => ({ on: true, vol: v }));
  set.echo = 0.22; set.room = 0.2; set.filter = 0; set.key = 9; sel = 0;
  if (running) halt();
  setTempo(92); settle(); paintControls();
  start(0); menu(false);
}

function rename(name) {
  name = name.trim().slice(0, 40);
  if (name) songName = name;
  $("songName").value = songName; $("songTag").textContent = songName;
  saveNow().then(listSongs);
}

/* ---------- band ----------
   BLUE PHONE: the same room and the same server as v2 and v3, so Stompbox Lab, Axiom and Spectral Engine still join in.
   The server knows this app as "looper", so that name stays on the wire. */
const BAND_URL = (window.DUSTDEVIL_CONFIG && window.DUSTDEVIL_CONFIG.syncUrl) || "";
const bandClock = createServerClock({ send: m => bandSync.send(m.type, m), onChange: () => paintBand() });
const bandSync = createBoardSync({
  app: "looper", schema: 1, url: BAND_URL,
  exportState: () => null, loadState: () => false, applyChange: () => {},
  onStatus: s => { if (s === "live") { bandClock.start(); bandBeat(); } else { bandClock.stop(); bandRoom = null; station.set(null); } paintBand(); }
});
bandSync.on("pong", m => bandClock.pong(m));
bandSync.on("seat", () => {});
bandSync.on("loop", m => {
  const s = m.state;
  bandRoom = s && s.tempo > 0 && typeof s.epoch === "number" ? s : null;
  if (bandRoom) lastRoom = bandRoom;
  bandPhones = m.phones || 0;
  station.set(bandRoom && bandRoom.follow && bandRoom.playing ? m.station : null);
  /* The band stopped while this phone was playing along, so this phone stops too. */
  if (running && onBand && sawPlaying && !(bandRoom && bandRoom.playing)) { if (rec) stopTake(); halt(); }
  levels(); paint();
});
/* BLUE PHONE EDIT: v6 the room can play in time with Pajamastan Radio. FOLLOW is for the whole room.
   HEAR IT is for this phone, so only the phones you pick play the station. */
const station = createStation({ ctx: () => ctx, clock: bandClock, late: () => trim / 1000 - lateness(), onChange: () => paintStation() });
const following = () => !!(bandRoom && bandRoom.follow);
function hear(on) { audio(); station.volume(set.volume); station.listen(on); paintStation(); bandBeat(); }
function follow() {
  if (!bandReady() || rec) return;
  const on = !following();
  hear(on);
  if (on && !running) start(lead());
  bandSync.send("transport", { action: "follow", on: on });
}
function paintStation() {
  const f = following();
  $("airGo").disabled = !bandReady(); $("airGo").setAttribute("aria-pressed", f);
  $("airHear").disabled = !f; $("airHear").setAttribute("aria-pressed", f && station.on);
  $("airText").textContent = !bandReady() ? "Join a room first." : !f ? "Off." : bandRoom.playing ? station.text() : "Following. PLAY starts everyone.";
  ["tDn", "tUp", "tTap"].forEach(id => { $(id).disabled = f && bandReady(); });
}
function bandReady() { return !!(bandRoom && bandSync.status === "live" && bandClock.synced); }
/* A phone that is playing and on screen tells the server every ten seconds. With no player the server stops the loop. */
function bandBeat() { if ((running || rec || station.on && following()) && bandSync.status === "live" && !document.hidden) bandSync.send("beat"); }

/* ---------- screen ---------- */
let sayTimer = null, said = "";
function say(text, ms) { said = text; clearTimeout(sayTimer); sayTimer = setTimeout(() => { said = ""; paintStatus(); }, ms || 3000); paintStatus(); }
function clockText(s) { return Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0"); }
function paintStatus() {
  let a = "READY", b = "Hit RECORD, then a pad", k = "idle";
  if (rec && rec.armed) { a = "ARMED"; b = "Starts on your first tap"; k = "rec"; }
  else if (rec) {
    const p = !rec.free && running && ctx && !(onBand && !(bandRoom && bandRoom.playing)) ? heardPos() : null;
    k = rec.mode;
    if (p != null && rec.start != null && p < rec.start) { a = "COUNT " + clamp(Math.floor((p - rec.start + 1) * 4) + 1, 1, 4); b = "Loop " + (rec.slot + 1) + " starts on the bar"; }
    else if (rec.mode === "dub") { a = "DUBBING"; b = "STOP keeps the layer"; }
    else { a = "RECORDING"; b = rec.free ? clockText((ctx.currentTime * 1000 - rec.t0) / 1000) + ", STOP closes the loop" : p != null && rec.start != null ? "Bar " + (Math.floor(p - rec.start) + 1) + (set.grid && set.len ? " of " + set.len : ", STOP closes the loop") : "Waiting for the band"; }
  } else if (running) {
    a = "PLAYING"; k = "play"; b = groove && !filled(sel) ? "Groove " + groove : "";
    const s = slots[sel];
    if (s.bars && ctx && !(onBand && !(bandRoom && bandRoom.playing))) {
      const p = heardPos() - s.anchor, sec = 240 / tempoNow();
      b = clockText(mod(p, s.bars) * sec) + " of " + clockText(s.bars * sec) + ", pass " + Math.max(1, Math.floor((heardPos() - (onBand ? s.anchor : lead())) / s.bars) + 1);
      if (onBand) b = b.replace(/, pass.*/, ", with the band");
    } else if (onBand) b = bandRoom && bandRoom.playing ? "With the band" : "Waiting for the band";
  } else if (anyFilled()) { a = "STOPPED"; b = "PLAY starts every loop"; }
  if (said) b = said;
  const L = $("stLabel"), S = $("stSub"), box = $("status");
  if (L.textContent !== a) L.textContent = a;
  if (S.textContent !== b) S.textContent = b;
  if (box.dataset.k !== k) box.dataset.k = k;
}
function paintBand() {
  if (!$("bandStatus")) return;
  const st = bandSync.status;
  let t = st === "off" ? "The band is off." : st === "no room" ? "Type the same room code on every phone." : st === "live" ? "" : st;
  if (st === "live") t = bandPhones + (bandPhones === 1 ? " phone" : " phones") + " in the room. " + (bandRoom && bandRoom.playing ? "Playing at " + Math.round(tempoNow()) + "." : "Stopped. PLAY starts everyone.") + (bandClock.synced ? " Clock locked, " + Math.round(bandClock.rtt) + " ms." : " Finding the clock.");
  $("bandStatus").textContent = t;
  $("bandPlay").textContent = running ? "STOP" : "PLAY";
  paintStation();
  $("roomChip").textContent = st === "live" ? bandSync.room.toUpperCase() + " " + bandPhones : st === "no room" || st === "off" ? "SOLO" : "JOINING";
  $("roomChip").classList.toggle("live", st === "live");
}
function paint() {
  const r = rec && rec.mode === "rec", d = rec && rec.mode === "dub", has = filled(sel);
  const state = (id, on, off) => { $(id).setAttribute("aria-pressed", !!on); $(id).disabled = !!off; };
  state("bRec", r, d); state("bDub", d, r || (!has && !d)); state("bPlay", running && !rec, !!rec); state("bStop", false, !running && !rec);
  $("bUndo").disabled = !!rec || !hist.length; $("bRedo").disabled = !!rec || !fut.length; $("bClear").disabled = !!rec || !has;
  $("bParts").disabled = !!rec || saving || (!groove && !anyFilled()); $("bSave").disabled = !!rec || saving || !has; $("bMix").disabled = !!rec || saving || (!groove && !slots.some((s, i) => s.layers.length && mix[i].on));
  $("tempo").textContent = Math.round(tempoNow());
  document.querySelectorAll("#mode button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.g === "1") === set.grid));
  for (let i = 0; i < N; i++) {
    const c = cards[i];
    c.box.classList.toggle("sel", i === sel); c.box.classList.toggle("has", filled(i)); c.box.classList.toggle("off", !mix[i].on);
    c.box.classList.toggle("rec", !!rec && rec.slot === i);
    c.top.setAttribute("aria-pressed", i === sel);
    c.on.textContent = mix[i].on ? "ON" : "OFF"; c.on.setAttribute("aria-pressed", mix[i].on); c.on.disabled = !filled(i);
    faders[i].box.classList.toggle("off", !mix[i].on || !filled(i));
  }
  document.querySelectorAll("#grooves .pad").forEach(b => b.setAttribute("aria-pressed", b.dataset.g === groove));
  $("grooveOut").textContent = groove ? groove + " is on" : "Pick a drummer";
  $("grooveOff").disabled = !groove;
  paintStatus(); paintBand(); drawRing();
}

/* loop cards */
const cards = [], faders = [];
function buildCards() {
  for (let i = 0; i < N; i++) {
    const box = el("div", "card"), top = el("button", "face"), cv = el("canvas"), head = el("i", "head"), on = el("button", "on");
    top.append(el("b", "", i + 1), el("span", "len"), cv, head); box.append(top, on); $("cards").appendChild(box);
    top.setAttribute("aria-label", "Loop " + (i + 1)); on.setAttribute("aria-label", "Loop " + (i + 1) + " on or off");
    top.addEventListener("click", () => { if (rec) return; sel = i; save(); paint(); });
    on.addEventListener("click", () => { mix[i].on = !mix[i].on; levels(); save(); paint(); });
    cards.push({ box: box, top: top, cv: cv, head: head, on: on });
  }
}
function drawCard(i) {
  const c = cards[i], s = slots[i];
  c.top.children[1].textContent = s.bars ? (s.bars < 1 ? "1/" + 1 / s.bars : s.bars) + (s.bars > 1 ? " BARS" : " BAR") : "";
  if (!s.bars) { wave(c.cv, null, ink, 1); return; }
  const bins = 160, env = new Array(bins).fill(0), ten = s.bars * 24000 / tempoNow();
  s.layers.forEach(l => l.ev.forEach(e => {
    const v = envs[e.s] || (byId[e.s].render ? [0.6, 0.3] : null); if (!v) return;
    const at = snapped(e.p, l.snap) / s.bars * bins, w = bins / ten / Math.pow(2, e.n / 12);
    for (let j = 0; j < v.length; j++) { const k = mod(Math.floor(at + j * w), bins), a = v[j] * l.gain; if (a > env[k]) env[k] = a; }
  }));
  wave(c.cv, env, dark ? "#7db4ff" : "#1463e6", 32);
}
function buildFaders() {
  for (let i = 0; i < N; i++) {
    const box = el("div", "fader"), slot = el("div", "slot"), fill = el("i"), num = el("b", "", i + 1);
    slot.appendChild(fill); box.append(slot, num); $("faders").appendChild(box);
    slot.tabIndex = 0; slot.setAttribute("role", "slider"); slot.setAttribute("aria-label", "Loop " + (i + 1) + " volume"); slot.setAttribute("aria-valuemin", 0); slot.setAttribute("aria-valuemax", 100);
    const put2 = v => { mix[i].vol = clamp(v, 0, 1); draw(); levels(); save(); };
    const draw = () => { fill.style.height = mix[i].vol * 100 + "%"; slot.setAttribute("aria-valuenow", Math.round(mix[i].vol * 100)); };
    const from = e => { const r = slot.getBoundingClientRect(); put2(1 - (e.clientY - r.top) / r.height); };
    slot.addEventListener("pointerdown", e => { slot.setPointerCapture(e.pointerId); from(e); });
    slot.addEventListener("pointermove", e => { if (slot.hasPointerCapture(e.pointerId)) from(e); });
    slot.addEventListener("keydown", e => { const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key]; if (d) { put2(mix[i].vol + d); e.preventDefault(); } });
    faders.push({ box: box, draw: draw });
  }
}

/* The dust devil: eight rings, one per loop. A hit is a dot on its ring and the arm sweeps round once per longest loop. */
const ring = $("ring");
let skin = {};
function readSkin() {
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  skin = { ink: v("--ink"), faint: v("--faint"), blue: v("--blue"), red: v("--red"), panel: v("--panel") };
  ink = "#0b0d12"; dark = document.documentElement.dataset.theme === "dark";
}
function drawRing() {
  const d = window.devicePixelRatio || 1, size = Math.round(ring.clientWidth * d);
  if (!size) return;
  if (ring.width !== size) { ring.width = size; ring.height = size; }
  const g = ring.getContext("2d"), mid = size / 2, big = mid - 5 * d, gapR = big / 9.6, live = running && ctx && !(onBand && !(bandRoom && bandRoom.playing));
  g.clearRect(0, 0, size, size);
  let M = 0; slots.forEach(s => { if (s.bars > M) M = s.bars; });
  if (rec && rec.mode === "rec" && !rec.free && rec.start != null && live) M = Math.max(M, set.grid && set.len ? set.len : Math.ceil(Math.max(0.01, heardPos() - rec.start)));
  if (!M) M = groove ? grooveBars : 1;
  const zero = anyFilled() ? lead() : rec && rec.start != null && !rec.free ? rec.start : 0;
  const pos = live ? heardPos() - zero : 0, arm = rec && rec.free ? ((ctx.currentTime * 1000 - rec.t0) / 4000) % 1 : mod(pos, M) / M;
  const spot = (r, a) => [mid + Math.sin(a * Math.PI * 2) * r, mid - Math.cos(a * Math.PI * 2) * r];
  const dot = (r, a, size2, color) => { const q = spot(r, a); g.beginPath(); g.arc(q[0], q[1], size2, 0, 7); g.fillStyle = color; g.fill(); };
  g.lineCap = "round";
  for (let i = 0; i < N; i++) {
    const r = big - i * gapR, on = i === sel;
    g.beginPath(); g.arc(mid, mid, r, 0, 7); g.lineWidth = (on ? 2.5 : 1) * d; g.strokeStyle = on ? (rec && !rec.armed ? skin.red : skin.blue) : skin.faint; g.stroke();
  }
  for (let q = 0; q < Math.min(64, M * 4); q++) { const a = q / (M * 4), bar = q % 4 === 0, x = spot(big + 4 * d, a), y = spot(big - (bar ? 3 : 0) * d, a); g.beginPath(); g.moveTo(x[0], x[1]); g.lineTo(y[0], y[1]); g.lineWidth = (bar ? 2.5 : 1) * d; g.strokeStyle = skin.ink; g.stroke(); }
  for (let i = 0; i < N; i++) {
    const s = slots[i], r = big - i * gapR, pend = takeLayer(i), redo = rec && rec.mode === "rec" && rec.slot === i && !rec.armed;
    if (!s.bars || redo) continue;
    g.globalAlpha = mix[i].on ? 1 : 0.22;
    (pend ? s.layers.concat(pend) : s.layers).forEach(l => l.ev.forEach(e => {
      const p = mod(snapped(e.p, l.snap), s.bars) + s.anchor - zero;
      for (let k = 0; k < Math.min(64, Math.round(M / s.bars)); k++) {
        const a = mod(p + k * s.bars, M) / M, near = live ? mod(arm - a, 1) * M : 9;
        dot(r, a, (near < 0.09 ? 6.5 - near * 28 : 3.6) * d, skin.ink); dot(r, a, (near < 0.09 ? 5 - near * 28 : 2.5) * d, COLORS[byId[e.s].cat]);
      }
    }));
    g.globalAlpha = 1;
  }
  if (rec && rec.mode === "rec") rec.ev.forEach(e => { const a = rec.free ? (e.t / 4000) % 1 : mod(e.p - zero, M) / M; dot(big - rec.slot * gapR, a, 4 * d, skin.ink); dot(big - rec.slot * gapR, a, 2.8 * d, COLORS[byId[e.s].cat]); });
  if (live || (rec && rec.free)) { const a = spot(big + 3 * d, arm), b = spot(gapR * 0.9, arm); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.lineWidth = 3 * d; g.strokeStyle = rec ? skin.red : skin.blue; g.stroke(); }
  dot(0, 0, gapR * 0.62, rec ? skin.red : running ? skin.blue : skin.ink);
}
let lastText = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (!running && !rec) return;
  if (t - lastText > 90) { lastText = t; paintStatus(); }
  drawRing();
  const live = running && !(onBand && !(bandRoom && bandRoom.playing)), here = live ? heardPos() : 0;
  for (let i = 0; i < N; i++) { const s = slots[i]; cards[i].head.style.transform = s.bars && live && mix[i].on ? "translateX(" + mod(here - s.anchor, s.bars) / s.bars * cards[i].cv.clientWidth + "px)" : "translateX(-9px)"; }
  if (flashes.length) {
    const n = ctx.currentTime - lateness();
    flashes = flashes.filter(f => { if (f.t > n) return true; if (tab === "pads" && n - f.t < 0.2) { const b = padEls.find(x => x.dataset.id === f.id); if (b) flash(b); } return false; });
    if (flashes.length > 400) flashes = [];
  }
}
let lock = null;
function stayAwake(on) {
  if (!navigator.wakeLock) return;
  if (on && !lock && !document.hidden) navigator.wakeLock.request("screen").then(l => { if (!running) { l.release(); return; } lock = l; l.addEventListener("release", () => { if (lock === l) lock = null; }); }).catch(() => {});
  if (!on && lock) { lock.release().catch(() => {}); lock = null; }
}

/* ---------- controls ---------- */
let tab = "pads";
function show(name) {
  tab = name;
  document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.t === name));
  document.querySelectorAll(".panel").forEach(p => { const on = p.dataset.p === name; p.classList.toggle("show", on); p.inert = !on; });
}
function menu(open) {
  const m = $("menu"); if (open == null) open = !m.classList.contains("open");
  m.classList.toggle("open", open); m.inert = !open;
  $("bMenu").setAttribute("aria-expanded", open); $("bMenu").classList.toggle("open", open);
}
function choice(id, key, cast) {
  const box = $(id);
  box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; set[key] = cast(b.dataset.v); save(); paintControls(); paint(); });
}
const SLIDERS = [["volume", "Volume", 0, 1], ["echo", "Echo", 0, 1], ["room", "Room", 0, 1], ["filter", "Filter", -1, 1], ["grooveVol", "Groove", 0, 1], ["dub", "Dub level", 0, 1]];
function sliderText(k, v) { return k === "filter" ? (Math.abs(v) < 0.04 ? "off" : (v < 0 ? "dark " : "thin ") + Math.round(Math.abs(v) * 100)) : Math.round(v * 100); }
function paintControls() {
  [["cCount", "countIn"], ["cClick", "click"], ["cSnap", "snap"], ["cLen", "len"]].forEach(q => $(q[0]).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(+set[q[1]]) === b.dataset.v)));
  SLIDERS.forEach(q => { const i = $("s-" + q[0]); i.value = set[q[0]]; i.nextSibling.textContent = sliderText(q[0], set[q[0]]); });
  $("key").value = set.key; $("scale").value = set.scale;
  $("trim").textContent = (trim > 0 ? "+" : "") + trim + " ms";
  document.querySelectorAll("#cTheme button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === (dark ? "dark" : "light")));
  faders.forEach(f => f.draw()); paintNotes();
}
function theme(t) {
  if (t === "dark") document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
  put("dustdevil-theme", t); readSkin(); paintControls(); padEls.forEach(b => envs[b.dataset.id] && b._wave());
  for (let i = 0; i < N; i++) drawCard(i);
  drawRing();
}
(function wire() {
  readSkin(); buildCards(); buildFaders(); buildNotes();
  CATS.forEach(c => { const b = el("button", "", CAT_NAMES[c] || c.toUpperCase()); b.dataset.c = c; if (c === "fav") b.setAttribute("aria-label", "Favorites"); b.addEventListener("click", () => { cat = c; page = 0; put("dustdevil-cat", c); buildPads(); }); $("cats").appendChild(b); });
  const more = el("button", "", "\u203A"); more.id = "more"; more.setAttribute("aria-label", "More sounds"); more.addEventListener("click", () => { page++; buildPads(); }); $("cats").appendChild(more);
  Object.keys(GROOVES).forEach(n => { const b = el("button", "pad groove"); b.dataset.g = n; b.append(el("span", "big", GROOVES[n].tempo), el("span", "nm", n)); b.addEventListener("click", () => pickGroove(n)); $("grooves").appendChild(b); });
  SLIDERS.forEach(q => { const l = el("label", "sl"), i = el("input"); i.type = "range"; i.id = "s-" + q[0]; i.min = q[2]; i.max = q[3]; i.step = 0.01; l.append(el("span", "", q[1]), i, el("output")); $("fx").appendChild(l);
    i.addEventListener("input", () => { set[q[0]] = q[0] === "filter" && Math.abs(i.value) < 0.04 ? 0 : +i.value; i.nextSibling.textContent = sliderText(q[0], set[q[0]]); levels(); save(); }); });
  KEYS.forEach((k, i) => $("key").add(new Option("Key of " + k, i))); Object.keys(SCALES).forEach(s => $("scale").add(new Option(s, s)));
  $("key").addEventListener("change", e => { set.key = +e.target.value; paintNotes(); save(); });
  $("scale").addEventListener("change", e => { set.scale = e.target.value; paintNotes(); save(); });
  const oct = d => { set.oct = clamp(set.oct + d, -2, 2); paintNotes(); save(); };
  $("octDn").addEventListener("click", () => oct(-1)); $("octUp").addEventListener("click", () => oct(1));

  $("bRec").addEventListener("click", pressRecord); $("bDub").addEventListener("click", pressDub);
  $("bPlay").addEventListener("click", pressPlay); $("bStop").addEventListener("click", pressStop);
  $("bUndo").addEventListener("click", () => travel(hist, fut)); $("bRedo").addEventListener("click", () => travel(fut, hist));
  $("bClear").addEventListener("click", pressClear); $("bSave").addEventListener("click", () => exportWav(false)); $("bMix").addEventListener("click", () => exportWav(true)); $("bParts").addEventListener("click", exportParts);
  $("tDn").addEventListener("click", () => setTempo(Math.round(tempoNow()) - 1)); $("tUp").addEventListener("click", () => setTempo(Math.round(tempoNow()) + 1)); $("tTap").addEventListener("click", tapTempo);
  document.querySelectorAll("#mode button").forEach(b => b.addEventListener("click", () => { if (rec) return; set.grid = b.dataset.g === "1"; save(); paint(); say(set.grid ? "Count in, click, taps snap to the beat" : "Your first loop sets the tempo"); }));
  document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => show(b.dataset.t)));
  $("grooveOff").addEventListener("click", () => pickGroove(null));
  $("allOn").addEventListener("click", () => { mix.forEach(m => { m.on = true; }); levels(); save(); paint(); });
  $("onlyThis").addEventListener("click", () => { mix.forEach((m, i) => { m.on = i === sel; }); levels(); save(); paint(); });
  $("fxReset").addEventListener("click", () => { ["volume", "echo", "room", "filter", "grooveVol", "dub"].forEach(k => { set[k] = DEFAULTS[k]; }); levels(); save(); paintControls(); });

  $("bMenu").addEventListener("click", () => menu());
  $("roomChip").addEventListener("click", () => { menu(true); document.querySelectorAll("#menu details").forEach(d => { d.open = d.id === "mBand"; }); });
  choice("cCount", "countIn", v => v === "1"); choice("cClick", "click", v => v === "1"); choice("cSnap", "snap", Number); choice("cLen", "len", Number);
  $("cTheme").addEventListener("click", e => { const b = e.target.closest("button"); if (b) theme(b.dataset.v); });
  const setTrim = d => { trim = clamp(trim + d, -300, 300); put("dustdevil-trim", String(trim)); paintControls(); };
  $("trimDn").addEventListener("click", () => setTrim(-5)); $("trimUp").addEventListener("click", () => setTrim(5));
  $("bDemo").addEventListener("click", demo);
  $("bWipe").addEventListener("click", () => { if (rec || !anyFilled()) return; remember(); slots = slots.map(blank); settle(); say("Every loop cleared. UNDO brings them back."); });
  $("songTag").textContent = songName; $("songName").value = songName;
  $("songName").addEventListener("change", e => rename(e.target.value));
  $("songName").addEventListener("keydown", e => { if (e.key === "Enter") e.target.blur(); });
  $("bNew").addEventListener("click", () => newSong("Song").then(ok => ok && say(songName + " is ready")));
  $("bCopy").addEventListener("click", () => newSong(songName.slice(0, 32) + " copy", true).then(ok => ok && say("Now on " + songName)));
  const drop = $("bDrop"); let sure = null;
  drop.addEventListener("click", () => { if (sure) { clearTimeout(sure); sure = null; drop.textContent = "DELETE"; dropSong(); } else { drop.textContent = "SURE?"; sure = setTimeout(() => { sure = null; drop.textContent = "DELETE"; }, 2500); } });
  $("bBackup").addEventListener("click", backUp);
  $("bRestore").addEventListener("click", () => $("fRestore").click());
  $("fRestore").addEventListener("change", e => { restore(e.target.files[0]); e.target.value = ""; });
  $("songTag").parentNode.addEventListener("click", () => { menu(true); document.querySelectorAll("#menu details").forEach(d => { d.open = d.id === "mSongs"; }); });
  /* Ten letters and digits, none that look alike. Nobody lands in this room by guessing. */
  $("roomMake").addEventListener("click", () => { const from = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(10)); roomEl.value = bandSync.setRoom(Array.from(r, x => from[x % from.length]).join("")); });
  if (!BAND_URL) $("mBand").hidden = true;
  const roomEl = $("room"); roomEl.value = bandSync.room;
  roomEl.addEventListener("change", () => { roomEl.value = bandSync.setRoom(roomEl.value); });
  roomEl.addEventListener("keydown", e => { if (e.key === "Enter") roomEl.blur(); });
  $("airGo").addEventListener("click", follow); $("airHear").addEventListener("click", () => hear(!station.on));
  $("bandPlay").addEventListener("click", () => { if (running) pressStop(); else pressPlay(); });

  document.addEventListener("keydown", e => {
    if (e.target.closest("input,select") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") return menu(false);
    if (e.repeat) { if (e.key === " ") e.preventDefault(); return; }
    const k = e.key.toLowerCase(), i = "1234qwerasdf".indexOf(k);
    if (k === " ") { e.preventDefault(); if (running || rec) pressStop(); else pressPlay(); }
    else if (k === "z") travel(hist, fut); else if (k === "x") travel(fut, hist);
    else if (k === "r" && e.shiftKey) pressRecord(); else if (k === "d" && e.shiftKey) pressDub();
    else if (i >= 0) {
      if (tab === "notes") { const n = (2 - (i >> 2)) * 4 + i % 4; firePad(set.note, noteSemis(n), noteEls[n]); }
      else if (tab === "pads") { const b = $("pads").children[i]; if (b && b.dataset.id && bufs[b.dataset.id]) firePad(b.dataset.id, 0, b); }
    }
  });
  document.addEventListener("keyup", e => { if (e.key === " " && !e.target.closest("input,select")) e.preventDefault(); });
  document.addEventListener("visibilitychange", () => { bandBeat(); if (document.hidden) saveNow(); else if (running) { audio(); stayAwake(true); } });
  addEventListener("pagehide", saveNow);
  addEventListener("resize", () => { padEls.forEach(b => envs[b.dataset.id] && b._wave()); for (let i = 0; i < N; i++) drawCard(i); drawRing(); });

  show("pads"); menu(false); buildPads(); paintControls(); for (let i = 0; i < N; i++) drawCard(i); paint();
  setInterval(tick, 25); setInterval(bandBeat, 10000); setInterval(paintBand, 1000);
  requestAnimationFrame(frame);
  if (BAND_URL) bandSync.connect();
  settleIn();
  if ("serviceWorker" in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register("dustdevil-v5-sw.js").catch(() => {});
  /* The bank is worked out a sound at a time after the page is up, so the first tap has nothing to wait for. */
  const queue = SOUNDS.map(s => s.id);
  (function next() {
    const id = queue.shift();
    if (!id) { for (let i = 0; i < N; i++) if (filled(i)) drawCard(i); return; }
    sound(id);
    const b = padEls.find(x => x.dataset.id === id); if (b) b._wave();
    setTimeout(next, 4);
  })();
})();
