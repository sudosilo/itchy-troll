// PURPLE EDIT: every model and texture is built in code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const R = .55;
const cache = {};
export const lam = (c, o={}) => { const k = c+JSON.stringify(o); return cache[k] ||= new THREE.MeshLambertMaterial({ color:c, flatShading:true, ...o }); };
export const std = (c, o={}) => { const k = 's'+c+JSON.stringify(o); return cache[k] ||= new THREE.MeshStandardMaterial({ color:c, roughness:.4, metalness:0, ...o }); };
export function mesh(g, m, x=0, y=0, z=0, cast=true){ const o = new THREE.Mesh(g, m); o.position.set(x,y,z); o.castShadow = cast; o.receiveShadow = true; return o; }
export const box = (w,h,d,m,x,y,z,c) => mesh(new THREE.BoxGeometry(w,h,d), m, x,y,z,c);
export const cyl = (a,b,h,m,x,y,z,n=12) => mesh(new THREE.CylinderGeometry(a,b,h,n), m, x,y,z);

export function tex(w, h, draw, rep){ const c = document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep){ t.wrapS=t.wrapT=THREE.RepeatWrapping; } return t; }
let woodT;
export function wood(){ return woodT ||= tex(512, 512, (g,w,h)=>{
  const cols = ['#e9b872','#e2ab62','#efc383','#dda257','#e6b36c'];
  const n = 13; for (let i=0;i<n;i++){ for (let j=0;j<3;j++){ g.fillStyle = cols[(i*3+j*2+i*j)%5]; const y=((i%3)*70+j*h/3)%h; g.fillRect(i*w/n, y, w/n+1, h/3+1); if (y+h/3>h) g.fillRect(i*w/n, y-h, w/n+1, h/3+1); g.fillStyle='rgba(110,60,20,.35)'; g.fillRect(i*w/n, y, w/n, 2);} }
  g.globalAlpha=.1; g.strokeStyle='#7a4312'; for (let i=0;i<240;i++){ const x=Math.random()*w,y=Math.random()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.random()*3-1.5,y+30+Math.random()*70); g.stroke(); }
  g.globalAlpha=1; g.fillStyle='rgba(110,60,20,.5)'; for (let i=1;i<n;i++) g.fillRect(i*w/n-1,0,1.6,h);
}, true); }
export function sign(text, w, h, bg, fg, sub){
  const pw = 512, ph = Math.round(512*h/w);
  const t = tex(pw, ph, g=>{ g.fillStyle=bg; g.fillRect(0,0,pw,ph); g.strokeStyle=fg; g.lineWidth=8; g.strokeRect(14,14,pw-28,ph-28); g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle';
    let s = ph*(sub?.5:.66); g.font=`${s}px "League Gothic"`; while (g.measureText(text).width>pw-70){ s-=4; g.font=`${s}px "League Gothic"`; } g.fillText(text, pw/2, ph*(sub?.4:.53));
    if (sub){ let q=ph*.2; g.font=`${q}px "League Gothic"`; while (g.measureText(sub).width>pw-70){ q-=2; g.font=`${q}px "League Gothic"`; } g.fillText(sub, pw/2, ph*.77); } });
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshLambertMaterial({ map:t }));
}
export function board(text, w, h, bg, fg, sub){ const g = new THREE.Group(); const s = sign(text,w,h,bg,fg,sub); s.position.set(0,2.2+h/2,.09); g.add(s, box(w+.2,h+.2,.14,lam(0x6b4a32),0,2.2+h/2,0), box(.22,2.4,.22,lam(0x6b4a32),-w*.36,1.1,0), box(.22,2.4,.22,lam(0x6b4a32),w*.36,1.1,0)); return g; }

// pin with a worried little face
function tint(g, fn){ const p = g.attributes.position, c = new Float32Array(p.count*3), k = new THREE.Color(); for (let i=0;i<p.count;i++){ k.set(fn(p.getX(i),p.getY(i),p.getZ(i))); c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b; } g.setAttribute('color', new THREE.BufferAttribute(c,3)); return g; }
let pinG, pinM, pinGold;
export function pinMesh(gold){
  if (!pinG){
    const pr = [[0,-.75],[.17,-.75],[.2,-.7],[.27,-.5],[.305,-.3],[.3,-.12],[.26,.06],[.19,.22],[.145,.3],[.144,.301],[.133,.355],[.133,.356],[.13,.4],[.13,.401],[.137,.45],[.138,.451],[.16,.52],[.175,.6],[.165,.68],[.12,.74],[0,.765]].map(a=>new THREE.Vector2(...a));
    const l = tint(new THREE.LatheGeometry(pr, 18), (x,y)=> (y>.3005&&y<.3555)||(y>.4005&&y<.4505) ? 0xd8243c : 0xffffff);
    const parts = [l]; const add = (g,x,y,z,c)=>{ g.translate(x,y,z); parts.push(tint(g,()=>c)); };
    for (const s of [-1,1]){ add(new THREE.SphereGeometry(.055,8,6), s*.065,.61,.15,0xffffff); add(new THREE.SphereGeometry(.032,8,6), s*.065,.605,.195,0x15131c); }
    const m = new THREE.TorusGeometry(.05,.013,5,10,Math.PI); add(m,0,.495,.158,0x15131c);
    pinG = mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
    pinM = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.28 });
    pinGold = new THREE.MeshStandardMaterial({ vertexColors:true, color:0xffc02e, roughness:.2, metalness:.35 });
  }
  const o = new THREE.Mesh(pinG, gold?pinGold:pinM); o.castShadow = true; o.receiveShadow = true; return o;
}

// aliens
const eyeW = () => std(0xffffff,{roughness:.15}), eyeB = () => std(0x14121b,{roughness:.1});
export function hatMesh(id){
  const g = new THREE.Group();
  if (id==='cone'){ g.add(cyl(.05,.24,.6,lam(0xff6a1a),0,.32,0,14), cyl(.13,.175,.13,lam(0xffffff),0,.34,0,14), box(.58,.05,.58,lam(0xff6a1a),0,.02,0)); }
  if (id==='cowboy'){ const b = mesh(new THREE.SphereGeometry(.5,18,8), lam(0x8a5a33),0,.05,0); b.scale.set(1.25,.09,.85); g.add(b, cyl(.2,.28,.34,lam(0x9a673c),0,.22,0,12), cyl(.285,.29,.07,lam(0x2a49c9),0,.1,0,12)); }
  if (id==='propeller'){ const c = mesh(new THREE.SphereGeometry(.36,14,8,0,6.29,0,1.57), lam(0x2a49c9),0,-.04,0); const p = new THREE.Group(); p.name='prop'; p.position.y=.42; p.add(box(.7,.03,.11,lam(0xffd23a)), mesh(new THREE.SphereGeometry(.05,8,6),lam(0xd8243c))); g.add(c, cyl(.02,.02,.12,lam(0x333333),0,.36,0,6), p); }
  if (id==='crown'){ const m = std(0xffc02e,{metalness:.5,roughness:.25,side:THREE.DoubleSide}); g.add(mesh(new THREE.CylinderGeometry(.33,.27,.2,14,1,true),m,0,.1,0)); for(let i=0;i<7;i++){ const a=i/7*6.283; g.add(cyl(0,.075,.2,m,Math.cos(a)*.32,.28,Math.sin(a)*.32,4)); } g.rotation.z=.12; }
  return g;
}
export function alien(c, hat='none'){
  const g = new THREE.Group(), skin = std(c.color,{roughness:.32}), dark = std(c.dark,{roughness:.5});
  const body = mesh(new THREE.SphereGeometry(R,28,20), skin); g.add(body);
  for (let i=0;i<9;i++){ const v = new THREE.Vector3().setFromSphericalCoords(R*.93, .9+((i*2.4)%1.9), Math.PI*.55+i*.62); const s = mesh(new THREE.SphereGeometry(.07+((i*7)%4)*.022,8,6), dark, v.x,v.y,v.z,false); g.add(s); }
  const eyes = []; const eye = (x,y,r)=>{ const z = Math.sqrt(Math.max(.01,R*R-x*x-y*y)); const e = new THREE.Group(); e.position.set(x,y,z*.88); e.add(mesh(new THREE.SphereGeometry(r,16,12), eyeW(),0,0,0,false)); const p = mesh(new THREE.SphereGeometry(r*.55,12,10), eyeB(),0,0,r*.58,false); const gl = mesh(new THREE.SphereGeometry(r*.16,6,5), new THREE.MeshBasicMaterial({color:0xffffff}), r*.2,r*.25,r*1.06,false); p.name='pupil'; e.add(p,gl); const lid = mesh(new THREE.SphereGeometry(r*1.08,14,8,0,6.29,0,1.25), skin,0,0,0,false); lid.rotation.x=-.5; e.add(lid); e.lid=lid; g.add(e); eyes.push(e); };
  if (c.id==='glorb') eye(0,.1,.25);
  if (c.id==='mass'){ eye(-.17,.12,.13); eye(.17,.12,.13); }
  if (c.id==='tripps'){ eye(-.25,.07,.14); eye(0,.2,.14); eye(.25,.07,.14); }
  if (c.id==='skip'){ eye(-.16,.17,.18); eye(.16,.17,.18); }
  if (c.id==='volta') for(let i=0;i<5;i++){ const a=i/5*6.283+1.57; eye(Math.cos(a)*.24,Math.sin(a)*.22+.03,.1); }
  if (c.id==='void'){ eye(0,.13,.2); }
  const mouth = mesh(new THREE.TorusGeometry(.12,.028,6,14,Math.PI), eyeB(), 0,-.15,.5,false); mouth.rotation.z = Math.PI; mouth.rotation.y=0; if (c.id==='mass'||c.id==='void'){ mouth.scale.y=.35; } g.add(mouth);
  if (c.id==='glorb'||c.id==='skip') for (const s of (c.id==='skip'?[-1,1]:[0])){ g.add(mesh(new THREE.TorusGeometry(.12,.022,6,12,2.4),dark,s*.22,.56,0), mesh(new THREE.SphereGeometry(.075,10,8),std(0xff4f8b),s*.22+.1,.68,0)); }
  if (c.id==='volta') for(let i=0;i<8;i++){ const a=i/8*6.283; const k = cyl(0,.09,.26,dark,Math.cos(a)*.38,.46,Math.sin(a)*.38,5); k.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6); g.add(k); }
  if (c.id==='void'){ const ring = mesh(new THREE.TorusGeometry(.78,.05,6,36),std(0xffc6f0),0,0,0); ring.rotation.x=1.3; g.add(ring); }
  if (c.id==='mass'){ const b = mesh(new THREE.TorusGeometry(.545,.05,8,28),dark,0,-.05,0); b.rotation.x=1.57; g.add(b); }
  if (hat!=='none'){ const h = hatMesh(hat); h.position.y=.47; g.add(h); }
  g.userData.eyes = eyes; g.userData.prop = g.getObjectByName('prop');
  return g;
}
export function face(a, t, lx=0, ly=0){ const blink = (t%3.7)<.13 || (t%6.1)<.11; for (const e of a.userData.eyes){ e.lid.rotation.x = blink? .75 : -.5; e.rotation.y += (lx-e.rotation.y)*.15; e.rotation.x += (ly-e.rotation.x)*.15; } if (a.userData.prop) a.userData.prop.rotation.y = t*9; }

// the moon, with a parking boot on it
export function moon(r=4, booted=true){
  const g = new THREE.Group(); const geo = new THREE.SphereGeometry(r, 56, 38), p = geo.attributes.position, v = new THREE.Vector3(); const cr = [];
  let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  for (let i=0;i<26;i++) cr.push([new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(), .1+rnd()*.3]);
  cr.push([new THREE.Vector3(-.3,.45,.85).normalize(),.36],[new THREE.Vector3(.5,.35,.8).normalize(),.24]);
  const col = new Float32Array(p.count*3), a = new THREE.Color(0xfff6ee), b = new THREE.Color(0xd9b8d8), k = new THREE.Color();
  for (let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).normalize(); let h=0, m=0; for (const [c,s] of cr){ const d=v.angleTo(c)/s; if (d<1){ h-= (1-d*d)*s*.32; m=Math.max(m,1-d*d*.6);} else if (d<1.3) h+=(1.3-d)*s*.22; } k.copy(a).lerp(b,Math.min(1,m)); col.set([k.r,k.g,k.b],i*3); v.multiplyScalar(r*(1+h)); p.setXYZ(i,v.x,v.y,v.z); }
  geo.setAttribute('color', new THREE.BufferAttribute(col,3)); geo.computeVertexNormals();
  g.add(mesh(geo, new THREE.MeshLambertMaterial({ vertexColors:true })));
  if (booted){
    const y = lam(0xffc400), bt = new THREE.Group(); bt.name='boot';
    const arc = mesh(new THREE.TorusGeometry(r*1.04,r*.07,8,30,2.1), y); arc.rotation.set(0,Math.PI/2,0); arc.rotation.order='YXZ'; arc.rotation.y=-Math.PI/2+.1; arc.rotation.z=2.6;
    const d = cyl(r*.34,r*.34,r*.16,y,0,-r*.32,r*1.0,20); d.rotation.x=Math.PI/2+.3; const lock = cyl(r*.1,r*.1,r*.2,lam(0x3a3a44),0,-r*.32,r*1.07,10); lock.rotation.x=Math.PI/2+.3;
    const arm = box(r*.16,r*.95,r*.16,y,0,-r*.72,r*.86); arm.rotation.x=.45; const foot=box(r*1.0,r*.14,r*.55,y,0,-r*1.0,r*.55);
    const tk = sign('Ticket', r*.42,r*.56,'#ffffff','#d8243c','Large vehicle'); tk.position.set(r*.58,-r*.02,r*.88); tk.rotation.set(0,.5,.1);
    bt.add(arc,d,lock,arm,foot,tk); g.add(bt);
  }
  return g;
}

export function car(c, tow){
  const g = new THREE.Group(), m = lam(c), gl = lam(0xbfeaf5), bk = lam(0x2b2a33);
  if (tow){ g.add(box(4.6,.5,1.9,lam(0x4a4a55),0,.55,0), box(1.5,1.3,1.9,m,1.5,1.35,0), box(.1,.6,1.5,gl,2.27,1.55,0), box(.3,.18,1.2,lam(0xff6a1a),1.5,2.1,0)); const b=box(2.8,.22,.3,m,-.9,1.6,0); b.rotation.z=-.5; g.add(b,cyl(.03,.03,1.1,bk,-2.05,1.7,0,5)); }
  else g.add(box(3.6,.65,1.8,m,0,.68,0), box(1.9,.6,1.6,m,-.15,1.25,0), box(1.94,.42,1.4,gl,-.15,1.27,0), box(1.5,.42,1.64,gl,-.15,1.27,0), box(.08,.18,.35,lam(0xfff3b0),1.8,.75,.6), box(.08,.18,.35,lam(0xfff3b0),1.8,.75,-.6));
  for (const x of [-1.15,1.2]) for (const z of [-.85,.85]){ const w=cyl(.36,.36,.26,bk,x*(tow?1.25:1),.36,z,14); w.rotation.x=1.57; g.add(w); }
  return g;
}
export function cactus(s=1, barrel){
  const m = lam(barrel?0x3f9b57:0x4aa564), g = new THREE.Group();
  if (barrel){ const b = mesh(new THREE.SphereGeometry(.62,10,8), m,0,.62,0); b.scale.y=1.25; g.add(b); for(let i=0;i<5;i++){const a=i*1.257; g.add(mesh(new THREE.SphereGeometry(.1,6,5),lam(0xff5f9a),Math.cos(a)*.18,1.38,Math.sin(a)*.18));} return g; }
  g.add(cyl(.28,.32,3,m,0,1.5,0,8), mesh(new THREE.SphereGeometry(.28,8,6),m,0,3,0)); for (const s2 of [-1,1]){ const y=s2>0?1.7:1.3; const a=cyl(.18,.18,.8,m,s2*.55,y,0,7); a.rotation.z=1.57; g.add(a,cyl(.18,.18,1.1,m,s2*.9,y+.5,0,7),mesh(new THREE.SphereGeometry(.18,7,5),m,s2*.9,y+1.05,0)); } g.scale.setScalar(s); return g;
}
export function trailer(c){ const g=new THREE.Group(); g.add(box(7,2.4,2.6,lam(0xfdf6ea),0,1.7,0), box(7.05,.5,2.65,lam(c),0,1.2,0), box(7.4,.2,3,lam(0xd8cfc4),0,3,0), box(.9,1.7,.1,lam(0x8a5a33),1,1.4,1.32)); for(const x of [-2.2,-.6,2.6]) g.add(box(.9,.7,.1,lam(0xaee3f2),x,2,1.32)); return g; }
export function flamingo(){ const p=lam(0xff6fa5), g=new THREE.Group(); const b=mesh(new THREE.SphereGeometry(.28,8,6),p,0,.95,0); b.scale.set(1.4,.9,.8); const n=mesh(new THREE.TorusGeometry(.2,.055,6,10,3.6),p,.4,1.25,0); g.add(b,n,cyl(.02,.02,.8,lam(0x444444),0,.4,0,5),mesh(new THREE.SphereGeometry(.09,7,5),p,.5,1.46,0)); return g; }
export function mesa(w,h,c){ const g=new THREE.Group(); const a=[c, new THREE.Color(c).multiplyScalar(.88).getHex(), new THREE.Color(c).lerp(new THREE.Color(0xffffff),.18).getHex()]; let y=0; for(let i=0;i<3;i++){ const hh=h*[.5,.3,.2][i], r=w*[1,.8,.74][i]; g.add(mesh(new THREE.CylinderGeometry(r*.86,r,hh,9),lam(a[i]),0,y+hh/2,0,false)); y+=hh; } return g; }
export function spectators(list){
  const n=list.length, body=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.3,.62,3,9), new THREE.MeshLambertMaterial(), n), head=new THREE.InstancedMesh(new THREE.SphereGeometry(.24,10,8), new THREE.MeshLambertMaterial(), n), hat=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.34,.16,9), new THREE.MeshLambertMaterial(), n);
  const cs=[0xd8243c,0x2a49c9,0xffb320,0x1fa38a,0xffffff,0xf06fa0,0x6a4bc0,0x7fc4e8], sk=[0x8d5a3a,0xf0c49b,0xc98f62,0x5f3a26,0xe5ae83], k=new THREE.Color();
  list.forEach((p,i)=>{ p.ph=Math.random()*6; p.sp=.8+Math.random()*.7; body.setColorAt(i,k.set(cs[i*5%8])); head.setColorAt(i,k.set(sk[i*3%5])); hat.setColorAt(i,k.set(cs[(i*3+2)%8])); });
  body.castShadow=true; const g=new THREE.Group(); g.add(body,head,hat); const m=new THREE.Matrix4(); [body,head,hat].forEach(o=>o.frustumCulled=false);
  g.userData.tick=(t,hype)=>{ list.forEach((p,i)=>{ const j=Math.abs(Math.sin(t*p.sp*(2+hype*5)+p.ph))*(.04+hype*.75), w=Math.sin(t*p.sp+p.ph)*.06; m.makeRotationZ(w); m.setPosition(p.x,p.y+.62+j,p.z); body.setMatrixAt(i,m); m.setPosition(p.x-w*.6,p.y+1.38+j*1.05,p.z); head.setMatrixAt(i,m); m.setPosition(p.x-w*.8,p.y+(p.ph>3?1.6:0)+j*1.15,p.z); hat.setMatrixAt(i,m); }); body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=hat.instanceMatrix.needsUpdate=true; };
  g.userData.tick(0,0); return g;
}
