// BLUE PHONE EDIT
// Shaped voxels. Every object in the game is a cloud of tiny samples turned into
// bevelled bits by the same mesher, so nothing looks borrowed from another game.
// One unit is one meter, everywhere. Models point along +x, y is up, z is starboard.

export function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// fn(x,y,z) returns 0 for water or a hex color for solid.
// bevel: 0 gives plain cubes, 1 gives fully rounded bits.
export function voxelize(fn, min, max, s, bevel = 0.7, speckle = 0.09) {
  const nx = Math.ceil((max[0] - min[0]) / s) + 2, ny = Math.ceil((max[1] - min[1]) / s) + 2, nz = Math.ceil((max[2] - min[2]) / s) + 2;
  const ox = min[0] - s / 2, oy = min[1] - s / 2, oz = min[2] - s / 2;
  const g = new Int32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++)
    g[I(i, j, k)] = fn(ox + i * s, oy + j * s, oz + k * s);
  const cache = new Map();
  const corner = (i, j, k) => { // dual vertex between samples i..i+1, j..j+1, k..k+1
    const key = I(i, j, k); let v = cache.get(key); if (v) return v;
    let x = 0, y = 0, z = 0, n = 0; const o = (a, b, c) => g[I(i + a, j + b, k + c)] ? 1 : 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      if (o(0, a, b) !== o(1, a, b)) { x += .5; y += a; z += b; n++; }
      if (o(a, 0, b) !== o(a, 1, b)) { x += a; y += .5; z += b; n++; }
      if (o(a, b, 0) !== o(a, b, 1)) { x += a; y += b; z += .5; n++; }
    }
    const f = (t) => .5 + (t / n - .5) * bevel;
    v = [ox + (i + f(x)) * s, oy + (j + f(y)) * s, oz + (k + f(z)) * s]; cache.set(key, v); return v;
  };
  const P = [], C = [];
  const quad = (a, b, c, d, col, i, j, k) => {
    const v = 1 - speckle + hash(i, j, k) * speckle * 2;
    const r = Math.min(255, ((col >> 16) & 255) * v), gg = Math.min(255, ((col >> 8) & 255) * v), bb = Math.min(255, (col & 255) * v);
    P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let q = 0; q < 6; q++) C.push(r, gg, bb);
  };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const c = g[I(i, j, k)];
    const px = g[I(i - 1, j, k)], py = g[I(i, j - 1, k)], pz = g[I(i, j, k - 1)];
    if (!c !== !px) { const a = corner(i - 1, j - 1, k - 1), b = corner(i - 1, j, k - 1), d = corner(i - 1, j, k), e = corner(i - 1, j - 1, k); px ? quad(a, b, d, e, px, i - 1, j, k) : quad(e, d, b, a, c, i, j, k); }
    if (!c !== !py) { const a = corner(i - 1, j - 1, k - 1), b = corner(i - 1, j - 1, k), d = corner(i, j - 1, k), e = corner(i, j - 1, k - 1); py ? quad(a, b, d, e, py, i, j - 1, k) : quad(e, d, b, a, c, i, j, k); }
    if (!c !== !pz) { const a = corner(i - 1, j - 1, k - 1), b = corner(i, j - 1, k - 1), d = corner(i, j, k - 1), e = corner(i - 1, j, k - 1); pz ? quad(a, b, d, e, pz, i, j, k - 1) : quad(e, d, b, a, c, i, j, k); }
  }
  return { pos: new Float32Array(P), col: new Uint8Array(C) };
}

const sq = (v) => v * v, abs = Math.abs, hyp = Math.hypot;
const box = (x, y, z, a, b, c, d, e, f) => x > a && x < b && y > c && y < d && z > e && z < f;

// ---------- The boat: 560 feet long, 42 feet across, the published Ohio class size ----------
export const SUB = { L: 170.7, R: 6.4 };
export function subHull() {
  const { L, R } = SUB;
  const rad = (s) => s < 0 || s > L ? 0 : s < 15 ? R * Math.pow(1 - sq(1 - s / 15), .52) : s < 122 ? R : R * (1 - Math.pow((s - 122) / (L - 122), 1.85)) + .75 * (s - 122) / (L - 122);
  const HULL = 0x587a97, DECK = 0x4a6a86, DOME = 0x82a1b9, RED = 0xb0564b, SAIL = 0x5f83a1, TRIM = 0x2f8fe0, MARK = 0xf2f6f7;
  return voxelize((x, y, z) => {
    const s = L / 2 - x, r = rad(s), q = hyp(y, z);
    // sail, a teardrop in plan
    if (y > 4 && y < 13.7 && s > 35.4 && s < 48.6) {
      const t = (s - 35.4) / 13.2, w = 1.75 * Math.pow(Math.max(0, 1 - sq((t - .3) / (t < .3 ? .3 : .7))), .55) * (y > 12.9 ? .72 : 1);
      if (abs(z) < w) return y > 12.3 ? DECK : (y > 8.0 && y < 8.75) ? TRIM : SAIL;
    }
    // fairwater planes on the sail
    if (abs(y - 10.4) < .5 && abs(z) < 7.6 && s > 38.4 + abs(z) * .13 && s < 43.4 - abs(z) * .08) return abs(z) > 6.7 ? TRIM : SAIL;
    // masts
    if (y > 12 && (hyp(s - 40.2, z) < .42 && y < 17.6 || hyp(s - 42.6, z - .3) < .36 && y < 16.2)) return y > 16.8 ? MARK : 0x8fa6b8;
    // missile deck turtleback with two rows of twelve hatches
    if (y > 0 && s > 47 && s < 128 && q >= r) {
      const e = Math.min(1, (s - 47) / 3, (128 - s) / 9), top = 5.2 + 2.0 * Math.max(0, e);
      const half = 4.3 * Math.max(.3, e);
      if (abs(z) < half && y < top - .12 * sq(z) * .5) {
        const i = Math.round((s - 57) / 5.4), hs = s - 57 - i * 5.4;
        if (i >= 0 && i < 12) { const d = hyp(hs, abs(z) - 2.05); if (d < 1.25) return 0x9db4c6; if (d < 1.75) return 0x2c4357; }
        return DECK;
      }
    }
    // stern: rudders, stabilizers and their end plates
    if (s > 147 && s < 159) {
      const lead = 148.5 + Math.max(0, q - 3) * .45;
      if (abs(z) < .5 && y > 0 && y < 9.2 && s > lead && s < 158) return y > 8 ? TRIM : HULL;
      if (abs(z) < .5 && y < 0 && y > -7.0 && s > lead && s < 158) return RED;
      if (abs(y) < .5 && abs(z) < 8.9 && s > lead && s < 157.6) return HULL;
      if (abs(abs(z) - 8.7) < .5 && abs(y) < 3.1 && s > 150.4 + abs(y) * .4 && s < 157.6) return abs(y) > 2.4 ? TRIM : HULL;
    }
    if (q < r) {
      if (y < -3.1) return RED;
      if (abs(y + .2) < 1.6 && z !== 0 && ((s > 12 && s < 13.2) || (s > 139 && s < 140.2)) && (Math.floor(y * 1.6) & 1)) return MARK;
      if (s < 13) return DOME;
      if (y > 5.4) return DECK;
      if (abs(s - 49) < .5 || abs(s - 126) < .5) return 0x4a6a86;
      return HULL;
    }
    return 0;
  }, [-86, -7.6, -9.6], [86, 18, 9.6], .62, .86, .055);
}
export function screw() { // seven blades, spins on x
  return voxelize((x, y, z) => {
    const q = hyp(y, z); if (q < .8 && abs(x) < 1.2) return 0xb98b3e; if (q > 3.5) return 0;
    const a = Math.atan2(z, y) - q * .2 - x * .32, k = Math.PI * 2 / 7, d = a - Math.round(a / k) * k;
    return abs(d) * q < .55 && abs(x) < .62 ? 0xd9a84e : 0;
  }, [-1.4, -3.7, -3.7], [1.4, 3.7, 3.7], .26, .8);
}
export function drone() { // remote vehicle, nine feet long
  return voxelize((x, y, z) => {
    if (box(x, y, z, -1.3, 1.25, .25, .85, -.72, .72) && !(x > 1.05 && y > .7)) return abs(z) < .14 ? 0xffffff : x < -.7 ? 0x2f8fe0 : 0xf5b92e;
    if (hyp(x + .55, abs(z) - .4) < .27 && y > .6 && y < .95) return hyp(x + .55, abs(z) - .4) < .16 ? 0x2b3e50 : 0xe9eef2;
    if (y < .3 && y > -.7 && abs(abs(x) - 1.12) < .09 && abs(abs(z) - .62) < .1) return 0x40566a;
    if (abs(y + .7) < .1 && abs(abs(z) - .62) < .13 && abs(x) < 1.3) return 0x40566a;
    if (box(x, y, z, -.9, .7, -.45, .3, -.42, .42)) return 0x6f879b;
    if (hyp(y + .1, z) < .3 && x > .6 && x < 1.12) return x > 1.0 ? 0x1b6fc4 : 0xe9eef2;
    if (hyp(y - .12, abs(z) - .52) < .16 && x > 1.0 && x < 1.36) return x > 1.24 ? 0xfff6c8 : 0x40566a;
    if (hyp(y - .05, abs(z) - .5) < .24 && x < -1.0 && x > -1.45) return hyp(y - .05, abs(z) - .5) < .12 ? 0x2b3e50 : 0xe9eef2;
    if (abs(z - .42) < .07 && abs(y + .5 + (x - 1.1) * .3) < .08 && x > .6 && x < 1.75) return 0xe2643b;
    return 0;
  }, [-1.55, -.9, -.95], [1.9, 1.05, .95], .1, .6, .05);
}

// ---------- Wreck: the ship was 883 feet long and 92 feet across ----------
const RUST = [0xa5673f, 0x8d5638, 0xb97c49, 0x7f6a58, 0x9a7a5a, 0x5f8f92];
const rust = (x, y, z) => { const n = hash(Math.floor(x / 2.6), Math.floor((y + hash(x | 0, 0, z | 0) * 3) / 3.4), Math.floor(z / 2.6)); return RUST[(n * 5.4) | 0]; };
export function wreckBow() {
  return voxelize((x, y, z) => {
    const s = 74 - x; if (s < 0) return 0; // distance from stem
    const w = 14.1 * Math.min(1, Math.pow(s / 46, .62)), az = abs(z);
    const tear = 142 - hash(Math.floor(y / 1.8), Math.floor(z / 2.4), 5) * 16 - Math.max(0, y - 4) * .5; if (s > tear) return 0;
    const sag = Math.max(0, s - 104) * .1 + sq(z / 14) * .4;
    const deck = (s < 39 ? 12.6 + Math.max(0, 22 - s) * .09 : s < 54 ? 9.4 : 12.2) - sag;
    if (y < deck && az < w) {
      if (y > deck - .9 && az < w - .9) return (Math.floor(z / .8) & 1) ? 0xb79a72 : 0xa68a64;
      if (y < deck - 1.6 && az > w - 1.1) { const row = (y - .6) / 2.7, f = row - Math.floor(row), u = ((s % 3.2) + 3.2) % 3.2; if (f > .35 && f < .68 && u < 1.0) return 0x2f4a5c; }
      return rust(s, y, z);
    }
    if (s > 56 && s < tear - 3) { // superstructure, three decks high, front to the bow
      const lv = Math.floor((y - deck) / 2.7), hw = Math.min(w, 12.6) - lv * .9, f0 = 57 + lv * 2.4;
      const hole = hyp(s - 82, z * 1.15) < 4.4 || hyp(s - 118, z * 1.15) < 4.4;
      if (lv >= 0 && lv < 3 && az < hw && s > f0 && !hole) {
        const fy = (y - deck) / 2.7 - lv; if (fy > .3 && fy < .7 && (az > hw - 1 || s < f0 + 1) && ((s + z) % 2.6 + 2.6) % 2.6 < 1.35) return 0x35586b;
        if (fy > .82 && az > hw - 4) return 0xcfb892; return hash(Math.floor(s / 5), lv, z > 0 ? 1 : 0) > .82 && az > hw - 2.4 ? 0 : rust(s, y, z);
      }
    }
    if (s < 38) { // forecastle gear
      if (az > w - .85 && az < w && y < deck + 1.7 && (y > deck + .9 || (s % 3 + 3) % 3 < .9)) return 0xc99a62;
      if (y < deck + 1.5 && (hyp(s - 17, az - 2.6) < 1.15 || hyp(s - 24, az - 3.4) < 1.0)) return 0x7a5b45;
      if (y < deck + 1.1 && box(s, 0, z, 29, 34, -1, 1, -2.8, 2.8)) return 0x6d7f80;
      if (y < deck + 1.2 && az < .55 && s > 4 && s < 15) return 0x6b4c3a;
    }
    { const my = 11.5 + (s - 42) * .33; if (s > 42 && s < 66 && hyp(y - my, z) < .85) return 0x94663f; } // fallen mast
    return 0;
  }, [-72, -9, -15.5], [75, 24, 15.5], .82, .5, .1);
}
export function wreckStern() {
  return voxelize((x, y, z) => {
    const s = x + 52, az = abs(z); if (s < 0 || s > 104) return 0;
    const crush = hash(Math.floor(x / 4), Math.floor(z / 4), 3) * 9, w = 14.1 * Math.min(1, Math.pow((s + 3) / 30, .55)) + (hash(Math.floor(x / 3), Math.floor(y / 3), 8) - .4) * 5;
    const top = 11.5 - crush * (.35 + s / 90) + (s < 24 ? 4 : 0);
    if (az < w && y < top) { if (y > top - .9) return (Math.floor(z / .9) & 1) ? 0xb79a72 : 0x927653; return rust(s, y, z); }
    const p = hyp(y - 3, az - 9); if (s < 5 && p < 5) { const a = Math.atan2(y - 3, az - 9), k = Math.PI * 2 / 3; if (p < 1.1 || abs(a - Math.round(a / k) * k) * p < 1.1 && s < 3) return 0xd6a24c; }
    if (abs(z) < .9 && s < 6 && y < 14 && y > 0) return 0x8d5638;
    if (hash(Math.floor(x / 5), 2, Math.floor(z / 5)) > .9 && y < top + 5 && az < w * .8 && (Math.floor(x) + Math.floor(z)) % 3 === 0) return 0x7f6a58;
    return 0;
  }, [-54, -8, -18], [54, 18, 18], .86, .45, .12);
}
export function boiler() {
  return voxelize((x, y, z) => { const q = hyp(y - 1.9, x); if (q > 2.35 || abs(z) > 1.8) return 0; if (abs(z) > 1.45 && (hyp(x - 1, y - 1.5) < .55 || hyp(x + 1, y - 1.5) < .55 || hyp(x, y - .8) < .5)) return 0x2f4a5c; return rust(x * 3, y * 3, z * 3); }, [-2.6, -.8, -2], [2.6, 4.5, 2], .3, .8);
}

// ---------- Life and gear ----------
export function whaleBones() { // gray whale skeleton
  const B = 0xf3ead2, D = 0xd9cba8;
  return voxelize((x, y, z) => {
    const spine = .75 + Math.sin(x * .5) * .1;
    if (x > -6 && x < 3.6 && hyp(y - spine, z) < .3 && ((x * 2.2 % 1) + 1) % 1 > .25) return B;
    if (x > -2 && x < 3.3) { const u = ((x % .62) + .62) % .62; const lean = .25 * abs(z); if (abs(u - .3) < .13 && abs(hyp((y - .35) * 1.15, z) - 1.25 + lean * .2) < .17 && y > -.1) return D; }
    if (x > 3.5 && x < 6.3) { const t = (x - 3.5) / 2.8, w = 1.0 * (1 - t) + .16; if (abs(z) < w && abs(y - .5 + t * .2) < .42 * (1 - t) + .12 && !(abs(z) < w * .45 && t > .3)) return B; if (abs(abs(z) - 1.35 * (1 - t * .8)) < .15 && abs(y - .15) < .18) return D; }
    if (y < .22 && hyp(x, z * 1.6) < 4.8 && hash(Math.floor(x * 3), 1, Math.floor(z * 3)) > .86) return 0xe2574a;
    return 0;
  }, [-6.4, -.4, -2.6], [6.6, 2.6, 2.6], .15, .7, .06);
}
export function observatory() { // cabled science node under a trawl resistant pyramid
  return voxelize((x, y, z) => {
    const h = 1.25, t = y / h, w = 1.9 * (1 - t) + .85 * t, ax = abs(x), az = abs(z);
    if (y > 0 && y < h && ax < w && az < w && (ax > w - .16 || az > w - .16)) return (abs(ax - az) < .3 || t > .82 || t < .16) ? 0xf07f2f : ((Math.floor((x + z) / .3) & 1) ? 0xe8ecec : 0);
    if (box(x, y, z, -.7, .7, 0, 1.0, -.7, .7)) return 0x2f8fe0;
    if (abs(z + .25 * Math.sin(x * .9)) < .11 && y < .2 && x > 1.7 && x < 9) return 0x33475a;
    return 0;
  }, [-2.1, -.3, -2.1], [9.2, 1.6, 2.1], .115, .5, .05);
}
export function lander() {
  return voxelize((x, y, z) => {
    if (y > 1.9 && y < 2.6 && hyp(abs(x) - .5, abs(z) - .5) < .43) return 0xf5b92e;
    if (abs(y - 1.75) < .09 && abs(x) < 1 && abs(z) < 1 || abs(y - .5) < .08 && (abs(abs(x) - .9) < .08 || abs(abs(z) - .9) < .08) && abs(x) < 1 && abs(z) < 1) return 0x6f879b;
    if (y < 1.8 && abs(abs(x) - .9 - (1.8 - y) * .12) < .08 && abs(abs(z) - .9 - (1.8 - y) * .12) < .08) return 0x6f879b;
    if (hyp(x, z) < .32 && y > .6 && y < 1.6) return 0x2f8fe0;
    if (y < .15 && abs(abs(x) - 1.12) < .28 && abs(abs(z) - 1.12) < .28) return 0x46586a;
    if (hyp(x, z) < .05 && y < 3.6) return 0xe2643b; if (box(x, y, z, 0, .7, 3.1, 3.55, -.06, .06)) return 0xe2643b;
    return 0;
  }, [-1.5, -.2, -1.5], [1.5, 3.7, 1.5], .1, .55, .04);
}
export function whale() { // sperm whale, 52 feet
  return voxelize((x, y, z) => {
    const s = 8 - x; let r = 0, cy = 0; // from the nose
    if (s > 0 && s < 5.6) r = 1.62 * Math.min(1, Math.pow(s / .9, .35)); else if (s < 14.2 && s >= 5.6) { const t = (s - 5.6) / 8.6; r = 1.62 * (1 - Math.pow(t, 1.5) * .84); cy = t * .25; }
    const box2 = s < 5 ? Math.pow(Math.pow(abs(z) * 1.18, 3) + Math.pow(abs(y - cy), 3), 1 / 3) : hyp(z * 1.05, y - cy);
    if (r && box2 < r && !(s < 1.2 && y < -.5)) return y < -1.05 ? 0xc3cdd2 : hash(Math.floor(x * 1.3), Math.floor(y * 6), 4) > .93 ? 0xaab7be : 0x72828d;
    if (s > .9 && s < 5.2 && abs(z) < .3 && y < -1.2 && y > -1.75) return 0xe6e6de;
    if (s > 13.3 && s < 16.1) { const w = (s - 13) * 1.15, back = 15.9 - abs(z) * .15; if (abs(y - .3) < .19 && abs(z) < w && s > 13.4 + abs(z) * .55 && s < back) return 0x65757f; }
    if (s > 5.4 && s < 6.9 && abs(y + 1.0 + (abs(z) - 1.4) * .35) < .18 && abs(z) > 1 && abs(z) < 2.8) return 0x65757f;
    if (s > 9.4 && s < 10.8 && abs(z) < .25 && y > 0 && y < 1.75 - (s - 9.6) * .3) return 0x65757f;
    return 0;
  }, [-8.6, -2.2, -3.6], [8.4, 2.4, 3.6], .2, .85, .06);
}
export function bus() {
  return voxelize((x, y, z) => {
    if (hyp(abs(x + .4) - 3.6, y - .5) < .52 && abs(abs(z) - 1.0) < .24) return 0x33414d;
    if (!(x > -6 && x < 6 && y > .45 && y < (x > 4.6 ? 1.75 : 3.15) && abs(z) < 1.22)) return 0;
    if (y > 1.75 && y < 2.55 && (abs(z) > 1.0 && ((x + 6) % 1.15) > .25 && x < 4.1 || x > 4.3)) return 0x9fd2ea;
    if (y > 1.25 && y < 1.42) return 0x33414d; return y > 3.0 ? 0xffffff : 0xf7bd23;
  }, [-6.2, -.1, -1.4], [6.2, 3.3, 1.4], .15, .5, .04);
}
export function diver() { // six feet, swimming
  return voxelize((x, y, z) => {
    if (hyp(x - .72, y - .04, z) < .13) return x > .78 ? 0x8fd6f2 : 0xe7a873;
    if (x > .0 && x < .6 && hyp(y, z * .75) < .15) return 0x2f8fe0;
    if (x > .02 && x < .58 && hyp(y - .2, z) < .1) return 0xf5b92e;
    if (x > -.75 && x <= .02 && hyp(y, abs(z) - .1) < .075) return 0x24435f;
    if (x > -1.12 && x <= -.72 && abs(y) < .04 && abs(abs(z) - .12) < .1) return 0xf07f2f;
    if (x > .4 && x < .95 && hyp(y + .12, abs(z) - .22) < .05) return 0x24435f; return 0;
  }, [-1.2, -.25, -.4], [1, .4, .4], .04, .7, .04);
}
export function fish() {
  return voxelize((x, y, z) => { const t = (x + .25) / .5; if (t > 0 && t < 1 && hyp(y, z * 2) < .13 * Math.sin(Math.PI * Math.pow(t, .7)) + .02) return y > .03 ? 0x2f8fe0 : 0xdbe9f1; if (x < -.22 && x > -.4 && abs(z) < .03 && abs(y) < (-.18 - x) * .9 + .02) return 0x2f7fc4; return 0; }, [-.42, -.2, -.1], [.3, .2, .1], .045, .8, .04);
}
export const shell = () => voxelize((x, y, z) => hyp(x, y, z) < 1 ? 0xffffff : 0, [-1, -1, -1], [1, 1, 1], .13, 1, 0);
export function torpedo() { // nineteen feet long, twenty one inches across
  return voxelize((x, y, z) => { const q = hyp(y, z), n = 2.9 - x, r = n < .35 ? .27 * Math.sqrt(Math.max(0, 1 - sq(1 - n / .35))) : x < -2 ? .27 - (-2 - x) * .2 : .27; if (q < r) return n < .5 ? 0xe2643b : n < .62 ? 0xffffff : x < .9 && x > .55 ? 0x2f8fe0 : x < -1.95 ? 0xc79a4a : 0x5f8f86; if (x < -2.15 && x > -2.65 && q < .44 && (abs(y) < .04 || abs(z) < .04)) return 0x2f8fe0; return 0; }, [-2.95, -.5, -.5], [2.95, .5, .5], .072, .85, .04);
}
export const torpProp = () => voxelize((x, y, z) => { const q = hyp(y, z), a = Math.atan2(z, y) + x * 3, k = Math.PI / 2, d = abs(a - Math.round(a / k) * k); return abs(x) < .07 && q < .3 && (q < .08 || d * q < .07) ? 0xd9a84e : 0; }, [-.12, -.34, -.34], [.12, .34, .34], .05, .8);
// practice hulk, 130 feet, built as two halves so it can break in the middle
const hulk = (k) => voxelize((x, y, z) => {
  if (x * k < hash(Math.floor(y * 1.2), Math.floor(z * 1.1), 6) * 2.2 - .6) return 0; const e = Math.min(1, Math.pow((20 - abs(x)) / 7, .5)), w = 6 * e, az = abs(z); if (!(e > 0)) return 0;
  if (y > -3.6 && y < 2.2 && az < w - Math.max(0, -1.4 - y) * .7) { if (y > 1.4) return az > w - .8 ? 0xf4f1e8 : 0x8b9aa3; if (y < -.6) return 0x9c4a41; return Math.floor((x + 40) / 3.3) & 1 ? 0xd8433a : 0xf4f1e8; }
  if (y >= 2.2 && y < 8.6 && abs(abs(x) - 7) < .5 && az < 3.4) { const q = hyp(y - 5.6, z); return q < 2.9 ? (q < .9 ? 0xd8433a : q < 1.9 ? 0xf4f1e8 : 0xd8433a) : (az > 2.6 || y < 3) && y < 5 ? 0x5a6a75 : 0; }
  if (y >= 2.2 && y < 4.4 && abs(abs(x) - 13) < 1.6 && az < 2) return Math.floor((y - 2) / 1.2) & 1 ? 0x2f8fe0 : 0x6d8ba3;
  if (hyp(abs(x) - 2.6, z) < .4 && y < 11 && y >= 2.2) return y > 10 ? 0xe2643b : 0x5a6a75; return 0;
}, [-20.5, -4.2, -6.6], [20.5, 11.6, 6.6], .52, .6, .07);
export const hulkA = () => hulk(1), hulkB = () => hulk(-1);
export const float = () => voxelize((x, y, z) => { const q = hyp(x, y, z); if (q < 2) return abs(y) < .42 ? 0xf4f1e8 : abs(y) < .9 ? 0xd8433a : 0xf5b92e; if (y > 1.8 && y < 2.9 && hyp(x, z) < .3) return 0x2f8fe0; if (y < -1.8 && y > -2.4 && hyp(x, z) < .45) return 0x5a6a75; return 0; }, [-2.2, -2.6, -2.2], [2.2, 3.1, 2.2], .3, .85, .05);
export const chain = () => voxelize((x, y, z) => y < 0 && y > -1 && hyp(x, z) < .16 ? 0x5a6a75 : 0, [-.3, -1.1, -.3], [.3, .1, .3], .1, .6);
export const puff = () => voxelize((x, y, z) => hyp(x, y, z) < .95 ? 0xffffff : 0, [-1, -1, -1], [1, 1, 1], .66, .8, .05);
// seafloor scatter
const blob = (r, seed, cols) => voxelize((x, y, z) => { const n = hash(Math.round(x / r * 1.6), Math.round(y / r * 1.6), Math.round(z / r * 1.6) + seed * 31); return hyp(x, y * 1.35, z) < r * (.72 + n * .36) ? cols[(hash(Math.round(x / r * 2), seed, Math.round(z / r * 2)) * cols.length) | 0] : 0; }, [-r * 1.1, -r * .5, -r * 1.1], [r * 1.1, r, r * 1.1], r / 3.6, .8, .08);
export const scatter = () => ({
  rockS: blob(.8, 1, [0x8a8f93, 0x9da09c, 0x7b858d]), rockM: blob(1.9, 2, [0x84898c, 0x9b978c, 0x748089]), rockL: blob(4.4, 3, [0x7c858b, 0x928f86, 0x6d7b86]),
  star: voxelize((x, y, z) => { const a = Math.atan2(z, x), k = Math.PI * .4, d = abs(a - Math.round(a / k) * k), q = hyp(x, z); return y > 0 && y < .13 && q < .52 - d * .62 ? 0xe8643f : 0; }, [-.6, -.1, -.6], [.6, .2, .6], .07, .8),
  pen: voxelize((x, y, z) => { if (hyp(x, z) < .07 && y < 1.5) return 0xf6d5c5; const w = .42 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - .3) / 1.25))); return abs(z) < .07 && abs(x) < w && ((y * 7 + abs(x) * 4) % 1) > .35 ? 0xf08a6a : 0; }, [-.5, -.2, -.12], [.5, 1.6, .12], .075, .7),
  vase: voxelize((x, y, z) => { const r = .3 + .35 * Math.min(1, Math.max(0, y) / 1.2), q = hyp(x, z); return y < 1.35 && q < r && (q > r - .17 || y < .3) ? (((y * 5) | 0) & 1 ? 0xfff3d8 : 0xf4d98c) : 0; }, [-.8, -.2, -.8], [.8, 1.45, .8], .13, .8),
  bush: voxelize((x, y, z) => { const q = hyp(x, z), u = Math.max(0, y), n = 3 + ((u * 2) | 0) * 2, a = Math.atan2(z, x) + u * .6, k = Math.PI * 2 / n; if (q < .1 && y < 1.1) return 0xd05a86; return y < 1.7 && abs(q - u * .52) < .15 && abs(a - Math.round(a / k) * k) * q < .13 ? 0xe57aa0 : 0; }, [-1, -.2, -1], [1, 1.8, 1], .12, .7),
  anem: voxelize((x, y, z) => { const q = hyp(x, z), a = Math.atan2(z, x), k = Math.PI * .25; if (q < .16 && y < .4) return 0xc9b2e6; return y > .32 && y < .62 && q < .46 && abs(a - Math.round(a / k) * k) * q < .07 ? 0xa983db : 0; }, [-.5, -.1, -.5], [.5, .7, .5], .07, .8),
  cuke: voxelize((x, y, z) => { const e = 1 - sq(x / .5); if (e > 0 && hyp(y - .16, z) < .17 * Math.sqrt(e)) return 0xe9a7b4; return abs(x) < .42 && abs(abs(z) - .13) < .035 && y < .12 && ((x * 6 + 9) % 1) < .45 ? 0xd98a9b : 0; }, [-.55, -.05, -.25], [.55, .4, .25], .05, .8),
  xeno: voxelize((x, y, z) => { const q = hyp(x, z), f = Math.sin(Math.atan2(z, x) * 7 + y * 9); return y > 0 && y < .42 && q < .3 * Math.sin(Math.PI * Math.min(1, (y + .12) / .55)) + f * .05 ? 0xe5d3ab : 0; }, [-.42, -.05, -.42], [.42, .5, .42], .05, .7),
  clams: voxelize((x, y, z) => { const i = Math.floor(x / .32), k = Math.floor(z / .32), h = hash(i, 5, k), cx = (i + .5) * .32, cz = (k + .5) * .32; if (h > .35 && hyp(x, z) < 1.9 && hyp((x - cx) * 1.1, (y - .06), (z - cz) * 1.6) < .17) return h > .8 ? 0xf3c9c2 : 0xfbf7ee; return y < .05 && hyp(x, z) < 1.6 && hash(i, 9, k) > .6 ? 0x7fc4dc : 0; }, [-2, -.1, -2], [2, .35, 2], .075, .8),
  plate: voxelize((x, y, z) => abs(y - .15 - x * .12) < .13 && abs(x) < 1.8 && abs(z) < 1.1 - hash(Math.floor(x * 2), 0, 1) * .5 ? rust(x * 4, y, z * 4) : 0, [-2, -.4, -1.3], [2, .8, 1.3], .16, .5),
});
