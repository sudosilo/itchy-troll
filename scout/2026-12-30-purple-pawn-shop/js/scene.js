// PURPLE PHONE EDIT
// The 3D shop, the customers, and the turntable used for looking at one model.
import * as T from '../lib/three.module.min.js';

const canvas = document.getElementById('gl'), stage = document.getElementById('stage');
const R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .8, flatShading: true, ...o });
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, flatShading: true });

// Print space is Z up with the front at minus Y. Shop space is Y up with the front at plus Z.
export function geometry(b) {
  const n = b.tris, p = new Float32Array(n * 9), c = new Float32Array(n * 9), k = new T.Color();
  for (let i = 0; i < n * 3; i++) { p[i * 3] = b.pos[i * 3]; p[i * 3 + 1] = b.pos[i * 3 + 2]; p[i * 3 + 2] = -b.pos[i * 3 + 1]; }
  for (let t = 0; t < n; t++) { k.setRGB(b.col[t * 3] / 255, b.col[t * 3 + 1] / 255, b.col[t * 3 + 2] / 255, T.SRGBColorSpace); for (let v = 0; v < 3; v++) k.toArray(c, t * 9 + v * 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.computeVertexNormals(); return g;
}
// A mesh sitting on the floor, scaled so its longest side is `fit`.
export function prop(g, up, fit) {
  const m = new T.Mesh(g, paint); m.castShadow = true; if (up) m.rotation.x = Math.PI / 2;
  const o = new T.Group(), inner = new T.Group(); inner.add(m); o.add(inner); m.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(m), s = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3());
  m.position.sub(new T.Vector3(mid.x, b.min.y, mid.z)); const k = fit / Math.max(s.x, s.y, s.z); inner.scale.setScalar(k);
  o.userData.h = s.y * k; return o;
}

/* shop */
const shop = new T.Scene(); shop.background = new T.Color('#a9dccd');
const cam = new T.PerspectiveCamera(36, 1, .1, 60);
function lights(s) {
  s.add(new T.HemisphereLight('#ffffff', '#d9b48a', 1.9));
  const d = new T.DirectionalLight('#fff3dc', 2.3); d.position.set(-3, 9, 7); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, { left: -6, right: 6, top: 7, bottom: -4 }); d.shadow.bias = -.0006; d.shadow.normalBias = .03; s.add(d);
}
lights(shop);
const put = (w, h, d, x, y, z, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.receiveShadow = true; shop.add(m); return m; };
put(16, 10, .2, 0, 4, -1.9, '#8fcfc0');
put(16, .2, 9, 0, -.1, 1.5, '#e9c88f');
for (let i = -7; i <= 7; i++) put(.05, 5.2, .04, i * .8, 4.3, -1.78, '#7fc2b2');
put(16, .16, .12, 0, 1.55, -1.76, '#fff1d0');
const top = put(9, .14, 1.3, 0, 1.0, 2.2, '#fff1d0'); top.castShadow = true;
put(9, 1.1, 1.1, 0, .4, 2.2, '#d8412f');
for (let i = -4; i <= 4; i++) put(.7, .6, .06, i * .95, .45, 2.77, '#b93324');
const mark = new T.Mesh(new T.CylinderGeometry(.62, .62, .04, 40), mat('#7440b8')); mark.position.set(.75, 1.09, 2.1); mark.receiveShadow = true; shop.add(mark);
// three hanging balls, the old sign of the trade
[[-.32, 0], [.32, 0], [0, -.42]].forEach(([x, y]) => { const b = new T.Mesh(new T.SphereGeometry(.24, 20, 14), mat('#f0b429', { metalness: .35, roughness: .35, flatShading: false })); b.scale.setScalar(.72); b.position.set(2.1 + x * .72, 1.86 + y * .72, -.8); shop.add(b); });
put(.8, .06, .06, 2.1, 2.08, -.8, '#33213d'); put(.05, .28, .05, 2.1, 2.22, -.8, '#33213d');

const COLS = 5, GAP = 1.12, shelfGroup = new T.Group(); shop.add(shelfGroup);
const slotPos = i => new T.Vector3((i % COLS - 2) * GAP, 2.42 + Math.floor(i / COLS) * 1.12, -1.32);
const shelfItems = []; let rows = 2;
export function setShelves(slots, stock, geo) {
  shelfGroup.clear(); shelfItems.length = 0; rows = Math.max(2, slots / COLS); fit();
  for (let r = 0; r < slots / COLS; r++) {
    const b = new T.Mesh(new T.BoxGeometry(COLS * GAP + .1, .09, .92), mat('#b9713c')); b.position.set(0, 2.37 + r * 1.12, -1.32); b.receiveShadow = b.castShadow = true; shelfGroup.add(b);
  }
  stock.forEach((it, i) => {
    if (i >= slots) return; const g = geo(it.id); if (!g) return;
    const o = prop(g.g, g.up, .86); o.position.copy(slotPos(i)); o.rotation.y = -.35 + (i % 3) * .2; o.userData.uid = it.uid;
    const hit = new T.Mesh(new T.BoxGeometry(1, 1, .8), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .45; hit.userData.uid = it.uid; o.add(hit);
    shelfGroup.add(o); shelfItems.push(hit);
  });
}

/* counter item */
let counter = null;
export function setCounter(g) {
  if (counter) shop.remove(counter); counter = null; if (!g) return;
  counter = prop(g.g, g.up, 1.12); counter.position.set(.75, 1.11, 2.1); counter.userData.t = 0; shop.add(counter);
}

/* customers */
const pick = a => a[Math.random() * a.length | 0];
const SKIN = ['#f6cfae', '#e2a878', '#b87a4b', '#8a5433', '#5c3824'], CLOTH = [['red', '#d8412f'], ['yellow', '#f3bd3a'], ['blue', '#3a78c9'], ['green', '#4c9a4a'], ['pink', '#ee86a2'], ['orange', '#ee7d31'], ['purple', '#8a55cf']], HAIR = ['#33213d', '#6e4128', '#c98a3a', '#e8e2d8', '#a83f2c'];
let guest = null, goal = null, arrive = null;
export function makeGuest() {
  if (guest) shop.remove(guest);
  const g = guest = new T.Group(), skin = mat(pick(SKIN)), coat = pick(CLOTH), hatC = pick(CLOTH), hair = mat(pick(HAIR)), eye = mat('#33213d');
  const add = (geo, m, x, y, z, s) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); if (s) o.scale.set(...s); o.castShadow = true; g.add(o); return o; };
  const w = .85 + Math.random() * .35;
  add(new T.CapsuleGeometry(.5, .75, 5, 14), mat(coat[1]), 0, 1.05, 0, [w, 1, .75]);
  add(new T.SphereGeometry(.42, 20, 14), skin, 0, 2.12, 0);
  add(new T.SphereGeometry(.09, 10, 8), skin, 0, 2.08, .42);
  const eyes = [-.15, .15].map(x => add(new T.SphereGeometry(.05, 10, 8), eye, x, 2.2, .37));
  const mouth = add(new T.TorusGeometry(.12, .025, 6, 12, Math.PI), eye, 0, 1.98, .38); mouth.rotation.z = Math.PI;
  const arms = [-1, 1].map(s => { const a = add(new T.CapsuleGeometry(.13, .6, 4, 8), mat(coat[1]), s * .55 * w, 1.15, .22); a.rotation.x = -1.0; add(new T.SphereGeometry(.14, 10, 8), skin, s * .55 * w, .98, .6); return a; });
  let look = pick(['cap', 'tall', 'bun', 'curls', 'beard', 'wide']), who;
  const top = mat(hatC[1]);
  if (look === 'cap') { add(new T.SphereGeometry(.44, 18, 10, 0, 7, 0, 1.45), top, 0, 2.2, 0); add(new T.CylinderGeometry(.3, .3, .05, 18), top, 0, 2.27, .32); who = hatC[0] + ' cap'; }
  if (look === 'tall') { add(new T.CylinderGeometry(.32, .34, .5, 18), top, 0, 2.68, 0); add(new T.CylinderGeometry(.55, .55, .05, 22), top, 0, 2.43, 0); who = 'tall ' + hatC[0] + ' hat'; }
  if (look === 'wide') { add(new T.ConeGeometry(.36, .35, 18), top, 0, 2.62, 0); add(new T.CylinderGeometry(.75, .75, .05, 24), top, 0, 2.43, 0); who = 'wide ' + hatC[0] + ' hat'; }
  if (look === 'bun') { add(new T.SphereGeometry(.45, 18, 12, 0, 7, 0, 1.4), hair, 0, 2.17, -.04); add(new T.SphereGeometry(.2, 12, 10), hair, 0, 2.68, -.05); who = 'hair bun'; }
  if (look === 'curls') { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .1 + i * .022; add(new T.SphereGeometry(.17, 9, 7), hair, Math.cos(a) * r, 2.58 - i * .022, Math.sin(a) * r - .08); } who = 'big curls'; }
  if (look === 'beard') { add(new T.SphereGeometry(.37, 14, 10), hair, 0, 1.87, .14, [1, .85, .8]); add(new T.SphereGeometry(.44, 18, 10, 0, 7, 0, 1.2), hair, 0, 2.18, -.03); who = 'big beard'; mouth.position.z = .47; }
  g.position.set(-4.6, 0, .55); g.userData = { t: Math.random() * 9, mouth, eyes, arms }; shop.add(g);
  return who[0].toUpperCase() + who.slice(1);
}
export const guestIn = () => new Promise(r => { goal = -1.15; arrive = r; mood(1); });
export const guestOut = () => new Promise(r => { if (!guest) return r(); goal = 4.8; arrive = r; });
export function mood(ok) { if (guest) { const m = guest.userData.mouth; m.rotation.z = ok ? Math.PI : 0; m.position.y = ok ? 1.98 : 1.9; } }

/* turntable */
const table = new T.Scene(); table.background = new T.Color('#ddd0ee'); lights(table);
const tcam = new T.PerspectiveCamera(32, 1, .1, 60);
const disc = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, .1, 60), mat('#fff8ea')); disc.position.y = -.05; disc.receiveShadow = true; table.add(disc);
const spin = new T.Group(); table.add(spin); let yaw = .5, tilt = .32, held = false, turning = true, zoom = 1, viewH = 1;
let mode = 'shop';
const drop = o => { spin.remove(o); };
export function view(g, up, { keep = false, still = false } = {}) {
  [...spin.children].forEach(drop); mode = 'view'; turning = !still; if (!keep) { yaw = .5; tilt = .32; zoom = 1; }
  if (g) { const o = prop(g, up, 2); spin.add(o); viewH = o.userData.h; }
}
export function showShop() { mode = 'shop'; }
function snapView() { spin.rotation.y = yaw; const d = (tcam.aspect < 1 ? 6 / tcam.aspect : 6) * zoom; tcam.position.set(0, viewH / 2 + Math.sin(tilt) * d, Math.cos(tilt) * d); tcam.lookAt(0, viewH / 2 - .05, 0); }

const thumbs = new Map();
export function thumb(id, g, up) {
  if (thumbs.has(id)) return thumbs.get(id);
  const old = { m: mode, k: [...spin.children], yaw, tilt, zoom, viewH, a: tcam.aspect, bg: table.background }, size = R.getSize(new T.Vector2()), pr = R.getPixelRatio();
  R.setPixelRatio(1); R.setSize(168, 168, false); disc.visible = false; table.background = new T.Color('#eaf5f0');
  view(g, up); yaw = .5; tilt = .3; zoom = .92; tcam.aspect = 1; tcam.updateProjectionMatrix(); snapView(); R.render(table, tcam);
  const url = canvas.toDataURL('image/png'); thumbs.set(id, url);
  [...spin.children].forEach(drop); old.k.forEach(o => spin.add(o)); ({ yaw, tilt, zoom, viewH } = old); mode = old.m; table.background = old.bg; disc.visible = true;
  tcam.aspect = old.a; tcam.updateProjectionMatrix(); R.setPixelRatio(pr); R.setSize(size.x, size.y, false); return url;
}
export const dropThumb = id => thumbs.delete(id);

/* touch */
let onPick = () => { }; export const picked = f => onPick = f;
const ptr = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; held = true; try { canvas.setPointerCapture(e.pointerId); } catch { } });
canvas.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (mode !== 'view') return;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = Math.min(2, Math.max(.35, zoom * pinch / d)); pinch = d; return; }
  yaw += dx * .01; tilt = Math.min(1.4, Math.max(-.5, tilt + dy * .008));
});
const lift = e => { ptr.delete(e.pointerId); pinch = 0; held = ptr.size > 0; };
canvas.addEventListener('pointerup', e => {
  lift(e); if (moved > 8 || mode !== 'shop') return;
  const b = canvas.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const h = ray.intersectObjects(shelfItems)[0]; if (h) onPick(h.object.userData.uid);
});
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { if (mode === 'view') { zoom = Math.min(2, Math.max(.35, zoom * (e.deltaY > 0 ? 1.08 : .93))); e.preventDefault(); } }, { passive: false });

function fit() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false);
  cam.aspect = tcam.aspect = w / h; const f = Math.tan(18 * Math.PI / 180);
  // frame from just under the counter edge to the top of the highest shelf row
  const lo = -.3, hi = 2.6 + rows * 1.12 + (h < 330 ? .25 : .1), tall = (hi - lo) / 2 / f, wide = 5.9 / 2 / f / cam.aspect, mid = (lo + hi) / 2;
  const dist = Math.max(tall, wide) - .9; cam.position.set(0, mid + .75, dist); cam.lookAt(0, mid - .12, -1.3); cam.updateProjectionMatrix(); tcam.updateProjectionMatrix();
}
new ResizeObserver(fit).observe(stage);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (guest) {
    const u = guest.userData; u.t += dt;
    if (goal !== null) {
      const dx = goal - guest.position.x, s = 4.6 * dt;
      if (Math.abs(dx) <= s) { guest.position.x = goal; goal = null; guest.rotation.y = .12; guest.position.y = 0; const f = arrive; arrive = null; f && f(); }
      else { guest.position.x += Math.sign(dx) * s; guest.rotation.y = Math.sign(dx) * .9; guest.position.y = calm ? 0 : Math.abs(Math.sin(u.t * 9)) * .09; }
    } else if (!calm) guest.position.y = Math.sin(u.t * 2) * .02;
    const blink = u.t % 3.4 < .12 ? .1 : 1; u.eyes.forEach(e => e.scale.y = blink);
  }
  if (counter && !calm) { counter.userData.t += dt; counter.rotation.y = -.4 + counter.userData.t * .7; }
  if (mode === 'view') { if (turning && !held && !calm) yaw += dt * .5; snapView(); R.render(table, tcam); } else R.render(shop, cam);
}
requestAnimationFrame(frame);
