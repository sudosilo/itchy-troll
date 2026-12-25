/* BLUE PHONE EDIT: Blue Belt drawing, saving, controls and screens. */
(()=>{
const HOST=window.BBHost||null; /* set only by a store build, see tools/bluebelt-build.js */
const {SHOES}=BBEngine,INK='#1d2433',BLUE='#2f7de1',BLUE2='#1b5fbf',$=id=>document.getElementById(id);
const PAL=[{bg:'#e6effb',far:'#d3e1f5',mid:'#bfd2ee',tile:'#5470a0',seam:'#48628f',top:'#2f7de1',cur:'#8fa9d6'},
{bg:'#fdeedd',far:'#fbdcbd',mid:'#f3c49b',tile:'#b8694d',seam:'#a35a40',top:'#e9956a',cur:'#d99a78'},
{bg:'#e3f5ef',far:'#cbeadf',mid:'#addacb',tile:'#4d8b80',seam:'#417a70',top:'#7cc9ba',cur:'#79b5a7'},
{bg:'#efebf8',far:'#ddd5ee',mid:'#c6bbe0',tile:'#6d678c',seam:'#5e587c',top:'#a79fd0',cur:'#9b92c2'}];
/* ---------- save ---------- */
const KEY='bluebelt-save',OLD='bluebelt-v1',OLDNAMES=['Long Hallway','The Chimney','Searchlight Yard','Crossfire Tower','Dojo Floor','Ceiling Eye','Tall Order','Crossfire Room'];
const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
const store=HOST?HOST.store:localStorage;
const BELTS=[{id:'blue',name:'Blue',days:0,color:BLUE},{id:'green',name:'Green',days:1,color:'#2f9e58'},{id:'orange',name:'Orange',days:3,color:'#f08a24'},{id:'purple',name:'Purple',days:5,color:'#8b5bd6'},{id:'red',name:'Red',days:8,color:'#d8432f'},{id:'gold',name:'Gold',days:12,color:'#e8b923'}];
const fresh=()=>({lv:{},ghost:{},ouches:0,saves:0,shoe:'big',belt:'blue',day:0,days:0,row:0,last:0,ended:false,rack:null,basket:0,aim:0,story:{},set:{sound:true,music:true,clumsy:HOST?.35:1,shake:!calm,ghost:true,lefty:false}});
let sv=fresh();
try{const raw=store.getItem(KEY);if(raw){const o=JSON.parse(raw);sv={...sv,...o,set:{...sv.set,...(o.set||{})}}}
else{const o=JSON.parse(localStorage.getItem(OLD)||'null');if(o){sv.ouches=o.ouches||0;Object.keys(o.cleared||{}).forEach(i=>{if(OLDNAMES[i])sv.lv[OLDNAMES[i]]={done:1}})}}
if(HOST)sv.ghost=JSON.parse(localStorage.getItem(KEY+'-ghosts')||'{}')}catch(e){}
/* a store save has a size limit, so there the ghosts stay on the device */
function save(){try{if(HOST){store.setItem(KEY,JSON.stringify({...sv,ghost:{}}));localStorage.setItem(KEY+'-ghosts',JSON.stringify(sv.ghost))}else store.setItem(KEY,JSON.stringify(sv))}catch(e){try{sv.ghost={};if(!HOST)store.setItem(KEY,JSON.stringify(sv))}catch(_){}}}
const rec=n=>sv.lv[n]||(sv.lv[n]={});
const bits=n=>{let c=0;while(n){c+=n&1;n>>>=1}return c};
const goldTotal=()=>LEVELS.reduce((a,l)=>a+bits((sv.lv[l.name]||{}).gold||0),0);
const stripes=()=>LEVELS.reduce((a,l)=>{const r=sv.lv[l.name]||{};return a+(r.done?1:0)+(r.all?1:0)+(r.fast?1:0)},0);
const shoeNow=()=>SHOES.find(s=>s.id===sv.shoe)||SHOES[0],beltNow=()=>(BELTS.find(b=>b.id===sv.belt&&sv.days>=b.days)||BELTS[0]).color;
/* one level and one pair of loaner shoes a day, the same for everybody */
/* BLUE PHONE EDIT: the career. Belts he found, the rack he smashes them on, and what he has learned */
const {TIERS,CAPS,LESSONS,STORY}=CAREER,LAST=WORLDS.map((w,k)=>LEVELS.map(l=>l.world).lastIndexOf(k)),tests=()=>LAST.filter(i=>(sv.lv[LEVELS[i].name]||{}).done).length,cap=()=>CAPS[tests()];
if(!sv.rack){let n=1;LEVELS.forEach(l=>{const r=sv.lv[l.name];if(r&&r.done){n+=1+(r.all?1:0)+(r.fast?1:0);sv.story[l.name]=1;sv.story['+'+l.name]=1}});const q=CAREER.pack(n,cap());sv.rack=q.grid;sv.basket=q.basket;if(q.grid.some(v=>v>2))sv.story.blue=1}
/* BLUE PHONE EDIT: the levels got big. Belts, stripes and shoes he has stay his, old times and old ghosts ran a shorter way so they go */
const OLDCOST={flip:12,bunny:30,skate:55,moon:85,clown:120,ninja:160};
if(!sv.big){const n=goldTotal();sv.kept=SHOES.filter(s=>OLDCOST[s.id]&&n>=OLDCOST[s.id]).map(s=>s.id);for(const k in sv.lv)delete sv.lv[k].best;sv.ghost={};sv.big=1}
const ownsShoe=s=>goldTotal()>=s.cost||(sv.kept||[]).includes(s.id);
const worn=()=>CAREER.worn(sv.rack),best=()=>worn()[0]||1,beltCol=t=>t===8?'hsl('+tick*3%360+' 85% 55%)':TIERS[t].color;
function addBelts(n){const q=CAREER.hang(sv.rack,sv.basket+n,Math.random);sv.rack=q.grid;sv.basket=q.basket}
const over=()=>!$('rack').hidden||!$('story').hidden;
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const todays=()=>{let h=(today()*2654435761)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return{lvl:h%LEVELS.length,shoe:SHOES[1+((h>>>8)%(SHOES.length-2))]}};
/* ---------- screen ---------- */
const cv=$('game'),cx=cv.getContext('2d');
let W=0,H=0,T=30,VH=0,portrait=true,camX=0,camY=0;
let g,lvl=0,mode='title',parts=[],bubbles=[],trail=[],ghost=null,shake=0,freezeWin=0,tick=0,runMask=0,newShoes=[],lastStep=0,daily=false,loan=null,busy=false,live=false,prev=null,tutM=0,tutJ=0,rings=[],flip=0,tools=false,usedN=0,repeat=false;
function resize(){const d=Math.min(2.5,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);
portrait=H>W;const touch=!document.body.classList.contains('notouch');VH=portrait?H-(touch?172:40):H;T=Math.max(24,Math.floor(portrait?Math.min(VH/12.5,W/9.4):Math.min(VH/9.6,W/14.5)));if(g)camera(true)}
function camera(snap){const p=g.p,vw=W/T,vh=VH/T;let tx=p.x+p.w/2-vw/2+p.vx*9,ty=p.y+p.h/2-vh*.55;
tx=g.COLS<=vw?(g.COLS-vw)/2:Math.max(0,Math.min(g.COLS-vw,tx));/* sideways on a phone, lift the floor above the thumb buttons */
const lift=!portrait&&touchOn()?106/T:0;ty=g.ROWS+lift<=vh?(g.ROWS+lift-vh)/2:Math.max(portrait?-2.4:-1.2,Math.min(g.ROWS+lift-vh,ty));
if(snap){camX=tx;camY=ty}else{camX+=(tx-camX)*.12;camY+=(ty-camY)*.12}}
const px=v=>(v-camX)*T,py=v=>(v-camY)*T;
/* ---------- run ---------- */
const FX={jump:1,walljump:1,land:1,switch:1,spotted:1,shoot:1,ping:1,spring:1,crack:1,crumble:1,stomp:1,wobble:1,save:1,shoeoff:1,shoeon:1,ouch:1,win:1,gong:1,revolve:1,sucked:1,throw:1,hit:1,clink:1,smoke:1,grab:1,drop:1,boxed:1,belt:1};
const puff=(x,y,n,c,v=.15,l=25)=>{for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*v*1.4,vy:-Math.random()*v,life:l,c})};
function emit(t,d={}){if(FX[t])BBAudio.play(t);const p=g&&g.p;
if(t==='wobble'){if((sv.saves||0)<3)toast(touchOn()?'He is tipping. Tap JUMP to catch him':'He is tipping. Press jump to catch him');return}
if(t==='save'){sv.saves=(sv.saves||0)+1;bubbles.push({x:p.x+p.w/2,y:p.y-.25,t:'SAVED IT',life:50});puff(p.x+p.w/2,p.y+p.h,8,beltNow(),.16,26);return}
if(t==='grab'){if(!(sv.told||{})[d.kind]){sv.told={...sv.told,[d.kind]:1};const k=touchOn()?'Tap the button over JUMP':'Press X';toast(d.kind==='star'?'A throwing star. '+k+' to throw it':d.kind==='smoke'?'Smoke. '+k+' and nobody sees him':d.kind==='umbrella'?'An umbrella. Hold it and he floats':'A box. '+k+' to put it down')}toolBtn();return}
if(t==='throw'||t==='drop'){toolBtn();return}
if(t==='hit'){sv.aim++;g.aim=CAREER.spread(sv.aim);puff(d.x,d.y,12,'#e8b923',.2,28);bubbles.push({x:d.x,y:d.y-.6,t:{dummy:'BONK',lamp:'LIGHTS OUT',robot:'CLONK',switch:'CLICK',gong:'BONG',big:'HEY!'}[d.kind],life:46});if(d.kind==='dummy'&&g.dummies)toast(g.dummies+(g.dummies===1?' dummy':' dummies')+' to go');return}
if(t==='smoke'){puff(d.x,d.y,20,'#dfe6f2',.22,40);return}if(t==='boxed'){puff(d.x+.5,d.y+1,8,'#c4d3e6',.12,18);return}if(t==='clink'||t==='back'){puff(d.x,d.y,4,'#c7cedb',.1,14);return}
if(t==='belt'){puff(d.x,d.y,22,beltCol(1),.26,40);bubbles.push({x:d.x,y:d.y-.6,t:'A BELT!',life:70});toast((rec(g.def.name).belt?'He already has this one':'Get out and it is his'));return}
if(t==='ouch'){sv.ouches++;if(g.held)toolBtn();bubbles.push({x:p.x+p.w/2,y:p.y-.25,t:'OUCH!',life:60});puff(p.x+p.w/2,p.y+p.h,10,'#9fb4cf');toast(d.msg);if(sv.set.shake)shake=9;try{if(navigator.vibrate&&sv.set.shake)navigator.vibrate(35)}catch(e){}}
else if(t==='gold'){BBAudio.play('gold',bits(runMask));runMask|=1<<d.i;puff(d.x,d.y,9,'#e8b923');hud();const e=$('hGold');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}
else if(t==='switch'){puff(d.x+.5,d.y+.5,18,BLUE,.24,35);toast('The door is open');hud()}
else if(t==='land')puff(p.x+p.w/2,p.y+p.h,4,'#c4d3e6',.1,16);
else if(t==='crumble')puff(d.x+.5,d.y+.5,10,PAL[g.def.world].tile,.16,30);
else if(t==='ping')puff(d.x,d.y,5,'#e0563b',.1,14);
else if(t==='stomp')puff(d.x,d.y-.3,8,'#8a94a6');
else if(t==='gong'){puff(d.x+.5,d.y+.4,16,'#e8b923',.26,32);rings.push({x:d.x+.5,y:d.y+.45,k:0});shake=sv.set.shake?6:0;toast('Guards are seeing stars. Go')}
else if(t==='revolve'){puff(d.x+.5,d.y+.6,9,'#fff',.16,22);flip=8}
else if(t==='sucked'){sv.ouches++;bubbles.push({x:p.x+p.w/2,y:p.y-.25,t:'PTOO!',life:60});puff(p.x+.3,p.y+.5,22,'#9fb4cf',.3,36);toast(d.msg);if(sv.set.shake)shake=14;camera(true);prev=null}
else if(t==='mark'){BBAudio.play('shoeon');puff(d.x,d.y,14,BLUE,.2,30);toast('Safe spot. It spits him out here now')}
else if(t==='shoeoff'||t==='shoeon'){toast(d.msg);hud()}
else if(t==='hint')toast(d.msg);
else if(t==='win')won()}
function load(i){lvl=(i+LEVELS.length)%LEVELS.length;const def=LEVELS[lvl];g=null;parts=[];bubbles=[];trail=[];runMask=0;shake=0;freezeWin=0;
prev=null;g=BBEngine.make(def,{emit,shoe:loan||shoeNow(),clumsy:sv.set.clumsy,trip:TIERS[best()].trip,long:best()<3,aim:CAREER.spread(sv.aim)});tools=g.items.length>0||def.map.some(r=>r.includes('X'));ghost=sv.ghost[def.name]||null;sv.last=lvl;
$('win').hidden=true;$('toast').style.opacity=0;rings=[];flip=0;BBAudio.world(def.world);BBAudio.rush(!!def.chase);camera(true);hud();toolBtn()}
function start(i,o){if(busy)return;daily=!!(o&&o.daily);loan=(o&&o.shoe)||null;load(i);mode='play';document.body.classList.remove('idle');$('title').hidden=true;$('hud').hidden=false;menuOpen(false);$('rack').hidden=true;save();const tale=!daily&&!loan&&!sv.story[g.def.name]&&STORY[g.def.name];if(tale){sv.story[g.def.name]=1;save();tell(tale)}else if(daily)toast('Loaner shoes today: '+loan.name);else if(lvl&&LEVELS[lvl-1].world!==g.def.world)toast('Welcome to '+WORLDS[g.def.world].replace('The','the'))}
const again=()=>{if(daily||loan)start(lvl,{daily,shoe:loan});else start(lvl)};
function goToday(){const t=todays();start(t.lvl,{daily:true,shoe:t.shoe})}
function goTitle(){daily=false;loan=null;mode='title';$('tToday').classList.toggle('new',sv.day!==today());document.body.classList.add('idle');$('title').hidden=false;$('hud').hidden=true;$('win').hidden=true;$('rack').hidden=true;$('story').hidden=true;menuOpen(false);$('toast').style.opacity=0;$('playBtn').textContent=Object.keys(sv.lv).some(k=>sv.lv[k].done)?'KEEP GOING':'START CAREER';$('tBelts').classList.toggle('new',CAREER.pairs(sv.rack,cap()))}
const nextUp=()=>{if(!(sv.lv[LEVELS[sv.last]?.name]||{}).done)return sv.last;const i=LEVELS.findIndex(l=>!(sv.lv[l.name]||{}).done);return i<0?sv.last:i};
function party(){const p=g.p,C=[BLUE,'#e8b923','#e0563b','#19a7a0','#fff'];for(let i=0;i<46;i++)parts.push({x:p.x+.3,y:p.y+.2,vx:(Math.random()-.5)*.34,vy:-.1-Math.random()*.24,life:40+Math.random()*40,c:C[i%5]})}
function won(){party();const d=g.def,r=rec(d.name);repeat=!!r.done;const had=[r.done,r.all,r.fast,r.belt],t=g.time/60,before=goldTotal(),all=g.golds.every(c=>c.got),fast=t<=d.par;
r.done=1;r.gold=(r.gold||0)|runMask;if(all)r.all=1;if(fast)r.fast=1;const isBest=!r.best||t<r.best;if(g.gotBelt)r.belt=1;const extra=[r.done,r.all,r.fast,r.belt].filter((v,i)=>v&&!had[i]).length+(daily&&sv.day!==today()?1:0);addBelts(extra);if(isBest){r.best=Math.round(t*100)/100;if(trail.length<2600)sv.ghost[d.name]=trail}
if(r.few===undefined||g.ouches<r.few)r.few=g.ouches;
const now=goldTotal();let belt=null;if(daily&&sv.day!==today()){sv.row=sv.day===today()-1?sv.row+1:1;sv.day=today();sv.days++;belt=BELTS.find(b=>b.days===sv.days)}
if(HOST&&(all&&fast||LAST.includes(lvl)))HOST.happy();newShoes=SHOES.filter(s=>s.cost>before&&s.cost<=now&&!(sv.kept||[]).includes(s.id));save();
const got=g.golds.filter(c=>c.got).length,mk=(i,on,s)=>{$('m'+i).classList.toggle('on',on);$('m'+i).lastChild.textContent=s};
mk(0,true,'Got out');mk(1,all,'Gold '+got+' of '+g.golds.length);mk(2,fast,t.toFixed(1)+'s, beat '+d.par+'s');
$('wTitle').textContent=daily?'Done for today':d.name+', done';
const o=g.ouches;$('wText').textContent=belt?'New belt: '+belt.name+'. Tie it on under Shoes and belts.':daily?(sv.row>1?sv.row+' days in a row. ':'')+'Fresh level and fresh shoes tomorrow.':newShoes.length?'New shoes: '+newShoes.map(s=>s.name).join(', ')+'. Try them on in the menu.':o===0?'Not one ouch. Who is this guy?':o===1?'One ouch. Practically graceful.':o+' ouches. He walked off every one.';
if(extra)$('wText').textContent=(extra===1?'He earned a white belt. ':'He earned '+['','','two','three','four','five'][extra]+' white belts. ')+(CAREER.pairs(sv.rack,cap())?'Some are ready to smash. ':'')+(belt||newShoes.length?$('wText').textContent:'');$('wBelts').classList.toggle('new',CAREER.pairs(sv.rack,cap()));
$('wNext').textContent=daily?'Back to the levels':lvl===LEVELS.length-1?'See what is inside':'Next level';freezeWin=42}
/* the store build may show an ad here, between two levels and nowhere else */
function ad(kind,then){if(busy)return;busy=true;document.body.classList.add('busy');HOST.ad(kind,()=>BBAudio.mute(true),ok=>{BBAudio.mute(HOST.muted);busy=false;document.body.classList.remove('busy');last=performance.now();then(ok)})}
function afterWin(){if(busy)return;if(HOST&&(daily||lvl>1))ad('midgame',goOn);else goOn()}
function goOn(){const k='+'+g.def.name;if(!daily&&!sv.story[k]&&STORY[k]){sv.story[k]=1;save();$('win').hidden=true;tell(STORY[k],goOn);return}
if(daily){start(nextUp());return}if(lvl===LEVELS.length-1){sv.ended=true;save();mode='end';tick=0;parts=[];document.body.classList.add('idle');$('win').hidden=true;$('hud').hidden=true}else start(lvl+1)}
/* ---------- controls ---------- */
const keys={l:false,r:false,j:false},pad={l:false,r:false,j:false,t:false},joy={l:false,r:false,j:false};
const held=k=>keys[k]||pad[k]||joy[k],playing=()=>mode==='play'&&!busy&&!isOpen()&&!over()&&$('win').hidden;
const press=()=>{if(playing()&&g)g.press();else if(mode==='end'&&tick>90)goTitle()};
const useIt=()=>{if(playing()&&g){usedN=1;if(!g.use()&&g.can()==='')toast('His hands are empty');toolBtn()}};
const CM={KeyA:'l',KeyD:'r',KeyW:'j'},touchOn=()=>!document.body.classList.contains('notouch');
const KM={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowUp:'j',' ':'j',w:'j',W:'j',z:'j',Z:'j'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;touchMode(false);if(busy){e.preventDefault();return}
if(!$('story').hidden){if(['Enter',' ','ArrowRight','Escape'].includes(e.key)&&!e.repeat)$('sNext').click();e.preventDefault();return}
if(!$('rack').hidden){const k={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',a:'l',d:'r',w:'u',s:'d'}[e.key];if(k&&!e.repeat)shove(k);else if(['Enter',' ','Escape'].includes(e.key)&&!e.repeat)rackShut();if(k||e.key===' '||e.key==='Enter')e.preventDefault();return}
if(['KeyX','KeyF','KeyE','ShiftLeft','ShiftRight'].includes(e.code)&&!e.repeat&&playing()){useIt();e.preventDefault();return}
if((e.key==='p'||e.key==='P'||(e.key==='Escape'&&!HOST))&&!e.repeat){if($('win').hidden)menuOpen(!isOpen(),mode==='play'?'secRun':null);e.preventDefault();return}
if((e.key==='r'||e.key==='R')&&!e.repeat&&mode==='play'&&!isOpen()&&$('win').hidden){load(lvl);return}
if((e.key==='Enter'||e.key===' ')&&!e.repeat&&!(e.target.closest&&e.target.closest('button,summary'))){if(mode==='title'&&!isOpen()){start(nextUp());e.preventDefault();return}if(!$('win').hidden){afterWin();e.preventDefault();return}}
const k=CM[e.code]||KM[e.key];if(k&&!isOpen()){if(k==='j'&&!keys.j)press();keys[k]=true;if(!(e.target.closest&&e.target.closest('button')))e.preventDefault()}});
addEventListener('keyup',e=>{const k=CM[e.code]||KM[e.key];if(k)keys[k]=false});
const padEls={l:$('bl'),r:$('br'),j:$('bj'),t:$('bt')},ptrs=new Map();
function padAt(x,y,prev){const L=padEls.l.getBoundingClientRect(),R=padEls.r.getBoundingClientRect(),J=padEls.j.getBoundingClientRect(),m=24;
if(tools){const Q=padEls.t.getBoundingClientRect();if(x>=Q.left-12&&x<=Q.right+12&&y>=Q.top-12&&y<=Q.bottom+2)return't'}
if(prev==='t')return't';
if(x>=J.left-m&&x<=J.right+m&&y>=J.top-(tools?4:m)&&y<=J.bottom+m)return'j';
const lo=Math.min(L.left,R.left),hi=Math.max(L.right,R.right),ind=x>=lo-m&&x<=hi+m&&y>=L.top-m*2&&y<=L.bottom+m*2,stick=(prev==='l'||prev==='r')&&x>=lo-m*3&&x<=hi+m*3&&y>=L.top-m*4;
return ind||stick?(x<(lo+hi)/2?'l':'r'):null}
function sync(){const w={l:false,r:false,j:false,t:false};ptrs.forEach(v=>{if(v)w[v]=true});if(w.j&&!pad.j)press();if(w.t&&!pad.t)useIt();for(const k in w){pad[k]=w[k];padEls[k].classList.toggle('on',w[k])}}
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchMode(true);if(mode==='end'&&tick>90){goTitle();return}
if(over())return;
if(isOpen()&&!e.target.closest('#menu,#menuBtn')){menuOpen(false);return}
if(!playing()||e.target.closest('#menu,#menuBtn,#win'))return;let k=padAt(e.clientX,e.clientY,null);if(k===null&&!e.target.closest('.pad')){if(e.pointerType!=='touch')return;k=null}
ptrs.set(e.pointerId,k);sync();try{e.target.releasePointerCapture(e.pointerId)}catch(_){}e.preventDefault()},{passive:false});
document.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,padAt(e.clientX,e.clientY,ptrs.get(e.pointerId)));sync()});
const up=e=>{if(ptrs.delete(e.pointerId))sync()};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
document.addEventListener('contextmenu',e=>e.preventDefault());
let joyMenu=false,joyUse=false;
function pollJoy(){if(busy)return;let p=null;try{p=[...(navigator.getGamepads?navigator.getGamepads():[])].find(q=>q&&q.connected)}catch(e){}
if(!p){joy.l=joy.r=joy.j=false;return}const b=i=>!!(p.buttons[i]&&p.buttons[i].pressed),x=p.axes[0]||0,j=b(0)||b(1);
joy.l=x<-.35||b(14);joy.r=x>.35||b(15);if(j&&!joy.j){if(mode==='title'&&!isOpen())start(nextUp());else if(!$('win').hidden)afterWin();else press()}joy.j=j;
if(!$('story').hidden){if(j&&!joyUse)$('sNext').click();joyUse=j;joy.j=j;return}
if(!$('rack').hidden){const k=b(14)||x<-.6?'l':b(15)||x>.6?'r':b(12)||(p.axes[1]||0)<-.6?'u':b(13)||(p.axes[1]||0)>.6?'d':'';if(k&&!joyUse)shove(k);if(b(1)&&!joyUse)rackShut();joyUse=!!k||b(1);joy.j=j;return}
if(b(2)&&!joyUse)useIt();joyUse=b(2);
if(b(9)&&!joyMenu&&$('win').hidden)menuOpen(!isOpen(),'secRun');joyMenu=b(9)}
function touchMode(on){const was=!document.body.classList.contains('notouch');if(on!==was){document.body.classList.toggle('notouch',!on);resize()}}
function letGo(){for(const k in keys)keys[k]=false;ptrs.clear();sync()}
addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden){letGo();if(playing())menuOpen(true,'secRun')}});
/* ---------- menu ---------- */
const menu=$('menu'),isOpen=()=>menu.classList.contains('open');
function menuOpen(o,sec){if(o){fillCareer();fillLevels();fillShoes();fillSet();$('secRun').hidden=mode!=='play';if(sec)['secRun','secCareer','secLevels','secShoes','secSet','secHow'].forEach(s=>$(s).open=s===sec);letGo();menu.scrollTop=0}else if(isOpen()&&document.activeElement&&menu.contains(document.activeElement))document.activeElement.blur();menu.classList.toggle('open',o)}
const btn=(parent,html,fn,cls)=>{const b=document.createElement('button');b.className='mbtn'+(cls||'');b.innerHTML=html;b.onclick=()=>{BBAudio.play('ui');fn(b)};parent.appendChild(b);return b};
const head=(parent,t)=>{const h=document.createElement('h4');h.textContent=t;parent.appendChild(h)};
function fillLevels(){const L=$('lvlList');L.innerHTML='';WORLDS.forEach((w,k)=>{head(L,w);LEVELS.forEach((l,i)=>{if(l.world!==k)return;const r=sv.lv[l.name]||{},s=[r.done,r.all,r.fast].map(q=>'<i'+(q?' class="y"':'')+'></i>').join('')+'<u class="'+(r.belt?'y':'')+'"></u>';
btn(L,'<span>'+l.name+(r.best?'<small>Best '+r.best.toFixed(1)+'s, '+(r.few||0)+(r.few===1?' ouch':' ouches')+'</small>':'')+'</span><span class="st">'+s+'</span>',()=>start(i),mode==='play'&&!daily&&i===lvl?' cur':'')})});
const p=document.createElement('p');p.style.margin='10px 0 0';p.textContent=stripes()+' of '+LEVELS.length*3+' stripes, '+goldTotal()+' of '+GOLD+' gold';L.appendChild(p)}
function fillShoes(){const L=$('shoeList'),n=goldTotal();L.innerHTML='';SHOES.forEach(s=>{const open=ownsShoe(s);const b=btn(L,'<span>'+s.name+'<small>'+(open?s.about:'Collect '+s.cost+' gold. He has '+n)+'</small></span><span class="dot" style="background:'+(open?s.color:'#d9e0ea')+'"></span>',()=>{sv.shoe=s.id;loan=null;daily=false;save();if(mode==='play'&&g){load(lvl)}fillShoes()},sv.shoe===s.id?' cur':'');b.disabled=!open;
if(!open&&HOST&&HOST.adsLive()&&mode==='play'&&!daily)btn(L,'<span>&#9654;&#xFE0E; Watch an ad, wear these for one level</span>',()=>ad('rewarded',ok=>{if(ok){start(lvl,{shoe:s});toast('On loan: '+s.name)}else toast('No ad right now. Gold works too')}),' adb')});
head(L,'Headband color');BELTS.forEach(q=>{const open=sv.days>=q.days,b=btn(L,'<span>'+q.name+'<small>'+(open?'His to wear':'Finish '+q.days+(q.days===1?' daily run':' daily runs')+'. He has '+sv.days)+'</small></span><span class="dot" style="background:'+(open?q.color:'#d9e0ea')+'"></span>',()=>{sv.belt=q.id;save();fillShoes()},sv.belt===q.id?' cur':'');b.disabled=!open})}
let sure=0;
function fillSet(){const L=$('setList'),s=sv.set;L.innerHTML='';const tog=(k,name,fn)=>btn(L,'<span>'+name+'</span><span>'+(s[k]?'On':'Off')+'</span>',()=>{s[k]=!s[k];save();if(fn)fn();fillSet()});
tog('sound','Sound',()=>BBAudio.set('sound',s.sound));tog('music','Music',()=>BBAudio.set('music',s.music));
const C=[[0,'Off'],[.35,'A little'],[1,'Normal'],[2.5,'A lot']],ci=C.findIndex(c=>c[0]===s.clumsy);
btn(L,'<span>Clumsiness<small>How often he trips by himself</small></span><span>'+C[Math.max(0,ci)][1]+'</span>',()=>{s.clumsy=C[(ci+1)%C.length][0];save();if(g&&mode==='play')load(lvl);fillSet()});
tog('ghost','Race his best run',()=>{});tog('shake','Shaking');tog('lefty','Jump button on the left',applySet);
btn(L,'<span>'+(sure?'Tap again to erase it all':'Erase all progress')+'</span>',()=>{if(!sure){sure=1;fillSet();setTimeout(()=>{sure=0;if(isOpen())fillSet()},3500)}else{sure=0;const keep=sv.set;sv=fresh();sv.set=keep;save();goTitle();toast('Clean slate')}})}
function applySet(){document.body.classList.toggle('lefty',sv.set.lefty)}
$('menuBtn').onclick=()=>{if($('win').hidden)menuOpen(!isOpen(),mode==='play'?'secRun':'secLevels')};
$('resumeBtn').onclick=()=>menuOpen(false);$('restartBtn').onclick=again;$('homeBtn').onclick=goTitle;
$('playBtn').onclick=()=>start(nextUp());$('tLevels').onclick=()=>menuOpen(true,'secLevels');$('tShoes').onclick=()=>menuOpen(true,'secShoes');
$('wNext').onclick=afterWin;$('wAgain').onclick=again;$('tToday').onclick=goToday;$('tBelts').onclick=()=>rackOpen();$('wBelts').onclick=()=>rackOpen();$('cBelts').onclick=()=>{menuOpen(false);rackOpen()};$('wLevels').onclick=()=>{goTitle();menuOpen(true,'secLevels')};
let toastT;function toast(t){if(!t)return;const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,1900)}
function hud(){if(!g)return;$('hLvl').textContent=g.def.name;$('hGold').textContent='Gold '+g.golds.filter(c=>c.got).length+' of '+g.golds.length;const s=$('hShoe');s.textContent=g.shoe?'Shoe missing':g.switchOn?'Door open':'Door locked';s.style.color=g.shoe?'#c23a20':g.switchOn?BLUE2:'#51607a'}
/* ---------- story and belt rack ---------- */
let tale=null,taleAt=0,taleThen=null,shot=0,typed=0,rows=[],full=0,flap=0,chat=0;const WHO={n:'The story so far',b:'Blue Belt',m:'Master Mop'};
const wrapText=(t,n)=>{const o=[''];t.split(' ').forEach(w=>{const l=o[o.length-1];if(l&&l.length+1+w.length>n)o.push(w);else o[o.length-1]=l?l+' '+w:w});return o};
function tell(list,then){tale=list;taleAt=0;taleThen=then||null;cheer=false;letGo();$('story').hidden=false;storySay()}
function storySay(){const [w,t]=tale[taleAt];$('sWho').textContent=WHO[w];$('sText').textContent=t;shot=0;typed=0;rows=wrapText(t.toUpperCase(),24);full=rows.join('').length;flap=0;chat=0}
/* the first press fills in the words, the next one moves on */
$('sNext').onclick=()=>{if(typed<full){typed=full;chat=Math.max(chat,24);return}BBAudio.play('ui');if(++taleAt<tale.length)storySay();else taleDone()};$('sSkip').onclick=()=>{BBAudio.play('ui');taleDone()};$('sPic').onclick=()=>$('sNext').click();
function taleDone(){$('story').hidden=true;const f=taleThen;tale=taleThen=null;last=performance.now();if(f)f()}
const fit=(cv2,c)=>{const d=Math.min(2.5,window.devicePixelRatio||1),w=cv2.clientWidth,h=cv2.clientHeight;if(cv2.width!==Math.round(w*d)||cv2.height!==Math.round(h*d)){cv2.width=Math.round(w*d);cv2.height=Math.round(h*d)}c.setTransform(d,0,0,d,0,0);return[w,h]};
/* stick and collar at the bottom, strings up top like hair */
function mop(c,X,Y,s,k,talk){const sw=Math.sin(k*.05)*.04;c.save();c.translate(X,Y);c.rotate(sw);c.strokeStyle=INK;c.lineJoin='round';c.lineCap='round';c.lineWidth=Math.max(2,s*.05);c.fillStyle='#d8a765';c.fillRect(-s*.05,-s*.7,s*.1,s*.7);c.strokeRect(-s*.05,-s*.7,s*.1,s*.7);
const str=(i,w,col)=>{const f=Math.sin(k*.09+i)*s*.02;c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(i*s*.03,-s*1.33);c.quadraticCurveTo(i*s*.15,-s*1.3,i*s*.115+f,-s*.66);c.stroke()};
for(const i of [-4,4,-3,3,-2,2]){str(i,s*.15,INK);str(i,s*.09,i%2?'#d6cdb8':'#f3efe4')}
c.lineWidth=Math.max(2,s*.05);c.strokeStyle=INK;c.fillStyle='#f3efe4';c.beginPath();c.ellipse(0,-s,s*.25,s*.24,0,0,7);c.fill();c.stroke();
for(const i of [-2,2,-1,1,0]){for(const [w,col] of [[.15,INK],[.09,i%2?'#d6cdb8':'#f3efe4']]){c.lineWidth=s*w;c.strokeStyle=col;c.beginPath();c.moveTo(i*s*.03,-s*1.33);c.quadraticCurveTo(i*s*.1,-s*1.28,i*s*.1,-s*1.15);c.stroke()}}
c.fillStyle=INK;[-.09,.09].forEach(q=>{c.beginPath();c.arc(s*q,-s*.97,s*.026,0,7);c.fill()});c.lineWidth=s*.05;c.strokeStyle='#8a94a6';c.beginPath();c.moveTo(-s*.17,-s*1.03);c.lineTo(-s*.04,-s*1.02);c.moveTo(s*.17,-s*1.03);c.lineTo(s*.04,-s*1.02);c.moveTo(-s*.12,-s*.83);c.quadraticCurveTo(0,-s*.94,s*.12,-s*.83);c.stroke();
c.lineWidth=Math.max(2,s*.04);c.strokeStyle=INK;c.fillStyle='#2f7de1';c.fillRect(-s*.16,-s*.74,s*.32,s*.11);c.strokeRect(-s*.16,-s*.74,s*.32,s*.11);c.fillStyle='#e8b923';c.fillRect(-s*.04,-s*.74,s*.08,s*.11);c.restore()}
let clock=0;
/* BLUE PHONE EDIT: the cutscene screen. Everything is drawn tiny in a few flat colors, then blown up in square pixels. The mouth flaps on its own time, like a bad dub. */
const PW=160,PH=96,LH=160,mk=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e},pic=mk(PW,PH),low=mk(PW,LH),pc=pic.getContext('2d',{willReadFrequently:true}),lc=low.getContext('2d');
const INKS=['1d2433','2f7de1','1b5fbf','8fb7ee','cfe0f8','ffffff','f3efe4','d6cdb8','a99f8c','8a94a6','d8a765','a8763c','f2c7a0','e0563b','8f2f2a','e8b923','fbe28a','ffd3a1','b9674a','c3e9dd','7dc4b0','cfc4ea','8b7fc0','2f9e58','8b5bd6','8a5a33'].map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))),BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const near16=new Map();
function crunch(){const d=pc.getImageData(0,0,PW,PH),a=d.data;for(let i=0,p=0;i<a.length;i+=4,p++){const b=(BAY[(p%PW&3)+((p/PW&3)<<2)]-7.5)*.9,r=Math.max(0,Math.min(255,a[i]+b))>>3,g=Math.max(0,Math.min(255,a[i+1]+b))>>3,q=Math.max(0,Math.min(255,a[i+2]+b))>>3,k=r<<10|g<<5|q;let c=near16.get(k);if(!c){let e=1e9;for(const v of INKS){const x=v[0]-r*8.2,y=v[1]-g*8.2,z=v[2]-q*8.2,n=x*x*.8+y*y*1.2+z*z*.7;if(n<e){e=n;c=v}}near16.set(k,c)}a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2];a[i+3]=255}pc.putImageData(d,0,0)}
const GL={A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020202120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11191513111111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'11111115151B11',X:'11110A040A1111',Y:'11110A04040404',Z:'1F01020408101F',0:'0E11131519110E',1:'040C040404040E',2:'0E11010608101F',3:'0E11010601110E',4:'02060A121F0202',5:'1F101E0101110E',6:'0608101E11110E',7:'1F010204080808',8:'0E11110E11110E',9:'0E11110F01020C','.':'00000000000C0C',',':'000000000C0408','!':'04040404040004','?':'0E110102040004',"'":'04040800000000','-':'0000001F000000'};
function type8(t,x,y,col,n){lc.fillStyle=col;for(let i=0;i<Math.min(n,t.length);i++){const q=GL[t[i]];if(q)for(let r=0;r<7;r++){const v=parseInt(q.slice(r*2,r*2+2),16);for(let b=0;b<5;b++)if(v>>(4-b)&1)lc.fillRect(x+i*6+b,y+r,1,1)}}}
/* close up of Master Mop. m is the mouth: shut, half, wide, teeth */
function mopFace(c,k,m,blink,X){const L=(w,col,...q)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(q[0],q[1]);q.length>4?c.quadraticCurveTo(q[2],q[3],q[4],q[5]):c.lineTo(q[2],q[3]);c.stroke()},sw=Math.round(Math.sin(k*.35)*2),nod=m>1?-1:0;c.save();c.translate(X,nod);c.lineCap='round';c.lineJoin='round';
/* he stands on his stick: strings hang from the top like hair, the collar and the stick are under his chin */
c.fillStyle=INK;c.fillRect(-7,80,14,20);c.fillStyle='#d8a765';c.fillRect(-5,80,10,20);c.fillStyle='#a8763c';c.fillRect(2,80,3,20);
for(let i=7;i>=1;i--)for(const d of [-1,1]){const x=d*(i*7.4+7)+sw*(.6+i*.12),y=70+(i*5)%9,q=[d*i*2.2,5,d*(i*9.6+9),4,x,y];L(12,INK,...q);L(9,i%2?'#d6cdb8':'#f3efe4',...q);L(2,'#a99f8c',q[0]+2,8,q[2]+d,9,x+2,y)}
c.translate(0,-9);
for(let i=-3;i<=3;i++){L(11,INK,i*6,66,i*6,76,i*4.5,86);L(8,i%2?'#f3efe4':'#d6cdb8',i*6,66,i*6,76,i*4.5,86)}
c.fillStyle='#f3efe4';c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.ellipse(0,53,27,27,0,0,7);c.fill();c.stroke();
for(const i of [-3,3,-2,2,-1,1,0]){const q=[i*2,14,i*8.5,15,i*8.4,30+(i%2?3:0)];L(9,INK,...q);L(6,i%2?'#d6cdb8':'#f3efe4',...q)}
[-1,1].forEach(d=>{const x=d*11;if(blink)L(2,INK,x-4,50,x+4,50);else{c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.ellipse(x,50,6,7,0,0,7);c.fill();c.stroke();c.fillStyle='#1b5fbf';c.beginPath();c.ellipse(x-1,51,3.5,5,0,0,7);c.fill();c.fillStyle=INK;c.fillRect(x-2,50,3,4);c.fillStyle='#fff';c.fillRect(x-3,47,2,3)}
const up=m===2?-3:0;L(8,INK,d*3,42+up,d*12,35+up,d*23,43+up);L(5,'#8a94a6',d*3,42+up,d*12,35+up,d*23,43+up)});
c.fillStyle='#f2c7a0';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.ellipse(0,58,4,3,0,0,7);c.fill();c.stroke();
c.fillStyle=INK;if(m===0)c.fillRect(-6,71,12,2);else if(m===1){c.beginPath();c.ellipse(0,72,6,3.5,0,0,7);c.fill()}else if(m===2){c.beginPath();c.ellipse(0,74,8,8,0,0,7);c.fill();c.fillStyle='#e0563b';c.beginPath();c.ellipse(0,79,5,3,0,0,7);c.fill()}else{c.fillRect(-9,68,18,9);c.fillStyle='#fff';c.fillRect(-7,70,14,5);c.fillStyle=INK;c.fillRect(-7,72,14,1)}
[-1,1].forEach(d=>{L(8,INK,d*2,64,d*13,62,d*20,76+(m===2?2:0));L(5,'#8a94a6',d*2,64,d*13,62,d*20,76+(m===2?2:0))});
c.translate(0,9);c.fillStyle=INK;c.fillRect(-23,77,46,12);c.fillStyle='#2f7de1';c.fillRect(-21,79,42,8);c.fillStyle='#e8b923';c.fillRect(-5,78,10,10);c.fillStyle=INK;c.fillRect(-2,81,4,4);c.restore()}
/* close up of Blue Belt. His mouth is behind the mask, so the mask does the talking */
function hisFace(c,k,m,blink,X){const f=Math.round(Math.sin(k*.6)*4);c.save();c.translate(X,0);c.lineCap='round';c.lineJoin='round';const col=beltNow();
[[0,-52,34+f],[7,-46,52-f]].forEach(([o,x,y])=>{c.lineWidth=11;c.strokeStyle=INK;c.beginPath();c.moveTo(-24,34+o);c.quadraticCurveTo(-38,26+o,x-14,y);c.stroke();c.lineWidth=8;c.strokeStyle=col;c.stroke()});
c.fillStyle='#2b3650';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.ellipse(0,104,46,30,0,0,7);c.fill();c.stroke();c.beginPath();c.ellipse(0,50,33,36+(m>1?1:0),0,0,7);c.fill();c.stroke();
c.fillStyle='#f2c7a0';c.beginPath();c.ellipse(5,50,25,11,0,0,7);c.fill();c.stroke();c.fillStyle=col;c.fillRect(-32,28,64,11);c.strokeRect(-32,28,64,11);
[-5,16].forEach(x=>{c.fillStyle=INK;if(blink)c.fillRect(x-4,51,8,2);else{c.beginPath();c.ellipse(x,50,4.5,7,0,0,7);c.fill();c.fillStyle='#fff';c.fillRect(x-1,45,3,3)}});c.lineWidth=2;c.strokeStyle='#8a94a6';c.beginPath();const o=[0,2,5,3][m];c.moveTo(-6,70);c.quadraticCurveTo(5,70+o*2,16,70);c.stroke();c.restore()}
function storyDraw(){const e=$('sPic'),c=e.getContext('2d'),[w,h]=fit(e,c),d=e.width/w,now=performance.now();c.setTransform(1,0,0,1,0,0);clock++;shot++;
const who=tale[taleAt][0];if(typed<full&&shot>10&&clock%2===0){typed++;if(typed%3===1&&who!=='n')BBAudio.play('talk',who);chat=52}else if(typed>=full&&chat>0)chat--;
if(clock%7===0){let m=flap;while(chat>0&&m===flap)m=Math.floor(Math.random()*4);flap=chat>0?m:0}
if(clock%5===0||shot<2){const k=clock/5|0,W=g?g.def.world:0,P=PAL[W],blink=k%31<2,slide=calm?0:Math.max(0,28-shot*2.4);pc.setTransform(1,0,0,1,0,0);
if(who==='n'){backdrop(pc,W,k*2,0,PW,PH);pc.fillStyle=P.tile;pc.fillRect(0,82,PW,14);pc.fillStyle=P.top;pc.fillRect(0,82,PW,3);pc.fillStyle=INK;pc.fillRect(0,81,PW,1);ninja(pc,50,81,50,{face:1,ground:true,vx:0,run:0,tick:k*5,shoe:shoeNow().color,belt:beltNow(),bands:worn()});mop(pc,112,81,48,k*3,false)}
else{pc.fillStyle=SKY[W][0];pc.fillRect(0,0,PW,PH);pc.fillStyle=SKY[W][1];for(let i=0;i<11;i++){const y=(i*37)%PH,l=30+(i*53)%70,x=PW-((k*(calm?0:5+i%4)+i*47)%(PW+l));pc.fillRect(x,y,l,1+i%3)}
if(who==='m')mopFace(pc,k,flap,blink,80+slide);else hisFace(pc,k,flap,blink,72-slide)}crunch();
lc.fillStyle='#e6effb';lc.fillRect(0,0,PW,LH);lc.drawImage(pic,0,0);
if(cheer){['#e8b923','#2f7de1','#e0563b','#fff'].forEach((q,i)=>{lc.fillStyle=q;for(let j=0;j<7;j++)lc.fillRect((i*41+j*23+(Math.sin(k*.4+j)*3|0)+160)%PW,2+(k*2+i*29+j*17)%(PH-7),2,3)})}
lc.strokeStyle=INK;lc.lineWidth=2;lc.strokeRect(1,1,PW-2,PH-2);
lc.fillStyle='#fff';lc.fillRect(0,99,PW,LH-99);lc.strokeStyle=INK;lc.strokeRect(1,100,PW-2,LH-101);lc.strokeStyle='#2f7de1';lc.lineWidth=1;lc.strokeRect(3.5,102.5,PW-7,LH-106);
type8(WHO[who].toUpperCase(),8,106,'#1b5fbf',99)}
let n=typed;lc.fillStyle='#fff';lc.fillRect(6,115,148,40);rows.forEach((r,i)=>{type8(r,8,117+i*10,'#1d2433',Math.max(0,n));n-=r.length});if(typed>=full&&clock%40<24){lc.fillStyle='#e0563b';[7,5,3,1].forEach((q,i)=>lc.fillRect(147-(q>>1),150+i,q,1))}
const S=Math.max(1,Math.floor(Math.min(e.width/PW,e.height/LH))),x=(e.width-PW*S)>>1,y=(e.height-LH*S)>>1;c.imageSmoothingEnabled=false;c.clearRect(0,0,e.width,e.height);c.drawImage(low,x,y,PW*S,LH*S)}
let cheer=false;
/* after the door: Master Mop says well done, then the scores */
function congrats(){const n=g.def.name,k='+'+n,extra=!daily&&!sv.story[k]&&STORY[k]||[];if(extra.length){sv.story[k]=1;save()}BBAudio.play('pass');tell(CAREER.pass({level:n,daily,again:repeat,belt:TIERS[best()+1]&&TIERS[best()+1].name}).concat(extra),()=>{cheer=false;$('win').hidden=false});cheer=true}
let anim=null,said='';
function rackOpen(){letGo();addBelts(0);said='';anim=null;$('rack').hidden=false;rackText()}
function rackShut(){$('rack').hidden=true;last=performance.now();save();$('tBelts').classList.toggle('new',CAREER.pairs(sv.rack,cap()));$('wBelts').classList.toggle('new',CAREER.pairs(sv.rack,cap()));if(sv.rack.some(v=>v>2)&&!sv.story.blue){sv.story.blue=1;save();tell(CAREER.BLUE)}}
$('rDone').onclick=()=>{BBAudio.play('ui');rackShut()};
function rackText(){const t=best(),n=worn().length,c=cap();$('rName').textContent=TIERS[t].name+' belt';$('rText').textContent=said||TIERS[t].about+(n>1?' He is wearing '+(n>12?'as many as he can':'all of them')+'.':'');
$('rNote').textContent=sv.basket?sv.basket+' more waiting for room.':CAREER.pairs(sv.rack,c)?'Push the rack any way. Matching belts smash together.':c<8&&n>1&&worn().some((v,i,a)=>v===c&&a[i+1]===c)?'Pass the next belt test to smash '+TIERS[c].name.toLowerCase()+' belts.':'Find two that match.'}
function shove(d){if(anim&&anim.t<8)return;const c=cap(),q=CAREER.slide(sv.rack,d,c);if(!q.moved)return;sv.rack=q.grid;anim={moves:q.moves,smash:q.smash,t:0};if(q.smash.length){const top=Math.max(...q.smash.map(v=>v.tier));BBAudio.play('smash',top);said='Smashed into '+'a '+TIERS[top].name.toLowerCase()+' belt. '+(top===best()?TIERS[top].about:'');if(sv.set.shake)anim.kick=10}else{BBAudio.play('throw');said=''}addBelts(0);save();rackText()}
function rackDraw(){const e=$('rGrid'),c=e.getContext('2d'),[w,h]=fit(e,c),z=Math.min(w,h),n=CAREER.N,q=z/n,p=i=>[(w-z)/2+(i%n+.5)*q,(h-z)/2+(Math.floor(i/n)+.5)*q];clock++;c.clearRect(0,0,w,h);c.save();if(anim&&anim.kick>0){anim.kick--;c.translate((Math.random()-.5)*anim.kick*.7,(Math.random()-.5)*anim.kick*.7)}
for(let i=0;i<n*n;i++){const [x,y]=p(i);c.fillStyle='#dbe6f5';c.beginPath();c.roundRect?c.roundRect(x-q*.45,y-q*.45,q*.9,q*.9,q*.14):c.rect(x-q*.45,y-q*.45,q*.9,q*.9);c.fill()}
const put=(x,y,t,k)=>{c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.roundRect?c.roundRect(-q*.42,-q*.42,q*.84,q*.84,q*.13):c.rect(-q*.42,-q*.42,q*.84,q*.84);c.fill();c.stroke();c.translate(0,-q*.12);const col=t===8?(()=>{const G=c.createLinearGradient(-q*.4,0,q*.4,0);['#e0563b','#f5c92f','#2f9e58','#2f7de1','#8b5bd6'].forEach((v,i)=>G.addColorStop(i/4,v));return G})():TIERS[t].color;itemArt(c,'belt',q*.86,{color:col});c.fillStyle=INK;c.font='800 '+Math.max(11,q*.17)+'px "Trebuchet MS","Segoe UI",sans-serif';c.textAlign='center';c.fillText(TIERS[t].name,0,q*.47);c.restore()};
if(anim&&anim.t<8){const f=1-Math.pow(1-(anim.t+=1)/8,2);anim.moves.forEach(([a,b,t])=>{const A=p(a),B=p(b);put(A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,t,1)})}
else{const S=anim?anim.smash:[];if(anim)anim.t++;sv.rack.forEach((t,i)=>{if(!t)return;const [x,y]=p(i),m=S.find(v=>v.c===i),k=m&&anim.t<22?1+.32*Math.sin((anim.t-8)/14*3.14):1;if(m&&anim.t<22){c.strokeStyle='#e8b923';c.lineWidth=3;for(let j=0;j<8;j++){const a=j*.785,r=q*(.45+(anim.t-8)*.03);c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a)*(r+q*.14),y+Math.sin(a)*(r+q*.14));c.stroke()}}put(x,y,t,k)})}c.restore();
const f=$('rPic'),d=f.getContext('2d'),[W2,H2]=fit(f,d);d.clearRect(0,0,W2,H2);d.fillStyle='rgba(29,36,51,.13)';d.beginPath();d.ellipse(W2/2,H2*.93,W2*.26,H2*.03,0,0,7);d.fill();ninja(d,W2*.5,H2*.93,Math.min(H2*.84,W2*.95),{face:1,ground:true,vx:.1,run:clock*.12,tick:clock,shoe:shoeNow().color,belt:beltNow(),bands:worn()})}
{const e=$('rGrid');let s0=null;e.addEventListener('pointerdown',v=>{s0=[v.clientX,v.clientY];v.preventDefault()});addEventListener('pointerup',v=>{if(!s0)return;const x=v.clientX-s0[0],y=v.clientY-s0[1];s0=null;if($('rack').hidden||Math.max(Math.abs(x),Math.abs(y))<18)return;shove(Math.abs(x)>Math.abs(y)?x<0?'l':'r':y<0?'u':'d')});['l','r','u','d'].forEach(k=>$('r'+k).onclick=()=>shove(k))}
function fillCareer(){const t=best(),k=tests(),n=nextUp(),w=LEVELS[n].world;$('cRank').textContent=TIERS[t].name+' belt'+(worn().length>1?', and '+(worn().length-1)+' more':'');
$('cNow').textContent=sv.ended?'He got his noodles. There are still belts out there.':k<4?'Next belt test: '+LEVELS[LAST[k]].name+', at the end of '+WORLDS[k].replace('The','the')+'. Passing it lets him smash up to '+TIERS[CAPS[k+1]].name.toLowerCase()+'.':'Every test passed. One bowl of noodles to go.';
$('cAim').textContent='Aim: '+CAREER.aimName(sv.aim)+'. He has hit '+sv.aim+(sv.aim===1?' thing.':' things.');const L=$('cLess');L.innerHTML='';LESSONS.forEach(([a,b])=>{const d=b&&(sv.lv[b]||{}).done,e=document.createElement('div');e.className='les'+(d?' y':'');e.textContent=a+(b?'':'. He said no.');L.appendChild(e)});
const f=LEVELS.filter(l=>(sv.lv[l.name]||{}).belt).length;$('cFound').textContent='Hidden belts found: '+f+' of '+LEVELS.length+'.'}
/* ---------- drawing ---------- */
const SKY=[['#cfe0f8','#f3f8ff'],['#ffd3a1','#fff3e2'],['#c3e9dd','#f2fbf8'],['#cfc4ea','#f6f2ff']];
/* near scenery, one piece at a time, drawn between the far layers and the level */
function near(c,w,X,Y,u,i){const k=((i*7)%5+5)%5;c.lineCap='round';
if(w===0){if(k<2){/* paper lantern */c.strokeStyle='#8fa9d6';c.lineWidth=u*.06;c.beginPath();c.moveTo(X,0);c.lineTo(X,Y*.3);c.stroke();c.fillStyle='rgba(255,226,140,.35)';c.beginPath();c.arc(X,Y*.3+u*.7,u*1.35,0,7);c.fill();c.fillStyle='#f7e3ad';c.beginPath();c.ellipse(X,Y*.3+u*.7,u*.6,u*.7,0,0,7);c.fill();c.fillStyle='#8fa9d6';c.fillRect(X-u*.28,Y*.3,u*.56,u*.14);c.fillRect(X-u*.28,Y*.3+u*1.28,u*.56,u*.14)}
else if(k<4){/* training dummy rack */c.fillStyle='#a9c0e6';c.fillRect(X-u*.12,Y-u*2.7,u*.24,u*2.7);c.fillRect(X-u*.9,Y-u*2.05,u*1.8,u*.2);c.beginPath();c.arc(X,Y-u*2.95,u*.42,0,7);c.fill();c.fillStyle=BLUE;c.globalAlpha=.45;c.fillRect(X-u*.44,Y-u*3.08,u*.88,u*.17);c.globalAlpha=1}
else{/* bonsai */c.fillStyle='#a9c0e6';c.fillRect(X-u*.7,Y-u*.5,u*1.4,u*.5);c.fillRect(X-u*.09,Y-u*1.3,u*.18,u*.9);c.fillStyle='#a5cdb8';[[-.5,1.4,.5],[.45,1.7,.55],[0,2.1,.5]].forEach(q=>{c.beginPath();c.ellipse(X+u*q[0],Y-u*q[1],u*q[2]*1.2,u*q[2]*.7,0,0,7);c.fill()})}}
else if(w===1){if(k<3){/* water tank */c.strokeStyle='#dda679';c.lineWidth=u*.14;c.beginPath();c.moveTo(X-u*.8,Y);c.lineTo(X-u*.6,Y-u*1.7);c.moveTo(X+u*.8,Y);c.lineTo(X+u*.6,Y-u*1.7);c.moveTo(X-u*.7,Y-u*.6);c.lineTo(X+u*.65,Y-u*1.4);c.stroke();c.fillStyle='#dda679';c.fillRect(X-u*.9,Y-u*3.1,u*1.8,u*1.45);c.beginPath();c.moveTo(X-u*1.05,Y-u*3.1);c.lineTo(X,Y-u*3.9);c.lineTo(X+u*1.05,Y-u*3.1);c.fill();c.fillStyle='rgba(255,255,255,.28)';c.fillRect(X-u*.6,Y-u*3.1,u*.25,u*1.45)}
else{/* kite */const sw=Math.sin(tick*.02+i)*u*.4,ky=Y*.28+Math.cos(tick*.017+i)*u*.3;c.strokeStyle='#e4b48b';c.lineWidth=u*.05;c.beginPath();c.moveTo(X+sw,ky);c.quadraticCurveTo(X-u,Y*.6,X-u*2,Y);c.stroke();c.fillStyle=i%2?'#f0a27a':'#8fb7ee';c.beginPath();c.moveTo(X+sw,ky-u*.8);c.lineTo(X+sw+u*.6,ky);c.lineTo(X+sw,ky+u);c.lineTo(X+sw-u*.6,ky);c.fill()}}
else if(w===2){if(k<3){/* washing machine */c.fillStyle='#a3d4c4';c.fillRect(X-u*1.05,Y-u*2.4,u*2.1,u*2.4);c.fillStyle='#e8f8f2';c.fillRect(X-u*.85,Y-u*2.2,u*1.7,u*.4);c.beginPath();c.arc(X,Y-u*.95,u*.72,0,7);c.fill();c.fillStyle='#8ec1e8';c.beginPath();c.arc(X,Y-u*.95,u*.54,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=u*.12;const a=tick*.05+i;c.beginPath();c.arc(X,Y-u*.95,u*.32,a,a+2.2);c.stroke()}
else{/* bubbles */c.strokeStyle='rgba(255,255,255,.95)';c.fillStyle='rgba(255,255,255,.35)';c.lineWidth=u*.06;for(let q=0;q<5;q++){const r=u*(.2+.09*q),by=Y-((tick*.6+q*u*2.3+i*50)%(Y+u));c.beginPath();c.arc(X+Math.sin(tick*.02+q)*u*.5+(q-2)*u*.7,by,r,0,7);c.fill();c.stroke()}}}
else{if(k<3){/* banner */c.fillStyle='#b3a6d6';c.fillRect(X-u*.8,0,u*1.6,Y*.42);c.beginPath();c.moveTo(X-u*.8,Y*.42);c.lineTo(X,Y*.42+u*.6);c.lineTo(X+u*.8,Y*.42);c.fill();c.fillStyle='#8f9fe0';c.beginPath();c.arc(X,Y*.24,u*.48,0,7);c.fill();c.fillStyle='#efe9ff';c.beginPath();c.arc(X+u*.17,Y*.24-u*.08,u*.4,0,7);c.fill()}
else{/* torch */const fl=Math.sin(tick*.3+i)*u*.07;c.fillStyle='rgba(255,206,120,.3)';c.beginPath();c.arc(X,Y*.5,u*1.5+fl*2,0,7);c.fill();c.fillStyle='#a294c8';c.fillRect(X-u*.12,Y*.5,u*.24,u*1.1);c.fillStyle='#f6b04a';c.beginPath();c.moveTo(X-u*.3,Y*.5);c.quadraticCurveTo(X-u*.2,Y*.5-u*.5,X+fl,Y*.5-u*.9);c.quadraticCurveTo(X+u*.3,Y*.5-u*.4,X+u*.3,Y*.5);c.fill()}}}
let skyC=null,skyK='';
function backdrop(c,w,x0,y0,vw,vh){const P=PAL[w];const kk=w+','+vh;if(c!==cx||kk!==skyK){const q=c.createLinearGradient(0,0,0,vh);q.addColorStop(0,SKY[w][0]);q.addColorStop(1,SKY[w][1]);if(c===cx){skyC=q;skyK=kk}c.fillStyle=q}else c.fillStyle=skyC;c.fillRect(0,0,vw,vh);const u=vh/12;
far(c,w,x0,y0,vw,vh,P,u);
/* light coming in at a slant */
c.fillStyle='rgba(255,255,255,.2)';const st=u*11,so=((x0*.2)%st+st)%st;for(let x=-so-u*6;x<vw+u*4;x+=st){c.beginPath();c.moveTo(x+u*5,0);c.lineTo(x+u*7.6,0);c.lineTo(x+u*3.2,vh);c.lineTo(x-u*.8,vh);c.fill()}
const step=u*6.5,f=.42,o=((x0*f)%step+step)%step;for(let x=-o-step;x<vw+step;x+=step)near(c,w,x+step*.5,vh*.88-y0*.2*0,u,Math.round((x+x0*f)/step))}
function far(c,w,x0,y0,vw,vh,P,u){
const lay=(f,step,fn)=>{const o=-((x0*f)%step);for(let x=o-step;x<vw+step;x+=step)fn(x,Math.round((x+x0*f)/step))};
const dy=-y0*.12;
if(w===0){c.fillStyle=P.far;lay(.15,u*5,x=>{c.fillRect(x,vh*.12+dy,u*4.2,vh*.72)});c.strokeStyle=P.bg;c.lineWidth=u*.12;lay(.15,u*5,x=>{c.beginPath();for(let i=1;i<4;i++){c.moveTo(x+u*1.05*i,vh*.12+dy);c.lineTo(x+u*1.05*i,vh*.84+dy)}for(let i=1;i<5;i++){c.moveTo(x,vh*.12+dy+vh*.144*i);c.lineTo(x+u*4.2,vh*.12+dy+vh*.144*i)}c.stroke()});c.fillStyle=P.mid;c.fillRect(0,vh*.84+dy,vw,u*.35)}
else if(w===1){c.fillStyle='#fff6ea';c.beginPath();c.arc(vw*.72,vh*.3,u*1.9,0,7);c.fill();c.fillStyle=P.far;lay(.12,u*7,(x,i)=>{const h=u*(3+((i*37)%5+5)%5*.6);c.beginPath();c.moveTo(x-u*.6,vh-h);c.lineTo(x+u*3,vh-h-u*1.5);c.lineTo(x+u*6.6,vh-h);c.fill();c.fillRect(x+u*.3,vh-h,u*5.4,h)});c.fillStyle=P.mid;lay(.28,u*8,(x,i)=>{const h=u*(1.6+((i*53)%4+4)%4*.5);c.beginPath();c.moveTo(x-u*.5,vh-h);c.lineTo(x+u*2.6,vh-h-u*1.1);c.lineTo(x+u*5.7,vh-h);c.fill();c.fillRect(x+u*.2,vh-h,u*4.8,h)})}
else if(w===2){[[.12,3,P.far,2.4],[.26,5.8,P.mid,1.8]].forEach(([f,y,col,s])=>{const Y=u*y+dy;c.strokeStyle=col;c.lineWidth=u*.09;c.beginPath();c.moveTo(0,Y);c.lineTo(vw,Y);c.stroke();c.fillStyle=col;lay(f,u*s*2.1,(x,i)=>{const k=((i%3)+3)%3,q=u*s;if(k===0)c.fillRect(x,Y,q*1.3,q*1.5);else if(k===1){c.beginPath();c.moveTo(x,Y);c.lineTo(x+q*1.2,Y);c.lineTo(x+q*1.6,Y+q*.55);c.lineTo(x+q*1.2,Y+q*.7);c.lineTo(x+q*1.1,Y+q*1.4);c.lineTo(x+q*.1,Y+q*1.4);c.lineTo(x,Y+q*.7);c.lineTo(x-q*.4,Y+q*.55);c.fill()}else{c.fillRect(x+q*.2,Y,q*.32,q*1.1);c.beginPath();c.ellipse(x+q*.52,Y+q*1.1,q*.36,q*.2,0,0,7);c.fill()}})})}
else{c.fillStyle='#fbf9ff';c.beginPath();c.arc(vw*.25,vh*.25,u*1.3,0,7);c.fill();c.fillStyle=P.far;lay(.1,u*9,x=>{c.beginPath();c.moveTo(x-u*2,vh);c.lineTo(x+u*4,vh*.42);c.lineTo(x+u*10,vh);c.fill()});c.fillStyle=P.mid;lay(.22,u*13,x=>{for(let i=0;i<3;i++){const ww=u*(5.4-i*1.3),y=vh-u*(2.2+i*2);c.beginPath();c.moveTo(x+u*4-ww*.72,y);c.lineTo(x+u*4-ww*.45,y-u*.8);c.lineTo(x+u*4+ww*.45,y-u*.8);c.lineTo(x+u*4+ww*.72,y);c.fill();c.fillRect(x+u*4-ww*.4,y,ww*.8,u*2.2)}})}}
function tileArt(c,t,x,y,X,Y,s,P,at,cr){const lw=Math.max(2,s*.075);
if(t==='>'||t==='<'){belt(c,t,x,y,X,Y,s,at);return}if(t==='W'){wind(c,x,y,X,Y,s,at);return}if(t>='1'&&t<='5'){turn(c,t,X,Y,s);return}if(t==='O'){gong(c,X,Y,s);return}if(t==='A'||t==='a'){dummy(c,X,Y,s,t==='a');return}if(t==='X'){c.save();c.translate(X+s/2,Y+s/2);itemArt(c,'box',s);c.restore();return}
if(t==='#'||t==='I'||t==='C'){let ox=0;if(t==='C'){if(cr<0){c.globalAlpha=.25;c.strokeStyle=INK;c.lineWidth=1.5;c.setLineDash([4,4]);c.strokeRect(X+2,Y+2,s-4,s-4);c.setLineDash([]);c.globalAlpha=1;return}if(cr>0)ox=Math.sin(cr*1.9)*s*.05}
X+=ox;c.fillStyle=t==='I'?'#a9dcec':t==='C'?'#d9b98c':P.tile;c.fillRect(X-.5,Y-.5,s+1,s+1);
const sol=q=>q==='#'||q==='I'||q==='C'||q==='>'||q==='<';
if(t==='#'){c.fillStyle=P.seam;c.fillRect(X,Y+s*.48,s,s*.05);c.fillRect(X+((x+y)%2?s*.28:s*.72),Y+((y%2)?0:s*.5),s*.05,s*.5)}
if(t==='C'){c.strokeStyle='#8a6a3c';c.lineWidth=Math.max(1.5,s*.05);c.beginPath();c.moveTo(X+s*.2,Y);c.lineTo(X+s*.42,Y+s*.4);c.lineTo(X+s*.3,Y+s*.65);c.lineTo(X+s*.5,Y+s);c.moveTo(X+s*.42,Y+s*.4);c.lineTo(X+s*.8,Y+s*.55);c.stroke()}
if(t==='I'&&!sol(at(x,y-1))){c.fillStyle='#e9fbff';c.fillRect(X,Y,s+.5,s*.24);c.strokeStyle='#fff';c.lineWidth=lw;c.beginPath();c.moveTo(X+s*.25,Y+s*.75);c.lineTo(X+s*.5,Y+s*.45);c.stroke()}
if(t==='#'){if(((x*31+y*17)%11+11)%11===0){c.fillStyle='rgba(255,255,255,.12)';c.fillRect(X+s*.1,Y+s*.56,s*.5,s*.34)}if(!sol(at(x+1,y))){c.fillStyle='rgba(20,28,48,.18)';c.fillRect(X+s*.8,Y,s*.2,s)}if(!sol(at(x,y+1))){c.fillStyle='rgba(20,28,48,.22)';c.fillRect(X,Y+s*.76,s+.5,s*.24)}}
if(t==='#'&&!sol(at(x,y-1))){c.fillStyle=P.top;c.fillRect(X,Y,s+.5,s*.24);c.fillStyle='rgba(255,255,255,.4)';c.fillRect(X,Y+s*.05,s+.5,s*.06);if((x*13+y)%3===0){c.fillStyle=P.top;c.fillRect(X+s*.3,Y+s*.24,s*.18,s*.12)}}
c.fillStyle=INK;if(t==='C'){c.strokeStyle=INK;c.lineWidth=lw;c.strokeRect(X+lw/2,Y+lw/2,s-lw,s-lw)}else{if(!sol(at(x,y-1)))c.fillRect(X-lw/2,Y-lw/2,s+lw,lw);if(!sol(at(x,y+1)))c.fillRect(X-lw/2,Y+s-lw/2,s+lw,lw);if(!sol(at(x-1,y)))c.fillRect(X-lw/2,Y-lw/2,lw,s+lw);if(!sol(at(x+1,y)))c.fillRect(X+s-lw/2,Y-lw/2,lw,s+lw)}}
else if(t==='-'){c.fillStyle='#fff';c.fillRect(X,Y,s+.5,s*.2);c.fillStyle=INK;c.fillRect(X,Y-lw/2,s+.5,lw);c.fillRect(X,Y+s*.2,s+.5,lw*.7);c.fillStyle=BLUE;if(x%3===0)c.fillRect(X+s*.2,Y+s*.26,s*.5,s*.42)}
else if(t==='^'){c.fillStyle='#c7cedb';c.strokeStyle=INK;c.lineWidth=Math.max(1.5,s*.055);c.lineJoin='round';for(let i=0;i<3;i++){c.beginPath();c.moveTo(X+i*s/3,Y+s);c.lineTo(X+i*s/3+s/6,Y+s*.42);c.lineTo(X+(i+1)*s/3,Y+s);c.fill();c.stroke()}}
else if(t==='S'||t==='s'){const d=t==='s'?s*.2:0;c.strokeStyle=INK;c.lineWidth=lw;c.fillStyle=t==='s'?'#9fc2f0':BLUE;c.fillRect(X+s*.24,Y+s*.5+d,s*.52,s*.36);c.strokeRect(X+s*.24,Y+s*.5+d,s*.52,s*.36);c.fillStyle='#fff';c.fillRect(X+s*.1,Y+s*.82,s*.8,s*.18);c.strokeRect(X+s*.1,Y+s*.82,s*.8,s*.16)}
else if(t==='B'){const k=Math.max(0,(springT[x+','+y]||0));c.strokeStyle=INK;c.lineWidth=lw;const top=Y+s*(.42-k*.02);c.beginPath();for(let i=0;i<=4;i++){const yy=Y+s-(Y+s-top)*i/4;c.lineTo(X+s*(i%2?.75:.25),yy)}c.stroke();c.fillStyle='#e8b923';c.fillRect(X+s*.1,top-s*.12,s*.8,s*.16);c.strokeRect(X+s*.1,top-s*.12,s*.8,s*.16)}}
const springT={};
/* the newer toys */
function belt(c,t,x,y,X,Y,s,at){const d=t==='>'?1:-1,lw=Math.max(2,s*.075),m=q=>q==='>'||q==='<';c.fillStyle='#46536b';c.fillRect(X-.5,Y,s+1,s*.62);c.fillStyle='#fff';const o=((tick*.075*d)%1+1)%1;c.save();c.beginPath();c.rect(X,Y,s,s*.4);c.clip();for(let i=-1;i<2;i++){const q=X+(i+o)*s;c.beginPath();c.moveTo(q+s*(.5-.16*d),Y+s*.1);c.lineTo(q+s*(.5+.16*d),Y+s*.22);c.lineTo(q+s*(.5-.16*d),Y+s*.34);c.fill()}c.restore();
c.fillStyle='#8a94a6';c.strokeStyle=INK;c.lineWidth=lw*.7;c.beginPath();c.arc(X+s*.5,Y+s*.5,s*.13,0,7);c.fill();c.stroke();c.fillStyle=INK;c.fillRect(X-.5,Y-lw/2,s+1,lw);c.fillRect(X-.5,Y+s*.62,s+1,lw);if(!m(at(x-1,y)))c.fillRect(X-lw/2,Y,lw,s*.66);if(!m(at(x+1,y)))c.fillRect(X+s-lw/2,Y,lw,s*.66)}
function wind(c,x,y,X,Y,s,at){c.fillStyle='rgba(47,125,225,.10)';c.fillRect(Math.round(X),Math.round(Y),s,s);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.max(2,s*.07);c.lineCap='round';const o=((tick*.055+x*.37+((x*5+y*3)%4)*.25)%1);c.globalAlpha=Math.sin(o*3.14);const yy=Y+s*(1-o),xx=X+s*(.3+((x*7+y*3)%5)*.1);c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+s*.12,yy-s*.25,xx,yy-s*.5);c.stroke();c.globalAlpha=1;
if(at(x,y+1)!=='W'){c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.07);c.fillRect(X,Y+s*.74,s,s*.26);c.strokeRect(X,Y+s*.74,s,s*.26);c.fillStyle=BLUE;const w=Math.abs(Math.cos(tick*.4+x))*s*.36;c.fillRect(X+s*.5-w,Y+s*.64,w*2,s*.1)}}
const DOORS={1:'#2f7de1',2:'#e0563b',3:'#19a7a0',4:'#e8b923',5:'#8b5bd6'};
function turn(c,t,X,Y,s){const k=DOORS[t],lw=Math.max(2,s*.075);c.fillStyle='#fffaf0';c.strokeStyle=INK;c.lineWidth=lw;c.fillRect(X+s*.02,Y-s*.5,s*.96,s*1.5);c.strokeRect(X+s*.02,Y-s*.5,s*.96,s*1.5);c.lineWidth=lw*.6;c.beginPath();c.moveTo(X+s*.5,Y-s*.5);c.lineTo(X+s*.5,Y+s);c.stroke();c.fillStyle=k;c.fillRect(X+s*.02,Y-s*.5,s*.96,s*.2);c.strokeRect(X+s*.02,Y-s*.5,s*.96,s*.2);const a=tick*.05;c.strokeStyle=k;c.lineWidth=s*.11;c.lineCap='round';[0,3.14].forEach(q=>{c.beginPath();c.arc(X+s*.5,Y+s*.28,s*.25,a+q,a+q+2);c.stroke()})}
function dummy(c,X,Y,s,hit){c.save();c.translate(X+s/2,Y+s);if(hit)c.rotate(.5);c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.08);c.fillStyle='#b98a55';c.fillRect(-s*.07,-s*.6,s*.14,s*.6);c.strokeRect(-s*.07,-s*.6,s*.14,s*.6);c.fillStyle='#ecd9b0';c.beginPath();c.ellipse(0,-s*.72,s*.36,s*.46,0,0,7);c.fill();c.stroke();[[.24,'#e0563b'],[.13,'#fff'],[.06,'#e0563b']].forEach(([r,k])=>{c.fillStyle=k;c.beginPath();c.arc(0,-s*.64,s*r,0,7);c.fill()});c.lineWidth=Math.max(1.5,s*.05);c.beginPath();if(hit){[-.14,.14].forEach(q=>{c.moveTo(s*(q-.05),-s*1.04);c.lineTo(s*(q+.05),-s*.94);c.moveTo(s*(q+.05),-s*1.04);c.lineTo(s*(q-.05),-s*.94)})}else{c.moveTo(-s*.14,-s*1.02);c.lineTo(-s*.14,-s*.95);c.moveTo(s*.14,-s*1.02);c.lineTo(s*.14,-s*.95)}c.stroke();c.restore()}
/* things he can carry, drawn around their own middle */
function itemArt(c,k,s,o){o=o||{};c.strokeStyle=INK;c.lineJoin='round';c.lineWidth=Math.max(1.5,s*.05);
if(k==='star'){c.fillStyle='#dbe2ec';c.beginPath();for(let i=0;i<8;i++){const r=i%2?s*.1:s*.29,a=i*.785;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();c.stroke();c.fillStyle=BLUE;c.beginPath();c.arc(0,0,s*.055,0,7);c.fill()}
else if(k==='smoke'){c.fillStyle='#5b667d';c.beginPath();c.arc(0,0,s*.19,0,7);c.fill();c.stroke();c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.arc(-s*.06,-s*.07,s*.05,0,7);c.fill();c.strokeStyle='#e8b923';c.beginPath();c.moveTo(s*.05,-s*.18);c.quadraticCurveTo(s*.1,-s*.32,s*.2,-s*.28);c.stroke()}
else if(k==='umbrella'){c.lineWidth=Math.max(2,s*.06);if(o.open){c.beginPath();c.moveTo(0,s*.62);c.lineTo(0,-s*.2);c.stroke();c.beginPath();c.moveTo(-s*.62,0);c.quadraticCurveTo(-s*.5,-s*.55,0,-s*.58);c.quadraticCurveTo(s*.5,-s*.55,s*.62,0);for(let i=2;i>=-2;i--)c.quadraticCurveTo(s*(i*.248+.124),-s*.14,s*i*.248,0);c.quadraticCurveTo(-s*.56,-s*.1,-s*.62,0);c.fillStyle='#e0563b';c.fill();c.stroke();c.beginPath();c.moveTo(0,-s*.58);c.lineTo(-s*.2,-s*.03);c.moveTo(0,-s*.58);c.lineTo(s*.2,-s*.03);c.stroke()}
else{c.rotate(.5);c.beginPath();c.moveTo(0,-s*.45);c.lineTo(0,s*.3);c.quadraticCurveTo(0,s*.42,s*.1,s*.36);c.stroke();c.fillStyle='#e0563b';c.beginPath();c.moveTo(0,-s*.42);c.lineTo(s*.11,s*.14);c.lineTo(-s*.11,s*.14);c.closePath();c.fill();c.stroke()}}
else if(k==='box'){const z=s*.94;c.lineWidth=Math.max(2,s*.075);c.fillStyle='#d8a765';c.fillRect(-z/2,-z/2+s*.02,z,z);c.strokeRect(-z/2,-z/2+s*.02,z,z);c.fillStyle='#c08a48';c.fillRect(-z/2,-z*.1,z,z*.22);c.strokeRect(-z/2,-z*.1,z,z*.22);c.fillStyle='#fff';c.fillRect(-s*.17,-s*.36,s*.34,s*.2);c.fillStyle=BLUE;c.fillRect(-s*.12,-s*.29,s*.24,s*.06)}
else if(k==='belt'){const w=o.color||'#fff';c.fillStyle=w;c.beginPath();c.moveTo(-s*.4,-s*.12);c.quadraticCurveTo(0,s*.1,s*.4,-s*.12);c.lineTo(s*.4,s*.06);c.quadraticCurveTo(0,s*.28,-s*.4,s*.06);c.closePath();c.fill();c.stroke();[[-.12,.35],[.14,.3]].forEach(([a,b])=>{c.beginPath();c.moveTo(0,s*.05);c.lineTo(s*a-s*.07,s*b);c.lineTo(s*a+s*.06,s*(b+.04));c.lineTo(s*.06,s*.08);c.closePath();c.fill();c.stroke()});c.beginPath();c.arc(s*.01,s*.07,s*.09,0,7);c.fill();c.stroke()}}
function gong(c,X,Y,s){const h=g&&g.blind>200?Math.sin(tick*.9)*s*.05:0,lw=Math.max(2,s*.08);c.strokeStyle=INK;c.lineWidth=lw*1.4;c.beginPath();c.moveTo(X-s*.1,Y+s);c.lineTo(X-s*.1,Y-s*.35);c.lineTo(X+s*1.1,Y-s*.35);c.lineTo(X+s*1.1,Y+s);c.stroke();c.lineWidth=lw*.6;c.beginPath();c.moveTo(X+s*.3,Y-s*.35);c.lineTo(X+s*.3,Y+s*.05);c.moveTo(X+s*.7,Y-s*.35);c.lineTo(X+s*.7,Y+s*.05);c.stroke();c.lineWidth=lw;c.fillStyle='#e8b923';c.beginPath();c.arc(X+s*.5+h,Y+s*.36,s*.46,0,7);c.fill();c.stroke();c.fillStyle='#fbe28a';c.beginPath();c.arc(X+s*.5+h,Y+s*.36,s*.2,0,7);c.fill()}
/* the big one. X is the front of its mouth, Y the floor under it */
function bigVac(c,X,Y,s,dir,k,calmly){const b=calmly?0:Math.sin(k*.9)*s*.05,lw=Math.max(3,s*.1),h=s*4.6;c.save();c.translate(X,Y+b);c.scale(dir,1);c.strokeStyle=INK;c.lineJoin='round';c.lineWidth=lw;
/* hose and dust */
if(!calmly){c.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<7;i++){const q=((k*.035+i/7)%1);c.beginPath();c.arc(s*(3.4*(1-q))+s*.1,-s*(1.1+Math.sin(i*2.1)*1.5*(1-q)),s*.13*(1-q)+s*.04,0,7);c.fill()}}
c.fillStyle='#8fb7ee';c.beginPath();c.moveTo(-s*7,-s*.5);c.lineTo(-s*7,-h*.72);c.quadraticCurveTo(-s*6.4,-h,-s*4.2,-h);c.lineTo(-s*2.6,-h);c.quadraticCurveTo(-s*1.3,-h*.96,-s*1.2,-h*.62);c.lineTo(-s*1.2,-s*.5);c.closePath();c.fill();c.stroke();
c.fillStyle=BLUE;c.fillRect(-s*7,-s*1.5,s*5.8,s*.5);c.strokeRect(-s*7,-s*1.5,s*5.8,s*.5);c.fillStyle='rgba(255,255,255,.45)';c.fillRect(-s*6.3,-h*.86,s*2.2,s*.28);
/* bag window full of things it already ate */
c.fillStyle='#eaf3ff';c.beginPath();c.ellipse(-s*5,-s*2.6,s*1.25,s*.85,0,0,7);c.fill();c.stroke();[['#2f7de1',-.6],['#e0563b',.1],['#e8b923',.75]].forEach(([q,o],i)=>{c.save();c.translate(-s*(5-o),-s*(2.5+Math.sin(k*.3+i*2)*.28));c.rotate(k*.12+i);shoeArt(c,s*1.3,q);c.restore();c.strokeStyle=INK;c.lineWidth=lw});
/* face */
const by=-h*.72;c.fillStyle='#fff';[-3.1,-2].forEach(q=>{c.beginPath();c.ellipse(s*q,by,s*.42,s*.5,0,0,7);c.fill();c.stroke()});c.fillStyle=INK;[-3.1,-2].forEach(q=>{c.beginPath();c.arc(s*(q+.16),by+s*.08,s*.17,0,7);c.fill()});if(!calmly){c.lineWidth=lw*1.3;c.beginPath();c.moveTo(-s*3.7,by-s*.75);c.lineTo(-s*2.75,by-s*.42);c.moveTo(-s*1.45,by-s*.75);c.lineTo(-s*2.3,by-s*.42);c.stroke();c.lineWidth=lw}
/* mouth */
c.fillStyle='#46536b';c.beginPath();c.moveTo(-s*1.4,-s*2.2);c.lineTo(0,-s*2.9);c.lineTo(0,-s*.08);c.lineTo(-s*1.4,-s*.5);c.closePath();c.fill();c.stroke();c.fillStyle='#e0563b';c.beginPath();c.ellipse(0,-s*1.48,s*.3,s*1.4,0,0,7);c.fill();c.stroke();c.fillStyle='#331b22';c.beginPath();c.ellipse(s*.05,-s*1.48,s*.17,s*1.1,0,0,7);c.fill();
c.fillStyle=INK;[-6.1,-2.3].forEach(q=>{c.beginPath();c.arc(q*s,-s*.42,s*.46,0,7);c.fill();c.fillStyle='#8a94a6';c.save();c.translate(q*s,-s*.42);c.rotate(k*.2);c.fillRect(-s*.3,-s*.06,s*.6,s*.12);c.restore();c.fillStyle=INK});c.restore()}
function curtain(c,x,y,X,Y,s,P,at){c.fillStyle=P.cur;c.fillRect(X-.5,Y-.5,s+1,s+1);c.fillStyle='rgba(29,36,51,.16)';for(let i=0;i<2;i++)c.fillRect(X+s*(.12+i*.5),Y,s*.18,s);if(at(x,y-1)!=='H'){c.fillStyle=INK;c.fillRect(X-s*.08,Y-s*.06,s*1.16,s*.12)}}
function door(c,X,Y,s,open){c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.085);c.fillStyle=open?BLUE:'#97a3b6';c.fillRect(X+s*.04,Y-s*.42,s*.92,s*1.42);c.strokeRect(X+s*.04,Y-s*.42,s*.92,s*1.42);c.fillStyle=open?'#fff8dc':'#c9d1dd';c.fillRect(X+s*.2,Y-s*.24,s*.6,s*1.24);c.lineWidth=Math.max(1.5,s*.05);c.strokeRect(X+s*.2,Y-s*.24,s*.6,s*1.24);
if(!open){c.beginPath();c.moveTo(X+s*.5,Y-s*.24);c.lineTo(X+s*.5,Y+s);c.stroke();c.fillStyle='#e8b923';c.fillRect(X+s*.36,Y+s*.3,s*.28,s*.24);c.strokeRect(X+s*.36,Y+s*.3,s*.28,s*.24)}}
function coin(c,X,Y,s,k){const w=s*.2*Math.abs(Math.cos(k))+s*.045;c.fillStyle='#f5c92f';c.strokeStyle=INK;c.lineWidth=Math.max(1.5,s*.06);c.beginPath();c.ellipse(X,Y,w,s*.24,0,0,7);c.fill();c.stroke();if(w>s*.12){c.fillStyle='#fff3bd';c.fillRect(X-w*.35,Y-s*.13,w*.3,s*.2)}}
function shoeArt(c,s,col){c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=Math.max(1.5,s*.05);c.beginPath();c.moveTo(-s*.15,-s*.17);c.lineTo(s*.02,-s*.17);c.quadraticCurveTo(s*.05,-s*.07,s*.2,-s*.08);c.quadraticCurveTo(s*.33,-s*.05,s*.31,s*.05);c.lineTo(-s*.15,s*.05);c.closePath();c.fill();c.stroke()}
/* the ninja, feet at X,Y and s tall */
function ninja(c,X,Y,s,o){const f=o.face||1,BLUE=o.belt||'#2f7de1';c.save();c.translate(X,Y);if(o.alpha)c.globalAlpha=o.alpha;c.lineCap='round';c.lineJoin='round';
let rot=0;if(o.down>0){const k=o.kind;rot=k==='splat'?Math.PI/2*f:k==='trip'?Math.PI/2*f*Math.min(1,(40-o.down)/8):k==='shot'?-Math.PI/2*f:k==='spike'?Math.sin(o.tick*.9)*.35:Math.sin(o.tick*.5)*.7;if(o.down<12)rot*=o.down/12;c.translate(0,-Math.abs(Math.sin(rot))*s*.25);c.rotate(rot)}
else if(o.wob>0)c.rotate(Math.sin(o.wob*.55)*.42);
else if(o.squash)c.scale(1+o.squash*.02,1-o.squash*.025);
c.scale(o.down>0?f:o.sliding?-o.wall:f,1);
const run=o.ground&&Math.abs(o.vx)>.02,ph=o.run||0,air=!o.ground&&!(o.down>0),lw=Math.max(2.5,s*.12);
let a=run?Math.sin(ph)*.26:.1,b=run?Math.sin(ph+Math.PI)*.26:-.12,la=run?Math.max(0,Math.cos(ph))*.12:0,lb=run?Math.max(0,Math.cos(ph+Math.PI))*.12:0;
if(air){a=.2;b=-.2;la=o.vy<0?.16:.05;lb=o.vy<0?.02:.12}if(o.down>0){a=.24;b=-.22;la=.12+Math.sin(o.tick*.6)*.06;lb=.02}
const hip=-s*.36,sh=-s*.62;
const line=(...q)=>{c.beginPath();c.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)c.lineTo(q[i],q[i+1]);c.stroke()};
/* extra belts go wherever they fit: head first, then arms and legs */
const B=o.bands||[],on={h:[],af:[],lf:[],ab:[],lb:[]};B.slice(1,13).forEach((t,i)=>on[['h','af','lf','ab','lb'][i<1?0:1+(i-1)%4]].push(t));
const wrap=(x,y,a,w,t)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle=beltCol(t);c.fillRect(-s*.045,-w/2,s*.09,w);if(t===6){c.fillStyle='#aab4c5';c.fillRect(-s*.045,-w/2,s*.018,w);c.fillRect(s*.027,-w/2,s*.018,w)}c.restore()};
const limb=(k,...q)=>{line(...q);on[k].forEach((t,i)=>{const e=i%2?[q[0],q[1],q[2],q[3]]:[q[2],q[3],q[4],q[5]],f=i>1?.75:.4;wrap(e[0]+(e[2]-e[0])*f,e[1]+(e[3]-e[1])*f,Math.atan2(e[3]-e[1],e[2]-e[0]),lw*1.5,t)});c.strokeStyle=INK;c.lineWidth=lw};
c.strokeStyle=INK;c.lineWidth=lw;
/* scarf tails sit behind him */
const fl=Math.sin(o.tick*.25)*s*.05,dr=Math.min(1,Math.abs(o.vx||0)*5);c.strokeStyle=BLUE;c.lineWidth=s*.075;line(-s*.14,sh-s*.2,-s*.32,sh-s*(.2+dr*.05)+fl,-s*.5,sh-s*(.12+dr*.12)-fl);c.strokeStyle=INK;c.lineWidth=lw;
limb('lb',0,hip,b*s*.6,-s*.17-lb*s*.5,b*s,-s*.06-lb*s);
const feet=[[a*s,-la*s],[b*s,-lb*s]];
const foot=i=>{if(o.lost&&i===1){c.fillStyle='#f2c9a5';c.lineWidth=Math.max(1.5,s*.05);c.beginPath();c.ellipse(feet[1][0]+s*.05,feet[1][1]-s*.05,s*.1,s*.055,0,0,7);c.fill();c.stroke();c.lineWidth=lw;return}c.save();c.translate(feet[i][0]+s*.02,feet[i][1]-s*.05);shoeArt(c,s*.92,o.shoe||BLUE);c.restore();c.strokeStyle=INK;c.lineWidth=lw};
foot(1);
/* back arm */
if(air)limb('ab',0,sh+s*.04,-s*.18,sh-s*.1,-s*.27,sh-s*.26);else if(o.down>0)limb('ab',0,sh+s*.04,-s*.2,sh+s*.1,-s*.3,sh-s*.06);else limb('ab',0,sh+s*.04,-s*.1-a*s*.2,sh+s*.16,-a*s*.8,sh+s*.24);
/* body */
c.lineWidth=s*.24;line(0,hip-s*.02,0,sh+s*.06);c.lineWidth=lw;
limb('lf',0,hip,a*s*.6+s*.02,-s*.17-la*s*.5,a*s,-s*.06-la*s);foot(0);
{const t=B[0]||3,w=beltCol(t),L=TIERS[t].tail,sw=fl*.6;c.fillStyle=w;c.fillRect(-s*.135,hip-s*.075,s*.27,s*.095);if(t===6){c.fillStyle='#aab4c5';c.fillRect(-s*.135,hip-s*.075,s*.27,s*.02);c.fillRect(-s*.135,hip,s*.27,s*.02)}
const tail=(...q)=>{if(t===6||t===1){c.strokeStyle=t===6?'#aab4c5':INK;c.lineWidth=s*.095;line(...q)}c.strokeStyle=w;c.lineWidth=s*.065;line(...q)};
if(L===1){tail(s*.07,hip,s*.13,hip+s*.15+sw);tail(s*.05,hip,s*.03,hip+s*.17-sw)}
else{const e=L===3?.72:.42,lift=air?-s*.16+fl:0;tail(s*.07,hip,s*.13,hip+s*.13+sw);tail(-s*.12,hip,-s*.3,hip+s*.1,-s*.42,lift-s*.05,-s*(.42+e*.5),lift-s*(.05+.05*Math.max(0,Math.sin(ph))),-s*(.42+e),lift-s*.035)}}
c.strokeStyle=INK;c.lineWidth=lw;if(o.held&&!(o.down>0)){const k=o.held;if(k==='box'){limb('af',0,sh+s*.04,s*.2,sh-s*.12,s*.2,sh-s*.42);line(0,sh+s*.04,-s*.2,sh-s*.12,-s*.2,sh-s*.42);c.save();c.translate(0,sh-s*.86);itemArt(c,'box',s*.8);c.restore()}else if(k==='umbrella'){limb('af',0,sh+s*.04,s*.2,sh-s*.05,s*.25,sh-s*.26);c.save();c.translate(s*.25,sh-s*.62);itemArt(c,'umbrella',s*.95,{open:1});c.restore()}else{limb('af',0,sh+s*.04,s*.18,sh+s*.1,s*.34,sh-s*.02);c.save();c.translate(s*.4,sh-s*.06);if(k==='star')c.rotate(o.tick*.05);itemArt(c,k,s*.85);c.restore()}c.strokeStyle=INK;c.lineWidth=lw}else if(air)limb('af',0,sh+s*.04,s*.17,sh-s*.02,s*.3,sh-s*.13);else if(o.sliding)limb('af',0,sh+s*.04,-s*.12,sh-s*.08,-s*.2,sh-s*.2);else if(o.down>0)limb('af',0,sh+s*.04,s*.2,sh+s*.02,s*.32,sh-s*.1);else limb('af',0,sh+s*.04,s*.12+b*s*.1,sh+s*.17,s*.08-b*s*.9,sh+s*.2);
/* head */
const hy=sh-s*.17;c.fillStyle=INK;c.beginPath();c.arc(s*.02,hy,s*.205,0,7);c.fill();c.fillStyle='#f2c9a5';c.beginPath();c.roundRect?c.roundRect(-s*.03,hy-s*.05,s*.24,s*.115,s*.04):c.rect(-s*.03,hy-s*.05,s*.24,s*.115);c.fill();
c.fillStyle=BLUE;c.fillRect(-s*.18,hy-s*.13,s*.395,s*.08);on.h.forEach(t=>{c.fillStyle=beltCol(t);c.fillRect(-s*.155,hy-s*.215,s*.34,s*.07);if(t===6){c.fillStyle='#aab4c5';c.fillRect(-s*.155,hy-s*.215,s*.34,s*.016)}c.strokeStyle=beltCol(t);c.lineWidth=s*.06;line(-s*.14,hy-s*.18,-s*.28,hy-s*.27+fl,-s*.38,hy-s*.2-fl)});
c.strokeStyle=INK;c.fillStyle=INK;if(o.down>0){c.lineWidth=s*.028;[[.045],[.145]].forEach(([e])=>{line(s*(e-.025),hy-s*.02,s*(e+.025),hy+s*.035);line(s*(e+.025),hy-s*.02,s*(e-.025),hy+s*.035)})}else{const bl=o.tick%150<6?.012:.034;c.beginPath();c.ellipse(s*.06,hy+s*.008,s*.02,s*bl,0,0,7);c.ellipse(s*.15,hy+s*.008,s*.02,s*bl,0,0,7);c.fill()}
c.restore()}
function vacuum(c,X,Y,s,dir,off,k){c.save();c.translate(X,Y);c.scale(dir,1);c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.07);c.fillStyle=off?'#b9c1ce':'#fff';c.beginPath();c.moveTo(-s*.42,-s*.08);c.lineTo(-s*.42,-s*.24);c.quadraticCurveTo(-s*.38,-s*.45,0,-s*.45);c.quadraticCurveTo(s*.38,-s*.45,s*.42,-s*.24);c.lineTo(s*.42,-s*.08);c.closePath();c.fill();c.stroke();c.fillStyle=off?'#8a94a6':'#e0563b';c.beginPath();c.arc(s*.22,-s*.27,s*.065,0,7);c.fill();c.fillStyle=BLUE;c.fillRect(-s*.3,-s*.3,s*.3,s*.07);c.fillStyle=INK;[-.25,.25].forEach(q=>{c.beginPath();c.arc(q*s,-s*.07,s*.075,0,7);c.fill()});if(!off){c.strokeStyle=INK;c.lineWidth=s*.04;for(let i=0;i<3;i++){c.beginPath();c.moveTo(s*(.4+i*.05),-s*.08);c.lineTo(s*(.47+i*.05+Math.sin(k*.8+i)*.04),0);c.stroke()}}c.restore()}
function lamp(c,t,X,Y,s,world){let d0=0;if(!(world.blind>0||t.out>0)){c.fillStyle=t.lit?'rgba(224,86,59,.30)':'rgba(245,201,47,.26)';c.beginPath();c.moveTo(X,Y);
for(let i=0;i<=18;i++){const a=t.ang-.33+.66*i/18,ca=Math.cos(a),sa=Math.sin(a);let d=0;while(d<9&&!world.solid(Math.floor(t.x+ca*d),Math.floor(t.y+sa*d)))d+=.16;c.lineTo(X+ca*d*s,Y+sa*d*s);d0=d}c.closePath();c.fill();c.strokeStyle=t.lit?'rgba(194,58,32,.8)':'rgba(184,138,16,.45)';c.lineWidth=1.5;c.stroke()}
c.save();c.translate(X,Y);c.rotate(t.ang);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.07);c.beginPath();c.moveTo(-s*.18,-s*.2);c.lineTo(s*.34,-s*.32);c.lineTo(s*.34,s*.32);c.lineTo(-s*.18,s*.2);c.closePath();c.fill();c.stroke();c.fillStyle=t.lit?'#e0563b':'#f5c92f';c.fillRect(s*.28,-s*.24,s*.12,s*.48);c.strokeRect(s*.28,-s*.24,s*.12,s*.48);c.restore();
if(world.blind>0||t.out>0){c.fillStyle='#e8b923';c.strokeStyle=INK;c.lineWidth=1.5;for(let i=0;i<3;i++){const a=tick*.09+i*2.1,qx=X+Math.cos(a)*s*.6,qy=Y+s*.1+Math.sin(a)*s*.2;c.beginPath();for(let j=0;j<10;j++){const r=j%2?s*.07:s*.16,b=j*.628-1.57;c.lineTo(qx+Math.cos(b)*r,qy+Math.sin(b)*r)}c.closePath();c.fill();c.stroke()}return}
if(t.see>1){const k=Math.min(1,t.see/(t.need||25));c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2;c.fillRect(X-s*.4,Y+s*.5,s*.8,s*.18);c.fillStyle='#e0563b';c.fillRect(X-s*.4,Y+s*.5,s*.8*k,s*.18);c.strokeRect(X-s*.4,Y+s*.5,s*.8,s*.18)}}
function words(c,t,X,Y,size,col,line){c.font='900 '+size+'px "Trebuchet MS","Segoe UI",sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=line||size*.28;c.strokeStyle='#fff';c.strokeText(t,X,Y);c.fillStyle=col;c.fillText(t,X,Y)}
function wrap(c,t,max){const o=[];let l='';t.split(' ').forEach(w=>{if(c.measureText(l+' '+w).width>max&&l){o.push(l);l=w}else l=l?l+' '+w:w});o.push(l);return o}
const pose=p=>({face:p.face,down:p.down,kind:p.downKind,ground:p.ground,vx:p.vx,vy:p.vy,run:p.run,wall:p.wall,sliding:p.sliding,squash:p.squash,wob:p.wob,belt:beltNow(),bands:worn(),held:g.held&&g.held.kind,tick:g.tick,lost:!!g.shoe,shoe:g.shoeType.color});
function drawGame(){const w=g.def.world,P=PAL[w],p=g.p,keep=[camX,camY,p.x,p.y];
/* draw between two rule ticks so fast screens stay smooth */
if(prev){const k=Math.min(1,acc/(1000/60));camX=prev[0]+(camX-prev[0])*k;camY=prev[1]+(camY-prev[1])*k;p.x=prev[2]+(p.x-prev[2])*k;p.y=prev[3]+(p.y-prev[3])*k}
paint(w,P,p);[camX,camY,p.x,p.y]=keep}
function paint(w,P,p){cx.save();
if(shake>0){cx.translate((Math.random()-.5)*shake*.7,(Math.random()-.5)*shake*.7)}
backdrop(cx,w,camX*T,camY*T,W,VH);
const x0=Math.max(0,Math.floor(camX)),x1=Math.min(g.COLS-1,Math.ceil(camX+W/T)),y0=Math.max(0,Math.floor(camY)),y1=Math.min(g.ROWS-1,Math.ceil(camY+VH/T));
/* outside of the level */
cx.fillStyle=P.seam;if(px(0)>0){cx.fillRect(0,0,px(0),VH);cx.fillRect(px(g.COLS),0,W,VH)}if(py(0)>0)cx.fillRect(0,0,W,py(0));if(py(g.ROWS)<VH)cx.fillRect(0,py(g.ROWS),W,VH);
for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(g.grid[y][x]==='H')curtain(cx,x,y,px(x),py(y),T,P,g.tile);
(g.def.signs||[]).forEach(s=>{const X=px(s.x),Y=py(s.y);if(X<-T*8||X>W+T*8)return;const z=Math.max(13,Math.min(20,T*.42));cx.font='700 '+z+'px "Trebuchet MS","Segoe UI",sans-serif';const L=wrap(cx,s.t,Math.max(130,T*5.4)),ww=Math.max(...L.map(l=>cx.measureText(l).width))+z*1.4,h=L.length*z*1.25+z*.8;cx.fillStyle='#fff';cx.strokeStyle=INK;cx.lineWidth=3;cx.fillRect(X-ww/2,Y-h/2,ww,h);cx.strokeRect(X-ww/2,Y-h/2,ww,h);cx.fillStyle=INK;cx.textAlign='center';cx.textBaseline='middle';L.forEach((l,i)=>cx.fillText(l,X,Y+(i-(L.length-1)/2)*z*1.25));cx.textBaseline='alphabetic'});
g.turrets.forEach(t=>{const X=px(t.x),Y=py(t.y);if(X>-9*T&&X<W+9*T&&Y>-9*T&&Y<VH+9*T)lamp(cx,t,X,Y,T,g)});
for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=g.grid[y][x];if(t==='.'||t==='H')continue;if(t==='D')door(cx,px(x),py(y),T,g.switchOn);else tileArt(cx,t,x,y,px(x),py(y),T,P,g.tile,t==='C'?g.crumble.get(y*g.COLS+x)||0:0)}
g.golds.forEach(c=>{if(!c.got)coin(cx,px(c.x),py(c.y)+Math.sin(tick*.08+c.x)*T*.06,T,tick*.05+c.x)});
g.clouds.forEach(q=>{const k=Math.min(1,q.life/50),e=Math.min(1,(330-q.life)/14);for(let i=0;i<9;i++){const a=i*.7+q.x,r=(i?1.15:0)*e;cx.fillStyle='rgba('+(i%2?'236,241,250':'214,222,236')+','+.8*k+')';cx.beginPath();cx.arc(px(q.x+Math.cos(a+tick*.006)*r),py(q.y+Math.sin(a+tick*.006)*r*.8),T*(.85+.12*Math.sin(tick*.05+i))*e,0,7);cx.fill()}});
if(g.belt&&!g.gotBelt){const q=g.belt,had=rec(g.def.name).belt;cx.save();cx.globalAlpha=had?.45:1;cx.translate(px(q.x),py(q.y)+Math.sin(tick*.07)*T*.08);if(!had){cx.fillStyle='rgba(255,255,255,.55)';cx.beginPath();cx.arc(0,0,T*(.62+.05*Math.sin(tick*.1)),0,7);cx.fill()}itemArt(cx,'belt',T,{color:'#fff'});cx.restore()}
g.items.forEach(q=>{if(q.kind==='smoke'&&q.rest&&q.wait>0)return;cx.save();cx.translate(px(q.x),py(q.y));if(q.rest&&!q.taken){cx.fillStyle='rgba(255,255,255,'+(.35+.2*Math.sin(tick*.1))+')';cx.beginPath();cx.arc(0,0,T*.46,0,7);cx.fill()}cx.rotate(q.spin||0);itemArt(cx,q.kind,T);cx.restore()});
g.robots.forEach(r=>vacuum(cx,px(r.x),py(r.y),T,r.dir,r.stun>0,g.tick));
/* the blue mats in a chase */
g.marks.forEach(q=>{const X=px(q.x),Y=py(q.y);if(X<-T*2||X>W+T*2)return;cx.strokeStyle=INK;cx.lineWidth=Math.max(2,T*.05);cx.fillStyle=q.on?BLUE:'#fff';cx.fillRect(X-T*.8,Y-T*.13,T*1.6,T*.15);cx.strokeRect(X-T*.8,Y-T*.13,T*1.6,T*.15);cx.beginPath();cx.moveTo(X+T*.7,Y);cx.lineTo(X+T*.7,Y-T*1.7);cx.stroke();cx.beginPath();cx.moveTo(X+T*.7,Y-T*1.7);cx.lineTo(X+T*.7-T*.75,Y-T*(1.42+(q.on?.05*Math.sin(tick*.12):0)));cx.lineTo(X+T*.7,Y-T*1.1);cx.closePath();cx.fill();cx.stroke()});
if(g.shoe){const s=g.shoe,X=px(s.x),Y=py(s.y);cx.save();cx.translate(X,Y+T*.08);cx.rotate(s.rest?0:s.spin);shoeArt(cx,T*1.15,g.shoeType.color);cx.restore();if(tick%40<26)words(cx,'!',X,Y-T*.4,Math.max(18,T*.6),BLUE2)}
if(ghost&&sv.set.ghost&&g.started){const q=ghost[Math.floor(g.time/5)];if(q)ninja(cx,px(q[0]+.3),py(q[1]+.9),T,{alpha:.26,face:q[2]||1,ground:true,vx:.1,run:g.time*.3,tick:g.tick})}
g.bullets.forEach(b=>{cx.fillStyle='#e0563b';cx.strokeStyle=INK;cx.lineWidth=2;cx.beginPath();cx.arc(px(b.x),py(b.y),T*.13,0,7);cx.fill();cx.stroke()});
{let sy=Math.floor(p.y+p.h+.05),n=0;const sx=Math.floor(p.x+p.w/2);while(n<6&&!g.solid(sx,sy)&&g.tile(sx,sy)!=='-'){sy++;n++}if(n<6){const k=1-n/7;cx.fillStyle='rgba(20,28,48,'+.24*k+')';cx.beginPath();cx.ellipse(px(p.x+p.w/2),py(sy)+T*.04,T*.42*k,T*.1*k,0,0,7);cx.fill()}}
if(g.chase&&g.started){const c=g.chase;bigVac(cx,px(c.x),py(g.ROWS-1),T,c.dir,g.tick);const d=(p.x+.3-c.x)*c.dir;if(d<5&&sv.set.shake)shake=Math.max(shake,2.5)}
/* where a throw might go. The cone gets thinner as his aim gets better */
if(g.held&&g.held.kind==='star'&&p.down<=0){const q=g.target(),hx=px(p.x+p.w/2),hy=py(p.y+p.h*.38),a=q?Math.atan2(q[1]-p.y-p.h*.38,q[0]-p.x-p.w/2):p.face>0?0:Math.PI,r=T*(q?Math.min(6,Math.hypot(q[0]-p.x-.3,q[1]-p.y-.35)):3.4);cx.fillStyle='rgba(47,125,225,.16)';cx.beginPath();cx.moveTo(hx,hy);cx.arc(hx,hy,r,a-g.aim,a+g.aim);cx.closePath();cx.fill();if(q){cx.strokeStyle='#c23a20';cx.lineWidth=Math.max(2,T*.06);cx.beginPath();cx.arc(px(q[0]),py(q[1]),T*(.55+.05*Math.sin(tick*.2)),0,7);cx.stroke()}}
rings=rings.filter(r=>{r.k+=.5;cx.globalAlpha=Math.max(0,1-r.k/22);cx.strokeStyle='#e8b923';cx.lineWidth=T*.16;cx.beginPath();cx.arc(px(r.x),py(r.y),r.k*T*.4,0,7);cx.stroke();cx.globalAlpha=1;return r.k<22});
if(!(p.inv>0&&p.down<=0&&tick%8<3)){cx.save();if(flip>0){cx.translate(px(p.x+p.w/2),0);cx.scale(Math.cos(flip*.4),1);cx.translate(-px(p.x+p.w/2),0)}ninja(cx,px(p.x+p.w/2),py(p.y+p.h),T*1.18,pose(p));cx.restore()}
if(p.wob>0)words(cx,'JUMP!',px(p.x+p.w/2),py(p.y)-T*.35,Math.max(18,T*.55)*(1+Math.sin(p.wob*.5)*.12),'#c23a20');
else if(g.hidden)words(cx,'shh',px(p.x+p.w/2),py(p.y)-T*.3,Math.max(13,T*.4),BLUE2);
parts.forEach(q=>{cx.globalAlpha=Math.min(1,q.life/15);cx.fillStyle=q.c;const z=Math.max(3,T*.11);cx.fillRect(px(q.x)-z/2,py(q.y)-z/2,z,z)});cx.globalAlpha=1;
bubbles.forEach(b=>{cx.globalAlpha=Math.min(1,b.life/20);words(cx,b.t,px(b.x),py(b.y),Math.max(20,T*.72)*(1+Math.max(0,b.life-50)*.04),BLUE2)});cx.globalAlpha=1;
pointer();cx.restore();danger(p);keyHint();
if(VH<H){cx.fillStyle='#e6effb';cx.fillRect(0,VH,W,H-VH);cx.fillStyle=INK;cx.fillRect(0,VH,W,4)}
if(g.won&&freezeWin<=0)return}
/* red glow on the side the big vacuum comes from, stronger as it gets close */
function danger(p){const c=g.chase;if(!c||!g.started||g.won)return;const d=(p.x+.3-c.x)*c.dir,k=Math.max(0,Math.min(1,1-(d-2)/11));if(k<=0)return;const w=Math.min(W*.3,150),x=c.dir>0?0:W,q=cx.createLinearGradient(x,0,x+w*c.dir,0),a=k*.5*(.75+.25*Math.sin(tick*.25));q.addColorStop(0,'rgba(224,86,59,'+a+')');q.addColorStop(1,'rgba(224,86,59,0)');cx.fillStyle=q;cx.fillRect(c.dir>0?0:W-w,0,w,VH)}
/* first level only: shows the keys until he has run and jumped */
function keyHint(){if(lvl||tutM>30&&tutJ||touchOn()||portrait)return;const s=46,y=20,x0=W/2-150;const cap=(x,w,on,fn)=>{cx.fillStyle=on?BLUE2:'#fff';cx.strokeStyle=INK;cx.lineWidth=3;cx.beginPath();cx.roundRect?cx.roundRect(x,y,w,s,9):cx.rect(x,y,w,s);cx.fill();cx.stroke();cx.fillStyle=on?'#fff':BLUE2;fn(x+w/2,y+s/2)};
const tri=d=>(x,y)=>{cx.beginPath();cx.moveTo(x+9*d,y);cx.lineTo(x-7*d,y-10);cx.lineTo(x-7*d,y+10);cx.fill()};
cap(x0,s,held('l'),tri(-1));cap(x0+s+8,s,held('r'),tri(1));cap(x0+s*2+34,166,held('j'),(x,y)=>{cx.font='800 17px "Trebuchet MS",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('SPACE to jump',x,y+1);cx.textBaseline='alphabetic'})}
/* an arrow at the screen edge: the shoe first, then the switch, then the door */
function pointer(){if(mode!=='play'||g.won)return;let q=null,c=BLUE2;if(g.shoe){q=[g.shoe.x,g.shoe.y];c='#c23a20'}else{const f=g.switchOn?'D':g.hasS?'S':'A'+g.dummies;if(g.aimK!==f){g.aimK=f;let near=1e9;for(let y=0;y<g.ROWS;y++)for(let x=0;x<g.COLS;x++)if(g.grid[y][x]===f[0]){const e=Math.hypot(x-g.p.x,y-g.p.y);if(e<near){near=e;g.aimAt=[x+.5,y+.5]}}}q=g.aimAt}
if(!q)return;const X=px(q[0]),Y=py(q[1]),m=30,top=portrait?118:m;if(X>0&&X<W&&Y>0&&Y<VH)return;const ex=Math.max(m,Math.min(W-m,X)),ey=Math.max(top,Math.min(VH-m,Y)),a=Math.atan2(Y-ey,X-ex);
cx.save();cx.translate(ex,ey);cx.fillStyle='#fff';cx.strokeStyle=INK;cx.lineWidth=3;cx.beginPath();cx.arc(0,0,17,0,7);cx.fill();cx.stroke();cx.rotate(a);cx.fillStyle=c;cx.beginPath();cx.moveTo(11,0);cx.lineTo(-6,-8);cx.lineTo(-6,8);cx.fill();cx.restore()}
/* title picture: he jogs along, trips, gets up, for ever. Also used for the store covers. */
function logo(c,X,Y,z){c.save();c.translate(X,Y);c.rotate(-.045);c.font='900 '+z+'px "Trebuchet MS","Segoe UI",sans-serif';c.textAlign='center';c.lineJoin='round';[['BLUE',0,BLUE],['BELT',z*.86,'#fff']].forEach(([t,y,f])=>{c.lineWidth=z*.24;c.strokeStyle=INK;c.strokeText(t,z*.03,y+z*.05);c.strokeText(t,0,y);c.fillStyle=f;c.fillText(t,0,y)});c.restore()}
function scene(c,w,h,k,o){o=o||{};const s=o.s||Math.min(w*.4,h*.3),fy=o.floor||h*.66,cyc=k%300,down=cyc>210&&cyc<=262?262-cyc:0,mov=cyc<=210,sx=(k-Math.max(0,cyc-210))*s*.022;
backdrop(c,o.world||0,sx*2.2,0,w,h);
const t=s*.42,P=PAL[o.world||0],off=sx%t;c.save();for(let x=-1;x<w/t+2;x++)for(let y=0;y<(h-fy)/t;y++)tileArt(c,'#',x+Math.floor(sx/t),y,x*t-off,fy+y*t,t,P,(a,b)=>b<0?'.':'#',0);c.restore();
for(let i=0;i<4;i++){const gx=((i*w*.42-sx)%(w*1.68)+w*1.68)%(w*1.68)-w*.2;if(gx>w*.5+s*.35||o.coins)coin(c,gx,fy-s*(.34+.16*(i%2)),s*.55,k*.05+i)}
const X=w*(o.x||.5);ninja(c,X,fy,s,{face:1,down:o.down===undefined?down:o.down,kind:'trip',ground:true,vx:mov||o.run?.16:0,run:k*.24,tick:k,shoe:o.shoe||shoeNow().color,belt:o.belt||beltNow(),bands:o.belt?[3]:worn(),lost:down>0||o.lost});
if(down>0||o.lost){const q=o.lost?.12:1-down/52,qx=o.lost?X+s*o.sx:X+s*(.35+q*.9),qy=o.lost?fy-s*o.sy:fy-s*(.25+Math.sin(q*3.1)*1.05);c.save();c.translate(qx,qy);c.rotate(q*9);shoeArt(c,s,o.shoe||shoeNow().color);c.restore();if(!o.quiet)words(c,'OUCH!',X-s*.1,fy-s*.75,s*.3,BLUE2)}}
function drawTitle(){const land=!portrait;scene(cx,W,H,tick,{floor:H*(land?.8:.6),s:land?H*.42:Math.min(W*.44,H*.25),x:land?.3:.5});const z=land?Math.min(H*.23,W*.13):Math.min(W*.25,H*.14);logo(cx,W*(land?.72:.5),land?H*.24:H*.17,z);
const n=stripes();if(n){cx.font='700 15px "Trebuchet MS",sans-serif';cx.textAlign='center';words(cx,n+' of '+LEVELS.length*3+' stripes   '+goldTotal()+' of '+GOLD+' gold',W*(land?.72:.5),(land?H*.24:H*.17)+z*1.45,16,INK,5)}}
/* the reason for the shoes */
function drawEnd(){const s=Math.min(W*.2,H*.2),fy=H*.72,k=tick;backdrop(cx,1,0,0,W,H);cx.fillStyle='#b8694d';cx.fillRect(0,fy,W,H);cx.fillStyle=INK;cx.fillRect(0,fy,W,4);
const bx=W/2-s*.4,bw=Math.min(W*.5,s*2.9),bh=s*2.3;cx.strokeStyle=INK;cx.lineWidth=4;cx.fillStyle='#fff8dc';cx.fillRect(bx,fy-bh,bw,bh);cx.strokeRect(bx,fy-bh,bw,bh);cx.fillStyle=BLUE;for(let i=0;i<5;i++){cx.fillStyle=i%2?'#fff':BLUE;cx.fillRect(bx+bw*i/5,fy-bh,bw/5,s*.32);cx.strokeRect(bx+bw*i/5,fy-bh,bw/5,s*.32)}
cx.font='900 '+s*.3+'px "Trebuchet MS",sans-serif';cx.textAlign='center';cx.fillStyle=INK;cx.fillText('NOODLES',bx+bw*.5,fy-bh+s*.68);
cx.fillStyle='#fff';cx.fillRect(bx+bw*.46,fy-s*1.42,bw*.48,s*.66);cx.strokeRect(bx+bw*.46,fy-s*1.42,bw*.48,s*.66);cx.fillStyle='#c23a20';cx.font='900 '+Math.min(s*.19,bw*.075)+'px "Trebuchet MS",sans-serif';cx.fillText('NO SHOES',bx+bw*.7,fy-s*1.15);cx.fillText('NO SERVICE',bx+bw*.7,fy-s*.9);
door(cx,bx+bw*.12,fy-s*.86,s*.86,true);
const X=Math.min(bx-s*.35,-s+k*s*.022),st=X>=bx-s*.36;ninja(cx,X,fy,s,{face:1,ground:true,vx:st?0:.16,run:k*.24,tick:k,shoe:shoeNow().color,belt:beltNow(),bands:worn()});
/* BLUE PHONE EDIT: the big vacuum turns up, and all it ever wanted was lunch */
const at0=(bx-s*.36+s)/(s*.022),q=k-at0-150;if(q>0){const v=s*.36,vx=Math.min(X-s*.62,-v+q*s*.016);bigVac(cx,vx,fy,v,1,k,true);if(q>170){[[X+s*.3,'#e0563b'],[vx+v*.6,BLUE]].forEach(([nx,col],i)=>{const ny=fy-s*(i?.12:.02);cx.strokeStyle=INK;cx.lineWidth=Math.max(2,s*.035);cx.fillStyle=col;cx.beginPath();cx.arc(nx,ny-s*.16,s*.15,0,3.14);cx.closePath();cx.fill();cx.stroke();cx.strokeStyle='rgba(255,255,255,.9)';for(let j=-1;j<2;j++){cx.beginPath();cx.moveTo(nx+j*s*.08,ny-s*.2);cx.quadraticCurveTo(nx+j*s*.08+Math.sin(k*.08+j)*s*.07,ny-s*.3,nx+j*s*.08,ny-s*.4);cx.stroke()}});if(k%14===0)parts.push({x:Math.random()*W,y:-10,c:[BLUE,'#e8b923','#e0563b','#19a7a0'][k/14%4|0],life:400});words(cx,'It was hungry too.',W/2,H*.13+64,Math.min(20,W*.047),'#c23a20')}}
parts=parts.filter(r=>{r.y+=1.6;cx.fillStyle=r.c;cx.fillRect(r.x+Math.sin(r.y*.03)*12,r.y,7,7);return--r.life>0});
const y=H*.13;if(st){words(cx,'So that is what they were for.',W/2,y,Math.min(28,W*.062),INK);words(cx,sv.ouches+' ouches. One bowl of noodles.',W/2,y+36,Math.min(20,W*.047),BLUE2)}
if(k>200&&k%60<42)words(cx,'Tap or press jump',W/2,H*.86,16,INK)}
/* ---------- loop ---------- */
function step(){tick++;if(flip>0)flip--;if(mode!=='play'||busy)return;if(shake>0)shake--;
prev=[camX,camY,g.p.x,g.p.y];tutor();
if(!isOpen()&&!over()&&$('win').hidden){const p=g.p;if(!g.won){if(g.started&&g.time%5===0)trail.push([+p.x.toFixed(1),+p.y.toFixed(1),p.face]);g.step(held('l'),held('r'),held('j'));
if(g.shoeType.honk&&p.ground&&Math.abs(p.vx)>.1){const q=Math.floor(p.run/3.14);if(q!==lastStep){lastStep=q;BBAudio.play('honk')}}
if(tick%6===0&&p.down<=0){if(p.ground&&Math.abs(p.vx)>.16)puff(p.x+.3-p.face*.2,p.y+p.h,1,'rgba(255,255,255,.9)',.07,16);else if(p.sliding)puff(p.x+(p.wall>0?p.w:0),p.y+p.h*.6,2,'rgba(255,255,255,.9)',.07,16)}
const bx=Math.floor(p.x+.3)+','+Math.floor(p.y+.85);if(p.sprung&&p.vy<-.55)springT[bx]=12}
else if(--freezeWin===0)congrats();
for(const k in springT)if(--springT[k]<=0)delete springT[k];
parts=parts.filter(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.008;return--q.life>0});bubbles=bubbles.filter(b=>{b.y-=.01;return--b.life>0})}
if(tick%6===0&&tools)toolBtn();
camera(false)}
function toolBtn(){const e=$('bt');if(!g)return;e.hidden=!tools;const k=g.can();e.textContent={star:'THROW',smoke:'SMOKE',umbrella:'DROP',box:'DROP',grab:'GRAB'}[k]||'HANDS';e.classList.toggle('dim',!k)}
function tutor(){if(lvl)return;if(held('l')||held('r'))tutM++;if(held('j'))tutJ=1;padEls.r.classList.toggle('hint',tutM<20);padEls.j.classList.toggle('hint',tutM>=20&&!tutJ)}
let last=performance.now(),acc=0,shown='';
function frame(now){acc+=Math.min(100,Math.max(0,now-last));last=now;pollJoy();while(acc>=1000/60){step();acc-=1000/60}render();requestAnimationFrame(frame)}
function render(){BBAudio.pause(isOpen()||document.hidden);if(!$('rack').hidden)rackDraw();if(!$('story').hidden)storyDraw();const now=playing();if(HOST&&now!==live)HOST.play(now);live=now;
if(mode==='play'){drawGame();const s=(g.time/60).toFixed(1)+'s';if(s!==shown){shown=s;$('hTime').textContent=s}}else if(mode==='title')drawTitle();else drawEnd()}
addEventListener('resize',resize);
BBAudio.set('sound',sv.set.sound);BBAudio.set('music',sv.set.music);applySet();
if(HOST&&HOST.muted)BBAudio.mute(true);if(HOST)HOST.onMute=v=>{if(!busy)BBAudio.mute(v)};
if(HOST&&HOST.device?HOST.device==='desktop':!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))document.body.classList.add('notouch');
resize();goTitle();
/* a store visitor who has never played starts on his feet in level one */
if(HOST&&!Object.keys(sv.lv).length)start(0);
/*@@TEST@@*/
requestAnimationFrame(frame);
})();
