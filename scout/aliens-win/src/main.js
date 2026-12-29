// PURPLE EDIT: Aliens Win, league bowling in the desert. Game flow, camera, input, screens.
import * as THREE from 'three';
import { Stage, RAPIER, DT, W } from './stage.js';
import * as M from './models.js';
import * as A from './audio.js';
import { CREW, HATS, UPGRADES, VENUES, FEES, ADS, CALLS, PAPER, TOWN } from './story.js';

const $ = s => document.querySelector(s), pick = a => a[Math.floor(Math.random()*a.length)], clamp = (v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const KEY = 'aliens-win-league';
const fresh = () => ({ won:0, best:{}, money:0, up:{arm:0,lean:0,bribe:0}, hats:['none'], hat:'none', intro:false, sound:true, season:1, seasonWins:0 });
let save = fresh(); try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY)||'{}')); } catch(e){}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch(e){} };
const money = n => '$'+Math.round(n).toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer, scene, cam, stage, sun, hemi, sky, fxMesh, arrows=[];
const G = { mode:'load', venue:0, frame:0, rolls:[], rival:[], rivalFrames:[], mult:1, scale:1, x:0, ang:0, pow:0, sel:0, last:-1, lean:0, used:false, hype:0, shake:0, t:0, timers:[], cash:0, strikes:0, photo:null, photoN:-1 };
const after = (s,f) => G.timers.push({ t:s, f });

/* ---------- scene ---------- */
function initScene(){
  const cv = $('#view'); renderer = new THREE.WebGLRenderer({ canvas:cv, antialias:true, powerPreference:'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(58,1,.1,320);
  hemi = new THREE.HemisphereLight(0xffffff,0xe0a070,1.5); sun = new THREE.DirectionalLight(0xffffff,2.5); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); const s=sun.shadow.camera; s.left=-11;s.right=11;s.top=13;s.bottom=-13;s.near=1;s.far=70; sun.shadow.bias=-.0012; sun.shadow.normalBias=.03; scene.add(hemi,sun,sun.target);
  sky = new THREE.Mesh(new THREE.SphereGeometry(200,24,16), new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.BackSide, fog:false, depthWrite:false })); scene.add(sky);
  const cl = new THREE.Group(); for (let i=0;i<9;i++){ const c=new THREE.Group(); for(let j=0;j<4;j++){ const p=new THREE.Mesh(new THREE.SphereGeometry(4+((i+j)*7%4),9,6),new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.92})); p.position.set(j*5.5-8,(j%2)*1.6,0); p.scale.y=.42; c.add(p);} const a=-2.9+i*.34; c.position.set(Math.cos(a)*150,42+(i*37%5)*9,Math.sin(a)*150); c.lookAt(0,40,0); cl.add(c);} scene.add(cl); G.clouds=cl;
  stage = new Stage(scene);
  fxMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2,.14), new THREE.MeshBasicMaterial({ side:THREE.DoubleSide }), 360); fxMesh.frustumCulled=false; scene.add(fxMesh); const k=new THREE.Color(1,1,1); for(let i=0;i<360;i++) fxMesh.setColorAt(i,k);
  const ag=new THREE.Shape(); ag.moveTo(-.42,-.12); ag.lineTo(0,.32); ag.lineTo(.42,-.12); ag.lineTo(.42,.12); ag.lineTo(0,.56); ag.lineTo(-.42,.12); const g=new THREE.ShapeGeometry(ag); g.rotateX(-Math.PI/2);
  for(let i=0;i<12;i++){ const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false})); m.renderOrder=5; m.visible=false; scene.add(m); arrows.push(m); }
  resize(); addEventListener('resize',resize);
}
let pr = Math.min(devicePixelRatio||1,1.75);
function resize(){ const el=$('#stage'), w=el.clientWidth, h=el.clientHeight; renderer.setPixelRatio(pr); renderer.setSize(w,h,false); cam.aspect=w/h; cam.fov = w/h<.8?62:w/h<1.3?52:42; cam.updateProjectionMatrix(); }
function paint(v){
  const [top,hor,gr,sn]=v.sky, p=sky.geometry.attributes.position, c=new Float32Array(p.count*3), a=new THREE.Color(top), b=new THREE.Color(hor), k=new THREE.Color();
  for(let i=0;i<p.count;i++){ k.copy(b).lerp(a,Math.pow(clamp(p.getY(i)/110,0,1),.6)); c.set([k.r,k.g,k.b],i*3); } sky.geometry.setAttribute('color',new THREE.BufferAttribute(c,3));
  scene.fog=new THREE.Fog(hor,55,170); sun.color.set(sn); hemi.groundColor.set(gr);
  const es=new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry,sky.material)); const f=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshBasicMaterial({color:gr})); f.rotation.x=-1.57; f.position.y=-6; es.add(f); const l=new THREE.Mesh(new THREE.SphereGeometry(16,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(9,8.5,7.5)})); l.position.set(40,80,30); es.add(l);
  const pm=new THREE.PMREMGenerator(renderer); if(G.env) G.env.dispose(); G.env=pm.fromScene(es,.02,.1,400); scene.environment=G.env.texture; scene.environmentIntensity=.6; pm.dispose();
}

/* ---------- confetti and dust ---------- */
const fx = []; let fxI=0; const m4=new THREE.Matrix4(), qt=new THREE.Quaternion(), eu=new THREE.Euler(), v3=new THREE.Vector3(), v4=new THREE.Vector3(), kc=new THREE.Color();
function puff(x,y,z,n,cols,sp=4,up=4,life=1.2,size=1,g=9){ if(calm) n=Math.ceil(n/3); for(let i=0;i<n;i++){ const o=fx[fxI]||={}; Object.assign(o,{x,y,z,vx:(Math.random()-.5)*sp,vy:Math.random()*up,vz:(Math.random()-.5)*sp,l:life*(.6+Math.random()*.6),r:Math.random()*6,s:size*(.6+Math.random()*.8),g}); fxMesh.setColorAt(fxI,kc.set(cols[i%cols.length])); fxI=(fxI+1)%360; } fxMesh.instanceColor.needsUpdate=true; }
function fxTick(dt){ for(let i=0;i<360;i++){ const o=fx[i]; if(!o||o.l<=0){ m4.makeScale(0,0,0); } else { o.l-=dt; o.vy-=o.g*dt; const d=Math.exp(-1.6*dt); o.vx*=d;o.vz*=d; if(o.g<12) o.vy*=Math.exp(-1.2*dt); o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.r+=dt*5; eu.set(o.r,o.r*.7,o.r*.4); qt.setFromEuler(eu); const s=o.s*Math.min(1,o.l*3); m4.compose(v3.set(o.x,o.y,o.z),qt,v4.set(s,s,s)); } fxMesh.setMatrixAt(i,m4);} fxMesh.instanceMatrix.needsUpdate=true; }
const PARTY=[0xffffff,0xd8243c,0x2a49c9,0xffb320,0x35c46a,0xff6fa5];

/* ---------- scoring ---------- */
export function score(rolls, frames){ // returns running totals, null while a bonus is pending
  const out=[], cells=[]; let i=0, sum=0;
  for(let f=0;f<frames;f++){ const a=rolls[i],b=rolls[i+1],c=rolls[i+2], last=f===frames-1, has=x=>x!==undefined; let val=null, cell=[];
    if(!has(a)){ cells.push(cell); out.push(null); continue; }
    if(last){ cell=[a===10?'X':a||'0']; if(has(b)) cell.push(a!==10&&a+b===10?'/':b===10?'X':b||'0'); if(has(c)) cell.push(a===10&&b!==10&&b+c===10?'/':c===10?'X':c||'0'); const need=a===10||(has(b)&&a+b===10)?3:2; if(need===3?has(c):has(b)) val=a+b+(need===3?c:0); }
    else if(a===10){ cell=['X']; if(has(b)&&has(c)) val=10+b+c; i+=1; }
    else { cell=[a||'0']; if(has(b)) cell.push(a+b===10?'/':b||'0'); if(has(b)) val=a+b===10?(has(c)?10+c:null):a+b; i+=2; }
    if(val!==null&&(f===0||out[f-1]!==null)){ sum+=val; out.push(sum); } else out.push(null); cells.push(cell); }
  return { totals:out, cells, total:sum, raw:rolls.reduce((p,x)=>p+x,0) };
}
function rivalFrame(last){ const k=clamp((G.venue*.034+.14-(stage.id==='over'?.16:0))+(G.level-1)*.09,0,.62), sp=.26+k*.55; const ball=(left,first)=>{ if(first){ if(Math.random()<k) return 10; return 3+Math.floor(Math.random()*6.4); } return Math.random()<sp?left:Math.floor(Math.random()*left); };
  const a=ball(10,true), r=[a]; if(!last){ if(a<10) r.push(ball(10-a)); return r; }
  if(a===10){ const b=ball(10,true); r.push(b); r.push(b===10?ball(10,true):ball(10-b)); } else { const b=ball(10-a); r.push(b); if(a+b===10) r.push(ball(10,true)); } return r; }

/* ---------- match flow ---------- */
const crewOpen = () => CREW.filter(c=>c.unlock<=save.won);
function startMatch(i, level=1){
  G.venue=i; G.level=level; const v=VENUES[i]; G.frames=v.frames; G.frame=0; G.rolls=[]; G.rival=[]; G.last=-1; G.cash=0; G.strikes=0; G.photo=null; G.photoN=-1; G.timers=[]; G.over=false; G.x=0;
  stage.pinMass=1; stage.build(v.id); stage.pinMass=1.75-.13*save.up.bribe; paint(v); stage.rackPins(); G.standing=10; G.inFrame=0;
  closeSheet(); document.body.classList.add('playing'); scrollTo(0,0); $('#hud').hidden=false; $('#vname').textContent=v.name; card();
  const co=crewOpen(); G.sel=clamp(G.sel,0,co.length-1); newBall(true); A.unlock(); if(save.sound) A.music(true); A.duck(false);
  G.fly=calm?0:2.4; say(v.hint,4.5);
}
function newBall(first){
  stage.clearBalls(); const co=crewOpen(); if(G.sel===G.last&&co.length>1) G.sel=co.findIndex((c,i)=>i!==G.last);
  G.mode='aim'; G.ang=0; G.pow=0; G.used=false; G.lean=0; G.rollT=0; G.near=false; G.scale=1; G.passed=0; G.well=0; setBall(); crewUI(); $('#power').hidden=true; $('#aimbar').hidden=false; A.duck(false);
}
function setBall(){ if(G.idle) scene.remove(G.idle); G.c=crewOpen()[G.sel]; G.idle=M.alien(G.c,save.hat); G.idle.position.set(G.x,M.R,0); scene.add(G.idle); G.pop=1; }
function launch(){
  if(G.mode!=='aim') return; const c=G.c, p=clamp(G.pow,.12,1); G.mode='roll'; G.fly=0; const sp=lerp(8.5,20.5+save.up.arm*1.25,p)*c.speed;
  scene.remove(G.idle); const m=G.idle; G.idle=null; const b=stage.addBall(c,G.x,M.R+.01,0,m); const vx=Math.sin(G.ang)*sp, vz=-Math.cos(G.ang)*sp;
  b.b.setLinvel({x:vx,y:0,z:vz},true); b.b.setAngvel({x:vz/M.R,y:0,z:-vx/M.R},true); G.last=G.sel; G.rollT=0; G.hitT=-1; G.steer0=null; G.impactN=0;
  $('#aimbar').hidden=true; $('#power').hidden=false; $('#power').disabled=false; $('#power b').textContent=c.power; arrows.forEach(a=>a.visible=false); A.sfx.launch(p); A.duck(true); puff(G.x,.2,.4,10,[0xffffff,0xf0d0a8],4,2,.6); say('',0);
}
function power(){
  if(G.mode!=='roll') return; const b=stage.balls[0]; if(!b||b.dead) return; const c=G.c;
  if(G.used){ if(c.id==='skip'&&G.air){ G.air=false; const v=b.b.linvel(); b.b.setLinvel({x:v.x,y:-22,z:v.z*1.15},true); G.slam=true; A.sfx.slam(); $('#power').disabled=true; } return; }
  G.used=true; $('#power').disabled=c.id!=='skip'; const p=b.b.translation(), v=b.b.linvel(); G.shake=Math.max(G.shake,.25);
  if(c.id==='glorb'){ const s=Math.hypot(v.x,v.z)||1, n=s+11; b.b.setLinvel({x:v.x/s*n,y:v.y,z:v.z/s*n},true); G.trail=1.2; A.sfx.boost(); }
  if(c.id==='mass'){ G.grow=.3; A.sfx.grow(); }
  if(c.id==='tripps'){ A.sfx.split(); for(const s of [-1,1]){ const m=M.alien(c,save.hat); const n=stage.addBall(c,p.x+s*1.15,p.y+.08,p.z+.3,m,.7); n.b.setLinvel({x:v.x+s*1.5,y:v.y+.5,z:v.z},true); n.b.setAngvel(b.b.angvel(),true); } puff(p.x,p.y,p.z,20,[c.color,0xffffff],7,5,.7); }
  if(c.id==='skip'){ b.b.setLinvel({x:v.x,y:Math.max(v.y,0)+8.6,z:v.z},true); G.air=true; A.sfx.hop(); $('#power b').textContent='Slam'; puff(p.x,p.y-.4,p.z,10,[0xffffff,0xf0d0a8],4,2,.5); }
  if(c.id==='volta') blast(p,2.7,5.2,[0xff4f8b,0xffffff,0xffd23a]);
  if(c.id==='void'){ G.well=1; A.sfx.pull(); }
}
function blast(p,rad,f,cols){ A.sfx.zap(); G.shake=.7; puff(p.x,p.y,p.z,60,cols,18,9,.8,1.4); for(const n of stage.pins){ const t=n.b.translation(), dx=t.x-p.x, dy=t.y-p.y, dz=t.z-p.z, d=Math.hypot(dx,dy,dz); if(d<rad){ const k=(1-d/rad*.6)*f*n.b.mass(); n.b.applyImpulseAtPoint({x:dx/d*k,y:.45*k,z:dz/d*k},{x:t.x,y:t.y+.45,z:t.z},true); } } }

function physics(){
  stage.step(); G.rollT+=DT;
  if(G.mode==='roll'){
    let live=0, near=99; const steer=11.5*(1+.22*save.up.lean)*G.c.steer;
    if(G.grow>0){ G.grow-=DT; const b=stage.balls[0], k=lerp(2,1,clamp(G.grow/.3,0,1)); b.r=M.R*k; b.col.setRadius(b.r); b.col.setMass(b.mass*lerp(2.6,1,clamp(G.grow/.3,0,1))); const t=b.b.translation(); b.b.setTranslation({x:t.x,y:t.y+M.R*DT/.3,z:t.z},true); b.m.scale.setScalar(k); }
    for(const b of stage.balls){ if(b.dead) continue; const p=b.b.translation(), v=b.b.linvel(), sp=Math.hypot(v.x,v.y,v.z);
      if(G.lean&&p.z>stage.pinZ-3) b.b.applyImpulse({x:G.lean*steer*b.b.mass()*DT,y:0,z:0},true);
      const dv=Math.hypot(v.x-b.v.x,v.y-b.v.y,v.z-b.v.z); if(dv>2.2&&G.rollT>.1){ A.thud(dv); if(dv>5){ puff(p.x,p.y-.2,p.z,6,[0xffffff,0xf0d0a8],5,3,.5); G.shake=Math.max(G.shake,.15);} } b.v.set(v.x,v.y,v.z);
      if(G.slam&&b===stage.balls[0]&&v.y>-2){ G.slam=false; blast(p,2.3,4.4,[0xffd23a,0xffffff]); }
      if(p.y<stage.groundY+b.r+.35||Math.abs(p.x)>12) b.low+=DT; if(b.best===undefined||p.z<b.best-.4){ b.best=p.z; b.slow=0; } else b.slow+=DT*(sp<.55?2.6:1); if(stage.wet) b.col.setFriction(p.z<stage.wet[0]&&p.z>stage.wet[1]?.02:.55);
      if(b.low>.55||b.slow>1.5||G.rollT>13||p.z<stage.pinZ-5.4) b.dead=true; else live++;
      for(const n of stage.pins){ const t=n.b.translation(); near=Math.min(near,Math.hypot(t.x-p.x,t.z-p.z)); } }
    if(G.well>0){ G.well-=DT; const p=stage.balls[0].b.translation(); for(const n of stage.pins){ const t=n.b.translation(),dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz)||1; if(d<3.5&&d>.4) n.b.applyImpulseAtPoint({x:dx/d*15*DT*n.b.mass(),y:4*DT*n.b.mass(),z:dz/d*15*DT*n.b.mass()},{x:t.x,y:t.y+.4,z:t.z},true); } if(Math.random()<.5) puff(p.x,p.y,p.z,2,[0x8a4be0,0xffc6f0],9,3,.4); }
    let maxV=0; for(const n of stage.pins){ const v=n.b.linvel(), a=n.b.angvel(), sp=Math.hypot(v.x,v.y,v.z), j=Math.abs(sp-n.v); if(j>1.3&&G.rollT>.3){ A.clack(j); if(G.hitT<0&&near<3){ G.hitT=G.rollT; G.shake=Math.max(G.shake,.3);} } n.v=sp; const w=stage.id==='round'?.0:0; maxV=Math.max(maxV,stage.id==='round'?Math.max(0,sp-1.9)+Math.max(0,Math.hypot(a.x,a.z)-.05):sp+Math.hypot(a.x,a.z)*.4);
      if(!n.down&&stage.isDown(n)){ n.down=true; G.impactN++; const t=n.b.translation(); if(n.gold){ G.cash+=60; A.sfx.cash(); puff(t.x,t.y,t.z,16,[0xffc02e,0xfff2b0],6,7,.9); } } }
    if(near<3.4&&!G.near&&!calm&&!G.fast){ G.near=true; G.slowT=1.05; }
    if(!live){ G.passed+=DT; A.roll(0); const min=G.hitT>=0?1.5:.5; if(G.passed>min&&(maxV<.12||G.passed>4.2)) endRoll(); }
  }
  else for(const n of stage.pins) n.v=0;
}
function endRoll(){
  G.mode='wait'; G.lean=0; const down=stage.pins.filter(p=>stage.isDown(p)), n=down.length; G.rolls.push(n); const last=G.frame===G.frames-1, prev=G.inFrame; const strike=n===10, spare=!strike&&n===G.standing; const call=strike?'strike':spare?'spare':n===0?'gutter':n>=7?'good':'meh';
  if(G.shot&&n>G.photoN){ G.photo=G.shot; G.photoN=n; } G.shot=null; $('#power').hidden=true; G.cash+=n*6+(strike?80:spare?40:0); if(strike) G.strikes++;
  big(strike?'Strike':spare?'Spare':n===0?'Zero':String(n)); say(pick(CALLS[call]),2.6); if(strike){ A.sfx.strike(); G.hype=1; G.shake=.5; for(const x of [-2.5,0,2.5]) puff(x,stage.floor+1.5,stage.pinZ-1,45,PARTY,9,13,2.4,1.5,7); } else if(spare){ A.sfx.spare(); G.hype=.7; puff(0,stage.floor+1.5,stage.pinZ-1,50,PARTY,9,11,2,1.4,7); } else if(!n){ A.sfx.bad(); } else G.hype=.3;
  card(); let done=false, rerack=false;
  if(!last){ done=strike||prev===1; rerack=done; } else { const f=G.rolls.slice(G.lastStart??=0); const idx=G.inFrame; if(idx===0) rerack=strike; else if(idx===1){ const a=G.rolls.at(-2); if(a===10) rerack=strike; else if(a+n===10) rerack=true; else done=true; } else done=true; }
  after(calm?1:1.7,()=>{
    if(done){ G.frame++; G.inFrame=0; rivalTurn(); return; }
    G.inFrame++; if(rerack){ stage.rackPins(); G.standing=10; } else { for(const p of down){ stage.drop(p.b); stage.pins.splice(stage.pins.indexOf(p),1); } G.standing-=n; } newBall();
  });
}
function rivalTurn(){
  G.mode='rival'; stage.clearBalls(); stage.rackPins(); G.standing=10; const r=rivalFrame(G.frame===G.frames); G.rival.push(...r); const t=r.map((x,i)=>x===10?'a strike':i&&r[i-1]!==10&&r[i-1]+x===10?'a spare':x===0?'nothing':x).join(', then ');
  after(.35,()=>{ card(); say(`${VENUES[G.venue].rival} roll ${t}.`,2.4); A.clack(8); after(.12,()=>A.clack(5)); if(G.frame>=G.frames) after(1.9,finish); else after(1.7,()=>newBall()); });
}
function finish(){
  const us=score(G.rolls,G.frames).total, them=score(G.rival,G.frames).total, win=us>=them, i=G.venue; G.mode='end'; $('#hud').hidden=true; A.duck(false); let prize=win?250+i*110+(G.level-1)*150:40; const total=prize+G.cash, first=win&&i>=save.won; G.unlocked=null;
  save.money+=total; const k=VENUES[i].id; save.best[k]=Math.max(save.best[k]||0,us); if(first){ save.won=i+1; G.unlocked=CREW.find(c=>c.unlock===save.won); } store();
  const go=()=>paperResult({us,them,win,total,first}); if(first&&i===9) freeMoon(go); else { A.sfx.press(); go(); }
}
function freeMoon(done){ G.mode='ending'; G.end=0; G.endDone=done; A.sfx.strike(); }

/* ---------- hud ---------- */
function card(){ const v=VENUES[G.venue], a=score(G.rolls,G.frames), b=score(G.rival,G.frames); const row=(n,s,me)=>`<tr class="${me?'us':''}"><th scope="row">${n}</th>${s.cells.map((c,i)=>`<td class="${me&&i===G.frame?'now':''}"><i>${c.join(' ')||'&nbsp;'}</i><b>${s.totals[i]??'&nbsp;'}</b></td>`).join('')}<td class="sum">${Math.max(s.total,s.raw)}</td></tr>`; $('#card').innerHTML=row('Aliens',a,true)+row(v.rival,b,false); }
function crewUI(){ const co=crewOpen(); $('#crew').style.setProperty('--n',co.length); $('#crew').innerHTML=co.map((c,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===G.sel}" ${i===G.last&&co.length>1?'disabled':''} style="--c:#${c.color.toString(16).padStart(6,'0')}"><span class="dot e${c.eyes}">${'<u></u>'.repeat(c.eyes)}</span><b>${c.name}</b><small>${i===G.last&&co.length>1?'Resting':c.power}</small></button>`).join(''); }
$('#crew').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||G.mode!=='aim') return; G.sel=+b.dataset.i; A.sfx.tap(); setBall(); crewUI(); say(G.c.does,2.4); });
let sayT; function say(t,s){ const el=$('#say'); clearTimeout(sayT); el.textContent=t; el.classList.toggle('on',!!t); if(t) sayT=setTimeout(()=>el.classList.remove('on'),s*1000); }
function big(t){ const el=$('#big'); el.textContent=t; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }

/* ---------- input ---------- */
let drag=null; const view=$('#view');
view.addEventListener('pointerdown',e=>{ A.unlock(); drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),mv:0}; try{view.setPointerCapture(e.pointerId);}catch(_){} });
view.addEventListener('pointermove',e=>{ if(!drag||e.pointerId!==drag.id) return; const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.mv=Math.max(drag.mv,Math.hypot(dx,dy));
  if(G.mode==='aim'){ G.fly=0; const d=Math.hypot(dx,dy); G.pow=dy<8?0:clamp((d-24)/150,0,1); G.ang=clamp(Math.atan2(-dx,Math.max(dy,30))*.36,-.34,.34); } else if(G.mode==='roll') G.lean=clamp(dx/70,-1,1); });
const up=e=>{ if(!drag||e.pointerId!==drag.id) return; const d=drag; drag=null; if(G.mode==='aim'){ if(e.type==='pointerup'&&G.pow>.02) launch(); else { G.pow=0; G.ang=0; } } else if(G.mode==='roll'){ G.lean=0; if(d.mv<12&&performance.now()-d.t<260) power(); } };
view.addEventListener('pointerup',up); view.addEventListener('pointercancel',up);
$('#power').addEventListener('pointerdown',e=>{ e.preventDefault(); power(); });
let slide=0; for(const [id,s] of [['#left',-1],['#right',1]]){ const b=$(id); b.addEventListener('pointerdown',e=>{ e.preventDefault(); slide=s; G.fly=0; A.sfx.tap(); }); for(const n of ['pointerup','pointerleave','pointercancel']) b.addEventListener(n,()=>slide=0); b.addEventListener('contextmenu',e=>e.preventDefault()); }
const keys={}; addEventListener('keydown',e=>{ if(!$('#sheet').hidden) return; if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)&&!(e.target.closest&&e.target.closest('button'))) { e.preventDefault(); if(e.key===' '&&!e.repeat){ G.mode==='aim'?(G.pow=G.pow||.7,launch()):power(); } keys[e.key]=true; } }); addEventListener('keyup',e=>{ keys[e.key]=false; if(G.mode==='roll'&&e.key.startsWith('Arrow')) G.lean=0; });
$('#quit').addEventListener('click',()=>{ sheet(`<h2>Walk away from this match?</h2><p>The match is lost, the league spots you nothing, and the snacks stay here.</p><div class="acts"><button class="go" data-a="resume">Keep bowling</button><button data-a="home">Leave the match</button></div>`,'slip'); G.pause=true; });

/* ---------- loop ---------- */
const look=new THREE.Vector3(0,1,-10), want=new THREE.Vector3(), wl=new THREE.Vector3(); let last=0, acc=0, slowN=0, fastN=0;
function tickTimers(dt){ for(let i=G.timers.length-1;i>=0;i--){ const t=G.timers[i]; if((t.t-=dt)<=0){ G.timers.splice(i,1); t.f(); } } }
function frame(now){
  requestAnimationFrame(frame); let dt=(now-last)/1000; last=now; if(dt>.25) dt=.016; if(document.hidden) return;
  if(dt>.024) slowN++; else fastN++; if(slowN+fastN>100){ if(slowN>60&&pr>.9){ pr=Math.max(.85,pr*.82); resize(); } slowN=fastN=0; }
  dt=Math.min(dt,.05); update(dt); renderer.render(scene,cam);
  if(G.snap>0&&(G.snap-=dt)<=0) snapshot();
}
function snapshot(){ try{ const c=document.createElement('canvas'), s=renderer.domElement, W0=480,H0=330; c.width=W0;c.height=H0; const r=W0/H0, w=Math.min(s.width,s.height*.62*r), h=w/r; c.getContext('2d').drawImage(s,(s.width-w)/2,clamp(s.height*.47-h/2,0,s.height-h),w,h,0,0,W0,H0); G.shot=c; }catch(e){} }
function update(dt){
  G.t+=dt; if(G.pause) return; let ts=1; if(G.slowT>0){ G.slowT-=dt; ts=.3; } const before=G.hitT;
  if(stage.world&&G.mode!=='load'){ if(['roll','aim','wait','rival','title'].includes(G.mode)){ acc+=dt*ts; let n=0; while(acc>=DT&&n<4){ physics(); acc-=DT; n++; } if(n===4) acc=0; } stage.render(acc/DT); }
  if(G.mode==='roll'&&before<0&&G.hitT>=0) G.snap=.42;
  tickTimers(dt); if(G.trail>0&&stage.balls[0]){ G.trail-=dt; const p=stage.balls[0].b.translation(); puff(p.x,p.y,p.z+.4,2,[0xffb320,0xff6a1a,0xffffff],2,2,.4,1.3); }
  G.hype=Math.max(0,G.hype-dt*.35); if(stage.crowd&&(G.fr=(G.fr||0)+1)%2) stage.crowd.userData.tick(G.t,G.hype); for(const f of stage.tickers) f(G.t,(x,y,z)=>puff(x,y,z,1,[0xffffff,0xd6f5ff],.8,.6,1.4,.8,2)); fxTick(dt*(ts<1?.4:1)); if(G.clouds) G.clouds.rotation.y=Math.sin(G.t*.01)*.08;
  if(G.mode==='aim') aimTick(dt); if(G.mode==='roll'){ if(keys.ArrowLeft) G.lean=-1; if(keys.ArrowRight) G.lean=1; const b=stage.balls[0]; if(b){ const v=b.b.linvel(),p=b.b.translation(); A.roll(b.dead||p.y>stage.floor+b.r+4?0:Math.hypot(v.x,v.z)); } for(const b2 of stage.balls) if(b2.m.userData.prop) b2.m.userData.prop.rotation.y+=dt*20; }
  camera(dt);
}
function aimTick(dt){
  const s=(slide||0); if(s) G.x=clamp(G.x+s*dt*2.6,-(W/2-.7),W/2-.7); if(keys.ArrowLeft) G.ang=clamp(G.ang-dt*.25,-.34,.34); if(keys.ArrowRight) G.ang=clamp(G.ang+dt*.25,-.34,.34); if(keys.ArrowUp) G.pow=clamp(G.pow+dt*.7,0,1); if(keys.ArrowDown) G.pow=clamp(G.pow-dt*.7,0,1);
  G.pop=Math.max(0,(G.pop||0)-dt*3); const a=G.idle, q=1+Math.sin(G.t*3.2)*.025+Math.sin(G.pop*9)*G.pop*.22; a.scale.set(2-q,q,2-q); a.position.set(G.x,M.R*q,G.pow*.75); a.rotation.set(G.pow*.25,-G.ang,Math.sin(G.t*40)*.03*G.pow); M.face(a,G.t,Math.sin(G.t*.7)*.35-G.ang*2,G.pow*-.3);
  const n=Math.round(2+G.pow*9), on=G.pow>0; arrows.forEach((m,i)=>{ m.visible=on&&i<=n; if(!m.visible) return; const d=1.5+i*1.05+((G.t*2.4)%1)*1.05; m.position.set(G.x+Math.sin(G.ang)*d,.05,-Math.cos(G.ang)*d); m.rotation.y=-G.ang; const c=i/12; m.material.color.setHSL(lerp(.38,.97,c),.85,.55); m.material.opacity=clamp((n+1-i)*.6,0,.95); });
}
function camera(dt){
  const por=cam.aspect<.8; let k=5;
  if(G.mode==='title'||G.mode==='load'){ const a=Math.sin(G.t*.16)*.16; want.set(Math.sin(a)*11,1.9,por?8.6:7); wl.set(0,por?1.1:1.8,-6); k=3; if(G.lineup) G.lineup.forEach((o,i)=>{ const h=Math.max(0,Math.sin(G.t*2.1+i*1.3)); o.position.y=-1.4+M.R+h*h*.5; const q=1+(h<.05?-.06:.03); o.scale.set(2-q,q,2-q); M.face(o,G.t+i*1.9,Math.sin(G.t*.5+i)*.5,-.1); }); }
  else if(G.mode==='aim'||G.mode==='wait'&&false){ want.set(G.x*.55-Math.sin(G.ang)*3,3.5,por?7.2:6.6); wl.set(G.x*.4+Math.sin(G.ang)*6,.4+(stage.id==='spill'?-1:0),-9.5); if(G.fly>0){ G.fly-=dt; const f=clamp(G.fly/2.4,0,1), e=f*f*(3-2*f); want.lerp(v3.set(4.5*e,stage.floor+4.4,stage.pinZ+9),e); wl.lerp(v4.set(0,stage.floor+.5,stage.pinZ-1),e); k=30; } }
  else if(G.mode==='ending'){ G.end+=dt; const mo=stage.moon, bo=mo.getObjectByName('boot'), t=G.end; if(t>1.2&&bo&&!G.booted){ G.booted=true; A.sfx.zap(); G.shake=.8; puff(0,3,-42,120,PARTY,26,16,2.6,3,7); } if(bo&&t>1.2){ bo.position.y-=dt*(t-1.2)*16; bo.rotation.z+=dt*1.4; } if(t>2){ mo.position.y+=dt*Math.min(9,(t-2)*3.4); mo.rotation.y+=dt*.5; } G.hype=1; want.set(0,4,-24); wl.set(0,Math.min(mo.position.y*.8,30),-48); k=2.5; if(t>6.2){ G.mode='end'; A.sfx.press(); G.endDone(); } }
  else if(G.mode==='end'){ want.set(3,stage.floor+5,stage.pinZ+11); wl.set(0,stage.floor+1,stage.pinZ); k=1.5; }
  else { const b=stage.balls[0]; let z=stage.pinZ+9.4, x=0, y=stage.floor+4.2; if(b&&G.mode==='roll'){ const p=b.m.position; const z2=p.z+7; if(z2>z){ z=z2; x=p.x*.6; y=Math.max(p.y,stage.groundY)+3.1; } } if(G.mode==='rival'){ z=stage.pinZ+10; } want.set(x+(G.slowT>0?.9:0),y,G.slowT>0?Math.max(z-1.6,stage.pinZ+7.4):z); wl.set(x*.5,Math.min(y-2.6,stage.floor+(z>stage.pinZ+14?1.2:.55)),Math.max(z-13,stage.pinZ-1.6)); k=G.mode==='roll'?9:3.5; }
  const e=1-Math.exp(-k*dt); cam.position.lerp(want,e); look.lerp(wl,e); cam.lookAt(look); if(G.shake>0&&!calm){ G.shake=Math.max(0,G.shake-dt*1.7); const s=G.shake*.22; cam.position.x+=(Math.random()-.5)*s; cam.position.y+=(Math.random()-.5)*s; }
  sun.target.position.set(0,look.y-1,cam.position.z-9); sun.position.set(13,24+look.y,cam.position.z+3); sky.position.copy(cam.position);
}

/* ---------- newspaper screens ---------- */
const el=$('#sheet');
function sheet(html, cls=''){ el.innerHTML=html; el.className=cls; el.hidden=false; el.scrollTop=0; const h=el.querySelector('h1,h2'); if(h){ h.tabIndex=-1; h.focus({preventScroll:true}); } }
function closeSheet(){ el.hidden=true; el.innerHTML=''; $('#home').hidden=true; }
const mast=()=>`<header class="mast"><p>${PAPER}</p><div><span>${TOWN}, population mixed</span><span>One dollar, or best offer</span></div></header>`;
const ads=(n=2)=>{ const a=[...ADS].sort(()=>Math.random()-.5).slice(0,n); return `<div class="ads">${a.map(x=>`<section><h3>${x[0]}</h3><p>${x[1]}</p></section>`).join('')}</div>`; };
function halftone(src){ const c=document.createElement('canvas'); const w=c.width=480,h=c.height=330,g=c.getContext('2d'); g.fillStyle='#f9ddd6'; g.fillRect(0,0,w,h); const d=src.getContext('2d').getImageData(0,0,w,h).data; const lum=(x,y)=>{ const i=((clamp(y|0,0,h-1))*w+clamp(x|0,0,w-1))*4; return (d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255; }; let lo=1,hi=0; for(let i=0;i<d.length;i+=164){ const l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255; lo=Math.min(lo,l); hi=Math.max(hi,l); } const s=3.4, ca=Math.cos(.5), sa=Math.sin(.5); g.fillStyle='#1c1a22'; for(let a=-260;a<620;a+=s) for(let b=-360;b<420;b+=s){ const x=a*ca-b*sa+40, y=a*sa+b*ca+40; if(x<-3||y<-3||x>w+3||y>h+3) continue; const l=clamp((lum(x,y)-lo)/(hi-lo||1),0,1), r=Math.sqrt(1-l)*s*.72; if(r>.35){ g.beginPath(); g.arc(x,y,r,0,6.3); g.fill(); } } return c; }
function paperResult({us,them,win,total,first}){
  const i=G.venue, v=VENUES[i], end=first&&i===9; const next=save.won<10?save.won:null, u=G.unlocked; const body=win?v.win:v.lose;
  sheet(`<article class="paper">${mast()}<h1 class="head">${win?'Aliens win':'Aliens lose'}</h1><p class="deck">${win?(end?'Moon released. Town asks what happens to tides now.':`${v.rival} fall ${us} to ${them} at ${v.name}`):`${v.rival} hold on, ${them} to ${us}. Humans unbearable about it`}</p><figure><div id="pic"></div><figcaption>${G.photoN===10?'All ten pins, moments before a career change.':G.photoN>5?'Pins leaving work early.':'The scene at impact, such as it was.'}</figcaption></figure><div class="cols">${body.map(p=>`<p>${p}</p>`).join('')}${first||!win?`<p>${win?v.fee:'The rematch is free. The shoes are not.'}</p>`:''}</div>
  <dl class="tally"><div><dt>Prize and tips</dt><dd>${money(total)}</dd></div><div><dt>Impound bill</dt><dd>${save.won>9?'Paid':money(FEES[save.won])}</dd></div></dl>${u?`<aside class="hire" style="--c:#${u.color.toString(16).padStart(6,'0')}"><h3>${u.name} joins the team</h3><p>${u.blurb} ${u.does}</p></aside>`:''}
  <div class="acts">${win&&next!==null&&first?`<button class="go" data-a="play" data-i="${next}">Bowl at ${VENUES[next].name}</button>`:`<button class="go" data-a="${end?'schedule':'again'}">${end?'See the full league':win?'Bowl it again':'Rematch'}</button>`}<button data-a="shop">Pro shop, ${money(save.money)}</button><button data-a="home">Front page</button></div>${ads()}</article>`);
  const pic=G.photo?halftone(G.photo):null; if(pic) $('#pic').append(pic); else $('#pic').parentElement.remove();
}
function intro(){ sheet(`<article class="paper">${mast()}<h1 class="head">Moon towed</h1><p class="deck">Visitors left it in a loading zone for eleven minutes</p><div class="cols"><p>Six visitors from elsewhere came back from buying jerky to find their moon on a flatbed. The impound lot wants ${money(FEES[0])}, in cash, and the figure is climbing while you read this.</p><p>The visitors own no cash. They own one coupon. The only prize money in ${TOWN} belongs to the bowling league, which has no rule against round people, or against throwing them.</p><p>Ten teams stand between them and the moon.</p></div><div class="acts"><button class="go" data-a="play" data-i="0">Join the league</button></div>${ads()}</article>`); save.intro=true; store(); }
function schedule(){ const s2=save.won>9; sheet(`<article class="paper"><h1 class="page">League schedule</h1>${s2?'<p class="note">Season two. Same lanes, meaner teams, bigger prizes.</p>':''}<ol class="sched">${VENUES.map((v,i)=>{ const open=i<=save.won, b=save.best[v.id]; return `<li><button ${open?'':'disabled'} data-a="play" data-i="${i}" ${s2?'data-l="2"':''}><b>${v.name}</b><span>${open?`Against ${v.rival}`:'Win the match before it'}</span><em>${b?`Best ${b}`:i===save.won?'Up next':open?'Open':''}</em></button></li>`; }).join('')}</ol><div class="acts"><button data-a="home">Front page</button></div></article>`); }
const price=u=>Math.round(u.base*Math.pow(1.75,save.up[u.id])/10)*10;
function shop(){ sheet(`<article class="paper"><h1 class="page">Pro shop</h1><p class="note">You have ${money(save.money)}. The moon has its own account.</p><ul class="shop">${UPGRADES.map(u=>{ const l=save.up[u.id],p=price(u); return `<li><div><b>${u.name}</b><span>${u.desc}</span><meter min="0" max="5" value="${l}" aria-label="${l} of 5"></meter></div><button data-a="buy" data-u="${u.id}" ${l>4||save.money<p?'disabled':''}>${l>4?'Full':money(p)}</button></li>`; }).join('')}</ul><h2 class="page">Hats</h2><ul class="shop">${HATS.map(h=>{ const own=save.hats.includes(h.id),on=save.hat===h.id; return `<li><div><b>${h.name}</b></div><button data-a="hat" data-h="${h.id}" ${on||(!own&&save.money<h.cost)?'disabled':''}>${on?'Wearing':own?'Wear':money(h.cost)}</button></li>`; }).join('')}</ul><div class="acts"><button class="go" data-a="next">Back to bowling</button><button data-a="home">Front page</button></div></article>`); }
function home(){ A.roll(0); G.pause=false; G.timers=[]; G.booted=false; G.fly=0; G.hype=0; $('#hud').hidden=true; document.body.classList.remove('playing'); if(G.idle){ scene.remove(G.idle); G.idle=null; } arrows.forEach(a=>a.visible=false); closeSheet(); stage.build('lot',true); paint(VENUES[0]); G.mode='title'; G.lineup=CREW.map((c,i)=>{ const o=M.alien(c,save.hat); o.position.set((i%3-1)*1.55+(i>2?.5:-.3),-1.4+M.R,i>2?-1.8:.1); stage.group.add(o); return o; }); if(save.won>9){ const b=stage.moon.getObjectByName('boot'); if(b) b.visible=false; stage.moon.position.y=6.5; }
  const n=Math.min(save.won,9); $('#playname').textContent=save.won>9?'Season two':save.won||save.intro?VENUES[n].name:'Get the moon back'; $('#purse').textContent=money(save.money); $('#home').hidden=false; cam.position.set(0,2,9); look.set(0,1.1,-6); }
const nextUp=()=>save.won>9?schedule():startMatch(save.won);
document.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b) return; A.unlock(); A.sfx.tap(); if(save.sound) A.music(true); const a=b.dataset.a, lv=+(b.dataset.l||1);
  if(a==='start') save.intro?nextUp():intro(); if(a==='next') nextUp(); if(a==='play') startMatch(+b.dataset.i,lv); if(a==='again') startMatch(G.venue,G.level); if(a==='home') home(); if(a==='schedule') schedule(); if(a==='shop') shop(); if(a==='resume'){ closeSheet(); G.pause=false; }
  if(a==='buy'){ const u=UPGRADES.find(x=>x.id===b.dataset.u),p=price(u); if(save.money>=p&&save.up[u.id]<5){ save.money-=p; save.up[u.id]++; store(); A.sfx.cash(); const y=el.scrollTop; shop(); el.scrollTop=y; } }
  if(a==='hat'){ const h=HATS.find(x=>x.id===b.dataset.h); if(!save.hats.includes(h.id)){ if(save.money<h.cost) return; save.money-=h.cost; save.hats.push(h.id); A.sfx.cash(); } save.hat=h.id; store(); const y=el.scrollTop; shop(); el.scrollTop=y; }
  if(a==='sound'){ save.sound=!save.sound; store(); A.setSound(save.sound); A.music(save.sound); soundUI(); } });
const soundUI=()=>document.querySelectorAll('[data-a=sound]').forEach(b=>{ b.textContent=save.sound?'Sound on':'Sound off'; b.setAttribute('aria-pressed',save.sound); });
document.addEventListener('visibilitychange',()=>A.sleep(document.hidden));

(async()=>{ try {
  await RAPIER.init(); await Promise.race([Promise.all([document.fonts.load('40px "League Gothic"'),document.fonts.load('40px UnifrakturCook'),document.fonts.load('16px "Libre Caslon Text"')]),new Promise(r=>setTimeout(r,2500))]);
  initScene(); A.setSound(save.sound); soundUI(); home(); $('#load').remove(); last=performance.now(); requestAnimationFrame(frame);
  if(location.hash==='#test') window.AW={ rivalFrame, G, stage, save, startMatch, launch, power, physics, tickTimers, score, home, setBall, newBall, CREW, VENUES, finish, freeMoon, paperResult, renderer, update, get cam(){return cam;} };
} catch(e){ console.error(e); $('#load').textContent='This browser turned off 3D graphics, so the lanes are closed. Turn on WebGL and reload.'; } })();
