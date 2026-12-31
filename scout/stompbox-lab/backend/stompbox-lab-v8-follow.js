/* stompbox-lab-v8-follow.js
   BLUE PHONE EDIT: lets a room follow Pajamastan Radio. While a room follows, its bars and tempo come from the song on the air.

   The station says which song is on and how far in it is. A tempo map says where every bar of that song begins.
   Phones hear the station a fixed DELAY behind the air, so each phone has time to load the sound, and every phone hears
   the same moment together. The bars are worked out from the same starting point as the sound, so the two cannot part.

   The timeline holds what the phones hear and when:
     { at, track, title, zero, map }   from at on, the song with this track id. zero is the server time where it begins
     { at, track: "", why }            from at on, no song to follow: "break", "map" or "layers"
   During a break the band plays on at the last tempo and lands on the song again when it comes back. */
"use strict";

const STATION = (process.env.STATION_URL || "https://radio.mohave.wtf").replace(/\/+$/, "");
const MAPS = (process.env.STATION_MAPS || "https://sudosilo.github.io/2026-12-23-purple-pajamastanradio/grids").replace(/\/+$/, "");
const DELAY = 6000, POLL = 1500, SLIP = 600, EARLY = 300, SOON = 8000;

let line = [], maps = new Map(), seen = 0, odd = null, busy = false, timer = null, wanted = () => false, changed = () => {};

async function json(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("status " + r.status);
  return r.json();
}
function validMap(m) {
  return !!m && Number.isInteger(m.bars) && m.bars > 0 && Array.isArray(m.seg) && m.seg.length > 0 && m.seg.length < 5000 &&
    m.seg.every((s, i) => Array.isArray(s) && s.every(Number.isFinite) && s[2] >= 30 && s[2] <= 300 && (i ? s[0] > m.seg[i - 1][0] && s[1] > m.seg[i - 1][1] : s[0] === 0));
}
/* A map that was found is kept. One that was missing is asked for again after five minutes, in case it was just added. */
async function mapOf(track) {
  const had = maps.get(track);
  if (had && (had.map || Date.now() - had.t < 300000)) return had.map;
  const m = await json(MAPS + "/" + encodeURIComponent(track) + ".json");
  const ok = validMap(m) ? { bars: m.bars, seg: m.seg } : null;
  if (maps.size > 200) maps.clear();
  maps.set(track, { map: ok, t: Date.now() });
  return ok;
}

/* One look at the station. mid is the server time the answer belongs to. */
function observe(n, map, mid) {
  const last = line[line.length - 1], first = !last, from = first ? mid : seen + DELAY;
  const add = e => { line.push(e); changed(); };
  if (n && n.kind === "song" && n.stems && n.track && Number.isFinite(n.at) && map) {
    const zero = mid - n.at * 1000 + DELAY, same = last && last.track === n.track, off = same && Math.abs(last.zero - zero) >= SLIP;
    /* A jump inside one song has to show twice. One slow answer from the network looks the same and moves nothing. */
    if (off && !(odd !== null && Math.abs(odd - zero) < SLIP)) { odd = zero; return }
    odd = null;
    if (!same || off)
      add({ at: Math.max(from, zero), track: n.track, title: String(n.title || "").slice(0, 80), zero: Math.round(zero), map: map });
  } else {
    const why = n && n.kind === "song" ? (n.stems ? "map" : "layers") : "break";
    if (!last || last.track || last.why !== why) add({ at: from, track: "", title: n && n.kind === "song" ? String(n.title || "").slice(0, 80) : "", why: why });
  }
  seen = mid;
  /* What was heard long ago is dropped, but the entry that is sounding now always stays. */
  while (line.length > 1 && line[1].at <= mid - 1000) line.shift();
}
async function look() {
  if (busy) return;
  busy = true;
  try {
    /* The first call opens the line, which is slow, so its answer is thrown away. */
    if (!seen) await json(STATION + "/api/now");
    const t0 = Date.now(), n = await json(STATION + "/api/now"), mid = (t0 + Date.now()) / 2;
    const map = n && n.kind === "song" && n.stems && /^[\w-]{6,24}$/.test(n.track || "") ? await mapOf(n.track) : null;
    observe(n, map, mid);
  } catch (e) {
    /* The station did not answer. The song that was on keeps its bars, because they are already known. */
  } finally { busy = false; }
}
let idleAt = 0;
function run() {
  if (timer) return;
  timer = setInterval(() => {
    if (wanted()) idleAt = 0;
    else if (!idleAt) idleAt = Date.now();
    else if (Date.now() - idleAt > 30000) { clearInterval(timer); timer = null; line = []; seen = 0; odd = null; idleAt = 0; return }
    look();
  }, POLL);
  look();
}

const entryAt = t => { let e = null; for (const x of line) if (x.at <= t) e = x; return e };
const endOf = e => { const s = e.map.seg[e.map.seg.length - 1]; return e.zero + s[1] + (e.map.bars - s[0]) * 240000 / s[2] };
/* The straight run of bars that a song time falls in. */
function runAt(map, ms) { let k = 0; while (k + 1 < map.seg.length && map.seg[k + 1][1] <= ms) k++; return k }
function barIn(map, ms) { const s = map.seg[runAt(map, ms)]; return s[0] + Math.floor((ms - s[1]) * s[2] / 240000) }

/* Sets the loop of one room from the song the phones hear now. barAt is the server's own bar sum.
   Bar numbers only rise. A song that starts or comes back lands sixteen, thirty two or more bars on, so loops of up to
   sixteen bars stay on their own count. */
function steer(room, now, barAt) {
  const s = room.loop, nowBar = barAt(s, now);
  let e = entryAt(now + EARLY), next = null;
  if (e && e.track && now > endOf(e)) e = null;
  if (e && e.track) {
    if (room.followed !== e) {
      const i = Math.max(0, barIn(e.map, now + EARLY - e.zero));
      room.barBase = 16 * Math.max(0, Math.ceil((nowBar + 1 - i) / 16));
      room.followed = e;
    }
    const k = runAt(e.map, now - e.zero), g = e.map.seg[k], n = e.map.seg[k + 1];
    s.tempo = g[2]; s.epoch = e.zero + g[1]; s.barOffset = room.barBase + g[0];
    if (n && e.zero + n[1] - now < SOON) next = { atBar: room.barBase + n[0], tempo: n[2] };
  } else room.followed = null;
  /* A groove picked while following waits for its bar line, next to any tempo change on the way. */
  if (s.want && barAt(Object.assign({}, s, { pending: null }), now) >= s.want.atBar) { s.groove = s.want.groove; s.slots = s.want.slots; s.want = null }
  const w = s.want;
  if (!next && !w) { s.pending = null; return }
  const at = next && w ? Math.min(next.atBar, w.atBar) : (next || w).atBar, turn = w && w.atBar <= at;
  s.pending = { atBar: at, tempo: next && next.atBar <= at ? next.tempo : s.tempo, groove: turn ? w.groove : s.groove, slots: turn ? w.slots : s.slots };
}
/* What a phone needs to play the station itself. */
function report(now) {
  const e = entryAt(now), show = x => x && { at: Math.round(x.at), track: x.track, title: x.title, zero: x.zero, why: x.why };
  return { home: STATION + "/", now: show(e) || null, next: show(line.find(x => x.at > now)) || null };
}

module.exports = {
  setup: o => { wanted = o.wanted; changed = o.changed },
  run: run, steer: steer, report: report,
  test: { observe: observe, validMap: validMap, DELAY: DELAY, reset: () => { line = []; seen = 0; odd = null }, line: () => line }
};
