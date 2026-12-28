// BLUE PHONE EDIT
// Spacecraft at true size in meters. y points away from Earth, z points along the orbit, x points to the side.
import * as THREE from 'three';

// ---------- surfaces ----------
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
let sd = 5; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
const cells = (a, b, l) => srgb(cv(256, 256, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = rn() < .5 ? a : b; g.fillRect(i * 32, j * 32, 32, 32); } g.strokeStyle = l; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); } g.lineWidth = .6; for (let i = 0; i < 64; i++) { g.beginPath(); g.moveTo(0, i * 4 + 2); g.lineTo(256, i * 4 + 2); g.stroke(); } }));
const crinkle = () => cv(256, 256, (g) => { g.fillStyle = '#888'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) { const x = rn() * 256, y = rn() * 256, r = 8 + rn() * 26, v = 70 + rn() * 130 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(x + (rn() - .5) * r * 2, y + (rn() - .5) * r * 2); g.fill(); } });
const plates = () => cv(256, 256, (g) => { g.fillStyle = '#999'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#444'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.strokeRect(i * 64, 0, 64, 128); g.strokeRect(i * 64 + 32, 128, 64, 128); } });
let MT = null;
function mats() {
  if (MT) return MT;
  const S = o => new THREE.MeshStandardMaterial(o), foil = crinkle(), pl = plates();
  const solar = cells('#16306e', '#1b3a82', '#8ea6cf'), amber = cells('#8a5a22', '#9a6728', '#e0b070');
  const rib = cv(8, 128, (g) => { g.fillStyle = '#888'; g.fillRect(0, 0, 8, 128); g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, 8, 7); g.fillStyle = '#b5b5b5'; g.fillRect(0, 7, 8, 5); });
  const hex = cv(128, 222, (g) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 128, 222); g.strokeStyle = '#202020'; g.lineWidth = 7; const H = (x, y) => { g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(x + 74 * Math.sin(k * Math.PI / 3), y + 74 * Math.cos(k * Math.PI / 3)); g.stroke(); }; for (const [x, y] of [[0, 0], [128, 0], [64, 111], [0, 222], [128, 222]]) H(x, y); });
  const nameTex = srgb(cv(2048, 512, (g) => { // white plates with the builders' names in blue
    g.fillStyle = '#f7fafd'; g.fillRect(0, 0, 2048, 512); g.fillStyle = '#041c66';
    const line = (t, x0, x1, top, cap) => { g.font = "900 200px 'Arial Black','Roboto','Noto Sans','Liberation Sans',Arial,sans-serif"; const q = g.measureText(t), h = g.measureText('H').actualBoundingBoxAscent || 143; g.save(); g.translate(x0, top + cap); g.scale((x1 - x0) / q.width, cap / h); g.fillText(t, 0, 0); g.restore(); }, N = RKT.NAMES;
    line(N[0][0], 22, 2026, 14, 86); line(N[0][1], 22, 1000, 113, 36); line(N[1][1], 24, 2024, 176, 72); line(N[1][0], 24, 2024, 270, 192); }));
  nameTex.wrapS = nameTex.wrapT = THREE.ClampToEdgeWrapping; nameTex.anisotropy = 8;
  MT = {
    white: S({ color: 0xe9edf0, roughness: .62, metalness: .05, bumpMap: pl, bumpScale: 1.2 }), grey: S({ color: 0x9aa5ae, roughness: .5, metalness: .55 }), dark: S({ color: 0x23282e, roughness: .6, metalness: .3 }),
    gold: S({ color: 0xe2a63a, roughness: .34, metalness: .95, bumpMap: foil, bumpScale: 5 }), silver: S({ color: 0xd5dadf, roughness: .26, metalness: .95, bumpMap: foil, bumpScale: 3 }), black: S({ color: 0x2a2c30, roughness: .45, metalness: .6, bumpMap: foil, bumpScale: 4 }),
    solar: S({ map: solar, roughness: .28, metalness: .35, side: THREE.DoubleSide }), amber: S({ map: amber, roughness: .4, metalness: .3, side: THREE.DoubleSide }), rad: S({ color: 0xf6f8fa, roughness: .5, metalness: 0, side: THREE.DoubleSide }), dish: S({ color: 0xeef1f3, roughness: .45, metalness: .1, side: THREE.DoubleSide }), blue: S({ color: 0x1e6fd9, roughness: .5, metalness: .1 }),
    steel: S({ color: 0xc9ced2, roughness: .3, metalness: 1, bumpMap: rib, bumpScale: 2.2, side: THREE.DoubleSide }), tile: S({ color: 0x1d2024, roughness: .72, metalness: .05, bumpMap: hex, bumpScale: 3 }), bell: S({ color: 0x8a7a70, roughness: .32, metalness: 1, side: THREE.DoubleSide }), truss: S({ color: 0x5d6770, roughness: .6, metalness: .6, side: THREE.DoubleSide }), pad: S({ color: 0x9b9a94, roughness: .95, metalness: 0, side: THREE.DoubleSide }), name: S({ map: nameTex, emissive: 0xffffff, emissiveMap: nameTex, emissiveIntensity: .1, roughness: .7, metalness: 0, envMapIntensity: .4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -60 })
  };
  return MT;
}
const G = () => new THREE.Group();
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const cyl = (r, l, r2 = r, n = 28) => { const g = new THREE.CylinderGeometry(r2, r, l, n); g.rotateX(Math.PI / 2); return g; }; // along z
const bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
function sheet(w, l, u, v) { const g = new THREE.PlaneGeometry(w, l); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); g.rotateX(-Math.PI / 2); return g; } // lies flat, faces y
function beam(g, m, from, to, s, bays) { // square lattice beam
  const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to), d = B.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize()), geo = [], t = s * .055;
  const st = (p, e, w) => { const v = new THREE.Vector3().subVectors(e, p), b = bx(v.length(), w, w); b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), v.clone().normalize())); b.translate((p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2); geo.push(b); };
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(v => v.map(k => k * s / 2)), V = (x, i) => new THREE.Vector3(x, c[i][0], c[i][1]);
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; st(V(0, i), V(L, i), t * 1.5); for (let k = 0; k <= bays; k++) { st(V(L * k / bays, i), V(L * k / bays, n), t); if (k < bays) st(V(L * k / bays, k % 2 ? i : n), V(L * (k + 1) / bays, k % 2 ? n : i), t * .8); } }
  const o = new THREE.Mesh(merge(geo), m); o.position.copy(A); o.quaternion.copy(q); g.add(o);
}
export function merge(list) { let n = 0; const flat = list.map(g => g.index ? g.toNonIndexed() : g); flat.forEach(g => n += g.attributes.position.count); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2); let o = 0; for (const g of flat) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) T.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(T, 2)); return r; }
function dish(r, depth) { const p = []; for (let i = 0; i <= 10; i++) p.push(new THREE.Vector2(r * i / 10 + .001, depth * (i / 10) ** 2)); return new THREE.LatheGeometry(p, 28); }

// Each builder returns { g, sun: [groups that turn about x to face the sun], size }
function iss() {
  const m = mats(), g = G(), alpha = G();
  beam(g, m.grey, [-49, 0, 0], [49, 0, 0], 4.2, 34);
  for (const s of [-1, 1]) { add(g, bx(1.5, 5.2, 5.2), m.white, s * 26, 0, 0); for (const x of [-9, 9]) add(g, bx(5, 1.4, 3.4), m.white, s * 13 + x * .3, -2.6, 1); }
  for (const s of [-1, 1]) for (const x of [33.5, 47.5]) for (const f of [-1, 1]) {
    const w = G(); w.position.set(s * x, 0, 0); alpha.add(w);
    for (const k of [-1, 1]) add(w, sheet(5.1, 33, 2, 13), m.amber, k * 2.95, 0, f * 20.5);
    add(w, cyl(.32, 35, .32, 8), m.grey, 0, 0, f * 19.5); add(w, bx(11.4, .35, .7), m.white, 0, 0, f * 3.6); add(w, bx(11.4, .3, .4), m.grey, 0, 0, f * 37.2);
    for (const k of [-1, 1]) add(w, sheet(5.4, 13, 2, 5), m.solar, k * 2.95, .55, f * 14); // roll out arrays over the old ones
  }
  g.add(alpha);
  const mod = (r, l, x, y, z, mt = m.white, side) => { const o = add(g, cyl(r, l), mt, x, y, z, 0, side ? Math.PI / 2 : 0, 0); for (const e of [-1, 1]) { const c = add(g, cyl(r * (e < 0 ? .62 : 1), .7, r * (e < 0 ? 1 : .62)), m.grey, 0, 0, 0); if (side) { c.position.set(x + e * (l / 2 + .35), y, z); c.rotation.y = Math.PI / 2; } else c.position.set(x, y, z + e * (l / 2 + .35)); } return o; };
  mod(2.15, 6.4, 0, -4.8, 11.5); mod(2.15, 8.2, 0, -4.8, 3.2); mod(2.15, 5.4, 0, -4.8, -4.8); mod(2.05, 10.5, 0, -4.8, -14.2, m.silver); mod(2.05, 11.4, 0, -4.8, -26.4);
  mod(2.15, 6.6, -6.6, -4.8, 11.5, m.white, true); mod(2.2, 10.4, 8.4, -4.8, 11.5, m.white, true); mod(1.9, 4, 8.2, -.6, 11.5);
  mod(2.15, 6, -5.4, -4.8, -4.6, m.white, true); add(g, bx(4.4, .35, 4.6), m.white, 15.4, -5.4, 11.5); add(g, cyl(1.35, 1.6, .8, 7), m.dark, -5.4, -7.9, -4.6, Math.PI / 2);
  for (const s of [-1, 1]) { const r = add(g, sheet(24, 3.4, 9, 1), m.solar, s * 15, -4.8, -27.5); r.rotation.z = s * .06; }
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) add(g, bx(3.1, .12, 22), m.rad, s * 9 + k * 3.5, -1.6, -15, -.22);
  for (const [x, z, y] of [[0, -20, -8.6], [0, 11.5, -9.4], [0, 18.2, -4.8]]) { const c = capsule().g; c.scale.setScalar(.95); c.position.set(x, y, z); if (z > 18) c.rotation.x = Math.PI; else c.rotation.x = Math.PI / 2; g.add(c); }
  add(g, cyl(.17, 9, .17, 8), m.white, -5, 3.8, 2, .5, .7); add(g, cyl(.17, 8, .17, 8), m.white, -8, 5, 7.6, -.6, .5);
  return { g, sun: [alpha], size: 62 };
}
function capsule() { const m = mats(), g = G(); add(g, cyl(1.9, 3.4, 1.2), m.white, 0, 0, 1.6); add(g, cyl(1.9, 3.2), m.solar, 0, 0, -1.7); add(g, cyl(1.2, .8, .5), m.grey, 0, 0, 3.7); add(g, bx(.1, 1, 2.6), m.dark, 0, 2.2, -1.7); add(g, bx(.1, 1, 2.6), m.dark, 0, -2.2, -1.7); return { g, sun: [], size: 7 }; }
function tiangong() {
  const m = mats(), g = G(), a = G(), cy = (r, l, x, y, z, side) => { const o = add(g, cyl(r, l), m.white, x, y, z); if (side) o.rotation.y = Math.PI / 2; };
  cy(2.1, 9, 0, 0, -4); cy(1.4, 6, 0, 0, 3.2); add(g, new THREE.SphereGeometry(1.6, 20, 14), m.grey, 0, 0, 7);
  for (const s of [-1, 1]) { cy(2.1, 9, s * 6.6, 0, 7, true); cy(1.6, 8, s * 15, 0, 7, true); beam(g, m.grey, [s * 19, 0, 7], [s * 24, 0, 7], 1.1, 5); const w = G(); w.position.set(s * 24, 0, 7); for (const f of [-1, 1]) add(w, sheet(4.4, 25, 2, 12), m.solar, 0, 0, f * 14.2); add(w, cyl(.2, 52, .2, 8), m.grey); a.add(w); const p = add(g, sheet(11, 3, 5, 1), m.solar, s * 8, 0, -6); p.rotation.z = 0; }
  g.add(a); const c = capsule().g; c.position.set(0, 0, 12); c.rotation.y = Math.PI; g.add(c); const k = capsule().g; k.position.set(0, -5, 7); k.rotation.x = Math.PI / 2; g.add(k); add(g, cyl(1.65, 9.5), m.white, 0, 0, -14); add(g, sheet(12, 2.4, 6, 1), m.solar, 0, 0, -16);
  return { g, sun: [a], size: 34 };
}
function hubble() { const m = mats(), g = G(), a = G(); add(g, cyl(1.5, 7.4), m.silver, 0, 0, 3); add(g, cyl(2.1, 5), m.silver, 0, 0, -3.2); add(g, cyl(2.13, .3), m.grey, 0, 0, -.8); add(g, cyl(1.34, .1), m.dark, 0, 0, 6.68); const d = add(g, cyl(1.5, .12), m.silver, 0, 2.2, 7.6, -1.1); d.name = 'door'; for (const s of [-1, 1]) { add(a, sheet(2.6, 7.1, 4, 9), m.solar, s * 4.1, 0, 0); add(a, cyl(.07, 5, .07, 6), m.grey, s * 2.3, 0, 0, 0, Math.PI / 2); add(g, cyl(.05, 3, .05, 6), m.grey, 0, s * 2.6, 1, Math.PI / 2); add(g, dish(.65, .18), m.dish, 0, s * 4.1, 1, s < 0 ? Math.PI : 0); } for (let i = 0; i < 6; i++) add(g, cyl(.03, 7, .03, 5), m.gold, Math.cos(i) * 1.55, Math.sin(i) * 1.55, 3); g.add(a); return { g, sun: [a], size: 9 }; }
function gps() { const m = mats(), g = G(), a = G(); add(g, bx(2.4, 2.1, 1.9), m.gold); add(g, bx(2.2, .12, 1.7), m.white, 0, -1.1, 0); for (let i = 0; i < 12; i++) { const r = i < 4 ? .32 : .78, t = i < 4 ? i * Math.PI / 2 : (i - 4) * Math.PI / 4; add(g, new THREE.CylinderGeometry(.1, .1, .75, 10), m.white, Math.cos(t) * r, -1.5, Math.sin(t) * r); } add(g, new THREE.CylinderGeometry(.03, .03, 2, 6), m.grey, .9, -2, .6); for (const s of [-1, 1]) { for (const k of [0, 1, 2]) add(a, sheet(2.1, 2.4, 3, 3), m.solar, s * (2.7 + k * 2.2), 0, 0); add(a, cyl(.06, 7.4, .06, 6), m.grey, s * 4.6, -.05, 0, 0, Math.PI / 2); } g.add(a); return { g, sun: [a], size: 9 }; }
function geo() { const m = mats(), g = G(), a = G(); add(g, bx(2.6, 4.6, 2.8), m.black); add(g, bx(2.62, 3.8, 2), m.rad, 0, 0, 0); add(g, bx(2.4, .4, 2.6), m.gold, 0, -2.4, 0); for (const s of [-1, 1]) { const d = add(g, dish(1.6, .5), m.dish, 0, -1.2, s * 3.2, Math.PI + s * .35); d.name = 'dish'; add(g, cyl(.06, 1.6, .06, 6), m.grey, 0, .2, s * 2.1, s * -.5); for (const k of [0, 1, 2, 3, 4]) add(a, sheet(2.9, 3.4, 4, 5), m.solar, s * (4.1 + k * 3.05), 0, 0); add(a, cyl(.07, 15.6, .07, 6), m.grey, s * 9.2, -.05, 0, 0, Math.PI / 2); } add(g, dish(.8, .25), m.dish, .7, -2.8, .5, Math.PI); g.add(a); return { g, sun: [a], size: 19 }; }
function goes() { const m = mats(), g = G(), a = G(); add(g, bx(2.4, 4.4, 2.6), m.gold); add(g, bx(1.8, .5, 1.8), m.white, 0, -2.4, 0); add(g, cyl(.42, .9), m.black, -.6, -3, .4, Math.PI / 2); add(g, cyl(.35, .8), m.dark, .6, -3, -.3, Math.PI / 2); for (const k of [0, 1, 2, 3, 4]) add(a, sheet(1.35, 3.9, 2, 6), m.solar, 2.7 + k * 1.42, 0, 0); add(a, cyl(.06, 7, .06, 6), m.grey, 4.8, -.05, 0, 0, Math.PI / 2); const s = G(); s.position.set(9.4, 0, 0); add(s, bx(.7, .7, .7), m.black); add(s, cyl(.16, .7), m.dish, 0, .5, 0, Math.PI / 2); a.add(s); g.add(a); add(g, cyl(.05, 8.5, .05, 6), m.white, -1, .8, -5.4); add(g, bx(.25, .25, .4), m.gold, -1, .8, -9.6); add(g, dish(.6, .2), m.dish, -.9, -2.7, -.9, Math.PI); return { g, sun: [a], size: 12 }; }
function starlink() { const m = mats(), g = G(), a = G(); add(g, bx(4.1, .22, 2.7), m.white); add(g, bx(3.8, .06, 2.4), m.dark, 0, -.15, 0); for (const x of [-1.2, 0, 1.2]) add(g, bx(1, .04, 1), m.grey, x, -.2, .4); for (const s of [-1, 1]) add(g, dish(.35, .12), m.dish, s * 1.5, -.4, -.9, Math.PI); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) add(a, sheet(2, 4, 3, 6), m.solar, s * (3.4 + k * 2.08), .16, 0); g.add(a); return { g, sun: [a], size: 15 }; }
function polar() { const m = mats(), g = G(), a = G(); add(g, bx(2, 1.9, 4.6), m.gold); add(g, bx(1.6, .3, 4.2), m.white, 0, -1.1, 0); add(g, cyl(.45, 1), m.dark, .3, -1.5, 1.3, Math.PI / 2); add(g, dish(.7, .22), m.dish, -.4, -1.7, -1.2, Math.PI); add(g, bx(1.9, .08, 1.4), m.rad, 0, 1, 1.2); for (const k of [0, 1, 2, 3]) add(a, sheet(2, 3.4, 3, 5), m.solar, 2.5 + k * 2.1, 0, 0); add(a, cyl(.06, 8.6, .06, 6), m.grey, 5, -.05, 0, 0, Math.PI / 2); g.add(a); return { g, sun: [a], size: 11 }; }

const KIND = { iss: [iss, 'International Space Station'], tiangong: [tiangong, 'Tiangong station'], capsule: [capsule, 'Visiting spacecraft'], hubble: [hubble, 'Hubble Space Telescope'], gps: [gps, 'Navigation satellite'], geo: [geo, 'Communications satellite'], goes: [goes, 'Weather watcher, high orbit'], starlink: [starlink, 'Starlink satellite'], polar: [polar, 'Low orbit observer'] };
export function kindOf(s) {
  const n = s.name.toUpperCase();
  if (s.group === 'stations') return /^ISS|NAUKA|UNITY|ZVEZDA|DESTINY/.test(n) ? 'iss' : /^CSS|TIANHE|WENTIAN|MENGTIAN/.test(n) ? 'tiangong' : 'capsule';
  if (/^HST|HUBBLE/.test(n)) return 'hubble';
  if (s.group === 'nav') return 'gps'; if (s.group === 'starlink') return 'starlink';
  if (/GOES|HIMAWARI|METEOSAT|FENGYUN 4|ELEKTRO/.test(n) && s.alt > 20000) return 'goes';
  if (s.group === 'geo' || s.alt > 20000) return 'geo'; return 'polar';
}
const made = {};
export function craft(kind) { if (!made[kind]) { made[kind] = KIND[kind][0](); made[kind].label = KIND[kind][1]; } return made[kind]; }

// ---------- Space Z, the same shapes the Space Z flight simulator uses ----------
const RKT = (() => {
const T=Math.PI*2,R=4.5,PI=Math.PI,SITE={mount:20};
const mesh=()=>({d:[]});
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
function quad(m,p,n,k,mt){ // corners in order (0,0)(1,0)(1,1)(0,1)
  const h=rnd(),uv=[[0,0],[1,0],[1,1],[0,1]];
  for(const i of [0,1,2,0,2,3])m.d.push(...p[i],...n[i],...uv[i],...(mt?mt[i]:uv[i]),k,h);
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
function flat(m,a,b,c,d,k,mt){const n=norm(cross(sub(b,a),sub(d,a)));quad(m,[a,b,c,d],[n,n,n,n],k,mt);}
// Lathe: rows are [radius, height]. pick(angle) chooses the kind of each panel.
function lathe(m,rows,seg,pick,fine=1){
  for(let i=0;i+1<rows.length;i++){
    const [r0,y0]=rows[i],[r1,y1]=rows[i+1];
    const slope=q=>{const a=rows[Math.max(0,q-1)],b=rows[Math.min(rows.length-1,q+1)];return norm([b[1]-a[1],-(b[0]-a[0]),0]);};
    const s0=slope(i),s1=slope(i+1);
    for(let j=0;j<seg;j++)for(let f=0;f<fine;f++){
      const A=(j+f/fine)/seg*T,B=(j+(f+1)/fine)/seg*T,k=pick((j+.5)/seg*T,(y0+y1)/2);
      const P=(r,t,y)=>[r*Math.cos(t),y,r*Math.sin(t)],N=(s,t)=>[s[0]*Math.cos(t),s[1],s[0]*Math.sin(t)];
      const h=m.d.length;quad(m,[P(r0,A,y0),P(r0,B,y0),P(r1,B,y1),P(r1,A,y1)],[N(s0,A),N(s0,B),N(s1,B),N(s1,A)],k,[[A*R,y0],[B*R,y0],[B*R,y1],[A*R,y1]]);
      if(fine>1){const hh=((i*7919+j*104729)%997)/997;for(let v=0;v<6;v++){const o=h+v*12;m.d[o+6]=(f+m.d[o+6])/fine;m.d[o+11]=hh;}}
    }
  }
}
function box(m,c,x,y,z,k){ // centre and three half axes
  const P=(a,b,d)=>[0,1,2].map(i=>c[i]+x[i]*a+y[i]*b+z[i]*d);
  flat(m,P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),k);flat(m,P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),k);
  flat(m,P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),k);flat(m,P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),k);
  flat(m,P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),k);flat(m,P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),k);
}
const span2=(a,b,n)=>Array.from({length:n+1},(_,i)=>[R,a+(b-a)*i/n]);

const M={};
// Booster body, 0 to 72 m
{const m=M.booster=mesh();
 lathe(m,span2(2.2,68.4,36),24,()=>0,3);
 lathe(m,[[0,2.7],[1.6,2.7],[3.1,2.7],[R,2.7]].reverse(),24,()=>0,2);
 lathe(m,[[R,68.4],[3.6,69.6],[2.3,70.3],[1,70.6],[0,70.65]],24,()=>0,2);
 lathe(m,[[R,71.65],[R,72]],24,()=>3,2);
 for(let i=0;i<24;i++)for(const q of [0,1]){const a=(i+q)/24*T,b=(i+1-q)/24*T,p=[R*.985*Math.cos(a),68.4,R*.985*Math.sin(a)],e=[R*.985*Math.cos(b),71.8,R*.985*Math.sin(b)];
  const d=sub(e,p),y=norm(d),o=norm([p[0]+e[0],0,p[2]+e[2]]),s=cross(y,o);box(m,[(p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2],s.map(v=>v*.07),d.map(v=>v/2),o.map(v=>v*.07),3);}
}
// Ship body, 72 to 124 m. The heat tile side faces -z and the flaps fold toward +z.
const N0=109,nr=y=>R*Math.pow(Math.max(0,1-Math.pow(Math.max(0,(y-N0)/15),1.9)),.72);
{const m=M.ship=mesh(),rows=[];
 const side=(t,y)=>Math.sin(t)<(y>N0?.28:.02)?1:0;
 lathe(m,span2(72,N0,20),24,side,3);
 for(let i=0;i<=16;i++){const y=N0+15*Math.sin(i/16*PI/2);rows.push([nr(y),y]);}
 lathe(m,rows,24,side,3);
 lathe(m,[[R,76.2],[3,76.2],[1.6,76.2],[0,76.2]],24,()=>0,2);
}
// Engine bells hang down from their pivot at 0
function bell(h,rt,rb){const m=mesh(),r=[];for(let i=0;i<=6;i++){const u=i/6;r.push([rt+(rb-rt)*Math.pow(u,.6),-h*u]);}
 lathe(m,r.reverse(),16,()=>2);lathe(m,[[rt*.9,0],[rt*1.5,.12],[rt*1.5,.55],[rt*.8,.7]],10,()=>2);return m;}
M.bellA=bell(2.9,.25,.6);M.bellB=bell(2.9,.25,.65);M.bellC=bell(3.7,.3,1.15);
// Grid fin: x points outward, y up, z sideways, turning on x
{const m=M.fin=mesh(),o0=.4,o1=6.2,w0=1.8,w1=2.4,H=.45,th=.045;
 for(let i=0;i<=7;i++){const u=i/7*2-1,a=[o0,0,u*w0],b=[o1,0,u*w1],d=sub(b,a),s=norm([-d[2],0,d[0]]);box(m,[(a[0]+b[0])/2,0,(a[2]+b[2])/2],d.map(v=>v/2),[0,H,0],s.map(v=>v*th),4);}
 for(let i=0;i<=8;i++){const q=i/8,w=w0+(w1-w0)*q;box(m,[o0+(o1-o0)*q,0,0],[th,0,0],[0,H,0],[0,0,w],4);}
 box(m,[.1,0,0],[.35,0,0],[0,.38,0],[0,0,.6],4);
}
// Flaps: hinge edge from a to b, outer edge from c to d, in outward and height metres
function flap(a,b,c,d,flip){const m=mesh(),nx=5,ny=8,w=.2;
 const P=(u,v,z)=>{const x0=a[0]+(b[0]-a[0])*v,y0=a[1]+(b[1]-a[1])*v,x1=c[0]+(d[0]-c[0])*v,y1=c[1]+(d[1]-c[1])*v;return[x0+(x1-x0)*u,y0+(y1-y0)*u,z];};
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(const s of [-1,1]){
  const q=[P(i/nx,j/ny,s*w),P((i+1)/nx,j/ny,s*w),P((i+1)/nx,(j+1)/ny,s*w),P(i/nx,(j+1)/ny,s*w)],n=[0,0,s];
  quad(m,q,[n,n,n,n],(s<0)!==flip?6:5,q.map(e=>[e[0],e[1]]));}
 for(let j=0;j<ny;j++)for(const u of [0,1])flat(m,P(u,j/ny,-w),P(u,j/ny,w),P(u,(j+1)/ny,w),P(u,(j+1)/ny,-w),5);
 for(let i=0;i<nx;i++)for(const v of [0,1])flat(m,P(i/nx,v,-w),P(i/nx,v,w),P((i+1)/nx,v,w),P((i+1)/nx,v,-w),5);
 return m;}
const AF=[[R,73],[R,87],[8.5,73],[8.5,79.5]],FF=[[nr(110.5),110.5],[nr(118.5),118.5],[7.7,111.5],[6.6,116]];
M.aftR=flap(...AF,false);M.aftL=flap(...AF,true);M.foreR=flap(...FF,false);M.foreL=flap(...FF,true);
function strut(m,p,e,w,k){const d=sub(e,p),y=norm(d),a=Math.abs(y[1])>.9?[1,0,0]:[0,1,0],s=norm(cross(y,a)),o=cross(s,y);box(m,[(p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2],s.map(v=>v*w),d.map(v=>v/2),o.map(v=>v*w),k);}
const TZ=-24,TH=146,ARM=26;
{const m=M.tower=mesh(),q=[[-6,TZ-6],[6,TZ-6],[6,TZ+6],[-6,TZ+6]];
 for(let l=0;l<12;l++){const a=l*12,b=a+12;for(let i=0;i<4;i++){const p=q[i],n=q[(i+1)%4];strut(m,[p[0],a,p[1]],[p[0],b,p[1]],.65,8);strut(m,[p[0],b,p[1]],[n[0],b,n[1]],.4,8);strut(m,[p[0],a,p[1]],[n[0],b,n[1]],.26,8);strut(m,[n[0],a,n[1]],[p[0],b,p[1]],.26,8);}}
 box(m,[0,145,TZ],[6.8,0,0],[0,1,0],[0,0,6.8],8);strut(m,[0,144,TZ],[0,144.6,TZ+16],.8,8);
 for(const x of [-6.8,6.8])strut(m,[x,8,TZ+6.8],[x,142,TZ+6.8],.22,8);
 for(let i=0;i<12;i++)for(let j=0;j<12;j++){const c=t=>-60+t*10;flat(m,[c(i),.3,c(j)+10],[c(i)+10,.3,c(j)+10],[c(i)+10,.3,c(j)],[c(i),.3,c(j)],9);}
 lathe(m,[[7.2,16.4],[10.2,16.4],[10.2,19.6],[5.2,19.6],[5.2,16.4]],24,()=>9);
 for(let i=0;i<6;i++){const t=(i+.5)/6*T;strut(m,[12*Math.cos(t),0,12*Math.sin(t)],[8.6*Math.cos(t),16.6,8.6*Math.sin(t)],1.1,9);}
}
{const m=M.carriage=mesh();for(const x of [-7.4,7.4]){strut(m,[x,-3,TZ-5],[x,-3,TZ+7.6],.5,8);strut(m,[x,3,TZ-5],[x,3,TZ+7.6],.5,8);strut(m,[x,-3,TZ+7.6],[x,3,TZ+7.6],.6,8);strut(m,[x,-3,TZ-5],[x,3,TZ+7.6],.3,8);}
 for(const y of [-3,3])strut(m,[-7.4,y,TZ+7.6],[7.4,y,TZ+7.6],.5,8);}
{const m=M.arm=mesh();for(const x of [-.9,.9])for(const y of [-1.7,1.7])strut(m,[x,y,0],[x,y*(y<0?.55:1),ARM],.2,8);
 for(let i=0;i<=10;i++){const z=i*ARM/10,z2=(i+1)*ARM/10,lo=v=>-1.7*(1-.45*v/ARM);for(const x of [-.9,.9]){strut(m,[x,lo(z),z],[x,1.7,z],.13,8);if(i<10)strut(m,i%2?[x,lo(z),z]:[x,1.7,z],i%2?[x,1.7,z2]:[x,lo(z2),z2],.12,8);}
  strut(m,[-.9,1.7,z],[.9,1.7,z],.13,8);strut(m,[-.9,lo(z),z],[.9,lo(z),z],.13,8);}
 box(m,[0,2.1,ARM*.68],[.55,0,0],[0,.25,0],[0,0,7],8);}
{const m=M.qd=mesh();for(const x of [-1.6,1.6])for(const y of [-1.8,1.8])strut(m,[x,y,0],[x,y,12.6],.24,8);
 for(let i=0;i<=5;i++){const z=i*2.52;for(const x of [-1.6,1.6]){strut(m,[x,-1.8,z],[x,1.8,z],.16,8);if(i<5)strut(m,[x,-1.8,z],[x,1.8,z+2.52],.14,8);}for(const y of [-1.8,1.8])strut(m,[-1.6,y,z],[1.6,y,z],.16,8);}}
{const m=M.ports=mesh();for(const y of [74.55,101])for(const x of [-1.83,1.83]){box(m,[x,y,4.4],[.42,0,0],[0,.42,0],[0,0,.43],8);box(m,[x,y,4.8],[.22,0,0],[0,.22,0],[0,0,.05],7);}}
const RCS=[];for(const y of [77.5,107])for(const t of [45,135,225,315])RCS.push([y,t*PI/180]);
{const m=M.rcs=mesh();for(const [y,t] of RCS){const o=[Math.cos(t),0,Math.sin(t)];box(m,[o[0]*4.62,y,o[2]*4.62],o.map(v=>v*.16),[0,.62,0],[-o[2]*.34,0,o[0]*.34],7);}}
const FONT=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
function numMesh(no,y){const key="num"+no+"_"+y;if(M[key])return key;const m=M[key]=mesh(),t=String(no),c=.95,cw=c/R,W0=t.length*4-1,Q=R+.06;
 for(const side of [0,PI/2,PI])[...t].forEach((ch,k)=>{for(let i=0;i<15;i++){if(FONT[+ch][i]!=="1")continue;const col=k*4+i%3,row=Math.floor(i/3),a=side+(W0/2-col)*cw,b=a-cw,y1=y+(5-row)*c,y0=y1-c,P=(q,h)=>[Q*Math.cos(q),h,Q*Math.sin(q)],N=q=>[Math.cos(q),0,Math.sin(q)];
  quad(m,[P(a,y0),P(b,y0),P(b,y1),P(a,y1)],[N(a),N(b),N(b),N(a)],7);}});
 return key;}

const NAMES=[["MOHAVE TECHNOLOGY GROUP","PAJAMASTAN",0,160],["PAJAMASTAN","MOHAVE TECHNOLOGY GROUP",160,480]];
function nameMesh(m,row,y0,y1,sides){const Q=R+.07,half=1.95/R,[,,v0,v1]=NAMES[row];for(const t of sides)for(let i=0;i<10;i++){const a=t-half+2*half*i/10,b=a+2*half/10,P=(q,h)=>[Q*Math.cos(q),h,Q*Math.sin(q)],N=q=>[Math.cos(q),0,Math.sin(q)],V0=(v1+(v0-v1)*i/10)/512,V1=(v1+(v0-v1)*(i+1)/10)/512;
  quad(m,[P(a,y0),P(b,y0),P(b,y1),P(a,y1)],[N(a),N(b),N(b),N(a)],10,[[0,V0],[0,V1],[1,V1],[1,V0]]);}}
nameMesh(M.nameB=mesh(),0,4,44.6,[0,90,180,270].map(d=>d*PI/180));nameMesh(M.nameS=mesh(),1,79,105.2,[47,133].map(d=>d*PI/180));

// Engines: x, z, pivot height, bell, bell length, exit radius, steers, ring, stage
const E=[];
for(const [n,r,o,g] of [[3,.95,.5,0],[10,2.35,0,1],[20,3.75,0,2]])for(let i=0;i<n;i++){const t=(i+o)/n*T;E.push({x:r*Math.cos(t),z:r*Math.sin(t),y:2.9,m:"bellA",h:2.9,r:.6,g:g<2,ring:g,s:0,p:0});}
for(let i=0;i<3;i++){const a=i/3*T,b=a+T/6;E.push({x:1.05*Math.cos(a),z:1.05*Math.sin(a),y:75.5,m:"bellB",h:2.9,r:.65,g:true,ring:0,s:1,p:0},{x:2.95*Math.cos(b),z:2.95*Math.sin(b),y:76,m:"bellC",h:3.7,r:1.15,g:false,ring:1,s:1,p:0});}


return {M,E,AF,FF,TZ,ARM,RCS,NAMES,numMesh};})();
const KM = ['steel', 'tile', 'bell', 'truss', 'truss', 'steel', 'tile', 'dark', 'truss', 'pad', 'name'];
function shape(name) { // split one Space Z mesh into one piece per surface
  const m = mats(), d = RKT.M[name].d, by = {}, g = G();
  for (let i = 0; i < d.length; i += 12) (by[KM[d[i + 10]]] ??= []).push(i);
  for (const k in by) { if (k === 'name') by[k] = by[k].map((_, i, l) => l[i - i % 3 + [0, 2, 1][i % 3]]); const n = by[k].length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2); by[k].forEach((o, j) => { for (let e = 0; e < 3; e++) { P[j * 3 + e] = d[o + e]; N[j * 3 + e] = d[o + 3 + e]; } if (k === 'name') { T[j * 2] = d[o + 8]; T[j * 2 + 1] = 1 - d[o + 9]; return; } const s = k === 'tile' ? 1.4 : k === 'steel' ? 1.83 : 3; T[j * 2] = d[o + 8] / s; T[j * 2 + 1] = d[o + 9] / (k === 'tile' ? s * 1.732 : s); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.add(new THREE.Mesh(q, m[k])); }
  return g;
}
const flameMat = () => new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, p: { value: 1 }, vac: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `uniform float time,p,vac;varying float D;varying vec3 N,V;void main(){float u=-position.y;float a=atan(position.z,position.x);float r=mix(1.,1.+.7*u-1.5*u*u*u,1.-vac)*(1.+vac*u*9.);r*=1.+.08*sin(u*40.-time*30.)*(1.-u)+.05*sin(time*37.+u*13.);vec3 q=vec3(cos(a)*r,-u*(.92+.08*sin(time*29.)),sin(a)*r);D=u;N=normalize(normalMatrix*vec3(cos(a),0.,sin(a)));vec4 w=modelViewMatrix*vec4(q,1.);V=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
  fragmentShader: `precision highp float;uniform float time,p,vac;varying float D;varying vec3 N,V;void main(){float f=pow(abs(dot(normalize(N),V)),1.4);vec3 c=mix(vec3(1.,.86,.6),mix(vec3(1.,.42,.08),vec3(.45,.5,1.),vac),smoothstep(0.,.55,D));float d=.75+.25*sin(D*55.-time*40.);gl_FragColor=vec4(c*(1.-vac*.55),pow(1.-D,mix(1.3,2.2,vac))*f*p*d*mix(1.,.5,vac));}` });
function zShip(no, live) { // one ship: hull, ports, thrusters, names, number, flaps and engines
  const S = G(); for (const k of ['ship', 'ports', 'rcs', 'nameS', RKT.numMesh(no, 91)]) S.add(shape(k));
  for (const [k, t] of [['aftR', 0], ['aftL', Math.PI], ['foreR', Math.PI / 6], ['foreL', Math.PI * 5 / 6]]) { const f = shape(k); f.rotation.y = -t; S.add(f); }
  bells(S, true); S.puffs = [];
  if (live) { const c = new THREE.ConeGeometry(1, 1, 14, 1, true); c.translate(0, -.5, 0); const tex = cv(4, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); });
    for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ color: 0xcfe6ff, alphaMap: tex, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); p.visible = false; p.renderOrder = 6; S.add(p); S.puffs.push(p); } }
  return S;
}
function bells(g, ship) { bells.m ??= { bellA: shape('bellA'), bellB: shape('bellB'), bellC: shape('bellC') }; for (const e of RKT.E) if (!!e.s === ship) { const o = bells.m[e.m].clone(); o.position.set(e.x, e.y, e.z); g.add(o); } }
const down = new THREE.Vector3(0, -1, 0);
export function puff(S, a, th, tt) { // a: push in the ship's own directions. Jets blow the other way.
  let n = 0; const L = a.length(); if (L > 1e-6 && th > .004) for (const [y, t] of RKT.RCS) { const o = new THREE.Vector3(Math.cos(t), 0, Math.sin(t)), k = -o.dot(a) / L, up = a.y / L, p = Math.min(1, .15 + th);
    const jet = (d, w) => { const q = S.puffs[n++]; if (!q) return; q.visible = true; q.position.set(4.75 * Math.cos(t), y, 4.75 * Math.sin(t)); q.quaternion.setFromUnitVectors(down, d.normalize()); const l = (4 + 9 * w) * (.85 + .15 * Math.sin(tt * 37 + n)); q.scale.set(l * .16, l, l * .16); q.material.opacity = .25 + .4 * w; };
    if (k > .35) jet(o.clone(), p * k); if (Math.abs(up) > .35) jet(new THREE.Vector3(o.x * .25, -Math.sign(up), o.z * .25), p * Math.abs(up)); }
  for (; n < S.puffs.length; n++) S.puffs[n].visible = false;
}
export function spaceZ() {
  const B = G(), S = zShip(1), S2 = zShip(2, true), fb = [], fs = [];
  for (const k of ['booster', 'nameB', RKT.numMesh(1, 46)]) B.add(shape(k)); bells(B, false);
  const fin = shape('fin'); [0, Math.PI / 2, Math.PI].forEach(t => { const h = G(); h.position.y = 62.45; h.rotation.y = -t; const f = fin.clone(); f.position.x = 4.5; h.add(f); B.add(h); });
  const cone = new THREE.CylinderGeometry(1, 1, 1, 28, 26, true); cone.translate(0, -.5, 0);
  const flame = (r, x, y, z, par, list) => { const f = new THREE.Mesh(cone, flameMat()); f.position.set(x, y, z); f.scale.set(r, 1, r); f.r = r; f.visible = false; f.frustumCulled = false; f.renderOrder = 5; par.add(f); list.push(f); return f; };
  // flames are grouped by ring, the way the engines light
  flame(1.7, 0, .1, 0, B, fb); flame(3, 0, .05, 0, B, fb); flame(4.3, 0, 0, 0, B, fb);
  for (const e of RKT.E) if (e.s) flame(e.r, e.x, e.y - e.h, e.z, S, fs);
  const tower = G(), car = shape('carriage'), qd = shape('qd'), arms = [1, -1].map(s => { const a = shape('arm'); a.s = s; return a; }); tower.add(shape('tower'), car, qd, ...arms); qd.position.set(-4.4, 96, RKT.TZ + 6);
  tower.pose = (open, h, q) => { car.position.y = h; for (const a of arms) { a.position.set(a.s * 7.2, h, RKT.TZ + 7.6); a.rotation.y = a.s * (open - 4.4) * Math.PI / 180; } qd.rotation.y = -q * Math.PI / 180; };
  const lawn = new THREE.CircleGeometry(5200, 64); lawn.rotateX(-Math.PI / 2);
  const dirt = cv(512, 512, (g) => { // dry lake bed, cracked mud and pale dust
    const r = g.createRadialGradient(256, 256, 30, 256, 256, 256); r.addColorStop(0, 'rgba(206,182,146,1)'); r.addColorStop(.5, 'rgba(192,164,126,.95)'); r.addColorStop(1, 'rgba(170,140,108,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) { g.fillStyle = rn() < .5 ? 'rgba(236,220,190,.1)' : 'rgba(130,98,66,.09)'; const a = rn() * 6.3, d = rn() * 210; g.beginPath(); g.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 2 + rn() * 14, 1 + rn() * 4, rn() * 3, 0, 7); g.fill(); } });
  const mud = cv(256, 256, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,88,58,.5)'; g.lineWidth = 1.6; const p = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) p.push([(i % 8 * 32 + (i % 8 * 7 + j % 8 * 13) % 17 - 8) + (i === 8 ? 256 : 0), (j % 8 * 32 + (i % 8 * 11 + j % 8 * 5) % 19 - 9) + (j === 8 ? 256 : 0)]); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = p[i * 9 + j], b = p[(i + 1) * 9 + j], c = p[i * 9 + j + 1]; g.beginPath(); g.moveTo(...b); g.lineTo(...a); g.lineTo(...c); g.stroke(); } });
  mud.repeat.set(260, 260); mud.colorSpace = THREE.SRGBColorSpace; mud.anisotropy = 8;
  const field = new THREE.Mesh(lawn, new THREE.MeshLambertMaterial({ map: srgb(dirt), transparent: true, depthWrite: false })); field.position.y = -.4; field.renderOrder = -5; tower.add(field);
  const close = new THREE.CircleGeometry(700, 48); close.rotateX(-Math.PI / 2); const crack = new THREE.Mesh(close, new THREE.MeshBasicMaterial({ map: mud, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true })); crack.position.y = -.35; crack.renderOrder = -4; { const u = close.attributes.uv; mud.repeat.set(50, 50); } tower.add(crack);
  tower.children.forEach(c => c.traverse(o => { o.frustumCulled = false; }));
  return { B, S, S2, tower, fb, fs };
}
