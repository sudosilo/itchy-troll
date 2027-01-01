/* PAJAMASTAN AVIONICS // sim.js  ORANGE PHONE EDIT v2
   Six degree of freedom flight, landing gear, damage, and the autopilot.
   World axes: x east, y up, z south. Runway runs north, along minus z. */
import { forces, thrustAt, clamp, RHO0, G, D2R } from './aero.js?v=4';
export const RW = { half:75, wide:7 };
const wrap = a => { while (a > Math.PI) a -= 2*Math.PI; while (a < -Math.PI) a += 2*Math.PI; return a; };
/* ---------- ground: flat field, a clear approach, then desert hills and mesas ---------- */
const MESA = [[-430,-520,120,85],[420,-640,150,110],[640,-60,110,70],[-700,60,140,95],[-420,560,95,60],[560,520,130,80],[40,-980,190,130],[-120,1150,170,80]];
const ss = (a, b, x) => { x = clamp((x-a)/(b-a), 0, 1); return x*x*(3-2*x); };
export function ground(x, z) {
  const d = Math.hypot(x*1.1, z*.75), hills = ss(230, 620, d) * (1 - ss(190, 90, Math.abs(x)) * ss(0, 60, z) * ss(1000, 800, z));
  let h = hills * (9 + 8*Math.sin(x*.011+1.3)*Math.cos(z*.009) + 5*Math.sin(x*.027+z*.019) + 2*Math.sin(z*.06-x*.04));
  for (const [mx, mz, r, H] of MESA) { const q = Math.hypot(x-mx, z-mz) + 9*Math.sin(Math.atan2(z-mz, x-mx)*7); h += H*(.75*ss(r, r*.72, q) + .25*ss(r*1.7, r*.9, q)); }
  return Math.max(0, h);
}
/* ---------- the ring course and the laundry line ---------- */
export const RINGS = [[0,16,-150],[70,24,-270],[185,32,-290],[270,26,-190],[285,18,-40],[255,28,120],[150,38,225],[0,30,235],[-145,22,205],[-240,30,90],[-250,20,-60],[-165,16,-185]];
export const RING_R = 6.5;
export const LINES = [{ x:0, z:-190, h:15, w:34 },{ x:0, z:-330, h:11, w:30 },{ x:0, z:-470, h:7.5, w:26 }];
const cr = (a, b, c, d, t) => .5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t*t*t);
export const TRACK = (() => { const p = [], n = RINGS.length; for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) { const g = j => RINGS[(i+j+n)%n]; p.push([0,1,2].map(c => cr(g(-1)[c], g(0)[c], g(1)[c], g(2)[c], k/24))); } return p; })();
export const RING_N = RINGS.map((r, i) => { const n = TRACK.length, a = TRACK[(i*24-2+n)%n], b = TRACK[(i*24+2)%n], v = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], l = Math.hypot(...v); return v.map(q => q/l); });

export class Sim {
  constructor(M) { this.M = M; this.o = { F:[0,0,0], M:[0,0,0] }; this.reset(); }
  reset(mode = 'runway') {
    const M = this.M, S = this; M.G.fill(0); for (const q of M.st) q.dead = false;
    S.w = [0,0,0]; S.u = { a:0, e:M.trim.e, r:0, f:0 }; S.cmd = { a:0, e:0, r:0, t:0, f:0, b:0 }; S.rpm = 0; S.t = 0; S.crash = null; S.on = 0; S.land = null; S.airT = 0;
    S.fail = { motor:false, ail:false, elev:false, tip:false, rud:false }; S.gl = 1; S.nz = 1; S.ap = null; S.iR = 0; S.iP = 0; S.iT = .5; S.maxG = 1;
    if (mode === 'air') { S.p = [0,45,120]; S.v = [0,0,-M.vc]; S.q = quat(M.trim.a, 0, 0); S.rpm = .6; S.cmd.t = .6; }
    else { S.p = [0, M.gearH - .002, 55]; S.v = [0,0,0]; S.q = quat(0, 0, 0); S.on = 3; }
    S.att();
  }
  att() {
    const [x,y,z,w] = this.q, R = this.R || (this.R = new Float64Array(9));   // columns are body axes in the world
    R[0]=1-2*(y*y+z*z); R[1]=2*(x*y-z*w); R[2]=2*(x*z+y*w); R[3]=2*(x*y+z*w); R[4]=1-2*(x*x+z*z); R[5]=2*(y*z-x*w); R[6]=2*(x*z-y*w); R[7]=2*(y*z+x*w); R[8]=1-2*(x*x+y*y);
    this.pitch = Math.asin(clamp(R[3],-1,1)); this.bank = Math.atan2(-R[5], R[4]); this.hdg = Math.atan2(R[0], -R[6]);
    const v = this.v; this.vb = [R[0]*v[0]+R[3]*v[1]+R[6]*v[2], R[1]*v[0]+R[4]*v[1]+R[7]*v[2], R[2]*v[0]+R[5]*v[1]+R[8]*v[2]];
    this.V = Math.hypot(v[0],v[1],v[2]); this.al = this.V > 1 ? Math.atan2(-this.vb[1], this.vb[0]) : 0; this.be = this.V > 1 ? Math.asin(clamp(this.vb[2]/this.V,-1,1)) : 0;
    this.agl = this.p[1] - ground(this.p[0], this.p[2]);
  }
  toWorld(b) { const R = this.R, p = this.p; return [p[0]+R[0]*b[0]+R[1]*b[1]+R[2]*b[2], p[1]+R[3]*b[0]+R[4]*b[1]+R[5]*b[2], p[2]+R[6]*b[0]+R[7]*b[1]+R[8]*b[2]]; }
  advance(dt) { if (this.crash) return; const n = Math.max(1, Math.round(dt*240)); this.control(dt); for (let i = 0; i < n && !this.crash; i++) this.step(dt/n); }
  step(dt) {
    const S = this, M = S.M, sp = M.sp, u = S.u, c = S.cmd, k = 1-Math.exp(-dt*22), T = sp.throwK || 1;
    const tgt = { a:c.a*.42*T, e:M.trim.e*(S.trimK ?? 1) + c.e*.42*T, r:c.r*.45*T, f:c.f*.38 };
    if (S.fail.ail) tgt.a = .12; if (S.fail.elev) tgt.e = S.jam; if (S.fail.rud) tgt.r = .3;
    for (const a in tgt) u[a] += (clamp(tgt[a],-.7,.7)-u[a])*(a === 'f' ? k*.12 : k);
    const th = S.fail.motor ? 0 : c.t; S.rpm += (th-S.rpm)*(1-Math.exp(-dt*(sp.spool ?? (sp.jet ? 2.2 : 6))));
    S.att(); const vx = Math.max(0, S.vb[0]), Tn = S.rpm < .02 && !vx ? 0 : thrustAt(sp, S.rpm, vx), Ad = Math.PI*sp.propR*sp.propR;
    const wash = sp.jet || Tn <= 0 ? 0 : (Math.sqrt(vx*vx + 2*Tn/(RHO0*Ad)) - vx)*.8, h = Math.max(.1, S.agl), r = 16*h/sp.span, ge = r*r/(1+r*r);
    const o = forces(M, S.vb, S.w, u, RHO0*Math.exp(-S.p[1]/8500), wash, ge, S.o), F = [o.F[0]+Tn, o.F[1], o.F[2]], N = [o.M[0] - (sp.jet ? 0 : Tn*sp.propR*.11), o.M[1], o.M[2] - Tn*M.prop[1]];
    S.thr = Tn; S.nz = o.F[1]/(sp.mass*G); S.maxG = Math.max(S.maxG, S.nz); S.stall = o.stall;
    /* wheels and belly */
    S.on = 0; const g0 = ground(S.p[0], S.p[2]);
    if (S.p[1]-g0 < sp.span*.5+1) {
      const [mx,my,mz] = M.main, W = sp.mass*G, ks = W/.012, kd = 2*Math.sqrt(ks*sp.mass)*.32;
      const pts = [[mx,my,mz,1],[mx,my,-mz,1],[M.nose[0],my,0,2],[M.xcg-sp.len,.02,0,0],[M.xcg,0,0,0]];
      const e = M.st.filter(q => !q.dead && q.kind === 'wing' && q.eta > .9 || q.kind === 'wing' && q.eta > .5 && q.eta < .6); for (const q of e) pts.push([q.P[0],q.P[1],q.P[2],0]);
      for (const b of pts) {
        const wp = S.toWorld(b), gh = ground(wp[0], wp[2]), pen = gh - wp[1]; if (pen <= 0) continue;
        const wR = this.w, vx2 = S.vb[0]+wR[1]*b[2]-wR[2]*b[1], vy2 = S.vb[1]+wR[2]*b[0]-wR[0]*b[2], vz2 = S.vb[2]+wR[0]*b[1]-wR[1]*b[0], R = S.R;
        const wy = R[3]*vx2+R[4]*vy2+R[5]*vz2;
        if (!b[3]) { if (wy < -2.6 || Math.abs(S.V) > 9 && pen > .05 || S.V > 14) return S.boom(wy < -2.6 ? 'Hit the dirt' : 'Dragged something important', wp); }
        else if (wy < -4.2 || pen > .16) return S.boom('Landing gear filed for divorce', wp);
        const off = Math.abs(S.p[0]) > RW.wide+1 || Math.abs(S.p[2]) > RW.half+6, fn = Math.max(0, ks*pen - kd*wy);
        if (b[3]) S.on++;
        let fx = 0, fz = 0; const st = b[3] === 2 ? c.r*.35*clamp(1-S.V/18,.15,1) : 0, cs = Math.cos(st), sn = Math.sin(st), vl = vx2*cs+vz2*sn, vs = -vx2*sn+vz2*cs;
        const mu = b[3] ? (.025 + (off ? .06 : 0) + (b[3] === 1 ? c.b*.4 : 0)) : .5, ms = b[3] ? .75 : .5;
        const fl = -mu*fn*clamp(vl/.15,-1,1), fs = -ms*fn*clamp(vs/.5,-1,1); fx = fl*cs-fs*sn; fz = fl*sn+fs*cs;
        const f = [fx+R[3]*fn, R[4]*fn, fz+R[5]*fn]; for (let i = 0; i < 3; i++) F[i] += f[i];
        N[0]+=b[1]*f[2]-b[2]*f[1]; N[1]+=b[2]*f[0]-b[0]*f[2]; N[2]+=b[0]*f[1]-b[1]*f[0];
        if (b[3] && !S.land && S.airT > 3) S.land = { vs:-S.v[1], x:S.p[0], z:S.p[2], V:S.V, bank:S.bank, t:S.t };
      }
    }
    S.airT = S.on ? 0 : S.airT+dt; if (S.airT > 3) S.land = null;
    const R = S.R, m = sp.mass, I = M.I, w = S.w;
    S.v[0] += dt*(R[0]*F[0]+R[1]*F[1]+R[2]*F[2])/m; S.v[1] += dt*((R[3]*F[0]+R[4]*F[1]+R[5]*F[2])/m - G); S.v[2] += dt*(R[6]*F[0]+R[7]*F[1]+R[8]*F[2])/m;
    w[0] = clamp(w[0]+dt*(N[0]-(I[2]-I[1])*w[1]*w[2])/I[0],-25,25); w[1] = clamp(w[1]+dt*(N[1]-(I[0]-I[2])*w[0]*w[2])/I[1],-20,20); w[2] = clamp(w[2]+dt*(N[2]-(I[1]-I[0])*w[0]*w[1])/I[2],-20,20);
    for (let i = 0; i < 3; i++) S.p[i] += dt*S.v[i];
    const q = S.q, [a,b,d] = [w[0]*dt/2, w[1]*dt/2, w[2]*dt/2], [x,y,z,s] = q;
    q[0] = x+s*a+y*d-z*b; q[1] = y+s*b+z*a-x*d; q[2] = z+s*d+x*b-y*a; q[3] = s-x*a-y*b-z*d; const l = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= l;
    S.t += dt; if (!isFinite(S.p[0]+S.q[0])) { S.boom('Physics quit'); }
  }
  boom(why, at) { if (!this.crash) this.crash = { why, at:at || [...this.p], v:[...this.v], t:this.t }; }
  breakIt(k) {
    const S = this; S.fail[k] = !S.fail[k]; if (k === 'elev') S.jam = S.u.e;
    if (k === 'tip') for (const q of S.M.st) if (q.sid === 'wing' && q.side < 0 && q.eta > .62) q.dead = S.fail.tip;
  }
  /* ---------- pilot and autopilot ---------- */
  /* stick: {a,e,r,t} each -1..1, t 0..1. assist levels the wings for beginners */
  control(dt) {
    const S = this, M = S.M, c = S.cmd, st = S.stick || { a:0, e:0, r:0, t:0 }; c.f = S.flap || 0; S.trimK = 1;
    if (S.ap) return S.auto(dt);
    c.t = st.t; c.b = st.t < .04 && S.on ? .6 : 0;
    if (S.assist && !(S.on && S.V < M.vs*.8)) {
      const slow = clamp((M.vs*1.12-S.V)/2, 0, .3);
      S.hold(st.a*62*D2R, st.e*34*D2R + 1.5*D2R + M.trim.a - slow, dt, st.r);
    } else { const ex = v => v*(.55+.45*v*v); c.a = ex(st.a); c.e = ex(st.e); c.r = ex(st.r); S.iR = S.iP = 0; }
  }
  hold(bank, pitch, dt, rud = 0) {
    const S = this, M = S.M, c = S.cmd, T = M.sp.throwK || 1, qr = clamp((S.V/M.vc)**2, .25, 6), w = S.w;
    const eb = wrap(bank - S.bank), ep = clamp(pitch - S.pitch, -.6, .6);
    S.iR = clamp(S.iR + eb*dt*.8, -.5, .5)*(S.on ? 0 : 1); S.iP = clamp(S.iP + ep*dt*1.6, -.5, .5)*(S.on ? .9 : 1);
    const pc = clamp(5*eb, -3.2, 3.2), damp = 9*(S.V/M.vc);
    c.a = clamp(((pc - w[0])*10 + pc*damp + 14*S.iR)/(M.Le*qr)/(.42*T), -1, 1);
    const turn = G/Math.max(S.V,5)*Math.sin(S.bank)*Math.tan(clamp(S.bank,-1.2,1.2)), qc = clamp(4.2*ep*(Math.cos(S.bank) > 0 ? 1 : -1), -2.2, 2.2) + clamp(turn, 0, 2.5);
    c.e = clamp(((qc - w[2])*13 + qc*damp*1.3 + 60*S.iP)/(M.Me*qr)/(.42*T), -1, 1);
    if (S.al > .21 && c.e > 0) c.e *= clamp(1-(S.al-.21)/.09, -.3, 1);
    c.r = clamp(rud + 1.2*S.be + .12*(w[1] + G/Math.max(S.V,5)*Math.sin(S.bank)), -1, 1);
  }
  speed(v, dt) { const S = this, e = v - S.V; S.iT = clamp(S.iT + e*dt*.05, 0, 1); S.cmd.t = clamp(S.iT + .16*e, 0, 1); }
  /* fly at a point: bank toward it, climb toward it */
  steer(x, y, z, v, dt, mb = .95) {
    const S = this, dx = x-S.p[0], dz = z-S.p[2], d = Math.hypot(dx,dz), eh = wrap(Math.atan2(dx,-dz) - Math.atan2(S.v[0],-S.v[2]));
    const bank = S.apBank = clamp(Math.atan(2*S.V*S.V*Math.sin(clamp(eh,-1.57,1.57))/clamp(d,12,Math.max(12,S.V*2.4))/G), -mb, mb);
    S.climb(Math.atan2(y-S.p[1], Math.max(d,15)), bank, v, dt);
  }
  climb(ga, bank, v, dt) {
    const S = this, M = S.M, g = Math.asin(clamp(S.v[1]/Math.max(S.V,3),-1,1)); let c = clamp(ga,-.35,.32);
    if (S.V < 1.22*M.vs) c = Math.min(c, (S.V-1.12*M.vs)*.12);
    S.speed(v + clamp(S.v[1],0,3)*.3, dt); S.hold(bank, S.pitch + 1.1*(c-g), dt);
  }
  engage(m) {
    const S = this; S.ap = m ? { m, i:0, ph:0, hdg:S.hdg, alt:S.p[1], v:clamp(S.V, 1.3*S.M.vs, S.M.vmax*.9) } : null; S.iT = S.cmd.t; S.iR = S.iP = 0; if (m !== 'land') S.flapWas = 0;
    if (m === 'rings' || m === 'demo') { let b = 1e9; TRACK.forEach((p, k) => { const d = Math.hypot(p[0]-S.p[0], p[2]-S.p[2]) + 60*Math.abs(wrap(Math.atan2(p[0]-S.p[0], -(p[2]-S.p[2]))-S.hdg)); if (d < b) { b = d; S.ap.i = k; } }); if (S.on) S.ap.i = 0; }
    if (m === 'land' && S.p[2] > 300 && Math.abs(S.p[0]) < 60 && Math.abs(S.hdg) < .6) S.ap.ph = 1;
  }
  auto(dt) {
    const S = this, M = S.M, A = S.ap, c = S.cmd; c.b = 0;
    if (S.on && A.m !== 'land') { /* takeoff */
      c.t = 1; c.a = 0; c.r = clamp(-1.6*wrap(S.hdg) - .03*S.p[0] + .25*S.w[1], -1, 1); if (S.V > 1.12*M.vs) S.hold(0, .2, dt, 0); else { c.e = .05; } S.iT = 1; return; }
    if (A.m === 'hold') return S.climb(clamp((A.alt-S.p[1])*.035,-.25,.25), clamp(1.4*wrap(A.hdg-S.hdg),-.7,.7), A.v, dt);
    if (A.m === 'home') { const d = Math.hypot(S.p[0],S.p[2]); if (d < 250) return S.engage(null); return S.steer(0, 50, 0, M.vc, dt); }
    if (A.m === 'rings') {
      const n = TRACK.length, look = Math.max(17, S.V*1.05); let g = 0;
      while (g++ < 40 && Math.hypot(TRACK[A.i][0]-S.p[0], TRACK[A.i][2]-S.p[2]) < look) A.i = (A.i+1)%n;
      const t = TRACK[A.i]; let near = 1e9, ny = t[1]; for (let k = 0; k < 14; k++) { const p = TRACK[(A.i-k+n)%n], d = Math.hypot(p[0]-S.p[0], p[2]-S.p[2]); if (d < near) { near = d; ny = p[1]; } }
      return S.steer(t[0], near < 25 ? t[1]+(ny-S.p[1])*.6 : t[1], t[2], Math.min(M.vc*1.05, 21), dt, 1.12);
    }
    /* autoland: line up south of the field, ride the slope, flare, stop */
    const va = 1.32*M.vs, zt = 45, gs = Math.tan(5*D2R), dz = S.p[2]-zt;
    if (S.fail.motor && A.ph < 2 && !A.gl) { /* no motor: burn height in a circle south of the field, then turn in */
      const kz = 165, d = Math.hypot(S.p[0], S.p[2]-kz), need = (d + kz - zt + 45)/(M.ld*.86) - .5; S.flap = 0;
      if (S.agl > need || Math.abs(wrap(S.hdg)) > 1.9 && S.agl > need*.8) { const an = Math.atan2(S.p[2]-kz, S.p[0]) - (d < 75 ? .9 : .35), r = 48; S.steer(Math.cos(an)*r, 0, kz+Math.sin(an)*r, M.vglide*1.05, dt, .85); const g = -1/(M.ld*.8); S.climb(g + (S.V-Math.max(M.vglide,1.3*M.vs))*-.03, clamp(S.apBank ?? 0,-.8,.8), 0, dt); return; }
      A.gl = true; A.ph = 1; }
    if (A.gl && A.ph === 1) { const h = Math.max(0, S.p[1]-M.gearH), look = 30, eh = wrap(Math.atan2(-S.p[0], look) - Math.atan2(S.v[0], -S.v[2])), far = Math.max(8, S.p[2]-zt+12); let ga = -Math.atan(h/far); S.flap = -ga > 1.7/M.ld && dz < 200 ? 1 : 0; ga = Math.max(ga, -.3 - (S.V > 1.9*M.vs ? -.1 : 0)); if (S.V < 1.3*M.vs) ga = Math.min(ga, -.06-(1.3*M.vs-S.V)*.05);
      S.climb(ga, clamp(1.9*eh*S.V/11,-.8,.8)*clamp(S.agl/6,.25,1), 0, dt); if (S.agl-M.gearH < clamp(S.V*.13,1.3,3)) { A.ph = 2; A.th = S.pitch; } return; }
    if (A.ph === 0) { const side = S.p[0] >= 0 ? 1 : -1; if (S.p[2] < 520 && !A.out) return S.wp(side*130, 48, 640, 45, () => A.out = 1, M.vc, dt); return S.wp(0, 46, 640, 60, () => A.ph = 1, M.vc, dt); }
    if (A.ph === 1) {
      const ty = Math.min(46, dz*gs + M.gearH); S.flap = dz < 420 ? 1 : 0; const x = -S.p[0], look = 42;
      const eh = wrap(Math.atan2(x, look) - Math.atan2(S.v[0], -S.v[2])), bank = clamp(1.9*eh*S.V/11, -.75, .75)*clamp(S.agl/4,.3,1);
      S.climb(clamp((dz > 0 ? -Math.atan(gs) : -.05)*(ty < 46 ? 1 : 0) + (ty-S.p[1])*.035, -.2, .12), bank, dz > 420 ? M.vc : va, dt);
      if (S.agl - M.gearH < clamp(S.V*.13, 1.3, 2.8) && dz < 120) { A.ph = 2; A.th = S.pitch; } return;
    }
    if (A.ph === 2) { const h = S.agl-M.gearH, vs = -Math.max(.35, h*.55); A.th = clamp(A.th + (vs - S.v[1])*dt*.32, -.03, .24); S.hold(clamp(-S.p[0]*.012 - 1.2*wrap(S.hdg),-.12,.12), A.th, dt, 0); c.t = Math.max(0, S.cmd.t-dt*.6); if (S.on >= 1) A.ph = 3; return; }
    c.t = 0; c.a = clamp(-S.bank*2,-1,1); c.e = S.V > 5 ? -.02 : 0; c.b = S.on > 1 ? 1 : 0; c.r = clamp(-1.8*wrap(S.hdg) - .05*S.p[0] + .3*S.w[1],-1,1); if (S.V < .4) { S.flap = 0; A.done = true; }
  }
  wp(x, y, z, r, done, v, dt) { if (Math.hypot(x-this.p[0], z-this.p[2]) < r) done(); this.steer(x, Math.max(y, ground(this.p[0]+this.v[0]*3, this.p[2]+this.v[2]*3)+22), z, v, dt, .9); }
}
/* attitude from pitch, bank, heading (heading 0 is north) */
export function quat(p, b, h) {
  const m = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  const y = Math.PI/2 - h; return m(m([0,Math.sin(y/2),0,Math.cos(y/2)], [0,0,Math.sin(p/2),Math.cos(p/2)]), [Math.sin(b/2),0,0,Math.cos(b/2)]);
}
/* did the segment a to b pass through ring i */
export function ringHit(i, a, b) { const c = RINGS[i], n = RING_N[i], da = (a[0]-c[0])*n[0]+(a[1]-c[1])*n[1]+(a[2]-c[2])*n[2], db = (b[0]-c[0])*n[0]+(b[1]-c[1])*n[1]+(b[2]-c[2])*n[2]; if (da > 0 || db <= 0) return null; const t = da/(da-db), p = [0,1,2].map(k => a[k]+(b[k]-a[k])*t); return Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]); }
