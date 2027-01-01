/* PAJAMASTAN AVIONICS // aero.js
   ORANGE PHONE EDIT v2
   One nonlinear lifting line solver runs the hangar numbers, the 3D tunnel and the flight model.
   Body axes: x forward, y up, z right. Origin at the center of gravity. SI units inside. */
export const RHO0 = 1.225, G = 9.81, D2R = Math.PI / 180;
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- airframes: all lengths meters, xs measured aft from the nose ---------- */
export const FRAMES = [
  { id:'snoozer', name:'Snoozer 40', kind:'High wing trainer', say:'Forgives everything. Remembers nothing.',
    span:1.5, chord:.25, taper:1, sweep:0, dihedral:4, twist:-1, camber:2, pos:4, thick:13,
    wingX:.27, wingY:.085, inc:2, len:1.12, tailX:.93, tailSpan:.54, tailChord:.15, tailY:.02, finH:.2, finC:.17,
    mass:1.45, sm:15, thrust:11, vp:27, propR:.14, body:'box', r:.062, paint:['#f7f2e6','#e4572e','#1f6f8b'] },
  { id:'pillow', name:'Pillow Fight', kind:'3D aerobat', say:'Hangs on its propeller out of spite.',
    span:1.2, chord:.3, taper:.62, sweep:2, dihedral:0, twist:0, camber:0, pos:4, thick:14,
    wingX:.3, wingY:0, inc:0, len:1.18, tailX:.95, tailSpan:.54, tailChord:.2, tailY:.01, finH:.25, finC:.22,
    mass:1.15, sm:7, thrust:21, vp:27, propR:.17, body:'round', r:.06, throwK:1.45, paint:['#ffffff','#f2a900','#d7263d'] },
  { id:'terror', name:'Night Terror', kind:'Low wing warbird', say:'Lands hot. Apologizes to no one.',
    span:1.55, chord:.31, taper:.5, sweep:2, dihedral:5, twist:-2, camber:2, pos:4, thick:14,
    wingX:.32, wingY:-.055, inc:1.5, len:1.26, tailX:1.05, tailSpan:.55, tailChord:.16, tailY:.03, finH:.21, finC:.2,
    mass:2.6, sm:11, thrust:27, vp:42, propR:.18, body:'round', r:.08, paint:['#cfd8c8','#5b7f5a','#e4572e'] },
  { id:'bunk', name:'Bunk Bed', kind:'Biplane', say:'Two wings, because one of them called top.',
    span:1.1, chord:.21, taper:1, sweep:0, dihedral:2, twist:0, camber:1, pos:4, thick:12, second:{ dy:-.23, dx:.05 },
    wingX:.25, wingY:.13, inc:1, len:1.0, tailX:.83, tailSpan:.44, tailChord:.15, tailY:.01, finH:.19, finC:.18,
    mass:1.5, sm:11, thrust:18, vp:29, propR:.15, body:'round', r:.065, paint:['#fff6dd','#c1272d','#22577a'] },
  { id:'walker', name:'Sleepwalker', kind:'Motor glider', say:'Leaves the house at night and will not come down.',
    span:2.7, chord:.2, taper:.55, sweep:1, dihedral:5, twist:-1.5, camber:4, pos:4, thick:10,
    wingX:.36, wingY:.05, inc:1.5, len:1.3, tailX:1.14, tailSpan:.52, tailChord:.1, tailY:.05, finH:.2, finC:.15,
    mass:1.25, sm:12, thrust:8, vp:23, propR:.14, body:'glider', r:.045, paint:['#ffffff','#3a86c8','#f2a900'] },
  { id:'blanket', name:'Weighted Blanket', kind:'Flying wing', say:'No tail. No fuselage. No witnesses.',
    span:1.35, chord:.31, taper:.5, sweep:26, dihedral:1, twist:-4, camber:1, pos:3, thick:11, wingOnly:true,
    wingX:.05, wingY:0, inc:2, len:.5, finH:.16, finC:.17,
    mass:.95, sm:8, thrust:11, vp:34, propR:.11, body:'pod', r:.05, pusher:true, paint:['#ffe9d6','#e4572e','#1d2b45'] },
  { id:'redeye', name:'Red Eye', kind:'Ducted fan jet', say:'Arrives before its luggage.',
    span:1.05, chord:.32, taper:.45, sweep:28, dihedral:0, twist:-1.5, camber:1, pos:4, thick:10,
    wingX:.5, wingY:.0, inc:1, len:1.32, tailX:1.12, tailSpan:.5, tailChord:.17, tailY:.02, finH:.22, finC:.23, tailSweep:28,
    mass:2.0, sm:10, thrust:21, vp:66, propR:.05, body:'jet', r:.075, jet:true, engine:'edf', paint:['#eef3f7','#d7263d','#1d2b45'] },
  { id:'wrong', name:'Wrong Side', kind:'Canard pusher', say:'Got out of bed backwards and committed to it.',
    span:1.45, chord:.27, taper:.6, sweep:18, dihedral:1, twist:-1, camber:2, pos:4, thick:12, canard:true,
    wingX:.68, wingY:.02, inc:1, len:1.1, tailX:.1, tailSpan:.5, tailChord:.12, tailY:-.01, finH:.22, finC:.18,
    mass:1.5, sm:13, thrust:15, vp:33, propR:.13, body:'canard', r:.058, pusher:true, paint:['#f7f2e6','#2a9d8f','#f2a900'] },
  /* ORANGE PHONE EDIT v4: airframes built around the engines. Numbers are for the airplane's own engine. */
  { id:'bedtime', name:'Bedtime Story', kind:'Utility hauler', say:'Carries everything. Lands wherever it is told.',
    span:1.9, chord:.3, taper:.8, sweep:0, dihedral:3, twist:-1, camber:3, pos:4, thick:13,
    wingX:.34, wingY:.09, inc:2, len:1.35, tailX:1.12, tailSpan:.62, tailChord:.19, tailY:.03, finH:.26, finC:.2,
    mass:2.9, sm:13, thrust:20, vp:47, propR:.16, body:'round', r:.075, engine:'turboprop', paint:['#f3efe4','#1f6f8b','#e4572e'] },
  { id:'napduster', name:'Nap Duster', kind:'Crop sprayer', say:'Low, slow and very sure of itself.',
    span:1.6, chord:.34, taper:.9, sweep:0, dihedral:2, twist:-1, camber:3, pos:4, thick:14,
    wingX:.3, wingY:-.04, inc:2, len:1.15, tailX:.97, tailSpan:.5, tailChord:.17, tailY:.02, finH:.28, finC:.22,
    mass:2.4, sm:12, thrust:20, vp:28, propR:.19, body:'round', r:.075, engine:'piston', paint:['#fff0b8','#2a9d8f','#c1272d'] },
  { id:'alarm', name:'Alarm Clock', kind:'Fast jet', say:'Goes off at the worst possible time.',
    span:.95, chord:.36, taper:.4, sweep:38, dihedral:-1, twist:-1, camber:0, pos:4, thick:8,
    wingX:.46, wingY:-.01, inc:.5, len:1.3, tailX:1.1, tailSpan:.42, tailChord:.16, tailY:.03, finH:.22, finC:.23, tailSweep:30,
    mass:2.2, sm:9, thrust:27, vp:92, propR:.05, body:'jet', r:.07, engine:'turbojet', paint:['#dfe6ee','#f2a900','#1d2b45'] },
  { id:'cabin', name:'Sleeper Cabin', kind:'Business jet', say:'Quiet upstairs. Very loud for everyone below.',
    span:1.45, chord:.34, taper:.42, sweep:24, dihedral:2, twist:-1.5, camber:1, pos:4, thick:10,
    wingX:.5, wingY:-.02, inc:1, len:1.5, tailX:1.27, tailSpan:.5, tailChord:.18, tailY:.03, finH:.26, finC:.25, tailSweep:24,
    mass:3.0, sm:10, thrust:22, vp:73, propR:.06, body:'jet', r:.085, engine:'turbofan', paint:['#fbf6ea','#1f6f8b','#d7263d'] }
];
/* ORANGE PHONE EDIT v4: the engine catalogue. Every value is relative to the electric motor and propeller. */
export const ENGINES = [
  { id:'electric', name:'Electric motor', kind:'Battery and propeller', say:'Instant power and almost no noise. The baseline for the others.', col:'#1f6f8b', jet:false, tk:1, vk:1, dm:0, pk:1, spool:6, blades:2 },
  { id:'piston', name:'Piston engine', kind:'Fuel and propeller', say:'A little more thrust than electric, heavier, and slower to answer the throttle.', col:'#c1272d', jet:false, tk:1.12, vk:1.05, dm:.16, pk:1.08, spool:3.4, blades:2 },
  { id:'turboprop', name:'Turboprop', kind:'Gas turbine and propeller', say:'The strongest pull of any propeller, and it keeps pulling at speed. Heavy and slow to spool up.', col:'#e4572e', jet:false, tk:1.3, vk:1.75, dm:.12, pk:.92, spool:1.3, blades:4 },
  { id:'turbojet', name:'Turbojet', kind:'Pure jet', say:'Thrust barely fades with speed, so it keeps accelerating long after a propeller runs out. Heavier and slow to spool up.', col:'#1d2b45', jet:true, tk:1.1, vk:3.4, dm:.1, pk:.3, spool:1.6, blades:2 },
  { id:'turbofan', name:'Turbofan', kind:'Jet with a big fan', say:'Gives up a little thrust to the turbojet and weighs more, but holds it well at speed.', col:'#5b7f5a', jet:true, tk:.95, vk:2.7, dm:.14, pk:.3, spool:2, blades:2 },
  { id:'edf', name:'Ducted fan', kind:'Electric fan in a tube', say:'A jet sound from a battery. Light, and it answers the throttle fast.', col:'#f2a900', jet:true, tk:1, vk:2.4, dm:0, pk:.35, spool:2.2, blades:2 }
];
/* put an engine on a frame. A frame's own numbers belong to its native engine, so the native engine changes nothing. */
export function withEngine(f, id) {
  const E = x => ENGINES.find(e => e.id === x) || ENGINES[0], n = E(f.engine), e = E(id || f.engine);
  return { ...f, engine:e.id, jet:e.jet, spool:e.spool, blades:e.blades, thrust:clamp(f.thrust*e.tk/n.tk, 0, 45), vp:f.vp*e.vk/n.vk, mass:clamp(f.mass*(1+e.dm)/(1+n.dm), .4, 5), propR:f.propR*e.pk/n.pk };
}
/* sliders the hangar exposes: key, label, min, max, step, unit text */
export const KNOBS = [
  ['span','Wingspan',.7,3.2,.05,'in',39.37],['chord','Root chord',.12,.45,.01,'in',39.37],['taper','Taper',.25,1,.05,'',1],
  ['sweep','Sweep',-10,40,1,'°',1],['dihedral','Dihedral',-4,12,1,'°',1],['twist','Washout',-6,3,.5,'°',1],
  ['camber','Camber',0,7,1,'%',1],['thick','Thickness',6,20,1,'%',1],['tailK','Tail size',.4,1.8,.05,'×',1],
  ['mass','Weight',.4,5,.05,'oz',35.274],['thrust','Motor thrust',0,45,.5,'oz',3.597],['sm','Nose heaviness',-12,30,1,'%',1]
];

/* thin airfoil theory for a NACA 4 digit camber line */
export function foil(m, p, t) {
  m /= 100; p /= 10; t /= 100;
  let a0 = 0, A1 = 0, A2 = 0; const K = 120;
  for (let k = 0; k < K; k++) {
    const th = (k + .5) * Math.PI / K, x = (1 - Math.cos(th)) / 2;
    const s = m ? (x < p ? 2*m/(p*p)*(p-x) : 2*m/((1-p)*(1-p))*(p-x)) : 0;
    a0 -= s * (Math.cos(th) - 1) / K; A1 += 2*s*Math.cos(th)/K; A2 += 2*s*Math.cos(2*th)/K;
  }
  const tf = 1.24 - .34 * Math.pow((t - .13) / .1, 2) * (t < .13 ? 1 : .35);
  return { a0, cm0: Math.PI/4*(A2-A1), cla: 5.9, clmax: Math.max(.6, tf) + 8*m, clmin: -(Math.max(.6, tf) - 4*m), cd0: .011*(1+2*t), t, m, p };
}
/* full range section model: attached flow blended into a flat plate past the stall */
export function section(f, a, d, out) {
  const tau = .55, a0 = f.a0 - tau*d, w = .032;
  const hi = f.a0 + f.clmax/f.cla - .35*tau*d, lo = f.a0 + f.clmin/f.cla - .35*tau*d;
  const s = Math.min(1, 1/(1+Math.exp(-(a-hi)/w)) + 1/(1+Math.exp((a-lo)/w)));
  const lin = f.cla*(a-a0), sa = Math.sin(a), ca = Math.cos(a);
  out.cl = (1-s)*lin + s*1.05*2*sa*ca*Math.sign(1);
  out.cd = (1-s)*(f.cd0 + .009*lin*lin) + s*(.03 + 1.8*sa*sa) + .06*d*d;
  out.cm = (1-s)*(f.cm0 - .55*d) - s*.22*(2*sa) ;
  out.s = s; return out;
}

/* geometry shared by the solver and by the 3D model builder */
export function surfaces(sp) {
  const L = [], tk = Math.sqrt(sp.tailK || 1), f = foil(sp.camber, sp.pos, sp.thick), sym = foil(0, 4, 9);
  const sw = sp.sweep*D2R, w = { kind:'wing', x:sp.wingX, y:sp.wingY, z:0, semi:sp.span/2, cr:sp.chord, ct:sp.chord*sp.taper,
    sweep:sw, dih:sp.dihedral*D2R, inc:sp.inc*D2R, twist:sp.twist*D2R, foil:f, both:true, n:8 };
  w.ctrl = sp.wingOnly ? [['elevon',.25,.625],['elevon',.625,.96]] : [['flap',.1,.6],['ail',.625,.96]];
  L.push({ id:'wing', ...w });
  if (sp.second) L.push({ id:'wing2', ...w, y:sp.wingY+sp.second.dy, x:sp.wingX+sp.second.dx, ctrl:[['ail',.625,.96]] });
  const ts = (sp.tailSweep || 8)*D2R;
  if (!sp.wingOnly) L.push({ id:'tail', kind:'tail', x:sp.tailX, y:sp.tailY, z:0, semi:sp.tailSpan*tk/2, cr:sp.tailChord*tk, ct:sp.tailChord*tk*.72,
    sweep:ts, dih:0, inc:sp.canard ? 3*D2R : 0, twist:0, foil: sp.canard ? foil(3,4,12) : sym, both:true, n:4, ctrl:[['elev',.06,.96]], canard:sp.canard });
  const fin = { kind:'fin', y:.02, semi:sp.finH*tk, cr:sp.finC*tk, ct:sp.finC*tk*.55, sweep:(sp.tailSweep||22)*D2R, dih:0, inc:0, twist:0, foil:sym, n:3, vertical:true, ctrl:[['rud',.05,.92]] };
  if (sp.wingOnly || sp.canard) {
    const e = sp.wingOnly ? .985 : .62, zt = e*sp.span/2, c = sp.chord*(1+(sp.taper-1)*e);
    const x = sp.wingX + .25*sp.chord + zt*Math.tan(sw) - .25*c + (c - fin.cr)*(sp.wingOnly ? .6 : 1);
    for (const s of [1,-1]) L.push({ id:'fin'+(s>0?'R':'L'), ...fin, x, z:s*zt, y:sp.wingY + zt*Math.tan(w.dih) });
  } else L.push({ id:'fin', ...fin, x:(sp.tailX + sp.tailChord*tk*.9) - fin.cr*.9, z:0 });
  return L;
}
/* point on a surface: eta 0..1 span, returns quarter chord point, chord (nose based, x aft) */
export function at(s, side, eta) {
  const c = s.cr + (s.ct - s.cr)*eta, r = s.semi*eta, qx = s.x + .25*s.cr + r*Math.tan(s.sweep);
  return s.vertical ? { x:qx, y:s.y + r, z:s.z, c } : { x:qx, y:s.y + r*Math.sin(s.dih), z:s.z + side*r*Math.cos(s.dih), c };
}

export function build(sp) {
  const S = surfaces(sp), st = [];
  for (const s of S) for (const side of (s.both ? [-1,1] : [1])) for (let k = 0; k < s.n; k++) {
    const e0 = k/s.n, e1 = (k+1)/s.n, em = (e0+e1)/2;
    let a = at(s, side, e0), b = at(s, side, e1); const m = at(s, side, em);
    if (!s.vertical && side < 0) [a, b] = [b, a];
    const A = [-a.x, a.y, a.z], B = [-b.x, b.y, b.z], seg = sub(B, A), l = len(seg), sv = unit(seg);
    let c = [1,0,0]; const k1 = dot(c, sv); c = unit([c[0]-k1*sv[0], c[1]-k1*sv[1], c[2]-k1*sv[2]]);
    const n = cross(sv, c), W = { a:0, e:0, r:0, f:0 };
    for (const [t, f0, f1] of s.ctrl) if (em > f0 - .03 && em < f1 + .03) {
      if (t === 'ail') W.a = -side; else if (t === 'flap') W.f = 1; else if (t === 'elev') W.e = s.canard ? 1 : -1;
      else if (t === 'rud') W.r = 1; else if (t === 'elevon') { W.a = -side; W.e = -1; }
    }
    st.push({ sid:s.id, kind:s.kind, side, eta:em, A, B, P:[-m.x, m.y, m.z], c, n, s:sv, len:l, chord:m.c*Math.abs(c[0]), S:l*m.c*Math.abs(c[0]), inc:s.inc + s.twist*em, foil:s.foil, W, dead:false });
  }
  const N = st.length, wing = S[0], area = st.filter(q => q.kind === 'wing').reduce((a,q) => a+q.S, 0);
  const lam = sp.taper, mac = 2/3*sp.chord*(1+lam+lam*lam)/(1+lam);
  const X = new Float64Array(N*N*3); let gain = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const v = horseshoe(st[i].P, st[j].A, st[j].B, i === j, st[i].sid === st[j].sid ? 1e-9 : .0009);
    X.set(v, (i*N+j)*3); if (i === j) gain = Math.max(gain, Math.abs(dot(v, st[i].n))*st[i].foil.cla*st[i].chord*.5);
  }
  const M = { sp, S, st, N, X, area, mac, span:sp.span, ar:(sp.second?2:1)*sp.span*sp.span/area, relax:Math.min(.45, .9/(1+1.6*gain)), G:new Float64Array(N) };
  // stability: find the neutral point, then hang the center of gravity where the slider says
  M.cg = [0,0,0]; const a = coeffs(M, 1*D2R), b = coeffs(M, 4*D2R);
  M.xnp = -(b.CM - a.CM)/(b.CL - a.CL)*mac;            // aft of nose, positive
  M.cla = (b.CL - a.CL)/(3*D2R);
  const xcg = M.xnp - sp.sm/100*mac, dy = sp.second ? sp.wingY + sp.second.dy/2 : sp.wingY*.35;
  M.xcg = xcg; M.ycg = dy;
  for (const q of st) for (const k of ['A','B','P']) q[k] = [q[k][0]+xcg, q[k][1]-dy, q[k][2]];
  M.toBody = (xs, y, z) => [xcg-xs, y-dy, z];
  M.prop = M.toBody(sp.pusher ? Math.max(sp.len*.98, sp.wingX+sp.chord) : sp.jet ? sp.len*.9 : -.02, 0, 0);
  M.L = Math.max(sp.len, .75);
  const m = sp.mass, b2 = sp.span, kx = .13*b2 + .03, kz = .2*M.L + .02;
  M.I = [m*kx*kx, m*(kx*kx+kz*kz), m*kz*kz];
  M.gearH = (sp.jet ? .12 : sp.propR + .05) + (sp.wingY < 0 ? .02 : 0); if (sp.second) M.gearH = Math.max(M.gearH, .27);
  M.main = [-.3*mac - .02, -M.gearH, Math.min(.2, .16*b2)]; M.nose = [Math.min(xcg - .05, .36*M.L), -M.gearH, 0];
  M.wash = st.map(q => !sp.jet && Math.hypot(q.P[1]-M.prop[1], q.P[2]-M.prop[2]) < sp.propR*1.15 && (q.P[0] < M.prop[0]) ? 1 : 0);
  M.fuse = [.12,.38,.65,.92].map(t => ({ p:M.toBody(sp.len*t, 0, 0), A:sp.len*.25*sp.r*1.7 }));
  M.cda = .5*Math.PI*sp.r*sp.r*(sp.wingOnly ? .35 : .55) + .0022 + (sp.second ? .004 : 0);
  perf(M); return M;
}
/* induced velocity of a unit horseshoe vortex trailing straight aft */
export function horseshoe(P, A, B, self, core) {
  const r1 = sub(P,A), r2 = sub(P,B), a = len(r1)+1e-9, b = len(r2)+1e-9, d = [-1,0,0], v = [0,0,0], k = 1/(4*Math.PI);
  const t2 = cross(d,r2), t1 = cross(d,r1), D2 = b*(b-dot(d,r2))+core, D1 = a*(a-dot(d,r1))+core;
  for (let i = 0; i < 3; i++) v[i] = k*(t2[i]/D2 - t1[i]/D1);
  if (!self) { const x = cross(r1,r2), D = a*b*(a*b+dot(r1,r2))+core*a*b; if (Math.abs(D) > 1e-12) for (let i = 0; i < 3; i++) v[i] += k*(a+b)*x[i]/D; }
  return v;
}
const sec = {};
/* forces and moments. vb: body velocity, w: body rates, u: {a,e,r,f} surface angles, wash: slipstream m/s */
export function forces(M, vb, w, u, rho, wash, ge, out) {
  const { st, N, X, G:Gm, relax } = M, F = out.F, T = out.M; F[0]=F[1]=F[2]=T[0]=T[1]=T[2]=0; out.stall = 0; out.wingL = 0;
  const g2 = M.g2 || (M.g2 = new Float64Array(N)); let sN = 0;
  for (let i = 0; i < N; i++) {
    const q = st[i], P = q.P; if (q.dead) { g2[i] = 0; q.load = 0; q.st = 0; continue; }
    let x = 0, y = 0, z = 0, k = i*N*3;
    for (let j = 0; j < N; j++, k += 3) { const g = Gm[j]; x += X[k]*g; y += X[k+1]*g; z += X[k+2]*g; }
    x = x*ge - vb[0] - (w[1]*P[2]-w[2]*P[1]) - (M.wash[i] ? wash : 0);
    y = y*ge - vb[1] - (w[2]*P[0]-w[0]*P[2]); z = z*ge - vb[2] - (w[0]*P[1]-w[1]*P[0]);
    const c = q.c, n = q.n, Vc = -(x*c[0]+y*c[1]+z*c[2]), Vn = x*n[0]+y*n[1]+z*n[2], V2 = Vc*Vc+Vn*Vn, V = Math.sqrt(V2)+1e-6;
    const d = u.a*q.W.a + u.e*q.W.e + u.r*q.W.r + u.f*q.W.f;
    let al = Math.atan2(Vn, Vc) + q.inc; if (al > Math.PI) al -= 2*Math.PI;
    section(q.foil, al, clamp(d, -.75, .75), sec);
    const Q = .5*rho*V2*q.S, cl = Q*sec.cl/V, cd = Q*sec.cd/V, fc = cl*Vn - cd*Vc, fn = cl*Vc + cd*Vn;
    const fx = c[0]*fc+n[0]*fn, fy = c[1]*fc+n[1]*fn, fz = c[2]*fc+n[2]*fn, cm = Q*q.chord*sec.cm;
    F[0]+=fx; F[1]+=fy; F[2]+=fz;
    T[0]+=P[1]*fz-P[2]*fy + cm*q.s[0]; T[1]+=P[2]*fx-P[0]*fz + cm*q.s[1]; T[2]+=P[0]*fy-P[1]*fx + cm*q.s[2];
    g2[i] = .5*V*q.chord*sec.cl; q.load = fn/q.len; q.st = sec.s; q.al = al; q.cl = sec.cl;
    if (q.kind === 'wing') { out.stall += sec.s; sN++; out.wingL += fn; }
  }
  for (let i = 0; i < N; i++) Gm[i] += relax*(g2[i]-Gm[i]);
  out.stall /= sN || 1;
  if (!out.bare) {
    F[0] -= .5*rho*M.cda*vb[0]*Math.abs(vb[0]);
    for (const f of M.fuse) { const p = f.p, vy = vb[1]+w[2]*p[0]-w[0]*p[2], vz = vb[2]+w[0]*p[1]-w[1]*p[0], v = Math.hypot(vy,vz), k = -.5*rho*1.0*f.A*v;
      F[1]+=k*vy; F[2]+=k*vz; T[1]-=p[0]*k*vz; T[2]+=p[0]*k*vy; }
  }
  return out;
}
const mk = b => ({ F:[0,0,0], M:[0,0,0], bare:b });
const zero = { a:0, e:0, r:0, f:0 };
/* steady solution at an angle of attack, sideslip and speed */
export function steady(M, al, be = 0, V = 15, u = zero, it = 120) {
  const vb = [V*Math.cos(al)*Math.cos(be), -V*Math.sin(al)*Math.cos(be), V*Math.sin(be)], o = mk(!M.fuse); if (!M.wash) M.wash = new Array(M.N).fill(0);
  M.G.fill(0); let av = null, n = 0;
  for (let i = 0; i < it; i++) { forces(M, vb, [0,0,0], u, RHO0, 0, 1, o);
    if (i >= it-12) { if (!av) av = mk(); for (let k = 0; k < 3; k++) { av.F[k]+=o.F[k]; av.M[k]+=o.M[k]; } n++; } }
  for (let k = 0; k < 3; k++) { av.F[k]/=n; av.M[k]/=n; }
  const Fx = av.F[0], Fy = av.F[1]; av.L = Fy*Math.cos(al)+Fx*Math.sin(al); av.D = Fy*Math.sin(al)-Fx*Math.cos(al); 
  if (be) { const d = unit(vb); av.D = -dot(av.F, d); }
  av.Y = av.F[2]; av.stall = o.stall; return av;
}
export function coeffs(M, al, be, u, V = 15) {
  const s = steady(M, al, be, V, u), q = .5*RHO0*V*V*M.area;
  return { CL:s.L/q, CD:s.D/q, CM:s.M[2]/(q*M.mac), Cl:s.M[0]/(q*M.span), Cn:-s.M[1]/(q*M.span), CY:s.Y/q, stall:s.stall, raw:s };
}
/* find angle of attack and elevator for level flight */
export function trim(M, V, W = M.sp.mass*G) {
  let a = .05, e = 0; const q = .5*RHO0*V*V*M.area, CW = W/q;
  for (let k = 0; k < 9; k++) {
    const u = { a:0, e, r:0, f:0 }, c = coeffs(M, a, 0, u, V), h = .01, A = coeffs(M, a+h, 0, u, V), E = coeffs(M, a, 0, { ...u, e:e+h }, V);
    const f1 = c.CL-CW, f2 = c.CM, a11 = (A.CL-c.CL)/h, a12 = (E.CL-c.CL)/h, a21 = (A.CM-c.CM)/h, a22 = (E.CM-c.CM)/h, D = a11*a22-a12*a21;
    if (Math.abs(D) < 1e-6) break;
    a = clamp(a - clamp((f1*a22-f2*a12)/D, -.08, .08), -.1, .4); e = clamp(e - clamp((a11*f2-a21*f1)/D, -.15, .15), -.5, .5);
    if (Math.abs(f1)+Math.abs(f2) < 1e-4) return { a, e, D:c.raw.D, ok:true };
  }
  const c = coeffs(M, a, 0, { a:0, e, r:0, f:0 }, V); return { a, e, D:c.raw.D, ok:Math.abs(c.CL-CW) < .05 && Math.abs(c.CM) < .02 };
}
export function polar(M, u, lo = -8, hi = 22, st = 1) { const r = []; for (let a = lo; a <= hi; a += st) r.push({ al:a, ...coeffs(M, a*D2R, 0, u) }); return r; }
export function thrustAt(sp, th, V) { return sp.thrust*Math.max(-.06, th*th - th*Math.max(0,V)/sp.vp); }
/* performance numbers and control power, used by the spec cards and the autopilot */
function perf(M) {
  const sp = M.sp, W = sp.mass*G; let mx = 0, ld = 0, ldA = 0;
  for (let a = 4; a <= 22; a += 1.5) mx = Math.max(mx, coeffs(M, a*D2R).CL);
  for (let a = -2; a <= 12; a += 1) { const c = coeffs(M, a*D2R), r = c.CL/c.CD; if (r > ld) { ld = r; ldA = a; } }
  M.clmax = mx; M.ld = ld; M.ldA = ldA; M.vs = Math.sqrt(2*W/(RHO0*M.area*mx)); M.vc = Math.max(1.65*M.vs, 9.5);
  M.trim = trim(M, M.vc); const u = { a:0, e:M.trim.e, r:0, f:0 }, h = .06, V = M.vc, b = steady(M, M.trim.a, 0, V, u);
  M.Le = (steady(M, M.trim.a, 0, V, { ...u, a:h }).M[0]-b.M[0])/h/M.I[0];
  M.Me = (steady(M, M.trim.a, 0, V, { ...u, e:u.e+h }).M[2]-b.M[2])/h/M.I[2];
  M.Ne = -(steady(M, M.trim.a, 0, V, { ...u, r:h }).M[1]-b.M[1])/h/M.I[1];
  const sl = steady(M, M.trim.a, .08, V, u); M.cnb = (-sl.M[1])/(.5*RHO0*V*V*M.area*M.span)/.08; // + means weathercock stable
  let vm = M.vs; for (let v = M.vs; v < 70; v += .5) { const q = .5*RHO0*v*v*M.area, cl = W/q, cd = cdFit(M, cl); if (thrustAt(sp, 1, v) > q*cd) vm = v; } M.vmax = vm;
  let gl = 0, vg = V; for (let v = M.vs*1.05; v < M.vs*2.5; v += .4) { const cl = W/(.5*RHO0*v*v*M.area), r = cl/cdFit(M, cl); if (r > gl) { gl = r; vg = v; } } M.vglide = vg;
  M.tw = sp.thrust/W; M.G.fill(0);
}
function cdFit(M, cl) { if (!M.cdf) { const a = coeffs(M, 0), b = coeffs(M, 6*D2R), k = (b.CD-a.CD)/(b.CL*b.CL-a.CL*a.CL); M.cdf = [a.CD-k*a.CL*a.CL, k]; } return M.cdf[0]+M.cdf[1]*cl*cl; }
/* air velocity at any point, for the smoke lines */
export function wind(M, P, V, out) {
  let x = V[0], y = V[1], z = V[2]; const { st, G:g, N } = M;
  for (let j = 0; j < N; j++) { const s = st[j], G1 = g[j]/(4*Math.PI); if (!G1) continue;
    const ax=P[0]-s.A[0], ay=P[1]-s.A[1], az=P[2]-s.A[2], bx=P[0]-s.B[0], by=P[1]-s.B[1], bz=P[2]-s.B[2];
    const a=Math.sqrt(ax*ax+ay*ay+az*az)+1e-9, b=Math.sqrt(bx*bx+by*by+bz*bz)+1e-9, e=.0006;
    const D2=G1/(b*(b+bx)+e), D1=G1/(a*(a+ax)+e);          // d = (-1,0,0): d x r = (0, rz, -ry)
    y += bz*D2-az*D1; z += -by*D2+ay*D1;
    const D=G1*(a+b)/(a*b*(a*b+ax*bx+ay*by+az*bz)+e*a*b);
    x += (ay*bz-az*by)*D; y += (az*bx-ax*bz)*D; z += (ax*by-ay*bx)*D; }
  out[0]=x; out[1]=y; out[2]=z; return out;
}
