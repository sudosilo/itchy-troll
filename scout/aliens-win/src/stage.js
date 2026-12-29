// PURPLE EDIT: physics world plus the ten venues.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import * as M from './models.js';
import { VENUES } from './story.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const BAKED = new THREE.MeshLambertMaterial({ vertexColors:true, flatShading:true });
const { lam, std, box, cyl, mesh } = M;
export const DT = 1/60, W = 5.2;
const Q = new THREE.Quaternion(), E = new THREE.Euler();

export class Stage {
  constructor(scene){ this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.world = null; }
  reset(){
    this.group.traverse(o=>{ if (o.isMesh) { if (o.isInstancedMesh) o.dispose(); o.geometry.dispose(); if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } } });
    this.scene.remove(this.group); this.group = new THREE.Group(); this.scene.add(this.group);
    if (this.world) this.world.free();
    this.world = new RAPIER.World({x:0,y:-22,z:0}); this.world.timestep = DT; this.world.numSolverIterations = 6;
    this.syncs = []; this.movers = []; this.pins = []; this.balls = []; this.t = 0; this.tickers = []; this.bonus = []; this.groundY = -1.4; this.wet = null; this.deckZones = []; this.pinMass = 1;
  }
  sync(body, m){ const p = body.translation(), q = body.rotation(); const s = { body, m, p0:new THREE.Vector3(p.x,p.y,p.z), p1:new THREE.Vector3(p.x,p.y,p.z), q0:new THREE.Quaternion(q.x,q.y,q.z,q.w), q1:new THREE.Quaternion(q.x,q.y,q.z,q.w) }; m.position.copy(s.p1); m.quaternion.copy(s.q1); this.syncs.push(s); return s; }
  drop(body){ const i = this.syncs.findIndex(s=>s.body===body); if (i>=0){ this.group.remove(this.syncs[i].m); this.syncs.splice(i,1); } this.world.removeRigidBody(body); }
  step(){
    this.t += DT; for (const f of this.movers) f(this.t);
    this.world.step();
    for (const s of this.syncs){ const p=s.body.translation(), q=s.body.rotation(); if (s.snap){ s.p0.set(p.x,p.y,p.z); s.snap=false; } else s.p0.copy(s.p1); s.q0.copy(s.q1); s.p1.set(p.x,p.y,p.z); s.q1.set(q.x,q.y,q.z,q.w); }
  }
  render(a){ for (const s of this.syncs){ s.m.position.lerpVectors(s.p0,s.p1,a); s.m.quaternion.slerpQuaternions(s.q0,s.q1,a); } }
  // fixed box, optional visual
  solid(w,h,d,x,y,z,o={}){
    E.set(o.rx||0,o.ry||0,o.rz||0); Q.setFromEuler(E);
    const c = RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation({x:Q.x,y:Q.y,z:Q.z,w:Q.w}).setFriction(o.fr??.6).setRestitution(o.re??.1);
    this.world.createCollider(c);
    if (o.m){ const v = box(w,h,d,o.m,x,y,z,o.cast??false); v.quaternion.copy(Q); this.group.add(v); return v; }
  }
  post(r,h,x,y,z,re=.6){ this.world.createCollider(RAPIER.ColliderDesc.cylinder(h/2,r).setTranslation(x,y+h/2,z).setRestitution(re).setFriction(.2)); }
  // wood deck from z0 (near) to z1 (far)
  deck(z0,z1,o={}){
    const w=o.w||W, x=o.x||0, y0=o.y0??o.y??0, y1=o.y1??y0, len=Math.hypot(z0-z1,y1-y0), rx=Math.atan2(y1-y0,z0-z1), th=.36;
    const zc=(z0+z1)/2, yc=(y0+y1)/2, nx=Math.sin(rx), ny=Math.cos(rx);
    const v = this.solid(w,th,len,x,yc-ny*th/2,zc-nx*th/2,{rx,fr:o.fr,m:lam(0xb87a45)});
    const t = M.wood().clone(); t.needsUpdate=true; t.repeat.set(w/W,len/8);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w,len), new THREE.MeshStandardMaterial({ map:t, roughness:o.wet?.06:.3, color:o.wet?0xcfeaf0:0xffffff, envMapIntensity:o.wet?1.4:.55 })); top.receiveShadow=true;
    top.rotation.x=-Math.PI/2+rx; top.position.set(x,yc+.006,zc); this.group.add(top);
    const gy=this.groundY; for (let z=z0-.6;z>z1;z-=4){ const y=y0+(y1-y0)*((z0-z)/(z0-z1))-.3; const h=y-gy; if(h>.1) for(const s of [-1,1]) this.group.add(box(.22,h,.22,lam(0x8a5a33),x+s*(w/2-.25),gy+h/2,z)); }
    return v;
  }
  rail(z0,z1,x,o={}){ const c=o.c||0x2a49c9, y0=o.y0??0,y1=o.y1??y0,len=Math.hypot(z0-z1,y1-y0),rx=Math.atan2(y1-y0,z0-z1); this.solid(.22,.62,len,x,(y0+y1)/2+.24,(z0+z1)/2,{rx,re:.45,fr:.05,m:lam(c),cast:true}); }
  mover(shape, m, fn){
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); const cols = Array.isArray(shape)?shape:[shape];
    for (const c of cols) this.world.createCollider(c.setRestitution(.35).setFriction(.3), b);
    const st = { x:0,y:0,z:0,rx:0,ry:0,rz:0 }; fn(st,0); E.set(st.rx,st.ry,st.rz); Q.setFromEuler(E); b.setTranslation(st,true); b.setRotation({x:Q.x,y:Q.y,z:Q.z,w:Q.w},true);
    this.group.add(m); const s = this.sync(b,m);
    this.movers.push(t=>{ const ox=st.x; fn(st,t); E.set(st.rx,st.ry,st.rz); Q.setFromEuler(E); const q={x:Q.x,y:Q.y,z:Q.z,w:Q.w}; if (Math.abs(st.x-ox)>6){ b.setTranslation(st,true); s.snap=true; } b.setNextKinematicTranslation(st); b.setNextKinematicRotation(q); });
    return b;
  }
  addPin(x,y,z,gold){
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y+.752,z).setCcdEnabled(false).setAngularDamping(.5).setLinearDamping(.12));
    const pts=[]; for (const [r,h] of [[.18,-.75],[.27,-.5],[.3,-.24],[.27,.04],[.14,.3]]) for (let i=0;i<10;i++) pts.push(Math.cos(i*.6283)*r,h,Math.sin(i*.6283)*r);
    const pm=this.pinMass; this.world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(pts)).setMass(.86*pm).setFriction(.45).setRestitution(.35), b);
    this.world.createCollider(RAPIER.ColliderDesc.ball(.17).setTranslation(0,.58,0).setMass(.14*pm).setFriction(.35).setRestitution(.35), b);
    const m = M.pinMesh(gold); this.group.add(m); this.sync(b,m); b.sleep && b.sleep();
    const p = { b, m, gold, home:[x,y,z], down:false, v:0 }; this.pins.push(p); return p;
  }
  clearPins(){ for (const p of this.pins) this.drop(p.b); this.pins=[]; }
  rackPins(){ this.clearPins(); const g = Math.floor(Math.random()*this.spots.length); this.spots.forEach((s,i)=>this.addPin(s[0]+(Math.random()-.5)*.09,s[1],s[2]+(Math.random()-.5)*.09,i===g)); }
  isDown(p){ const q=p.b.rotation(), t=p.b.translation(); const up=1-2*(q.x*q.x+q.z*q.z); return up<.82 || t.y<p.home[1]+.752-.25; }
  addBall(c, x, y, z, m, scale=1){
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setCcdEnabled(true).setLinearDamping(.03).setAngularDamping(.15));
    const col = this.world.createCollider(RAPIER.ColliderDesc.ball(M.R*scale).setMass(c.mass*scale).setFriction(.55).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setRestitution(.25), b);
    this.group.add(m); const s = this.sync(b,m); const o = { b, col, m, s, r:M.R*scale, mass:c.mass*scale, dead:false, slow:0, low:0, v:new THREE.Vector3() }; this.balls.push(o); return o;
  }
  clearBalls(){ for (const b of this.balls) this.drop(b.b); this.balls=[]; }

  // merge scenery that never moves so a phone draws it in a handful of calls
  bake(){
    const live=new Set(this.syncs.map(x=>x.m)); if(this.moon) live.add(this.moon); const groups=new Map(), gone=[]; this.group.updateMatrixWorld(true);
    const walk=o=>{ if(live.has(o)) return; if(o.isMesh&&!o.isInstancedMesh&&o.material.isMeshLambertMaterial&&!o.material.map&&!o.material.vertexColors&&!o.material.transparent){ const k=o.castShadow?'c':'n'; if(!groups.has(k)) groups.set(k,[]); let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.deleteAttribute('uv'); const n=g.attributes.position.count,c=new Float32Array(n*3),m=o.material.color; for(let i=0;i<n;i++) c.set([m.r,m.g,m.b],i*3); g.setAttribute('color',new THREE.BufferAttribute(c,3)); groups.get(k).push(g); gone.push(o); } for(const ch of [...o.children]) walk(ch); };
    walk(this.group); for(const o of gone) o.parent.remove(o);
    for(const [k,gs] of groups){ const m=new THREE.Mesh(mergeGeometries(gs),BAKED); m.castShadow=k==='c'; m.receiveShadow=true; m.userData.baked=true; this.group.add(m); gs.forEach(g=>g.dispose()); }
  }
  build(id, titleMode){
    this.reset(); const G=this.group, v=VENUES.find(x=>x.id===id)||VENUES[0]; this.id=id; const [, , gc] = v.sky;
    const add=(o,x,y,z,ry=0,s)=>{ o.position.set(x,y,z); o.rotation.y=ry; if(s) o.scale.setScalar(s); G.add(o); return o; };
    this.pinZ=-27; this.floor=0; const c = RAPIER.ColliderDesc;
    if (id==='spill') this.groundY=-5.7;
    const rack=(x,y,z,rows=4,dx=1.22,dz=1.06)=>{ const s=[]; for(let r=0;r<rows;r++) for(let i=0;i<=r;i++) s.push([x+(i-r/2)*dx,y,z-r*dz]); return s; };
    const L = {
      lot:()=>{ this.deck(3,-33); for(const s of [-1,1]) this.rail(-4,-24,s*(W/2+.1)); for(let i=0;i<7;i++) for(const s of [-1,1]) if(i%3!==1||s>0) add(M.car([0xd8243c,0x2a49c9,0xffb320,0x1fa38a,0xffffff][(i*2+(s>0?1:0))%5]), s*(10.5+(i%2)*.3), -1.4, -3-i*3.6, s>0?Math.PI:0); add(M.board('Lanes',5,1.7,'#d8243c','#ffffff','Shoes required, both'),-7.5,-1.4,-36,.25); },
      drive:()=>{ this.deck(3,-33); const road=lam(0x5b5964); for(const z of [-10,-17]){ this.solid(40,.34,3,0,-.175,z,{m:road,fr:.8}); for(let x=-18;x<20;x+=3) G.add(box(1.2,.02,.12,lam(0xffe27a),x,.012,z,false)); }
        const cs=[0xd8243c,0x1fa38a,0xffb320,0x6a4bc0]; [[-10,1,0],[-10,1,.5],[-17,-1,.2],[-17,-1,.72]].forEach(([z,d,o],i)=>this.mover(c.cuboid(1.8,.75,.9).setTranslation(0,.75,0), M.car(cs[i]), (s,t)=>{ const f=((t*.17+o)%1); s.x=(f*38-19)*d; s.y=0; s.z=z; s.ry=d>0?0:Math.PI; }));
        G.add(box(6,3.4,5,lam(0xffffff),-10.5,.3,-25), box(6.6,.5,5.6,lam(0xd8243c),-10.5,2.2,-25), box(.1,1.2,1.8,lam(0xaee3f2),-7.46,.6,-24)); add(M.board('Order Here',4.4,2,'#ffd23a','#1c1a22','It will be wrong'),8.2,-1.4,-24,-.35); },
      cactus:()=>{ this.deck(3,-33); const put=(x,z)=>{ add(M.cactus(1,true),x,0,z,x*2); this.post(.6,1.5,x,0,z,.75); }; put(0,-8.5); put(-1.95,-20.5); put(1.95,-20.5); for(let i=0;i<16;i++) add(M.cactus(.7+(i*7%5)*.16),(i%2?1:-1)*(8+(i*37%9)),-1.4,-2-i*2.7,i); },
      trailer:()=>{ this.pinZ=-28; this.deck(3,-8); this.deck(-8,-13,{y0:0,y1:1.25}); this.deck(-17.6,-34); this.solid(5.4,.1,.1,0,1.2,-13,{m:lam(0xd8243c)}); add(M.trailer(0x1fa38a),0,-2.6,-15.4); for(let i=0;i<4;i++) for(const s of [-1,1]) add(M.trailer([0xf06fa0,0x2a49c9,0xffb320,0x6a4bc0][(i+(s>0?2:0))%4]), s*13.5, -1.4, -6-i*8.5, -s*Math.PI/2); for(let i=0;i<14;i++) add(M.flamingo(),(i%2?1:-1)*(3.6+(i*13%4)*.35),-1.4,-1-i*2.2,i*1.7); add(M.board('No Visitors',4,2,'#ffffff','#1fa38a','Or trees, or joy'),-7,-1.4,-35,.3); },
      wash:()=>{ this.deck(3,-33); this.wet=[-5,-24]; { const t=new THREE.Mesh(new THREE.PlaneGeometry(W,19),new THREE.MeshStandardMaterial({color:0xbfeaf7,transparent:true,opacity:.42,roughness:.04,envMapIntensity:2})); t.rotation.x=-Math.PI/2; t.position.set(0,.02,-14.5); G.add(t); } for(const s of [-1,1]) this.rail(-5,-24,s*(W/2+.1),{c:0xffffff}); const cols=[0x2a9fd8,0xff4f8b];
        [[-7.6,-1.65,1.5],[-20.4,1.65,-1.5]].forEach(([z,x,w],i)=>{ const g=new THREE.Group(); g.add(cyl(.34,.34,2.6,lam(0xffffff),0,1.3,0,12)); const sh=[c.cylinder(1.3,.36).setTranslation(0,1.3,0)]; for(let k=0;k<3;k++){ const a=k*2.094; for(let j=0;j<4;j++){ const b=box(1.25,.42,.3,lam(j%2?cols[i]:0xffffff),Math.cos(a)*.8,.4+j*.55,-Math.sin(a)*.8); b.rotation.y=a; g.add(b);} const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,0)); sh.push(c.cuboid(.63,1,.15).setTranslation(Math.cos(a)*.8,1.1,-Math.sin(a)*.8).setRotation({x:q.x,y:q.y,z:q.z,w:q.w})); } this.mover(sh,g,(s,t)=>{ s.x=x; s.z=z; s.ry=t*w; }); });
        for(const z of [-4.6,-14,-23.4]){ G.add(box(.4,5.6,.4,lam(0x2a49c9),-3.6,1.4,z),box(.4,5.6,.4,lam(0x2a49c9),3.6,1.4,z),box(7.6,.5,.6,lam(0xffffff),0,4.3,z)); } add(M.board('Car Wash',4.6,2,'#2a49c9','#ffffff','No moons'),7.6,-1.4,-30,-.35);
        this.tickers.push((t,fx)=>{ if(Math.random()<.5) fx(-2.5+Math.random()*5,2+Math.random(),-8-Math.random()*13); }); },
      spill:()=>{ this.pinZ=-30; this.floor=-4.3; this.deck(3,-4); this.deck(-4,-24,{y0:0,y1:-4.3}); this.deck(-24,-36,{y:-4.3}); for(const s of [-1,1]) this.rail(-4,-24,s*(W/2+.1),{y0:0,y1:-4.3,c:0xb9bfc9}); const y=z=>-4.3*(-4-z)/20; for(const [x,z] of [[-1.35,-9],[1.35,-9],[0,-14],[-1.95,-19.5],[1.95,-19.5]]){ this.post(.32,1.6,x,y(z)-.2,z,.7); G.add(cyl(.32,.32,1.4,lam(0xffb320),x,y(z)+.5,z,14),cyl(.34,.34,.25,lam(0xffffff),x,y(z)+.8,z,14)); }
        for(const s of [-1,1]){ const w=box(9,5.4,22,lam(0xcfd3da),s*9.4,-3.6,-13); G.add(w); for(let i=0;i<4;i++) G.add(box(.15,3.6,1.6,lam(0xaab0ba),s*4.85,-3,-6-i*5)); } add(M.board('Dam',3,1.8,'#ffffff','#2a49c9','Yes, we know'),6.6,-5.7,-33,-.4); },
      storage:()=>{ this.deck(3,-33); [[-9.5,.9,0],[-18,.9,-.42]].forEach(([z,w,o],i)=>{ const g=new THREE.Group(), gap=2.7, bw=4.4; for(const s of [-1,1]){ g.add(box(bw,1.9,.3,lam(0xff7a2a),s*(gap/2+bw/2),.98,0)); for(let k=0;k<4;k++) g.add(box(bw,.05,.36,lam(0xc9540f),s*(gap/2+bw/2),.35+k*.42,0)); } this.mover([-1,1].map(s=>c.cuboid(bw/2,.95,.15).setTranslation(s*(gap/2+bw/2),.98,0)),g,(s,t)=>{ s.x=Math.sin(t*w+o)*1.35; s.z=z; }); for(const s of [-1,1]) G.add(box(.4,4,.5,lam(0xffffff),s*2.95,.6,z+.5)); G.add(box(6.4,.6,.5,lam(0xffffff),0,2.6,z+.5)); }); for(const s of [-1,1]) for(let i=0;i<7;i++){ G.add(box(3,3.4,4,lam(0xfaf0e2),s*11.5,.3,-3-i*4.3),box(.1,2.5,3,lam([0xff7a2a,0x2a49c9][(i+(s>0?1:0))%2]),s*9.95,-.1,-3-i*4.3)); } const n=M.sign('9',1.3,1.3,'#ffffff','#d8243c'); n.position.set(-9.85,1.4,-15.9); n.rotation.y=Math.PI/2; G.add(n); },
      round:()=>{ this.pinZ=-27; this.deck(3,-24.5); const g=new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(4.4,4.4,.4,48),lam(0x5b5964),0,-.19,0)); const ring=mesh(new THREE.RingGeometry(3.95,4.15,48),lam(0xffffff),0,.022,0,false); ring.rotation.x=-1.57; g.add(ring); for(let i=0;i<8;i++){ const a=i*.785; const b=box(.9,.02,.16,lam(0xffe27a),Math.cos(a)*3.2,.022,Math.sin(a)*3.2,false); b.rotation.y=-a+1.57; g.add(b);} this.mover([c.cylinder(.2,4.4).setTranslation(0,-.19,0)],g,(s,t)=>{ s.y=-.045; s.z=-28.4; s.ry=t*.3; }); G.add(cyl(4.7,5,1.1,lam(0xe8ddd0),0,-.95,-28.4,30)); add(M.board('Yield',3.2,1.8,'#ffd23a','#1c1a22','Or do not'),7.6,-1.4,-27,-.5); for(let i=0;i<5;i++) add(M.car([0x1fa38a,0xd8243c,0xffffff,0x2a49c9,0xffb320][i]),(i%2?1:-1)*(9+(i%3)*2),-1.4,-5-i*5,i*1.1); },
      over:()=>{ this.deck(3,-7,{w:6.2}); for(const s of [-1,1]){ this.deck(-7,-24,{w:2.05,x:s*1.9,y:-.03}); this.rail(-7,-24,s*3.05,{c:0xff7a2a}); } this.deck(-24,-33,{w:7,y:-.06}); for(let i=0;i<9;i++) add(M.hatMesh('cone'),(i%2?1:-1)*(4.3+i%3*.5),-1.4,-3-i*3,i,1.5); for(const z of [-12,-20]) G.add(box(9,.6,1.2,lam(0xcfd3da),0,-.7,z),box(1,1,1.2,lam(0xcfd3da),0,-1.2,z)); add(M.board('Road Work',4.6,2,'#ff7a2a','#1c1a22','Next forever'),-8,-1.4,-28,.4); },
      impound:()=>{ this.pinZ=-29; this.deck(3,-35); const road=lam(0x6d6a75); this.solid(40,.34,3.2,0,-.175,-9.5,{m:road,fr:.8});
        [[0,0xd8243c],[.5,0x2a49c9]].forEach(([o,col])=>this.mover(c.cuboid(2.3,.9,.95).setTranslation(0,.9,0),M.car(col,true),(s,t)=>{ const f=(t*.16+o)%1; s.x=f*40-20; s.z=-9.5; s.y=0; }));
        const g=new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(.95,20,14),lam(0x3a3a44),0,-5.6,0),cyl(.05,.05,4.8,lam(0x2b2a33),0,-2.4,0,6)); this.mover([c.ball(.95).setTranslation(0,-5.6,0)],g,(s,t)=>{ s.y=6.7; s.z=-19; s.rz=Math.sin(t*1.9)*.62; }); G.add(box(.4,8.4,.4,lam(0xffb320),-4.6,2.7,-19),box(9.6,.4,.4,lam(0xffb320),0,6.8,-19),box(.4,8.4,.4,lam(0xffb320),4.6,2.7,-19));
        this.moon=add(M.moon(5),0,3.6,-48); for(const s of [-1,1]) for(let z=2;z>-52;z-=3) G.add(box(.1,2.6,.1,lam(0x8d8d99),s*9,-.1,z),box(.05,.06,3,lam(0x8d8d99),s*9,1.15,z-1.5),box(.05,.06,3,lam(0x8d8d99),s*9,.2,z-1.5)); add(M.board('Impound',4.6,2.1,'#d8243c','#ffffff','Cash, exact, smiling'),-7,-1.4,-38,.2); },
    };
    if (titleMode){ this.moon = add(M.moon(5.2),0,3.7,-13); add(M.board('Impound',4,1.7,'#d8243c','#ffffff','Moons by the hour'),-6.3,-1.4,-8,.35); this.spots=[]; }
    else { L[id](); const z=this.pinZ, y=this.floor; this.spots = id==='over' ? [-1.9,1.9].flatMap(x=>[[x,-.06,z],[x-.6,-.06,z-1.05],[x+.6,-.06,z-1.05],[x-.62,-.06,z-2.1],[x+.62,-.06,z-2.1]]) : id==='round' ? rack(0,-.033,-26.8) : rack(0,y,z);
      const bz=(id==='round'?-34.6:id==='spill'?-37.2:id==='impound'?-36.6:-35.2); for(let i=0;i<5;i++) for(let j=0;j<2;j++) this.group.add(box(2.1,1,1,lam(i+j&1?0xf2cf6b:0xe8c055),-4.2+i*2.12,this.floor+.1+j*1-.6,bz)); this.world.createCollider(c.cuboid(6,2.4,.5).setTranslation(0,this.floor+1,bz).setRestitution(.05)); }
    // desert
    const gy=this.groundY; this.world.createCollider(c.cuboid(120,.5,120).setTranslation(0,gy-.5,0).setFriction(1).setRestitution(0));
    const sand=M.tex(256,256,(g,w,h)=>{ g.fillStyle='#fff'; g.fillRect(0,0,w,h); for(let i=0;i<900;i++){ g.fillStyle=`rgba(${i%2?'120,60,20':'255,255,255'},${.05+Math.random()*.1})`; const s=1+Math.random()*5; g.fillRect(Math.random()*w,Math.random()*h,s*2,s);} },true); sand.repeat.set(40,40);
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshLambertMaterial({map:sand,color:gc})); gr.rotation.x=-Math.PI/2; gr.position.y=gy; gr.receiveShadow=true; G.add(gr);
    const mc=[0xd0764a,0xc86a52,0xdd8a5a]; for(let i=0;i<11;i++){ const a=-2.75+i*.24, d=70+(i*31%5)*7; add(M.mesa(7+(i*17%5)*2.6,9+(i*23%6)*3.2,mc[i%3]),Math.cos(a)*d,gy-.4,Math.sin(a)*d,i); }
    if (id!=='impound'&&!titleMode){ this.moon=add(M.moon(4.4),-15,gy+4.6,-56,.3); }
    for(let i=0;i<14;i++) add(M.cactus(.7+(i*7%5)*.2),(i%2?1:-1)*(17+(i*29%14)),gy,4-i*4.4,i);
    // crowd on little bleachers
    const list=[]; if(!titleMode){ const cx={lot:4.9,storage:6.4,trailer:5.6,spill:6,impound:5.6,over:5.8,wash:5}[id]||5.1; const y0=id==='spill'?-.9:gy; for(const s of [-1,1]) for(const [za,n] of id==='spill'?[[-4,12]]:id==='drive'?[[-1.5,5],[-20,5]]:id==='impound'?[[-1,5],[-22,7]]:[[-2,7],[-19,7]]) for(let i=0;i<n;i++) for(let r=0;r<2;r++) if((i*7+r*3+(s>0?1:0))%5) list.push({x:s*(cx+r*.95+Math.random()*.2),y:y0+r*.35,z:za-i*1.05-Math.random()*.3});
      for(const s of [-1,1]) if(id!=='spill') for(const [za,n] of id==='drive'?[[-1.5,5],[-20,5]]:id==='impound'?[[-1,5],[-22,7]]:[[-2,7],[-19,7]]) G.add(box(1,.35,n*1.1,lam(0xb9bfc9),s*(cx+1),gy+.17,za-n*.5+.3)); }
    this.bake();
    if(list.length){ this.crowd=M.spectators(list); G.add(this.crowd); } else this.crowd=null;
  }
}
export { RAPIER };
