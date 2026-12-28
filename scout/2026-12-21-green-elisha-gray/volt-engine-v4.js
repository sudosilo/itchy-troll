// GREEN PHONE EDIT: High Energy engine v4. Takes from the microphone sit in the same catalog as the other sounds. Turns a recipe (plain data) into six seamless stereo layers that play in step.
"use strict";
const Volt = (() => {
  const SR = 44100, clamp = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== "" ? Math.min(b, Math.max(a, +v)) : d;
  const JOBS = { kick: .34, snare: .24, hat: .065, perc: .12, bass: .2, lead: .1, texture: .055 };
  const ROLL = { d: [2, 0], r: [3, 0], q: [4, 0], z: [8, 0], u: [4, 3], v: [4, -3] }; // hits inside one 16th, and semitones added by each
  const EFFECT = { perc: 1, hat: 1, lead: 1, texture: 1 }; // electric sounds in these jobs are bright, so they sit lower and follow the Effects pedal
  const DRUM = { kick: 1, snare: 1, hat: 1, perc: 1 };
  const LAYERS = ["Kick", "Snare", "Tops", "Bass", "Soul", "Sparks"];
  const layerOf = t => t.job === "kick" ? 0 : t.job === "snare" ? 1 : t.job === "bass" ? 3 : byId[t.hit].bucket === "electric" ? 5 : t.job === "hat" || t.job === "perc" ? 2 : 4;
  let cat = null, base = "", raw = {}, cooked = new Map();
  const byId = {};
  async function load(url) {
    cat = await (await fetch(url)).json(); base = url.slice(0, url.lastIndexOf("/") + 1);
    cat.hits.forEach(h => byId[h.id] = h); return cat;
  }
  function wav(buf) { // 16 bit mono WAV, read by hand so timing is exact in every browser
    const v = new DataView(buf); let p = 12;
    while (p < v.byteLength - 8) {
      const id = v.getUint32(p), n = v.getUint32(p + 4, true);
      if (id === 0x64617461) { const c = Math.min(n, v.byteLength - p - 8) >> 1, o = new Float32Array(c); for (let i = 0; i < c; i++) o[i] = v.getInt16(p + 8 + i * 2, true) / 32768; return o; }
      p += 8 + n + (n & 1);
    }
    throw new Error("bad wav");
  }
  const pack = f => raw[f] || (raw[f] = fetch(base + f).then(r => { if (!r.ok) throw new Error("missing " + f); return r.arrayBuffer(); }).then(wav).catch(e => { delete raw[f]; throw e; }));
  const get = async id => { const h = byId[id], x = await pack(h.pack); return x.subarray(h.at, h.at + h.samples); }; // one file per bucket, cut by the catalog
  function biquad(x, hz, high) {
    const w = 2 * Math.PI * Math.min(hz, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / 1.414, a0 = 1 + al;
    const b1 = (high ? -(1 + c) : 1 - c) / a0, b0 = Math.abs(b1) / 2, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const s = x[i], y = b0 * s + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = s; y2 = y1; y1 = y; x[i] = y; }
  }
  function stretch(x, k) { // overlapping grains: longer or shorter without changing pitch
    const g = 2048, hop = 512, n = Math.max(g, Math.round(x.length * k)), o = new Float32Array(n), w = new Float32Array(n);
    for (let t = -g + hop; t < n; t += hop) { const s = Math.round(Math.max(0, t) / k);
      for (let i = 0; i < g; i++) { const a = t + i, b = s + i; if (a < 0 || a >= n || b >= x.length) continue; const h = .5 - .5 * Math.cos(2 * Math.PI * i / g); o[a] += x[b] * h; w[a] += h; } }
    for (let i = 0; i < n; i++) o[i] /= Math.max(w[i], .25); return o;
  }
  async function cook(t, ctx) {
    const rate = 2 ** (t.pitch / 12), key = [t.hit, t.reverse, t.stretch, t.crush, t.drive, t.lowpass, t.highpass, t.pitch, t.job].join();
    let b = cooked.get(key); if (b) return b;
    let x = (await get(t.hit)).slice();
    if (t.reverse) x.reverse();
    if (t.stretch !== 1) x = stretch(x, t.stretch);
    if (t.crush > 0) { const q = 2 ** (9 - 7 * t.crush), h = 1 + Math.round(t.crush * 14); for (let i = 0, v = 0; i < x.length; i++) { if (i % h === 0) v = Math.round(x[i] * q) / q; x[i] = v; } }
    if (t.drive > 0) { const k = 1 + t.drive * 14; for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); }
    if (t.lowpass < 18000) biquad(x, t.lowpass / rate, false);
    if (t.highpass > 25) biquad(x, t.highpass / rate, true);
    // level by the loudest 60 ms, so any sound can do any job
    const w = Math.min(x.length, 2646); let s = 0, m = 0;
    for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i >= w) s -= x[i - w] * x[i - w]; if (s > m) m = s; }
    const g = Math.min(40, JOBS[t.job] / Math.max(1e-4, Math.sqrt(m / w))), f = Math.min(200, x.length >> 2);
    for (let i = 0; i < x.length; i++) x[i] *= g * Math.min(1, i / 40, (x.length - i) / f);
    b = ctx.createBuffer(1, x.length, SR); b.copyToChannel(x, 0);
    if (cooked.size > 300) cooked.clear(); cooked.set(key, b); return b;
  }
  // Anything coming from Claude or from a saved loop goes through here first.
  function clean(r) {
    if (!r || !Array.isArray(r.tracks)) throw new Error("no tracks");
    const bars = [1, 2, 4].includes(+r.bars) ? +r.bars : 2, n = bars * 16;
    const tracks = r.tracks.slice(0, 32).filter(t => t && byId[t.hit]).map(t => {
      let st = String(t.steps || "").replace(/[^1-9drqzuv.]/g, "."); if (!st) st = ".";
      while (st.length < n) st += st; st = st.slice(0, n);
      let c = 0; for (const s of st) if (s !== ".") c++;
      const notes = Array.isArray(t.notes) && t.notes.length && byId[t.hit].note !== null ? t.notes.slice(0, 64).map(v => clamp(v, 20, 108, 48)) : null;
      return { hit: t.hit, job: JOBS[t.job] ? t.job : byId[t.hit].job, steps: st, notes, pitch: clamp(t.pitch, -36, 24, 0), thump: clamp(t.thump, 0, 1, 0), reverse: !!t.reverse,
        stretch: clamp(t.stretch, .25, 4, 1), crush: clamp(t.crush, 0, 1, 0), drive: clamp(t.drive, 0, 1, 0), lowpass: clamp(t.lowpass, 80, 18000, 18000), highpass: clamp(t.highpass, 20, 8000, 20),
        length: clamp(t.length, .02, 4, 4), volume: clamp(t.volume, 0, 2, 1), pan: clamp(t.pan, -1, 1, 0), mute: !!t.mute, ...(t.chop ? { chop: 1 } : {}) };
    });
    if (!tracks.length) throw new Error("no known sounds");
    return { bpm: clamp(r.bpm, 50, 220, 120), bars, swing: clamp(r.swing, 0, .6, 0), tracks };
  }
  // Each layer is mixed by hand, sample by sample, and remembered, so changing one layer does not cost a full render.
  const dry = new Map();
  async function layer(tracks, r, m0, N) {
    const key = JSON.stringify([tracks.map(t => ({ ...t, mute: undefined, shift: undefined })), r.bpm, r.bars, r.swing, m0]); let d = dry.get(key);
    if (d) { dry.delete(key); dry.set(key, d); return d; }
    const hold = .34 * .07 ** m0.tight, s16 = 15 / r.bpm, L = N / SR, P = Math.min(N, SR * 2), pre = P / SR, T = P + N, at = (p, i) => pre + (p - 1) * L + (i + (i % 2 ? r.swing * .5 : 0)) * s16; // pass 0 only leaves its tails under pass 1
    const ctx = new OfflineAudioContext(1, 1, SR), dl = new Float32Array(N), dr = new Float32Array(N), kicks = []; let rest = performance.now();
    for (const t of tracks) {
      const h = byId[t.hit], bk = h.bucket, drum = DRUM[t.job], trim = bk === "soul" ? m0.soul : bk === "electric" ? m0.sparks * (EFFECT[t.job] ? .55 * m0.fx : 1) : 1, most = drum ? Math.min(t.length, hold * (t.job === "kick" ? 1.3 : 1)) : t.length;
      if (trim < .01) continue;
      const key2 = (t.job === "bass" || t.job === "lead") && h.note !== null ? m0.key : 0, gl = Math.cos((t.pan + 1) * Math.PI / 4), gr = Math.sin((t.pan + 1) * Math.PI / 4), mono = t.job !== "perc" && t.job !== "hat", snap = drum ? m0.punch * 1.6 : 0;
      const on = [...t.steps].map((c, i) => [c, i]).filter(e => e[0] !== "."), seen = {};
      for (let p = 0; p < 2; p++) for (let j = 0; j < on.length; j++) {
        const [c, i] = on[j], t0 = at(p, i); if (t0 < 0) continue;
        const pitch = (t.notes ? t.notes[j % t.notes.length] - h.note : t.pitch) + key2, x = seen[pitch] || (seen[pitch] = (await cook({ ...t, pitch }, ctx)).getChannelData(0)), rate = 2 ** (pitch / 12);
        const nx = j + 1 < on.length ? at(p, on[j + 1][1]) : at(p + 1, on[0][1]), roll = ROLL[c], reps = roll ? roll[0] : 1;
        for (let k = 0; k < reps; k++) {
          const a = t0 + k * s16 / reps, v = trim * t.volume * (roll ? .6 + .35 * k / (reps - 1) : c / 9), rt = rate * (roll ? 2 ** (roll[1] * k / 12) : 1);
          const end = Math.min(a + most, a + x.length / SR / rt, mono ? nx : 1e9, k < reps - 1 ? a + s16 / reps : 1e9); if (end <= a + .004) continue;
          const n0 = Math.round(a * SR), n1 = Math.min(T, Math.round(end * SR)), fade = Math.round(end * SR) - 132, bend = t.thump ? 1 + 3 * t.thump : 1, step = t.thump ? bend ** (-1 / 2205) : 1; let hot = snap;
          for (let n = n0, q = 0, z = bend; n < n1; n++) { const w = q | 0; if (w + 1 >= x.length) break; if (n >= P) { let y = (x[w] + (x[w + 1] - x[w]) * (q - w)) * v; if (n > fade) y *= Math.max(0, 1 - (n - fade) / 132); if (hot > .01) y *= 1 + hot; dl[n - P] += y * gl; dr[n - P] += y * gr; } hot *= .9978; q += rt * z; if (z > 1) z = Math.max(1, z * step); }
        }
        if (t.job === "kick") kicks.push([Math.round(t0 * SR) - P, Math.round(Math.min(.15, Math.max(.02, nx - t0 - .005)) * SR)]);
        if (performance.now() - rest > 10) { await new Promise(f => setTimeout(f)); rest = performance.now(); } // let the screen breathe
      }
    }
    d = { l: dl, r: dr, kicks }; dry.set(key, d); while (dry.size > 14) dry.delete(dry.keys().next().value); return d;
  }
  async function render(r, mod) {
    const m0 = { tight: .2, soul: 1, sparks: 1, fx: 1, punch: 0, key: 0, ...mod }, N = Math.round(r.bars * 16 * 15 / r.bpm * SR), parts = [];
    for (let g = 0; g < 6; g++) { const tr = r.tracks.filter(t => !t.mute && layerOf(t) === g); parts.push(tr.length ? await layer(tr, r, { tight: g < 3 || g === 5 ? m0.tight : 0, punch: g < 3 || g === 5 ? m0.punch : 0, soul: g === 4 ? m0.soul : 1, sparks: m0.sparks, fx: m0.fx, key: g > 2 ? m0.key : 0 }, N) : null); }
    const duck = new Float32Array(N).fill(1); // the kick pushes everything else down for a moment
    if (parts[0]) for (const [n0, len] of parts[0].kicks) for (let n = Math.max(0, -n0); n < len && n0 + n < N; n++) duck[n0 + n] = Math.min(duck[n0 + n], n < 88 ? 1 - .55 * n / 88 : .45 + .55 * (n - 88) / (len - 88));
    const L = new Float32Array(N), R = new Float32Array(N), stems = parts.map((d, g) => { if (!d) return null; const b = new AudioBuffer({ numberOfChannels: 2, length: N, sampleRate: SR }), x = b.getChannelData(0), y = b.getChannelData(1); for (let i = 0; i < N; i++) { const k = g ? duck[i] : 1; L[i] += x[i] = d.l[i] * k; R[i] += y[i] = d.r[i] * k; } return b; });
    let m = 0, e = 0; for (let i = 0; i < N; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > m) m = a; e += L[i] * L[i]; }
    return { stems, length: N, gain: m > 0 ? .9 / Math.tanh(m * 1.8) : 1, raw: Math.sqrt(e / N) }; // gain is what the glue stage after the layers needs to land at the same level as before
  }
  // Chops the drums differently on every pass. The written loop is never touched.
  function mutate(r, c) {
    const o = structuredClone(r), n = r.bars * 16, R = Math.random, pick = a => a[Math.floor(R() * a.length)], put = (t, i, s) => t.steps = t.steps.slice(0, i) + s + t.steps.slice(i + s.length);
    const drums = o.tracks.filter(t => DRUM[t.job]), src = r.tracks.filter(t => DRUM[t.job]), sn = drums.filter(t => t.job === "snare"), hats = drums.filter(t => t.job === "hat"), low = o.tracks.filter(t => t.job === "bass");
    for (let b = 4; b < n; b += 4) {
      const late = b % 64 >= 56 || b === n - 4 ? 1.7 : 1;
      if (R() > c * .75 * late) continue;
      const k = R();
      if (k < .34) { const f = Math.floor(R() * n / 4) * 4; drums.forEach((t, j) => put(t, b, src[j].steps.slice(f, f + 4))); } // a slice from somewhere else
      else if (k < .62 && sn.length) { const t = pick(sn), i = b + Math.floor(R() * 4); put(t, i, pick("rqquvz")); if (R() < c && i + 1 < n) put(t, i + 1, pick("qzuv")); }
      else if (k < .78 && hats.length) put(pick(hats), b + Math.floor(R() * 4), pick("rqqz"));
      else if (k < .9) { drums.forEach(t => put(t, b + 2, "..")); if (sn.length) put(sn[0], b + 2, pick(["9u", "q9", "zz", ".z"])); } // a hole, then a burst
      else if (low.length) { const t = pick(low), i = [0, 1, 2, 3].map(x => b + x).find(x => t.steps[x] !== "."); if (i !== undefined) put(t, i, pick("rq")); }
    }
    return o;
  }
  function addTake(id, data, list) { raw["take/" + id] = Promise.resolve(data); for (const h of list) { h.pack = "take/" + id; h.source = "mic"; cat.hits.push(h); byId[h.id] = h; } }
  function dropTake(id) { delete raw["take/" + id]; cat.hits = cat.hits.filter(h => { if (h.pack !== "take/" + id) return true; delete byId[h.id]; return false; }); }
  return { addTake, dropTake, load, get, cook, clean, render, mutate, layerOf, LAYERS, byId, JOBS, ROLL, hits: () => cat.hits, sources: () => cat.sources, SR };
})();
