/* PAJAMASTAN AVIONICS // models.js  ORANGE PHONE EDIT v2
   Builds the 3D airplane from the same surfaces the solver flies. Control surfaces hinge for real. */
import { surfaces, at } from './aero.js?v=4';
const TAU = Math.PI*2;
export function stripes(T, a, b, n = 8, w = .32) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0,0,256,8); g.fillStyle = b;
  for (let i = 0; i < n; i++) g.fillRect((i+.5-w/2)*256/n, 0, w*256/n, 8);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
/* ORANGE PHONE EDIT v3: the national wardrobe. name, colors, cloth */
export const SKINS = [['Factory',null,''],['Flannel',['#f6e3cf','#c1272d','#1d2b45'],'plaid'],['Polka nap',['#fff6dd','#2a9d8f','#e4572e'],'dots'],['Starry onesie',['#dcecfa','#24508c','#f2a900'],'stars'],['Candy cane',['#ffffff','#d7263d','#2a7d5f'],'diag'],['Long johns',['#d9432f','#b32f20','#fff6dd'],'waffle'],['Hospital gown',['#e6f4f1','#5aa7a0','#3a86c8'],'tiny'],['Zebra',['#ffffff','#2a3242','#e4572e'],'zebra']];
export function cloth(T, a, b, c, k) {
  const cv = document.createElement('canvas'), W = cv.width = 256, H = cv.height = 128, g = cv.getContext('2d'); g.fillStyle = a; g.fillRect(0,0,W,H); g.fillStyle = b;
  const dot = (x,y,r) => { g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }, star = (x,y,r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i%2 ? r*.42 : r, n = i*Math.PI/5; g.lineTo(x+Math.sin(n)*q,y-Math.cos(n)*q); } g.fill(); };
  if (k === 'plaid') { g.globalAlpha = .55; for (let x = 0; x < W; x += 64) g.fillRect(x,0,30,H); for (let y = 0; y < H; y += 64) g.fillRect(0,y,W,30); g.globalAlpha = .8; g.fillStyle = c; for (let x = 44; x < W; x += 64) g.fillRect(x,0,5,H); for (let y = 44; y < H; y += 64) g.fillRect(0,y,W,5); }
  if (k === 'dots') for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) dot(16+i*64+(j%2)*32, 16+j*32, 11);
  if (k === 'tiny') for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) dot(8+i*32+(j%2)*16, 8+j*16, 3.6);
  if (k === 'stars') for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i+j)%3 ? b : c; star(28+i*64+(j%2)*28, 22+j*42, (i+j)%2 ? 17 : 11); }
  if (k === 'diag') for (let x = -128; x < W; x += 64) { g.beginPath(); g.moveTo(x,H); g.lineTo(x+30,H); g.lineTo(x+158,0); g.lineTo(x+128,0); g.fill(); }
  if (k === 'waffle') { for (let x = 0; x < W; x += 16) g.fillRect(x,0,4,H); for (let y = 0; y < H; y += 16) g.fillRect(0,y,W,4); }
  if (k === 'zebra') for (let i = 0; i < 8; i++) { g.beginPath(); for (let y = 0; y <= H; y += 8) g.lineTo(i*32+7*Math.sin(y*.0982+i)-(5+3*Math.sin(y*.0491*2+i*2)),y); for (let y = H; y >= 0; y -= 8) g.lineTo(i*32+12+7*Math.sin(y*.0982+i)+3*Math.cos(y*.0982+i),y); g.fill(); }
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function prof(f, x) {
  const { m, p, t } = f, yt = 5*t*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x*x*x-.1036*x*x*x*x);
  const yc = m ? (x < p ? m/(p*p)*(2*p*x-x*x) : m/((1-p)*(1-p))*(1-2*p+2*p*x-x*x)) : 0; return [yc, Math.max(yt, .0035)];
}
/* loft a piece of a wing between two span stations and two chord fractions, optionally relative to a hinge */
function piece(T, M, s, side, e0, e1, x0, x1, org) {
  const K = 12, pos = [], uv = [], ix = [], Q = 3;
  const pt = (e, x, up) => {
    const a = at(s, side, e), [yc, yt] = prof(s.foil, x), th = -(s.inc + s.twist*e), dx = (x-.25)*a.c, h = (yc + (up ? yt : -yt))*a.c;
    const xs = a.x + dx*Math.cos(th) + h*Math.sin(th)*0, dn = dx*Math.sin(th) + h;
    const b = s.vertical ? M.toBody(xs, a.y, a.z + dn) : M.toBody(xs, a.y + dn*Math.cos(s.dih), a.z - side*dn*Math.sin(s.dih));
    return [b[0]-org[0], b[1]-org[1], b[2]-org[2]];
  };
  const loop = []; for (let k = 0; k <= K; k++) { const u = (1-Math.cos(Math.PI*k/K))/2; loop.push([x1+(x0-x1)*u, 1]); } for (let k = 1; k <= K; k++) { const u = (1-Math.cos(Math.PI*k/K))/2; loop.push([x0+(x1-x0)*u, 0]); }
  const n = loop.length, flip = (side < 0) !== !!s.vertical;
  for (let j = 0; j <= Q; j++) { const e = e0+(e1-e0)*j/Q; for (const [x, up] of loop) { pos.push(...pt(e, x, up)); uv.push(e*s.semi*(s.vertical?3:1.9), x); } }
  for (let j = 0; j < Q; j++) for (let k = 0; k < n; k++) { const k2 = (k+1)%n, a = j*n+k, b = j*n+k2, c = a+n, d = b+n; flip ? ix.push(a,c,b,b,c,d) : ix.push(a,b,c,b,d,c); }
  for (const [j, f] of [[0, flip],[Q, !flip]]) { const o = pos.length/3; for (const [x, up] of loop) { const e = e0+(e1-e0)*j/Q; pos.push(...pt(e, x, up)); uv.push(e*s.semi*1.9, x); } for (let k = 1; k < n-1; k++) f ? ix.push(o,o+k,o+k+1) : ix.push(o,o+k+1,o+k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function hinge(M, s, side, e, x) { const a = at(s, side, e), dn = -Math.sin(-(s.inc+s.twist*e))*0; const xs = a.x+(x-.25)*a.c, th = -(s.inc+s.twist*e), d = (x-.25)*a.c*Math.sin(th); return s.vertical ? M.toBody(xs, a.y, a.z) : M.toBody(xs, a.y+d*Math.cos(s.dih), a.z-side*d*Math.sin(s.dih)); }
/* fuselage sections: station 0..1, half width, half height, center height (in radii) */
const BODY = {
  box:[[0,.45,.45,0],[.03,.72,.7,0],[.2,.85,.9,.05],[.27,.9,1.28,.22],[.48,.9,1.28,.22],[.58,.8,.95,.1],[.8,.5,.58,.12],[1,.16,.34,.18]],
  round:[[0,.42,.42,0],[.03,.8,.8,0],[.14,1,1,0],[.32,1,1.08,.05],[.5,.92,1.05,.06],[.75,.55,.68,.1],[1,.1,.24,.2]],
  glider:[[0,.1,.1,-.1],[.05,.62,.62,-.05],[.16,.98,1,0],[.32,.95,1.05,.02],[.46,.5,.6,.12],[.6,.32,.34,.2],[1,.2,.22,.3]],
  jet:[[0,.03,.03,-.1],[.08,.42,.42,-.05],[.22,.8,.85,0],[.4,1,1,0],[.7,.96,.96,0],[.9,.8,.8,.05],[1,.66,.66,.05]],
  pod:[[0,.15,.15,0],[.08,.75,.7,.1],[.3,1,1.05,.2],[.6,.9,.9,.2],[.9,.55,.55,.1],[1,.4,.4,0]],
  canard:[[0,.05,.05,-.1],[.08,.45,.42,-.05],[.3,.85,.9,0],[.55,1,1.05,.05],[.85,.9,.9,.05],[1,.45,.45,0]]
};
export function hull(sp, t) { const B = BODY[sp.body]; let k = 0; while (k < B.length-2 && B[k+1][0] < t) k++; const a = B[k], b = B[k+1], u = Math.max(0, Math.min(1, (t-a[0])/(b[0]-a[0]))), s = u*u*(3-2*u); return [1,2,3].map(i => (a[i]+(b[i]-a[i])*s)*sp.r); }
function fuselage(T, M) {
  const sp = M.sp, R = 18, N = 30, pos = [], uv = [], ix = [], sq = sp.body === 'box' ? .55 : .95;
  for (let j = 0; j <= N; j++) { const t = (j/N)**1.25, [w,h,c] = hull(sp, t); for (let i = 0; i <= R; i++) { const a = i/R*TAU, ca = Math.cos(a), sa = Math.sin(a); pos.push(...M.toBody(t*sp.len, c + h*Math.sign(sa)*Math.abs(sa)**sq, w*Math.sign(ca)*Math.abs(ca)**sq)); uv.push(t*2.2, i/R); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < R; i++) { const a = j*(R+1)+i, b = a+1, c = a+R+1, d = c+1; ix.push(a,b,c,b,d,c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function makeModel(T, M, ghost) {
  const sp = M.sp, G = new T.Group(), [base, alt, trim] = sp.paint, parts = { move:[], tip:[], spin:null };
  const mat = (o) => ghost || new T.MeshStandardMaterial({ roughness:.42, metalness:.03, side:T.DoubleSide, ...o });
  const skin = mat({ map:sp.cloth ? cloth(T, base, alt, trim, sp.cloth) : stripes(T, base, alt, 5, .36) }), solid = mat({ color:trim }), plain = mat({ color:base }), dark = mat({ color:'#2a3242', roughness:.7 }), body = mat({ map:sp.cloth ? cloth(T, base, alt, trim, sp.cloth) : stripes(T, base, alt, 9, .1) });
  const add = (g, m, p = G) => { const o = new T.Mesh(g, m); o.castShadow = !ghost; o.receiveShadow = !ghost; p.add(o); return o; };
  for (const s of surfaces(sp)) for (const side of (s.both ? [-1,1] : [1])) {
    const cuts = [...new Set([0, ...s.ctrl.flatMap(c => [c[1], c[2]]), ...(s.id === 'wing' ? [.625] : []), 1])].sort((a,b) => a-b), hx = s.kind === 'wing' ? .76 : .62;
    for (let k = 0; k < cuts.length-1; k++) {
      const [e0, e1] = [cuts[k], cuts[k+1]], em = (e0+e1)/2, c = s.ctrl.find(c => em > c[1] && em < c[2]), tip = s.id === 'wing' && side < 0 && em > .625;
      const m = add(piece(T, M, s, side, e0, e1, 0, c ? hx : 1, [0,0,0]), s.kind === 'fin' ? solid : skin); if (tip) parts.tip.push(m);
      if (c) { const h0 = hinge(M, s, side, e0, hx), h1 = hinge(M, s, side, e1, hx), P = new T.Group(); P.position.set(...h0);
        const ax = new T.Vector3(h1[0]-h0[0], h1[1]-h0[1], h1[2]-h0[2]).normalize(); if (!s.vertical && side < 0) ax.negate();
        add(piece(T, M, s, side, e0+.004, e1-.004, hx+.008, 1, h0), s.kind === 'fin' ? skin : solid, P); G.add(P); if (tip) parts.tip.push(P);
        const w = { a:0, e:0, r:0, f:0 }; if (c[0] === 'ail') w.a = -side; if (c[0] === 'flap') w.f = 1; if (c[0] === 'elev') w.e = s.canard ? 1 : -1; if (c[0] === 'rud') w.r = 1; if (c[0] === 'elevon') { w.a = -side; w.e = -1; }
        parts.move.push({ P, ax, w }); }
    }
  }
  add(fuselage(T, M), sp.cloth || sp.body === 'jet' || sp.body === 'round' ? body : plain);
  const L = sp.len, r = sp.r, B = (t, y, z = 0) => new T.Vector3(...M.toBody(t*L, y*r, z*r));
  /* canopy and the pilot, who came dressed for it */
  const ct = { box:.36, round:.42, glider:.2, jet:.27, pod:.4, canard:.32 }[sp.body], [hw, hh, hc] = hull(sp, ct), top = hc+hh;
  if (sp.body !== 'box') {
    const can = add(new T.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI/2), ghost || new T.MeshPhysicalMaterial({ color:'#a9d6ea', transparent:true, opacity:.42, roughness:.08, metalness:0 })); can.position.set(M.xcg-ct*L, top-.016-M.ycg, 0); can.scale.set(r*2, r*.95, r*.62); can.castShadow = false;
    const pil = new T.Group(); pil.position.set(M.xcg-ct*L, top+.0-M.ycg, 0); G.add(pil); const q = r*.34;
    add(new T.SphereGeometry(q, 14, 10), mat({ color:'#e9b98d' }), pil).position.y = q*.6; const cap = add(new T.ConeGeometry(q*.98, q*1.7, 14), mat({ map:stripes(T, '#ffffff', sp.cloth === 'waffle' ? '#d9432f' : alt, 4, .5) }), pil); cap.position.set(-q*.45, q*1.65, 0); cap.rotation.z = .75; add(new T.SphereGeometry(q*.27, 8, 6), mat({ color:'#ffffff' }), pil).position.set(-q*1.15, q*2.2, 0); parts.pilot = pil;
  } else { const win = add(new T.BoxGeometry(L*.17, r*.62, r*1.84), ghost || mat({ color:'#86bdd4', roughness:.12 })); win.position.copy(B(.37, .95)); }
  /* power */
  if (!sp.jet) {
    const P = new T.Group(); P.position.set(...M.prop); G.add(P); const sg = new T.ConeGeometry(r*.42, r*(sp.engine === 'turboprop' ? 1.5 : sp.engine === 'piston' ? .6 : .9), 16); sg.rotateZ(sp.pusher ? Math.PI/2 : -Math.PI/2); add(sg, solid, P);
    const nb = sp.blades || 2; for (let k = 0; k < nb; k++) { const g = new T.BoxGeometry(.006, sp.propR, nb > 2 ? .02 : .026); g.translate(0, sp.propR/2, 0); g.rotateY(.5); g.rotateX(k*TAU/nb); add(g, dark, P); }
    const disc = add(new T.CircleGeometry(sp.propR, 36), ghost || new T.MeshBasicMaterial({ color:'#5b6576', transparent:true, opacity:0, side:T.DoubleSide, depthWrite:false }), P); disc.rotation.y = Math.PI/2; disc.castShadow = false; parts.spin = P; parts.disc = disc;
  } else { for (const z of [-1,1]) { const i = add(new T.CylinderGeometry(r*.5, r*.56, L*.28, 18), solid); i.rotation.z = Math.PI/2; i.scale.z = .62; i.position.copy(B(.42, 0, z*1.05)); const m = add(new T.CircleGeometry(r*.44, 18), dark); m.rotation.y = Math.PI/2; m.scale.x = .62; m.position.copy(B(.42, 0, z*1.05)); m.position.x += L*.141; } const nr = sp.engine === 'turbofan' ? .78 : sp.engine === 'turbojet' ? .5 : .6, n = add(new T.CylinderGeometry(r*nr, r*nr, .02, 20), dark); n.rotation.z = Math.PI/2; n.position.copy(B(.995, .05)); }
  if (sp.second) for (const z of [-1,1]) for (const x of [.2,.72]) { const h = -sp.second.dy, y0 = sp.wingY-M.ycg, dx = M.xcg-sp.wingX-x*sp.chord, st = add(new T.CylinderGeometry(.004, .004, Math.hypot(h, sp.second.dx), 6), solid); st.position.set(dx-sp.second.dx/2, y0-h/2+.02, z*sp.span*.36); st.rotation.z = -Math.atan2(sp.second.dx, h); }
  if (sp.wingY > r*1.2 && !sp.second || sp.second) for (const z of [-1,1]) for (const x of [.2,.7]) { const s = add(new T.CylinderGeometry(.004,.004,sp.wingY*.7,6), dark); s.position.copy(new T.Vector3(M.xcg-sp.wingX-x*sp.chord, sp.wingY*.66-M.ycg, z*r*.5)); }
  /* wheels */
  const wr = .028; const leg = (p) => { const y1 = -M.ycg - r*.3, h = Math.max(.02, y1-p[1]-wr), l = add(new T.CylinderGeometry(.0045,.0045,Math.hypot(h,p[2]*.6),6), dark); l.position.set(p[0], (y1+p[1]+wr)/2, p[2]*.7); l.rotation.x = -Math.atan2(p[2]*.6, h); const w = add(new T.CylinderGeometry(wr,wr,.018,16), dark); w.rotation.x = Math.PI/2; w.position.set(p[0], p[1]+wr, p[2]); const k = add(new T.CylinderGeometry(wr*.45,wr*.45,.02,12), solid); k.rotation.x = Math.PI/2; k.position.copy(w.position); };
  leg(M.main); leg([M.main[0],M.main[1],-M.main[2]]); leg(M.nose);
  G.userData = parts; return G;
}
export function pose(T, G, u, rpm, dt, tipGone) {
  const p = G.userData; for (const m of p.move) m.P.quaternion.setFromAxisAngle(m.ax, Math.max(-.7, Math.min(.7, u.a*m.w.a+u.e*m.w.e+u.r*m.w.r+u.f*m.w.f)));
  if (p.spin) { p.spin.rotation.x += dt*(rpm > .02 ? 6+rpm*70 : 0); p.disc.material.opacity !== undefined && !p.ghost && (p.disc.material.opacity = Math.min(.3, rpm*.45)); }
  for (const t of p.tip) t.visible = !tipGone; if (p.pilot) p.pilot.rotation.x = -u.a*.8;
}
export function dispose(G) { G.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); G.removeFromParent(); }
