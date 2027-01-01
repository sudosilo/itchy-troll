/* PAJAMASTAN AVIONICS // main.js  ORANGE PHONE EDIT v2 : hangar, smoke tunnel, tabs */
import { FRAMES, ENGINES, withEngine, KNOBS, build, coeffs, polar, wind, surfaces, at, foil, clamp, D2R, G } from './aero.js?v=4';
import { makeModel, pose, dispose, hull, SKINS } from './models.js?v=4';
import { makeFly } from './fly.js?v=4';
const $ = id => document.getElementById(id), say = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pjav.'+k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pjav.'+k, JSON.stringify(v)); } catch {} } };
let T; try { T = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js'); } catch { try { T = await import('https://unpkg.com/three@0.180.0/build/three.module.min.js'); } catch { say($('x-name'), '3D parts did not load'); say($('x-kind'), 'Reload with a better signal. The 2D Lab still works.'); } }

/* ---------- airplane state ---------- */
const KEYS = KNOBS.map(k => k[0]), stock = (id, eng) => withEngine({ tailK:1, ...(FRAMES.find(f => f.id === id) || FRAMES[0]) }, eng);   // ORANGE PHONE EDIT v4: engine aware
const clean = (o) => { const s = stock(o?.id, o?.engine); for (const [k,,a,b] of KNOBS) if (typeof o?.[k] === 'number' && isFinite(o[k])) s[k] = clamp(o[k], a, b); return s; };
let skin = store.get('skin', 0); if (!SKINS[skin]) skin = 0;
const fromHash = () => { const q = new URLSearchParams(location.hash.slice(1)); if (!q.get('p')) return null; const o = { id:q.get('p'), engine:q.get('e') || undefined }; for (const k of KEYS) if (q.has(k)) o[k] = +q.get(k); if (SKINS[+q.get('skin')]) skin = +q.get('skin'); return clean(o); };
const app = { T, store, spec:fromHash() || clean(store.get('plane', { id:'snoozer' })), M:null, view:'hangar', stage:null };
const changed = () => { const s = stock(app.spec.id, app.spec.engine); return KEYS.filter(k => Math.abs(app.spec[k]-s[k]) > 1e-6); };
app.M = build(app.spec);

if (T) start(); else tabsOnly();
function tabsOnly() { document.querySelectorAll('nav button').forEach(b => b.onclick = () => { document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-'+b.dataset.v)); window.__lab = b.dataset.v === 'lab'; }); }

function start() {
  const cv = $('gl'); let R; try { R = new T.WebGLRenderer({ canvas:cv, antialias:true, alpha:true, powerPreference:'high-performance' }); } catch { say($('x-name'), 'This browser has 3D turned off'); say($('x-kind'), 'The 2D Lab still works.'); return tabsOnly(); }
  let dpr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(dpr); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; app.R = R; window.__app = app;
  /* ---------- the bench scene used by the hangar and the tunnel ---------- */
  const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .05, 60); S.add(new T.HemisphereLight('#eef8ff', '#e6c39b', 2.1)); const sun = new T.DirectionalLight('#fff3dc', 2.7); sun.position.set(1.6,4,2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera, { left:-2, right:2, top:2, bottom:-2, near:.5, far:9 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .01; S.add(sun);
  const floor = new T.Mesh(new T.CircleGeometry(6, 48), new T.ShadowMaterial({ opacity:.2 })); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; S.add(floor);
  const table = new T.Mesh(new T.RingGeometry(1, 1.025, 72), new T.MeshBasicMaterial({ color:'#e4572e' })); table.rotation.x = -Math.PI/2; S.add(table);
  const rig = new T.Group(); S.add(rig); let model = null, orb = { a:.75, b:.34, d:1, va:0 }, tun = { al:4, be:0, V:15, a:0, e:0, r:0, f:0, smoke:true, bars:true, spin:false }, sweep = 0;
  function rebuild(keep) {
    const [, col, cl] = SKINS[skin]; app.spec.paint = col || stock(app.spec.id, app.spec.engine).paint; app.spec.cloth = cl; store.set('skin', skin); [...$('x-skins').children].forEach((b, i) => b.classList.toggle('on', i === skin));   // ORANGE PHONE EDIT v3
    app.M = build(app.spec); if (model) dispose(model); model = makeModel(T, app.M); rig.add(model); store.set('plane', Object.fromEntries([['id', app.spec.id], ['engine', app.spec.engine], ...KEYS.map(k => [k, app.spec[k]])]));
    floor.position.y = table.position.y = -app.M.gearH; table.scale.setScalar(Math.max(app.spec.span*.56, app.M.L*.72)); pol = null; dirty = 3; numbers(); if (!keep) knobs(); [...$('x-engine').children].forEach(b => b.classList.toggle('on', b.dataset.e === app.spec.engine)); say($('x-esay'), ENGINES.find(e => e.id === app.spec.engine).say); app.fly?.planeChanged();
  }
  app.rebuild = rebuild;
  /* ---------- hangar controls ---------- */
  const pick = $('x-pick'); pick.innerHTML = FRAMES.map(f => `<button data-id="${f.id}" style="--c:${f.paint[1]}">${f.name}<small>${f.kind}</small></button>`).join('');
  const engs = $('x-engine'); engs.innerHTML = ENGINES.map(e => `<button data-e="${e.id}" style="--c:${e.col}">${e.name}<small>${e.kind}</small></button>`).join('');   // ORANGE PHONE EDIT v4
  engs.onclick = e => { const b = e.target.closest('button'); if (b) { app.spec = stock(app.spec.id, b.dataset.e); rebuild(); } };
  app.setEngine = id => { app.spec = stock(app.spec.id, id); rebuild(); }; app.setPlane = id => { app.spec = stock(id); rebuild(); };
  pick.onclick = e => { const b = e.target.closest('button'); if (b) { app.spec = stock(b.dataset.id); rebuild(); b.scrollIntoView({ block:'nearest', inline:'center', behavior:'smooth' }); } };
  $('x-skins').innerHTML = SKINS.map((s, i) => `<button data-i="${i}" style="--c:${s[1] ? s[1][1] : '#1f6f8b'}">${s[0]}</button>`).join(''); $('x-skins').onclick = e => { const b = e.target.closest('button'); if (b) { skin = +b.dataset.i; rebuild(true); } };
  const shown = (k, v) => { const [, , , , st, u, m] = k, x = v*m; return (st*m >= 1 ? Math.round(x) : u === 'in' || u === 'oz' ? x.toFixed(x < 20 ? 1 : 0) : x.toFixed(st < .1 ? 2 : 1)) + (u && u !== '°' && u !== '%' ? ' ' : '') + u; };
  $('x-knobs').innerHTML = KNOBS.map((k, i) => `<div class="kn"><label for="kn${i}">${k[1]}</label><input id="kn${i}" type="range" min="${k[2]}" max="${k[3]}" step="${k[4]}"><output></output></div>`).join('');
  const rows = [...$('x-knobs').children]; let pend = 0;
  rows.forEach((r, i) => r.children[1].oninput = e => { app.spec[KNOBS[i][0]] = +e.target.value; say(r.children[2], shown(KNOBS[i], +e.target.value)); if (!pend) pend = requestAnimationFrame(() => { pend = 0; rebuild(true); }); });
  function knobs() { rows.forEach((r, i) => { const v = app.spec[KNOBS[i][0]]; r.children[1].value = v; say(r.children[2], shown(KNOBS[i], v)); r.classList.toggle('hidden', KNOBS[i][0] === 'tailK' && app.spec.wingOnly && false); }); }
  $('x-stock').onclick = () => { app.spec = stock(app.spec.id, app.spec.engine); rebuild(); };
  $('x-dice').onclick = () => { const s = stock(app.spec.id, app.spec.engine); for (const [k,,a,b,st] of KNOBS) if (Math.random() < .7) s[k] = clamp(Math.round((s[k] + (Math.random()-.5)*(b-a)*.42)/st)*st, a, b); app.spec = s; rebuild(); };
  $('x-share').onclick = async e => { const q = new URLSearchParams({ p:app.spec.id, e:app.spec.engine }); for (const k of changed()) q.set(k, +app.spec[k].toFixed(3)); if (skin) q.set('skin', skin); const u = location.href.split('#')[0]+'#'+q; history.replaceState(null, '', '#'+q); let ok = true; try { await navigator.clipboard.writeText(u); } catch { ok = false; } say(e.target, ok ? 'Link copied' : 'The link is in the address bar'); setTimeout(() => say(e.target, 'Copy a link to this airplane'), 2500); };
  $('x-loadwing').onclick = () => __labLoad({ camber:Math.round(app.spec.camber), campos:app.spec.pos, thick:Math.round(app.spec.thick) });
  $('x-loadplane').onclick = () => __labLoad({ w:Math.round(app.spec.mass*35.274), area:Math.round(app.M.area*1550), clmax:app.M.clmax.toFixed(2) });
  addEventListener('hashchange', () => { const s = fromHash(); if (s) { app.spec = s; rebuild(); } });
  const cell = (a, b, c='') => `<div><small>${a}</small><b>${b}</b><i>${c}</i></div>`, mph = 2.23694;
  function verdict() {
    const M = app.M, s = app.spec, W = (s.mass*35.274)/(M.area*10.764);
    if (s.sm < 0) return ['var(--warn)', 'Tail heavy. The nose wants to swap ends. The autopilot can hold it for a while, you probably cannot.'];
    if (M.tw < .18) return ['var(--warn)', 'That motor could not pull a sleeping cat off a couch. It may never leave the runway.'];
    if (M.cnb < .015) return ['var(--warn)', 'Not enough fin. It will wander sideways like it forgot why it came in here.'];
    if (!M.trim.ok) return ['var(--warn)', 'The elevator runs out of travel before this thing balances. Bold choice.'];
    if (s.sm > 24) return ['#f2a900', 'Very nose heavy. Safe, stubborn, and allergic to climbing.'];
    if (W > 34) return ['#f2a900', 'Wing loading of a filing cabinet. Bring a long runway.'];
    if (M.tw > 1.05) return ['var(--good)', 'More thrust than weight. Point it up and it just keeps going.'];
    if (M.ld > 16) return ['var(--good)', 'Glides like it is avoiding a conversation. Dead stick landings are easy in this one.'];
    if (changed().length) return ['var(--good)', 'The solver says this flies. The solver has never paid for a propeller.'];
    return ['var(--good)', FRAMES.find(f => f.id === s.id).say];
  }
  function numbers() {
    const M = app.M, s = app.spec; say($('x-name'), s.name + (changed().length ? ' (modified)' : '')); say($('x-kind'), s.kind + ', ' + ENGINES.find(e => e.id === s.engine).name); say($('x-tname'), s.name); [...pick.children].forEach(b => b.classList.toggle('on', b.dataset.id === s.id));
    $('x-nums').innerHTML = cell('Stall speed', (M.vs*mph).toFixed(0), 'mph') + cell('Top speed', (M.vmax*mph).toFixed(0), 'mph') + cell('Best glide', M.ld.toFixed(1), 'to 1') + cell('Wing area', (M.area*1550).toFixed(0), 'sq in') + cell('Loading', (s.mass*35.274/(M.area*10.764)).toFixed(0), 'oz/sq ft') + cell('Thrust', (M.tw*100).toFixed(0), '% of weight') + cell('Aspect ratio', M.ar.toFixed(1)) + cell('Balance point', ((M.xcg-s.wingX)*39.37).toFixed(1), 'in back') + cell('Max lift coeff', M.clmax.toFixed(2));
    const [k, w] = verdict(); $('x-word').style.setProperty('--k', k); say($('x-word'), w);
  }
  /* ---------- smoke tunnel ---------- */
  const TK = [['al','Nose angle',-10,26,.5,'°'],['be','Sideslip',-20,20,1,'°'],['V','Wind',6,40,1,' m/s'],['a','Ailerons',-25,25,1,'°'],['e','Elevator',-25,25,1,'°'],['r','Rudder',-25,25,1,'°'],['f','Flaps',0,30,1,'°']];
  const tshow = (k, v) => k === 'V' ? Math.round(v*mph)+' mph' : v+'°';
  $('x-tknobs').innerHTML = TK.map(k => `<div class="kn"><label for="tk${k[0]}">${k[1]}</label><input id="tk${k[0]}" type="range" min="${k[2]}" max="${k[3]}" step="${k[4]}" value="${tun[k[0]]}"><output>${tshow(k[0], tun[k[0]])}</output></div>`).join('');
  const tset = (k, v) => { tun[k] = v; const i = $('tk'+k); i.value = v; say(i.nextElementSibling, tshow(k, v)); dirty = Math.max(dirty, 1); if (k === 'f' || k === 'a' || k === 'e' || k === 'r') pol = null; };
  TK.forEach(k => $('tk'+k[0]).oninput = e => { sweep = 0; tset(k[0], +e.target.value); });
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; tun[k] = !tun[k]; b.classList.toggle('on', tun[k]); dirty = Math.max(dirty,1); });
  $('x-sweep').onclick = () => { tset('al', -4); sweep = 1; };
  /* smoke lines are ribbons that face the camera, dashes ride the local air speed */
  const NL = 64, NP = 84, rp = new Float32Array(NL*NP*2*3), rn = new Float32Array(NL*NP*2*3), rd = new Float32Array(NL*NP*2*3), rib = new T.BufferGeometry(), pa = new T.BufferAttribute(rp,3).setUsage(T.DynamicDrawUsage), na = new T.BufferAttribute(rn,3).setUsage(T.DynamicDrawUsage), da = new T.BufferAttribute(rd,3).setUsage(T.DynamicDrawUsage), ri = [];
  for (let l = 0; l < NL; l++) for (let k = 0; k < NP-1; k++) { const o = (l*NP+k)*2; ri.push(o,o+1,o+2,o+1,o+3,o+2); } rib.setAttribute('position', pa); rib.setAttribute('nx', na); rib.setAttribute('d', da); rib.setIndex(ri);
  const rmat = new T.ShaderMaterial({ transparent:true, depthWrite:false, side:T.DoubleSide, uniforms:{ t:{ value:0 }, w:{ value:.005 } }, vertexShader:'attribute vec3 nx; attribute vec3 d; varying vec3 v; uniform float w; void main(){ vec4 a=modelViewMatrix*vec4(position,1.), b=modelViewMatrix*vec4(nx,1.); vec2 q=normalize((b-a).xy+vec2(1e-6,0.)); a.xy+=vec2(-q.y,q.x)*d.x*w*(-a.z*.28+.55); v=d; gl_Position=projectionMatrix*a; }', fragmentShader:'varying vec3 v; uniform float t; void main(){ float s=clamp((v.z-.88)/.26,0.,1.); vec3 slow=vec3(.80,.16,.03), mid=vec3(.20,.44,.64), fast=vec3(.03,.05,.33); vec3 c=s<.46?mix(slow,mid,smoothstep(0.,.46,s)):mix(mid,fast,smoothstep(.46,.95,s)); float p=fract(v.y*5.-t); float a=.22+.78*smoothstep(0.,.25,p)*(1.-smoothstep(.55,1.,p)); a*=1.-smoothstep(.55,1.,abs(v.x)); gl_FragColor=vec4(c*.97,a);\n#include <colorspace_fragment>\n }' });
  const lines = new T.Mesh(rib, rmat); lines.frustumCulled = false; rig.add(lines); const bars = new T.InstancedMesh(new T.BoxGeometry(1,1,1), new T.MeshLambertMaterial({}), 40); bars.frustumCulled = false; rig.add(bars);
  let dirty = 3, pol = null, now = null;
  function solve() {
    const M = app.M, al = tun.al*D2R, be = tun.be*D2R, u = { a:tun.a*D2R, e:tun.e*D2R, r:tun.r*D2R, f:tun.f*D2R }; now = coeffs(M, al, be, u, tun.V); app.u = u;
    const s = now.raw, oz = 3.597; $('x-tnums').innerHTML = cell('Lift', (s.L*oz).toFixed(0), 'oz') + cell('Drag', (s.D*oz).toFixed(1), 'oz') + cell('Lift / drag', (s.L/s.D).toFixed(1)) + cell('Roll', Math.round(s.M[0]*141.6)+0, 'oz in') + cell('Pitch', Math.round(s.M[2]*141.6)+0, 'oz in') + cell('Yaw', Math.round(-s.M[1]*141.6)+0, 'oz in');
    say($('x-tmsg'), now.stall > .55 ? 'Fully stalled. Gravity has the controls.' : now.stall > .18 ? 'Stall spreading. The red bars gave up first.' : s.L > app.spec.mass*G ? 'Making more lift than it weighs. It would climb.' : s.L > 0 ? 'Not enough lift to hold itself up yet.' : 'Lifting the wrong way. Technically still lifting.');
    if (tun.smoke) trace(al, be); lines.visible = tun.smoke; bar(); if (!pol) pol = polar(M, u, -10, 26, 1.5); plot();
  }
  function trace(al, be) {
    const M = app.M, sp = app.spec, V = [-Math.cos(al)*Math.cos(be), Math.sin(al)*Math.cos(be), -Math.sin(be)], g0 = M.G.slice(); for (let i = 0; i < M.N; i++) M.G[i] /= tun.V;   // unit wind
    const W = surfaces(sp).filter(s => s.kind === 'wing'), b = sp.span, up = Math.max(.55, M.L*.62), tot = up + Math.max(1.5, M.L*1.5), ds = tot/NP, o = [0,0,0], P = [0,0,0], stl = M.st.filter(q => q.sid === 'wing').sort((a,b) => a.P[2]-b.P[2]);
    for (let l = 0; l < NL; l++) {
      const tipL = l >= 42, row = l % 3, n = Math.floor(l/3), f = (n+.5)/14*2-1, ti = l-42, ts = ti%2 ? 1 : -1, ta = Math.floor(ti/2)/11*6.283, tr = .018+.03*(Math.floor(ti/2)%3), z0 = tipL ? ts*b*.49+Math.cos(ta)*tr : f*b*.47, e = Math.min(1, Math.abs(z0)/(b/2)), q = at(W[0], Math.sign(z0)||1, e), T0 = M.toBody(q.x-.25*q.c, q.y, 0), off = tipL ? Math.sin(ta)*tr : [.02,-.03,.1][row]*Math.max(.7, sp.chord/.25);
      P[0] = T0[0]-V[0]*up; P[1] = T0[1]+off-V[1]*up; P[2] = z0-V[2]*up; let age = 0, wob = 0, upper = W.map(() => 0);
      for (let k = 0; k < NP; k++) {
        const i = (l*NP+k)*6; for (let h = 0; h < 2; h++) { rp[i+h*3] = P[0]; rp[i+h*3+1] = P[1]; rp[i+h*3+2] = P[2]; rd[i+h*3] = h ? 1 : -1; rd[i+h*3+1] = age; }
        wind(M, P, V, o); let sv = Math.hypot(o[0],o[1],o[2]); const lim = 2.2; if (sv > lim) { o[0]*=lim/sv; o[1]*=lim/sv; o[2]*=lim/sv; sv = lim; } rd[i+2] = rd[i+5] = sv; age += ds/Math.max(.25,sv); const st = ds/Math.max(.35,sv);
        P[0]+=o[0]*st; P[1]+=o[1]*st; P[2]+=o[2]*st; if (wob) { P[1]+=Math.sin(k*1.9+l)*wob*ds*.75; P[2]+=Math.cos(k*1.3+l*2)*wob*ds*.6; }
        /* slide along the skin instead of passing through it */
        W.forEach((s, wi) => { const e2 = Math.abs(P[2])/(s.semi*Math.cos(s.dih)); if (e2 >= 1) return; const a = at(s, Math.sign(P[2])||1, e2), xs = M.xcg-P[0], xc = (xs-(a.x-.25*a.c))/a.c; if (xc < 0) { upper[wi] = 0; return; } if (xc > 1) return;
          const F = s.foil, x1 = Math.max(.001,xc), yt = 5*F.t*(.2969*Math.sqrt(x1)-.126*x1-.3516*x1*x1+.2843*x1**3-.1036*x1**4), yc = F.m ? (x1 < F.p ? F.m/(F.p*F.p)*(2*F.p*x1-x1*x1) : F.m/((1-F.p)**2)*(1-2*F.p+2*F.p*x1-x1*x1)) : 0, y0 = a.y-M.ycg+(yc-(x1-.25)*Math.sin(s.inc+s.twist*e2))*a.c, h = yt*a.c+.006; if (!upper[wi]) upper[wi] = P[1] >= y0 ? 1 : -1; const d = P[1]-y0; if (upper[wi] > 0 ? d < h : d > -h) P[1] = y0+h*upper[wi];
          if (upper[wi] > 0 && d < .13 && xc > .15 && wi === 0) { const q = stl[Math.min(stl.length-1, Math.max(0, Math.floor((P[2]/b+.5)*stl.length)))]; if (q.st > .4) wob = Math.min(1.6, wob+q.st*.3); } });
        const t = (M.xcg-P[0])/sp.len; if (t > 0 && t < 1 && !sp.wingOnly) { const [hw,hh,hc] = hull(sp,t), dy = (P[1]+M.ycg-hc)/(hh+.006), dz = P[2]/(hw+.006), r = Math.hypot(dy,dz); if (r < 1 && r > 1e-4) { P[1] = dy/r*(hh+.006)+hc-M.ycg; P[2] = dz/r*(hw+.006); } }
      }
      for (let k = 0; k < NP; k++) { const i = (l*NP+k)*6, j = k < NP-1 ? i+6 : i-6; for (let c = 0; c < 6; c++) rn[i+c] = k < NP-1 ? rp[j+c] : 2*rp[i+c]-rp[j+c]; }
    }
    M.G.set(g0); pa.needsUpdate = na.needsUpdate = da.needsUpdate = true;
  }
  const m4 = new T.Matrix4(), qq = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), Y = new T.Vector3(0,1,0), cg = new T.Color('#2a9d8f'), cy = new T.Color('#f2a900'), cr = new T.Color('#d7263d'), cc = new T.Color();
  function bar() {
    const M = app.M; let n = 0, mx = 1e-6; for (const q of M.st) if (q.kind !== 'fin') mx = Math.max(mx, Math.abs(q.load)); mx = Math.max(mx, app.spec.mass*G/app.spec.span*1.2);
    for (const q of M.st) { if (q.kind === 'fin') continue; const h = q.load/mx*.2, y = .02; v2.set(...q.n); qq.setFromUnitVectors(Y, v2); v1.set(q.P[0],q.P[1],q.P[2]).addScaledVector(v2, h/2+Math.sign(h)*y); m4.compose(v1, qq, v2.set(.014, Math.max(.002,Math.abs(h)), q.len*.34)); bars.setMatrixAt(n, m4); cc.copy(cg); q.st < .4 ? cc.lerp(cy, q.st*2.5) : cc.copy(cy).lerp(cr, Math.min(1,(q.st-.4)*2.5)); bars.setColorAt(n++, cc); }
    bars.count = n; bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  }
  function plot() {
    const c = $('x-polar'), g = c.getContext('2d'), W = c.width, H = c.height, X = a => 56+(a+10)/36*(W-76); let hi = .6, lo = -.3; for (const p of pol) { hi = Math.max(hi,p.CL); lo = Math.min(lo,p.CL); } hi += .15; lo -= .1; const Yy = v => 20+(hi-v)/(hi-lo)*(H-64), ml = Math.max(...pol.map(p => p.CL/p.CD)), k = hi*.86/Math.max(ml,1);
    g.clearRect(0,0,W,H); g.font = '19px B612,Verdana,sans-serif'; g.lineWidth = 1; g.fillStyle = '#5d6677'; g.strokeStyle = '#e3d9c3'; g.textAlign = 'center'; for (let a = -10; a <= 25; a += 5) { g.beginPath(); g.moveTo(X(a),20); g.lineTo(X(a),H-44); g.stroke(); g.fillText(a+'°', X(a), H-18); } g.textAlign = 'right'; for (let v = Math.ceil(lo/.4)*.4; v < hi; v += .4) { g.beginPath(); g.moveTo(56,Yy(v)); g.lineTo(W-20,Yy(v)); g.stroke(); g.fillText(v.toFixed(1), 50, Yy(v)+6); }
    const ln = (f, s, w) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); pol.forEach((p, i) => { const y = Yy(clamp(f(p),lo,hi)); i ? g.lineTo(X(p.al),y) : g.moveTo(X(p.al),y); }); g.stroke(); }; ln(p => p.CL/p.CD*k, '#e4572e', 3); ln(p => p.CL, '#1f6f8b', 6);
    g.fillStyle = '#1d2b45'; g.beginPath(); g.arc(X(tun.al), Yy(clamp(now.CL,lo,hi)), 10, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); const best = pol.reduce((a,b) => b.CL/b.CD > a.CL/a.CD ? b : a); g.textAlign = 'left'; g.fillStyle = '#a8380f'; g.fillText('best L/D '+ml.toFixed(1), X(best.al)+8, Yy(ml*k)-8);
  }
  /* ---------- drag to look, pinch to zoom ---------- */
  const ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX,e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} orb.va = 0; pinch = 0; });
  cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX-p[0], dy = e.clientY-p[1]; p[0] = e.clientX; p[1] = e.clientY; if (app.view === 'fly') return app.fly.look(dx, dy); if (ptr.size === 2) { const [a,b] = [...ptr.values()], d = Math.hypot(a[0]-b[0],a[1]-b[1]); if (pinch) orb.d = clamp(orb.d*pinch/d, .35, 1.8); pinch = d; } else { orb.a -= dx*.008; orb.b = clamp(orb.b+dy*.006, -.35, 1.5); } });
  for (const k of ['pointerup','pointercancel']) cv.addEventListener(k, e => { ptr.delete(e.pointerId); pinch = 0; }); cv.addEventListener('wheel', e => { e.preventDefault(); orb.d = clamp(orb.d*(1+e.deltaY*.001), .35, 1.8); }, { passive:false });
  /* ---------- tabs ---------- */
  function show(v) {
    if (v === app.view && app.stage) return; app.view = v; window.__lab = v === 'lab'; document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-'+v || v === 'fly' && s.id === 'v-hangar'));
    document.body.classList.toggle('flying', v === 'fly'); $('fly').classList.toggle('on', v === 'fly'); const st = $('st-'+v); if (st) { st.prepend(cv); app.stage = st; size(); } app.fly.active(v === 'fly'); dirty = 3; if (v !== 'fly') scrollTo(0, Math.min(scrollY, document.querySelector('.brand').offsetHeight));
  }
  app.show = show; document.querySelectorAll('nav button').forEach(b => b.onclick = () => show(b.dataset.v)); $('x-fly').onclick = () => show('fly');
  function size() { const s = app.stage; if (!s || !s.clientWidth) return; R.setSize(s.clientWidth, s.clientHeight, false); app.w = s.clientWidth; app.h = s.clientHeight; app.fly?.size(); } app.size = size; addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
  /* ---------- one loop for everything ---------- */
  let last = performance.now(), slow = 0; const tq = new T.Quaternion(), tq2 = new T.Quaternion(), Zz = new T.Vector3(0,0,1), zero = { a:0, e:0, r:0, f:0 }; let tilt = 0, yaw = 0;
  function frame(t) {
    requestAnimationFrame(frame); let dt = Math.min(.05, (t-last)/1000); const raw = t-last; last = t; if (document.hidden || app.view === 'lab' || app.view === 'engines') return; if (app.w !== app.stage.clientWidth || app.h !== app.stage.clientHeight) size();
    slow = raw > 27 && raw < 200 ? slow+1 : Math.max(0, slow-.5); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr-.35); R.setPixelRatio(dpr); size(); slow = 0; }
    if (app.view === 'fly') return app.fly.frame(dt, R);
    const inT = app.view === 'tunnel', sp = app.spec, M = app.M; if (inT && sweep) { tset('al', Math.min(26, +(tun.al+dt*4).toFixed(2))); $('tkal').nextElementSibling.textContent = tun.al.toFixed(0)+'°'; if (tun.al >= 22) sweep = 0; }
    if (inT && dirty) { solve(); dirty = 0; } lines.visible = inT && tun.smoke; bars.visible = inT && tun.bars; table.visible = floor.visible = !inT;
    tilt += ((inT ? tun.al*D2R : 0)-tilt)*(inT && sweep ? 1 : Math.min(1,dt*9)); yaw += ((inT ? tun.be*D2R : 0)-yaw)*Math.min(1,dt*9); rig.quaternion.copy(tq.setFromAxisAngle(Y, yaw)).multiply(tq2.setFromAxisAngle(Zz, tilt)); rmat.uniforms.t.value += dt*tun.V*.13;
    pose(T, model, inT ? app.u || zero : { a:Math.sin(t*.0013)*.18, e:Math.sin(t*.0009)*.14, r:Math.sin(t*.0011)*.2, f:0 }, inT ? .5 : 0, dt); if (!ptr.size && (!inT || tun.spin)) orb.a += dt*(inT ? .35 : .22);
    const asp = app.w/app.h, sz = Math.max(sp.span, M.L*1.1)*.5, d = orb.d*sz*(inT ? 1.05 : .9)/Math.tan(16*D2R)/Math.min(1, asp*.93)*1.12, ty = inT ? 0 : -M.gearH*.3; cam.aspect = asp; cam.position.set(Math.cos(orb.a)*Math.cos(orb.b)*d, ty+Math.sin(orb.b)*d, Math.sin(orb.a)*Math.cos(orb.b)*d); if (!inT) cam.position.y = Math.max(cam.position.y, -M.gearH+.03); cam.lookAt(inT ? -M.L*.12 : 0, ty, 0); cam.updateProjectionMatrix(); R.setClearColor(0,0); R.render(S, cam);
  }
  app.tun = tun; app.tset = tset; app.orb = orb; app.stage = $('st-hangar'); app.fly = makeFly(app); knobs(); rebuild(); size(); requestAnimationFrame(frame);
  if (location.hash.includes('fly=1')) show('fly');
}
