import * as T from 'three';
import {OrbitControls} from 'three/orbit';
import {TYPES,CAB,RISE,starter,extras,SONGS,body,mat} from 'parts';
import {KNOBS,PRESETS,CLEAN,Phone} from 'phone';
const $=s=>document.querySelector(s),L=window.Lang,KEY='solenoid-symmetry-1';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// PURPLE EDIT: three songs, pedal settings, and older saves get the new parts added without losing anything
const added=[]; // songs his save hasn't met yet
let S=starter(),songs=Object.fromEntries(Object.keys(SONGS).map(k=>[k,SONGS[k].code])),cur='lunch',pedal=CLEAN(),undo=[],sel=null,cableFrom=null,locked=false,showWires=true;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.parts&&s.parts.every(p=>TYPES[p.type]&&isFinite(p.x+p.y+p.z+p.ry+p.tip))){S={parts:s.parts,cables:s.cables};
 if(!s.v){songs.lunch=s.code;const X=extras(),have=new Set(S.parts.map(p=>p.id)),fresh=new Set();X.parts.forEach(p=>{if(!have.has(p.id)){S.parts.push(p);fresh.add(p.id);have.add(p.id);}});X.cables.forEach(c=>{if(c.every(i=>have.has(i))&&c.some(i=>fresh.has(i)))S.cables.push(c);});}
 else{for(const k in songs)if(typeof s.songs[k]==='string')songs[k]=s.songs[k];else added.push(k);if(songs[s.cur])cur=s.cur;KNOBS.forEach(q=>{const v=s.pedal&&s.pedal[q.k];if(v>=q.min&&v<=q.max)pedal[q.k]=v;});}}}catch(e){}
let code=songs[cur];
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({v:2,...S,songs:{...songs,[cur]:code},cur,pedal}));}catch(e){}},250);}
const get=id=>S.parts.find(p=>p.id===id),ty=p=>TYPES[p.type],onTop=id=>S.parts.find(p=>p.on===id);
const word=p=>ty(p).word?ty(p).word(p):null;
const nick=p=>p.type==='bar'?p.note+' bar':ty(p).hit?ty(p).label.toLowerCase()+(S.parts.filter(q=>q.type===p.type).length>1?' '+p.id.replace(/\D/g,''):''):p.id;
const title=p=>p.type==='bar'?'Xylophone bar '+p.note:ty(p).label+' '+p.id.replace(/\D/g,'');
function snap(){undo.push(JSON.stringify(S));if(undo.length>40)undo.shift();}
let toastT;function toast(m,ms){const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(toastT);toastT=setTimeout(()=>t.className='',ms||2600);}

/* ---------- 3D ---------- */
const view=$('#view'),R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;view.prepend(R.domElement);const cv=R.domElement;cv.setAttribute('aria-label','3D workbench');
const scene=new T.Scene();scene.background=new T.Color('#e4dff0');const cam=new T.PerspectiveCamera(38,1,.5,200),ctl=new OrbitControls(cam,cv);ctl.maxPolarAngle=1.52;ctl.minDistance=7;ctl.maxDistance=150;ctl.addEventListener('change',()=>dirty=true);
scene.add(new T.HemisphereLight('#ffffff','#a99fbd',1.9));const sun=new T.DirectionalLight('#fff4e4',2.3);sun.position.set(-12,32,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-24,right:24,top:26,bottom:-26,near:1,far:85});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun);
{const c=document.createElement('canvas');c.width=870;c.height=1024;const g=c.getContext('2d');g.fillStyle='#cfc4e2';g.fillRect(0,0,870,1024);for(let i=0;i<=34;i++){g.fillStyle=i%4?'#c4b7da':'#b3a3ce';g.fillRect(i*25.6-1,0,2,1024);}for(let i=0;i<=40;i++){g.fillStyle=i%4?'#c4b7da':'#b3a3ce';g.fillRect(0,i*25.6-1,870,2);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(new T.BoxGeometry(34,.4,40),[1,1,0,1,1,1].map(x=>new T.MeshStandardMaterial(x?{color:'#8d79b3'}:{map:t,roughness:.95})));m.position.set(0,-.2,.8);m.receiveShadow=true;scene.add(m);}
const ghost=new T.MeshBasicMaterial();ghost.visible=false;
const nodes={};
function build(p){
 const t=ty(p),g=new T.Group(),{b,u}=body(p,S.parts.filter(q=>q.type===p.type).length>1);g.add(b);g.userData=u;u.id=p.id;u.body=b;
 if(p.type==='phone'){u.screen.material.map=screenTex;u.screen.material.needsUpdate=true;}
 const hh=t.h+.3;g.add(box(Math.max(1.3,t.w),hh,Math.max(1.3,u.len&&p.type==='bar'?u.len:t.d),ghost,0,hh/2,0));
 u.sig=sig(p);nodes[p.id]=g;scene.add(g);return g;
}
const box=(w,h,d,m,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x||0,y||0,z||0);return b;};
const screenTex=new T.CanvasTexture(document.createElement('canvas'));screenTex.colorSpace=T.SRGBColorSpace;screenTex.anisotropy=8;
const isHost=p=>/^(piston|motor|gearmotor)$/.test(p.type);
function dock(q,o){if(q.type==='piston')return[q.x,q.y+1.75+RISE,q.z];const d=1.08+ty(o).w/2,r=q.ry*Math.PI/180;return[q.x+Math.cos(r)*d+Math.sin(r)*.35,q.y,q.z-Math.sin(r)*d+Math.cos(r)*.35];}
const sig=p=>p.type+'|'+(p.note||'')+'|'+(ty(p).board?S.parts.filter(q=>q.type===p.type).length>1:'');
function drop(g){g.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material&&m.material.map&&m.material.map!==screenTex){m.material.map.dispose();m.material.dispose();}});scene.remove(g);}
function place(p){ // tipping turns the part on its side and rests it on whatever it stands on
 const g=nodes[p.id],t=ty(p);let y=p.y;if(p.on)[p.x,y,p.z]=dock(get(p.on),p);R.shadowMap.needsUpdate=true;if(g.userData.slab)g.userData.slab.visible=!onTop(p.id);
 g.position.set(p.x,y,p.z);g.rotation.y=p.ry*Math.PI/180;const b=g.userData.body,k=p.tip%4;b.rotation.x=k*Math.PI/2;b.position.set(0,k===2?t.h:k?t.d/2:0,k===1?-t.h/2:k===3?t.h/2:0);
}
function sync(){for(const id in nodes){const p=get(id);if(!p||nodes[id].userData.sig!==sig(p)){drop(nodes[id]);delete nodes[id];}}
 S.parts.forEach(p=>{if(!nodes[p.id])build(p);});S.parts.forEach(place);cables();mark();dirty=true;}
const cabG=new T.Group();scene.add(cabG);const cabM={};for(const k in CAB)cabM[k]=mat(CAB[k][0],{roughness:.5});
function kind(a,b){const s=[a,b].map(i=>get(i).type);if(s.includes('psu')||s.includes('buck'))return'power';if(s.includes('can'))return'can';if(s.some(k=>/^(piston|motor|gearmotor|pump|fan|hdd|shaker|stepper)$/.test(k)))return'coil';return'signal';}
function cables(){
 cabG.children.forEach(m=>m.geometry.dispose());cabG.clear();cabG.visible=showWires;if(!showWires)return;
 const ends=[];S.cables.forEach(([a,b],i)=>{ends.push({i,p:a,o:b},{i,p:b,o:a});});const side={};
 ends.forEach(e=>{const p=get(e.p),o=get(e.o),r=p.ry*Math.PI/180,dx=o.x-p.x,dz=o.z-p.z;e.lx=dx*Math.cos(r)-dz*Math.sin(r);e.lz=dx*Math.sin(r)+dz*Math.cos(r);e.s=!ty(p).board?-1:e.lz<0?-1:1;(side[e.p+e.s]=side[e.p+e.s]||[]).push(e);});
 for(const k in side){const A=side[k].sort((a,b)=>a.lx-b.lx),p=get(A[0].p),t=ty(p),n=A.length,gap=Math.min(.34,t.w*.84/n),r=p.ry*Math.PI/180;A.forEach((e,j)=>{const w=(q,y)=>{const x=(j-(n-1)/2)*gap,z=e.s*(t.d/2*(p.type==='piston'?.7:1)+q);return new T.Vector3(p.x+x*Math.cos(r)+z*Math.sin(r),y,p.z-x*Math.sin(r)+z*Math.cos(r));};const h=p.y+(p.type==='piston'?.15:Math.min(.35,t.h*.5));e.a=w(-.04,h);e.b=w(.22,Math.max(.1,h*.9));e.c=w(.5+j*.05,.07+(e.i%5)*.035);});}
 S.cables.forEach(([a,b],i)=>{const x=ends[i*2],y=ends[i*2+1],m=x.c.clone().lerp(y.c,.5);const c=new T.CatmullRomCurve3([x.a,x.b,x.c,m,y.c,y.b,y.a],false,'centripetal');const k=kind(a,b);const o=new T.Mesh(new T.TubeGeometry(c,34,k==='power'?.062:.05,5),cabM[k]);o.castShadow=true;cabG.add(o);});
}
const ring=new T.Mesh(new T.RingGeometry(1,1.13,44),new T.MeshBasicMaterial({color:'#6a35b0',side:T.DoubleSide,transparent:true,opacity:.9,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=5;scene.add(ring);
function mark(){const p=sel&&get(sel);ring.visible=!!p;if(p){const t=ty(p);ring.scale.setScalar(Math.max(t.w,t.d)*.62+.2);ring.position.copy(nodes[p.id].position);ring.position.y+=.05;}}
function resize(){const w=view.clientWidth,h=view.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(phoneMode)look('phone');dirty=true;}
let phoneMode=false;
function look(v){const a=cam.aspect,f=Math.tan(19*Math.PI/180);phoneMode=false;press2('phone',false);view.classList.remove('ph');
 if(v==='phone'){const p=S.parts.find(q=>q.type==='phone');if(p){const m=nodes[p.id].userData.screen;m.updateWorldMatrix(true,false);const c=m.getWorldPosition(new T.Vector3()),n=new T.Vector3(0,0,1).transformDirection(m.matrixWorld),upv=new T.Vector3(0,1,0).transformDirection(m.matrixWorld),d=Math.max(3.35/f,1.75/(f*a));c.addScaledVector(upv,.36);{const side=new T.Vector3(1,0,0).transformDirection(m.matrixWorld);c.addScaledVector(side,Math.max(0,Math.min(1.7,d*f*a-1.6)));}ctl.target.copy(c);cam.position.copy(c).addScaledVector(n,d);phoneMode=true;press2('phone',true);sel=null;mark();ctl.update();dirty=true;view.classList.add('ph');return;}}
 let x0=99,x1=-99,z0=99,z1=-99;S.parts.forEach(p=>{const t=ty(p),r=Math.max(t.w,t.d)/2;x0=Math.min(x0,p.x-r);x1=Math.max(x1,p.x+r);z0=Math.min(z0,p.z-r);z1=Math.max(z1,p.z+r);});if(x0>x1){x0=z0=-6;x1=z1=6;}
 const cx=(x0+x1)/2,cz=(z0+z1)/2,hw=(x1-x0)/2+.6,hd=(z1-z0)/2+1;
 if(v==='top'){const y=Math.max((hd+1.8)/f,hw/(f*a))+1;ctl.target.set(cx,0,cz-1.6);cam.position.set(cx,y,cz-1.55);}
 else if(v==='front'){const d=Math.max(hw/(f*a),4.5/f);ctl.target.set(cx,2.2,z1-6);cam.position.set(cx,2.2+d*.32,z1-6+d);}
 else{const d=Math.max(hw*1.1/(f*a),hd*.93/f);ctl.target.set(cx,0,cz+.8);cam.position.set(cx,d*.86,cz+.8+d*.68);}ctl.update();dirty=true;}
const press2=(v,on)=>document.querySelector(`#views [data-v=${v}]`).setAttribute('aria-pressed',on);
function zoomTo(p){phoneMode=false;view.classList.remove('ph');press2('phone',false);const c=nodes[p.id].position,k=9+Math.max(ty(p).w,ty(p).d)*1.3;ctl.target.set(c.x,c.y+ty(p).h/2,c.z);cam.position.set(c.x,c.y+k*.62,c.z+k*.78);ctl.update();dirty=true;}
new ResizeObserver(resize).observe(view);

/* ---------- touching things ---------- */
const ray=new T.Raycaster(),pt=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),hitP=new T.Vector3();let drag=null;
function aim(e){const r=cv.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,cam);}
function pick(e){aim(e);const h=ray.intersectObjects(Object.values(nodes),true).filter(x=>x.object.visible);if(!h.length)return null;const real=h.find(x=>x.object.material!==ghost)||h[0];let o=real.object;while(o&&!o.userData.id)o=o.parent;return o&&{id:o.userData.id,y:real.point.y,pt:real.point,obj:real.object,uv:real.uv};}
let onPhone=null;const phoneUV=e=>{aim(e);const m=Object.values(nodes).map(n=>n.userData.screen).find(Boolean),h=m&&ray.intersectObject(m)[0];return h&&h.uv;};
cv.addEventListener('pointerdown',e=>{if(drag||onPhone!==null)return;const h=pick(e);if(!h)return;if(!e.isPrimary)return;
 if(phoneMode&&get(h.id).type==='phone'){ctl.enabled=false;onPhone=e.pointerId;const uv=phoneUV(e);try{cv.setPointerCapture(e.pointerId);}catch(_){}stopTour();if(uv){phone.finger=null;phone.press(uv.x*540,(1-uv.y)*1080);repaint();}return;}
 drag={id:h.id,pid:e.pointerId,sx:e.clientX,sy:e.clientY,moved:false,was:JSON.stringify(S)};plane.constant=-h.y;const p=get(h.id);drag.ox=p.x-h.pt.x;drag.oz=p.z-h.pt.z;
 if(!locked){ctl.enabled=false;try{cv.setPointerCapture(e.pointerId);}catch(_){}}},true);
cv.addEventListener('pointermove',e=>{if(onPhone===e.pointerId){const uv=phoneUV(e);if(uv){phone.move(uv.x*540);repaint();}return;}if(!drag||e.pointerId!==drag.pid)return;if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<8)return;drag.moved=true;if(locked)return;
 const p=get(drag.id);if(!p)return;if(sel!==p.id){sel=p.id;}aim(e);if(!ray.ray.intersectPlane(plane,hitP))return;let x=Math.max(-16.4,Math.min(16.4,hitP.x+drag.ox)),z=Math.max(-18.4,Math.min(20,hitP.z+drag.oz));
 if(ty(p).hit){const t=nearHost(x,z,p);if(t){p.on=t.id;}else{if(p.on){p.y=dock(get(p.on),p)[1];drag.lift=true;}delete p.on;p.x=x;p.z=z;}}else{p.x=x;p.z=z;}
 place(p);const o=onTop(p.id);if(o)place(o);cables();mark();dirty=true;});
function nearHost(x,z,me){let best=null,bd=.9;S.parts.forEach(q=>{if(!isHost(q))return;const o=onTop(q.id);if(o&&o.id!==me.id)return;const k=dock(q,me),d=Math.hypot(k[0]-x,k[2]-z);if(d<bd){bd=d;best=q;}});return best;}
function up(e){if(onPhone===e.pointerId){onPhone=null;ctl.enabled=true;phone.release();repaint();return;}if(!drag||e.pointerId!==drag.pid)return;const d=drag;drag=null;ctl.enabled=true;const p=get(d.id);if(!p)return;
 if(d.moved){if(!locked){undo.push(d.was);if(d.lift&&!p.on){p.y=0;}changed();if(p.on)toast(`${title(p)} is parked ${get(p.on).type==='piston'?'above':'beside'} ${p.on}.`);else if(d.lift)toast(`${title(p)} is on the table. Raise it with the Height slider if you want it in the air.`,4200);}return;}
 if(cableFrom&&cableFrom!==p.id){wire(cableFrom,p.id);return;}
 sel=p.id;mark();dirty=true;panel();poke(p);}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function wire(a,b){cableFrom=null;const i=S.cables.findIndex(c=>(c[0]===a&&c[1]===b)||(c[0]===b&&c[1]===a));if([a,b].some(i=>ty(get(i)).hit||get(i).type==='phone')){toast([a,b].some(i=>get(i).type==='phone')?'The phone talks over Wi-Fi. No cable needed.':'That one just gets hit. It doesn\'t take a cable.');panel();return;}snap();if(i>=0){S.cables.splice(i,1);toast(`Cable from ${a} to ${b} removed.`);}else{S.cables.push([a,b]);toast(`Cable added from ${a} to ${b}.`);}changed();}
function changed(){sync();follow();recompile();panel();save();}

/* ---------- does it have the cables it needs ---------- */
const links=id=>S.cables.filter(c=>c.includes(id)).map(c=>c[0]===id?c[1]:c[0]);
function powered(id,seen){const t=get(id).type;if(t==='psu')return true;seen=seen||new Set([id]);return links(id).some(o=>{if(seen.has(o))return false;seen.add(o);const k=get(o).type;return k==='psu'||(k==='buck'&&powered(o,seen));});}
const NEEDS={piston:'mos',motor:'mos',gearmotor:'mos',pump:'mos',fan:'mos',hdd:'mos',shaker:'mos',stepper:'driver',floppy:'shift',printer:'serial',relay:'esp',rack:'esp',piezo:'esp'},FIVE=/^(floppy|relay|rack)$/,DRV={mos:'MOSFET board',driver:'stepper driver',shift:'level shifter',serial:'serial adapter',esp:'ESP'};
function trouble(p){const n=NEEDS[p.type];if(!n)return null;const near=(i,k)=>links(i).filter(j=>get(j).type===k),d=near(p.id,n),live=i=>near(i,'esp').some(j=>powered(j));
 if(FIVE.test(p.type)&&!near(p.id,'buck').some(i=>powered(i)))return'has no 5 volt cable';
 if(!d.length)return`has no cable to ${n==='esp'?'an':'a'} ${DRV[n]}`;
 if(n==='esp')return d.some(i=>powered(i))?null:'is on an ESP with no power';
 if((n==='mos'||n==='driver')&&!d.some(i=>near(i,'psu').length))return`is on a ${DRV[n]} with no 12 volt cable`;
 return d.some(live)?null:`is on a ${DRV[n]} with no powered ESP telling it what to do`;}
const AMPS={piston:2,motor:.8,gearmotor:.8,pump:.8,fan:.3,hdd:.5,shaker:.1,stepper:1};
let mute={};
function check(){mute={};const out=[];S.parts.forEach(p=>{const t=trouble(p);if(t){mute[p.id]=t;out.push(['bad',`${p.id} ${t}, so it is silent.`]);}});
 S.parts.filter(p=>p.type==='piston'&&!onTop(p.id)).forEach(p=>out.push(['',`${p.id} has nothing above it. Fire it and the piston goes sightseeing.`]));
 S.parts.filter(p=>p.type==='mos').forEach(p=>{const n=links(p.id).filter(i=>NEEDS[get(i).type]==='mos').length;if(n>4)out.push(['bad',`${p.id} is running ${n} things and only has 4 channels.`]);});
 const esps=S.parts.filter(p=>p.type==='esp');if(esps.length>1){const seen=new Set([esps[0].id]),q=[esps[0].id];while(q.length)links(q.pop()).forEach(i=>{if(!seen.has(i)&&/^(can|esp)$/.test(get(i).type)){seen.add(i);q.push(i);}});if(esps.some(p=>!seen.has(p.id)))out.push(['',`The ESPs aren't joined by CAN bus, so on real hardware they would drift apart.`]);}
  let mx=0;{const pts=[];C.events.forEach(e=>{const p=get(e.part),w=p&&!mute[p.id]&&AMPS[p.type];if(w)pts.push([e.t,w],[e.t+Math.max(.03,e.act==='hit'||e.act==='thump'?.12:e.d-.01),-w]);});pts.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);let k=0;pts.forEach(q=>{k+=q[1];mx=Math.max(mx,k);});}
 const sup=5*S.parts.filter(p=>p.type==='psu').length;if(mx>0)out.push([mx>sup?'bad':'ok',`At its busiest this song pulls about ${+mx.toFixed(1)} amps at 12 volts, going by guesses like 2 amps a piston. The bench supplies ${sup}${mx>sup?', so spread the hits out or add a supply.':'.'}`]);
 $('#check').innerHTML=(out.length?out:[['ok','Everything that makes sound has the cables it needs.']]).map(o=>`<div class="note ${o[0]}">${esc(o[1])}</div>`).join('')+'<p class="dim">This checks which cables exist. It can\'t prove real wiring is safe, and each solenoid still needs its own diode.</p>';}

/* ---------- code follows the bench ---------- */
let lastOver={};const overs=()=>{const o={};S.parts.forEach(p=>{if(isHost(p)){const t=onTop(p.id);o[p.id]=t?word(t):null;}});return o;};
function follow(){songs[cur]=code;const n=overs();for(const s in songs)songs[s]=followText(songs[s],n);for(const k in n)if(n[k]||!(k in lastOver))lastOver[k]=n[k];if(songs[cur]!==code){code=songs[cur];$('#code').value=code;}}
function followText(text,n){return text.split('\n').map(l=>{const m=/^(\s*)((?:piston|motor|gearmotor)\d+)(\s+(?:hits|thumps)\s+)(?!on\b|every\b)(\S+)(\s+(?:on|every)\b.*)$/i.exec(l);if(!m)return l;const id=m[2].toLowerCase(),a=lastOver[id],b=n[id];if(a&&b&&a!==b&&m[4].toLowerCase()===a.toLowerCase())return m[1]+m[2]+m[3]+b+m[5];return l;}).join('\n');}
const ORDER=['piston','gearmotor','motor','printer','relay','hdd','rack','shaker','pump','fan','stepper','floppy','piezo'],num=p=>+p.id.replace(/\D/g,'');
const roster=()=>S.parts.filter(p=>ORDER.includes(p.type)).sort((a,b)=>a.type===b.type?num(a)-num(b):ORDER.indexOf(a.type)-ORDER.indexOf(b.type)).map(p=>{const o=onTop(p.id);return{id:p.id,type:p.type,over:o?word(o):null};});
let C=L.compile('',[]);
function recompile(){const bt=ac?ac.currentTime:0,b=beatNow();C=L.compile(code,roster().sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true})));setLoopMenu();if(playing)rebase(b,bt);check();drawProblems();if(!$('#grid').hidden)drawGrid();if($('#hitbox').open)hitList();save();}

/* ---------- sound and time ---------- */
const AC=window.AudioContext||window.webkitAudioContext;let ac=null,band=null,playing=false,b0=0,t0=0,sched=0,win=[0,4],timer=null;const fx=[];let own={};
async function wake(){if(!ac){ac=new AC({latencyHint:'interactive'});band=new Band(ac);band.out.gain.value=$('#vol').value/100;setPedalSound();await Promise.race([Promise.all([band.load(window.SAMPLES),...Object.keys(own).map(k=>useOwn(k,own[k]).catch(()=>{}))]),new Promise(r=>setTimeout(r,2500))]);}if(ac.state!=='running')await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,800))]);}
['touchend','click'].forEach(k=>document.addEventListener(k,()=>{if(ac&&ac.state!=='running')ac.resume().catch(()=>{});},true));
const useOwn=async(k,ab)=>{band.own[k]=await new Promise((ok,no)=>ac.decodeAudioData(ab.slice(0),ok,no));};
const bps=()=>C.tempo/60*pedal.speed/100,sw=b=>{const s=pedal.swing/100*.17,i=Math.floor(b),f=b-i;return i+(f<.5?f*(.5+s)/.5:.5+s+(f-.5)*(.5-s)/.5);},setPedalSound=()=>{if(band)band.pedal(pedal,1/bps());},raw=()=>playing?b0+(ac.currentTime-t0)*rate:b0;let rate=2;
function beatNow(){const n=win[1]-win[0];if(!playing)return win[0];return win[0]+((Math.max(0,raw()))%n);}
function setWin(){const v=$('#loop').value;const s=v===''?null:C.order[+v];win=s?[s.start*4,(s.start+s.bars)*4]:[0,Math.max(4,C.beats)];}
function rebase(at,now){now=now||ac.currentTime;setWin();rate=bps();if(now<=t0&&b0===0)return;const n=win[1]-win[0];let r=at-win[0];if(!(r>=0&&r<n))r=0;const ahead=Math.max(0,horizon-now);b0=r;t0=now;sched=r+ahead*rate;}
let horizon=0;
function tick(){if(!playing)return;const look=document.hidden?1.3:.14,now=ac.currentTime,to=b0+(now+look-t0)*rate,n=win[1]-win[0];if(to<=sched)return;
 const k0=Math.floor(sched/n),k1=Math.floor(to/n);for(let k=k0;k<=k1;k++)for(const e of C.events){if(e.t<win[0]||e.t>=win[1])continue;const b=k*n+e.t-win[0];if(b>=sched-1e-9&&b<to-1e-9)fire(e,t0+(sw(b)-b0)/rate,e.d/rate);}sched=to;horizon=now+look;}
const SAY={relay:'relay',hdd:'tick',pump:'pump',fan:'fan',shaker:'shaker',rack:'rack'};
function tune(type,n){const r=L.NOTES[type];n+=pedal.key;while(n>L.midi(r[2]))n-=12;while(n<L.midi(r[1]))n+=12;return n;}
function fire(e,when,dur){const p=get(e.part);if(!p||mute[p.id])return;let at=when||ac.currentTime;let len=dur;const vel=Math.min(1.2,e.vel*pedal.hard/80),strike=o=>band.play(ty(o).snd||o.type,{when:at,vel,note:o.note?L.midi(o.note):0});
 if(p.type==='motor')at+=Math.random()*.035;
 if(e.act==='hit'){const o=onTop(p.id);band.play('clack',{when:at,vel});if(o)strike(o);else band.play('miss',{when:at,vel});}
 else if(e.act==='thump'){const o=onTop(p.id);if(o){strike(o);band.play('clack',{when:at,vel});}else band.play('thump',{when:at,vel});}
 else if(e.act==='note')band.play(p.type,{when:at,vel,note:tune(p.type,e.note),dur});
 else if(p.type==='printer'){len=e.act==='cut'?.2:Math.max(.18,dur);band.play(e.act,{when:at,vel,dur:len});}
 else{len=Math.max(.1,dur);band.play(e.act==='seek'?'seek':SAY[p.type],{when:at,vel,dur:len});}
 fx.push({id:p.id,act:e.act,at,len,note:e.note});}
async function poke(p){if(p.type==='phone')return look('phone');await wake();const top=p.on&&get(p.on);if(top)p=top;
 if(ty(p).hit)return band.play(ty(p).snd||p.type,{vel:.8,note:p.note?L.midi(p.note):0});if(!NEEDS[p.type])return;if(mute[p.id])return toast(`${p.id} ${mute[p.id]}.`);
 if(L.NOTES[p.type]){const r=L.NOTES[p.type];let n=L.midi($('#gnote').value||'C4');while(n<L.midi(r[1]))n+=12;while(n>L.midi(r[2]))n-=12;return fire({part:p.id,act:'note',note:n,vel:.8},0,.4);}
 const acts=Object.values(L.DO[p.type]);fire({part:p.id,act:acts[Math.floor(Math.random()*acts.length)],vel:.85},0,p.type==='printer'?.25:.7);}
async function play(){if(playing){playing=false;clearInterval(timer);$('#play').textContent='Play';repaint();fx.length=0;horizon=0;band.out.gain.setTargetAtTime(0,ac.currentTime,.015);setTimeout(()=>{if(!playing)band.out.gain.value=$('#vol').value/100;},260);dirty=true;return;}
 await wake();band.out.gain.cancelScheduledValues(0);band.out.gain.value=$('#vol').value/100;setWin();rate=bps();b0=0;t0=ac.currentTime+.08;sched=0;horizon=0;playing=true;$('#play').textContent='Stop';repaint();timer=setInterval(tick,25);tick();if(ac.state!=='running')toast('The phone is blocking sound. Tap Play again.');}
$('#play').onclick=()=>{stopTour();showOn('play');play();};$('#loop').onchange=()=>{if(playing)rebase(win[0]);const v=$('#loop').value;if(v!==''&&C.order[+v]){gsec=C.order[+v].name;if(!$('#grid').hidden)drawGrid();}};
function setLoopMenu(){const s=$('#loop'),v=s.value;const h='<option value="">Whole song</option>'+(C.order.length>1||(C.order[0]&&C.order[0].name)?C.order.map((o,i)=>`<option value="${i}">Just ${esc(o.name)}, bar ${o.start+1}</option>`).join(''):'');if(s.dataset.h!==h){s.dataset.h=h;s.innerHTML=h;if([...s.options].some(o=>o.value===v))s.value=v;}}

/* ---------- moving parts ---------- */
let dirty=true,lastAt=-1;const run={};
function frame(){requestAnimationFrame(frame);const now=ac?ac.currentTime:0;
 for(let i=fx.length-1;i>=0;i--)if(fx[i].at<=now){const f=fx.splice(i,1)[0];if(nodes[f.id])run[f.id+(f.act==='cut'?'c':'')]=f;}
 for(const k in run){const f=run[k],g=nodes[f.id],u=g&&g.userData;if(!u){delete run[k];continue;}const a=now-f.at;dirty=true;
  if(f.act==='thump'){const s=Math.min(1,a/.16),o=onTop(f.id),q=o&&nodes[o.id];u.spin.rotation.z=-(1-(1-s)*(1-s))*Math.PI/2;const j=Math.sin(a*60)*.06*Math.exp(-a*16);if(q)q.position.y=dock(get(f.id),o)[1]+Math.abs(j);else u.slab.rotation.z=-j*1.5;if(a>.3){u.spin.rotation.z=0;u.slab.rotation.z=0;if(o)place(o);delete run[k];}}
  else if(f.act==='click'||f.act==='seek'){const end=f.act==='seek'?f.len:.12;if(u.led){u.arm.rotation.z=a<.07?-.22:0;u.led.material.emissiveIntensity=a<.1?2:0;}else{u.arm.rotation.y=.25+(f.act==='seek'?.3*Math.sin(a*47)*Math.cos(a*13):a<.06?.35:0);u.spin.rotation.y+=.3;}if(a>end){u.arm.rotation.set(0,u.led?0:.25,0);if(u.led)u.led.material.emissiveIntensity=0;delete run[k];}}
  else if(f.act==='slide'){const s=Math.min(1,a/f.len),b2=a>f.len?Math.max(0,1-(a-f.len)/.35):s;u.bar.position.x=-.45+.9*b2;u.spin.rotation.z=-b2*2.6;if(a>f.len+.35){u.bar.position.x=-.45;delete run[k];}}
  else if(f.act==='run'){if(u.drops)u.drops.forEach((d,i)=>{const s=(a*1.6+i/3)%1;d.visible=true;d.position.set(.45+s*.9,1.95+s*1.1-s*s*2.9,Math.sin(i*2)*.3*s);});else if(get(f.id).type==='fan')u.spin.rotation.z-=.55*Math.min(1,a*3);else{u.spin.rotation.x+=1.3;u.body.position.x=Math.sin(a*170)*.04;}if(a>f.len){if(u.drops)u.drops.forEach(d=>d.visible=false);u.body.position.x=0;delete run[k];}}
  else if(f.act==='note'&&!u.head){const s=a/f.len;if(u.spin)u.spin.rotation.z-=.05+(f.note-30)*.012;else u.disc.scale.setScalar(1+.09*Math.abs(Math.sin(a*60)));if(s>=1){if(u.disc)u.disc.scale.setScalar(1);delete run[k];}}
  else if(f.act==='hit'){const o=onTop(f.id),q=o&&nodes[o.id];if(q){const D=.22,h=a<.035?a/.035:Math.max(0,1-(a-.035)/.1);u.rod.position.y=1.1+h*(RISE-.0);q.userData.body.position.y+=0;q.position.y=get(f.id).y+1.75+RISE+(a>.03?Math.sin(a*70)*.09*Math.exp(-a*16):0);if(a>D){u.rod.position.y=1.1;place(o);delete run[k];}}
   else{const D=.9,s=a/D;u.rod.position.y=1.1+Math.max(0,4*s*(1-s))*4.2;u.rod.rotation.z=s*12.566;if(a>D){u.rod.position.y=1.1;u.rod.rotation.z=0;delete run[k];}}}
  else if(f.act==='note'){const s=Math.min(1,a/f.len);u.led.material.emissiveIntensity=1.6;u.head.position.z=-.3+.72*Math.sin(now*(2+(f.note-30)*.18)*3);if(s>=1){u.led.material.emissiveIntensity=0;delete run[k];}}
  else if(f.act==='cut'){if(!f.go){f.go=1;u.scrap.scale.y=Math.max(.3,u.len);u.scrap.visible=true;u.len=.12;u.paper.scale.y=.12;}const s=a/.55;u.scrap.position.set(s*.5,1.75+s*1.4-s*s*2.6,.8+s*2.2);u.scrap.rotation.x=-.32+s*2.4;u.led.material.emissiveIntensity=2;if(s>=1){u.scrap.visible=false;u.led.material.emissiveIntensity=0;delete run[k];}}
  else{u.len=Math.min(1,(u.len||.1)+.012);u.paper.scale.y=u.len;u.led.material.emissiveIntensity=2;if(a>f.len){u.led.material.emissiveIntensity=0;delete run[k];}}}
 if(playing){const b=beatNow(),s=Math.floor(b*4);if(s!==lastAt){if(phoneMode&&Math.floor(s/4)!==Math.floor(lastAt/4))repaint();lastAt=s;$('#now').textContent=`bar ${Math.floor(b/4)+1}.${Math.floor(b%4)+1}`;head(b);}}
 if(phone.finger&&performance.now()>phone.finger.until){phone.finger=null;repaint();}if(paint){paint=false;phone.draw();screenTex.image=phone.c;screenTex.needsUpdate=true;dirty=true;}
 if(dirty){dirty=false;R.render(scene,cam);}}

/* ---------- bench panel ---------- */
function panel(){const p=sel&&get(sel),e=$('#part');if(!p){sel=null;e.innerHTML='<h2>Your bench</h2><p>Drag a part to move it. Drag the empty table to turn the view and pinch to zoom. Tap a part to hear it and set its angle and height.</p><p class="dim">Drag a bell, can or bar over a piston, or beside a flapper motor, and it parks there. Whatever they strike is what you hear.</p>';return;}
 const t=ty(p),w=S.cables.map((c,i)=>[c,i]).filter(c=>c[0].includes(p.id)),o=p.type==='piston'&&onTop(p.id);
 e.innerHTML=`<h2>${esc(title(p))}</h2><p>${esc(t.spec)}</p>${p.type==='piston'?`<p>${o?'It hits the '+esc(nick(o))+'.':'Nothing is above it yet.'}</p>`:''}${isHost(p)&&p.type!=='piston'?`<p>${onTop(p.id)?'It strikes the '+esc(nick(onTop(p.id)))+'.':'It strikes its own wooden slab.'}</p>`:''}${p.on?`<p>Parked ${get(p.on).type==='piston'?'above':'beside'} ${p.on}. Drag it off to free it.</p>`:''}${mute[p.id]?`<div class="note bad">${p.id} ${mute[p.id]}, so it is silent.</div>`:''}
 <label class="f"><span>Turn</span><input type="range" id="pry" min="0" max="345" step="15" value="${p.ry}"></label>${p.on?'':`<label class="f"><span>Height</span><input type="range" id="phy" min="0" max="8" step=".1" value="${p.y}"></label>`}
 ${p.type==='bar'?`<label class="f"><span>Note</span><select id="pnote">${notes(60,96).map(n=>`<option${n===p.note?' selected':''}>${n}</option>`).join('')}</select></label>`:''}
 <div class="row"><button id="pzoom">Zoom in</button><button id="ptip">Tip on its side</button>${t.hit||p.type==='phone'?'':`<button id="pwire" aria-pressed="${cableFrom===p.id}">${cableFrom===p.id?'Now tap the other part':'Add cable'}</button>`}${p.type==='phone'?'':'<button id="pdel">Remove part</button>'}</div>
 ${w.map(([c,i])=>`<div class="wire"><i style="background:${CAB[kind(...c)][0]}"></i><span>Cable to ${c[0]===p.id?c[1]:c[0]}</span><button data-w="${i}">Remove</button></div>`).join('')}`;
 let held=false;const slide=(id,f)=>{const s=$(id);if(!s)return;s.oninput=()=>{if(!held){held=true;snap();}f(+s.value);place(p);const q=onTop(p.id);if(q)place(q);cables();mark();dirty=true;};s.onchange=()=>{held=false;save();};};
 slide('#pry',v=>p.ry=v);slide('#phy',v=>p.y=v);
 if($('#pnote'))$('#pnote').onchange=v=>{snap();p.note=v.target.value;changed();poke(p);};
 $('#pzoom').onclick=()=>zoomTo(p);if($('#pdel'))$('#pdel').onclick=()=>del(p);
 $('#ptip').onclick=()=>{snap();p.tip=(p.tip+1)%4;changed();};if($('#pwire'))$('#pwire').onclick=()=>{cableFrom=cableFrom===p.id?null:p.id;if(cableFrom)toast('Tap the part on the other end. Tap one that is already joined to unplug it.',4200);panel();};
 const del=p=>{snap();const q=onTop(p.id);if(q){delete q.on;q.y=0;}S.parts=S.parts.filter(x=>x!==p);S.cables=S.cables.filter(c=>!c.includes(p.id));sel=null;cableFrom=null;changed();toast(`${title(p)} removed. Undo brings it back.`);};
 e.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{snap();S.cables.splice(+b.dataset.w,1);changed();});}
const notes=(a,b)=>Array.from({length:b-a+1},(_,i)=>L.noteName(a+i));
$('#addsel').innerHTML=['piston','gearmotor','motor','pump','rack','fan','relay','hdd','shaker','stepper','piezo','floppy','printer','bar','bell','cancan','block','pipe','panel','lid','bottle','mos','driver','esp','can','shift','serial','buck','psu'].map(k=>`<option value="${k}">${TYPES[k].label}</option>`).join('');
$('#add').onclick=()=>{const type=$('#addsel').value;if(S.parts.length>=160)return toast('The table is full at 160 parts.');snap();let n=1;while(get(type+n))n++;
 let x=(Math.random()-.5)*24,z=14+Math.random()*5;const c=[...Array(9*14)].map((_,i)=>[(i%14-6.5)*2.4,9+Math.floor(i/14)*2.5-(Math.floor(i/14)>4?37:0)]).sort((a,b)=>Math.hypot(a[0],a[1]-13)-Math.hypot(b[0],b[1]-13));
 for(const [X,Z] of c)if(Z<19&&!S.parts.some(q=>Math.abs(q.x-X)<(ty(q).w+TYPES[type].w)/2+.1&&Math.abs(q.z-Z)<(ty(q).d+TYPES[type].d)/2+.1)){x=X;z=Z;break;}
 const p={id:type+n,type,x,z,y:type==='piston'?1.1:0,ry:0,tip:0};if(type==='bar'){const have=new Set(S.parts.map(q=>q.note));p.note=['C5','D5','E5','F5','G5','A5','B5','C6','D6','E6',...notes(60,96)].find(q=>!have.has(q))||'C5';}S.parts.push(p);let msg=`${title(p)} added.`;
 const first=k=>S.parts.find(q=>q.type===k);const need=NEEDS[type];if(need==='mos'){const m=S.parts.find(q=>q.type==='mos'&&links(q.id).filter(i=>NEEDS[get(i).type]==='mos').length<4);if(m){S.cables.push([m.id,p.id]);msg+=` Cabled to ${m.id}.`;}else msg+=' Every MOSFET channel is taken, so add another board and cable it up.';}
 else if(need){const d=need==='esp'&&get('esp3')||first(need);if(d){S.cables.push([d.id,p.id]);msg+=` Cabled to ${d.id}.`;}}if(FIVE.test(type)&&first('buck'))S.cables.push([first('buck').id,p.id]);
 sel=p.id;changed();toast(msg,3600);};
const press=(b,v)=>b.setAttribute('aria-pressed',v);
$('#lock').onclick=e=>{locked=!locked;press(e.target,locked);toast(locked?'Locked. Tapping still plays parts.':'Unlocked. Drag away.');};
$('#wires').onclick=e=>{showWires=!showWires;press(e.target,showWires);cables();dirty=true;};
$('#undo').onclick=()=>{if(!undo.length)return toast('Nothing to undo on the bench.');S=JSON.parse(undo.pop());cableFrom=null;changed();};
let sure=0;$('#reset').onclick=e=>{if(Date.now()-sure>4000){sure=Date.now();e.target.textContent='Tap again to reset the bench';setTimeout(()=>e.target.textContent='Put the bench back how it started',4000);return;}sure=0;snap();S=starter();sel=null;changed();e.target.textContent='Put the bench back how it started';toast('Bench reset. Your song is untouched.');};
$('#legend').textContent='Colors: '+Object.values(CAB).map(c=>c[1]).join(', ')+'.';
$('#views').onclick=e=>{if(e.target.dataset.v)look(e.target.dataset.v);};
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(!t)return;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==t);if(t==='grid')drawGrid();scrollTo(0,0);};

/* ---------- grid ---------- */
let gsec=null;$('#gnote').innerHTML=notes(36,108).map(n=>`<option${n==='C4'?' selected':''}>${n}</option>`).join('');$('#gsec').onchange=e=>{gsec=e.target.value;drawGrid();};
const ACT={hits:'hit',cuts:'cut',feeds:'feed',prints:'print',plays:'note',thumps:'thump',clicks:'click',seeks:'seek',runs:'run',slides:'slide'};
function rowsFor(){const r=[],show=$('#gshow').value,used=new Set(C.events.map(e=>e.part+e.act));roster().forEach(p=>{const kind=p.type==='piston'?'hit':L.NOTES[p.type]?'note':'mach';if(show!=='all'&&show!=='song'&&show!==kind)return;
 if(kind==='note')r.push([p.id,'plays',ty(get(p.id)).label.toLowerCase()]);else Object.keys(L.DO[p.type]).forEach(v=>r.push([p.id,v,kind==='hit'?p.over||'nothing above':v,p.over]));});used.forEach(q=>kept.add(q));return show==='song'?r.filter(q=>kept.has(q[0]+ACT[q[1]])):r;}
let kept=new Set();$('#gshow').onchange=()=>{kept=new Set();drawGrid();};
function drawGrid(){const O=L.outline(code),named=O.secs.filter(s=>s.name);if(gsec===null||(gsec&&!named.some(s=>s.name===gsec)))gsec=named.length?named[0].name:'';
 $('#gsec').innerHTML=named.map(s=>`<option value="${s.name}"${s.name===gsec?' selected':''}>${s.name}, every bar</option>`).join('')+`<option value=""${gsec===''?' selected':''}>${named.length?'All the way through':'The whole loop'}</option>`;
 const sec=O.secs.find(s=>s.name===gsec),start=(C.order.find(o=>o.name===gsec)||{start:0}).start*4,x=$('#gridbox').scrollLeft;let h='<div class="gr"><b>Beat</b>'+Array.from({length:16},(_,i)=>`<span class="hd" data-c="${i}">${i%4?'':i/4+1}</span>`).join('')+'</div>';
 rowsFor().forEach(([id,verb,label,w],ri)=>{const mine=sec.lines.filter(i=>new RegExp('^\\s*'+id+'\\s+'+verb+'\\b','i').test(O.lines[i])),cells=mine.length===1?L.gridRead(O.lines[mine[0]],verb):mine.length?null:Array(16).fill('.');
  const heard=Array(16).fill('');const act=ACT[verb];C.events.forEach(e=>{if(e.part===id&&e.act===act&&e.t>=start&&e.t<start+4)heard[Math.floor((e.t-start)*4+1e-6)]=e.note?L.noteName(e.note):'•';});
  h+=`<div class="gr" data-r="${ri}" data-line="${mine.length===1?mine[0]:-1}" data-ok="${cells?1:0}"><b>${id}<small>${esc(label)}</small></b>`+heard.map((q,i)=>{const c=cells?cells[i]:'.',on=c!=='.'&&c!=='-';return`<button data-c="${i}" class="${i%8<4?'q ':''}${on?'on':c==='-'?'hold':q?'typed':''}" aria-label="${id} ${label} beat ${i/4+1}${on?' on':''}">${on&&verb==='plays'?c:!on&&q&&c==='.'?q:''}</button>`;}).join('')+'</div>';});
 $('#gridbox').innerHTML=h;$('#gridbox').scrollLeft=x;}
$('#gridbox').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const r=b.parentNode,[id,verb,,w]=rowsFor()[r.dataset.r],i=+b.dataset.c;if(r.dataset.ok==='0')return toast('This row is typed in Code and is too clever for boxes. Change it there.',3600);
 const lines=code.split('\n'),li=+r.dataset.line;let c=li>=0?L.gridRead(lines[li],verb):Array(16).fill('.');
 if(verb==='plays'){let nn=L.midi($('#gnote').value);const rg=L.NOTES[get(id).type];while(nn<L.midi(rg[1]))nn+=12;while(nn>L.midi(rg[2]))nn-=12;const n=L.noteName(nn);if(c[i]===n){c[i]='.';for(let k=i+1;k<16&&c[k]==='-';k++)c[k]='.';}else{c[i]=n;}}else c[i]=c[i]==='.'?'x':'.';
 const added=c[i]!=='.',txt=L.gridWrite(id,verb,w,c);if(li>=0){if(txt)lines[li]=txt;else lines.splice(li,1);}else if(txt){const s=L.outline(code).secs.find(q=>q.name===gsec);let at=s.lines.filter(k=>lines[k].trim()&&!/^\s*song\b/i.test(lines[k])).pop();at=at==null?(s.name?s.from:-1):at;lines.splice(at+1,0,txt);}
 setCode(lines.join('\n'));if(added&&!playing){await wake();if(!mute[id])fire({part:id,act:ACT[verb],vel:.8,note:verb==='plays'?L.midi(c[i]):null},0,.2);}};
let lit=[];function head(b){lit.forEach(e=>e.classList.remove('at'));lit=[];if($('#grid').hidden)return;const o=C.order.find(o=>b>=o.start*4&&b<(o.start+o.bars)*4);if(gsec&&(!o||o.name!==gsec))return;lit=[...document.querySelectorAll(`#gridbox [data-c="${Math.floor((b%4)*4)}"]`)];lit.forEach(e=>e.classList.add('at'));}

/* ---------- code ---------- */
function setCode(t){code=t;if($('#code').value!==t)$('#code').value=t;recompile();}
let typeT;$('#code').oninput=()=>{clearTimeout(typeT);typeT=setTimeout(()=>setCode($('#code').value),300);};
function drawProblems(){const n=C.problems;$('#probs').innerHTML=n.length?n.slice(0,8).map(p=>`<div class="note">Line ${p.line+1}: ${esc(p.msg)}</div>`).join('')+(n.length>8?`<p class="dim">And ${n.length-8} more.</p>`:''):`<div class="note ok">Compiled. ${C.events.length} hits over ${C.beats/4} bars.</div>`;}
const IDEAS=[['Backbeat','printer1 cuts on 2 and 4'],['Ticking','block hits every 0.5 | soft'],['Walking bass','floppy1 plays A2 C3 D3 E3 / G2 A2 C3 D3'],['Big chord','floppies plays A2+E3+A3+C4 - - .'],['Fast run','xylo plays C5 D5 E5 G5 A5 G5 E5 D5 | fast 2'],['Lucky bell','bell hits every 1 | chance 35'],['House kick','gearmotor1 thumps every 1'],['Gurgle','pump1 runs on 3 for 2'],['Beeps','piezo1 plays A5 . E5 . C6 . . A5'],['Printer roll','printer2 plays . . . [cut cut cut cut]']];
$('#ideas').innerHTML=IDEAS.map((q,i)=>`<button data-i="${i}">${q[0]}</button>`).join('');$('#ideas').onclick=e=>{const q=IDEAS[e.target.dataset.i];if(!q)return;const lines=code.split('\n'),named=L.outline(code).secs.filter(s=>s.name),v=$('#loop').value,s=named.length?(v!==''&&named.find(k=>k.name===C.order[+v].name))||named[named.length-1]:L.outline(code).secs[0];let at=s.lines.filter(k=>lines[k].trim()&&!/^\s*song\b/i.test(lines[k])).pop();at=at==null?(s.name?s.from:-1):at;lines.splice(at+1,0,q[1]);setCode(lines.join('\n'));toast(`Added to ${s.name||'the song'} on line ${at+2}: ${q[1]}`,3800);};
function hitList(){const ms=60000/(C.tempo*pedal.speed/100);$('#hits').value=`// ${SONGS[cur].name} hit list, tempo ${Math.round(C.tempo*pedal.speed/100)}, song length ${Math.round(C.beats*ms)} ms, with pedal speed, swing and key\nstruct Hit { unsigned long ms; const char* part; const char* act; int note; int len; };\nconst Hit SONG[] = {\n`+C.events.map(e=>`  { ${Math.round(sw(e.t)*ms)}, "${e.part}", "${e.act}", ${e.note&&get(e.part)?tune(get(e.part).type,e.note):0}, ${e.act==='hit'?100:Math.round(e.d*ms)} },`).join('\n')+`\n};\nconst int SONG_HITS = ${C.events.length};\n`;}
$('#hitbox').ontoggle=()=>{if($('#hitbox').open)hitList();};$('#copy').onclick=async()=>{const t=$('#hits');try{await navigator.clipboard.writeText(t.value);}catch(e){t.select();document.execCommand('copy');}toast('Hit list copied.');};

/* ---------- sounds ---------- */
const DB=()=>new Promise((ok,no)=>{const r=indexedDB.open(KEY,1);r.onupgradeneeded=()=>r.result.createObjectStore('own');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function store(k,v){try{const d=await DB(),s=d.transaction('own','readwrite').objectStore('own');v?s.put(v,k):s.delete(k);return true;}catch(e){return false;}}
function drawSounds(){$('#sndlist').innerHTML=Object.entries(SOUND_INFO).map(([k,v])=>`<div class="snd"><div><b>${v[0]}</b><small>${own[k]?'Your recording':v[1]}</small></div><button data-p="${k}">Hear it</button>${own[k]?`<button data-x="${k}">Use built in</button>`:`<label class="file">Use mine<input type="file" accept="audio/*" data-f="${k}" aria-label="Recording for ${v[0]}"></label>`}</div>`).join('');}
$('#sndlist').onclick=async e=>{const p=e.target.dataset.p,x=e.target.dataset.x;if(p){await wake();band.play(p,{vel:.85,note:/floppy|stepper/.test(p)?48:72,dur:.7});}if(x){delete own[x];if(band)delete band.own[x];store(x);drawSounds();}};
$('#sndlist').onchange=async e=>{const k=e.target.dataset.f,f=e.target.files&&e.target.files[0];if(!f)return;if(f.size>8e6)return toast('That recording is over 8 megabytes. Trim it to the one hit.');const ab=await f.arrayBuffer();await wake();try{await useOwn(k,ab);}catch(_){return toast('This phone could not read that audio file.');}own[k]=ab;const kept=await store(k,ab);drawSounds();band.play(k,{vel:.85,note:/floppy|stepper/.test(k)?48:72,dur:.5});toast(kept?'Swapped in and saved.':'Swapped in, but this browser would not save it.');};
$('#vol').oninput=()=>{if(band)band.out.gain.value=$('#vol').value/100;showOn('vol');};
DB().then(d=>{const s=d.transaction('own').objectStore('own'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>{k.result.forEach((q,i)=>own[q]=v.result[i]);drawSounds();if(band)for(const q in own)useOwn(q,own[q]).catch(()=>{});};}).catch(()=>{});

/* ---------- PURPLE EDIT: songs, pedal and the phone ---------- */
const presetIx=()=>PRESETS.findIndex(q=>KNOBS.every(k=>q[1][k.k]===pedal[k.k]));let paint=true;function repaint(){paint=true;}
const phone=new Phone({get pedal(){return pedal;},vol:()=>+$('#vol').value,playing:()=>playing,toggle:()=>play(),songName:()=>SONGS[cur].name,beat:()=>beatNow(),presetName:()=>{const i=presetIx();return i<0?'My settings':PRESETS[i][0];},
 step:d=>{const k=Object.keys(SONGS);pickSong(k[(k.indexOf(cur)+d+k.length)%k.length]);},preset:d=>{const i=presetIx();usePreset((Math.max(0,i)+d+PRESETS.length)%PRESETS.length);},set:(k,v)=>{if(k==='vol'){$('#vol').value=v;if(band)band.out.gain.value=v/100;repaint();}else setKnob(k,v);},
 pads:()=>{const seen={};return roster().filter(p=>p.type==='piston'?num(p)<=8:(seen[p.type]=(seen[p.type]||0)+1)===1).map(p=>({id:p.id,big:p.type==='piston'?p.over||'nothing':{gearmotor:'Thud',motor:'Loose thud',printer:'Printer',relay:'Relay',hdd:'Disk',rack:'Rack',shaker:'Buzz',pump:'Pump',fan:'Fan',stepper:'Stepper',floppy:'Floppy',piezo:'Piezo'}[p.type],small:p.id,dead:!!mute[p.id]}));},pad:id=>{phone.flash['pad:'+id]=performance.now()+160;setTimeout(repaint,180);poke(get(id));}});
$('#song').innerHTML=Object.entries(SONGS).map(([k,s])=>`<option value="${k}">${s.name}</option>`).join('');$('#song').value=cur;$('#song').onchange=e=>{stopTour();showOn('next');pickSong(e.target.value);};
function pickSong(k){songs[cur]=code;kept=new Set();cur=k;$('#song').value=k;$('#loop').value='';gsec=null;setCode(songs[k]);if(playing){setWin();rate=bps();b0=0;t0=ac.currentTime+.12;sched=0;horizon=0;}repaint();toast(`Now it's ${SONGS[k].name}.`);}
$('#songback').onclick=()=>{setCode(followFresh(SONGS[cur].code));toast(`${SONGS[cur].name} is back how it started.`);};
function followFresh(t){const now=overs(),keep=lastOver;lastOver={piston6:'can',piston7:'block',piston8:'bell'};const r=followText(t,now);lastOver=keep;return r;}
$('#preset').innerHTML='<option value="-1">My settings</option>'+PRESETS.map((q,i)=>`<option value="${i}">${q[0]}</option>`).join('');$('#preset').onchange=e=>{const i=+e.target.value;if(i>=0){stopTour();usePreset(i);showOn('pnext');}};
$('#knobs').innerHTML=KNOBS.map(q=>`<label class="f"><span>${q.n}</span><input type="range" data-k="${q.k}" min="${q.min}" max="${q.max}" step="${q.step}"><output></output></label>`).join('');
$('#knobs').oninput=e=>{stopTour();const k=e.target.dataset.k;setKnob(k,+e.target.value);showOn(k);};
function drawKnobs(){document.querySelectorAll('#knobs input').forEach(i=>{const q=KNOBS.find(k=>k.k===i.dataset.k);i.value=pedal[q.k];i.nextElementSibling.textContent=q.f(pedal[q.k]);});$('#preset').value=presetIx();}
function setKnob(k,v){usePedal({...pedal,[k]:v});}
function usePreset(i){usePedal({...PRESETS[i][1]});toast(PRESETS[i][0]);}
function usePedal(n){const bt=ac?ac.currentTime:0,b=beatNow(),fast=n.speed!==pedal.speed;pedal=n;if(playing&&fast)rebase(b,bt);setPedalSound();drawKnobs();repaint();save();if($('#hitbox').open)hitList();}
// whatever you touch below, the finger on the phone touches too
function showOn(id){phone.point(id,true,1300);repaint();}
$('#pedalbtn').onclick=()=>{const p=$('#pedal');p.hidden=!p.hidden;$('#pedalbtn').setAttribute('aria-expanded',!p.hidden);scrollTo(0,0);if(p.hidden){stopTour();look('angle');}else look('phone');};
let tourId=0,before=null;function stopTour(){if(!before)return;tourId++;const b=before;before=null;phone.finger=null;$('#tour').textContent='Show me how on the phone';usePedal(b);}
$('#tour').onclick=async()=>{if(before){stopTour();if(playing)play();toast('Stopped.');return;}before={...pedal};const me=++tourId;$('#tour').textContent='Stop the demo';look('phone');usePedal(CLEAN());
 const live=()=>me===tourId,rest=ms=>new Promise(r=>setTimeout(r,ms)),tap=async(id,msg,f)=>{if(!live())return;toast(msg,3200);phone.point(id,false,4000);repaint();await rest(900);if(!live())return;phone.point(id,true,1400);repaint();await rest(180);if(!live())return;f();repaint();await rest(1500);},
 glide=async(k,to,msg)=>{if(!live())return;const q=KNOBS.find(x=>x.k===k),from=pedal[k];toast(msg,4600);phone.point(k,false,4000);repaint();await rest(800);for(const [a,b] of [[from,to],[to,from]]){for(let i=1;i<=14;i++){if(!live())return;setKnob(k,Math.round((a+(b-a)*i/14)/q.step)*q.step);phone.point(k,true,900);await rest(60);}await rest(1100);}};
 if(!playing)await tap('play','Tap the big button to start the band.',()=>{if(!playing)play();});
 await glide('speed',140,'Slide Speed. It '+KNOBS[0].say+'.');
 if(live()){phone.page='song';await tap('tab:pedal','Tap Pedal for the effects.',()=>{phone.page='pedal';});}
 for(const [k,v] of [['swing',100],['key',7],['tone',25],['crunch',80],['echo',70],['room',90]])await glide(k,v,`Slide ${KNOBS.find(q=>q.k===k).n}. It ${KNOBS.find(q=>q.k===k).say}.`.replace('It turned down, it','Turned down, it'));
 await tap('pnext','The arrows flip through presets.',()=>usePreset(1));
 if(live()){phone.page='pedal';await tap('tab:pads','Tap Pads to play parts by hand.',()=>{phone.page='pads';});}
 const pad=phone.h.pads().find(p=>!p.dead);if(pad)await tap('pad:'+pad.id,'Every pad is one part on the bench.',()=>phone.h.pad(pad.id));
 if(live()){stopTour();toast('Your turn. The phone screen works, so go ahead and poke it.',4500);}};

/* ---------- go ---------- */
lastOver=overs();added.forEach(k=>songs[k]=followFresh(songs[k]));phone.page='song';drawKnobs();$('#code').value=code;resize();sync();recompile();panel();drawSounds();look('angle');frame();window.READY=true;
window.APP={get S(){return S},get C(){return C},get code(){return code},get pedal(){return pedal},get songs(){return songs},get cur(){return cur},get phoneMode(){return phoneMode},phone,sw,R,phonePt(x,y){const m=Object.values(nodes).map(n=>n.userData.screen).find(Boolean),v=m.localToWorld(new T.Vector3((x/540-.5)*2.66,(.5-y/1080)*5.32,0)).project(cam),r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},get playing(){return playing},nodes,run,cam,scene,get ac(){return ac},get mute(){return mute},setCode,screen(id){const v=nodes[id].position.clone();v.y+=.6;v.project(cam);const r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},ground(x,z,y){const v=new T.Vector3(x,y||0,z).project(cam);const r=cv.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];}};
