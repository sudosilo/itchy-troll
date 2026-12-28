'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const DEG=Math.PI/180,GR=9.81,MPH=2.23694;
function normA(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;}
const now=()=>performance.now()/1000;

// rig size in meters. T is half the track, A is half the wheelbase, CGH is center of gravity height
let T=0.78,A=1.2;const CGZ=0.08,MU=0.85,LEANMAX=0.17,FBMAX=0.2;
let VK='jeep',VEH=VEHS.jeep;
try{const o=JSON.parse(localStorage.getItem('mobbyhill-opts')||'null');if(o&&VEHS[o.veh]){VK=o.veh;VEH=VEHS[VK];T=VEH.T;A=VEH.A;}}catch(e){}
let MODE='trail',LAND='mountain',CLIMBT=false,OPT={ghost:true,damage:false};
try{const o=JSON.parse(localStorage.getItem('mobbyhill-opts')||'null');if(o){if(MODES[o.mode])MODE=o.mode;if(LANDS[o.land])LAND=o.land;if(typeof o.ghost==='boolean')OPT.ghost=o.ghost;if(typeof o.damage==='boolean')OPT.damage=o.damage;}}catch(e){}
CLIMBT=MODES[MODE].climb;
function saveOpts(){try{localStorage.setItem('mobbyhill-opts',JSON.stringify({mode:MODE,land:LAND,veh:VK,wx:WXPICK,ghost:OPT.ghost,damage:OPT.damage}));}catch(e){}}
// mountain keeps the original keys so earlier bests, ghosts and leaderboards carry over
function comboKey(){return LAND==='mountain'?MODE:MODE+'-'+LAND;}
function slugNow(){return MODES[MODE].slug+(LAND==='mountain'?'':'-'+LAND);}
function playName(){return MODES[MODE].n+'  ·  '+LANDS[LAND].s;}
function isRescue(){return!!MODES[MODE].rescue;}
function isRecovery(){return!!MODES[MODE].recovery;}
// these change with the parts bolted on in the garage
let CGH=0.78,WR=0.42,MUP=0,CLIMB=.5,POWER=1,INTAKE=.75,MUDT=false,PADDLE=false,LOCK=false,SLIDE=false,GUARD=false,SHOCK=false,CHAINS=false;
let SHOP={vehs:['jeep'],bank:0,own:{lift:[0],tires:[0],engine:[0],snorkel:[0],tank:[0],lockers:[0],sliders:[0],guard:[0],shocks:[0],chains:[0],rope:[0],winch:[0]},eq:{lift:0,tires:0,engine:0,snorkel:0,tank:0,lockers:0,sliders:0,guard:0,shocks:0,chains:0,rope:0,winch:0},dmg:0,pull:1};
try{const sh=JSON.parse(localStorage.getItem('mobbyhill-shop')||'null');if(sh&&sh.own&&sh.eq){SHOP.bank=sh.bank||0;Object.assign(SHOP.own,sh.own);Object.assign(SHOP.eq,sh.eq);SHOP.dmg=sh.dmg||0;SHOP.pull=sh.pull||1;if(Array.isArray(sh.vehs))SHOP.vehs=sh.vehs;}}catch(e){}
function saveShop(){try{localStorage.setItem('mobbyhill-shop',JSON.stringify(SHOP));}catch(e){}}
// two currencies. cash is earned at flags and kept on the phone. tokens come from the score hub server,
// 1000 every calendar week by the server's clock, and every token spend goes through the server
let PID='';try{PID=localStorage.getItem('mobbyhill-pid')||'';}catch(e){}
if(!/^[a-f0-9]{32}$/.test(PID)){const a=new Uint8Array(16);crypto.getRandomValues(a);PID=Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('mobbyhill-pid',PID);}catch(e){}}
const TOK={bal:null,next:0,items:{},busy:false,err:''};
let INV={fuelcan:0,turbo:false,sticky:false};
try{const v=JSON.parse(localStorage.getItem('mobbyhill-inv')||'null');if(v)Object.assign(INV,v);}catch(e){}
function saveInv(){try{localStorage.setItem('mobbyhill-inv',JSON.stringify(INV));}catch(e){}}
const HUB='https://2026-10-30-orange-scores.vercel.app/api/';
// Signed in players keep tokens and unlocks on the server. The game only shows what the server says.
let ACC={tok:'',name:'',unl:[]};
try{const a=JSON.parse(localStorage.getItem('mobbyhill-acct')||'null');if(a&&typeof a.tok==='string')ACC={tok:a.tok,name:String(a.name||''),unl:Array.isArray(a.unl)?a.unl:[]};}catch(e){}
function saveAcc(){try{localStorage.setItem('mobbyhill-acct',JSON.stringify(ACC));}catch(e){}}
function api(path,method,body){
  const h={'Content-Type':'application/json'};if(ACC.tok)h.Authorization='Bearer '+ACC.tok;
  return fetch(HUB+path,{method:method||'GET',headers:h,body:body?JSON.stringify(body):undefined})
    .then(r=>r.json().then(j=>{if(r.status===401&&j&&j.error==='sign_in')signOut(true);return j;}))
    .catch(()=>({ok:false,error:'offline'}));}
function mergeUnlocks(){
  for(const it of ACC.unl){const m=/^part-(\w+)-(\d)$/.exec(it);if(m&&SHOP.own[m[1]]&&!SHOP.own[m[1]].includes(+m[2]))SHOP.own[m[1]].push(+m[2]);}}
function signOut(quiet){ACC={tok:'',name:'',unl:[]};saveAcc();TOK.bal=null;TOK.err='signin';
  if(typeof VK!=='undefined'&&!ownsVeh(VK))setVehicle('jeep');
  if(!quiet)acMsg('Signed out');if(typeof renderMenu==='function'&&$('start'))renderMenu();}
function tokText(){if(!ACC.tok)return 'Sign in to get 1000 free tokens every week';
  if(TOK.bal===null)return 'Tokens offline';
  const ms=Math.max(0,TOK.next-Date.now()),d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000);
  return TOK.bal+' tokens  ·  +1000 in '+(d?d+'d ':'')+h+'h';}
function tokRefresh(cb){
  if(!ACC.tok){TOK.bal=null;TOK.err='signin';cb&&cb();return;}
  api('mh-wallet').then(r=>{
    if(r&&r.ok){TOK.bal=r.balance;TOK.next=r.next;TOK.items=r.items||{};TOK.err='';ACC.unl=r.unlocks||[];saveAcc();mergeUnlocks();saveShop();
      if(r.granted)msg('+'+r.granted+' tokens this week',3);}
    else TOK.err=(r&&r.error)||'offline';
    cb&&cb();
  });
}
function tokSpend(item,done){
  if(!ACC.tok){$('gStats').textContent='Sign in from the main menu to use tokens';return;}
  if(TOK.busy||TOK.bal===null){$('gStats').textContent='Token server unreachable';return;}
  TOK.busy=true;$('gStats').textContent='Spending tokens...';
  api('mh-wallet','POST',{item}).then(r=>{
    TOK.busy=false;
    if(r&&r.ok){TOK.bal=r.balance;if(r.kept&&!ACC.unl.includes(item)){ACC.unl.push(item);saveAcc();}done();renderGarage();return;}
    if(r&&typeof r.balance==='number')TOK.bal=r.balance;
    renderGarage();
    $('gStats').textContent={not_enough_tokens:'Not enough tokens',slow_down:'One second, then try again',offline:'Token server unreachable',sign_in:'Sign in again from the main menu'}[r&&r.error]||'Not spent ('+((r&&r.error)||'error')+')';
  });
}
function applyRig(){
  const L=SHOP.eq.lift,w=VEH.wr;T=VEH.T;A=VEH.A;WR=[w,w+.05,w+.11][L];MUP=[0,.12,.24][L]+(WR-w);CGH=VEH.cgh+MUP*.9;CLIMB=WR*1.2+[0,.06,.12][L];
  POWER=VEH.power*(SHOP.eq.engine?1.35:1);INTAKE=(SHOP.eq.snorkel?1.5:.75)+MUP;MUDT=SHOP.eq.tires===1;PADDLE=SHOP.eq.tires===2;
  LOCK=!!SHOP.eq.lockers;SLIDE=!!SHOP.eq.sliders;GUARD=!!SHOP.eq.guard;SHOCK=!!SHOP.eq.shocks;CHAINS=!!SHOP.eq.chains;if(SLIDE)CLIMB+=.15;
  if(typeof buildModel==='function')buildModel();
}

// =====================================================================
// terrain: smooth value noise hills that get rougher the farther you go, plus rocks
// =====================================================================
function hh(ix,iz,s){let h=Math.imul(ix|0,374761393)^Math.imul(iz|0,668265263)^Math.imul(s|0,1442695041);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function vn(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);
  const a=hh(ix,iz,s),b=hh(ix+1,iz,s),c=hh(ix,iz+1,s),d=hh(ix+1,iz+1,s);return(a+(b-a)*ux+(c-a)*uz+(a-b-c+d)*ux*uz)*2-1;}
// hill climb mountain: a ramp that keeps steepening, a shallow bowl that keeps you near the line, and bumps on top
function climbRamp(z){if(z<40)return 0;const u=z-40;return .09*u+u*u/5200;}
// canyon ledges: the ground is cut into flat shelves with short steep risers between them
function terrace(h,st){const t=h/st,fl=Math.floor(t);let u=clamp((t-fl-.55)/.45,0,1);u=u*u*(3-2*u);return st*(fl+u);}
function ridge(v){const a=1-Math.abs(v);return a*a;}
function climbH(x,z){const r=Math.hypot(x,z),k=Math.min(1.6,.35+Math.max(0,z)/700),f=Math.min(1,r/60),ff=f*f*(3-2*f);
  const base=climbRamp(z)+Math.min(30,.0016*x*x)*(z>0?1:.4);
  if(LAND==='canyon')return terrace(base+(5*vn(x/70,z/70,2)+1.8*vn(x/24,z/24,3))*k*ff,1.6)+.25*vn(x/9,z/9,4)*ff;
  if(LAND==='dunes')return base+(7*ridge(vn(x/45,z/32,52))+2.5*vn(x/80,z/80,53))*k*ff;
  if(LAND==='forest')return base+(4*vn(x/70,z/70,2)+1.6*vn(x/24,z/24,3)+.6*vn(x/8.5,z/8.5,4))*k*ff;
  return base+(6*vn(x/70,z/70,2)+2.4*vn(x/24,z/24,3)+.8*vn(x/8.5,z/8.5,4))*k*ff;}
function baseH(x,z){if(CLIMBT)return climbH(x,z);const r=Math.hypot(x,z),k=Math.min(1.8,.4+r/600),f=Math.min(1,r/75),ff=f*f*(3-2*f);
  if(LAND==='forest')return(16*vn(x/170,z/170,71)+8*vn(x/60,z/60,72)*k+2.5*vn(x/20,z/20,73)*k+.7*vn(x/8,z/8,74)*Math.min(1,k))*ff;
  if(LAND==='canyon')return terrace((34*vn(x/220,z/220,61)+14*vn(x/80,z/80,62)*k+3*vn(x/25,z/25,63)*k)*ff,1.6)+.25*vn(x/9,z/9,64)*ff;
  if(LAND==='dunes')return(20*ridge(vn(x/130,z/170,51))+7*ridge(vn(x/55,z/70,52))*k+4*vn(x/200,z/200,53))*ff;
  return(26*vn(x/180,z/180,1)+11*vn(x/66,z/66,2)*k+3.4*vn(x/24,z/24,3)*k+.9*vn(x/8.5,z/8.5,4)*Math.min(1,k))*ff;}
let WXPICK='clear',WX='clear';const WXR=.28;
try{const o=JSON.parse(localStorage.getItem('mobbyhill-opts')||'null');if(o&&(o.wx==='random'||WXS[o.wx]))WXPICK=o.wx;}catch(e){}
function rollWeather(){WX=WXPICK==='random'?WXFIT[LAND][Math.floor(Math.random()*WXFIT[LAND].length)]:WXPICK;G.gust=0;G.gustT=0;G.gustTo=0;}
// the ground under the wheels once weather is applied. rain raises the creeks and muddies wet dirt, snow covers bare dirt
function surfNow(x,z){const sf=surfAt(x,z);
  if(WX==='rain'&&hasWater()&&Math.hypot(x,z)>=DRYR){if(sf.k===3)return{k:3,d:sf.d+WXR};const m=wetM(x,z),c=carve(m);if(c>.001)return{k:3,d:c-.12+WXR};if(sf.k===0&&m>.22)return{k:2,d:0};}
  if(WX==='snow'&&sf.k===0&&(LAND==='mountain'||LAND==='forest')&&Math.hypot(x,z)>=DRYR)return{k:5,d:0};
  return sf;}
function waterNow(x,z){return waterY(x,z)+(WX==='rain'?WXR:0);}
function hasWater(){return!CLIMBT&&(LAND==='mountain'||LAND==='forest');}
function snowLine(){return CLIMBT?180:22;}
// wet ground: one noise field makes ponds and fords, with a ring of mud around them. another makes soft sand washes
const DRYR=110;
// wet ground only collects where the land is fairly flat, so ponds and mud sit in the low flats and not on hillsides
function coarseH(x,z){return 26*vn(x/180,z/180,1)+11*vn(x/66,z/66,2);}
function wetM(x,z){const sl=(Math.abs(coarseH(x+3,z)-coarseH(x-3,z))+Math.abs(coarseH(x,z+3)-coarseH(x,z-3)))/12;
  return vn(x/130,z/130,21)*.75+vn(x/40,z/40,23)*.25-sl*2.5+.12;}
function carve(m){return clamp((m-.4)*3,0,1.2);}
function surfAt(x,z){ // k 0 dirt, 1 sand, 2 mud, 3 water, 4 slickrock, 5 snow. d is water depth in meters
  const near=Math.hypot(x,z)<DRYR;
  if(LAND==='canyon')return!near&&vn(x/120,z/120,65)>.3?{k:1,d:0}:{k:4,d:0};
  if(LAND==='dunes')return near||vn(x/90,z/90,55)>.45?{k:0,d:0}:{k:1,d:0};
  if(near)return{k:0,d:0};
  if(LAND==='mountain'&&baseH(x,z)>snowLine())return{k:5,d:0};
  if(CLIMBT){if(LAND==='forest')return vn(x/120,z/120,75)>.3?{k:2,d:0}:{k:0,d:0};return vn(x/160,z/160,22)>.42?{k:1,d:0}:{k:0,d:0};}
  const m=wetM(x,z),c=carve(m);
  if(c>.12)return{k:3,d:c-.12};
  if(m>(LAND==='forest'?.15:.3))return{k:2,d:0};
  if(LAND==='mountain'&&vn(x/160,z/160,22)>.35)return{k:1,d:0};
  return{k:0,d:0};
}
const SURF=['Dirt','Soft sand','Mud','Water','Slickrock','Snow'];
const RC=15,ROCKS=new Map();
function rockCell(ci,cj){const key=ci*100003+cj;let r=ROCKS.get(key);if(r!==undefined)return r;
  r=null;const cx=(ci+.5)*RC,cz=(cj+.5)*RC,d0=Math.hypot(cx,cz);
  const rp={mountain:1,forest:.5,canyon:1.5,dunes:.08}[LAND];
  if(d0>70&&hh(ci,cj,7)<Math.min(CLIMBT?.2:.5,.14+d0/2500)*rp){const rad=.8+hh(ci,cj,8)*1.5,x=ci*RC+rad+hh(ci,cj,9)*(RC-2*rad),z=cj*RC+rad+hh(ci,cj,10)*(RC-2*rad);
    const sk=surfAt(x,z).k;if(sk===0||sk===4)r={x,z,r:rad,h:Math.min(rad*.75,.25+hh(ci,cj,11)*1.05),s:hh(ci,cj,12)*6.28,b:baseH(x,z)};}
  if(ROCKS.size>20000)ROCKS.clear();ROCKS.set(key,r);return r;}
function rockH(x,z){const k=rockCell(Math.floor(x/RC),Math.floor(z/RC));if(!k)return 0;const dx=x-k.x,dz=z-k.z,d2=(dx*dx+dz*dz)/(k.r*k.r);if(d2>=1)return 0;const t=1-d2;return k.h*t*Math.sqrt(t);}
// scenery: cactus, dead trees and brush, placed by the same kind of cell hash as the rocks. it is only for looks
// types: 0 cactus, 1 dead tree, 2 brush, 3 pine (solid), 4 sapling (solid, a brush guard flattens it), 5 rock spire (solid)
// each landscape has its own mix. the cell size sets how thick it grows
let SC=26;const DECOR=new Map();
const DMIX={mountain:[[.22,3],[.32,1],[.5,2]],forest:[[.42,3],[.62,4],[.75,2]],canyon:[[.1,5],[.32,2],[.38,1]],dunes:[[.07,0],[.18,2]]};
function nearLine(x,z){
  if(isRescue()){if(Math.hypot(x,z)<16)return true;for(const h of HIK)if(Math.hypot(h.x-x,h.z-z)<10)return true;return false;}
  if(isRecovery()){if(Math.hypot(x,z)<16)return true;for(const j of JOBS)if(Math.hypot(j.x-x,j.z-z)<12)return true;return false;}
  if(CLIMBT){if(Math.abs(x-12*Math.sin(z/130))<5.5)return true;const i=Math.round(z/80)-1;if(i<0)return false;const f=flagPos(i);return Math.hypot(f.x-x,f.z-z)<9;}
  // keep a lane open on the straight line between flags so the trail flows, and trees crowd its edges
  const i=Math.floor(z/105);const A0=i<=0?{x:0,z:0}:flagPos(i-1),B0=flagPos(Math.max(0,i));
  const dx=B0.x-A0.x,dz=B0.z-A0.z,L2=dx*dx+dz*dz||1,t=clamp(((x-A0.x)*dx+(z-A0.z)*dz)/L2,0,1);
  if(Math.hypot(A0.x+dx*t-x,A0.z+dz*t-z)<4.5)return true;
  const j=Math.round(z/105)-1;if(j<0)return false;const f=flagPos(j);return Math.hypot(f.x-x,f.z-z)<9;}
function decorCell(ci,cj){const key=ci*100003+cj;let d=DECOR.get(key);if(d!==undefined)return d;d=null;
  const r=hh(ci,cj,31),mix=DMIX[LAND];let t=-1;for(const m of mix)if(r<m[0]){t=m[1];break;}
  if(t>=0){const x=(ci+.15+hh(ci,cj,32)*.7)*SC,z=(cj+.15+hh(ci,cj,33)*.7)*SC,sk=surfAt(x,z).k;
    const solid=t>=3;
    if(Math.hypot(x,z)>30&&sk!==2&&sk!==3&&!rockCell(Math.floor(x/RC),Math.floor(z/RC))&&!(solid&&nearLine(x,z))){
      const hgt=t===3?6+hh(ci,cj,34)*5:t===4?2+hh(ci,cj,34)*1.2:t===5?5+hh(ci,cj,34)*5:2.2+hh(ci,cj,34)*2.2;
      d={key,x,z,y:baseH(x,z),t,h:hgt,a:hh(ci,cj,35)*6.28,solid,r:t===3?.45:t===4?.2:t===5?1:0};}}
  if(DECOR.size>20000)DECOR.clear();DECOR.set(key,d);return d;}
// fallen logs in the forest. they are part of the ground, so the wheels climb over them
const LC=17,LOGS=new Map();
function logCell(ci,cj){const key=ci*100003+cj;let l=LOGS.get(key);if(l!==undefined)return l;l=null;
  if(LAND==='forest'&&hh(ci,cj,81)<.32){const L=2+hh(ci,cj,82)*1.5,rad=.16+hh(ci,cj,83)*.14,x=(ci+.25+hh(ci,cj,84)*.5)*LC,z=(cj+.25+hh(ci,cj,85)*.5)*LC;
    if(Math.hypot(x,z)>40&&surfAt(x,z).k!==3)l={x,z,L,rad,a:hh(ci,cj,86)*6.28};}
  if(LOGS.size>20000)LOGS.clear();LOGS.set(key,l);return l;}
function logH(x,z){if(LAND!=='forest')return 0;const l=logCell(Math.floor(x/LC),Math.floor(z/LC));if(!l)return 0;
  const ux=Math.cos(l.a),uz=Math.sin(l.a),dx=x-l.x,dz=z-l.z,t=clamp(dx*ux+dz*uz,-l.L,l.L),px=dx-ux*t,pz=dz-uz*t,d=Math.hypot(px,pz),w=l.rad*1.6;
  if(d>=w)return 0;return 2*l.rad*Math.sqrt(1-(d/w)*(d/w));}
// coins: spinning pickups worth cash, scattered off the straight line so they cost time to grab
const CC=30,COINS=new Map();
function coinCell(ci,cj){const key=ci*100003+cj;let c=COINS.get(key);if(c!==undefined)return c;c=null;
  if(hh(ci,cj,41)<.45){const x=(ci+.1+hh(ci,cj,42)*.8)*CC,z=(cj+.1+hh(ci,cj,43)*.8)*CC;
    if(Math.hypot(x,z)>50&&surfAt(x,z).k!==3)c={x,z,y:heightAt(x,z)+1.1,key};}
  if(COINS.size>20000)COINS.clear();COINS.set(key,c);return c;}
function heightAt(x,z){const b=baseH(x,z)+rockH(x,z)+logH(x,z);if(!hasWater()||Math.hypot(x,z)<DRYR)return b;return b-carve(wetM(x,z));}
function waterY(x,z){return baseH(x,z)-.12;}
function flagPos(i){if(CLIMBT){const z=80*(i+1),x=12*Math.sin(z/130);return{x,z,y:heightAt(x,z)};}const z=105*(i+1),x=60*Math.sin(z/240)+30*Math.sin(z/91+1.3);return{x,z,y:Math.max(heightAt(x,z),surfAt(x,z).k===3?waterY(x,z):-1e9)};}

// =====================================================================
// state
// =====================================================================
const K={};
const G={alive:true,gear:'N',gas:false,brake:false,throttle:0,wheelDeg:0,wheelHeld:false,centering:false,delta:0,
  lean:0,leanBtn:0,leanFB:0,leanBtnFB:0,tiltOn:false,tiltRaw:0,tiltZero:0,tiltFB:0,tiltFBZero:0,tiltHave:false,surf:0,depth:0,blockMsgT:0,
  cam:'driver',look:0,snd:true,started:false,
  x:0,z:0,y:0,vy:0,yaw:0,v:0,vh:0,roll:0,pitch:0,rollRate:0,pitchRate:0,yawRate:0,air:false,
  lR:0,lRv:0,sR:0,lP:0,lPv:0,sP:0,phiG:0,thG:0,yG:0,gwr:0,gwp:0,latF:0,aLong:0,
  perks:{turbo:false,sticky:false},gust:0,gustT:0,gustTo:0,tow:null,winching:false,winchP:0,load:0,loadT:0,s:0,coins:0,stuntCash:0,got:new Set(),twoT:0,whT:0,whS:0,airPitch:0,airRoll:0,stuntUntil:0,dist:0,flags:0,next:0,flips:0,fuel:1,outT:0,alt:0,maxAlt:0,altT:0,rec:[],recT:0,endWhy:'',runT0:null,runT:0,flagT:0,splits:[],ended:false,sentKey:'',spin:0,susp:[0,0,0,0],slide:false,spinOut:false,airT:0,
  msgUntil:0,shake:0,crashT:0,crashWhy:'',warnT:0,wreck:null,camP:null,orbit:0,best:{dist:0,flags:0}};
// best run on this phone for each mode: flags then time, or highest point for the climb modes. splits are kept to compare against
const BESTS={};
function bestFor(k){if(!BESTS[k])BESTS[k]={flags:0,t:0,dist:0,alt:0,splits:[]};return BESTS[k];}
try{const b=JSON.parse(localStorage.getItem('mobbyhill-best3')||'null');if(b){for(const k in b)Object.assign(bestFor(k),b[k]);}
  else{const o=JSON.parse(localStorage.getItem('mobbyhill-best2')||'null');if(o&&typeof o.flags==='number')Object.assign(bestFor('trail'),o);}}catch(e){}
G.best=bestFor(comboKey());
function better(f,t,bf,bt){return f>bf||(f===bf&&f>0&&t<bt);}
function runBetter(){const b=G.best;return CLIMBT?G.maxAlt>b.alt+.05:better(G.flags,G.flagT,b.flags,b.t);}
// ghost: the best run's path, sampled five times a second, replayed beside you
const GDT=.2,GHOST={};
function ghostFor(m){if(!(m in GHOST)){GHOST[m]=null;try{GHOST[m]=JSON.parse(localStorage.getItem('mobbyhill-ghost-'+m)||'null');}catch(e){}}return GHOST[m];}
function saveBest(){
  let ch=false;const b=G.best;
  if(runBetter()){
    if(CLIMBT){b.alt=G.maxAlt;b.t=G.altT;}else{b.flags=G.flags;b.t=G.flagT;}
    b.splits=G.splits.slice();ch=true;
    const ck=comboKey();GHOST[ck]={s:G.rec.slice()};try{localStorage.setItem('mobbyhill-ghost-'+ck,JSON.stringify(GHOST[ck]));}catch(e){}
  }
  if(G.dist>b.dist){b.dist=G.dist;ch=true;}
  if(ch)try{localStorage.setItem('mobbyhill-best3',JSON.stringify(BESTS));}catch(e){}
}
function fmtAlt(a){return a.toFixed(1)+' m';}
function runText(){return CLIMBT?'Climbed '+fmtAlt(G.maxAlt):G.flags?fmtRun(G.flags,G.flagT):'No flags yet';}
function bestText(b){b=b||G.best;return CLIMBT?(b.alt?fmtAlt(b.alt):'none yet'):(b.flags?fmtRun(b.flags,b.t):'none yet');}
// damage mode. hits add damage that stays until you pay for repairs in the garage
function dmgK(){return OPT.damage?SHOP.dmg:0;}
function hurt(a){if(!OPT.damage||!G.alive||a<=0)return;SHOP.dmg=Math.min(1,SHOP.dmg+a);saveShop();if(a>.03)msg('Damage '+Math.round(SHOP.dmg*100)+'%',1.6,true);}
function fmtT(t){t=Math.max(0,t);const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1);}
function fmtRun(f,t){return f+(isRescue()?' rescued in ':isRecovery()?(f===1?' job in ':' jobs in '):f===1?' flag in ':' flags in ')+fmtT(t);}
// one number for the score hub: more flags always wins, then less time. flags*100000 + (99999 - tenths of a second)
function packScore(f,t){return f*100000+(99999-Math.min(99999,Math.round(t*10)));}
function unpackScore(n){const f=Math.floor(n/100000),t=(99999-n%100000)/10;return{f,t};}

function sampleGround(){
  const s=Math.sin(G.yaw),c=Math.cos(G.yaw);
  // FL FR RL RR, body x is right, body z is forward
  return[heightAt(G.x-c*T+s*A,G.z+s*T+c*A),heightAt(G.x+c*T+s*A,G.z-s*T+c*A),heightAt(G.x-c*T-s*A,G.z+s*T-c*A),heightAt(G.x+c*T-s*A,G.z-s*T-c*A)];
}
function fit(h){return{phi:Math.atan2((h[1]+h[3])-(h[0]+h[2]),4*T),th:Math.atan2((h[0]+h[1])-(h[2]+h[3]),4*A),y:(h[0]+h[1]+h[2]+h[3])/4,tw:(h[0]-h[1]-h[2]+h[3])/4};}

function resetRig(full){
  if(full){G.x=0;G.z=0;G.yaw=0;G.dist=0;G.flags=0;G.next=0;G.flips=0;G.runT0=null;G.runT=0;G.flagT=0;G.splits=[];G.ended=false;G.sentKey='';G.fuel=1;G.outT=0;G.alt=0;G.maxAlt=0;G.altT=0;G.rec=[];G.recT=0;G.endWhy='';G.surf=0;G.depth=0;G.coins=0;G.stuntCash=0;G.got=new Set();BIRD.x=null;TRK.L.length=0;TRK.R.length=0;TRK.d=0;DUST.length=0;G.load=0;G.loadT=0;G.perks={turbo:false,sticky:false};if(G.started&&(INV.turbo||INV.sticky)){G.perks={turbo:INV.turbo,sticky:INV.sticky};INV.turbo=false;INV.sticky=false;saveInv();}}
  const h=sampleGround(),f=fit(h);
  G.y=f.y;G.yG=f.y;G.phiG=f.phi;G.thG=f.th;G.roll=f.phi;G.pitch=f.th;G.vy=0;G.v=0;G.vh=0;
  G.rollRate=G.pitchRate=G.yawRate=0;G.air=false;G.lR=G.lRv=G.sR=G.lP=G.lPv=G.sP=0;G.gwr=G.gwp=0;
  G.twoT=0;G.whT=0;
  G.alive=true;G.wreck=null;G.gear='N';G.throttle=0;G.wheelDeg=0;G.look=0;G.camP=null;G.latF=0;G.aLong=0;
  if(isRescue()){if(full){makeHikers();crumbReset();}LT=3.1;trailerReset();}
  if(isRecovery()){if(full){makeJobs();G.tow=null;}else if(G.tow){if(G.tow.job&&G.tow.kind!=='flat'){G.tow.job.st='free';G.tow.job.x=TRL.x;G.tow.job.z=TRL.z;G.tow=null;}else trailerReset();}}
  $('card').classList.remove('on');
}

// =====================================================================
// tipping model. the rig pivots about one pair of wheels when the moment from gravity
// plus the turning or braking push on the center of gravity wins over the restoring moment
// =====================================================================
function liftAcc(side,lift,base,half,off,h,Fu,Fw,k2){
  const ang=base-side*lift,c=Math.cos(ang),s=Math.sin(ang),ru=off-side*half,wu=ru*c-h*s,ww=ru*s+h*c;
  const tau=wu*Fw-ww*Fu;return -side*tau/(wu*wu+ww*ww+k2);
}
function updLift(ax,base,half,off,h,Fu,Fw,k2,jolt,dt){
  let L=G['l'+ax],Lv=G['l'+ax+'v'],s=G['s'+ax];
  if(L<=0){
    L=0;Lv=0;const ap=liftAcc(1,0,base,half,off,h,Fu,Fw,k2),am=liftAcc(-1,0,base,half,off,h,Fu,Fw,k2);
    if(ap>.02){s=1;Lv=ap*dt;}else if(am>.02){s=-1;Lv=am*dt;}else s=0;
    // a sharp change in the ground under the wheels throws the body off one side
    if(Math.abs(jolt)>.7){const js=jolt>0?-1:1,jv=(Math.abs(jolt)-.7)*.55;if(js===s||s===0){s=js;Lv=Math.max(Lv,jv);}}
    L+=Lv*dt;
  }else{
    const a=liftAcc(s,L,base,half,off,h,Fu,Fw,k2)-Lv*.8;Lv+=a*dt;L+=Lv*dt;
    if(L<=0){if(Lv<-1.1){thump(Math.min(1,-Lv/4));G.shake=Math.max(G.shake,.12);hurt(SLIDE?.003:.008);}L=0;Lv=0;s=0;}
  }
  G['l'+ax]=L;G['l'+ax+'v']=Lv;G['s'+ax]=s;
}

// stunts pay cash: air time, flips and rolls you land, riding on two wheels, wheelies
function stunt(t,cash){if(cash<=0)return;SHOP.bank+=cash;G.stuntCash+=cash;saveShop();const e=$('stunt');e.textContent=t+'  +$'+cash;e.classList.add('on');G.stuntUntil=now()+1.7;tone(880,.14,'triangle',.07,1320);}
const DUST=[],TRK={L:[],R:[],d:0,x:0,z:0};
function treeBlock(){
  const dv=Math.sign(G.v);if(!dv)return null;
  const s=Math.sin(G.yaw),c=Math.cos(G.yaw),bz=dv*(A+.85);
  for(const bx of[-T,0,T]){
    const px=G.x+c*bx+s*bz,pz=G.z-s*bx+c*bz,ci=Math.floor(px/SC),cj=Math.floor(pz/SC);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const d=decorCell(ci+i,cj+j);if(!d||!d.solid||G.got.has('t'+d.key))continue;
      const dx=d.x-px,dz=d.z-pz;if(dx*dx+dz*dz>(d.r+.15)*(d.r+.15))continue;if((dx*s+dz*c)*dv<-.3)continue;return d;}
  }
  return null;
}
// search and rescue. six hikers per landscape at fixed spots, a trailer on the hitch, two teammates following your track
const HIK=[],TRL={x:0,z:0,y:0,yaw:0,pitch:0,roll:0},CRUMB=[];let LT=3.1;
const TEAMC=['rgba(42,98,176,.95)','rgba(63,138,63,.95)'],GAPS=[10.5,18];
function makeHikers(){HIK.length=0;if(!isRescue())return;const li=Object.keys(LANDS).indexOf(LAND);
  for(let i=0;i<6;i++){let best=null;for(let k=0;k<24&&!best;k++){const a=hh(i,k,91+li)*6.283,d=95+i*48+hh(i,k,97)*20,x=Math.sin(a)*d,z=Math.cos(a)*d;
    const sk=surfAt(x,z).k;if(sk!==2&&sk!==3)best={x,z,st:0,ph:hh(i,k,99)*6};}
    if(best)HIK.push(best);}}
function targetPos(){
  if(isRecovery())return jobTarget();
  if(!isRescue())return flagPos(G.next);
  const base={x:0,z:0,y:heightAt(0,0),base:true};
  if(G.load>=3)return base;
  let n=null,nd=1e9;for(const h of HIK)if(h.st===0){const d=Math.hypot(h.x-G.x,h.z-G.z);if(d<nd){nd=d;n=h;}}
  if(!n)return base;return{x:n.x,z:n.z,y:heightAt(n.x,n.z)};}
function hitchXZ(){const s=Math.sin(G.yaw),c=Math.cos(G.yaw);return[G.x-s*VEH.hitch,G.z-c*VEH.hitch];}
function trailerReset(){TRL.rf=0;const h=hitchXZ();TRL.x=h[0]-Math.sin(G.yaw)*LT;TRL.z=h[1]-Math.cos(G.yaw)*LT;TRL.yaw=G.yaw;trailerGround();}
function trailerGround(){const h=hitchXZ(),s=Math.sin(TRL.yaw),c=Math.cos(TRL.yaw),hl=Math.max(heightAt(TRL.x-c*.92,TRL.z+s*.92),heightAt(TRL.x-c*.92+s*.5,TRL.z+s*.92+c*.5)),hr=Math.max(heightAt(TRL.x+c*.92,TRL.z-s*.92),heightAt(TRL.x+c*.92+s*.5,TRL.z-s*.92+c*.5));
  TRL.y=(hl+hr)/2;TRL.roll=Math.atan2(hr-hl,1.84);const hy=G.air?G.y:G.yG;TRL.pitch=Math.atan2(hy+.2-TRL.y,LT);}
function trailerStep(){
  const h=hitchXZ();let dx=TRL.x-h[0],dz=TRL.z-h[1],d=Math.hypot(dx,dz)||1;TRL.x=h[0]+dx/d*LT;TRL.z=h[1]+dz/d*LT;
  TRL.yaw=Math.atan2(h[0]-TRL.x,h[1]-TRL.z);
  const rel=normA(TRL.yaw-G.yaw);
  if(Math.abs(rel)>1.35){TRL.yaw=G.yaw+Math.sign(rel)*1.35;TRL.x=h[0]-Math.sin(TRL.yaw)*LT;TRL.z=h[1]-Math.cos(TRL.yaw)*LT;
    if(G.v<0){G.v*=.9;G.vh=G.v*Math.cos(G.thG);}
    if(G.v<0&&now()>G.blockMsgT){G.blockMsgT=now()+3;msg('Jackknifed. Pull forward to straighten out',2,true);}}
  trailerGround();
  // the trailer only goes over when it stays past the tip point, so a single ledge edge does not throw it
  TRL.rf=(TRL.rf||0)+(TRL.roll-(TRL.rf||0))*.05;
  if(Math.abs(TRL.rf)>.8&&G.alive&&(isRescue()||(G.tow&&G.tow.kind==='flat')))crash('Trailer rolled','roll');
}
function crumbReset(){CRUMB.length=0;G.s=0;const s=Math.sin(G.yaw),c=Math.cos(G.yaw);
  for(let k=-80;k<=0;k++){const d=k*.5,x=G.x+s*d,z=G.z+c*d;CRUMB.push({s:d,x,y:heightAt(x,z),z,yaw:G.yaw,p:0,r:0});}}
function crumbStep(){
  if(G.v<=0||G.air)return;const last=CRUMB[CRUMB.length-1],P=bodyPose(),d=Math.hypot(P.O[0]-last.x,P.O[2]-last.z);
  if(d<.5)return;G.s=last.s+d;CRUMB.push({s:G.s,x:P.O[0],y:P.O[1],z:P.O[2],yaw:G.yaw,p:G.pitch,r:G.roll});if(CRUMB.length>220)CRUMB.shift();}
function crumbAt(s){if(!CRUMB.length)crumbReset(); /* PURPLE EDIT: trail can be empty on the first frame */
  let i=CRUMB.length-1;while(i>0&&CRUMB[i-1].s>s)i--;const b=CRUMB[i],a=CRUMB[Math.max(0,i-1)];
  const u=b.s===a.s?0:clamp((s-a.s)/(b.s-a.s),0,1),L=(p,q)=>p+(q-p)*u,LA=(p,q)=>p+normA(q-p)*u;
  return{O:[L(a.x,b.x),L(a.y,b.y),L(a.z,b.z)],B:basis(LA(a.yaw,b.yaw),LA(a.p,b.p),LA(a.r,b.r))};}
function rescueStep(dt){
  if(!G.alive||G.ended)return;
  crumbStep();trailerStep();if(!G.alive)return;
  const sp=Math.abs(G.v),atBase=Math.hypot(G.x,G.z)<11;
  let near=null;for(const h of HIK)if(h.st===0&&Math.hypot(h.x-G.x,h.z-G.z)<8)near=h;
  if(atBase&&G.load>0&&sp<1.5){G.loadT+=dt;if(G.loadT>1.5){
      for(const h of HIK)if(h.st===1)h.st=2;const n=G.load,earn=60*n;G.flags+=n;G.load=0;G.loadT=0;G.flagT=G.runT;G.splits.push(G.runT);
      SHOP.bank+=earn;saveShop();if(MODES[MODE].fuel){G.fuel=1;G.outT=0;}chime();
      msg('Dropped off '+n+'. '+G.flags+' of '+HIK.length+' rescued  +$'+earn+(MODES[MODE].fuel?'  tank full':''),3);saveBest();
      if(G.flags>=HIK.length)endRun('All hikers rescued');}}
  else if(near&&sp<1.5){if(G.load>=3){if(now()>G.blockMsgT){G.blockMsgT=now()+4;msg('Trailer full. Take them to base',2,true);}}
    else{G.loadT+=dt;if(G.loadT>1.5){near.st=1;G.load++;G.loadT=0;chime();msg('Hiker aboard. '+G.load+' of 3 seats',2);}}}
  else G.loadT=0;
  if(near&&sp>=1.5&&G.load<3&&now()>G.blockMsgT){G.blockMsgT=now()+3;msg('Stop next to the hiker to load them',1.6);}
}
// off road recovery. five wrecks per landscape at fixed spots. stuck ones get yanked with the rope, flipped ones get winched upright,
// burned ones go on the flatbed, which only the pickup can pull. the pickup also tows on its wheel lift instead of a long rope
const JOBS=[],JTYPES=['stuck','flipped','stuck','burned','flipped'],WRECKM=[[],[]];
function makeWrecks(){const sv=[MUP,WR,A,T,VK,MODEL.slice()];MUP=0;
  WR=.42;A=1.2;T=.78;MODEL.length=0;buildJeep();WRECKM[0]=MODEL.slice();
  WR=.45;A=1.62;T=.82;MODEL.length=0;VK='x';buildPickup();WRECKM[1]=MODEL.slice();
  [MUP,WR,A,T,VK]=sv;MODEL.length=0;MODEL.push(...sv[5]);}
function makeJobs(){JOBS.length=0;if(!isRecovery())return;const li=Object.keys(LANDS).indexOf(LAND);
  for(let i=0;i<5;i++){let best=null;for(let k=0;k<24&&!best;k++){const a=hh(i,k,131+li)*6.283,d=100+i*55+hh(i,k,137)*25,x=Math.sin(a)*d,z=Math.cos(a)*d;
    const sk=surfAt(x,z).k;if(sk!==3)best={i,x,z,yaw:hh(i,k,139)*6.283,type:JTYPES[i],st:'open',prog:0,hooked:false,pd:0,m:i%2,roll:JTYPES[i]==='flipped'?Math.PI:0};}
    if(best)JOBS.push(best);}}
function towPull(){if(!isRecovery()||!G.tow)return 1;const k=G.tow.kind;return k==='lift'?.9:k==='rope'?.78:G.tow.job?.8:.93;}
function jobTarget(){
  const base={x:0,z:0,y:heightAt(0,0),base:true};
  if(G.tow&&G.tow.job)return base;
  let n=null,nd=1e9;for(const j of JOBS)if(j.st==='open'||j.st==='free'){const d=Math.hypot(j.x-G.x,j.z-G.z);if(d<nd){nd=d;n=j;}}
  if(!n)return base;
  if(n.type==='burned'&&VK==='pickup'&&!(G.tow&&G.tow.kind==='flat'))return base;
  return{x:n.x,z:n.z,y:heightAt(n.x,n.z)};}
function rigFront(){const s=Math.sin(G.yaw),c=Math.cos(G.yaw),f=A+.9;return[G.x+s*f,G.z+c*f];}
function attachTow(j){const kind=VK==='pickup'?'lift':'rope';if(kind==='lift')hiss();clank();G.tow={kind,job:j};j.st='towing';j.hooked=false;LT=(kind==='lift'?1.3:6)+2;
  TRL.x=j.x;TRL.z=j.z;TRL.rf=0;trailerStep();msg(kind==='lift'?'On the wheel lift. Tow it to the yard':'On the tow rope. Drag it to the yard',2.5);}
function jobsLeft(){return JOBS.some(j=>j.st==='open'||j.st==='free'||j.st==='towing');}
function recoveryStep(dt){
  G.winching=false;
  if(!G.alive||G.ended)return;
  if(G.tow){trailerStep();if(!G.alive)return;}
  const sp=Math.abs(G.v),atBase=Math.hypot(G.x,G.z)<11,tj=G.tow&&G.tow.job,say=(t,sec,bad)=>{if(now()>G.blockMsgT){G.blockMsgT=now()+(sec||2.5);msg(t,sec||2.5,bad);}};
  const winchT=(SHOP.eq.winch?2:3.5)*(VK==='sxs'?1.4:1);
  if(atBase&&tj&&sp<1.5){G.loadT+=dt;if(G.loadT>1.5){
      tj.st='done';G.flags++;G.flagT=G.runT;G.splits.push(G.runT);const earn=150+{stuck:0,flipped:100,burned:200}[tj.type];SHOP.bank+=earn;saveShop();
      if(G.tow.kind==='lift')hiss();clank();
      if(G.tow.kind==='flat')G.tow.job=null;else G.tow=null;G.loadT=0;if(MODES[MODE].fuel){G.fuel=1;G.outT=0;}chime();
      msg('Wreck in the yard. '+G.flags+' of '+JOBS.length+' cleared  +$'+earn+(MODES[MODE].fuel?'  tank full':''),3);saveBest();
      if(!jobsLeft())endRun(G.flags===JOBS.length?'All jobs cleared':'Every job you can do is done');}
    return;}
  if(atBase&&!G.tow&&VK==='pickup'&&sp<1.5&&JOBS.some(j=>j.type==='burned'&&j.st==='open')){G.loadT+=dt;if(G.loadT>1){G.loadT=0;G.tow={kind:'flat',job:null};LT=4.4;trailerReset();chime();msg('Flatbed hitched. Go get the burned one',2.5);clank();setTimeout(clank,180);}return;}
  if(tj){G.loadT=0;return;}
  let j=null,jd=1e9;for(const q of JOBS)if(q.st==='open'||q.st==='free'){const d=Math.hypot(q.x-G.x,q.z-G.z);if(d<jd){jd=d;j=q;}}
  if(!j||jd>13){G.loadT=0;return;}
  const flat=G.tow&&G.tow.kind==='flat';
  if(j.type==='burned'&&!flat){
    if(VK!=='pickup'){j.st='skip';msg('Burned out with no wheels. Too heavy for the '+VEH.s+'. Only the pickup can haul the flatbed. Job skipped',4,true);if(!jobsLeft())endRun(G.flags?'Every job you can do is done':'No jobs this rig can do');return;}
    say('Burned out with no wheels. Go hitch the flatbed at the yard',3,true);return;}
  if(flat||j.type==='flipped'&&j.st==='open'){
    // winch: stay parked and the cable does the work
    if(sp>.5){if(jd<13)say(flat?'Stop and winch it onto the flatbed':'Stop and winch it back onto its wheels',2);return;}
    j.prog=Math.min(1,j.prog+dt/winchT);G.winching=true;G.winchP=j.prog;if(j.type==='flipped'&&!flat)j.roll=Math.PI*(1-j.prog);
    if(now()>G.blockMsgT){G.blockMsgT=now()+.4;msg((flat?'Winching onto the flatbed ':'Winching it over ')+Math.round(j.prog*100)+'%',.5);}
    if(j.prog>=1){j.prog=0;j.roll=0;chime();
      if(flat){G.tow.job=j;j.st='towing';msg('Loaded on the flatbed. Take it to the yard',2.5);clank();}
      else{j.st='free';thump(.5);msg('Back on its wheels',2);attachTow(j);}}
    return;}
  if(j.st==='free'){if(sp<1.5&&jd<9)attachTow(j);return;}
  // stuck: hook the kinetic rope, then hit it. the rope goes tight at its length and the speed you hit it with decides what happens
  const h=hitchXZ(),d=Math.hypot(h[0]-j.x,h[1]-j.z),RL=8,snap=(SHOP.eq.rope?14:10.5)+(VK==='pickup'?2:0);
  if(!j.hooked){if(jd<9&&sp<1.5){j.hooked=true;j.pd=d;msg('Yank rope hooked. Pull away and hit it',2.5);clank();}else if(jd<11)say('Stop next to it to hook the rope',2);return;}
  if(d>RL){const rate=(d-j.pd)/dt;
    if(j.pd<=RL){
      if(rate>snap){ropeSnap();j.hooked=false;hurt(.05);G.v*=.5;thump(.8);G.shake=.4;msg('Rope snapped. Ease off and hook it again',2.5,true);j.pd=d;return;}
      if(rate>2.2){twang(1);G.v*=.35;thump(.7);G.shake=.35;j.st='free';j.yaw=Math.atan2(h[0]-j.x,h[1]-j.z);msg('Yanked free',2);attachTow(j);return;}
      if(now()>G.blockMsgT)twang(.4);say('Not enough. Back up and hit it harder',2,true);}
    const ux=(h[0]-j.x)/d,uz=(h[1]-j.z)/d;G.x-=ux*(d-RL);G.z-=uz*(d-RL);G.v=0;G.vh=0;
    j.pd=RL;return;}
  j.pd=d;
}
function wreckPose(j){const gy=heightAt(j.x,j.z),r=j.roll||0,sink=j.type==='stuck'&&j.st==='open'?.28:0;
  return{O:[j.x,gy-sink+(j.m?2:2)*(1-Math.cos(r))/2,j.z],B:basis(j.yaw,0,r)};}
function drawWreck(p,P,j,wheels){const lines=WRECKM[j.m],burned=j.type==='burned';
  for(let i=0;i<lines.length;i++){if(burned&&hh(i,j.i,151)<.35)continue;const[a,b]=lines[i];segW(p,bw(P,a[0],a[1],a[2]),bw(P,b[0],b[1],b[2]));}
  if(!wheels||burned)return;const wa=j.m?1.62:1.2,wt=j.m?.82:.78,wr=j.m?.45:.42;
  for(const sx of[-1,1])for(const sz of[-1,1]){let pv=null;for(let k=0;k<=10;k++){const a=k/10*6.283,q=bw(P,sx*wt,wr+Math.sin(a)*wr,sz*wa+Math.cos(a)*wr);if(pv)segW(p,pv,q);pv=q;}}}
function drawRecovery(pw,pbn,pb,pr,pm){
  if(!isRecovery())return;const t=now(),blink=Math.floor(t*3)%2;
  for(const j of JOBS){if(j.st==='towing'||j.st==='skip')continue;
    if(j.st==='done'){const k=JOBS.indexOf(j),P={O:[-8+k*4.2,heightAt(-8+k*4.2,-11),-11],B:basis(0,0,0)};drawWreck(j.type==='burned'?pbn:pw,P,j,true);continue;}
    if(Math.hypot(j.x-CAM.x,j.z-CAM.z)>600)continue;const P=wreckPose(j),gy=heightAt(j.x,j.z);
    drawWreck(j.type==='burned'?pbn:pw,P,j,true);
    if(blink){segW(pr,[j.x,gy+2.4,j.z],[j.x,gy+22,j.z]);segW(pr,[j.x-.6,gy+2.6,j.z],[j.x+.6,gy+2.6,j.z]);}
    if(j.type==='stuck'&&j.st==='open'){let pv=null;for(let k=0;k<=12;k++){const a=k/12*6.283,q=[j.x+Math.cos(a)*3.2,gy+.05,j.z+Math.sin(a)*3.6];if(pv)segW(pm,pv,q);pv=q;}}
    if(j.type==='burned'){let pv=[j.x,gy+1.6,j.z];for(let k=1;k<=10;k++){const q=[j.x+Math.sin(t*1.1+k*.8)*(.2+k*.15),gy+1.6+k*1.3,j.z+Math.cos(t+k*.7)*(.2+k*.1)];segW(pbn,pv,q);pv=q;}}
    if(j.hooked){const h=hitchXZ(),hy=(G.air?G.y:G.yG)+.55;segW(pr,[h[0],hy,h[1]],[j.x,gy+.6,j.z]);}
    if(j.prog>0&&!j.hooked){const f=rigFront(),fy=(G.air?G.y:G.yG)+.6;segW(pr,[f[0],fy,f[1]],[j.x,gy+.8,j.z]);}}
  // the yard: a ring to park in and an orange flag
  let prev=null;for(let k=0;k<=24;k++){const a=k/24*6.283,x=Math.cos(a)*11,z=Math.sin(a)*11,q=[x,heightAt(x,z)+.08,z];if(prev)segW(pb,prev,q);prev=q;}
  const by=heightAt(6,-6);segW(pr,[6,by,-6],[6,by+7,-6]);segW(pr,[6,by+7,-6],[8.2,by+6.3,-5.8]);segW(pr,[8.2,by+6.3,-5.8],[6,by+5.6,-6]);
  if(!G.tow)return;const tw=G.tow,PR=bodyPose(),hp=bw(PR,0,.55,-VEH.hitch);
  if(tw.kind==='flat'){const P={O:[TRL.x,TRL.y,TRL.z],B:basis(TRL.yaw,TRL.pitch,TRL.roll)},f=(x,y,z)=>bw(P,x,y,z);
    for(const y of[.75,.85]){segW(pr,f(-1.05,y,-2.6),f(1.05,y,-2.6));segW(pr,f(1.05,y,-2.6),f(1.05,y,2.4));segW(pr,f(1.05,y,2.4),f(-1.05,y,2.4));segW(pr,f(-1.05,y,2.4),f(-1.05,y,-2.6));}
    for(let z=-2;z<=2;z+=1)segW(pr,f(-1.05,.75,z),f(1.05,.75,z));
    segW(pr,f(-.8,.75,-2.6),f(-.8,.1,-3.4));segW(pr,f(.8,.75,-2.6),f(.8,.1,-3.4));
    segW(pr,f(-.4,.75,2.4),f(0,.6,LT));segW(pr,f(.4,.75,2.4),f(0,.6,LT));segW(pr,f(0,.6,LT),hp);
    for(const sx of[-1,1])for(const wz of[-.55,.45]){let pv=null;for(let k=0;k<=10;k++){const a=k/10*6.283+G.spin*.8,q=f(sx*1.12,.34+Math.sin(a)*.34,wz+Math.cos(a)*.34);if(pv)segW(pr,pv,q);pv=q;}}
    if(tw.job){const j=tw.job,PB=basis(TRL.yaw,TRL.pitch,TRL.roll),Q={O:bw(P,0,.8,-.1),B:PB};drawWreck(j.type==='burned'?pbn:pw,Q,j,true);}
    return;}
  const j=tw.job,fw=[Math.sin(TRL.yaw),Math.cos(TRL.yaw)],wl=j.m?1.62:1.2,hf=heightAt(TRL.x+fw[0]*wl,TRL.z+fw[1]*wl),hb=heightAt(TRL.x-fw[0]*wl,TRL.z-fw[1]*wl);
  const lift=tw.kind==='lift'?.35:0,P={O:[TRL.x,(hf+hb)/2+lift*.5,TRL.z],B:basis(TRL.yaw,Math.atan2(hf-hb+lift,wl*2),TRL.roll*.6)};
  drawWreck(j.type==='burned'?pbn:pw,P,j,true);const fr=bw(P,0,.6,(j.m?2.3:1.95));
  if(tw.kind==='rope'){const mid=[(hp[0]+fr[0])/2,(hp[1]+fr[1])/2-.4,(hp[2]+fr[2])/2];segW(pr,hp,mid);segW(pr,mid,fr);}
  else{segW(pr,hp,fr);const fl=bw(P,-.6,.55,(j.m?2.3:1.95)),frr=bw(P,.6,.55,(j.m?2.3:1.95));segW(pr,fl,frr);}
}
function rockBlock(){
  const dv=Math.sign(G.v);if(!dv)return null;
  const s=Math.sin(G.yaw),c=Math.cos(G.yaw);
  for(const bx of[-T,T]){
    const bz=dv*(A+WR*.5),px=G.x+c*bx+s*bz,pz=G.z-s*bx+c*bz;
    const k=rockCell(Math.floor(px/RC),Math.floor(pz/RC));if(!k||k.h<=CLIMB)continue;
    const dx=k.x-px,dz=k.z-pz;if(dx*dx+dz*dz>(k.r*.8)*(k.r*.8))continue;
    if((dx*s+dz*c)*dv<=0)continue;
    return k;
  }
  return null;
}
const SPL=[];
function splash(sp){if(sp<1.5)return;SPL.push({x:G.x,z:G.z,t:now(),k:Math.min(1,sp/10)});if(SPL.length>8)SPL.shift();noise(.35,.12+.2*Math.min(1,sp/10),2200);}
function groundStep(dt,gas,brk){
  const h=sampleGround(),f=fit(h);
  const gwr=(f.phi-G.phiG)/dt,gwp=(f.th-G.thG)/dt;
  const joltR=clamp(G.gwr-gwr,-20,20),joltP=clamp(G.gwp-gwp,-20,20);
  G.gwr+=(clamp(gwr,-20,20)-G.gwr)*Math.min(1,dt*25);G.gwp+=(clamp(gwp,-20,20)-G.gwp)*Math.min(1,dt*25);
  G.phiG=f.phi;G.thG=f.th;
  const tw=clamp(f.tw,-.3,.3);G.susp=[tw,-tw,-tw,tw];

  // drive. four wheel drive, gas works in whichever gear is picked, idle creep in D or R
  const dir=G.gear==='D'?1:G.gear==='R'?-1:0,v0=G.v;
  const wheelsDown=!(G.lP>.12&&G.lR>.12);
  // tire grip caps both drive and braking. fewer wheels on the ground means less grip
  // ground type changes grip and drag. mud tires help on all of it
  const sf=surfNow(G.x,G.z),sk=sf.k;
  if(sk!==G.surf){G.surf=sk;if(sk)msg(sk===3?'Water crossing '+sf.d.toFixed(1)+' m deep':SURF[sk],1.8);if(sk===3&&Math.abs(G.v)>3)splash(Math.abs(G.v));}
  G.depth=sf.d;
  const grip=[1,PADDLE?.98:MUDT?.92:.8,MUDT?.85:PADDLE?.6:.55,MUDT?.85:.68,1.12,CHAINS?.95:MUDT?.62:.5][sk]*(G.perks.sticky?1.15:1)*(WX==='rain'?[.82,1.05,1,1,.8,1][sk]:1);
  const drag=[0,PADDLE?.2:MUDT?.5:1.1,MUDT?.9:2.4,.6+sf.d*2.6,0,CHAINS?.5:.9][sk]+(sk===3?.025*G.v*G.v*sf.d:0);
  if(sk===3&&sf.d>INTAKE)return crash('Engine flooded','none');
  const fmax=MU*GR*Math.cos(G.thG)*(G.lR>.05||G.lP>.05?.42:1)*grip;
  let a=-GR*Math.sin(G.thG);G.spinOut=false;
  if(dir&&wheelsDown){
    const vmax=(dir>0?VEH.vmax:7)*(1-.3*dmgK()),sp=dir*G.v,dry=MODES[MODE].fuel&&G.fuel<=0;
    let want=dry?0:G.throttle*7.8*POWER*(isRescue()?.88-.03*G.load:towPull())*(G.perks.turbo?1.2:1)*(1-.5*dmgK())*clamp(1-sp/vmax,0,1);if(!dry&&!brk&&sp<1.2&&G.throttle<.1)want=Math.max(want,1.1);
    const fdrive=fmax*(LOCK&&sk!==3?1.15:1);if(want>fdrive){G.spinOut=G.throttle>.5;want=fdrive;}
    a+=dir*want;
  }
  let v=G.v+a*dt;
  const res=.45+.0032*v*v+(brk?fmax*.97:0)+(dir===0?.4:0)+drag;
  if(Math.abs(v)>res*dt)v-=Math.sign(v)*res*dt;else v=0;
  G.v=v;G.aLong+=((v-v0)/dt-G.aLong)*Math.min(1,dt*12);

  // steering, with a grip limit so hard turns slide instead of turning tighter
  G.delta=G.wheelDeg/540*34*DEG/(1+Math.pow(Math.abs(G.v)/18,2)*.6)+dmgK()*.1*SHOP.pull;
  let w=G.v*Math.tan(G.delta)/(2*A);
  const latMax=MU*GR*Math.cos(G.phiG)*grip;G.slide=false;
  if(Math.abs(G.v*w)>latMax){w=Math.sign(w)*latMax/Math.max(.1,Math.abs(G.v));G.slide=Math.abs(G.v)>4;}
  if(G.lR>.03||G.lP>.06)w*=.6;
  G.yawRate=w;G.yaw+=w*dt;G.latF=-G.v*w+(G.gust||0);

  G.vh=G.v*Math.cos(G.thG);
  const x0=G.x,z0=G.z;
  G.x+=Math.sin(G.yaw)*G.vh*dt;G.z+=Math.cos(G.yaw)*G.vh*dt;
  // boulders taller than the tires can climb stop the rig. a hard hit throws it over the nose
  const rk=rockBlock();
  if(rk){G.x=x0;G.z=z0;const hit=Math.abs(G.v);
    if(hit>12)return crash('Hit a boulder','pitch');
    if(hit>2){thump(Math.min(1,hit/8));G.shake=Math.max(G.shake,.25);hurt(hit*.012*(SLIDE?.4:1));}
    G.v=-G.v*.15;G.vh=G.v*Math.cos(G.thG);
    if(now()>G.blockMsgT){G.blockMsgT=now()+5;msg('Too tall to climb. '+(SHOP.eq.lift<2?'A lift kit climbs higher':'Go around'),2.5,true);}
  }
  // trees. saplings fold under a brush guard, everything else stops the rig
  const tr=rk?null:treeBlock();
  if(tr){
    if(tr.t===4&&GUARD){G.got.add('t'+tr.key);G.v*=.8;G.vh=G.v*Math.cos(G.thG);thump(.3);msg('Flattened a sapling',1.2);}
    else{G.x=x0;G.z=z0;const hit=Math.abs(G.v);
      if(hit>(GUARD?16:11))return crash('Hit a '+(tr.t===5?'rock spire':'tree'),'pitch');
      if(hit>2){thump(Math.min(1,hit/8));G.shake=Math.max(G.shake,.25);hurt(hit*.012*(GUARD?.3:1));}
      G.v=-G.v*.15;G.vh=G.v*Math.cos(G.thG);
      if(now()>G.blockMsgT){G.blockMsgT=now()+5;msg(tr.t===4?'Sapling in the way. A brush guard pushes through':'Go around',2.5,true);}}
  }
  G.dist+=Math.hypot(G.x-x0,G.z-z0);

  // tipping on both axes. leaning forward or back moves the center of gravity along the rig
  const d=G.lean*LEANMAX;
  const fr=effF();
  updLift('R',G.phiG,T,d,CGH,fr.ru,fr.rw,.45,joltR,dt);
  updLift('P',G.thG,A,CGZ+G.leanFB*FBMAX,CGH,fr.pu,fr.pw,1.1,joltP*.6,dt);
  if(G.lR>.1)G.twoT+=dt;else if(G.lR===0){if(G.twoT>1)stunt('Two wheels '+G.twoT.toFixed(1)+'s',Math.round(G.twoT*25));G.twoT=0;}
  if(G.lP>.1){G.whT+=dt;G.whS=G.sP;}else if(G.lP===0){if(G.whT>.8)stunt((G.whS===-1?'Wheelie ':'Nose stand ')+G.whT.toFixed(1)+'s',Math.round(G.whT*30));G.whT=0;}
  const r0=G.roll,p0=G.pitch;
  G.roll=G.phiG-G.sR*G.lR;G.pitch=G.thG-G.sP*G.lP;
  G.rollRate+=((G.roll-r0)/dt-G.rollRate)*Math.min(1,dt*20);G.pitchRate+=((G.pitch-p0)/dt-G.pitchRate)*Math.min(1,dt*20);

  // vertical. the body follows the ground up and leaves it when the ground falls away faster than gravity
  const gRate=clamp((f.y-G.yG)/dt,-40,16);G.yG=f.y;
  G.vy-=GR*dt;G.y+=G.vy*dt;
  // the suspension soaks up part of each rise and the wheels droop to stay on the ground, so the rig floats less over crests
  const droop=.16+MUP*.4+(SHOCK?.12:0);
  if(G.y<=f.y){G.y=f.y;G.vy=Math.max(G.vy,gRate>0?gRate*(SHOCK?.6:.72):gRate);}
  else if(G.y-f.y>droop){
    G.air=true;G.airT=0;G.airPitch=0;G.airRoll=0;G.twoT=0;G.whT=0;
    G.rollRate=clamp(G.gwr*.6-G.sR*Math.max(0,G.lRv),-1.2,1.2);G.pitchRate=clamp(G.gwp*.6-G.sP*Math.max(0,G.lPv),-1.5,1.5);
    G.lR=G.lRv=G.sR=G.lP=G.lPv=G.sP=0;
  }

  if(Math.abs(G.roll)>1.15)return crash('Rolled it','roll');
  if(Math.abs(G.pitch)>1.3)return crash(G.pitch>0?'Flipped over backward':'Flipped over the nose','pitch');
}

function airStep(dt,gas,brk){
  G.airT+=dt;
  G.vy-=GR*dt;G.y+=G.vy*dt;
  G.x+=Math.sin(G.yaw)*G.vh*dt;G.z+=Math.cos(G.yaw)*G.vh*dt;G.dist+=Math.abs(G.vh)*dt;
  G.yaw+=G.yawRate*dt;G.yawRate*=Math.pow(.6,dt);
  G.pitchRate+=(-G.leanFB*2.2+(gas?.8:0)-(brk?.8:0))*dt;G.rollRate-=G.lean*1.6*dt;
  G.roll+=G.rollRate*dt;G.pitch+=G.pitchRate*dt;G.airPitch+=G.pitchRate*dt;G.airRoll+=G.rollRate*dt;
  G.susp=[-.12,-.12,-.12,-.12];
  const h=sampleGround(),f=fit(h);
  if(G.y<=f.y){
    const sw=surfNow(G.x,G.z);if(sw.k===3)splash(-G.vy+Math.abs(G.vh)*.3);
    const vin=-(G.vy*Math.cos(f.th)-G.vh*Math.sin(f.th));
    G.v=G.vh*Math.cos(f.th)+G.vy*Math.sin(f.th);
    const dphi=normA(G.roll-f.phi),dth=normA(G.pitch-f.th);
    G.air=false;G.y=f.y;G.yG=f.y;G.vy=G.v*Math.sin(f.th);G.phiG=f.phi;G.thG=f.th;G.gwr=G.gwp=0;
    if(Math.abs(dphi)>1.05||Math.abs(dth)>1.15){G.roll=normA(G.roll);G.pitch=normA(G.pitch);
      return crash(Math.abs(dth)>Math.abs(dphi)?(dth<0?'Landed on the nose':'Landed on the tail'):'Landed on its side',Math.abs(dth)>Math.abs(dphi)?'pitch':'roll');}
    if(vin>(SHOCK?16:12.5)&&G.airT>.25)return crash('Landed too hard','pitch');
    if(vin>3.5){thump(Math.min(1,vin/10));G.shake=Math.max(G.shake,Math.min(.5,vin*.04));hurt((vin-4)*.03*(SHOCK?.5:1));}
    G.lR=G.lP=G.lRv=G.lPv=0;G.sR=G.sP=0;
    if(Math.abs(dphi)>.03){G.sR=dphi>0?-1:1;G.lR=Math.abs(dphi);G.lRv=clamp(-G.sR*G.rollRate*.4-vin*.12,-1.5,1.2);}
    if(Math.abs(dth)>.03){G.sP=dth>0?-1:1;G.lP=Math.abs(dth);G.lPv=clamp(-G.sP*G.pitchRate*.4-vin*.15,-1.5,1.2);}
    G.roll=f.phi-G.sR*G.lR;G.pitch=f.th-G.sP*G.lP;
    const fl=Math.floor((Math.abs(G.airPitch)+1.2)/6.283),rl=Math.floor((Math.abs(G.airRoll)+1.2)/6.283);
    if(fl)stunt((G.airPitch>0?'Backflip':'Frontflip')+(fl>1?' x'+fl:''),150*fl);
    else if(rl)stunt('Barrel roll'+(rl>1?' x'+rl:''),150*rl);
    else if(G.airT>.8)stunt('Air '+G.airT.toFixed(1)+'s',Math.round(G.airT*20));
  }
}

function crash(why,axis){
  G.alive=false;G.crashT=now();G.crashWhy=why;G.throttle=0;
  const big=Math.abs(axis==='roll'?G.rollRate:G.pitchRate)>2.6;
  G.wreck={tr:axis==='roll'?Math.sign(G.roll||1)*(big?Math.PI:Math.PI/2):G.roll*.3,tp:axis==='pitch'?Math.sign(G.pitch||1)*Math.PI:0,vy:0};
  if(axis==='pitch'&&Math.abs(G.roll)>.6)G.wreck.tr=Math.sign(G.roll)*Math.PI/2;
  if(why!=='Engine flooded')hurt(.2);crashSnd();G.shake=.6;msg(why,3,true);saveBest();
  setTimeout(()=>{if(!G.alive)showCard();},1700);
}
function wreckStep(dt){
  const w=G.wreck;if(!w)return;
  G.rollRate+=((w.tr-G.roll)*3.2-G.rollRate)*Math.min(1,dt*4);G.pitchRate+=((w.tp-G.pitch)*3.2-G.pitchRate)*Math.min(1,dt*4);
  G.roll+=G.rollRate*dt;G.pitch+=G.pitchRate*dt;
  G.vh*=Math.pow(.15,dt);G.v=G.vh;G.x+=Math.sin(G.yaw)*G.vh*dt;G.z+=Math.cos(G.yaw)*G.vh*dt;G.yaw+=G.yawRate*dt;G.yawRate*=Math.pow(.2,dt);
  G.lR=G.lP=0;
}
function showCard(){
  $('cardT').textContent=G.ended?(G.endWhy||'Run over'):G.crashWhy;
  $('cardS').textContent=runText();
  $('cardD').innerHTML='';
  const pk=[G.perks.turbo?'Turbo':'',G.perks.sticky?'Sticky tires':''].filter(Boolean).join(' and ');
  const lines=[playName()+'  ·  Distance '+fmtD(G.dist)+(G.flips?'  ·  Flips '+G.flips:''),'Best here: '+bestText()].concat(G.coins||G.stuntCash?['Coins '+G.coins+'  ·  Stunt cash $'+G.stuntCash]:[]).concat(pk?['Perks this run: '+pk]:[]);
  lines.forEach((t,i)=>{if(i)$('cardD').appendChild(document.createElement('br'));$('cardD').appendChild(document.createTextNode(t));});
  $('cFlip').style.display=G.ended?'none':'';
  const key=runKey(),ok=canPost();$('bSubmit').disabled=!ok||G.sentKey===key||!window.Scores;
  $('subMsg').textContent=!window.Scores?'Score hub unreachable':!ok?(CLIMBT?'Climb at least 1 m to post a score':'Reach a flag to post a score'):G.sentKey===key?'Posted':'';
  $('card').classList.add('on');
}
function endRun(why){if(G.ended)return;G.ended=true;G.endWhy=why||'Run over';G.gear='N';saveBest();if(why)msg(why,3,true);showCard();}
function canPost(){return CLIMBT?G.maxAlt>=1:G.flags>0;}
function runKey(){return CLIMBT?'a'+Math.round(G.maxAlt*10):G.flags+':'+G.flagT;}
// one number per run for the score hub. flag modes pack flags*100000 + (99999 - tenths of a second). climb modes post tenths of a meter
function runScore(){return CLIMBT?Math.max(1,Math.round(G.maxAlt*10)):packScore(G.flags,G.flagT);}
function runMs(){return Math.max(1000,Math.round((CLIMBT?G.altT:G.flagT)*1000));}
function boardText(n){if(CLIMBT)return fmtAlt(n/10);const u=unpackScore(n);return fmtRun(u.f,u.t);}
function submitScore(){
  if(!window.Scores||!canPost())return;
  const tag=window.Scores.cleanTag($('tagIn').value);if(!tag.trim()){$('subMsg').textContent='Type a three letter tag';return;}
  try{localStorage.setItem('mobbyhill-tag',tag.trim());}catch(e){}
  const key=runKey();$('bSubmit').disabled=true;$('subMsg').textContent='Posting...';
  window.Scores.submit({game:slugNow(),tag,score:runScore(),duration:runMs()}).then(r=>{
    if(r&&r.ok){G.sentKey=key;$('subMsg').textContent='Posted. Rank #'+r.rank;G.myId=r.entry&&r.entry.id;}
    else{$('bSubmit').disabled=false;$('subMsg').textContent={slow_down:'Wait ten seconds and try again',tag_rejected:'Pick a different tag',offline:'Score hub unreachable'}[r&&r.error]||'Not posted ('+((r&&r.error)||'error')+')';}
  });
}
function iconEl(k){const d=document.createElement("div");d.className="ic";d.innerHTML='<svg viewBox="0 0 32 32">'+(ICONS[k]||"")+"</svg>";return d;}
function openGarage(){G.garageDirty=false;renderGarage();$('garage').classList.add('on');tokRefresh(renderGarage);}
function renderGarage(){
  $('bank').textContent='$'+SHOP.bank+' cash';
  $('tokLine').textContent=tokText();
  const box=$('parts');box.replaceChildren();
  const sec=t=>{const d=document.createElement('div');d.className='sec';d.textContent=t;box.appendChild(d);};
  sec('PERKS · TOKENS');
  PERKS.forEach(pk=>{
    const price=TOK.items[pk.k],d=document.createElement('div');d.className='part';
    const n=document.createElement('div');n.className='pn';
    n.textContent=pk.n+(pk.k==='fuelcan'&&INV.fuelcan?'  ·  have '+INV.fuelcan:'')+((pk.k==='turbo'&&INV.turbo)||(pk.k==='sticky'&&INV.sticky)?'  ·  ready for next run':'');
    const nd=document.createElement('div');nd.className='pd';nd.textContent=pk.d;
    const info=document.createElement('div');info.className='pi';
    const b=document.createElement('button');b.className='opt'+(price==null||TOK.bal===null||TOK.bal<price?' lock':'');b.style.width='100%';
    const armed=(pk.k==='turbo'&&INV.turbo)||(pk.k==='sticky'&&INV.sticky),noDmg=pk.k==='repair'&&SHOP.dmg<.005;
    b.textContent=armed?'Ready':noDmg?'Nothing to fix':price==null?'Tokens offline':'Buy  '+price+' tokens';
    b.addEventListener('click',()=>{if(armed||noDmg||price==null)return;tokSpend(pk.k,()=>{
      if(pk.k==='fuelcan')INV.fuelcan++;else if(pk.k==='repair')SHOP.dmg=Math.max(0,SHOP.dmg-.5);else INV[pk.k]=true;
      saveInv();saveShop();});});
    const row=document.createElement('div');row.className='opts';row.appendChild(b);info.append(n,nd,row);d.append(iconEl(pk.k),info);box.appendChild(d);
  });
  sec('PARTS · CASH OR TOKENS');
  PARTS.forEach(p=>{
    const d=document.createElement('div');d.className='part';
    const n=document.createElement('div');n.className='pn';n.textContent=p.name;
    const nd=document.createElement('div');nd.className='pd';nd.textContent=p.note;
    const bf=document.createElement('div');bf.className='bf';bf.textContent='Best in '+p.best;
    const row=document.createElement('div');row.className='opts';row.style.flexWrap='wrap';
    p.opts.forEach((o,i)=>{
      const owned=SHOP.own[p.k].includes(i),eq=SHOP.eq[p.k]===i,b=document.createElement('button');
      const tk=TOK.items['part-'+p.k+'-'+i];
      b.className='opt'+(eq?' eq':'')+(!owned&&SHOP.bank<o.c&&!(TOK.bal!==null&&tk!=null&&TOK.bal>=tk)?' lock':'');
      b.textContent=(eq?'✓ ':'')+o.n+(owned?'':'  $'+o.c+(tk!=null?' or '+tk+' tk':''));
      const equip=()=>{if(SHOP.eq[p.k]!==i){SHOP.eq[p.k]=i;G.garageDirty=true;}saveShop();applyRig();renderGarage();};
      b.addEventListener('click',()=>{
        if(owned)return equip();
        // cash first. if the cash is short, tokens pay through the server
        if(SHOP.bank>=o.c){SHOP.bank-=o.c;SHOP.own[p.k].push(i);return equip();}
        if(tk!=null&&TOK.bal!==null&&TOK.bal>=tk)return tokSpend('part-'+p.k+'-'+i,()=>{SHOP.own[p.k].push(i);equip();});
        $('gStats').textContent='Need $'+(o.c-SHOP.bank)+' more cash'+(tk!=null&&TOK.bal!==null?' or '+(tk-TOK.bal)+' more tokens':'');
      });
      row.appendChild(b);
    });
    const info=document.createElement('div');info.className='pi';info.append(n,bf,nd,row);d.append(iconEl(p.k),info);box.appendChild(d);
  });
  if(SHOP.dmg>.005){const d=document.createElement('div');d.className='part';
    const n=document.createElement('div');n.className='pn';n.textContent='Repairs';
    const nd=document.createElement('div');nd.className='pd';nd.textContent='Damage '+Math.round(SHOP.dmg*100)+'%. Used in damage mode.';
    const cost=Math.ceil(SHOP.dmg*400),b=document.createElement('button');b.className='opt';b.style.width='100%';
    b.textContent=SHOP.bank>=cost?'Fix it all  $'+cost:'Fix what $'+SHOP.bank+' covers';
    b.addEventListener('click',()=>{const c=Math.ceil(SHOP.dmg*400);if(SHOP.bank>=c){SHOP.bank-=c;SHOP.dmg=0;}else{SHOP.dmg=Math.max(0,SHOP.dmg-SHOP.bank/400);SHOP.bank=0;}SHOP.pull=Math.random()<.5?-1:1;saveShop();renderGarage();});
    const row=document.createElement('div');row.className='opts';row.appendChild(b);const info=document.createElement('div');info.className='pi';info.append(n,nd,row);d.append(iconEl('repair'),info);box.appendChild(d);}
  $('gStats').innerHTML='';
  ['Tips over at '+Math.round(Math.atan2(T,CGH)/DEG)+'° side slope','Climbs rocks up to '+CLIMB.toFixed(2)+' m','Wades water up to '+INTAKE.toFixed(2)+' m','Lands drops up to '+(SHOCK?16:12.5)+' m/s'].forEach((t,i)=>{if(i)$('gStats').appendChild(document.createElement('br'));$('gStats').appendChild(document.createTextNode(t));});
}
function closeGarage(){$('garage').classList.remove('on');G.garageDirty=false;renderMenu();}
function openBoard(){
  $('board').classList.add('on');const box=$('boardList');box.replaceChildren();
  $('boardTitle').textContent=playName();
  $('boardLoc').textContent='Best on this phone: '+bestText();
  const empty=t=>{const d=document.createElement('div');d.className='empty';d.textContent=t;box.replaceChildren(d);};
  if(!window.Scores)return empty('Score hub unreachable');
  empty('Loading...');
  window.Scores.board(slugNow(),20).then(r=>{
    if(!r||!r.ok)return empty('Score hub unreachable');if(!r.board.length)return empty('No runs posted yet');
    box.replaceChildren();
    r.board.forEach(e=>{const row=document.createElement('div');row.className='br'+(e.id===G.myId?' me':'');
      const a=document.createElement('span');a.className='n';a.textContent=e.rank;
      const b=document.createElement('span');b.className='g';b.textContent=e.tag;
      const c=document.createElement('span');c.className='s';c.textContent=boardText(e.score);
      row.append(a,b,c);box.appendChild(row);});
  });
}
function flipBack(){if(G.ended)return;const x=G.x,z=G.z,y=G.yaw;G.flips++;hurt(.03);resetRig(false);G.x=x;G.z=z;G.yaw=y;resetRig(false);msg('Back on four wheels',2);}
function newRun(){resetRig(true);msg('Shift to D and hold Gas',3);}

function step(dt){
  const gas=(G.gas||K.gas)&&G.alive&&!G.ended,brk=G.brake||K.brake||G.ended;
  if(K.left)G.wheelDeg-=420*dt;if(K.right)G.wheelDeg+=420*dt;
  if(G.centering&&!G.wheelHeld){G.wheelDeg*=Math.pow(.002,dt);if(Math.abs(G.wheelDeg)<1){G.wheelDeg=0;G.centering=false;}}
  if(!G.wheelHeld&&!K.left&&!K.right&&Math.abs(G.v)>3&&!G.air)G.wheelDeg-=G.wheelDeg*Math.min(1,dt*.6*Math.abs(G.v)/10);
  G.wheelDeg=clamp(G.wheelDeg,-540,540);
  let tgt=G.leanBtn+(K.leanR?1:0)-(K.leanL?1:0);
  if(!tgt&&G.tiltOn&&G.tiltHave)tgt=clamp((G.tiltRaw-G.tiltZero)/25,-1,1);
  G.lean+=(clamp(tgt,-1,1)-G.lean)*Math.min(1,dt*8);
  // dust storm gusts push sideways, which adds to the turning push on the tip gauges
  if(WX==='dust'){G.gustT-=dt;if(G.gustT<=0){G.gustT=1.5+Math.random()*3;G.gustTo=(Math.random()*2-1)*2.6;}G.gust+=(G.gustTo-G.gust)*Math.min(1,dt*1.5);
    if(G.air){G.rollRate+=G.gust*.08*dt;}}else G.gust=0;
  let tfb=G.leanBtnFB+(K.leanF?1:0)-(K.leanB?1:0);
  if(!tfb&&G.tiltOn&&G.tiltHave){const dz=G.tiltFB-G.tiltFBZero;tfb=Math.abs(dz)<3?0:clamp((dz-Math.sign(dz)*3)/18,-1,1);}
  G.leanFB+=(clamp(tfb,-1,1)-G.leanFB)*Math.min(1,dt*8);
  G.throttle=gas?Math.min(1,G.throttle+dt*1.6):Math.max(0,G.throttle-dt*3);
  if(!G.alive)wreckStep(dt);else if(G.air)airStep(dt,gas,brk);else groundStep(dt,gas,brk);
  G.spin+=G.v/WR*dt;
  // the run clock starts the first time the rig moves and stops when the run is over
  if(G.runT0===null&&Math.abs(G.v)>.3&&G.alive)G.runT0=0;
  if(G.runT0!==null&&!G.ended)G.runT+=dt;
  // fuel burns with throttle and soft ground. empty tank means no drive, and the run ends once you roll to a stop
  if(MODES[MODE].fuel&&G.runT0!==null&&G.alive&&!G.ended){
    const tank=SHOP.eq.tank?1.5:1;
    G.fuel=Math.max(0,G.fuel-(.012+G.throttle*.034*(SHOP.eq.engine?1.15:1)+(G.surf?.006:0))/tank*dt);
    if(G.fuel<=0){if(G.outT===0)msg('Out of fuel',2.5,true);G.outT+=dt;if(Math.abs(G.v)<.3&&G.outT>1.5)endRun('Out of fuel');}
  }
  if(G.alive){const y=G.air?G.y:G.yG;G.alt=y;if(CLIMBT&&y>G.maxAlt){G.maxAlt=y;G.altT=G.runT;}}
  if(OPT.damage&&SHOP.dmg>=1&&G.alive&&!G.ended)endRun('Broke down');
  if(G.runT0!==null&&G.alive&&!G.ended&&G.runT>=G.recT&&G.rec.length<27000){
    G.recT+=GDT;const P=bodyPose();const r2=v=>Math.round(v*100)/100;
    G.rec.push(r2(P.O[0]),r2(P.O[1]),r2(P.O[2]),Math.round(G.yaw*1000)/1000,Math.round(G.pitch*1000)/1000,Math.round(G.roll*1000)/1000);
  }
  if(G.alive&&!G.ended){
    for(const ox of[-3.2,3.2])for(const oz of[-3.2,3.2]){const c=coinCell(Math.floor((G.x+ox)/CC),Math.floor((G.z+oz)/CC));
      if(c&&!G.got.has(c.key)&&Math.hypot(c.x-G.x,c.z-G.z)<3.2&&Math.abs(c.y-(G.air?G.y:G.yG))<4){G.got.add(c.key);G.coins++;SHOP.bank+=15;saveShop();tone(1320,.08,'square',.04,1760);msg('Coin  +$15',1);}}
  }
  if(isRescue())rescueStep(dt);
  else if(isRecovery())recoveryStep(dt);
  else if(G.alive){
    const fp=flagPos(G.next);if(Math.hypot(fp.x-G.x,fp.z-G.z)<7){
      G.flags++;G.next++;G.flagT=G.runT;G.splits.push(G.runT);chime();
      const earn=40+10*G.flags;SHOP.bank+=earn;saveShop();
      if(MODES[MODE].fuel){G.fuel=Math.min(1,G.fuel+.3);G.outT=0;}
      const bs=CLIMBT?null:G.best.splits[G.flags-1];let cmp='';if(bs!=null){const d=G.runT-bs;cmp='  '+(d<0?'-':'+')+Math.abs(d).toFixed(1)+'s';}
      msg('Flag '+G.flags+'  '+fmtT(G.runT)+(CLIMBT?'':cmp)+'  +$'+earn+(MODES[MODE].fuel?'  +fuel':''),3,!CLIMBT&&bs!=null&&G.runT>bs);saveBest();
    }
  }
}

// =====================================================================
// rendering. a small 3D wireframe renderer on a 2D canvas
// =====================================================================
const cv=$('view'),ctx=cv.getContext('2d');let W=0,H=0,dpr=1;
function resize(){dpr=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
addEventListener('resize',resize);resize();

function basis(yaw,pitch,roll){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const F=[sy*cp,sp,cy*cp],U1=[-sy*sp,cp,-cy*sp],r0=[cy,0,-sy];
  return{R:[r0[0]*cr+U1[0]*sr,U1[1]*sr,r0[2]*cr+U1[2]*sr],U:[U1[0]*cr-r0[0]*sr,U1[1]*cr,U1[2]*cr-r0[2]*sr],F};
}
function rotAbout(B,axis,ang){ // rotate the other two vectors about one of them
  const c=Math.cos(ang),s=Math.sin(ang);
  if(axis==='U'){const F=B.F,R=B.R;return{U:B.U,F:[F[0]*c+R[0]*s,F[1]*c+R[1]*s,F[2]*c+R[2]*s],R:[R[0]*c-F[0]*s,R[1]*c-F[1]*s,R[2]*c-F[2]*s]};}
  const R=B.R,U=B.U;return{F:B.F,R:[R[0]*c+U[0]*s,R[1]*c+U[1]*s,R[2]*c+U[2]*s],U:[U[0]*c-R[0]*s,U[1]*c-R[1]*s,U[2]*c-R[2]*s]};
}
const CAM={x:0,y:0,z:0,R:[1,0,0],U:[0,1,0],F:[0,0,1],f:300,cx:0,cy:0};
const NEAR=.08;
let PC=[0,0,0];
function toCam(x,y,z){const dx=x-CAM.x,dy=y-CAM.y,dz=z-CAM.z,R=CAM.R,U=CAM.U,F=CAM.F;
  PC=[dx*R[0]+dy*R[1]+dz*R[2],dx*U[0]+dy*U[1]+dz*U[2],dx*F[0]+dy*F[1]+dz*F[2]];return PC;}
function segC(p,ax,ay,az,bx,by,bz){
  if(az<NEAR&&bz<NEAR)return;
  if(az<NEAR){const t=(NEAR-az)/(bz-az);ax+=(bx-ax)*t;ay+=(by-ay)*t;az=NEAR;}
  else if(bz<NEAR){const t=(NEAR-bz)/(az-bz);bx+=(ax-bx)*t;by+=(ay-by)*t;bz=NEAR;}
  const f=CAM.f,sx1=CAM.cx+ax/az*f,sy1=CAM.cy-ay/az*f,sx2=CAM.cx+bx/bz*f,sy2=CAM.cy-by/bz*f;
  const m=W*3;if((sx1<-m&&sx2<-m)||(sx1>W+m&&sx2>W+m)||(sy1<-m&&sy2<-m)||(sy1>H+m&&sy2>H+m))return;
  p.moveTo(sx1,sy1);p.lineTo(sx2,sy2);
}
function segW(p,a,b){const A=toCam(a[0],a[1],a[2]),B=toCam(b[0],b[1],b[2]);segC(p,A[0],A[1],A[2],B[0],B[1],B[2]);}

// grid vertex buffers
function makeGrid(N){const n=(2*N+1)*(2*N+1);return{N,cam:new Float32Array(n*3),wx:new Float32Array(n),wz:new Float32Array(n)};}
const GN=makeGrid(28),GF=makeGrid(26);
function makeSurf(g){const n=(2*g.N+1)*(2*g.N+1);g.sk=new Uint8Array(n);g.wy=new Float32Array(n);}
makeSurf(GN);makeSurf(GF);
// paths: 0 to 3 distance bands, 4 sand, 5 mud, 6 water, 7 snow. slickrock, and sand in the dunes, use the distance bands
let SPATH=[-1,4,5,6,-1,7];
function drawGrid(g,step,ox,oz,rock,inner,paths,bandFn){
  const N=g.N,sx=Math.round(ox/step)*step,sz=Math.round(oz/step)*step,S=2*N+1,cam=g.cam,R=CAM.R,U=CAM.U,F=CAM.F;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const x=sx+(i-N)*step,z=sz+(j-N)*step,n=j*S+i,k=n*3;let y,sk=0;
    if(rock){const sf=surfNow(x,z);sk=sf.k;y=sk===3?waterNow(x,z):heightAt(x,z);}else y=baseH(x,z);
    const dx=x-CAM.x,dy=y-CAM.y,dz=z-CAM.z;
    cam[k]=dx*R[0]+dy*R[1]+dz*R[2];cam[k+1]=dx*U[0]+dy*U[1]+dz*U[2];cam[k+2]=dx*F[0]+dy*F[1]+dz*F[2];
    g.wx[n]=x-ox;g.wz[n]=z-oz;g.wy[n]=y;g.sk[n]=sk;
  }
  const in2=inner*inner,t=now();
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const a=j*S+i;
    for(let dir=0;dir<2;dir++){
      if(dir===0&&i===S-1)continue;if(dir===1&&j===S-1)continue;
      const b=dir===0?a+1:a+S;
      const mx=(g.wx[a]+g.wx[b])/2,mz=(g.wz[a]+g.wz[b])/2,r2=mx*mx+mz*mz;
      if(inner&&r2<in2)continue;
      const ka=a*3,kb=b*3,sa=g.sk[a],sb=g.sk[b];
      const pi=sa===sb&&SPATH[sa]>=0?SPATH[sa]:bandFn(r2);
      segC(paths[pi],cam[ka],cam[ka+1],cam[ka+2],cam[kb],cam[kb+1],cam[kb+2]);
    }
    // texture marks inside each cell: sand gets one slash, mud gets a cross, water gets a moving wave
    if(!rock||i===S-1||j===S-1)continue;
    const sk=g.sk[a];if(!sk||sk>3||SPATH[sk]<0||g.sk[a+1]!==sk||g.sk[a+S]!==sk||g.sk[a+S+1]!==sk)continue;
    const mx=g.wx[a]+step/2,mz=g.wz[a]+step/2;if(mx*mx+mz*mz>3600)continue;
    const ka=a*3,kc=(a+S+1)*3;
    if(sk===1)segC(paths[4],cam[ka],cam[ka+1],cam[ka+2],cam[kc],cam[kc+1],cam[kc+2]);
    else if(sk===2){segC(paths[5],cam[ka],cam[ka+1],cam[ka+2],cam[kc],cam[kc+1],cam[kc+2]);
      const kb=(a+1)*3,kd=(a+S)*3;segC(paths[5],cam[kb],cam[kb+1],cam[kb+2],cam[kd],cam[kd+1],cam[kd+2]);}
    else{const x0=g.wx[a]+ox,z0=g.wz[a]+oz,y0=g.wy[a];let prev=null;
      for(let q=0;q<=4;q++){const xx=x0+step*q/4,zz=z0+step*.5+Math.sin(t*1.6+xx*.9+z0*.3)*.35;const p=[xx,y0+.02,zz];if(prev)segW(paths[6],prev,p);prev=p;}}
  }
}

// static parts of the rig, in body space: x right, y up, z forward, origin on the ground at the middle of the four wheels
const MODEL=[];
function L3(a,b){MODEL.push([[a[0],a[1]+MUP,a[2]],[b[0],b[1]+MUP,b[2]]]);}
function poly3(pts,closed){for(let i=0;i<pts.length-1;i++)L3(pts[i],pts[i+1]);if(closed)L3(pts[pts.length-1],pts[0]);}
function box3(x0,x1,y0,y1,z0,z1){const c=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b])=>L3(c[a],c[b]));}
function buildModel(){MODEL.length=0;({sxs:buildSxs,jeep:buildJeep,suv:buildSuv,pickup:buildPickup})[VK]();}
function buildJeep(){
  // tub
  box3(-.86,.86,.62,1.22,-1.78,.5);
  poly3([[-.86,.92,-1.78],[-.86,.92,.5]]);poly3([[.86,.92,-1.78],[.86,.92,.5]]);
  poly3([[-.86,1.22,-.2],[-.86,.8,-.2]]);poly3([[.86,1.22,-.2],[.86,.8,-.2]]);
  // hood and grille
  poly3([[-.8,1.24,.5],[.8,1.24,.5],[.8,1.17,1.86],[-.8,1.17,1.86]],true);
  poly3([[-.8,1.24,.5],[-.8,.82,.5]]);poly3([[.8,1.24,.5],[.8,.82,.5]]);
  poly3([[-.8,.82,.5],[-.8,.82,1.86],[-.8,1.17,1.86]]);poly3([[.8,.82,.5],[.8,.82,1.86],[.8,1.17,1.86]]);
  poly3([[-.25,1.235,.6],[-.25,1.175,1.8]]);poly3([[.25,1.235,.6],[.25,1.175,1.8]]);
  poly3([[-.66,.7,1.9],[.66,.7,1.9],[.66,1.15,1.9],[-.66,1.15,1.9]],true);
  for(let i=-3;i<=3;i++){const x=i*.11;poly3([[x,.78,1.91],[x,1.08,1.91]]);}
  for(const sx of[-1,1]){const pts=[];for(let k=0;k<10;k++){const a=k/10*Math.PI*2;pts.push([sx*.5+Math.cos(a)*.11,.96+Math.sin(a)*.11,1.92]);}poly3(pts,true);}
  // front fenders, flat
  for(const sx of[-1,1]){poly3([[sx*.8,1.0,.55],[sx*1.0,1.0,.75],[sx*1.0,.98,1.55],[sx*.98,.8,1.95],[sx*.8,.8,1.95]]);}
  // rear flares
  for(const sx of[-1,1]){const pts=[];for(let k=0;k<=8;k++){const a=Math.PI*(k/8);pts.push([sx*.95,WR-MUP+Math.sin(a)*(WR+.2),-A+Math.cos(a)*(WR+.2)]);}poly3(pts);}
  // bumpers
  box3(-.98,.98,.5,.66,1.95,2.06);box3(-.9,.9,.52,.66,-1.9,-1.8);
  // windshield frame, leaned back
  poly3([[-.82,1.24,.48],[.82,1.24,.48],[.82,1.95,.3],[-.82,1.95,.3]],true);
  poly3([[0,1.24,.47],[0,1.95,.3]]);
  // roll bar and side bars
  poly3([[-.78,1.22,-.75],[-.78,1.98,-.75],[.78,1.98,-.75],[.78,1.22,-.75]]);
  poly3([[-.78,1.98,-.75],[-.78,1.22,-1.6]]);poly3([[.78,1.98,-.75],[.78,1.22,-1.6]]);
  poly3([[-.8,1.95,.3],[-.78,1.98,-.75]]);poly3([[.8,1.95,.3],[.78,1.98,-.75]]);
  // dash
  poly3([[-.82,1.22,.46],[.82,1.22,.46]]);poly3([[-.82,1.05,.36],[.82,1.05,.36]]);
  // seats
  for(const sx of[-.4,.4]){box3(sx-.22,sx+.22,.72,.9,-.55,-.05);poly3([[sx-.2,.9,-.55],[sx-.2,1.5,-.65],[sx+.2,1.5,-.65],[sx+.2,.9,-.55]]);}
  // spare tire on the back
  {const p1=[],p2=[];for(let k=0;k<14;k++){const a=k/14*Math.PI*2;p1.push([Math.cos(a)*.38,1.0+Math.sin(a)*.38,-1.84]);p2.push([Math.cos(a)*.38,1.0+Math.sin(a)*.38,-2.06]);}
   poly3(p1,true);poly3(p2,true);for(let k=0;k<14;k+=2)L3(p1[k],p2[k]);}
  if(SHOP.eq.snorkel){poly3([[.84,1.0,1.3],[.9,1.0,1.3],[.9,2.05,.42],[.9,2.05,.6]]);}
}
function buildSxs(){
  // low tub, sloped nose, full roll cage, small cargo box
  box3(-.76,.76,.44,.8,-1.45,.5);
  poly3([[-.7,.96,.5],[.7,.96,.5],[.7,.8,1.55],[-.7,.8,1.55]],true);
  for(const sx of[-1,1]){poly3([[sx*.7,.96,.5],[sx*.7,.6,.5]]);poly3([[sx*.7,.8,1.55],[sx*.7,.55,1.55]]);poly3([[sx*.76,.86,.62],[sx*.9,.86,.8],[sx*.9,.82,1.4],[sx*.76,.7,1.6]]);}
  box3(-.62,.62,.46,.62,1.58,1.7);for(let i=-2;i<=2;i++)poly3([[i*.12,.62,1.56],[i*.12,.85,1.56]]);
  for(const sx of[-1,1]){poly3([[sx*.72,.8,.45],[sx*.66,1.86,-.05],[sx*.66,1.86,-1.05],[sx*.72,.8,-1.18]]);poly3([[sx*.74,1.1,-.3],[sx*.74,1.1,.35]]);}
  poly3([[-.66,1.86,-.05],[.66,1.86,-.05]]);poly3([[-.66,1.86,-1.05],[.66,1.86,-1.05]]);poly3([[-.66,1.86,-.55],[.66,1.86,-.55]]);
  poly3([[-.72,1.04,.44],[.72,1.04,.44]]);
  for(const sx of[-.34,.34]){box3(sx-.2,sx+.2,.6,.74,-.72,-.28);poly3([[sx-.18,.74,-.72],[sx-.18,1.3,-.82],[sx+.18,1.3,-.82],[sx+.18,.74,-.72]]);}
  box3(-.7,.7,.8,1.05,-1.55,-1.12);
  if(SHOP.eq.snorkel){poly3([[.72,.9,.4],[.72,1.95,-.05],[.72,1.95,.1]]);}
}
function buildPickup(){
  // lower body, cab, hood, grille and an open bed
  for(const sx of[-1,1]){poly3([[sx*.9,.62,2.3],[sx*.9,.62,-2.85],[sx*.9,1.18,-2.85],[sx*.9,1.18,2.3]]);}
  poly3([[-.9,.62,2.3],[.9,.62,2.3]]);poly3([[-.9,.62,-2.85],[.9,.62,-2.85]]);
  poly3([[-.86,1.32,.6],[.86,1.32,.6],[.86,1.22,2.25],[-.86,1.22,2.25]],true);
  poly3([[-.25,1.31,.7],[-.25,1.23,2.15]]);poly3([[.25,1.31,.7],[.25,1.23,2.15]]);
  poly3([[-.78,.72,2.32],[.78,.72,2.32],[.78,1.18,2.32],[-.78,1.18,2.32]],true);
  for(let i=-3;i<=3;i++)poly3([[i*.17,.8,2.33],[i*.17,1.1,2.33]]);
  for(const sx of[-1,1]){const pts=[];for(let k=0;k<10;k++){const a=k/10*Math.PI*2;pts.push([sx*.62+Math.cos(a)*.1,1.0+Math.sin(a)*.08,2.34]);}poly3(pts,true);}
  box3(-1,1,.55,.72,2.32,2.45);box3(-.95,.95,.58,.72,-2.95,-2.85);
  // cab: windshield, roof, back wall, door lines
  poly3([[-.86,1.3,.55],[.86,1.3,.55],[.8,1.98,.05],[-.8,1.98,.05]],true);
  poly3([[-.8,1.98,.05],[-.8,1.98,-.75],[.8,1.98,-.75],[.8,1.98,.05]]);
  for(const sx of[-1,1]){poly3([[sx*.8,1.98,-.75],[sx*.88,1.22,-.8]]);poly3([[sx*.9,1.2,-.05],[sx*.9,.66,-.05]]);poly3([[sx*.88,1.32,.55],[sx*.88,1.32,-.8]]);}
  poly3([[-.88,1.22,-.8],[.88,1.22,-.8]]);
  poly3([[-.86,1.25,.5],[.86,1.25,.5]]);poly3([[-.86,1.08,.42],[.86,1.08,.42]]);
  for(const sx of[-.4,.4]){box3(sx-.24,sx+.24,.85,1.02,-.6,-.12);poly3([[sx-.22,1.02,-.6],[sx-.22,1.62,-.7],[sx+.22,1.62,-.7],[sx+.22,1.02,-.6]]);}
  // bed
  for(const sx of[-1,1])poly3([[sx*.9,1.18,-.85],[sx*.9,1.48,-.85],[sx*.9,1.48,-2.85],[sx*.9,1.18,-2.85]]);
  poly3([[-.9,1.48,-.85],[.9,1.48,-.85]]);poly3([[-.9,1.48,-2.85],[.9,1.48,-2.85]]);poly3([[-.9,.95,-.9],[.9,.95,-.9],[.9,.95,-2.8],[-.9,.95,-2.8]],true);
  for(const sx of[-1,1]){const pts=[];for(let k=0;k<=8;k++){const a=Math.PI*(k/8);pts.push([sx*.92,WR-MUP+Math.sin(a)*(WR+.18),sx>0?-A+Math.cos(a)*(WR+.18):-A+Math.cos(a)*(WR+.18)]);}poly3(pts);
    const fp=[];for(let k=0;k<=8;k++){const a=Math.PI*(k/8);fp.push([sx*.92,WR-MUP+Math.sin(a)*(WR+.18),A+Math.cos(a)*(WR+.18)]);}poly3(fp);}
  if(SHOP.eq.snorkel){poly3([[.9,1.1,1.5],[.95,1.1,1.5],[.95,2.1,.15],[.95,2.1,.32]]);}
  if(VK==='pickup'&&typeof isRecovery==='function'&&isRecovery()){ // wrecker boom and wheel lift in the bed
    poly3([[-.6,1.0,-1.3],[0,2.55,-2.55],[.6,1.0,-1.3]]);poly3([[-.6,1.0,-2.7],[0,2.55,-2.55],[.6,1.0,-2.7]]);
    poly3([[0,2.55,-2.55],[0,2.4,-3.25]]);poly3([[0,2.4,-3.25],[0,1.4,-3.3]]);poly3([[-.12,1.4,-3.3],[.12,1.4,-3.3],[0,1.25,-3.35]],true);
    poly3([[-.3,.62,-2.95],[-.3,.5,-3.55]]);poly3([[.3,.62,-2.95],[.3,.5,-3.55]]);poly3([[-.75,.5,-3.55],[.75,.5,-3.55]]);
    for(const sx of[-.75,.75])poly3([[sx,.5,-3.55],[sx,.62,-3.7]]);}
}
function buildSuv(){
  // boxy body, short sloped hood, upright glass, roof rails, round lamps, spare on the back door
  for(const sx of[-1,1]){poly3([[sx*.86,.6,1.85],[sx*.86,.6,-1.95],[sx*.86,1.28,-1.95],[sx*.86,1.28,1.85]]);poly3([[sx*.88,.95,1.8],[sx*.88,.95,-1.9]]);}
  poly3([[-.86,.6,1.85],[.86,.6,1.85]]);poly3([[-.86,.6,-1.95],[.86,.6,-1.95]]);
  poly3([[-.84,1.3,.75],[.84,1.3,.75],[.8,1.22,1.9],[-.8,1.22,1.9]],true);
  poly3([[-.72,.72,1.92],[.72,.72,1.92],[.72,1.18,1.92],[-.72,1.18,1.92]],true);
  for(let i=-3;i<=3;i++)poly3([[i*.13,.95,1.93],[i*.13,1.15,1.93]]);
  for(const sx of[-1,1]){const pts=[];for(let k=0;k<10;k++){const a=k/10*Math.PI*2;pts.push([sx*.56+Math.cos(a)*.11,1.03+Math.sin(a)*.11,1.94]);}poly3(pts,true);}
  box3(-.95,.95,.52,.7,1.92,2.04);box3(-.95,.95,.52,.7,-2.05,-1.95);
  poly3([[-.84,1.3,.72],[.84,1.3,.72],[.78,1.98,.2],[-.78,1.98,.2]],true);
  poly3([[-.78,1.98,.2],[-.8,1.98,-1.85],[.8,1.98,-1.85],[.78,1.98,.2]]);
  for(const sx of[-1,1]){poly3([[sx*.84,1.28,-1.95],[sx*.8,1.98,-1.85]]);poly3([[sx*.84,1.3,-.55],[sx*.8,1.98,-.55]]);poly3([[sx*.55,2.08,.05],[sx*.55,2.08,-1.7]]);
    poly3([[sx*.55,1.98,.05],[sx*.55,2.08,.05]]);poly3([[sx*.55,1.98,-1.7],[sx*.55,2.08,-1.7]]);}
  poly3([[-.84,1.28,-1.95],[.84,1.28,-1.95]]);
  poly3([[-.84,1.26,.66],[.84,1.26,.66]]);poly3([[-.84,1.08,.56],[.84,1.08,.56]]);
  for(const sx of[-.4,.4]){box3(sx-.22,sx+.22,.8,.98,-.5,-.02);poly3([[sx-.2,.98,-.5],[sx-.2,1.58,-.6],[sx+.2,1.58,-.6],[sx+.2,.98,-.5]]);}
  {const p1=[],p2=[];for(let k=0;k<14;k++){const a=k/14*Math.PI*2;p1.push([Math.cos(a)*.38,1.05+Math.sin(a)*.38,-1.98]);p2.push([Math.cos(a)*.38,1.05+Math.sin(a)*.38,-2.2]);}
   poly3(p1,true);poly3(p2,true);for(let k=0;k<14;k+=2)L3(p1[k],p2[k]);}
  for(const sx of[-1,1])for(const sz of[-1,1]){const pts=[];for(let k=0;k<=8;k++){const a=Math.PI*(k/8);pts.push([sx*.9,WR-MUP+Math.sin(a)*(WR+.18),sz*A+Math.cos(a)*(WR+.18)]);}poly3(pts);}
  if(SHOP.eq.snorkel){poly3([[.86,1.0,1.4],[.92,1.0,1.4],[.92,2.1,.6],[.92,2.1,.78]]);}
}
function ownsVeh(k){return k==='jeep'||ACC.unl.includes('veh-'+k);}
let VPEND=null;
function setVehicle(k){if(!ownsVeh(k)){VPEND=k;renderMenu();return;}VPEND=null;VK=k;VEH=VEHS[k];applyRig();saveOpts();renderMenu();}
if(!ownsVeh(VK)){VK='jeep';VEH=VEHS.jeep;}
applyRig();makeWrecks();

function bodyPose(){
  const B=basis(G.yaw,G.pitch,G.roll);let O;
  if(!G.alive){
    O=[G.x,0,G.z];let mn=1e9;
    for(const bx of[-1,1])for(const by of[0,2])for(const bz of[-2.06,2.06]){const y=B.R[1]*bx+B.U[1]*by+B.F[1]*bz;if(y<mn)mn=y;}
    const gy=heightAt(G.x,G.z);G.wreck.y=G.wreck.y==null?G.y:G.wreck.y;G.wreck.y+=(gy-mn-G.wreck.y)*.12;O[1]=G.wreck.y;
  }else if(G.air)O=[G.x,G.y,G.z];
  else{
    const Bg=basis(G.yaw,G.thG,G.phiG),p=[G.lR>0?G.sR*T:0,0,G.lP>0?G.sP*A:0];
    O=[G.x,G.yG,G.z];for(let k=0;k<3;k++)O[k]+=(Bg.R[k]-B.R[k])*p[0]+(Bg.F[k]-B.F[k])*p[2];
  }
  return{O,B};
}
function bw(P,bx,by,bz){const O=P.O,B=P.B;return[O[0]+B.R[0]*bx+B.U[0]*by+B.F[0]*bz,O[1]+B.R[1]*bx+B.U[1]*by+B.F[1]*bz,O[2]+B.R[2]*bx+B.U[2]*by+B.F[2]*bz];}

function drawRig(P,path,cab){
  // from the driver seat only the hood, fenders, windshield frame, dash and wheel show, so the ground stays readable
  const cy0=VEH.cutY+MUP,cz0=VEH.cutZ;for(const[a,b]of MODEL){if(cab&&(a[1]<cy0||b[1]<cy0||(a[2]<cz0&&b[2]<cz0)))continue;segW(path,bw(P,a[0],a[1],a[2]),bw(P,b[0],b[1],b[2]));}
  // wheels with suspension travel, front ones steer, spokes turn
  const lifted=[G.lR>0&&G.sR===1,G.lR>0&&G.sR===-1,G.lP>0&&G.sP===-1,G.lP>0&&G.sP===1]; // right pivot lifts left wheels, and so on
  const centers=[];
  for(let wi=0;wi<4&&!cab;wi++){
    const sx=wi%2?1:-1,sz=wi<2?1:-1,front=wi<2;
    let drop=G.susp[wi];if(!G.alive)drop=-.12;
    if((sx<0&&lifted[0])||(sx>0&&lifted[1])||(sz>0&&lifted[2])||(sz<0&&lifted[3]))drop=-.1;
    const cy=WR+clamp(drop,-.2,.25),cz=sz*A,st=front?G.delta:0,cs=Math.cos(st),sn=Math.sin(st);
    centers.push([sx*T,cy,cz]);
    const rings=[[],[]];
    for(let r=0;r<2;r++){const off=(r?.14:-.14);
      for(let k=0;k<14;k++){const a=k/14*Math.PI*2+G.spin;const ly=Math.sin(a)*WR,lz=Math.cos(a)*WR;
        const bx=sx*T+off*cs+lz*sn,bz=cz-off*sn+lz*cs;rings[r].push(bw(P,bx,cy+ly,bz));}}
    for(let r=0;r<2;r++)for(let k=0;k<14;k++)segW(path,rings[r][k],rings[r][(k+1)%14]);
    for(let k=0;k<14;k+=2)segW(path,rings[0][k],rings[1][k]);
    const outer=sx>0?1:0,hub=bw(P,sx*T+(outer?.14:-.14)*cs,cy,cz-(outer?.14:-.14)*sn);
    for(let k=0;k<14;k+=3)segW(path,hub,rings[outer][k]);
  }
  if(!cab){segW(path,bw(P,...centers[0]),bw(P,...centers[1]));segW(path,bw(P,...centers[2]),bw(P,...centers[3]));
    segW(path,bw(P,0,centers[0][1],A),bw(P,0,centers[2][1],-A));}
  // steering column and wheel ring turning with the wheel on screen
  const sw=[VEH.sw[0],VEH.sw[1]+MUP,VEH.sw[2]],ang=G.wheelDeg*DEG,ring=[];
  for(let k=0;k<16;k++){const a=k/16*Math.PI*2;const lx=Math.cos(a)*.19,ly=Math.sin(a)*.19;
    ring.push(bw(P,sw[0]+lx,sw[1]+ly*.82,sw[2]-ly*.57));}
  for(let k=0;k<16;k++)segW(path,ring[k],ring[(k+1)%16]);
  for(const off of[0,Math.PI*.5,Math.PI]){const a=-ang+off;const lx=Math.cos(a)*.19,ly=Math.sin(a)*.19;segW(path,bw(P,sw[0],sw[1],sw[2]),bw(P,sw[0]+lx,sw[1]+ly*.82,sw[2]-ly*.57));}
  segW(path,bw(P,sw[0],sw[1],sw[2]),bw(P,VEH.col[0],VEH.col[1]+MUP,VEH.col[2]));
}

function drawRocks(path,cx,cz,rad){
  const c0=Math.floor((cx-rad)/RC),c1=Math.floor((cx+rad)/RC),d0=Math.floor((cz-rad)/RC),d1=Math.floor((cz+rad)/RC);
  for(let ci=c0;ci<=c1;ci++)for(let cj=d0;cj<=d1;cj++){
    const k=rockCell(ci,cj);if(!k)continue;if(Math.hypot(k.x-cx,k.z-cz)>rad)continue;
    const lv=[.04,.45,.8],rings=[];
    for(const q of lv){const t=Math.pow(q,2/3),rr=k.r*Math.sqrt(1-t),ring=[];
      for(let m=0;m<7;m++){const a=k.s+m/7*Math.PI*2,j=.82+.3*hh(m,Math.round(q*10),k.s*100|0);const x=k.x+Math.cos(a)*rr*j,z=k.z+Math.sin(a)*rr*j;ring.push([x,k.b+k.h*q,z]);}
      rings.push(ring);}
    const top=[k.x,k.b+k.h,k.z];
    for(let r=0;r<rings.length;r++)for(let m=0;m<7;m++){segW(path,rings[r][m],rings[r][(m+1)%7]);segW(path,rings[r][m],r<rings.length-1?rings[r+1][m]:top);}
  }
}

function drawFlags(pa,pb){
  for(let i=G.next;i<G.next+4;i++){
    const f=flagPos(i),p=i===G.next?pa:pb,t=now();
    segW(p,[f.x,f.y,f.z],[f.x,f.y+8,f.z]);
    const wv=Math.sin(t*3+i)*.3;
    segW(p,[f.x,f.y+8,f.z],[f.x+2.2,f.y+7.2+wv,f.z+.3]);segW(p,[f.x+2.2,f.y+7.2+wv,f.z+.3],[f.x,f.y+6.3,f.z]);
    if(MODES[MODE].fuel){const cx=f.x+.9,cz=f.z,cy=f.y;const c=[[-.25,0,-.12],[.25,0,-.12],[.25,0,.12],[-.25,0,.12]];
      for(let q=0;q<4;q++){const a=c[q],b=c[(q+1)%4];segW(p,[cx+a[0],cy,cz+a[2]],[cx+b[0],cy,cz+b[2]]);segW(p,[cx+a[0],cy+.7,cz+a[2]],[cx+b[0],cy+.7,cz+b[2]]);segW(p,[cx+a[0],cy,cz+a[2]],[cx+a[0],cy+.7,cz+a[2]]);}
      segW(p,[cx+.1,cy+.7,cz],[cx+.2,cy+.9,cz]);segW(p,[cx-.25,cy,cz-.12],[cx+.25,cy+.7,cz+.12]);}
    for(let k=0;k<12;k++){const a1=k/12*6.283,a2=(k+1)/12*6.283;segW(p,[f.x+Math.cos(a1)*7,heightAt(f.x+Math.cos(a1)*7,f.z+Math.sin(a1)*7)+.1,f.z+Math.sin(a1)*7],[f.x+Math.cos(a2)*7,heightAt(f.x+Math.cos(a2)*7,f.z+Math.sin(a2)*7)+.1,f.z+Math.sin(a2)*7]);}
  }
}

function drawGhost(path){
  if(!OPT.ghost||G.runT0===null)return;const gh=ghostFor(comboKey());if(!gh||!gh.s||gh.s.length<12)return;
  const n=gh.s.length/6,f=Math.min(n-1,G.runT/GDT),i=Math.floor(f),u=f-i,j=Math.min(n-1,i+1),s=gh.s;
  const L=k=>s[i*6+k]+(s[j*6+k]-s[i*6+k])*u,LA=k=>s[i*6+k]+normA(s[j*6+k]-s[i*6+k])*u;
  const P={O:[L(0),L(1),L(2)],B:basis(LA(3),LA(4),LA(5))};
  const gd=Math.hypot(P.O[0]-G.x,P.O[2]-G.z);if(gd>260||(G.cam==='driver'&&gd<6))return;
  for(const[a,b]of MODEL)segW(path,bw(P,a[0],a[1],a[2]),bw(P,b[0],b[1],b[2]));
  for(const sx of[-1,1])for(const sz of[-1,1]){let prev=null;for(let k=0;k<=10;k++){const a=k/10*6.283,q=bw(P,sx*T,WR+Math.sin(a)*WR,sz*A+Math.cos(a)*WR);if(prev)segW(path,prev,q);prev=q;}}
}
function drawDecor(pg,pb,cx,cz,rad){
  const c0=Math.floor((cx-rad)/SC),c1=Math.floor((cx+rad)/SC),d0=Math.floor((cz-rad)/SC),d1=Math.floor((cz+rad)/SC);
  for(let ci=c0;ci<=c1;ci++)for(let cj=d0;cj<=d1;cj++){
    const d=decorCell(ci,cj);if(!d||Math.hypot(d.x-cx,d.z-cz)>rad)continue;
    const c=Math.cos(d.a),s=Math.sin(d.a),X=d.x,Y=d.y,Z=d.z,h=d.h;
    if(d.t===0){const w=.16; // cactus: a trunk and two arms
      segW(pg,[X-c*w,Y,Z-s*w],[X-c*w,Y+h,Z-s*w]);segW(pg,[X+c*w,Y,Z+s*w],[X+c*w,Y+h,Z+s*w]);segW(pg,[X-c*w,Y+h,Z-s*w],[X+c*w,Y+h,Z+s*w]);
      segW(pg,[X+c*w,Y+h*.45,Z+s*w],[X+c*.8,Y+h*.45,Z+s*.8]);segW(pg,[X+c*.8,Y+h*.45,Z+s*.8],[X+c*.8,Y+h*.8,Z+s*.8]);
      segW(pg,[X-c*w,Y+h*.58,Z-s*w],[X-c*.7,Y+h*.58,Z-s*.7]);segW(pg,[X-c*.7,Y+h*.58,Z-s*.7],[X-c*.7,Y+h*.92,Z-s*.7]);
    }else if(d.t===1){const top=[X,Y+h*.55,Z]; // dead tree
      segW(pb,[X,Y,Z],top);
      for(let k=0;k<3;k++){const a=d.a+k*2.1,e=[X+Math.cos(a)*h*.38,Y+h,Z+Math.sin(a)*h*.38],m=[(top[0]+e[0])/2,(top[1]+e[1])/2,(top[2]+e[2])/2];
        segW(pb,top,e);segW(pb,m,[m[0]+Math.cos(a+1.2)*h*.2,m[1]+h*.18,m[2]+Math.sin(a+1.2)*h*.2]);}
    }else if(d.t===3||d.t===4){if(G.got.has('t'+d.key)){segW(pg,[X,Y+.1,Z],[X+c*h*.8,Y+.1,Z+s*h*.8]);continue;}
      // pine: a trunk and stacked cones, four spokes and a ring on each tier
      const tiers=d.t===3?3:1,top=[X,Y+h,Z];segW(pb,[X,Y,Z],[X,Y+h*.35,Z]);
      for(let q=0;q<tiers;q++){const by=Y+h*(.3+q*.22),rr=(d.t===3?1.9:.8)*(1-q*.25),ap=q===tiers-1?top:[X,by+h*.38,Z],ring=[];
        for(let m=0;m<4;m++){const a=d.a+m*1.571;ring.push([X+Math.cos(a)*rr,by,Z+Math.sin(a)*rr]);}
        for(let m=0;m<4;m++){segW(pg,ap,ring[m]);segW(pg,ring[m],ring[(m+1)%4]);}}
    }else if(d.t===5){ // rock spire: a stack of narrowing blocks
      let y0=Y,w=1;for(let q=0;q<3;q++){const y1=y0+h/3,w1=w*(q===2?.75:.82),cs=[];
        for(let m=0;m<4;m++){const a=d.a+m*1.571+.785;cs.push([X+Math.cos(a)*w,y0,Z+Math.sin(a)*w,X+Math.cos(a)*w1,y1,Z+Math.sin(a)*w1]);}
        for(let m=0;m<4;m++){const A0=cs[m],B0=cs[(m+1)%4];segW(pb,[A0[0],A0[1],A0[2]],[A0[3],A0[4],A0[5]]);segW(pb,[A0[3],A0[4],A0[5]],[B0[3],B0[4],B0[5]]);}
        y0=y1;w=w1*(q===1?1.25:1);}
    }else{for(let k=0;k<6;k++){const a=d.a+k*1.05;segW(pg,[X,Y,Z],[X+Math.cos(a)*.75,Y+.45+.3*(k%2),Z+Math.sin(a)*.75]);}}
  }
}
function drawLogs(p,cx,cz,rad){
  if(LAND!=='forest')return;
  const c0=Math.floor((cx-rad)/LC),c1=Math.floor((cx+rad)/LC),d0=Math.floor((cz-rad)/LC),d1=Math.floor((cz+rad)/LC);
  for(let ci=c0;ci<=c1;ci++)for(let cj=d0;cj<=d1;cj++){const l=logCell(ci,cj);if(!l||Math.hypot(l.x-cx,l.z-cz)>rad)continue;
    const ux=Math.cos(l.a),uz=Math.sin(l.a),ex=[l.x-ux*l.L,l.z-uz*l.L],fx=[l.x+ux*l.L,l.z+uz*l.L],ya=baseH(ex[0],ex[1]),yb=baseH(fx[0],fx[1]);
    for(const off of[-1,0,1]){const ox=-uz*off*l.rad,oz=ux*off*l.rad,oy=off?l.rad:2*l.rad;segW(p,[ex[0]+ox,ya+oy,ex[1]+oz],[fx[0]+ox,yb+oy,fx[1]+oz]);}
    for(const e of[[ex,ya],[fx,yb]]){let prev=null;for(let m=0;m<=6;m++){const a=m/6*6.283,q=[e[0][0]-uz*Math.cos(a)*l.rad,e[1]+l.rad+Math.sin(a)*l.rad,e[0][1]+ux*Math.cos(a)*l.rad];if(prev)segW(p,prev,q);prev=q;}}}
}
function drawCoins(p,cx,cz,rad){
  const c0=Math.floor((cx-rad)/CC),c1=Math.floor((cx+rad)/CC),d0=Math.floor((cz-rad)/CC),d1=Math.floor((cz+rad)/CC),t=now()*3;
  for(let ci=c0;ci<=c1;ci++)for(let cj=d0;cj<=d1;cj++){
    const c=coinCell(ci,cj);if(!c||G.got.has(c.key)||Math.hypot(c.x-cx,c.z-cz)>rad)continue;
    const a=t+c.x,dx=Math.cos(a)*.42,dz=Math.sin(a)*.42,y=c.y+Math.sin(t*.7+c.z)*.12,T1=[c.x,y+.55,c.z],B1=[c.x,y-.55,c.z],L1=[c.x-dx,y,c.z-dz],R1=[c.x+dx,y,c.z+dz];
    segW(p,T1,L1);segW(p,L1,B1);segW(p,B1,R1);segW(p,R1,T1);segW(p,L1,R1);
  }
}
// sun, drifting clouds, and buzzards circling over the next flag
const BIRD={x:null,y:0,z:0,h:0,t:0};
function drawSky(ps,pc,pb){
  const b=.6,rx=Math.cos(b),rz=-Math.sin(b),C=[CAM.x+Math.sin(b)*1700,CAM.y+560,CAM.z+Math.cos(b)*1700];let prev=null;
  for(let k=0;k<=20;k++){const a=k/20*6.283,q=[C[0]+rx*Math.cos(a)*70,C[1]+Math.sin(a)*70,C[2]+rz*Math.cos(a)*70];if(prev)segW(ps,prev,q);prev=q;}
  for(let k=0;k<8;k++){const a=k/8*6.283+now()*.05;segW(ps,[C[0]+rx*Math.cos(a)*90,C[1]+Math.sin(a)*90,C[2]+rz*Math.cos(a)*90],[C[0]+rx*Math.cos(a)*125,C[1]+Math.sin(a)*125,C[2]+rz*Math.cos(a)*125]);}
  const prof=[[-1,0],[-.8,.25],[-.5,.3],[-.35,.6],[0,.7],[.3,.5],[.45,.3],[.8,.2],[1,0],[-1,0]];
  for(let k=0;k<6;k++){const bb=k*1.05+now()*.004,w=150+40*(k%3),cx=CAM.x+Math.sin(bb)*1500,cz=CAM.z+Math.cos(bb)*1500,cy=CAM.y+300+50*(k%3),ux=Math.cos(bb),uz=-Math.sin(bb);prev=null;
    for(const pt of prof){const q=[cx+ux*pt[0]*w,cy+pt[1]*w*.4,cz+uz*pt[0]*w];if(prev)segW(pc,prev,q);prev=q;}}
  // the flock flies from flag to flag. it glides toward the next flag at about 14 m/s, then circles it again
  const f=targetPos(),t=now(),dt=Math.min(.1,t-(BIRD.t||t));BIRD.t=t;
  const tx=f.x,ty=f.y+24,tz=f.z;
  if(BIRD.x===null||Math.hypot(tx-BIRD.x,tz-BIRD.z)>600){BIRD.x=tx;BIRD.y=ty;BIRD.z=tz;}
  const dx=tx-BIRD.x,dy=ty-BIRD.y,dz=tz-BIRD.z,d=Math.hypot(dx,dz),mv=Math.min(d,14*dt);
  if(d>.01){BIRD.x+=dx/d*mv;BIRD.z+=dz/d*mv;BIRD.h=Math.atan2(dz,dx);}
  BIRD.y+=dy*Math.min(1,dt*.8);
  const travel=clamp(d/40,0,1); // 1 while flying across, 0 once circling the new flag
  for(let k=0;k<3;k++){
    const a=t*.6+k*2.1,r=(13+k*2)*(1-travel)+(2+k*2.5)*travel;
    const cx=BIRD.x-Math.cos(BIRD.h)*k*3*travel,cz=BIRD.z-Math.sin(BIRD.h)*k*3*travel;
    const p=[cx+Math.cos(a)*r,BIRD.y+k*2.5,cz+Math.sin(a)*r],fl=Math.sin(t*(5+travel*4)+k*2)*.7;
    const wa=travel>.5?BIRD.h+Math.PI/2:a;
    segW(pb,p,[p[0]+Math.cos(wa)*1.7,p[1]+fl,p[2]+Math.sin(wa)*1.7]);segW(pb,p,[p[0]-Math.cos(wa)*1.7,p[1]+fl,p[2]-Math.sin(wa)*1.7]);}
}
// dust thrown by the rear wheels and the tracks they leave
function fxStep(dt){
  const s=Math.sin(G.yaw),c=Math.cos(G.yaw),dv=Math.sign(G.v)||1,sp=Math.abs(G.v);
  const wl=[G.x-c*T-s*A*dv,G.z+s*T-c*A*dv],wr=[G.x+c*T-s*A*dv,G.z-s*T-c*A*dv];
  if(G.started&&G.alive&&!G.air&&G.surf!==3&&(sp>2.5||G.spinOut)){
    let n=Math.min(40,sp*2+(G.spinOut?25:0))*(G.surf===1?1.6:1)*dt;
    while(n>0&&(n>=1||Math.random()<n)){n--;const w=Math.random()<.5?wl:wr;
      DUST.push({x:w[0],y:G.yG+.15,z:w[1],vx:-s*dv*sp*.2+(Math.random()-.5)*2.4,vy:1+Math.random()*2.2,vz:-c*dv*sp*.2+(Math.random()-.5)*2.4,t:0,life:.5+Math.random()*.6,k:G.surf===2?1:0});}
    if(DUST.length>80)DUST.splice(0,DUST.length-80);
  }
  for(let i=DUST.length-1;i>=0;i--){const d=DUST[i];d.t+=dt;if(d.t>d.life){DUST.splice(i,1);continue;}d.vy-=4*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;}
  if(!G.started||!G.alive)return;
  if(G.air){if(TRK.L.length&&TRK.L[TRK.L.length-1]){TRK.L.push(null);TRK.R.push(null);}return;}
  if(Math.hypot(G.x-TRK.x,G.z-TRK.z)>1.3){TRK.x=G.x;TRK.z=G.z;
    TRK.L.push([wl[0],heightAt(wl[0],wl[1])+.04,wl[1]]);TRK.R.push([wr[0],heightAt(wr[0],wr[1])+.04,wr[1]]);
    if(TRK.L.length>70){TRK.L.shift();TRK.R.shift();}}
}
function drawFx(pt,pd,pm){
  for(const tr of[TRK.L,TRK.R])for(let i=1;i<tr.length;i++)if(tr[i]&&tr[i-1])segW(pt,tr[i-1],tr[i]);
  for(const d of DUST)segW(d.k?pm:pd,[d.x,d.y,d.z],[d.x+d.vx*.07,d.y+d.vy*.07+.05,d.z+d.vz*.07]);
}
function figure(p,x,y,z,a,wave){ // stick person facing angle a
  const c=Math.cos(a),s=Math.sin(a),hip=[x,y+.9,z],neck=[x,y+1.45,z];
  segW(p,[x-c*.15,y,z+s*.15],hip);segW(p,[x+c*.15,y,z-s*.15],hip);segW(p,hip,neck);
  const w=wave?Math.sin(now()*7+x)*.35:0;
  segW(p,neck,[x-c*.45,y+1.75+w,z+s*.45]);segW(p,neck,[x+c*.45,y+1.75-w,z-s*.45]);
  let prev=null;for(let k=0;k<=6;k++){const t=k/6*6.283,q=[x+c*Math.cos(t)*.13,y+1.65+Math.sin(t)*.13,z-s*Math.cos(t)*.13];if(prev)segW(p,prev,q);prev=q;}
}
function drawRescue(ph,pb,pt){
  if(!isRescue())return;const t=now();
  for(const h of HIK){if(h.st!==0)continue;if(Math.hypot(h.x-CAM.x,h.z-CAM.z)>600)continue;const y=heightAt(h.x,h.z);
    figure(ph,h.x,y,h.z,h.ph,true);
    // smoke signal rising so a stranded hiker can be found from far off
    let prev=[h.x+1.2,y,h.z];for(let k=1;k<=14;k++){const q=[h.x+1.2+Math.sin(t*1.3+k*.7+h.ph)*(.3+k*.12),y+k*1.6,h.z+Math.cos(t*1.1+k*.6)*(.2+k*.08)];segW(ph,prev,q);prev=q;}}
  // base camp: a tent, a blue flag and a ring to park in
  const by=heightAt(0,0);let prev=null;for(let k=0;k<=24;k++){const a=k/24*6.283,x=Math.cos(a)*11,z=Math.sin(a)*11,q=[x,heightAt(x,z)+.08,z];if(prev)segW(pb,prev,q);prev=q;}
  const tx=-6,tz=-6,ty=heightAt(tx,tz),tp=[[tx-1.4,ty,tz-1.6],[tx+1.4,ty,tz-1.6],[tx+1.4,ty,tz+1.6],[tx-1.4,ty,tz+1.6]];
  segW(pb,[tx,ty+2,tz-1.6],[tx,ty+2,tz+1.6]);for(const q of tp)segW(pb,q,[tx,ty+2,q[2]<tz?tz-1.6:tz+1.6]);segW(pb,tp[0],tp[1]);segW(pb,tp[2],tp[3]);
  segW(pb,[6,by,-6],[6,by+7,-6]);segW(pb,[6,by+7,-6],[8.2,by+6.3,-5.8]);segW(pb,[8.2,by+6.3,-5.8],[6,by+5.6,-6]);
  for(const h of HIK)if(h.st===2){const k=HIK.indexOf(h),x=-3+k*1.1,z=-9;figure(pb,x,heightAt(x,z),z,0,false);}
  // teammates follow your exact track
  for(let i=0;i<2;i++){const P=crumbAt(G.s-GAPS[i]),cd=Math.hypot(P.O[0]-CAM.x,P.O[2]-CAM.z);if(cd>300||cd<6)continue;
    const path=pt[i];for(const[a,b]of MODEL)segW(path,bw(P,a[0],a[1],a[2]),bw(P,b[0],b[1],b[2]));
    for(const sx of[-1,1])for(const sz of[-1,1]){let pv=null;for(let k=0;k<=10;k++){const a=k/10*6.283,q=bw(P,sx*T,WR+Math.sin(a)*WR,sz*A+Math.cos(a)*WR);if(pv)segW(path,pv,q);pv=q;}}}
}
function drawTrailer(p){
  if(!isRescue())return;const P={O:[TRL.x,TRL.y,TRL.z],B:basis(TRL.yaw,TRL.pitch,TRL.roll)};
  const f=(x,y,z)=>bw(P,x,y,z),z0=-1.1,z1=1.2;
  for(const y of[.55,.98]){segW(p,f(-.8,y,z0),f(.8,y,z0));segW(p,f(.8,y,z0),f(.8,y,z1));segW(p,f(.8,y,z1),f(-.8,y,z1));segW(p,f(-.8,y,z1),f(-.8,y,z0));}
  for(const x of[-.8,.8])for(const z of[z0,z1,0])segW(p,f(x,.55,z),f(x,.98,z));
  segW(p,f(-.3,.55,z1),f(0,.5,LT));segW(p,f(.3,.55,z1),f(0,.5,LT));
  segW(p,f(-.7,1.2,0),f(.7,1.2,0));segW(p,f(-.7,.98,0),f(-.7,1.2,0));segW(p,f(.7,.98,0),f(.7,1.2,0));
  for(const sx of[-1,1]){let pv=null;for(let k=0;k<=12;k++){const a=k/12*6.283+G.spin*.8,q=f(sx*.92,.32+Math.sin(a)*.32,Math.cos(a)*.32);if(pv)segW(p,pv,q);pv=q;}}
  for(let i=0;i<G.load;i++){const z=-.7+i*.6,q=f(i%2?.3:-.3,.55,z);figure(p,q[0],q[1],q[2],TRL.yaw+1.57,false);}
}
function drawRidges(p){
  // far ring of wireframe peaks that rides along with the camera
  let prev=null;
  let LD;for(let k=0;k<=96;k++){const a=k/96*Math.PI*2,x=CAM.x+Math.sin(a)*1900,z=CAM.z+Math.cos(a)*1900;LD=LANDS[LAND];let y=90+LD.ra*vn(a*2.6,3,9)+LD.rb*vn(a*7,1,10);if(LD.rq)y=Math.round(y/LD.rq)*LD.rq;
    const q=[x,y,z];if(prev)segW(p,prev,q);
    if(k%3===0)segW(p,q,[x,y-140,z]);prev=q;}
}

function lookAt(px,py,pz,tx,ty,tz){const dx=tx-px,dy=ty-py,dz=tz-pz;return basis(Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz)),0);}
function setCam(P,dt){
  let pos,B,mode=G.alive?G.cam:'crash';
  const f0=[Math.sin(G.yaw),0,Math.cos(G.yaw)];
  if(mode==='driver'){
    const d=G.lean*LEANMAX;
    const E=VEH.eye;pos=bw(P,E[0]+d*1.5,E[1]+MUP-Math.abs(G.leanFB)*.04,E[2]+G.leanFB*.18);B=rotAbout(rotAbout(P.B,'U',G.look),'F',-G.lean*.08);
    CAM.f=Math.min(W*.62,H*.9);CAM.cy=H*.46;
  }else if(mode==='chase'){
    const cd=isRescue()?25:isRecovery()&&G.tow?(G.tow.kind==='rope'?22:18):VK==='pickup'?10:8.5,ch=isRescue()?10:isRecovery()&&G.tow?9:3.6;
    const want=[G.x-f0[0]*cd,0,G.z-f0[2]*cd];want[1]=Math.max(P.O[1]+ch,heightAt(want[0],want[2])+1.8);
    if(!G.camP)G.camP=want.slice();const k=Math.min(1,dt*4);for(let i=0;i<3;i++)G.camP[i]+=(want[i]-G.camP[i])*k;
    pos=G.camP;B=lookAt(pos[0],pos[1],pos[2],P.O[0]+f0[0]*2,P.O[1]+1,P.O[2]+f0[2]*2);CAM.f=Math.min(W*.7,H*.95);CAM.cy=H*.42;
  }else if(mode==='top'){
    pos=[P.O[0],P.O[1]+45,P.O[2]];B=basis(G.yaw,-Math.PI/2+1e-4,0);CAM.f=Math.min(W,H)*1.1;CAM.cy=H*.5;
  }else{
    const t=now()-G.crashT,k=clamp(t/1.4,0,1),e=k*k*(3-2*k);G.orbit+=dt*.35;
    const r=14,want=[P.O[0]+Math.sin(G.yaw+2.4+G.orbit)*r,P.O[1]+6,P.O[2]+Math.cos(G.yaw+2.4+G.orbit)*r];
    if(!G.camP||t<.05){G.camP=[CAM.x,CAM.y,CAM.z];G.orbit=0;}
    pos=[G.camP[0]+(want[0]-G.camP[0])*e,G.camP[1]+(want[1]-G.camP[1])*e,G.camP[2]+(want[2]-G.camP[2])*e];
    B=lookAt(pos[0],pos[1],pos[2],P.O[0],P.O[1]+.8,P.O[2]);CAM.f=Math.min(W*.7,H*.95);CAM.cy=H*.42;
  }
  if(G.shake>0){const s=G.shake*.06;pos=[pos[0]+(Math.random()-.5)*s,pos[1]+(Math.random()-.5)*s,pos[2]+(Math.random()-.5)*s];}
  CAM.x=pos[0];CAM.y=pos[1];CAM.z=pos[2];CAM.R=B.R;CAM.U=B.U;CAM.F=B.F;CAM.cx=W/2;
}

function render(dt){
  const P=bodyPose();setCam(P,dt);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const SK=WXS[WX].sky||LANDS[LAND].sky,sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,SK[0]);sky.addColorStop(.55,SK[1]);sky.addColorStop(1,SK[2]);
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.lineCap='round';
  const top=G.alive&&G.cam==='top',thick=WX==='fog'||WX==='dust';
  if(!top&&!thick){const pr=new Path2D();drawRidges(pr);ctx.strokeStyle='rgba(120,140,155,.45)';ctx.lineWidth=1;ctx.stroke(pr);
    const ps=new Path2D(),pc=new Path2D(),pbd=new Path2D();drawSky(ps,pc,pbd);
    ctx.strokeStyle='rgba(210,150,40,.7)';ctx.lineWidth=1.3;ctx.stroke(ps);ctx.strokeStyle='rgba(130,150,165,.5)';ctx.lineWidth=1.1;ctx.stroke(pc);
    ctx.strokeStyle='rgba(46,51,56,.8)';ctx.lineWidth=1.4;ctx.stroke(pbd);}
  const bands=[new Path2D(),new Path2D(),new Path2D(),new Path2D(),new Path2D(),new Path2D(),new Path2D(),new Path2D(),new Path2D()];
  const GC=LANDS[LAND].grid;
  const cx0=top?P.O[0]:CAM.x,cz0=top?P.O[2]:CAM.z;
  if(!thick)drawGrid(GF,12,cx0,cz0,false,80,bands,r2=>3);
  drawGrid(GN,3,cx0,cz0,true,0,bands,thick?(r2=>r2<900?0:r2<2700?1:r2<4900?2:8):(r2=>r2<900?0:r2<2700?1:2));
  ctx.strokeStyle='rgba('+GC+',.3)';ctx.lineWidth=1;ctx.stroke(bands[3]);
  ctx.strokeStyle='rgba('+GC+','+(thick?.18:.5)+')';ctx.lineWidth=1;ctx.stroke(bands[2]);
  ctx.strokeStyle='rgba('+GC+',.72)';ctx.lineWidth=1.1;ctx.stroke(bands[1]);
  ctx.strokeStyle='rgba('+GC+',.92)';ctx.lineWidth=1.3;ctx.stroke(bands[0]);
  ctx.strokeStyle='rgba(125,155,184,.85)';ctx.lineWidth=1.3;ctx.stroke(bands[7]);
  ctx.strokeStyle='rgba(196,152,64,.95)';ctx.lineWidth=1.2;ctx.stroke(bands[4]);
  ctx.strokeStyle='rgba(112,72,38,.95)';ctx.lineWidth=1.3;ctx.stroke(bands[5]);
  // splash rings where the rig hit water
  const tn=now();for(const sp of SPL){const age=tn-sp.t;if(age>1.6)continue;const r=1+age*4*(.5+sp.k),y=waterNow(sp.x,sp.z)+.03;let prev=null;
    for(let q=0;q<=16;q++){const a=q/16*6.283,p=[sp.x+Math.cos(a)*r,y,sp.z+Math.sin(a)*r];if(prev)segW(bands[6],prev,p);prev=p;}}
  if(G.depth>0&&G.alive){const y=waterNow(G.x,G.z)+.03;let prev=null;for(let q=0;q<=20;q++){const a=q/20*6.283,r=2.6+Math.sin(tn*4+q)*.15,p=[G.x+Math.cos(a)*r*.8,y,G.z+Math.sin(a)*r];if(prev)segW(bands[6],prev,p);prev=p;}}
  ctx.strokeStyle='rgba(42,98,176,.9)';ctx.lineWidth=1.4;ctx.stroke(bands[6]);
  const rp=new Path2D(),dg=new Path2D();drawRocks(rp,cx0,cz0,85);drawDecor(dg,rp,cx0,cz0,thick?60:LAND==='forest'?70:105);drawLogs(rp,cx0,cz0,70);ctx.strokeStyle='rgba(122,92,60,.9)';ctx.lineWidth=1.3;ctx.stroke(rp);
  ctx.strokeStyle='rgba(63,138,63,.9)';ctx.lineWidth=1.4;ctx.stroke(dg);
  const pt=new Path2D(),pd=new Path2D(),pm=new Path2D();drawFx(pt,pd,pm);
  ctx.strokeStyle='rgba(90,80,70,.3)';ctx.lineWidth=2;ctx.stroke(pt);ctx.strokeStyle='rgba(176,140,84,.8)';ctx.lineWidth=1.6;ctx.stroke(pd);ctx.strokeStyle='rgba(112,72,38,.9)';ctx.stroke(pm);
  const cp=new Path2D();drawCoins(cp,cx0,cz0,90);ctx.strokeStyle='#c9930e';ctx.lineWidth=1.8;ctx.stroke(cp);
  const fa=new Path2D(),fb=new Path2D();if(!isRescue()&&!isRecovery())drawFlags(fa,fb);
  const rw=new Path2D(),rbn=new Path2D(),rb=new Path2D(),rr=new Path2D(),rm=new Path2D();drawRecovery(rw,rbn,rb,rr,rm);
  ctx.strokeStyle='rgba(112,72,38,.8)';ctx.lineWidth=1.4;ctx.stroke(rm);ctx.strokeStyle='#6b6f75';ctx.lineWidth=1.6;ctx.stroke(rw);ctx.strokeStyle='rgba(40,40,40,.85)';ctx.lineWidth=1.6;ctx.stroke(rbn);
  ctx.strokeStyle='#2a62b0';ctx.lineWidth=1.6;ctx.stroke(rb);ctx.strokeStyle='#e08a00';ctx.lineWidth=2;ctx.stroke(rr);
  const ph=new Path2D(),pbase=new Path2D(),ptm=[new Path2D(),new Path2D()],ptr=new Path2D();drawRescue(ph,pbase,ptm);drawTrailer(ptr);
  ctx.strokeStyle='#d99a00';ctx.lineWidth=1.8;ctx.stroke(ph);ctx.strokeStyle='#2a62b0';ctx.lineWidth=1.6;ctx.stroke(pbase);
  for(let i=0;i<2;i++){ctx.strokeStyle=TEAMC[i];ctx.lineWidth=1.8;ctx.stroke(ptm[i]);}
  ctx.strokeStyle='#d2601a';ctx.lineWidth=1.8;ctx.stroke(ptr);
  ctx.strokeStyle='rgba(150,150,150,.7)';ctx.lineWidth=1.5;ctx.stroke(fb);ctx.strokeStyle='#c8362b';ctx.lineWidth=2.2;ctx.stroke(fa);
  const gp=new Path2D();drawGhost(gp);ctx.strokeStyle='rgba(42,98,176,.42)';ctx.lineWidth=1.4;ctx.stroke(gp);
  const cab=G.alive&&G.cam==='driver',jp=new Path2D();drawRig(P,jp,cab);
  ctx.strokeStyle=G.alive?(VEH.color||'#d2601a'):'#c8362b';ctx.lineWidth=G.cam==='driver'&&G.alive?2.2:1.8;ctx.stroke(jp);
  drawWeather(dt);
  if(G.alive&&G.cam==='driver')drawDashHud();
}

// warning light on the windshield when the rig is near its tip point
// weather drawn over the scene in screen space: rain streaks, snowflakes, blowing dust, and a haze for fog and dust
const WP=[];
function drawWeather(dt){
  if(WX==='clear')return;
  if(WX==='fog'||WX==='dust'){const g=ctx.createLinearGradient(0,0,0,H*.75),c=WX==='fog'?'236,238,237':'232,214,176';
    g.addColorStop(0,'rgba('+c+',.75)');g.addColorStop(.55,'rgba('+c+',.35)');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.75);}
  const n=WX==='rain'?140:WX==='snow'?110:WX==='dust'?90:0;if(!n)return;
  while(WP.length<n)WP.push({x:Math.random()*W,y:Math.random()*H,s:.6+Math.random()*.8});WP.length=n;
  const turn=(G.yawRate||0)*W*.3,p=new Path2D(),sp=Math.abs(G.v);
  for(const q of WP){
    if(WX==='rain'){q.y+=(900*q.s+sp*20)*dt;q.x+=(-60-turn)*dt;p.moveTo(q.x,q.y);p.lineTo(q.x-6*q.s,q.y-18*q.s);}
    else if(WX==='snow'){q.y+=(60*q.s+sp*6)*dt;q.x+=(Math.sin(now()*1.3+q.s*9)*20-turn)*dt;p.moveTo(q.x+1.6*q.s,q.y);p.arc(q.x,q.y,1.6*q.s,0,6.283);}
    else{q.x+=((G.gust||0)*160*q.s-turn+(G.gust>=0?120:-120))*dt;q.y+=Math.sin(now()*2+q.s*7)*10*dt;p.moveTo(q.x,q.y);p.lineTo(q.x-14*q.s*Math.sign(G.gust||1),q.y+1);}
    if(q.y>H+20){q.y=-20;q.x=Math.random()*W;}if(q.x<-30)q.x+=W+60;if(q.x>W+30)q.x-=W+60;}
  ctx.strokeStyle=WX==='rain'?'rgba(80,105,130,.55)':WX==='snow'?'rgba(120,140,165,.75)':'rgba(176,140,84,.55)';ctx.lineWidth=WX==='snow'?1.2:1.3;ctx.stroke(p);
}
function drawDashHud(){
  const m=margins();if(m.min>8*DEG)return;
  const k=clamp(1-m.min/(8*DEG),0,1),blink=Math.floor(now()*6)%2;
  ctx.fillStyle='rgba(200,54,43,'+(.12+.25*k*blink)+')';
  if(m.side==='L'||m.side==='R'){const x=m.side==='L'?0:W*.82;ctx.fillRect(x,0,W*.18,H);}
  else{const y=m.side==='B'?0:H*.75;ctx.fillRect(0,y,W,H*.25);}
}

// =====================================================================
// gauges
// =====================================================================
// gravity plus the push from turning and from speeding up or slowing down, per unit mass, in the roll and pitch planes
function effF(){const cr=Math.cos(G.phiG),sr=Math.sin(G.phiG),cp=Math.cos(G.thG),sp=Math.sin(G.thG);
  return{ru:G.latF*cr,rw:-GR+G.latF*sr,pu:-G.aLong*cp,pw:-GR-G.aLong*sp};}
function limits(){const d=G.lean*LEANMAX,cz=CGZ+G.leanFB*FBMAX;return{L:Math.atan2(T+d,CGH),R:Math.atan2(T-d,CGH),B:Math.atan2(A+cz,CGH),F:Math.atan2(A-cz,CGH)};}
function effRoll(){const f=effF();return G.roll-Math.atan2(f.ru,-f.rw);}
function effPitch(){const f=effF();return G.pitch-Math.atan2(f.pu,-f.pw);}
function margins(){const l=limits(),r=G.air?G.roll:effRoll(),p=G.air?G.pitch:effPitch();
  const a={L:l.L-r,R:l.R+r,B:l.B-p,F:l.F+p};let side='L',mn=a.L;for(const k in a)if(a[k]<mn){mn=a[k];side=k;}return{min:mn,side};}
function prepC(c){const S=76;if(c.width!==Math.round(S*dpr)){c.width=Math.round(S*dpr);c.height=Math.round(S*dpr);}const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,S,S);return x;}
function face(x,warn){x.fillStyle=warn?'#f3d6d2':'#eceae3';x.strokeStyle=warn?'#c8362b':'#9d9a8f';x.lineWidth=1.5;x.beginPath();x.arc(38,38,36,0,Math.PI*2);x.fill();x.stroke();}
function drawSpeed(){
  const x=prepC($('gSpeed'));face(x,false);
  const a0=Math.PI*.75,a1=Math.PI*2.25,max=50,mph=Math.abs(G.air?G.vh:G.v)*MPH;
  x.strokeStyle='#dedbd1';x.lineWidth=6;x.beginPath();x.arc(38,38,28,a0,a1);x.stroke();
  x.strokeStyle='#f2c230';x.beginPath();x.arc(38,38,28,a0,a0+(a1-a0)*Math.min(1,mph/max));x.stroke();
  x.fillStyle='#5f6469';x.font='700 8px sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(let m=10;m<max;m+=10){const a=a0+(a1-a0)*m/max;x.fillText(String(m),38+Math.cos(a)*18,38+Math.sin(a)*18);}
  const na=a0+(a1-a0)*Math.min(1,mph/max);x.strokeStyle='#c8362b';x.lineWidth=2.5;x.beginPath();x.moveTo(38,38);x.lineTo(38+Math.cos(na)*27,38+Math.sin(na)*27);x.stroke();
  x.fillStyle='#2e3338';x.font='800 13px sans-serif';x.fillText(mph.toFixed(0),38,57);
  x.font='700 8px sans-serif';x.fillStyle=G.gear==='R'?'#c27a12':G.gear==='D'?'#3f8a3f':'#5f6469';x.fillText('mph '+G.gear,38,67);
}
function tiltGauge(id,ang,eff,limNeg,limPos,label,sideView){
  const m=Math.min(limPos-eff,limNeg+eff),warn=m<8*DEG&&G.alive,x=prepC($(id));face(x,warn&&Math.floor(now()*6)%2);
  x.save();x.translate(38,40);
  // red zones past the tip points. screen angle is minus the tilt, measured from straight up
  const zone=(from,to)=>{x.strokeStyle='#c8362b';x.lineWidth=5;x.beginPath();x.arc(0,0,30,from-Math.PI/2,to-Math.PI/2);x.stroke();};
  zone(-Math.PI*.95,-limPos);zone(limNeg,Math.PI*.95);
  x.strokeStyle='#9d9a8f';x.lineWidth=1;
  for(let d=-60;d<=60;d+=15){const a=d*DEG-Math.PI/2;x.beginPath();x.moveTo(Math.cos(a)*26,Math.sin(a)*26);x.lineTo(Math.cos(a)*31,Math.sin(a)*31);x.stroke();}
  // rig silhouette
  x.save();x.rotate(-ang);x.strokeStyle='#d2601a';x.lineWidth=2;
  if(sideView){x.strokeRect(-15,-8,30,9);x.beginPath();x.moveTo(-3,-8);x.lineTo(-1,-16);x.moveTo(-11,-8);x.lineTo(-11,-15);x.stroke();
    x.beginPath();x.arc(-10,3,5,0,6.3);x.moveTo(15,3);x.arc(10,3,5,0,6.3);x.stroke();}
  else{x.strokeRect(-12,-9,24,10);x.beginPath();x.moveTo(-10,-9);x.lineTo(-9,-17);x.lineTo(9,-17);x.lineTo(10,-9);x.stroke();
    x.strokeRect(-15,-1,5,8);x.strokeRect(10,-1,5,8);}
  x.restore();
  // needle for the effective tilt, which adds the push from turning or braking
  const na=-eff-Math.PI/2;x.strokeStyle='#2a62b0';x.lineWidth=2.2;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(na)*29,Math.sin(na)*29);x.stroke();
  x.restore();
  x.fillStyle=warn?'#c8362b':'#2e3338';x.font='800 9px sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.fillText(label+' '+Math.abs(ang/DEG).toFixed(0)+'°',38,64);
}
const whC=$('wheel'),whX=whC.getContext('2d');
function drawWheel(){
  const S=140;if(whC.width!==Math.round(S*dpr)){whC.width=Math.round(S*dpr);whC.height=Math.round(S*dpr);}
  const x=whX;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,S,S);
  x.fillStyle='rgba(236,234,227,.85)';x.beginPath();x.arc(70,70,68,0,Math.PI*2);x.fill();
  x.save();x.translate(70,70);x.rotate(G.wheelDeg*DEG);
  x.strokeStyle='#5c5a54';x.lineWidth=12;x.beginPath();x.arc(0,0,54,0,Math.PI*2);x.stroke();
  x.strokeStyle='#7c7a73';x.lineWidth=8;for(const a of[Math.PI,0,Math.PI/2]){x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*51,Math.sin(a)*51);x.stroke();}
  x.fillStyle='#8b897f';x.beginPath();x.arc(0,0,16,0,Math.PI*2);x.fill();
  x.fillStyle='#d2601a';x.fillRect(-4,-61,8,13);x.restore();
}
function fmtD(m){return m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';}
let hudT=0;
function hud(dt){
  drawSpeed();drawWheel();
  const l=limits();
  tiltGauge('gRoll',G.roll,G.air?G.roll:effRoll(),l.R,l.L,'Roll',false);
  tiltGauge('gPitch',G.pitch,G.air?G.pitch:effPitch(),l.F,l.B,'Pitch',true);
  hudT-=dt;if(hudT>0)return;hudT=.1;
  $('cTime').textContent=fmtT(G.runT);
  $('kFlags').textContent=CLIMBT?'Height':isRescue()?'Rescued':isRecovery()?'Jobs':'Flags';
  $('cFlags').textContent=isRecovery()?G.flags+'/'+JOBS.length+(JOBS.some(j=>j.st==='skip')?' · '+JOBS.filter(j=>j.st==='skip').length+' skipped':''):isRescue()?G.flags+'/'+HIK.length+(G.load?' · +'+G.load+' aboard':''):CLIMBT?fmtAlt(Math.max(0,G.alt))+' / '+fmtAlt(G.maxAlt):G.flags+(G.flags?' · '+fmtT(G.flagT):'');
  $('cBest').textContent=CLIMBT?(G.best.alt?fmtAlt(G.best.alt):'none'):(G.best.flags?G.best.flags+' · '+fmtT(G.best.t):'none');
  $('chFuel').style.display=MODES[MODE].fuel?'':'none';
  $('fuelFill').style.width=Math.round(G.fuel*100)+'%';$('fuelFill').style.background=G.fuel<.2?'#c8362b':G.fuel<.4?'#c27a12':'#3f8a3f';
  $('chDmg').style.display=OPT.damage?'':'none';
  const cb=$('bCan');cb.style.display=MODES[MODE].fuel&&INV.fuelcan>0?'':'none';cb.textContent='Can '+INV.fuelcan;$('cDmg').textContent=Math.round(SHOP.dmg*100)+'%';
  $('ticker').style.top=($('top').offsetHeight+6)+'px';
  const f=targetPos(),dx=f.x-G.x,dz=f.z-G.z;$('cNext').textContent=(f.base?'Base ':'')+Math.round(Math.hypot(dx,dz))+' m';
  $('arrow').style.transform='rotate('+normA(Math.atan2(dx,dz)-G.yaw)/DEG+'deg)';
  document.querySelectorAll('.gear').forEach(b=>b.classList.toggle('on',b.dataset.g===G.gear));
  const wd=G.wheelDeg;$('wheelTxt').textContent=Math.abs(wd)<8?'Straight':(wd>0?'Right ':'Left ')+Math.round(Math.abs(wd))+'°';
  const ln=Math.round(G.lean*100),lf=Math.round(G.leanFB*100);
  $('leanTxt').innerHTML=(Math.abs(ln)<5?'Center':(ln>0?'Right ':'Left ')+Math.abs(ln)+'%')+'<br>'+(Math.abs(lf)<5?'Level':(lf>0?'Fwd ':'Back ')+Math.abs(lf)+'%');
  $('leanDot').style.left=(50+G.lean*44)+'%';
  $('bTilt').classList.toggle('on',G.tiltOn);
  const tk=$('ticker');if(now()>G.msgUntil)tk.classList.add('off');
  if(now()>G.stuntUntil)$('stunt').classList.remove('on');
  if(G.alive&&G.depth>0){const k=G.depth/INTAKE;msg('Water '+G.depth.toFixed(2)+' m. Engine floods at '+INTAKE.toFixed(2)+' m',.4,k>.75);}
  if(G.alive&&!G.air){const m=margins();if(m.min<5*DEG)msg({L:'Tipping left. Lean right',R:'Tipping right. Lean left',B:'Going over backward. Ease off',F:'Going over the nose. Ease off'}[m.side],.5,true);}
}
function msg(t,sec,bad){const tk=$('ticker');tk.textContent=t;tk.classList.remove('off');tk.classList.toggle('bad',!!bad);G.msgUntil=now()+(sec||2.5);}

// =====================================================================
// sound
// =====================================================================
let AC=null,eng=null;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function startEngine(){const a=ac();if(!a||eng)return;const o=a.createOscillator(),o2=a.createOscillator(),lp=a.createBiquadFilter(),g=a.createGain();
  o.type='sawtooth';o2.type='square';lp.type='lowpass';lp.frequency.value=420;g.gain.value=0;o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(a.destination);o.start();o2.start();eng={o,o2,lp,g};}
function engineTick(){winchTick();weatherTick();if(!eng)return;const a=AC,t=a.currentTime,sp=Math.abs(G.air?G.vh:G.v);
  const rpm=clamp(.18+sp/26+G.throttle*.35+(G.spinOut||G.air?G.throttle*.3:0),0,1.3);
  eng.o.frequency.setTargetAtTime(32+rpm*95,t,.06);eng.o2.frequency.setTargetAtTime(16+rpm*47,t,.06);eng.lp.frequency.setTargetAtTime(300+rpm*900,t,.08);
  eng.g.gain.setTargetAtTime(G.snd&&G.alive&&G.started&&!(MODES[MODE].fuel&&G.fuel<=0)?.035+.05*G.throttle:0,t,.08);}
function tone(f,dur,type,vol,f2){const a=G.snd&&ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol||.08,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+.02);}
function noise(dur,vol,freq){const a=G.snd&&ac();if(!a)return;const n=Math.floor(a.sampleRate*dur),bf=a.createBuffer(1,n,a.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=bf;f.type='lowpass';f.frequency.value=freq||900;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(a.destination);s.start();}
function thump(k){noise(.18,.25*k+.05,260);tone(70,.18,'sine',.12*k+.03,40);}
function crashSnd(){noise(.9,.5,1400);tone(90,.6,'sawtooth',.08,35);}
// tow sounds: metal clank on hook and unhook, rope twang when it goes tight, a crack when it snaps,
// a hydraulic hiss for the wheel lift, and a winch motor that whines while it pulls
function clank(){noise(.1,.22,3200);tone(240,.09,'square',.04,170);setTimeout(()=>tone(330,.06,'square',.025,260),60);}
function twang(k){tone(110,.4,'sawtooth',.06*k+.02,48);noise(.2,.12*k,500);}
function ropeSnap(){noise(.28,.55,7000);tone(1500,.18,'sawtooth',.06,180);setTimeout(()=>noise(.15,.2,900),90);}
function hiss(){noise(.7,.12,6000);tone(180,.6,'triangle',.03,320);}
let WN=null;
let WXN=null;
function weatherTick(){const a=AC;if(!a)return;const on=G.snd&&G.started&&(WX==='rain'||WX==='dust'||WX==='snow');
  if(on&&!WXN){const n=a.sampleRate*2,bf=a.createBuffer(1,n,a.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=bf;s.loop=true;f.type='lowpass';g.gain.value=0;s.connect(f);f.connect(g);g.connect(a.destination);s.start();WXN={s,f,g};}
  if(!WXN)return;const t=a.currentTime;
  WXN.f.frequency.setTargetAtTime(WX==='rain'?2400:WX==='dust'?420+Math.abs(G.gust||0)*160:300,t,.2);
  WXN.g.gain.setTargetAtTime(!on?0:WX==='rain'?.05:WX==='dust'?.04+Math.abs(G.gust||0)*.02:.015,t,.3);}
function winchTick(){const a=AC;if(!a)return;const on=G.snd&&G.started&&G.winching;
  if(on&&!WN){const o=a.createOscillator(),o2=a.createOscillator(),lp=a.createBiquadFilter(),g=a.createGain();o.type='sawtooth';o2.type='square';lp.type='lowpass';lp.frequency.value=900;g.gain.value=0;
    o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(a.destination);o.start();o2.start();WN={o,o2,g};}
  if(!WN)return;const t=a.currentTime,f=110+G.winchP*90;
  WN.o.frequency.setTargetAtTime(f,t,.05);WN.o2.frequency.setTargetAtTime(f*1.5+Math.sin(t*30)*4,t,.05);WN.g.gain.setTargetAtTime(on?.045:0,t,.06);}
function chime(){tone(660,.15,'sine',.08);setTimeout(()=>tone(990,.25,'sine',.08),120);}
function warnBeep(){const m=margins();if(!G.alive||G.air||m.min>7*DEG)return;if(now()<G.warnT)return;G.warnT=now()+.12+m.min/(7*DEG)*.4;tone(1250,.06,'square',.03);}

// =====================================================================
// input. pointer events so the wheel and a pedal work at the same time
// =====================================================================
function setGear(g){if(!G.alive)return;if(g!=='N'&&Math.abs(G.v)>1.2&&Math.sign(G.v)!==(g==='D'?1:-1)){msg('Stop before you shift',1.5);return;}G.gear=g;}
function setupInput(){
  let wPid=null,wLast=0,wCx=0,wCy=0,lastTap=0;
  whC.addEventListener('pointerdown',e=>{e.preventDefault();try{whC.setPointerCapture(e.pointerId);}catch(_){}wPid=e.pointerId;
    const r=whC.getBoundingClientRect();wCx=r.left+r.width/2;wCy=r.top+r.height/2;wLast=Math.atan2(e.clientY-wCy,e.clientX-wCx);
    G.wheelHeld=true;G.centering=false;const n=performance.now();if(n-lastTap<300)G.centering=true;lastTap=n;});
  whC.addEventListener('pointermove',e=>{if(e.pointerId!==wPid)return;const dx=e.clientX-wCx,dy=e.clientY-wCy;if(dx*dx+dy*dy<144)return;
    const a=Math.atan2(dy,dx);G.wheelDeg=clamp(G.wheelDeg+normA(a-wLast)/DEG,-540,540);wLast=a;});
  const wEnd=e=>{if(e.pointerId!==wPid)return;wPid=null;G.wheelHeld=false;};
  whC.addEventListener('pointerup',wEnd);whC.addEventListener('pointercancel',wEnd);
  const hold=(el,fn)=>{
    el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch(_){}fn(true);el.classList.add('down');});
    const off=()=>{fn(false);el.classList.remove('down');};
    el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('lostpointercapture',off);
  };
  hold($('pGas'),v=>G.gas=v);hold($('pBrake'),v=>G.brake=v);
  hold($('lL'),v=>G.leanBtn=v?-1:0);hold($('lR'),v=>G.leanBtn=v?1:0);hold($('lF'),v=>G.leanBtnFB=v?1:0);hold($('lB'),v=>G.leanBtnFB=v?-1:0);
  document.querySelectorAll('.gear').forEach(b=>b.addEventListener('click',()=>setGear(b.dataset.g)));
  const CAMS=['driver','chase','top'],CAML={driver:'Driver',chase:'Chase',top:'Top'};
  $('bCam').addEventListener('click',()=>{G.cam=CAMS[(CAMS.indexOf(G.cam)+1)%CAMS.length];G.camP=null;G.look=0;$('bCam').textContent=CAML[G.cam];
    msg({driver:'Driver seat. Drag the view to look around, double tap to look ahead',chase:'Chase camera',top:'Top down camera'}[G.cam],2);});
  $('bTilt').addEventListener('click',()=>{if(G.tiltOn){G.tiltOn=false;msg('Tilt off. Use the arrows to lean',2);}else enableTilt();});
  $('bZero').addEventListener('click',()=>{G.tiltZero=G.tiltRaw;G.tiltFBZero=G.tiltFB;msg('Tilt zeroed. Hold the phone like this to sit straight',2.5);});
  $('bSnd').addEventListener('click',()=>{G.snd=!G.snd;$('bSnd').classList.toggle('on',G.snd);if(G.snd){ac();startEngine();}});
  $('bFlip').addEventListener('click',()=>{if(G.ended)return;if(Math.abs(G.v)>1&&G.alive){msg('Stop first',1.5);return;}flipBack();});
  $('bNew').addEventListener('click',openMenu);
  $('bEnd').addEventListener('click',()=>{if(G.ended)return;endRun();});
  $('bBoard').addEventListener('click',openBoard);

  $('bCan').addEventListener('click',()=>{if(!MODES[MODE].fuel||!INV.fuelcan||!G.alive||G.ended)return;if(G.fuel>.95){msg('Tank is full',1.5);return;}
    INV.fuelcan--;saveInv();G.fuel=Math.min(1,G.fuel+.5);G.outT=0;msg('Fuel can used. '+INV.fuelcan+' left',2);});$('garageClose').addEventListener('click',closeGarage);$('cBoard').addEventListener('click',openBoard);
  $('boardClose').addEventListener('click',()=>$('board').classList.remove('on'));
  $('bSubmit').addEventListener('click',submitScore);
  try{$('tagIn').value=localStorage.getItem('mobbyhill-tag')||'';}catch(e){}
  $('tagIn').addEventListener('input',()=>{$('tagIn').value=$('tagIn').value.toUpperCase().replace(/[^A-Z0-9 ]/g,'').slice(0,3);});
  $('cFlip').addEventListener('click',()=>{if(!G.ended)flipBack();});$('cNew').addEventListener('click',newRun);
  let vPid=null,vLx=0,vTap=0;
  cv.addEventListener('pointerdown',e=>{vPid=e.pointerId;vLx=e.clientX;try{cv.setPointerCapture(e.pointerId);}catch(_){}const n=performance.now();if(n-vTap<300)G.look=0;vTap=n;});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==vPid||G.cam!=='driver')return;G.look=clamp(G.look+(e.clientX-vLx)*.006,-2.2,2.2);vLx=e.clientX;});
  const vEnd=e=>{if(e.pointerId===vPid)vPid=null;};cv.addEventListener('pointerup',vEnd);cv.addEventListener('pointercancel',vEnd);
  const KM={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyQ:'leanL',KeyE:'leanR',KeyR:'leanF',KeyF:'leanB'};
  addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;const k=KM[e.code];if(k){K[k]=true;e.preventDefault();}
    if(e.code==='Digit1')setGear('D');if(e.code==='Digit2')setGear('N');if(e.code==='Digit3')setGear('R');if(e.code==='KeyC')$('bCam').click();});
  addEventListener('keyup',e=>{const k=KM[e.code];if(k)K[k]=false;});
}

// phone tilt. portrait uses gamma, landscape uses beta, sign follows the screen
function onOri(e){
  if(e.gamma==null&&e.beta==null)return;
  const ang=(screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:(window.orientation||0);
  let t,fb;if(ang===90){t=e.beta;fb=e.gamma;}else if(ang===270||ang===-90){t=-e.beta;fb=-e.gamma;}else if(ang===180){t=-e.gamma;fb=e.beta;}else{t=e.gamma;fb=-e.beta;}
  if(t==null||isNaN(t))return;
  const first=!G.tiltHave;G.tiltRaw=t;G.tiltFB=fb||0;G.tiltHave=true;if(first||G.zeroNext){G.tiltZero=t;G.tiltFBZero=G.tiltFB;G.zeroNext=false;}
}
function enableTilt(){
  const on=()=>{G.tiltOn=true;G.zeroNext=true;addEventListener('deviceorientation',onOri);msg('Tilt on. Tip the phone to lean the driver',2.5);
    setTimeout(()=>{if(!G.tiltHave){G.tiltOn=false;msg('No tilt sensor found. Use the arrows to lean',3);}},1500);};
  if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){
    DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted')on();else msg('Tilt not allowed. Use the arrows to lean',3);}).catch(()=>msg('Tilt not allowed. Use the arrows to lean',3));
  }else on();
}

// =====================================================================
// main loop
// =====================================================================
let last=now(),acc=0;
function frame(){
  const t=now();let dt=Math.min(.05,t-last);last=t;
  if(G.started){acc+=dt;const h=1/120;while(acc>=h){step(h);acc-=h;}}
  G.shake=Math.max(0,G.shake-dt*1.5);fxStep(dt);
  render(dt);hud(dt);engineTick();warnBeep();
  requestAnimationFrame(frame);
}
function setPlay(m,land){MODE=m;LAND=land||LAND;CLIMBT=MODES[m].climb;SC=LAND==='forest'?11:26;SPATH=LAND==='dunes'?[-1,-1,5,6,-1,7]:[-1,4,5,6,-1,7];G.best=bestFor(comboKey());
  ROCKS.clear();DECOR.clear();COINS.clear();LOGS.clear();makeHikers();makeJobs();buildModel();saveOpts();renderMenu();}
function setMode(m){setPlay(m,LAND);}
function baseOf(m){return MODES[m].recovery?'recovery':MODES[m].rescue?'rescue':MODES[m].climb?'climb':'trail';}
function modeKey(base,fuel){if(base==='recovery')return fuel?'recoveryfuel':'recovery';return base==='climb'?(fuel?'climbfuel':'climb'):base==='rescue'?(fuel?'rescuefuel':'rescue'):(fuel?'fuel':'trail');}
function renderMenu(){
  const lb=$('lands');lb.replaceChildren();
  for(const l in LANDS){const b=document.createElement('button');b.textContent=LANDS[l].n;b.className=l===LAND?'on':'';b.addEventListener('click',()=>setPlay(MODE,l));lb.appendChild(b);}
  const vb=$('vehs');vb.replaceChildren();
  for(const v in VEHS){const b=document.createElement('button'),own=ownsVeh(v);b.textContent=VEHS[v].n+(own?'':'  ·  locked');b.className=v===VK?'on':own?'':'lk';
    b.addEventListener('click',()=>setVehicle(v));vb.appendChild(b);}
  const ub=$('unlock');ub.classList.toggle('on',!!VPEND);
  if(VPEND){const pr=VEHPRICE[VPEND],have=TOK.bal;
    $('unlockTxt').textContent=!ACC.tok?'Unlock '+VEHS[VPEND].n+' for '+pr+' tokens. Sign in below to use tokens. Unlocks stay on your account.':have===null?'Unlock '+VEHS[VPEND].n+' for '+pr+' tokens. Token server unreachable right now.':
      have>=pr?'Unlock '+VEHS[VPEND].n+' for '+pr+' tokens? You have '+have+'.':'Unlock '+VEHS[VPEND].n+' for '+pr+' tokens. You have '+have+'. Tokens refill 1000 every week.';
    $('unlockYes').disabled=have===null||have<pr;$('unlockYes').textContent='Unlock  '+pr;}
  const box=$('modes');box.replaceChildren();const fuel=MODES[MODE].fuel,cur=baseOf(MODE);
  for(const base of['trail','climb','rescue','recovery']){const b=document.createElement('button');b.textContent=MODES[base].n;b.className=cur===base?'on':'';
    b.addEventListener('click',()=>setPlay(modeKey(base,fuel)));box.appendChild(b);}
  $('modeNote').textContent=MODES[MODE].note;$('vehNote').textContent=VEHS[VK].note;
  $('tWx').textContent='Weather: '+(WXPICK==='random'?'Random':WXS[WXPICK].n);$('tWx').classList.toggle('on',WXPICK!=='clear');
  $('tFuel').textContent='Fuel challenge '+(fuel?'on':'off');$('tFuel').classList.toggle('on',fuel);
  $('tGhost').textContent='Ghost '+(OPT.ghost?'on':'off');$('tGhost').classList.toggle('on',OPT.ghost);
  $('tDmg').textContent='Damage '+(OPT.damage?'on':'off');$('tDmg').classList.toggle('on',OPT.damage);
  $('sBest').textContent=VEHS[VK].s+'  ·  Best '+playName()+': '+bestText()+(OPT.damage&&SHOP.dmg>.005?'  ·  Damage '+Math.round(SHOP.dmg*100)+'%':'');
  $('sTok').textContent=tokText();
  $('acOut').style.display=ACC.tok?'none':'';$('acOn').style.display=ACC.tok?'':'none';$('acWho').textContent='Signed in as '+ACC.name;
  $('sTilt').textContent=G.tiltOn?'Start':'Start with tilt';$('sPlain').style.display=G.tiltOn?'none':'';
}
function openMenu(){G.started=false;renderMenu();$('start').classList.remove('hide');tokRefresh(renderMenu);}
$('unlockNo').addEventListener('click',()=>{VPEND=null;renderMenu();});
$('unlockYes').addEventListener('click',()=>{const k=VPEND;if(!k||!ACC.tok||TOK.busy)return;TOK.busy=true;$('unlockTxt').textContent='Spending tokens...';
  api('mh-wallet','POST',{item:'veh-'+k}).then(r=>{TOK.busy=false;
    if(r&&r.ok){TOK.bal=r.balance;if(!ACC.unl.includes('veh-'+k)){ACC.unl.push('veh-'+k);saveAcc();}VPEND=null;setVehicle(k);return;}
    if(r&&typeof r.balance==='number')TOK.bal=r.balance;renderMenu();
    $('unlockTxt').textContent={not_enough_tokens:'Not enough tokens',slow_down:'One second, then try again',offline:'Token server unreachable'}[r&&r.error]||'Not unlocked ('+((r&&r.error)||'error')+')';});});
function acMsg(t){$('acMsg').textContent=t;}
const ACERR={bad_email:'That email does not look right',bad_code:'That code did not match. Check the newest email.',bad_token:'Sign in did not finish, try again',
  slow_down:'Too many tries. Wait a few minutes.',offline:'Account server unreachable',service_unavailable:'Account server busy, try again',email_failed:'The code email did not send, try again',
  payments_not_configured:'Purchases are not open yet',checkout_failed:'Checkout did not open, try again'};
function acDone(r){if(r&&r.ok){ACC={tok:r.token,name:r.name,unl:[]};saveAcc();acMsg('Signed in');tokRefresh(renderMenu);renderMenu();return true;}
  acMsg(ACERR[r&&r.error]||'Did not work ('+((r&&r.error)||'error')+')');return false;}
$('acSend').addEventListener('click',()=>{const email=$('acEmail').value.trim();if(!email)return acMsg('Type your email first');
  $('acSend').disabled=true;acMsg('Sending code...');
  api('mh-auth','POST',{action:'send',email}).then(r=>{$('acSend').disabled=false;
    if(r&&r.ok){$('acCodeRow').style.display='';$('acSend').textContent='Send again';acMsg('Code sent to '+email+'. Type it above.');$('acCode').focus();}
    else acMsg(ACERR[r&&r.error]||'Code did not send ('+((r&&r.error)||'error')+')');});});
$('acVerify').addEventListener('click',()=>{const email=$('acEmail').value.trim(),code=$('acCode').value.trim();if(!code)return acMsg('Type the code from the email');
  $('acVerify').disabled=true;acMsg('Checking code...');
  api('mh-auth','POST',{action:'verify',email,code}).then(r=>{$('acVerify').disabled=false;if(acDone(r))$('acCode').value='';});});
// Outside providers turned on in Supabase show up here as buttons.
const PNAME={github:'GitHub',discord:'Discord',apple:'Apple',gitlab:'GitLab',twitch:'Twitch',spotify:'Spotify',slack:'Slack',azure:'Microsoft',twitter:'X',facebook:'Facebook',linkedin_oidc:'LinkedIn',bitbucket:'Bitbucket',notion:'Notion',zoom:'Zoom',kakao:'Kakao',keycloak:'Keycloak',figma:'Figma',workos:'WorkOS'};
let AUTHZ='';
function loadProviders(){api('mh-auth').then(r=>{const box=$('acProv');box.replaceChildren();if(!(r&&r.ok))return;AUTHZ=r.authorize;
  for(const p of r.providers||[]){if(!PNAME[p])continue;const b=document.createElement('button');b.textContent='Sign in with '+PNAME[p];
    b.addEventListener('click',()=>{const back=location.origin+location.pathname;window.open(AUTHZ+'?provider='+encodeURIComponent(p)+'&redirect_to='+encodeURIComponent(back),'_blank');acMsg('Finish signing in on the new tab.');});
    box.appendChild(b);}});}
// A provider sign in comes back to the game with a Supabase token in the address. Swap it for a game session.
(function(){const h=new URLSearchParams(location.hash.slice(1));const at=h.get('access_token');if(!at)return;
  history.replaceState(null,'',location.pathname+location.search);acMsg('Finishing sign in...');
  api('mh-auth','POST',{action:'exchange',access_token:at}).then(r=>{if(acDone(r)&&window.opener)acMsg('Signed in. You can close this tab.');});})();
window.addEventListener('storage',e=>{if(e.key!=='mobbyhill-acct')return;
  try{const a=JSON.parse(e.newValue||'null');if(a&&a.tok&&a.tok!==ACC.tok){ACC={tok:a.tok,name:String(a.name||''),unl:[]};acMsg('Signed in');tokRefresh(renderMenu);renderMenu();}}catch(x){}});
loadProviders();
$('acOff').addEventListener('click',()=>signOut(false));
let PAYPOLL=0;
$('acBuy').addEventListener('click',()=>{if(!ACC.tok)return;const w=window.open('','_blank');acMsg('Opening checkout...');$('acBuy').disabled=true;
  api('mh-buy','POST',{}).then(r=>{$('acBuy').disabled=false;
    if(!(r&&r.ok&&r.url)){if(w)w.close();acMsg(ACERR[r&&r.error]||'Checkout did not open ('+((r&&r.error)||'error')+')');return;}
    if(w)w.location.href=r.url;else location.href=r.url;
    acMsg('Finish paying in the new tab. Tokens show here when it clears.');
    const start=TOK.bal;let n=0;clearInterval(PAYPOLL);
    PAYPOLL=setInterval(()=>{if(++n>60||!ACC.tok){clearInterval(PAYPOLL);return;}
      tokRefresh(()=>{renderMenu();if(TOK.bal!==null&&start!==null&&TOK.bal>start){clearInterval(PAYPOLL);acMsg('Payment cleared. +'+(TOK.bal-start)+' tokens');}});},5000);});});
$('tWx').addEventListener('click',()=>{const L=['clear','random','rain','fog','dust','snow'];WXPICK=L[(L.indexOf(WXPICK)+1)%L.length];saveOpts();renderMenu();});
$('tGhost').addEventListener('click',()=>{OPT.ghost=!OPT.ghost;saveOpts();renderMenu();});
$('tFuel').addEventListener('click',()=>{setPlay(modeKey(baseOf(MODE),!MODES[MODE].fuel));});
$('sStore').addEventListener('click',openGarage);
$('tDmg').addEventListener('click',()=>{OPT.damage=!OPT.damage;saveOpts();renderMenu();});
function begin(tilt){$('start').classList.add('hide');G.started=true;ac();startEngine();if(tilt&&!G.tiltOn)enableTilt();rollWeather();resetRig(true);if(WX!=='clear')setTimeout(()=>msg(WXS[WX].note,4),3200);msg('Shift to D and hold Gas',3);}
$('sTilt').addEventListener('click',()=>begin(true));$('sPlain').addEventListener('click',()=>begin(false));
setPlay(MODE,LAND);tokRefresh(renderMenu);
setupInput();resetRig(true);requestAnimationFrame(frame);
