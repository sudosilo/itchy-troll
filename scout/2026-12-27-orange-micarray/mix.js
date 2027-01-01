// ORANGE PHONE EDIT
// Lines recordings up by their sound, subtracts shared noise, then cleans the rest.
const SR = 48000;
function makeFFT(N) {
  const c = new Float64Array(N / 2), s = new Float64Array(N / 2), rev = new Uint32Array(N), L = Math.log2(N);
  for (let i = 0; i < N / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / N); s[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < L; b++) r |= ((i >> b) & 1) << (L - 1 - b); rev[i] = r; }
  return (re, im, inv) => {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let h = 1; h < N; h *= 2) {
      const st = N / (2 * h);
      for (let i = 0; i < N; i += 2 * h) for (let k = 0, q = 0; k < h; k++, q += st) {
        const wr = c[q], wi = inv ? s[q] : -s[q], a = i + k, b = a + h;
        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
    if (inv) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
  };
}
const ffts = {}; const fft = (re, im, inv) => (ffts[re.length] || (ffts[re.length] = makeFFT(re.length)))(re, im, inv);
const p2 = n => { let p = 1; while (p < n) p *= 2; return p; };

// peak of cross correlation: returns d where x[t + d] matches y[t]
function xcorr(x, y, lo, hi, phat, sr = SR) {
  const N = p2(x.length + y.length), ar = new Float64Array(N), ai = new Float64Array(N), br = new Float64Array(N), bi = new Float64Array(N);
  ar.set(x); br.set(y); fft(ar, ai); fft(br, bi);
  for (let i = 0; i < N; i++) {
    let r = ar[i] * br[i] + ai[i] * bi[i], m = ai[i] * br[i] - ar[i] * bi[i];
    if (phat) {
      const f = Math.min(i, N - i) * sr / N, g = (f < 150 || f > 8000) ? 0 : 1 / (Math.pow(Math.hypot(r, m), 0.8) + 1e-12);
      r *= g; m *= g;
    }
    ar[i] = r; ai[i] = m;
  }
  fft(ar, ai, true);
  let best = lo, bv = -Infinity, sum = 0, n = 0;
  for (let d = lo; d <= hi; d++) { const v = ar[(d + N) % N]; sum += v * v; n++; if (v > bv) { bv = v; best = d; } }
  const a = ar[(best - 1 + N) % N], b = ar[(best + 1 + N) % N], den = a - 2 * bv + b;
  return { d: best + (den ? 0.5 * (a - b) / den : 0), score: bv / (Math.sqrt(sum / n) + 1e-20) };
}
function envelope(x, H) {
  const n = Math.floor(x.length / H), e = new Float64Array(n); let hp = 0, prev = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * H; j < (i + 1) * H; j++) { hp = 0.95 * (hp + x[j] - prev); prev = x[j]; s += hp * hp; } e[i] = Math.log(s / H + 1); }
  const o = new Float64Array(n); let m = 0;
  for (let i = 1; i < n; i++) { o[i] = e[i] - e[i - 1]; m += o[i]; }
  m /= n || 1; for (let i = 0; i < n; i++) o[i] -= m;
  return o;
}
function align(ref, main) {
  const H = 240, ex = envelope(ref, H), ey = envelope(main, H);
  const c = xcorr(ex, ey, -ey.length + 20, ex.length - 20, false), cands = [Math.round(c.d * H)];
  cands.push(...globalPeaks(ref, main));
  let best = null;
  for (const coarse of cands) { const r = refine(ref, main, coarse); if (!best || r.fit > best.fit) best = r; if (r.fit >= 0.9 && r.ok) break; }
  return best;
}
// whole band search: three windows of the main phone against up to 20 seconds either side
function globalPeaks(ref0, main0) {
  const Q = 4, dec = x => { const o = new Float32Array(Math.floor(x.length / Q)); for (let i = 0; i < o.length; i++) o[i] = x[i * Q] + x[i * Q + 1] + x[i * Q + 2] + x[i * Q + 3]; return o; };
  const ref = dec(ref0), main = dec(main0), W = Math.min(65536, Math.floor(main.length / 2)), span = 20 * SR / Q, out = [];
  for (const u of [0.15, 0.5, 0.85]) {
    const t = Math.floor((main.length - W) * u), s = Math.max(0, t - span), e = Math.min(ref.length, t + W + span);
    if (e - s < W / 2) continue;
    const r = xcorr(ref.subarray(s, e), main.subarray(t, t + W), -(W >> 1), e - s - (W >> 1), true, SR / Q); out.push(Math.round((s + r.d - t) * Q));
  }
  return out;
}
function refine(ref, main, coarse) {
  const W = Math.min(65536, Math.floor(main.length / 2)), S = 2400, pts = [], t0 = Math.max(0, -coarse), t1 = Math.min(main.length, ref.length - coarse) - W;
  const K = Math.min(20, Math.max(1, Math.floor((t1 - t0) / W * 1.5)));
  const probe = t => {
    const a = new Float64Array(W + 2 * S), b = new Float64Array(W);
    for (let i = 0; i < a.length; i++) { const j = t + coarse - S + i; a[i] = j >= 0 && j < ref.length ? ref[j] : 0; }
    for (let i = 0; i < W; i++) b[i] = main[t + i];
    const r = xcorr(a, b, 0, 2 * S, true); return { t: t + W / 2, d: coarse - S + r.d, score: r.score };
  };
  for (let k = 0; k < K && t1 > t0; k++) pts.push(probe(Math.floor(t0 + (t1 - t0) * (K > 1 ? k / (K - 1) : 0))));
  const med = a => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; };
  // windows agree when they land on the same spot; 200 samples allows clock drift plus a few meters
  const mid = pts.length ? med(pts.map(p => p.d)) : 0, good = pts.filter(p => Math.abs(p.d - mid) < 200 + 1e-4 * Math.abs(p.t - main.length / 2) && p.score > 4);
  const fit = pts.length ? good.length / pts.length : 0;
  if (good.length < 2 || fit < 0.5) return { off: coarse, rate: 0, ok: false, fit };
  const sl = [];
  for (let i = 0; i < good.length; i++) for (let j = i + 1; j < good.length; j++) if (Math.abs(good[j].t - good[i].t) > SR * 20) sl.push((good[j].d - good[i].d) / (good[j].t - good[i].t));
  let rate = sl.length ? med(sl) : 0; if (Math.abs(rate) > 3e-4) rate = 0;
  return { off: med(good.map(p => p.d - rate * p.t)), rate, ok: true, fit };
}
// sample x at position off + t * (1 + rate), 16 point windowed sinc
const TAPS = 16, PH = 512, SINC = (() => {
  const T = new Float32Array((PH + 1) * TAPS);
  for (let p = 0; p <= PH; p++) { let s = 0; for (let k = 0; k < TAPS; k++) { const u = k - 7 - p / PH, w = 0.5 + 0.5 * Math.cos(Math.PI * Math.max(-1, Math.min(1, u / 8))), v = (u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u)) * w; T[p * TAPS + k] = v; s += v; } for (let k = 0; k < TAPS; k++) T[p * TAPS + k] /= s; }
  return T;
})();
function warp(x, off, step, n) {
  const o = new Int16Array(n);
  for (let t = 0; t < n; t++) {
    const p = off + t * step, i = Math.floor(p); if (i < 7 || i + 9 >= x.length) continue;
    const q = Math.round((p - i) * PH) * TAPS; let s = 0;
    for (let k = 0; k < TAPS; k++) s += x[i - 7 + k] * SINC[q + k];
    o[t] = Math.max(-32768, Math.min(32767, Math.round(s)));
  }
  return o;
}
const resample = (x, sr) => sr === SR ? x : warp(x, 0, sr / SR, Math.floor(x.length * SR / sr));

// fill dropouts in the main recording from the next best phone, level matched
function fillGaps(main, refs) {
  let filled = 0; const min = SR * 0.03 | 0;
  for (let i = 0; i < main.length;) {
    if (main[i]) { i++; continue; }
    let j = i; while (j < main.length && !main[j]) j++;
    if (j - i >= min) {
      const a0 = Math.max(0, i - SR), b1 = Math.min(main.length, j + SR); let pick = null, pe = 0, pg = 1;
      for (const r of refs) {
        let g = 0, near = 0, mm = 0;
        for (let t = i; t < j; t++) g += r[t] * r[t];
        for (let t = a0; t < b1; t++) if (t < i || t >= j) { near += r[t] * r[t]; mm += main[t] * main[t]; }
        if (g > pe) { pe = g; pick = r; pg = near ? Math.min(4, Math.sqrt(mm / near)) : 1; }
      }
      if (pick) { for (let t = i; t < j; t++) { const f = Math.min(1, (t - i) / 240, (j - t) / 240); main[t] = Math.max(-32768, Math.min(32767, Math.round(pick[t] * pg * f))); } filled += j - i; }
    }
    i = j;
  }
  return filled / SR;
}

function clean(main, refs, strength, prog) {
  const N = 4096, H = 1024, B = N / 2 + 1, n = main.length, F = Math.ceil((n + N) / H), M = refs.length;
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const all = [main, ...refs], R = all.map(() => new Float64Array(N)), I = all.map(() => new Float64Array(N));
  const load = f => { const s = f * H - N + H; for (let c = 0; c <= M; c++) { const x = all[c], r = R[c]; for (let i = 0; i < N; i++) { const t = s + i; r[i] = t >= 0 && t < n ? x[t] * win[i] : 0; } I[c].fill(0); fft(r, I[c]); } };
  const lo = Math.round(200 * N / SR), hi = Math.round(4000 * N / SR), ratio = new Float64Array(F), en = new Float64Array(F);
  for (let f = 0; f < F; f++) {
    load(f); let a = 0, b = 0;
    for (let k = lo; k < hi; k++) { a += R[0][k] ** 2 + I[0][k] ** 2; for (let c = 1; c <= M; c++) b += (R[c][k] ** 2 + I[c][k] ** 2) / M; }
    en[f] = a; ratio[f] = M ? Math.log((a + 1) / (b + 1)) : Math.log(a + 1);
    if (f % 200 === 0) prog(0.3 * f / F);
  }
  // frames where the voice phone is not standing out are treated as noise
  const BL = Math.round(10 * SR / H), blocks = Math.max(1, Math.ceil(F / BL)), noise = new Uint8Array(F);
  for (let b = 0; b < blocks; b++) {
    const s = Math.max(0, (b - 1) * BL), e = Math.min(F, (b + 2) * BL), v = [];
    for (let f = s; f < e; f++) if (en[f] > 1e3) v.push(ratio[f]);
    v.sort((x, y) => x - y); const th = v[Math.floor(v.length * 0.3)];
    for (let f = b * BL; f < Math.min(F, (b + 1) * BL); f++) if (en[f] > 1e3 && ratio[f] <= th) noise[f] = 1;
  }
  const D = 2 * M * M + 2 * M, acc = Array.from({ length: blocks }, () => new Float64Array(B * D)), cnt = new Float64Array(blocks);
  for (let f = 0; f < F; f++) {
    if (f % 200 === 0) prog(0.3 + 0.3 * f / F);
    if (!noise[f] || !M) continue;
    load(f); const b = Math.min(blocks - 1, Math.floor(f / BL)), A = acc[b]; cnt[b]++;
    for (let k = 0; k < B; k++) {
      let o = k * D;
      for (let i = 1; i <= M; i++) for (let j = 1; j <= M; j++) { A[o++] += R[i][k] * R[j][k] + I[i][k] * I[j][k]; A[o++] += I[j][k] * R[i][k] - R[j][k] * I[i][k]; } // conj(Xi) Xj
      for (let i = 1; i <= M; i++) { A[o++] += R[i][k] * R[0][k] + I[i][k] * I[0][k]; A[o++] += R[i][k] * I[0][k] - I[i][k] * R[0][k]; } // conj(Xi) Y
    }
  }
  const filt = [];
  for (let b = 0; b < blocks; b++) {
    const W = new Float64Array(B * 2 * M); filt.push(W); if (!M) continue;
    let frames = 0; const S = new Float64Array(B * D);
    for (let q = Math.max(0, b - 1); q <= Math.min(blocks - 1, b + 1); q++) { frames += cnt[q]; for (let i = 0; i < S.length; i++) S[i] += acc[q][i]; }
    if (frames < 8 * M) continue;
    for (let k = 0; k < B; k++) {
      const o = k * D, m = []; let tr = 0; for (let i = 0; i < M; i++) tr += S[o + 2 * (i * M + i)];
      for (let i = 0; i < M; i++) { const row = []; for (let j = 0; j < M; j++) row.push([S[o + 2 * (i * M + j)] + (i === j ? 0.01 * tr / M + 1 : 0), S[o + 2 * (i * M + j) + 1]]); row.push([S[o + 2 * M * M + 2 * i], S[o + 2 * M * M + 2 * i + 1]]); m.push(row); }
      for (let c = 0; c < M; c++) {
        const [pr, pi] = m[c][c], pd = pr * pr + pi * pi + 1e-30;
        for (let j = c; j <= M; j++) { const [x, y] = m[c][j]; m[c][j] = [(x * pr + y * pi) / pd, (y * pr - x * pi) / pd]; }
        for (let i = 0; i < M; i++) if (i !== c) { const [fr, fi] = m[i][c]; for (let j = c; j <= M; j++) { const [x, y] = m[c][j]; m[i][j] = [m[i][j][0] - fr * x + fi * y, m[i][j][1] - fr * y - fi * x]; } }
      }
      for (let i = 0; i < M; i++) { W[(k * M + i) * 2] = m[i][M][0]; W[(k * M + i) * 2 + 1] = m[i][M][1]; }
    }
  }
  const sub = f => {
    load(f); if (!M) return;
    const p = f / BL - 0.5, b0 = Math.max(0, Math.min(blocks - 1, Math.floor(p))), b1 = Math.min(blocks - 1, b0 + 1), u = Math.max(0, Math.min(1, p - b0)), A = filt[b0], C = filt[b1];
    for (let k = 0; k < B; k++) for (let i = 0; i < M; i++) {
      const q = (k * M + i) * 2, wr = A[q] * (1 - u) + C[q] * u, wi = A[q + 1] * (1 - u) + C[q + 1] * u, xr = R[i + 1][k], xi = I[i + 1][k];
      R[0][k] -= wr * xr - wi * xi; I[0][k] -= wr * xi + wi * xr;
    }
  };
  const psd = Array.from({ length: blocks }, () => new Float64Array(B)), pc = new Float64Array(blocks);
  for (let f = 0; f < F; f++) { if (f % 200 === 0) prog(0.6 + 0.15 * f / F); if (!noise[f]) continue; sub(f); const b = Math.min(blocks - 1, Math.floor(f / BL)); pc[b]++; for (let k = 0; k < B; k++) psd[b][k] += R[0][k] ** 2 + I[0][k] ** 2; }
  const np = psd.map((_, b) => { const o = new Float64Array(B); let c = 0; for (let q = Math.max(0, b - 1); q <= Math.min(blocks - 1, b + 1); q++) { c += pc[q]; for (let k = 0; k < B; k++) o[k] += psd[q][k]; } for (let k = 0; k < B; k++) o[k] /= c || 1; return o; });
  const out = new Float32Array(n), prevS = new Float64Array(B), g = new Float64Array(B), floor = Math.pow(10, -18 * strength / 20);
  for (let f = 0; f < F; f++) {
    if (f % 200 === 0) prog(0.75 + 0.25 * f / F);
    sub(f); const P = np[Math.min(blocks - 1, Math.floor(f / BL))], r = R[0], m = I[0];
    for (let k = 0; k < B; k++) {
      const e = r[k] * r[k] + m[k] * m[k], nn = P[k] * 1.3 + 1e-9, xi = 0.9 * prevS[k] / nn + 0.1 * Math.max(0, e / nn - 1);
      g[k] = Math.max(floor, xi / (1 + xi)); prevS[k] = g[k] * g[k] * e;
      if (k * SR / N < 60) g[k] *= 0.1;
    }
    for (let k = 0; k < B; k++) { const a = g[Math.max(0, k - 1)], c = g[Math.min(B - 1, k + 1)], v = 0.25 * a + 0.5 * g[k] + 0.25 * c; r[k] *= v; m[k] *= v; }
    m[0] = m[N / 2] = 0; for (let k = 1; k < N / 2; k++) { r[N - k] = r[k]; m[N - k] = -m[k]; }
    fft(r, m, true); const s = f * H - N + H;
    for (let i = 0; i < N; i++) { const t = s + i; if (t >= 0 && t < n) out[t] += r[i] * win[i] * 0.5; }
  }
  return out;
}
function mix(tracks, mainIdx, prog) {
  const x = tracks.map(t => resample(t.pcm, t.sr)), main = x[mainIdx] === tracks[mainIdx].pcm ? x[mainIdx].slice() : x[mainIdx], refs = [], info = [];
  tracks.forEach((t, i) => {
    if (i === mainIdx) return;
    prog(0.02, 'Lining up ' + t.name);
    const a = align(x[i], main); info.push({ name: t.name, ok: a.ok, offset: a.off / SR, rate: a.rate });
    if (a.ok) refs.push(warp(x[i], a.off, 1 + a.rate, main.length)); x[i] = null;
  });
  const filled = fillGaps(main, refs);
  const y = clean(main, refs, 1, p => prog(0.1 + 0.9 * p, 'Removing noise'));
  let pk = 1; for (const v of y) if (Math.abs(v) > pk) pk = Math.abs(v);
  const gain = Math.min(8, 0.9 * 32767 / pk), o = new Int16Array(y.length); for (let i = 0; i < o.length; i++) o[i] = Math.round(y[i] * gain);
  return { pcm: o, sr: SR, info, filled };
}
if (typeof module !== 'undefined') module.exports = { mix, align };
else self.onmessage = e => {
  try { const r = mix(e.data.tracks, e.data.main, (p, s) => self.postMessage({ p, s })); self.postMessage({ result: r }, [r.pcm.buffer]); }
  catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
};
