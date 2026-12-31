// PURPLE PHONE EDIT
// Turns a recipe (a list of simple shapes) into one watertight solid, and reads and writes STL.
// Units are millimetres. Z is up. The front of a model faces minus Y. p is the centre of a shape.
import Module from '../lib/manifold.js';
import wasm64 from '../lib/manifold-wasm.js';

let M = null, loading = null;
export function loadSolid() {
  return loading ||= (async () => {
    const bin = Uint8Array.from(atob(wasm64), c => c.charCodeAt(0));
    M = await Module({ wasmBinary: bin });
    M.setup();
    return M;
  })();
}

const SEG = 36;
const circle = (rx, ry, n = SEG) => Array.from({ length: n }, (_, i) => {
  const a = i / n * Math.PI * 2; return [Math.cos(a) * rx, Math.sin(a) * ry];
});
function roundRect(w, d, r) {
  r = Math.min(r, w / 2 - .01, d / 2 - .01);
  if (!(r > .05)) return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const out = [], n = 6;
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
    for (let i = 0; i <= n; i++) {
      const a = (q + i / n) * Math.PI / 2;
      out.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (d / 2 - r) + Math.sin(a) * r]);
    }
  });
  return out;
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function shape(q) {
  const [w, d, h] = q.s.map(v => Math.max(.2, v));
  switch (q.t) {
    case 'box': return M.Manifold.extrude([roundRect(w, d, q.k || 0)], h, 0, 0, [1, 1], true);
    case 'cyl': {
      const k = q.k ?? 1;
      return k > 1
        ? M.Manifold.extrude([circle(w / 2 / k, d / 2 / k)], h, 0, 0, [k, k], true)
        : M.Manifold.extrude([circle(w / 2, d / 2)], h, 0, 0, [Math.max(0, k), Math.max(0, k)], true);
    }
    case 'ball': return M.Manifold.sphere(1, SEG).scale([w / 2, d / 2, h / 2]);
    case 'ring': {
      const t = Math.min(q.k || w * .15, w / 2 - .1), R = (w - t) / 2;
      return M.Manifold.revolve([circle(t / 2, h / 2, 14).map(([x, y]) => [x + R, y])], SEG).scale([1, d / w, 1]);
    }
    case 'lathe':
    case 'poly': {
      let pts = q.pts; if (area(pts) < 0) pts = [...pts].reverse();
      let m = q.t === 'lathe' ? M.Manifold.revolve([pts], SEG) : M.Manifold.extrude([pts], 1, 0, 0, [1, 1], false);
      const b = m.boundingBox();
      return m.translate(b.min.map((v, i) => -(v + b.max[i]) / 2))
        .scale([w, d, h].map((v, i) => v / (b.max[i] - b.min[i])));
    }
  }
  throw new Error('no shape called ' + q.t);
}

// Returns { pos, col, tris, size, volume, pieces, overhang }
export function build(parts) {
  if (!M) throw new Error('solid kernel not loaded');
  const colors = new Map(), trash = [];
  const keep = m => (trash.push(m), m);
  try {
    let all = null;
    for (const q of parts) {
      if (q.cut && !all) continue;
      let m = keep(keep(shape(q)).asOriginal());
      colors.set(m.originalID(), q.c);
      if (q.r) m = keep(m.rotate(q.r));
      m = keep(m.translate(q.p));
      all = !all ? m : keep(q.cut ? all.subtract(m) : all.add(m));
    }
    if (!all || all.isEmpty()) return null;
    const bb = all.boundingBox();
    all = keep(all.translate([-(bb.min[0] + bb.max[0]) / 2, -(bb.min[1] + bb.max[1]) / 2, -bb.min[2]]));
    all = keep(all.simplify(.01));
    const split = all.decompose(); const pieces = split.length; split.forEach(m => m.delete());
    const volume = all.volume(), g = all.getMesh(), total = g.triVerts.length / 3;
    let pos = new Float32Array(total * 9), col = new Uint8Array(total * 3), n = 0; const np = g.numProp;
    let run = 0, hang = 0;
    for (let f = 0; f < total; f++) {
      while (run < g.runOriginalID.length - 1 && f * 3 >= g.runIndex[run + 1]) run++;
      const t = n;
      for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) pos[t * 9 + v * 3 + a] = g.vertProperties[g.triVerts[f * 3 + v] * np + a];
      // a sliver so thin that two corners land on the same number is dropped, and its neighbours then meet
      const same = (a, b) => [0, 1, 2].every(i => pos[t * 9 + a * 3 + i] === pos[t * 9 + b * 3 + i]); if (same(0, 1) || same(1, 2) || same(0, 2)) continue;
      n++; const c = parseInt((colors.get(g.runOriginalID[run]) || '#cccccc').slice(1), 16);
      col.set([c >> 16, c >> 8 & 255, c & 255], t * 3);
      const N = normal(pos, t * 9);
      if (N[2] < -.75 && Math.min(pos[t * 9 + 2], pos[t * 9 + 5], pos[t * 9 + 8]) > .3) hang += N[3] / 2;
    }
    pos = pos.slice(0, n * 9); col = col.slice(0, n * 3);
    return { pos, col, tris: n, sealed: sealed(pos, n), size: [0, 1, 2].map(i => bb.max[i] - bb.min[i]), volume, pieces, overhang: hang };
  } finally { trash.forEach(m => { try { m.delete(); } catch { } }); }
}

// True when every edge in the file is shared by exactly two triangles that agree on direction.
export function sealed(pos, n) {
  const ids = new Map(), edges = new Map(), v = new Uint32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { const k = pos[i * 3] + ',' + pos[i * 3 + 1] + ',' + pos[i * 3 + 2]; let q = ids.get(k); if (q === undefined) ids.set(k, q = ids.size); v[i] = q; }
  for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const a = v[t * 3 + e], b = v[t * 3 + (e + 1) % 3]; if (a === b) return false; const f = a * 1e7 + b; edges.set(f, (edges.get(f) || 0) + 1); }
  for (const [f, c] of edges) { const b = f % 1e7, a = (f - b) / 1e7; if (edges.get(b * 1e7 + a) !== c) return false; }
  return true;
}

export function normal(p, o) {
  const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2];
  const bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l, l];
}

// Binary STL. Colour goes in the two spare bytes of each triangle, which slicers skip.
export function toSTL({ pos, col, tris }) {
  const buf = new ArrayBuffer(84 + tris * 50), dv = new DataView(buf);
  'Units mm, Z up'.split('').forEach((c, i) => dv.setUint8(i, c.charCodeAt(0)));
  dv.setUint32(80, tris, true);
  for (let t = 0, o = 84; t < tris; t++, o += 50) {
    const N = normal(pos, t * 9);
    for (let i = 0; i < 3; i++) dv.setFloat32(o + i * 4, N[i], true);
    for (let i = 0; i < 9; i++) dv.setFloat32(o + 12 + i * 4, pos[t * 9 + i], true);
    const q = i => Math.round(col[t * 3 + i] / 255 * 31);
    dv.setUint16(o + 48, 0x8000 | q(0) << 10 | q(1) << 5 | q(2), true);
  }
  return buf;
}
export function fromSTL(buf) {
  const dv = new DataView(buf), tris = dv.getUint32(80, true);
  if (buf.byteLength < 84 + tris * 50 || !tris) throw new Error('not a binary STL');
  const pos = new Float32Array(tris * 9), col = new Uint8Array(tris * 3);
  for (let t = 0, o = 84; t < tris; t++, o += 50) {
    for (let i = 0; i < 9; i++) pos[t * 9 + i] = dv.getFloat32(o + 12 + i * 4, true);
    const a = dv.getUint16(o + 48, true);
    col.set(a & 0x8000 ? [a >> 10 & 31, a >> 5 & 31, a & 31].map(v => v * 255 / 31) : [170, 160, 175], t * 3);
  }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], pos[i]); hi[a] = Math.max(hi[a], pos[i]); }
  return { pos, col, tris, size: hi.map((v, i) => v - lo[i]) };
}
