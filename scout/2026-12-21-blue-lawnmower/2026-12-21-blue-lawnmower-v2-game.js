// BLUE PHONE EDIT: Lawn Mower Simulator v2, grass, driving, drawing
'use strict';
const $=i=>document.getElementById(i),N=1024,CELL=WORLD/N,DEG=Math.PI/180,GR=9.81,CUT=18,LONG=95;
const cv=$('cv'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){$('start').innerHTML='<div><h2>This browser cannot draw the grass</h2><p>The game needs WebGL 2, which is turned off here.</p></div>';throw new Error('no webgl2');}

// =============== saved things
let S={cash:0,own:['rider'],cur:'rider',roller:false,done:[0,0,0,0,0],best:0,bestG:'',grow:'normal',view:'chase',guide:true,assist:true,snd:true,q:'auto',flip:false};
try{Object.assign(S,JSON.parse(localStorage.getItem('lawnmower-save')||'{}'));}catch(e){}
const save=()=>{try{localStorage.setItem('lawnmower-save',JSON.stringify(S));}catch(e){}};
let IDB=null;const idb=()=>new Promise((ok,no)=>{if(IDB)return ok(IDB);const r=indexedDB.open('lawnmower',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(IDB=r.result);r.onerror=()=>no(r.error);});
const idbPut=async v=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,'lawn');t.oncomplete=ok;t.onerror=()=>no(t.error);});};
const idbGet=async()=>{const d=await idb();return new Promise((ok,no)=>{const q=d.transaction('s').objectStore('s').get('lawn');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});};

// =============== the lawn. four bytes a cell: height, bend x, bend z, is lawn
const ST=new Uint8Array(N*N*4),REG=new Uint8Array(N*N),TOT=[0,0,0,0,0],CUTN=[0,0,0,0,0],WET=new Uint8Array(N*N);
{const m=MC.getImageData(0,0,N,N).data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,x=(i+.5)*CELL-HALF,z=(j+.5)*CELL-HALF,l=m[k*4]>127;
  ST[k*4+3]=m[k*4];WET[k]=m[k*4+1]>127?1:0;const r=lawnOf(x,z);REG[k]=l?r:9;if(l)TOT[r]++;const a=hsh(i,j)*6.283;
  ST[k*4]=l?clamp(125+vnoise(x/9,z/9)*85+vnoise(x/2.3,z/2.3)*45,0,250):0;ST[k*4+1]=128+Math.cos(a)*20;ST[k*4+2]=128+Math.sin(a)*20;}}
function recount(){CUTN.fill(0);for(let k=0;k<N*N;k++)if(REG[k]<9&&ST[k*4]<LONG)CUTN[REG[k]]++;}
const GROWS={slow:['Slow',86400],normal:['Normal',14400],fast:['Fast',1200]}; // seconds from cut to knee high
function addGrowth(u){u=Math.floor(u);if(u<=0)return;for(let k=0;k<N*N;k++)if(REG[k]<9)ST[k*4]=Math.min(236+(k*7&15),ST[k*4]+u);}
let ART=null;const viewNow=()=>ART?ART.view:S.view;
let dirtySave=false;
async function saveLawn(){if(!dirtySave||ART)return;dirtySave=false;try{await idbPut({t:Date.now(),st:ST.slice()});}catch(e){}}
let growAcc=0,growRow=-1,growU=0;
function growStep(dt){ // a few rows at a time so it never hitches
  if(ART)return;growAcc+=dt*230/GROWS[S.grow][1];
  if(growRow<0){if(growAcc>=1){growU=Math.floor(growAcc);growAcc-=growU;growRow=0;}else return;}
  const r0=growRow,r1=Math.min(N,r0+8);
  for(let k=r0*N;k<r1*N;k++){const g=REG[k];if(g>8)continue;const a=ST[k*4],b=Math.min(236+(k*7&15),a+growU);if(a<LONG&&b>=LONG)CUTN[g]--;ST[k*4]=b;}
  upload(r0,r1);growRow=r1>=N?-1:r1;dirtySave=true;
}

// =============== driving
const G={x:-15,z:30,a:0,v:0,w:0,steer:0,wheel:0,held:false,lever:0,blade:false,lean:0,leanBtn:0,tiltOn:false,tiltRaw:0,tiltZero:0,tiltHave:false,zero:false,phi:0,pitch:0,phiE:0,lift:0,liftV:0,side:0,rolled:0,load:0,cutRate:0,spin:0,t:0,shake:0,look:0,lookY:0,started:false,y:0,mowed:0,warnT:0,bumpT:0,splashT:0};
let MO=MOWERS.find(m=>m.k===S.cur)||MOWERS[0];
const LEANMAX=.24,K={};
const gx=()=>Math.sin(G.a),gz=()=>-Math.cos(G.a);
function limits(){const d=G.lean*LEANMAX;return{R:Math.atan2(MO.T-d,MO.H),L:Math.atan2(MO.T+d,MO.H)};}

// stamp the deck onto the lawn
const dirtyR={a:N,b:0};
function mow(dx,dz){
  const s=gx(),c=gz(),W=MO.deck/2,f=-MO.dz,cx=G.x+s*f,cz=G.z+c*f,L=MO.k==='wide'?.55:.4,R=W+L+.3;
  const i0=clamp(((cx-R+HALF)/CELL)|0,0,N-1),i1=clamp(((cx+R+HALF)/CELL)|0,0,N-1),j0=clamp(((cz-R+HALF)/CELL)|0,0,N-1),j1=clamp(((cz+R+HALF)/CELL)|0,0,N-1);
  const sp=Math.hypot(dx,dz)||1,bx=128+127*dx/sp,bz=128+127*dz/sp;let cutv=0,fresh=0;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*N+i;if(REG[k]>8)continue;
    const px=(i+.5)*CELL-HALF-cx,pz=(j+.5)*CELL-HALF-cz,lz=px*s+pz*c;if(lz>L||lz<-L)continue;const lx=Math.abs(px*-c+pz*s),q=clamp((W-lx)/CELL+.5,0,1);if(q<=0)continue;
    const o=k*4,h=ST[o];let nh=Math.round(h+(CUT-h)*q);if(nh<h){if(h>=LONG&&nh<LONG){CUTN[REG[k]]++;fresh++;}cutv+=h-nh;ST[o]=nh;}
    ST[o+1]+=(bx-ST[o+1])*q;ST[o+2]+=(bz-ST[o+2])*q;}
  dirtyR.a=Math.min(dirtyR.a,j0);dirtyR.b=Math.max(dirtyR.b,j1+1);dirtyR.i0=Math.min(dirtyR.i0??N,i0);dirtyR.i1=Math.max(dirtyR.i1??0,i1+1);
  dirtySave=true;return[cutv,fresh];
}

// straight line judge. keeps a running best fit line through the pass
const LN={on:false};let refA=null;
function lnStart(){Object.assign(LN,{on:true,n:0,sx:0,sz:0,xx:0,zz:0,xz:0,x0:G.x,z0:G.z,lx:G.x,lz:G.z,len:0,rms:0,ang:G.a,off:0,fresh:0,bad:0});lnAdd();}
function lnAdd(){const x=G.x-LN.x0,z=G.z-LN.z0;LN.n++;LN.sx+=x;LN.sz+=z;LN.xx+=x*x;LN.zz+=z*z;LN.xz+=x*z;
  const n=LN.n,mx=LN.sx/n,mz=LN.sz/n,a=LN.xx/n-mx*mx,b=LN.zz/n-mz*mz,c=LN.xz/n-mx*mz,t=(a+b)/2,d=Math.sqrt((a-b)*(a-b)/4+c*c);
  LN.rms=Math.sqrt(Math.max(0,t-d));if(LN.len>1.5){const th2=.5*Math.atan2(2*c,a-b);let ux=Math.cos(th2),uz=Math.sin(th2);if(ux*gx()+uz*gz()<0){ux=-ux;uz=-uz;}LN.ang=Math.atan2(ux,-uz);LN.off=(x-mx)*-uz+(z-mz)*ux;}}
const GRADES=[[.035,'Dead straight',3],[.08,'Straight',2],[.18,'A bit wavy',1],[9,'Squiggly',0]];
const grade=r=>GRADES.find(g=>r<=g[0]);
let combo=0;
const QUIP=['Was that a line or a signature?','The snake called. It is impressed.','Straight as a dog leg.','Modern art. Not lawn care.'];
function lnEnd(){if(!LN.on)return;LN.on=false;const L=LN.len;if(L<12||LN.fresh<L*2)return;const g=grade(LN.rms);
  if(g[2]>=1){let d=refA===null?9:nA(LN.ang-refA);if(refA!==null)d=nA(d-Math.round(d/(Math.PI/2))*Math.PI/2);if(Math.abs(d)>4*DEG)refA=LN.ang;}
  if(g[2]>=2){combo++;const pay=Math.round(L*.12*g[2]*Math.min(3,1+(combo-1)*.25));earn(pay);say(g[1]+', '+Math.round(L*3.281)+' feet  +$'+pay+(combo>1?'  streak '+combo:''));chime(combo);
    if(L>S.best){S.best=L;S.bestG=g[1];}}
  else{combo=0;say(g[2]?'A bit wavy, no bonus':QUIP[(Math.random()*QUIP.length)|0],g[2]===0);}
  save();}
function lnStep(){if(ART)return;const rolling=G.blade&&Math.abs(G.v)>.6&&!G.rolled&&G.cutRate>0;
  if(!LN.on){if(rolling&&Math.abs(G.w)<.12&&G.v>0)lnStart();return;}
  if(!G.blade||G.rolled||G.v<.15){lnEnd();return;}
  const da=Math.abs(nA(G.a-LN.ang));if(da>(LN.len<3?.06:.2)){if(LN.len<3){LN.on=false;return;}lnEnd();return;}
  LN.bad=G.cutRate>0?0:LN.bad+1;if(LN.bad>70){lnEnd();return;}
  const d=Math.hypot(G.x-LN.lx,G.z-LN.lz);if(d>.2){LN.len+=d;LN.lx=G.x;LN.lz=G.z;if(da<.1)lnAdd();}}
const nA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
function earn(n){S.cash=Math.max(0,S.cash+n);}

let areaPay=0;
function hit(x,z){ // returns push out vector or null
  const r=MO.r;let px=0,pz=0,h=false;
  for(const c of COL){if(c.t===0){const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m){h=true;px+=dx/(d||1)*(m-d);pz+=dz/(d||1)*(m-d);}}
    else{const nx=clamp(x,c.x0,c.x1),nz=clamp(z,c.z0,c.z1),dx=x-nx,dz=z-nz,d=Math.hypot(dx,dz);
      if(d<r){h=true;if(d>1e-4){px+=dx/d*(r-d);pz+=dz/d*(r-d);}else{const e=[x-c.x0,c.x1-x,z-c.z0,c.z1-z],m=Math.min(...e),i=e.indexOf(m);if(i<2)px+=(i?1:-1)*(m+r);else pz+=(i===3?1:-1)*(m+r);}}}}
  const E=99.4-r;if(Math.abs(x)>E){h=true;px+=Math.sign(x)*(E-Math.abs(x));}if(Math.abs(z)>E){h=true;pz+=Math.sign(z)*(E-Math.abs(z));}
  return h?[px,pz]:null;}
const FG=new Map();FLW.forEach((f,i)=>{const k=((f[0]+HALF)|0)*256+((f[1]+HALF)|0);if(!FG.has(k))FG.set(k,[]);FG.get(k).push(i);});
let flDebt=0,flT=0;
function step(dt){
  G.t+=dt;
  if(G.rolled){G.rolled-=dt;G.lift+=(1.75-G.lift)*Math.min(1,dt*7);G.v*=Math.pow(.01,dt);if(G.rolled<=0){G.rolled=0;G.lift=0;G.liftV=0;G.lever=0;setLever(0);G.v=0;say('Back on your wheels. Lean uphill next time');}pose(dt);return;}
  if(K.left)G.wheel-=300*dt;if(K.right)G.wheel+=300*dt;
  if(!G.held&&!K.left&&!K.right){G.wheel*=Math.exp(-dt*7);if(Math.abs(G.wheel)<1)G.wheel=0;}
  G.wheel=clamp(G.wheel,-300,300);const u=G.wheel/300;G.steer=Math.sign(u)*Math.pow(Math.abs(u),1.35);
  if(K.up)setLever(Math.min(1,G.lever+dt*1.2));if(K.down)setLever(Math.max(-.5,G.lever-dt*1.6));
  let t=G.leanBtn+(K.leanR?1:0)-(K.leanL?1:0);if(!t&&G.tiltOn&&G.tiltHave){const d=G.tiltRaw-G.tiltZero;t=Math.abs(d)<2?0:(d-Math.sign(d)*2)/22;}
  G.lean+=(clamp(t,-1,1)-G.lean)*Math.min(1,dt*8);
  // speed. thick grass drags the engine down
  G.load+=(clamp(G.cutRate/(MO.pw*52000),0,1)-G.load)*Math.min(1,dt*4);
  const want=G.lever*MO.v*(ART?.6:1)*(1-.5*G.load),hill=Math.sin(G.pitch);
  G.v+=(want-hill*.9-G.v)*Math.min(1,dt*(Math.abs(want)<.05?5:2.2));if(Math.abs(want)<.02&&Math.abs(G.v)<.12)G.v=0;
  // steering
  let w;if(MO.zero)w=G.steer*1.9*(1-.45*Math.abs(G.v)/MO.v);else w=G.v*Math.tan(G.steer*50*DEG)/MO.L;
  // side slope pulls the nose downhill unless the driver leans uphill
  const side=Math.sin(G.phi),as=Math.abs(side),up=-G.lean*Math.sign(side),cancel=clamp(up/(as/.42+.001),-.7,1),pull=as<.1||ART?0:(side-Math.sign(side)*.1)*(1-cancel);
  w+=pull*.17*G.v/3;
  if(!ART&&S.assist&&refA!==null&&!G.held&&Math.abs(G.steer)<.02&&G.v>.4&&as<.14){let d=nA(refA-G.a);d=nA(d-Math.round(d/(Math.PI/2))*Math.PI/2);if(Math.abs(d)<5*DEG)w+=d*1.6;}
  G.w=w;G.a=nA(G.a+w*dt);
  const s=gx(),c=gz(),slip=pull*.5*Math.min(1,Math.abs(G.v));
  const ox=G.x,oz=G.z,vx=s*G.v-c*slip,vz=c*G.v+s*slip;let nx=ox+vx*dt,nz=oz+vz*dt;
  const h=hit(nx,nz);if(h){nx+=h[0];nz+=h[1];const sp=Math.abs(G.v);G.v*=Math.pow(.04,dt*3);if(sp>1.2&&G.t>G.bumpT){G.bumpT=G.t+1.2;G.shake=.3;thump();say('Bonk. That was not grass',true);}}
  const wi=clamp(((nx+s*.9*Math.sign(G.v)+HALF)/CELL)|0,0,N-1),wj=clamp(((nz+c*.9*Math.sign(G.v)+HALF)/CELL)|0,0,N-1);
  if(WET[wj*N+wi]){nx=ox;nz=oz;G.v*=-.2;if(G.t>G.splashT){G.splashT=G.t+3;splash();say('That is a pond, not a car wash',true);}}
  if(ART){nx=clamp(nx,ART_X-ART_R-1,ART_X+ART_R+1);nz=clamp(nz,ART_Z-ART_R-1,ART_Z+ART_R+1);}
  G.x=nx;G.z=nz;G.spin+=G.v*dt;
  // cut
  G.cutRate*=Math.exp(-dt*8);
  if(G.blade&&G.lift<.12&&Math.abs(G.v)>.05){const[q,f]=mow(nx-ox,nz-oz);if(q>0){const rate=q/dt;G.cutRate+=(rate-G.cutRate)*Math.min(1,dt*10);clip(q,s,c);}if(f&&!ART){const m2=f*CELL*CELL;areaPay+=m2*.1;LN.fresh=(LN.fresh||0)+f;if(areaPay>=1){earn(Math.floor(areaPay));areaPay%=1;}lawnsDone();}}
  // flowers
  const R=G.blade?MO.deck/2:MO.T+.1,I=(nx+HALF)|0,J=(nz+HALF)|0,ex=Math.ceil(R);for(let i=I-ex;i<=I+ex;i++)for(let j=J-ex;j<=J+ex;j++){const l=FG.get(i*256+j);if(l)for(const q of l){const F=FLW[q];if(F[3])continue;const dx=F[0]-nx,dz=F[1]-nz;if(Math.abs(dx*s+dz*c)<.8&&Math.abs(dx*-c+dz*s)<R){F[3]=1;killFlower(q);flDebt++;flT=G.t;for(let n=0;n<4;n++)puff(F[0],th(F[0],F[1])+.3,F[1],(Math.random()-.5)*2,1.5+Math.random(),(Math.random()-.5)*2,FCOL[F[2]]);}}}
  if(flDebt&&G.t-flT>.7){const p=Math.min(60,flDebt);earn(-p);say('Flower bed trimmed to nothing  -$'+p,true);flDebt=0;save();}
  // tipping. same idea as the hill climb game: past the balance point it pivots on the downhill wheels
  pose(dt);const L=limits();G.phiE=G.phi-Math.atan(G.v*w/GR);
  if(G.lift<=0){G.lift=0;G.side=G.phiE>L.R?1:G.phiE<-L.L?-1:0;}
  if(G.side){const over=G.side>0?G.phiE-L.R:-G.phiE-L.L;G.liftV+=GR*Math.sin(over+G.lift)/1.1*dt;G.liftV*=Math.exp(-dt*.6);G.lift+=G.liftV*dt;if(G.lift<=0){if(G.liftV<-.4){thump();G.shake=.12;}G.lift=0;G.liftV=0;G.side=0;}
    if(G.lift>.9){G.rolled=2.4;const p=Math.min(50,S.cash);earn(-p);lnEnd();setBlade(false);combo=0;thump();G.shake=.5;say('Rolled it'+(p?'  -$'+p:''),true);save();}}
  G.margin=Math.min(L.R-G.phiE,L.L+G.phiE);
  if(G.margin<6*DEG&&G.t>G.warnT&&Math.abs(G.v)>.3){G.warnT=G.t+.28;tone(1150,.06,'square',.025);}
  lnStep();
}
function pose(dt){const s=gx(),c=gz(),T=MO.T,A=MO.L/2,f=(r,q)=>th(G.x+s*q-c*r,G.z+c*q+s*r),fl=f(-T,A),fr=f(T,A),bl=f(-T,-A),br=f(T,-A);
  const p=Math.atan2((fl+fr)-(bl+br),4*A),r=Math.atan2((fl+bl)-(fr+br),4*T),k=dt?Math.min(1,dt*14):1;G.pitch+=(p-G.pitch)*k;G.phi+=(r-G.phi)*k;const y=(fl+fr+bl+br)/4;G.y=dt?G.y+(y-G.y)*Math.min(1,dt*25):y;}
let doneT=0;
function lawnsDone(){if(G.t<doneT)return;doneT=G.t+.5;for(let i=0;i<5;i++){const p=CUTN[i]/TOT[i];if(p>=.96&&!S.done[i]){S.done[i]=1;const b=[300,350,250,300,350][i];earn(b);say(LAWNS[i]+' finished  +$'+b);chime(5);save();}else if(p<.5&&S.done[i])S.done[i]=0;}}

// =============== clippings and other bits in the air
const PM=700,PA=[];
function puff(x,y,z,vx,vy,vz,c){if(PA.length<PM)PA.push([x,y,z,vx,vy,vz,c,1]);}
let clipAcc=0;
function clip(q,s,c){clipAcc=Math.min(14,clipAcc+q*.0035);const f=-MO.dz,W=MO.deck/2;while(clipAcc>1){clipAcc--;const wide=MO.k==='wide',o=wide?(Math.random()-.5)*MO.deck:W+.15,back=wide?-.8:0,x=G.x+s*(f+back)-c*o,z=G.z+c*(f+back)+s*o,sp=wide?.6:2+Math.random()*2.4,g=.8+Math.random()*.4;
  puff(x,G.y+.2,z,-c*sp+(Math.random()-.5),.8+Math.random()*1.5,s*sp+(Math.random()-.5),[.42*g,.62*g,.2*g]);}}
function airStep(dt){for(let i=PA.length-1;i>=0;i--){const p=PA[i];p[4]-=6*dt;p[3]*=1-dt*1.6;p[5]*=1-dt*1.6;p[0]+=p[3]*dt;p[1]+=p[4]*dt;p[2]+=p[5]*dt;p[7]-=dt*.75;if(p[7]<=0||p[1]<th(p[0],p[2])-.05){PA[i]=PA[PA.length-1];PA.pop();}}}

// =============== sound
let AC=null,eng=null;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function nbuf(a,s){const b=a.createBuffer(1,a.sampleRate*s,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
function startEngine(){const a=ac();if(!a||eng)return;const m=a.createGain();m.gain.value=0;m.connect(a.destination);const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;lp.connect(m);
  const o=a.createOscillator(),o2=a.createOscillator();o.type='sawtooth';o2.type='square';o.connect(lp);o2.connect(lp);o.start();o2.start();
  const n=a.createBufferSource();n.buffer=nbuf(a,2);n.loop=true;const wb=a.createBiquadFilter(),wg=a.createGain(),cb=a.createBiquadFilter(),cg=a.createGain();wb.type='bandpass';wb.frequency.value=700;wb.Q.value=2.5;cb.type='highpass';cb.frequency.value=2600;wg.gain.value=cg.gain.value=0;n.connect(wb);wb.connect(wg);wg.connect(a.destination);n.connect(cb);cb.connect(cg);cg.connect(a.destination);n.start();eng={o,o2,lp,m,wb,wg,cg};}
function engTick(on){if(!eng)return;const t=AC.currentTime,r=.35+.45*Math.abs(G.lever)+(G.blade?.12:0)-G.load*.18,L=on&&S.snd?1:0,b=1/(.8+MO.pw*.09);
  eng.o.frequency.setTargetAtTime((34+r*70)*b,t,.08);eng.o2.frequency.setTargetAtTime((17+r*35)*b,t,.08);eng.lp.frequency.setTargetAtTime(280+r*600+G.load*400,t,.1);eng.m.gain.setTargetAtTime(L*(.045+.03*G.load),t,.1);
  eng.wb.frequency.setTargetAtTime(520+r*420,t,.1);eng.wg.gain.setTargetAtTime(L*(G.blade?.05:0),t,.15);eng.cg.gain.setTargetAtTime(L*Math.min(.05,G.load*.09),t,.06);}
function tone(f,d,ty,v,f2){const a=S.snd&&ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02);}
function noise(d,v,f){const a=S.snd&&ac();if(!a)return;const s=a.createBufferSource(),q=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=nbuf(a,d);q.type='lowpass';q.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(q);q.connect(g);g.connect(a.destination);s.start();}
const thump=()=>{noise(.2,.3,300);tone(75,.2,'sine',.16,38);},splash=()=>noise(.6,.25,2200),chime=n=>{const b=523*Math.pow(1.0595,Math.min(n,8)*2);tone(b,.18,'sine',.09);setTimeout(()=>tone(b*1.5,.3,'sine',.09),110);};

// =============== drawing
const GLc='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
const COMMON=`uniform mat4 VP,SM;uniform vec3 eye,sun,camF;uniform float time,stripe;
const float W=${WORLD.toFixed(1)};
const vec3 FOGC=vec3(.74,.85,.93);
vec3 fog(vec3 c,vec3 p){float d=distance(p,eye);return mix(c,FOGC,(1.-exp(-d*d*.0000042))*.92);}
vec3 lawnCol(float h,vec2 b,float n,vec3 f){float l=length(b);vec2 d=l>.01?b/l:vec2(0);float k=dot(d,normalize(f.xz+1e-5))*min(1.,l*1.2);
 vec3 cut=vec3(.36,.585,.19)*(1.+k*stripe)*(.95+.1*n);vec3 lng=mix(vec3(.25,.43,.12),vec3(.43,.52,.2),n);return mix(cut,lng,smoothstep(.09,.42,h));}
`;
const SHF=`uniform sampler2DShadow shm;float shade(vec3 p,mat4 M){vec4 q=M*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(s.x<.002||s.y<.002||s.x>.998||s.y>.998)return 1.;s.z-=.0012;float o=.00035;
 return(texture(shm,s+vec3(o,o,0))+texture(shm,s+vec3(-o,o,0))+texture(shm,s+vec3(o,-o,0))+texture(shm,s+vec3(-o,-o,0)))*.25;}
`;
const HF=`uniform sampler2D hm;float hAt(vec2 p){vec2 u=clamp((p+W*.5)/${HC.toFixed(1)},0.,${HN-0.001});ivec2 i=ivec2(u);vec2 f=u-vec2(i);
 return mix(mix(texelFetch(hm,i,0).r,texelFetch(hm,i+ivec2(1,0),0).r,f.x),mix(texelFetch(hm,i+ivec2(0,1),0).r,texelFetch(hm,i+ivec2(1,1),0).r,f.x),f.y);}
`;
const LIT=`vec3 lit(vec3 c,vec3 n,float s){float d=max(0.,dot(n,sun));return c*(vec3(.5,.56,.66)*(.72+.28*n.y)+vec3(.74,.68,.56)*d*s);}
`;
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,GLc+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a);}
  gl.useProgram(p);const SL={shm:0,hm:1,st:2,paint:3,mask:4,nz:5,gd:6};for(const k in SL)if(u[k])gl.uniform1i(u[k],SL[k]);return{p,u};}
const pMesh=prog(COMMON+`layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec3 c;uniform mat4 M;out vec3 P,Nn,C;void main(){vec4 w=M*vec4(a,1.);P=w.xyz;Nn=mat3(M)*n;C=c;gl_Position=VP*w;}`,
  COMMON+SHF+LIT+`in vec3 P,Nn,C;uniform mat4 SMf;uniform vec4 see;out vec4 o;void main(){if(see.w>0.){vec3 ab=see.xyz-eye,ap=P-eye;float L=length(ab),t=dot(ap,ab)/L;if(t<L-1.2&&P.y>see.y+.5){float r=length(ap-ab/L*t);if(r<see.w*(.35+.65*t/L)&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),3.)>.5)discard;}}vec3 n=normalize(Nn);float s=shade(P+n*.12,SMf);o=vec4(fog(lit(C,n,s),P),1.);}`);
const pShadow=prog(`layout(location=0)in vec3 a;uniform mat4 SM;void main(){gl_Position=SM*vec4(a,1.);}`,`void main(){}`);
const pGround=prog(COMMON+HF+`layout(location=0)in vec2 a;out vec3 P;out vec3 Nn;void main(){float h=hAt(a),e=.8;Nn=normalize(vec3(hAt(a-vec2(e,0))-hAt(a+vec2(e,0)),2.*e,hAt(a-vec2(0,e))-hAt(a+vec2(0,e))));P=vec3(a.x,h,a.y);gl_Position=VP*vec4(P,1.);}`,
  COMMON+SHF+LIT+`in vec3 P,Nn;uniform mat4 SMf;uniform sampler2D st,paint,mask,nz,gd;uniform vec4 mow,gl0;uniform vec2 gl1;out vec4 o;
void main(){vec2 uv=P.xz/W+.5;vec4 s=texture(st,uv),m=texture(mask,uv);vec3 pc=texture(paint,uv).rgb;vec3 n=normalize(Nn);
 float n1=texture(nz,P.xz*.021).r,n2=texture(nz,P.xz*.23).g,n3=texture(nz,P.xz*1.7).b,dist=distance(P,eye);
 vec3 g=lawnCol(s.r,s.gb*2.-1.,n1*.6+n2*.4,camF);float near=1.-smoothstep(8.,70.,dist);g*=mix(1.,.72+.56*n3,.35+.45*near*smoothstep(.1,.5,s.r));g*=1.-.3*near*smoothstep(.3,.7,s.r);
 g=mix(g,vec3(.9,.95,1.),texture(gd,uv).r*.62*smoothstep(.12,.35,s.r));
 vec3 c=mix(pc*(.8+.4*mix(n3,n2,.4)),g,smoothstep(.35,.65,m.r));float sh=shade(P,SMf);
 vec2 d=P.xz-mow.xy;vec2 q=vec2(d.x*mow.w-d.y*mow.z,d.x*mow.z+d.y*mow.w);float b=1.-smoothstep(.55,1.25,length(q/vec2(gl1.x,gl1.y)));sh*=1.-b*.75;
 vec3 r=lit(c,n,sh);
 if(m.g>.5){vec3 v=normalize(P-eye);float a=texture(nz,P.xz*.05+time*.012).r+texture(nz,P.xz*.09-time*.017).g;vec3 wn=normalize(vec3((a-1.)*.35,1.,(texture(nz,P.zx*.07+time*.01).b-.5)*.35));float fr=pow(1.-max(0.,-dot(v,wn)),3.);
  r=mix(vec3(.13,.33,.42),vec3(.66,.82,.93),clamp(.18+fr,0.,1.))*(.75+.25*sh);r+=vec3(1.,.95,.8)*pow(max(0.,dot(reflect(v,wn),sun)),120.)*sh;}
 if(gl0.w>0.){vec2 e=P.xz-gl0.xy;vec2 f=vec2(mow.z,-mow.w);float al=dot(e,f),cr=dot(e,vec2(-f.y,f.x));float ln=smoothstep(.05+dist*.0016,.02,abs(abs(cr)-gl0.z));r=mix(r,vec3(.25,.6,1.),ln*step(.9,al)*smoothstep(34.,10.,al)*.6*gl0.w);}
 o=vec4(fog(r,P),1.);}`);
// one blade or tuft per instance, wrapped around the camera so the field never ends
const pGrass=prog(COMMON+HF+`layout(location=0)in vec4 a;uniform sampler2D st,nz,gd;uniform vec2 ctr;uniform vec4 mow;uniform vec2 body;uniform vec4 cfg;uniform int tuft;out vec3 C;out vec3 P;out float T;
void main(){float S=cfg.x;vec2 p=(floor((ctr-a.xy*S)/S+.5)+a.xy)*S;vec2 uv=p/W+.5;vec4 s=textureLod(st,uv,0.);vec2 dc=abs(p-ctr)/(S*.5);float e=max(dc.x,dc.y);
 float k=(1.-smoothstep(.72,1.,e))*smoothstep(cfg.z,cfg.w,distance(p,ctr))*step(.55,s.a)*step(abs(uv.x-.5),.5)*step(abs(uv.y-.5),.5);
 vec2 d=p-mow.xy;vec2 q=vec2(d.x*mow.w-d.y*mow.z,d.x*mow.z+d.y*mow.w);if(abs(q.x)<body.x&&abs(q.y)<body.y)k*=.3;
 float H=max(s.r,.07)*.62*(.62+.7*a.z)*k;int id=gl_VertexID;int sub=0;float t,sd;
 if(tuft==1){sub=id/3;id=id%3;t=id==2?1.:0.;sd=id==0?-1.:id==1?1.:0.;}else{t=id==6?1.:float(id/2)/3.;sd=id==6?0.:(id%2==0?-1.:1.);}
 float an=a.w*6.283+float(sub)*2.1;vec2 r=vec2(cos(an),sin(an));vec2 b=p+(tuft==1?r*.16*float(sub):vec2(0));
 vec2 bd=s.gb*2.-1.;float cutk=1.-smoothstep(.1,.35,s.r);vec2 bend=bd*(.25+.75*cutk)+vec2(cos(an*3.),sin(an*5.))*.42;
 float w1=sin(time*1.7+p.x*.35+p.y*.22)*.5+sin(time*2.9+p.x*.9)*.25;bend+=vec2(.55,.2)*w1*(1.-cutk)*.55;
 float wd=cfg.y*(1.-t*.75)*(tuft==1?1.:mix(1.,1.25,cutk));vec2 vd=normalize(p-eye.xz+1e-4);vec2 ax=normalize(mix(r,vec2(-vd.y,vd.x),.65));
 vec3 P0=vec3(b.x,hAt(b),b.y);P0.xz+=ax*sd*wd*.5*min(1.,k*2.)+bend*H*t*t;P0.y+=H*t*(1.-.18*t*dot(bend,bend));
 float n=texture(nz,p*.021).r*.6+texture(nz,p*.23).g*.4;vec3 c=lawnCol(s.r,bd,n,camF);float lg=smoothstep(.15,.6,s.r);
 c*=mix(mix(.8,.42,lg),mix(1.12,1.3,lg),t)*(.86+.28*a.z);if(s.r>.6&&a.w>.86)c=mix(c,vec3(.78,.69,.42),smoothstep(.6,1.,t)*.75);
 c=mix(c,vec3(.9,.95,1.)*(.8+.3*t),textureLod(gd,uv,0.).r*.7*smoothstep(.12,.35,s.r));
 C=c;P=P0;T=t;gl_Position=k<.02?vec4(2.,2.,2.,1.):VP*vec4(P0,1.);}`,
  COMMON+SHF+LIT+`in vec3 C,P;in float T;uniform mat4 SMf;out vec4 o;void main(){float s=shade(P,SMf);o=vec4(fog(lit(C,normalize(vec3(sun.x*.35,1.,sun.z*.35)),s),P),1.);}`);
const pFlower=prog(COMMON+HF+`layout(location=0)in vec4 a;layout(location=1)in vec3 c;out vec3 C,P;void main(){int i=gl_VertexID;float an=fract(a.x*7.13+a.y*3.7)*6.283,sz=a.w,hh=(.34+.2*fract(a.x*3.1))*sz;vec3 p=vec3(a.x,hAt(a.xy),a.y);vec3 v;C=c;
 if(i<3){v=vec3(i==0?-.05:i==1?.05:0.,i==2?hh:0.,0.);C=vec3(.22,.42,.15);}else if(i<9){int k=(i-3)/3,q=(i-3)%3;float b=float(k)*1.57;vec2 r=vec2(cos(b),sin(b));v=q==0?vec3(0.,.08,0.):vec3(r.x,.2,r.y)*.42*(q==1?1.:.8);if(q==2)v.xz=vec2(-v.z,v.x);C=vec3(.26,.47,.17);}
 else{int k=(i-9)/3,q=(i-9)%3;float b=(float(k)+(q==1?0.:q==2?1.:.5))*1.257;v=q==0?vec3(0.,hh,0.):vec3(cos(b)*.15,hh+.06,sin(b)*.15);if(q==0)C=mix(c,vec3(1.,.85,.3),.5);}
 v*=sz;float s=sin(an),k2=cos(an);v.xz=vec2(v.x*k2-v.z*s,v.x*s+v.z*k2);v.x+=sin(time*1.8+a.x)*.05*v.y;P=p+v;gl_Position=VP*vec4(P,1.);}`,
  COMMON+SHF+LIT+`in vec3 C,P;uniform mat4 SMf;out vec4 o;void main(){o=vec4(fog(lit(C,vec3(0,1,0),shade(P+vec3(0,.3,0),SMf)),P),1.);}`);
const pPts=prog(COMMON+`layout(location=0)in vec4 a;layout(location=1)in vec3 c;uniform float px;out vec3 C;void main(){C=c;gl_Position=VP*vec4(a.xyz,1.);gl_PointSize=clamp(px*.05*a.w/gl_Position.w,1.5,14.);}`,`in vec3 C;out vec4 o;void main(){o=vec4(C,1.);}`);
const pSky=prog(COMMON+`out vec2 q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=p;gl_Position=vec4(p,.99999,1.);}`,
  COMMON+`in vec2 q;uniform mat4 IV;uniform sampler2D nz;out vec4 o;void main(){vec4 w=IV*vec4(q,1.,1.);vec3 d=normalize(w.xyz/w.w-eye);float y=max(0.,d.y);vec3 c=mix(FOGC,vec3(.36,.62,.88),pow(y,.55));
 if(d.y>.01){vec2 u=d.xz/(d.y+.12)*.045+time*.0004;float n=texture(nz,u).r*.55+texture(nz,u*2.3).r*.3+texture(nz,u*5.1).r*.15;float k=smoothstep(.52,.72,n)*smoothstep(.01,.2,d.y);c=mix(c,vec3(1.,.99,.96)*(.9+.12*n),k*.85);}
 float s=max(0.,dot(d,sun));c+=vec3(1.,.85,.55)*(pow(s,900.)*2.+pow(s,14.)*.16);o=vec4(c,1.);}`);

// ---- matrices, column major
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function view(e,F,U){const R=nrm(crs(F,U)),V=crs(R,F);return new Float32Array([R[0],V[0],-F[0],0,R[1],V[1],-F[1],0,R[2],V[2],-F[2],0,-dt3(R,e),-dt3(V,e),dt3(F,e),1]);}
function persp(fy,as,n,f){const t=1/Math.tan(fy/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);}
function inv(m){const o=new Float32Array(16),a=[];for(let r=0;r<4;r++){a.push([m[r],m[4+r],m[8+r],m[12+r],0,0,0,0]);a[r][4+r]=1;}for(let c=0;c<4;c++){let p=c;for(let r=c;r<4;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;[a[c],a[p]]=[a[p],a[c]];const d=a[c][c];for(let k=0;k<8;k++)a[c][k]/=d;for(let r=0;r<4;r++)if(r!==c){const f=a[r][c];for(let k=0;k<8;k++)a[r][k]-=f*a[c][k];}}for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][4+c];return o;}
const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);

// ---- buffers and textures
function vao(arr,layout,stride,div){const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,div===2?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);let o=0;layout.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,o*4);if(div===1)gl.vertexAttribDivisor(i,1);o+=n;});return{v,b,n:arr.length/stride};}
const vWorld=vao(W_.arr(),[3,3,3],9);W_.d=null;
const vMow={};for(const m of MOWERS){const q=mowerMesh(m);vMow[m.k]={b:vao(q.b,[3,3,3],9),d:vao(q.d,[3,3,3],9),f:vao(q.f,[3,3,3],9),r:vao(q.r,[3,3,3],9)};}
const vGround=(()=>{const a=new Float32Array((HN+1)*(HN+1)*2),ix=new Uint32Array(HN*HN*6);let k=0;for(let j=0;j<=HN;j++)for(let i=0;i<=HN;i++){a[k++]=i*HC-HALF;a[k++]=j*HC-HALF;}k=0;for(let j=0;j<HN;j++)for(let i=0;i<HN;i++){const p=j*(HN+1)+i,q=p+HN+1;ix.set([p,q,p+1,p+1,q,q+1],k);k+=6;}
  const v=vao(a,[2],2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);v.n=ix.length;return v;})();
function scatter(side){const n=side*side,a=new Float32Array(n*4),o=new Uint32Array(n);for(let i=0;i<n;i++)o[i]=i;for(let i=n-1;i>0;i--){const j=(Math.random()*(i+1))|0,t=o[i];o[i]=o[j];o[j]=t;}for(let i=0;i<n;i++){const c=o[i]%side,r=(o[i]/side)|0;a[i*4]=(c+Math.random())/side;a[i*4+1]=(r+Math.random())/side;a[i*4+2]=Math.random();a[i*4+3]=Math.random();}return vao(a,[4],4,1);}
const vNear=scatter(330),vMid=scatter(270);
const FB=new Float32Array(FLW.length*7);FLW.forEach((f,i)=>{FB.set([f[0],f[1],0,1,...FCOL[f[2]]],i*7);});const vFl=vao(FB,[4,3],7,1);
function killFlower(i){gl.bindBuffer(gl.ARRAY_BUFFER,vFl.b);gl.bufferSubData(gl.ARRAY_BUFFER,(i*7+3)*4,new Float32Array([.32]));}
function healFlowers(){let c=false;for(const f of FLW)if(f[3]){f[3]=0;c=true;}if(c){gl.bindBuffer(gl.ARRAY_BUFFER,vFl.b);gl.bufferData(gl.ARRAY_BUFFER,FB,gl.STATIC_DRAW);}}
const PB=new Float32Array(PM*7),vP=vao(PB,[4,3],7,2);
function tex(unit,setup,mip,wrap){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);setup();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap||gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap||gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mip<0?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip<0?gl.NEAREST:mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip>0)gl.generateMipmap(gl.TEXTURE_2D);return t;}
gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
const afx=gl.getExtension('EXT_texture_filter_anisotropic'),af=()=>{if(afx)gl.texParameterf(gl.TEXTURE_2D,afx.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(afx.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));};
tex(1,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,HN+1,HN+1,0,gl.RED,gl.FLOAT,HT),-1);
tex(2,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,ST),0);
tex(3,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,PCV),1);af();
tex(4,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,MCV),0);
tex(5,()=>{const n=256,d=new Uint8Array(n*n*4),per=(x,z,f,s)=>{const X=x*f/n,Z=z*f/n,i=Math.floor(X),j=Math.floor(Z),u=X-i,v=Z-j,a=u*u*(3-2*u),b=v*v*(3-2*v),h=(p,q)=>hsh((p%f)+s*97,(q%f)+s*31);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b);};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4;d[o]=255*(per(i,j,8,1)*.5+per(i,j,16,2)*.28+per(i,j,32,3)*.22);d[o+1]=255*(per(i,j,16,4)*.55+per(i,j,64,5)*.45);d[o+2]=255*(per(i,j,64,6)*.4+per(i,j,128,7)*.6);d[o+3]=255;}gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d);},1,gl.REPEAT);af();
const gdT=tex(6,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,N,N,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(N*N)),0);
function paintGuide(a){gl.activeTexture(gl.TEXTURE6);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RED,gl.UNSIGNED_BYTE,a);}
function upload(r0,r1,c0,c1){c0=c0||0;c1=c1===undefined?N:c1;gl.activeTexture(gl.TEXTURE2);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,N);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,c0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,r0);gl.texSubImage2D(gl.TEXTURE_2D,0,c0,r0,c1-c0,r1-r0,gl.RGBA,gl.UNSIGNED_BYTE,ST);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);}

// ---- shadows from the still things are drawn once
const SUN=nrm([-.5,.7,.52]),SMAT=(()=>{const F=SUN.map(v=>-v),e=SUN.map(v=>v*220),V=view(e,F,[0,1,0]),r=150,n=20,f=420;return mul(new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]),V);})();
{const s=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),t=tex(0,()=>gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,s,s),0);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.viewport(0,0,s,s);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(pShadow.p);gl.uniformMatrix4fv(pShadow.u.SM,false,SMAT);gl.bindVertexArray(vWorld.v);gl.drawArrays(gl.TRIANGLES,0,vWorld.n);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}

// ---- quality
const QL=[{r:.75,n:.16,m:.25},{r:1,n:.3,m:.45},{r:1.25,n:.5,m:.65},{r:1.5,n:.75,m:.85},{r:2,n:1,m:1}],QN={auto:'Automatic',0:'Lightest',2:'Medium',3:'Thick',4:'Every last blade'};
let qi=3,ftA=16,ftT=0,ceil=4,good=0;
function quality(ms){if(S.q!=='auto'){qi=+S.q;return;}ftA+=(Math.min(80,ms)-ftA)*.05;ftT+=ms;if(ftT<1500)return;if(ftA>23&&qi>0){qi--;ceil=qi;ftT=0;ftA=17;good=0;resize();}else if(ftA<17.6&&qi<ceil){good+=ms;if(good>5000){good=0;ftT=0;qi++;resize();}}else good=0;}
let CW=1,CH=1;
function resize(){const r=$('stage').getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,QL[qi].r*Math.max(1,(window.devicePixelRatio||1)/2.2));CW=Math.max(1,r.width);CH=Math.max(1,r.height);const w=Math.round(CW*d),h=Math.round(CH*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();save();saveLawn();});cv.addEventListener('webglcontextrestored',()=>location.reload());
addEventListener('resize',()=>{resize();drawWheel(true);});

// ---- camera
const CAM={e:[0,5,0],F:[0,0,-1],a:0,init:false};
function bodyM(){ // rows of the mower frame, tipped about the downhill wheels
  const s=gx(),c=gz(),cp=Math.cos(G.pitch),sp=Math.sin(G.pitch),F=[s*cp,sp,c*cp],R0=[-c,0,s],U0=crs(R0,F),an=G.phi+G.side*G.lift,ca=Math.cos(an),sa=Math.sin(an);
  const R=[0,1,2].map(i=>R0[i]*ca-U0[i]*sa),U=[0,1,2].map(i=>U0[i]*ca+R0[i]*sa);let O=[G.x,G.y,G.z];
  if(G.lift>0){const c1=Math.cos(G.phi),s1=Math.sin(G.phi),T=MO.T*G.side,Rg=[0,1,2].map(i=>R0[i]*c1-U0[i]*s1);O=[0,1,2].map(i=>O[i]+Rg[i]*T-R[i]*T);}
  return{R,U,F,O,m:new Float32Array([R[0],R[1],R[2],0,U[0],U[1],U[2],0,-F[0],-F[1],-F[2],0,O[0],O[1],O[2],1])};}
function setCam(B,dt){let e,F,U=[0,1,0],fy=58*DEG;const as=CW/CH,k=CAM.init?Math.min(1,dt*3.2):1,wide=MO.k==='wide'?1.5:1;CAM.a=nA(CAM.a+nA(G.a-CAM.a)*k);const a=CAM.a+G.look,s=Math.sin(a),c=-Math.cos(a);if(as<1)fy=66*DEG;
  if(!G.started){const t=G.t*.05+.35,r=62;e=[Math.sin(t)*r*.62,17+Math.sin(t*1.3)*3,Math.cos(t)*r*.9-8];const q=nrm([0-e[0],1-e[1],-44-e[2]]);F=q;CAM.init=false;}
  else if(viewNow()==='seat'){const l=G.lean*.16;e=[0,1,2].map(i=>B.O[i]+B.U[i]*(MO.k==='wide'?1.75:1.55)+B.R[i]*l-B.F[i]*.12);const p=-.2+G.pitch*.8+G.lookY,sa=Math.sin(G.a+G.look),ca=-Math.cos(G.a+G.look);F=nrm([sa*Math.cos(p),Math.sin(p),ca*Math.cos(p)]);U=nrm([B.U[0]*.75,B.U[1]*.75+.25,B.U[2]*.75]);fy=70*DEG;}
  else if(viewNow()==='sky'){const h=23/(Math.tan(fy/2)*Math.min(as,.62));e=[ART_X,th(ART_X,ART_Z)+h,ART_Z+1.5];F=[0,-1,0];U=[0,0,-1];}
  else if(viewNow()==='top'){const h=(as<1?19:14)*wide;e=[G.x+Math.sin(G.a)*2,G.y+h,G.z-Math.cos(G.a)*2];F=[0,-1,0];U=[s,0,c];}
  else{const dr=viewNow()==='drone',d=(dr?30:5.4)*wide,h=(dr?24:2.9)*wide+G.lookY*-6;e=[G.x-s*d,0,G.z-c*d];e[1]=Math.max(G.y+h,th(e[0],e[2])+1.1);const f=dr?9:2.6,t=[G.x+s*f,G.y+(dr?0:.75),G.z+c*f];F=nrm([t[0]-e[0],t[1]-e[1],t[2]-e[2]]);
    if(CAM.init&&!dr){e[1]=mix(CAM.y,e[1],Math.min(1,dt*6));F=nrm([t[0]-e[0],t[1]-e[1],t[2]-e[2]]);}CAM.y=e[1];CAM.init=true;}
  if(['top','seat','sky'].includes(viewNow()))CAM.init=true,CAM.y=G.y+3;
  if(G.shake>0){G.shake=Math.max(0,G.shake-dt);for(let i=0;i<3;i++)e[i]+=(Math.random()-.5)*G.shake*.3;}
  CAM.e=e;CAM.F=F;const top=(viewNow()==='top'||viewNow()==='sky')&&G.started;CAM.H=top?U:F;CAM.V=mul(persp(fy,as,.12,1200),view(e,F,U));CAM.fy=fy;}
function common(p){gl.useProgram(p.p);const u=p.u;if(u.VP)gl.uniformMatrix4fv(u.VP,false,CAM.V);if(u.SMf)gl.uniformMatrix4fv(u.SMf,false,SMAT);if(u.eye)gl.uniform3fv(u.eye,CAM.e);if(u.sun)gl.uniform3fv(u.sun,SUN);if(u.camF)gl.uniform3fv(u.camF,CAM.H);if(u.time)gl.uniform1f(u.time,G.t);if(u.stripe)gl.uniform1f(u.stripe,S.roller?.34:.2);if(u.mow)gl.uniform4f(u.mow,G.x,G.z,gx(),Math.cos(G.a));return u;}
function draw(dt){
  if(dirtyR.b>dirtyR.a){upload(dirtyR.a,dirtyR.b,dirtyR.i0,dirtyR.i1);dirtyR.a=N;dirtyR.b=0;dirtyR.i0=N;dirtyR.i1=0;}
  const B=bodyM();setCam(B,dt);gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  // mower first, then the estate, then ground, then grass
  let u=common(pMesh);const mesh=(v,m)=>{gl.uniformMatrix4fv(u.M,false,m);gl.bindVertexArray(v.v);gl.drawArrays(gl.TRIANGLES,0,v.n);},vm=vMow[MO.k];
  gl.uniform4f(u.see,0,0,0,0);mesh(vm.b,B.m);const seat=viewNow()==='seat'&&G.started;
  const loc=(x,y,z,rx,ry,rz)=>{const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz||0),sz=Math.sin(rz||0);const a=new Float32Array([cy,0,-sy,0,sy*sx,cx,cy*sx,0,sy*cx,-sx,cy*cx,0,x,y,z,1]);return mul(B.m,rz?mul(a,new Float32Array([cz,sz,0,0,-sz,cz,0,0,0,0,1,0,0,0,0,1])):a);};
  if(!seat)mesh(vm.d,loc(G.lean*.1,Math.abs(G.lean)*-.02,0,0,0,-G.lean*.34));
  for(const s of[-1,1]){mesh(vm.f,loc(s*MO.fx,MO.fr,MO.fz,-G.spin/MO.fr,-G.steer*.7));mesh(vm.r,loc(s*MO.rx,MO.rr,MO.rz,-G.spin/MO.rr,0));}
  gl.uniform4f(u.see,G.x,G.y+.8,G.z,!G.started||seat?0:viewNow()==='drone'?5:3);mesh(vWorld,ID);
  u=common(pGround);gl.uniform2f(u.gl1,MO.k==='wide'?2:.62,MO.k==='wide'?1.7:1.15);gl.uniform4f(u.gl0,G.x,G.z,MO.deck/2,S.guide&&G.started?1:0);gl.bindVertexArray(vGround.v);gl.drawElements(gl.TRIANGLES,vGround.n,gl.UNSIGNED_INT,0);
  // grass. the thick patch sits in front of the camera, tufts carry on behind it
  const q=QL[qi],H=CAM.H,hl=Math.hypot(H[0],H[2])||1,hx=H[0]/hl,hz=H[2]/hl,v=viewNow(),far=!G.started||v==='drone'||v==='sky',nS=v==='top'?26:v==='seat'?18:20,mS=v==='sky'?58:far?150:84;
  u=common(pGrass);const cx=v==='top'&&G.started?G.x+hx*2:CAM.e[0]+hx*(nS*.5+(v==='chase'?1.5:-.6)),cz=v==='top'&&G.started?G.z+hz*2:CAM.e[2]+hz*(nS*.5+(v==='chase'?1.5:-.6));
  gl.uniform2f(u.body,MO.k==='wide'?1.1:.5,MO.L*.5+.55);
  if(!far){gl.uniform1i(u.tuft,0);gl.uniform2f(u.ctr,cx,cz);gl.uniform4f(u.cfg,nS,.021/Math.sqrt(q.n)*(v==='top'?1.4:1),-2,-1);gl.bindVertexArray(vNear.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,7,(vNear.n*q.n)|0);}
  gl.uniform1i(u.tuft,1);if(v==='sky'&&G.started)gl.uniform2f(u.ctr,ART_X,ART_Z);else{const o=far?mS*.4:v==='top'?0:mS*.42;gl.uniform2f(u.ctr,far?CAM.e[0]+hx*(o+(G.started?6:0)):v==='top'?cx:CAM.e[0]+hx*o,far?CAM.e[2]+hz*(o+(G.started?6:0)):v==='top'?cz:CAM.e[2]+hz*o);}
  gl.uniform4f(u.cfg,mS,(v==='sky'?.13:far?.17:.085)/Math.sqrt(q.m),-2,-1);gl.bindVertexArray(vMid.v);gl.drawArraysInstanced(gl.TRIANGLES,0,9,(vMid.n*q.m)|0);
  common(pFlower);gl.bindVertexArray(vFl.v);gl.drawArraysInstanced(gl.TRIANGLES,0,24,vFl.n);
  if(PA.length){PA.forEach((p,i)=>PB.set([p[0],p[1],p[2],.6+p[7]*.5,p[6][0],p[6][1],p[6][2]],i*7));gl.bindBuffer(gl.ARRAY_BUFFER,vP.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,PB,0,PA.length*7);u=common(pPts);gl.uniform1f(u.px,cv.height/(2*Math.tan(CAM.fy/2)));gl.bindVertexArray(vP.v);gl.drawArrays(gl.POINTS,0,PA.length);}
  u=common(pSky);gl.uniformMatrix4fv(u.IV,false,inv(CAM.V));gl.depthFunc(gl.LEQUAL);gl.bindVertexArray(vP.v);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
}

// =============== dials
let sayT=0;function say(t,bad){const e=$('toast');e.firstElementChild.textContent=t;e.classList.toggle('bad',!!bad);e.classList.add('on');sayT=G.t+2.6;}
const px=()=>Math.min(3,window.devicePixelRatio||1);
function fit2(c){const r=c.getBoundingClientRect(),d=px(),w=Math.round(r.width*d),h=Math.round(r.height*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,r.width,r.height);return[x,r.width,r.height];}
let lastW=null;
function drawWheel(f){if(!f&&lastW===G.wheel)return;lastW=G.wheel;const[x,w,h]=fit2($('wheel'));if(!w)return;x.translate(w/2,h/2);x.beginPath();x.arc(0,0,68,0,7);x.fillStyle='#fbfaf3b0';x.fill();x.rotate(G.wheel*DEG);x.lineCap='round';x.strokeStyle='#23272b';x.lineWidth=15;x.beginPath();x.arc(0,0,58,0,7);x.stroke();x.strokeStyle='#4a5158';x.lineWidth=3;x.beginPath();x.arc(0,0,61,0,7);x.stroke();x.strokeStyle='#23272b';x.lineWidth=11;for(const a of[90,210,330]){x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a*DEG)*54,Math.sin(a*DEG)*54);x.stroke();}x.fillStyle='#1c5fae';x.beginPath();x.arc(0,0,19,0,7);x.fill();x.strokeStyle='#ffd23f';x.lineWidth=7;x.beginPath();x.moveTo(0,-54);x.lineTo(0,-63);x.stroke();}
function drawLean(){const[x,w,h]=fit2($('leanc'));if(!w)return;const cx=w/2,cy=h*.9,R=Math.min(w*.46,h*.8),L=limits(),at=(a,r)=>[cx+Math.sin(a)*r,cy-Math.cos(a)*r],E=62*DEG;
  const arc=(a,b,c)=>{x.strokeStyle=c;x.lineWidth=9;x.beginPath();x.arc(cx,cy,R,a-Math.PI/2,b-Math.PI/2);x.stroke();};arc(-E,E,'#8cc152');arc(clamp(L.R-8*DEG,-E,E),E,'#efc84a');arc(-E,clamp(-L.L+8*DEG,-E,E),'#efc84a');arc(clamp(L.R,-E,E),E,'#d0533a');arc(-E,clamp(-L.L,-E,E),'#d0533a');
  const a=clamp(G.phiE,-E,E),p=at(a,R+3);x.strokeStyle='#1d2b1c';x.lineWidth=4;x.lineCap='round';x.beginPath();x.moveTo(cx,cy);x.lineTo(p[0],p[1]);x.stroke();x.fillStyle='#1c5fae';const l=G.lean*w*.3;x.beginPath();x.arc(cx+l,cy-3,6,0,7);x.fill();
  }
const mx=$('map').getContext('2d'),mI=mx.createImageData(164,164);let mapT=0;
function drawMap(){for(let j=0;j<164;j++)for(let i=0;i<164;i++){const k=((j*N/164)|0)*N+((i*N/164)|0),o=(j*164+i)*4;let c;if(WET[k])c=[70,140,190];else if(REG[k]>8)c=[214,204,176];else{const h=ST[k*4],l=h>=LONG;const s=(ST[k*4+2]-128)*.14;c=l?[176,158,74]:[96+s,166+s,58+s];}mI.data[o]=c[0];mI.data[o+1]=c[1];mI.data[o+2]=c[2];mI.data[o+3]=255;}
  mx.putImageData(mI,0,0);const p=164/WORLD;mx.fillStyle='#4b5f7d';mx.fillRect((-33+HALF)*p,(-70+HALF)*p,66*p,16*p);mx.save();mx.translate((G.x+HALF)*p,(G.z+HALF)*p);mx.rotate(G.a);mx.fillStyle='#1c5fae';mx.strokeStyle='#fff';mx.lineWidth=2.5;mx.beginPath();mx.moveTo(0,-11);mx.lineTo(8,8);mx.lineTo(-8,8);mx.closePath();mx.fill();mx.stroke();mx.restore();}
const pct=()=>CUTN.reduce((a,b)=>a+b)/TOT.reduce((a,b)=>a+b);
const txt=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
let hudT=0;function hud(){if(G.t>sayT)$('toast').classList.remove('on');drawWheel();if(G.t<hudT)return;hudT=G.t+.07;drawLean();
  txt($('sCash'),'$'+Math.floor(S.cash).toLocaleString('en-US'));txt($('sMow'),(pct()*100).toFixed(1)+'%');txt($('sSpd'),(Math.abs(G.v)*2.237).toFixed(1)+' mph');
  if(ART){if(G.t>mapT){mapT=G.t+.4;artHud();}return;}
  if(LN.on){txt($('lA'),'Line  '+Math.round(LN.len*3.281)+' ft');txt($('lB'),LN.len<4?'Settle in':grade(LN.rms)[1]);$('lN').style.left=50+clamp(LN.off/.3,-1,1)*48+'%';}
  else{txt($('lA'),S.best?'Best line '+Math.round(S.best*3.281)+' ft':'Line');txt($('lB'),G.blade?'Drive straight':'Blades off');$('lN').style.left='50%';}
  if(G.t>mapT){mapT=G.t+.5;drawMap();}}

// =============== controls
function setLever(v){G.lever=clamp(v,-.5,1);if(Math.abs(G.lever)<.07)G.lever=0;$('knob').style.top=(G.lever>=0?70-G.lever*56:70-G.lever*36)+'%';}
function setBlade(b){G.blade=b;$('bBlade').classList.toggle('on',b);}
const cap=(e,ev)=>{try{e.setPointerCapture(ev.pointerId);}catch(_){}};
{const w=$('wheel');let id=null,la=0,ox=0,oy=0;w.addEventListener('pointerdown',e=>{if(id!==null)return;e.preventDefault();cap(w,e);id=e.pointerId;const r=w.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;la=Math.atan2(e.clientY-oy,e.clientX-ox);G.held=true;});
  w.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=e.clientX-ox,dy=e.clientY-oy;if(dx*dx+dy*dy<200)return;const a=Math.atan2(dy,dx);G.wheel=clamp(G.wheel+nA(a-la)/DEG,-300,300);la=a;});
  const end=e=>{if(e.pointerId===id){id=null;G.held=false;}};w.addEventListener('pointerup',end);w.addEventListener('pointercancel',end);
  const l=$('lever');let li=null;const mv=e=>{const r=l.getBoundingClientRect(),y=(e.clientY-r.top)/r.height*100;setLever(y<=70?(70-y)/56:(70-y)/36);};l.addEventListener('pointerdown',e=>{if(li!==null)return;e.preventDefault();cap(l,e);li=e.pointerId;mv(e);});l.addEventListener('pointermove',e=>{if(e.pointerId===li)mv(e);});const le=e=>{if(e.pointerId===li)li=null;};l.addEventListener('pointerup',le);l.addEventListener('pointercancel',le);
  for(const[i,v]of[['bL',-1],['bR',1]]){const b=$(i);b.addEventListener('pointerdown',e=>{e.preventDefault();cap(b,e);G.leanBtn=v;b.classList.add('down');});const o=()=>{if(G.leanBtn===v)G.leanBtn=0;b.classList.remove('down');};b.addEventListener('pointerup',o);b.addEventListener('pointercancel',o);b.addEventListener('lostpointercapture',o);}
  let vi=null,vx=0,vy=0,tap=0;cv.addEventListener('pointerdown',e=>{vi=e.pointerId;vx=e.clientX;vy=e.clientY;cap(cv,e);if(e.timeStamp-tap<300)G.look=G.lookY=0;tap=e.timeStamp;});cv.addEventListener('pointermove',e=>{if(e.pointerId!==vi)return;G.look=clamp(G.look+(e.clientX-vx)*.007,-3.1,3.1);G.lookY=clamp(G.lookY-(e.clientY-vy)*.003,-.6,.35);vx=e.clientX;vy=e.clientY;});const ve=e=>{if(e.pointerId===vi)vi=null;};cv.addEventListener('pointerup',ve);cv.addEventListener('pointercancel',ve);}
$('bBlade').onclick=()=>{setBlade(!G.blade);if(!G.blade&&!ART)spotArt();tone(G.blade?180:320,.35,'sawtooth',.03,G.blade?420:90);};
const AVW=['sky','chase','top','drone'],VW=['chase','top','seat','drone'],VWN={sky:'Whole field',chase:'Behind',top:'Top down',seat:'In the seat',drone:'Drone'};
$('bView').onclick=()=>{if(ART)ART.view=AVW[(AVW.indexOf(ART.view)+1)%4];else S.view=VW[(VW.indexOf(S.view)+1)%4];CAM.init=false;CAM.a=G.a;G.look=G.lookY=0;say(VWN[viewNow()]);save();};
const KM={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyQ:'leanL',KeyE:'leanR'};
addEventListener('keydown',e=>{if(!G.started||paused())return;const k=KM[e.code];if(k){K[k]=true;e.preventDefault();}if(e.repeat)return;if(e.code==='KeyB')$('bBlade').click();if(e.code==='KeyC')$('bView').click();if(e.code==='KeyX')setLever(0);});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)K[k]=false;});
function onOri(e){if(e.gamma==null&&e.beta==null)return;const a=(screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:(window.orientation||0);const t=a===90?e.beta:(a===270||a===-90)?-e.beta:a===180?-e.gamma:e.gamma;if(t==null||isNaN(t))return;G.tiltRaw=t;if(!G.tiltHave||G.zero){G.tiltZero=t;G.zero=false;}G.tiltHave=true;}
function tiltOn(){const on=()=>{G.tiltOn=true;G.zero=true;addEventListener('deviceorientation',onOri);setTimeout(()=>{if(!G.tiltHave){G.tiltOn=false;say('No tilt sensor found. Use the lean buttons',true);}},1500);};
  if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')DeviceOrientationEvent.requestPermission().then(r=>r==='granted'?on():say('Tilt not allowed. Use the lean buttons',true)).catch(()=>say('Tilt not allowed. Use the lean buttons',true));else on();}
function tiltOff(){G.tiltOn=false;removeEventListener('deviceorientation',onOri);G.tiltHave=false;}
function go(t){$('start').hidden=true;G.started=true;ui(true);startEngine();if(t)tiltOn();CAM.a=G.a;setBlade(true);say('Lever up to roll');}
function ui(on){for(const i of['stats','mapbox','linebox','ctl'])$(i).hidden=!on;if(on)drawWheel(true);}
$('goTilt').onclick=()=>go(true);$('goPlain').onclick=()=>go(false);
const paused=()=>!$('menu').hidden||!$('info').hidden||!$('art').hidden||!$('res').hidden||document.hidden;
function shut(){$('menu').hidden=$('veil').hidden=$('info').hidden=$('art').hidden=true;}
function rel(){for(const k in K)K[k]=false;}
$('bInfo').onclick=()=>{rel();$('info').hidden=false;};$('iX').onclick=$('mX').onclick=$('veil').onclick=shut;
$('bMenu').onclick=()=>{rel();if(!$('menu').hidden)return shut();menu();$('menu').hidden=$('veil').hidden=false;};
function row(p,t,s,fn,cls){const b=document.createElement('button');b.className='row '+(cls||'');b.textContent=t;const m=document.createElement('small');m.textContent=s;b.append(m);b.onclick=fn;p.append(b);}
function menu(){const g=$('mArt');g.replaceChildren();row(g,'Grass art','Mow smileys, trees, letters and sayings into tall grass for cash',()=>{shut();openArt();},'on');
  const a=$('mMow');a.replaceChildren();const cash='$'+Math.floor(S.cash);
  for(const m of MOWERS){const own=S.own.includes(m.k),can=S.cash>=m.cost;row(a,m.n+(own?'':'  $'+m.cost.toLocaleString('en-US')),(m.k===S.cur?'Driving now. ':own?'Tap to drive. ':can?'Tap to buy. ':'You have '+cash+'. ')+m.d,()=>{if(!own){if(!can)return;S.cash-=m.cost;S.own.push(m.k);chime(4);}if(ART)leaveArt();lnEnd();S.cur=m.k;MO=m;G.v=0;setLever(0);const h=hit(G.x,G.z);if(h){G.x+=h[0];G.z+=h[1];}pose(0);save();menu();},m.k===S.cur?'on':own||can?'':'poor');}
  row(a,'Stripe roller'+(S.roller?'':'  $250'),S.roller?'Fitted. Stripes show stronger.':(S.cash>=250?'Tap to buy. ':'You have '+cash+'. ')+'Bends the grass harder for bolder stripes.',()=>{if(S.roller||S.cash<250)return;S.cash-=250;S.roller=true;chime(4);save();menu();},S.roller?'on':S.cash>=250?'':'poor');
  const l=$('mLawn');l.replaceChildren();LAWNS.forEach((n,i)=>{const p=CUTN[i]/TOT[i],d=document.createElement('div');d.className='lawn';const t=document.createElement('div'),s1=document.createElement('span'),s2=document.createElement('b'),bar=document.createElement('i'),f=document.createElement('b');s1.textContent=n;s2.textContent=S.done[i]?'Finished':Math.floor(p*100)+'%';f.style.width=p*100+'%';t.append(s1,s2);bar.append(f);d.append(t,bar);l.append(d);});
  const s=$('mSet');s.replaceChildren();const cyc=(o,k)=>{const q=Object.keys(o);S[k]=q[(q.indexOf(String(S[k]))+1)%q.length];save();menu();};
  row(s,'Tilt to lean: '+(G.tiltOn?'on':'off'),'Hold the phone how you like it, then turn this on',()=>{G.tiltOn?tiltOff():tiltOn();menu();});
  if(G.tiltOn)row(s,'Set tilt center','Uses how you hold the phone right now',()=>{G.zero=true;shut();say('Tilt centered');});
  row(s,'Sound: '+(S.snd?'on':'off'),'Engine, blades and bumps',()=>{S.snd=!S.snd;save();menu();});
  row(s,'Guide lines: '+(S.guide?'on':'off'),'Shows where the deck edges will cut',()=>{S.guide=!S.guide;save();menu();});
  row(s,'Line assist: '+(S.assist?'on':'off'),'Settles you parallel to your last straight line on level ground',()=>{S.assist=!S.assist;save();menu();});
  row(s,'Grass growth: '+GROWS[S.grow][0],{slow:'Knee high in a day',normal:'Knee high in a few hours',fast:'Knee high in minutes'}[S.grow],()=>cyc(GROWS,'grow'));
  row(s,'Grass detail: '+QN[S.q],'Automatic keeps it smooth',()=>{const q=['auto','0','2','3','4'];S.q=q[(q.indexOf(String(S.q))+1)%5];if(S.q==='auto'){qi=3;ceil=4;}else qi=+S.q;resize();save();menu();});
  row(s,'Grow it all back','Fills the whole estate with long grass and new flowers. Cash and mowers stay.',()=>{if(ART)leaveArt();addGrowth(230);S.art=[];S.done=[0,0,0,0,0];recount();upload(0,N);healFlowers();dirtySave=true;saveLawn();save();shut();say('Miracle fertilizer. Good luck');});
  row(s,'Take me to the drive','Puts the mower back on the gravel',()=>{if(ART)leaveArt();G.x=0;G.z=70;G.a=CAM.a=0;G.v=0;G.lift=0;G.rolled=0;setLever(0);pose(0);shut();});}

// =============== run
let last=0,saveT=0;
function frame(n){requestAnimationFrame(frame);const ms=Math.min(100,n-last);last=n;const dt=Math.min(.05,ms/1000);if(paused()){engTick(false);return;}
  if(G.started){const k=Math.max(1,Math.ceil(dt/.017));for(let i=0;i<k;i++)step(dt/k);growStep(dt);airStep(dt);hud();}else G.t+=dt;
  engTick(G.started);quality(ms);draw(dt);if(n-saveT>20000){saveT=n;saveLawn();save();}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){engTick(false);save();saveLawn();}});addEventListener('pagehide',()=>{save();saveLawn();});
(async()=>{ui(false);if(S.q!=='auto')qi=+S.q;try{const o=await idbGet();if(o&&o.st&&o.st.length===ST.length){for(let k=0;k<N*N;k++)if(REG[k]<9){ST[k*4]=o.st[k*4];ST[k*4+1]=o.st[k*4+1];ST[k*4+2]=o.st[k*4+2];}addGrowth((Date.now()-o.t)/1000*230/GROWS[S.grow][1]);}}catch(e){}
  recount();for(let i=0;i<5;i++)if(CUTN[i]/TOT[i]<.5)S.done[i]=0;upload(0,N);pose(0);resize();setLever(0);requestAnimationFrame(t=>{last=t;frame(t);});})();
