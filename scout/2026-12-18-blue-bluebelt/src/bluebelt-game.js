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
const fresh=()=>({lv:{},ghost:{},ouches:0,saves:0,shoe:'big',belt:'blue',day:0,days:0,row:0,last:0,ended:false,set:{sound:true,music:true,clumsy:HOST?.35:1,shake:!calm,ghost:true,lefty:false}});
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
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const todays=()=>{let h=(today()*2654435761)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return{lvl:h%LEVELS.length,shoe:SHOES[1+((h>>>8)%(SHOES.length-2))]}};
/* ---------- screen ---------- */
const cv=$('game'),cx=cv.getContext('2d');
let W=0,H=0,T=30,VH=0,portrait=true,camX=0,camY=0;
let g,lvl=0,mode='title',parts=[],bubbles=[],trail=[],ghost=null,shake=0,freezeWin=0,tick=0,runMask=0,newShoes=[],lastStep=0,daily=false,loan=null,busy=false,live=false,prev=null,tutM=0,tutJ=0;
function resize(){const d=Math.min(2.5,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);
portrait=H>W;const touch=!document.body.classList.contains('notouch');VH=portrait?H-(touch?172:40):H;T=Math.max(22,Math.floor(portrait?Math.min(VH/14,W/11):Math.min(VH/11.5,W/17)));if(g)camera(true)}
function camera(snap){const p=g.p,vw=W/T,vh=VH/T;let tx=p.x+p.w/2-vw/2+p.vx*9,ty=p.y+p.h/2-vh*.55;
tx=g.COLS<=vw?(g.COLS-vw)/2:Math.max(0,Math.min(g.COLS-vw,tx));/* sideways on a phone, lift the floor above the thumb buttons */
const lift=!portrait&&touchOn()?106/T:0;ty=g.ROWS+lift<=vh?(g.ROWS+lift-vh)/2:Math.max(portrait?-2.4:-1.2,Math.min(g.ROWS+lift-vh,ty));
if(snap){camX=tx;camY=ty}else{camX+=(tx-camX)*.12;camY+=(ty-camY)*.12}}
const px=v=>(v-camX)*T,py=v=>(v-camY)*T;
/* ---------- run ---------- */
const FX={jump:1,walljump:1,land:1,switch:1,spotted:1,shoot:1,ping:1,spring:1,crack:1,crumble:1,stomp:1,wobble:1,save:1,shoeoff:1,shoeon:1,ouch:1,win:1};
const puff=(x,y,n,c,v=.15,l=25)=>{for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*v*1.4,vy:-Math.random()*v,life:l,c})};
function emit(t,d={}){if(FX[t])BBAudio.play(t);const p=g&&g.p;
if(t==='wobble'){if((sv.saves||0)<3)toast(touchOn()?'He is tipping. Tap JUMP to catch him':'He is tipping. Press jump to catch him');return}
if(t==='save'){sv.saves=(sv.saves||0)+1;bubbles.push({x:p.x+p.w/2,y:p.y-.25,t:'SAVED IT',life:50});puff(p.x+p.w/2,p.y+p.h,8,beltNow(),.16,26);return}
if(t==='ouch'){sv.ouches++;bubbles.push({x:p.x+p.w/2,y:p.y-.25,t:'OUCH!',life:60});puff(p.x+p.w/2,p.y+p.h,10,'#9fb4cf');toast(d.msg);if(sv.set.shake)shake=9;try{if(navigator.vibrate&&sv.set.shake)navigator.vibrate(35)}catch(e){}}
else if(t==='gold'){BBAudio.play('gold',bits(runMask));runMask|=1<<d.i;puff(d.x,d.y,9,'#e8b923');hud();const e=$('hGold');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}
else if(t==='switch'){puff(d.x+.5,d.y+.5,18,BLUE,.24,35);toast('The door is open');hud()}
else if(t==='land')puff(p.x+p.w/2,p.y+p.h,4,'#c4d3e6',.1,16);
else if(t==='crumble')puff(d.x+.5,d.y+.5,10,PAL[g.def.world].tile,.16,30);
else if(t==='ping')puff(d.x,d.y,5,'#e0563b',.1,14);
else if(t==='stomp')puff(d.x,d.y-.3,8,'#8a94a6');
else if(t==='shoeoff'||t==='shoeon'){toast(d.msg);hud()}
else if(t==='hint')toast(d.msg);
else if(t==='win')won()}
function load(i){lvl=(i+LEVELS.length)%LEVELS.length;const def=LEVELS[lvl];g=null;parts=[];bubbles=[];trail=[];runMask=0;shake=0;freezeWin=0;
prev=null;g=BBEngine.make(def,{emit,shoe:loan||shoeNow(),clumsy:sv.set.clumsy});ghost=sv.ghost[def.name]||null;sv.last=lvl;
$('win').hidden=true;$('toast').style.opacity=0;BBAudio.world(def.world);camera(true);hud()}
function start(i,o){if(busy)return;daily=!!(o&&o.daily);loan=(o&&o.shoe)||null;load(i);mode='play';document.body.classList.remove('idle');$('title').hidden=true;$('hud').hidden=false;menuOpen(false);save();if(daily)toast('Loaner shoes today: '+loan.name);else if(lvl%6===0&&lvl)toast('Welcome to '+WORLDS[g.def.world].replace('The','the'))}
const again=()=>{if(daily||loan)start(lvl,{daily,shoe:loan});else start(lvl)};
function goToday(){const t=todays();start(t.lvl,{daily:true,shoe:t.shoe})}
function goTitle(){daily=false;loan=null;mode='title';$('tToday').classList.toggle('new',sv.day!==today());document.body.classList.add('idle');$('title').hidden=false;$('hud').hidden=true;$('win').hidden=true;menuOpen(false);$('toast').style.opacity=0;$('playBtn').textContent=Object.keys(sv.lv).some(k=>sv.lv[k].done)?'KEEP GOING':'PLAY'}
const nextUp=()=>{if(!(sv.lv[LEVELS[sv.last]?.name]||{}).done)return sv.last;const i=LEVELS.findIndex(l=>!(sv.lv[l.name]||{}).done);return i<0?sv.last:i};
function party(){const p=g.p,C=[BLUE,'#e8b923','#e0563b','#19a7a0','#fff'];for(let i=0;i<46;i++)parts.push({x:p.x+.3,y:p.y+.2,vx:(Math.random()-.5)*.34,vy:-.1-Math.random()*.24,life:40+Math.random()*40,c:C[i%5]})}
function won(){party();const d=g.def,r=rec(d.name),t=g.time/60,before=goldTotal(),all=g.golds.every(c=>c.got),fast=t<=d.par;
r.done=1;r.gold=(r.gold||0)|runMask;if(all)r.all=1;if(fast)r.fast=1;const best=!r.best||t<r.best;if(best){r.best=Math.round(t*100)/100;if(trail.length<2600)sv.ghost[d.name]=trail}
if(r.few===undefined||g.ouches<r.few)r.few=g.ouches;
const now=goldTotal();let belt=null;if(daily&&sv.day!==today()){sv.row=sv.day===today()-1?sv.row+1:1;sv.day=today();sv.days++;belt=BELTS.find(b=>b.days===sv.days)}
if(HOST&&(all&&fast||lvl%6===5))HOST.happy();newShoes=SHOES.filter(s=>s.cost>before&&s.cost<=now);save();
const got=g.golds.filter(c=>c.got).length,mk=(i,on,s)=>{$('m'+i).classList.toggle('on',on);$('m'+i).lastChild.textContent=s};
mk(0,true,'Got out');mk(1,all,'Gold '+got+' of '+g.golds.length);mk(2,fast,t.toFixed(1)+'s, beat '+d.par+'s');
$('wTitle').textContent=daily?'Done for today':d.name+', done';
const o=g.ouches;$('wText').textContent=belt?'New belt: '+belt.name+'. Tie it on under Shoes and belts.':daily?(sv.row>1?sv.row+' days in a row. ':'')+'Fresh level and fresh shoes tomorrow.':newShoes.length?'New shoes: '+newShoes.map(s=>s.name).join(', ')+'. Try them on in the menu.':o===0?'Not one ouch. Who is this guy?':o===1?'One ouch. Practically graceful.':o+' ouches. He walked off every one.';
$('wNext').textContent=daily?'Back to the levels':lvl===LEVELS.length-1?'See what is inside':'Next level';freezeWin=42}
/* the store build may show an ad here, between two levels and nowhere else */
function ad(kind,then){if(busy)return;busy=true;document.body.classList.add('busy');HOST.ad(kind,()=>BBAudio.mute(true),ok=>{BBAudio.mute(HOST.muted);busy=false;document.body.classList.remove('busy');last=performance.now();then(ok)})}
function afterWin(){if(busy)return;if(HOST&&(daily||lvl>1))ad('midgame',goOn);else goOn()}
function goOn(){if(daily){start(nextUp());return}if(lvl===LEVELS.length-1){sv.ended=true;save();mode='end';tick=0;document.body.classList.add('idle');$('win').hidden=true;$('hud').hidden=true}else start(lvl+1)}
/* ---------- controls ---------- */
const keys={l:false,r:false,j:false},pad={l:false,r:false,j:false},joy={l:false,r:false,j:false};
const held=k=>keys[k]||pad[k]||joy[k],playing=()=>mode==='play'&&!busy&&!isOpen()&&$('win').hidden;
const press=()=>{if(playing()&&g)g.press();else if(mode==='end'&&tick>90)goTitle()};
const CM={KeyA:'l',KeyD:'r',KeyW:'j'},touchOn=()=>!document.body.classList.contains('notouch');
const KM={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowUp:'j',' ':'j',w:'j',W:'j',z:'j',Z:'j'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;touchMode(false);if(busy){e.preventDefault();return}
if((e.key==='p'||e.key==='P'||(e.key==='Escape'&&!HOST))&&!e.repeat){if($('win').hidden)menuOpen(!isOpen(),mode==='play'?'secRun':null);e.preventDefault();return}
if((e.key==='r'||e.key==='R')&&!e.repeat&&mode==='play'&&!isOpen()&&$('win').hidden){load(lvl);return}
if((e.key==='Enter'||e.key===' ')&&!e.repeat&&!(e.target.closest&&e.target.closest('button,summary'))){if(mode==='title'&&!isOpen()){start(nextUp());e.preventDefault();return}if(!$('win').hidden){afterWin();e.preventDefault();return}}
const k=CM[e.code]||KM[e.key];if(k&&!isOpen()){if(k==='j'&&!keys.j)press();keys[k]=true;if(!(e.target.closest&&e.target.closest('button')))e.preventDefault()}});
addEventListener('keyup',e=>{const k=CM[e.code]||KM[e.key];if(k)keys[k]=false});
const padEls={l:$('bl'),r:$('br'),j:$('bj')},ptrs=new Map();
function padAt(x,y,prev){const L=padEls.l.getBoundingClientRect(),R=padEls.r.getBoundingClientRect(),J=padEls.j.getBoundingClientRect(),m=24;
if(x>=J.left-m&&x<=J.right+m&&y>=J.top-m&&y<=J.bottom+m)return'j';
const lo=Math.min(L.left,R.left),hi=Math.max(L.right,R.right),ind=x>=lo-m&&x<=hi+m&&y>=L.top-m*2&&y<=L.bottom+m*2,stick=(prev==='l'||prev==='r')&&x>=lo-m*3&&x<=hi+m*3&&y>=L.top-m*4;
return ind||stick?(x<(lo+hi)/2?'l':'r'):null}
function sync(){const w={l:false,r:false,j:false};ptrs.forEach(v=>{if(v)w[v]=true});if(w.j&&!pad.j)press();for(const k in w){pad[k]=w[k];padEls[k].classList.toggle('on',w[k])}}
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchMode(true);if(mode==='end'&&tick>90){goTitle();return}
if(isOpen()&&!e.target.closest('#menu,#menuBtn')){menuOpen(false);return}
if(!playing()||e.target.closest('#menu,#menuBtn,#win'))return;let k=padAt(e.clientX,e.clientY,null);if(k===null&&!e.target.closest('.pad')){if(e.pointerType!=='touch')return;k=null}
ptrs.set(e.pointerId,k);sync();try{e.target.releasePointerCapture(e.pointerId)}catch(_){}e.preventDefault()},{passive:false});
document.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,padAt(e.clientX,e.clientY,ptrs.get(e.pointerId)));sync()});
const up=e=>{if(ptrs.delete(e.pointerId))sync()};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
document.addEventListener('contextmenu',e=>e.preventDefault());
let joyMenu=false;
function pollJoy(){if(busy)return;let p=null;try{p=[...(navigator.getGamepads?navigator.getGamepads():[])].find(q=>q&&q.connected)}catch(e){}
if(!p){joy.l=joy.r=joy.j=false;return}const b=i=>!!(p.buttons[i]&&p.buttons[i].pressed),x=p.axes[0]||0,j=b(0)||b(1);
joy.l=x<-.35||b(14);joy.r=x>.35||b(15);if(j&&!joy.j){if(mode==='title'&&!isOpen())start(nextUp());else if(!$('win').hidden)afterWin();else press()}joy.j=j;
if(b(9)&&!joyMenu&&$('win').hidden)menuOpen(!isOpen(),'secRun');joyMenu=b(9)}
function touchMode(on){const was=!document.body.classList.contains('notouch');if(on!==was){document.body.classList.toggle('notouch',!on);resize()}}
function letGo(){for(const k in keys)keys[k]=false;ptrs.clear();sync()}
addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden){letGo();if(playing())menuOpen(true,'secRun')}});
/* ---------- menu ---------- */
const menu=$('menu'),isOpen=()=>menu.classList.contains('open');
function menuOpen(o,sec){if(o){fillLevels();fillShoes();fillSet();$('secRun').hidden=mode!=='play';if(sec)['secRun','secLevels','secShoes','secSet','secHow'].forEach(s=>$(s).open=s===sec);letGo();menu.scrollTop=0}else if(isOpen()&&document.activeElement&&menu.contains(document.activeElement))document.activeElement.blur();menu.classList.toggle('open',o)}
const btn=(parent,html,fn,cls)=>{const b=document.createElement('button');b.className='mbtn'+(cls||'');b.innerHTML=html;b.onclick=()=>{BBAudio.play('ui');fn(b)};parent.appendChild(b);return b};
const head=(parent,t)=>{const h=document.createElement('h4');h.textContent=t;parent.appendChild(h)};
function fillLevels(){const L=$('lvlList');L.innerHTML='';WORLDS.forEach((w,k)=>{head(L,w);LEVELS.forEach((l,i)=>{if(l.world!==k)return;const r=sv.lv[l.name]||{},s=[r.done,r.all,r.fast].map(q=>'<i'+(q?' class="y"':'')+'></i>').join('');
btn(L,'<span>'+l.name+(r.best?'<small>Best '+r.best.toFixed(1)+'s, '+(r.few||0)+(r.few===1?' ouch':' ouches')+'</small>':'')+'</span><span class="st">'+s+'</span>',()=>start(i),mode==='play'&&!daily&&i===lvl?' cur':'')})});
const p=document.createElement('p');p.style.margin='10px 0 0';p.textContent=stripes()+' of '+LEVELS.length*3+' stripes, '+goldTotal()+' of '+GOLD+' gold';L.appendChild(p)}
function fillShoes(){const L=$('shoeList'),n=goldTotal();L.innerHTML='';SHOES.forEach(s=>{const open=n>=s.cost;const b=btn(L,'<span>'+s.name+'<small>'+(open?s.about:'Collect '+s.cost+' gold. He has '+n)+'</small></span><span class="dot" style="background:'+(open?s.color:'#d9e0ea')+'"></span>',()=>{sv.shoe=s.id;loan=null;daily=false;save();if(mode==='play'&&g){load(lvl)}fillShoes()},sv.shoe===s.id?' cur':'');b.disabled=!open;
if(!open&&HOST&&HOST.adsLive()&&mode==='play'&&!daily)btn(L,'<span>&#9654;&#xFE0E; Watch an ad, wear these for one level</span>',()=>ad('rewarded',ok=>{if(ok){start(lvl,{shoe:s});toast('On loan: '+s.name)}else toast('No ad right now. Gold works too')}),' adb')});
head(L,'Belts');BELTS.forEach(q=>{const open=sv.days>=q.days,b=btn(L,'<span>'+q.name+'<small>'+(open?'His to wear':'Finish '+q.days+(q.days===1?' daily run':' daily runs')+'. He has '+sv.days)+'</small></span><span class="dot" style="background:'+(open?q.color:'#d9e0ea')+'"></span>',()=>{sv.belt=q.id;save();fillShoes()},sv.belt===q.id?' cur':'');b.disabled=!open})}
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
$('wNext').onclick=afterWin;$('wAgain').onclick=again;$('tToday').onclick=goToday;$('wLevels').onclick=()=>{goTitle();menuOpen(true,'secLevels')};
let toastT;function toast(t){if(!t)return;const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,1900)}
function hud(){if(!g)return;$('hLvl').textContent=g.def.name;$('hGold').textContent='Gold '+g.golds.filter(c=>c.got).length+' of '+g.golds.length;const s=$('hShoe');s.textContent=g.shoe?'Shoe missing':g.switchOn?'Door open':'Door locked';s.style.color=g.shoe?'#c23a20':g.switchOn?BLUE2:'#51607a'}
/* ---------- drawing ---------- */
function backdrop(c,w,x0,y0,vw,vh){const P=PAL[w];c.fillStyle=P.bg;c.fillRect(0,0,vw,vh);const u=vh/12;
const lay=(f,step,fn)=>{const o=-((x0*f)%step);for(let x=o-step;x<vw+step;x+=step)fn(x,Math.round((x+x0*f)/step))};
const dy=-y0*.12;
if(w===0){c.fillStyle=P.far;lay(.15,u*5,x=>{c.fillRect(x,vh*.12+dy,u*4.2,vh*.72)});c.strokeStyle=P.bg;c.lineWidth=u*.12;lay(.15,u*5,x=>{c.beginPath();for(let i=1;i<4;i++){c.moveTo(x+u*1.05*i,vh*.12+dy);c.lineTo(x+u*1.05*i,vh*.84+dy)}for(let i=1;i<5;i++){c.moveTo(x,vh*.12+dy+vh*.144*i);c.lineTo(x+u*4.2,vh*.12+dy+vh*.144*i)}c.stroke()});c.fillStyle=P.mid;c.fillRect(0,vh*.84+dy,vw,u*.35)}
else if(w===1){c.fillStyle='#fff6ea';c.beginPath();c.arc(vw*.72,vh*.3,u*1.9,0,7);c.fill();c.fillStyle=P.far;lay(.12,u*7,(x,i)=>{const h=u*(3+((i*37)%5+5)%5*.6);c.beginPath();c.moveTo(x-u*.6,vh-h);c.lineTo(x+u*3,vh-h-u*1.5);c.lineTo(x+u*6.6,vh-h);c.fill();c.fillRect(x+u*.3,vh-h,u*5.4,h)});c.fillStyle=P.mid;lay(.28,u*8,(x,i)=>{const h=u*(1.6+((i*53)%4+4)%4*.5);c.beginPath();c.moveTo(x-u*.5,vh-h);c.lineTo(x+u*2.6,vh-h-u*1.1);c.lineTo(x+u*5.7,vh-h);c.fill();c.fillRect(x+u*.2,vh-h,u*4.8,h)})}
else if(w===2){[[.12,3,P.far,2.4],[.26,5.8,P.mid,1.8]].forEach(([f,y,col,s])=>{const Y=u*y+dy;c.strokeStyle=col;c.lineWidth=u*.09;c.beginPath();c.moveTo(0,Y);c.lineTo(vw,Y);c.stroke();c.fillStyle=col;lay(f,u*s*2.1,(x,i)=>{const k=((i%3)+3)%3,q=u*s;if(k===0)c.fillRect(x,Y,q*1.3,q*1.5);else if(k===1){c.beginPath();c.moveTo(x,Y);c.lineTo(x+q*1.2,Y);c.lineTo(x+q*1.6,Y+q*.55);c.lineTo(x+q*1.2,Y+q*.7);c.lineTo(x+q*1.1,Y+q*1.4);c.lineTo(x+q*.1,Y+q*1.4);c.lineTo(x,Y+q*.7);c.lineTo(x-q*.4,Y+q*.55);c.fill()}else{c.fillRect(x+q*.2,Y,q*.32,q*1.1);c.beginPath();c.ellipse(x+q*.52,Y+q*1.1,q*.36,q*.2,0,0,7);c.fill()}})})}
else{c.fillStyle='#fbf9ff';c.beginPath();c.arc(vw*.25,vh*.25,u*1.3,0,7);c.fill();c.fillStyle=P.far;lay(.1,u*9,x=>{c.beginPath();c.moveTo(x-u*2,vh);c.lineTo(x+u*4,vh*.42);c.lineTo(x+u*10,vh);c.fill()});c.fillStyle=P.mid;lay(.22,u*13,x=>{for(let i=0;i<3;i++){const ww=u*(5.4-i*1.3),y=vh-u*(2.2+i*2);c.beginPath();c.moveTo(x+u*4-ww*.72,y);c.lineTo(x+u*4-ww*.45,y-u*.8);c.lineTo(x+u*4+ww*.45,y-u*.8);c.lineTo(x+u*4+ww*.72,y);c.fill();c.fillRect(x+u*4-ww*.4,y,ww*.8,u*2.2)}})}}
function tileArt(c,t,x,y,X,Y,s,P,at,cr){const lw=Math.max(2,s*.075);
if(t==='#'||t==='I'||t==='C'){let ox=0;if(t==='C'){if(cr<0){c.globalAlpha=.25;c.strokeStyle=INK;c.lineWidth=1.5;c.setLineDash([4,4]);c.strokeRect(X+2,Y+2,s-4,s-4);c.setLineDash([]);c.globalAlpha=1;return}if(cr>0)ox=Math.sin(cr*1.9)*s*.05}
X+=ox;c.fillStyle=t==='I'?'#a9dcec':t==='C'?'#d9b98c':P.tile;c.fillRect(X-.5,Y-.5,s+1,s+1);
const sol=q=>q==='#'||q==='I'||q==='C';
if(t==='#'){c.fillStyle=P.seam;c.fillRect(X,Y+s*.48,s,s*.05);c.fillRect(X+((x+y)%2?s*.28:s*.72),Y+((y%2)?0:s*.5),s*.05,s*.5)}
if(t==='C'){c.strokeStyle='#8a6a3c';c.lineWidth=Math.max(1.5,s*.05);c.beginPath();c.moveTo(X+s*.2,Y);c.lineTo(X+s*.42,Y+s*.4);c.lineTo(X+s*.3,Y+s*.65);c.lineTo(X+s*.5,Y+s);c.moveTo(X+s*.42,Y+s*.4);c.lineTo(X+s*.8,Y+s*.55);c.stroke()}
if(t==='I'&&!sol(at(x,y-1))){c.fillStyle='#e9fbff';c.fillRect(X,Y,s+.5,s*.24);c.strokeStyle='#fff';c.lineWidth=lw;c.beginPath();c.moveTo(X+s*.25,Y+s*.75);c.lineTo(X+s*.5,Y+s*.45);c.stroke()}
if(t==='#'&&!sol(at(x,y-1))){c.fillStyle=P.top;c.fillRect(X,Y,s+.5,s*.2)}
c.fillStyle=INK;if(t==='C'){c.strokeStyle=INK;c.lineWidth=lw;c.strokeRect(X+lw/2,Y+lw/2,s-lw,s-lw)}else{if(!sol(at(x,y-1)))c.fillRect(X-lw/2,Y-lw/2,s+lw,lw);if(!sol(at(x,y+1)))c.fillRect(X-lw/2,Y+s-lw/2,s+lw,lw);if(!sol(at(x-1,y)))c.fillRect(X-lw/2,Y-lw/2,lw,s+lw);if(!sol(at(x+1,y)))c.fillRect(X+s-lw/2,Y-lw/2,lw,s+lw)}}
else if(t==='-'){c.fillStyle='#fff';c.fillRect(X,Y,s+.5,s*.2);c.fillStyle=INK;c.fillRect(X,Y-lw/2,s+.5,lw);c.fillRect(X,Y+s*.2,s+.5,lw*.7);c.fillStyle=BLUE;if(x%3===0)c.fillRect(X+s*.2,Y+s*.26,s*.5,s*.42)}
else if(t==='^'){c.fillStyle='#c7cedb';c.strokeStyle=INK;c.lineWidth=Math.max(1.5,s*.055);c.lineJoin='round';for(let i=0;i<3;i++){c.beginPath();c.moveTo(X+i*s/3,Y+s);c.lineTo(X+i*s/3+s/6,Y+s*.42);c.lineTo(X+(i+1)*s/3,Y+s);c.fill();c.stroke()}}
else if(t==='S'||t==='s'){const d=t==='s'?s*.2:0;c.strokeStyle=INK;c.lineWidth=lw;c.fillStyle=t==='s'?'#9fc2f0':BLUE;c.fillRect(X+s*.24,Y+s*.5+d,s*.52,s*.36);c.strokeRect(X+s*.24,Y+s*.5+d,s*.52,s*.36);c.fillStyle='#fff';c.fillRect(X+s*.1,Y+s*.82,s*.8,s*.18);c.strokeRect(X+s*.1,Y+s*.82,s*.8,s*.16)}
else if(t==='B'){const k=Math.max(0,(springT[x+','+y]||0));c.strokeStyle=INK;c.lineWidth=lw;const top=Y+s*(.42-k*.02);c.beginPath();for(let i=0;i<=4;i++){const yy=Y+s-(Y+s-top)*i/4;c.lineTo(X+s*(i%2?.75:.25),yy)}c.stroke();c.fillStyle='#e8b923';c.fillRect(X+s*.1,top-s*.12,s*.8,s*.16);c.strokeRect(X+s*.1,top-s*.12,s*.8,s*.16)}}
const springT={};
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
c.strokeStyle=INK;c.lineWidth=lw;
/* scarf tails sit behind him */
const fl=Math.sin(o.tick*.25)*s*.05,dr=Math.min(1,Math.abs(o.vx||0)*5);c.strokeStyle=BLUE;c.lineWidth=s*.075;line(-s*.14,sh-s*.2,-s*.32,sh-s*(.2+dr*.05)+fl,-s*.5,sh-s*(.12+dr*.12)-fl);c.strokeStyle=INK;c.lineWidth=lw;
line(0,hip,b*s*.6,-s*.17-lb*s*.5,b*s,-s*.06-lb*s);
const feet=[[a*s,-la*s],[b*s,-lb*s]];
const foot=i=>{if(o.lost&&i===1){c.fillStyle='#f2c9a5';c.lineWidth=Math.max(1.5,s*.05);c.beginPath();c.ellipse(feet[1][0]+s*.05,feet[1][1]-s*.05,s*.1,s*.055,0,0,7);c.fill();c.stroke();c.lineWidth=lw;return}c.save();c.translate(feet[i][0]+s*.02,feet[i][1]-s*.05);shoeArt(c,s*.92,o.shoe||BLUE);c.restore();c.strokeStyle=INK;c.lineWidth=lw};
foot(1);
/* back arm */
if(air)line(0,sh+s*.04,-s*.18,sh-s*.1,-s*.27,sh-s*.26);else if(o.down>0)line(0,sh+s*.04,-s*.2,sh+s*.1,-s*.3,sh-s*.06);else line(0,sh+s*.04,-s*.1-a*s*.2,sh+s*.16,-a*s*.8,sh+s*.24);
/* body */
c.lineWidth=s*.24;line(0,hip-s*.02,0,sh+s*.06);c.lineWidth=lw;
line(0,hip,a*s*.6+s*.02,-s*.17-la*s*.5,a*s,-s*.06-la*s);foot(0);
c.fillStyle=BLUE;c.fillRect(-s*.135,hip-s*.075,s*.27,s*.095);c.strokeStyle=BLUE;c.lineWidth=s*.065;line(s*.07,hip,s*.13,hip+s*.15+fl*.6);line(s*.05,hip,s*.03,hip+s*.17-fl*.5);
c.strokeStyle=INK;c.lineWidth=lw;if(air)line(0,sh+s*.04,s*.17,sh-s*.02,s*.3,sh-s*.13);else if(o.sliding)line(0,sh+s*.04,-s*.12,sh-s*.08,-s*.2,sh-s*.2);else if(o.down>0)line(0,sh+s*.04,s*.2,sh+s*.02,s*.32,sh-s*.1);else line(0,sh+s*.04,s*.12+b*s*.1,sh+s*.17,s*.08-b*s*.9,sh+s*.2);
/* head */
const hy=sh-s*.17;c.fillStyle=INK;c.beginPath();c.arc(s*.02,hy,s*.205,0,7);c.fill();c.fillStyle='#f2c9a5';c.beginPath();c.roundRect?c.roundRect(-s*.03,hy-s*.05,s*.24,s*.115,s*.04):c.rect(-s*.03,hy-s*.05,s*.24,s*.115);c.fill();
c.fillStyle=BLUE;c.fillRect(-s*.18,hy-s*.13,s*.395,s*.08);
c.strokeStyle=INK;c.fillStyle=INK;if(o.down>0){c.lineWidth=s*.028;[[.045],[.145]].forEach(([e])=>{line(s*(e-.025),hy-s*.02,s*(e+.025),hy+s*.035);line(s*(e+.025),hy-s*.02,s*(e-.025),hy+s*.035)})}else{const bl=o.tick%150<6?.012:.034;c.beginPath();c.ellipse(s*.06,hy+s*.008,s*.02,s*bl,0,0,7);c.ellipse(s*.15,hy+s*.008,s*.02,s*bl,0,0,7);c.fill()}
c.restore()}
function vacuum(c,X,Y,s,dir,off,k){c.save();c.translate(X,Y);c.scale(dir,1);c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.07);c.fillStyle=off?'#b9c1ce':'#fff';c.beginPath();c.moveTo(-s*.42,-s*.08);c.lineTo(-s*.42,-s*.24);c.quadraticCurveTo(-s*.38,-s*.45,0,-s*.45);c.quadraticCurveTo(s*.38,-s*.45,s*.42,-s*.24);c.lineTo(s*.42,-s*.08);c.closePath();c.fill();c.stroke();c.fillStyle=off?'#8a94a6':'#e0563b';c.beginPath();c.arc(s*.22,-s*.27,s*.065,0,7);c.fill();c.fillStyle=BLUE;c.fillRect(-s*.3,-s*.3,s*.3,s*.07);c.fillStyle=INK;[-.25,.25].forEach(q=>{c.beginPath();c.arc(q*s,-s*.07,s*.075,0,7);c.fill()});if(!off){c.strokeStyle=INK;c.lineWidth=s*.04;for(let i=0;i<3;i++){c.beginPath();c.moveTo(s*(.4+i*.05),-s*.08);c.lineTo(s*(.47+i*.05+Math.sin(k*.8+i)*.04),0);c.stroke()}}c.restore()}
function lamp(c,t,X,Y,s,world){let d0=0;c.fillStyle=t.lit?'rgba(224,86,59,.30)':'rgba(245,201,47,.26)';c.beginPath();c.moveTo(X,Y);
for(let i=0;i<=18;i++){const a=t.ang-.33+.66*i/18,ca=Math.cos(a),sa=Math.sin(a);let d=0;while(d<9&&!world.solid(Math.floor(t.x+ca*d),Math.floor(t.y+sa*d)))d+=.16;c.lineTo(X+ca*d*s,Y+sa*d*s);d0=d}c.closePath();c.fill();c.strokeStyle=t.lit?'rgba(194,58,32,.8)':'rgba(184,138,16,.45)';c.lineWidth=1.5;c.stroke();
c.save();c.translate(X,Y);c.rotate(t.ang);c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=Math.max(2,s*.07);c.beginPath();c.moveTo(-s*.18,-s*.2);c.lineTo(s*.34,-s*.32);c.lineTo(s*.34,s*.32);c.lineTo(-s*.18,s*.2);c.closePath();c.fill();c.stroke();c.fillStyle=t.lit?'#e0563b':'#f5c92f';c.fillRect(s*.28,-s*.24,s*.12,s*.48);c.strokeRect(s*.28,-s*.24,s*.12,s*.48);c.restore();
if(t.see>1){const k=Math.min(1,t.see/(t.need||25));c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2;c.fillRect(X-s*.4,Y+s*.5,s*.8,s*.18);c.fillStyle='#e0563b';c.fillRect(X-s*.4,Y+s*.5,s*.8*k,s*.18);c.strokeRect(X-s*.4,Y+s*.5,s*.8,s*.18)}}
function words(c,t,X,Y,size,col,line){c.font='900 '+size+'px "Trebuchet MS","Segoe UI",sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=line||size*.28;c.strokeStyle='#fff';c.strokeText(t,X,Y);c.fillStyle=col;c.fillText(t,X,Y)}
function wrap(c,t,max){const o=[];let l='';t.split(' ').forEach(w=>{if(c.measureText(l+' '+w).width>max&&l){o.push(l);l=w}else l=l?l+' '+w:w});o.push(l);return o}
const pose=p=>({face:p.face,down:p.down,kind:p.downKind,ground:p.ground,vx:p.vx,vy:p.vy,run:p.run,wall:p.wall,sliding:p.sliding,squash:p.squash,wob:p.wob,belt:beltNow(),tick:g.tick,lost:!!g.shoe,shoe:g.shoeType.color});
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
g.robots.forEach(r=>vacuum(cx,px(r.x),py(r.y),T,r.dir,r.stun>0,g.tick));
if(g.shoe){const s=g.shoe,X=px(s.x),Y=py(s.y);cx.save();cx.translate(X,Y+T*.08);cx.rotate(s.rest?0:s.spin);shoeArt(cx,T*1.15,g.shoeType.color);cx.restore();if(tick%40<26)words(cx,'!',X,Y-T*.4,Math.max(18,T*.6),BLUE2)}
if(ghost&&sv.set.ghost&&g.started){const q=ghost[Math.floor(g.time/5)];if(q)ninja(cx,px(q[0]+.3),py(q[1]+.9),T,{alpha:.26,face:q[2]||1,ground:true,vx:.1,run:g.time*.3,tick:g.tick})}
g.bullets.forEach(b=>{cx.fillStyle='#e0563b';cx.strokeStyle=INK;cx.lineWidth=2;cx.beginPath();cx.arc(px(b.x),py(b.y),T*.13,0,7);cx.fill();cx.stroke()});
if(!(p.inv>0&&p.down<=0&&tick%8<3))ninja(cx,px(p.x+p.w/2),py(p.y+p.h),T,pose(p));
if(p.wob>0)words(cx,'JUMP!',px(p.x+p.w/2),py(p.y)-T*.35,Math.max(18,T*.55)*(1+Math.sin(p.wob*.5)*.12),'#c23a20');
else if(g.hidden)words(cx,'shh',px(p.x+p.w/2),py(p.y)-T*.3,Math.max(13,T*.4),BLUE2);
parts.forEach(q=>{cx.globalAlpha=Math.min(1,q.life/15);cx.fillStyle=q.c;const z=Math.max(3,T*.11);cx.fillRect(px(q.x)-z/2,py(q.y)-z/2,z,z)});cx.globalAlpha=1;
bubbles.forEach(b=>{cx.globalAlpha=Math.min(1,b.life/20);words(cx,b.t,px(b.x),py(b.y),Math.max(20,T*.72)*(1+Math.max(0,b.life-50)*.04),BLUE2)});cx.globalAlpha=1;
pointer();cx.restore();keyHint();
if(VH<H){cx.fillStyle='#e6effb';cx.fillRect(0,VH,W,H-VH);cx.fillStyle=INK;cx.fillRect(0,VH,W,4)}
if(g.won&&freezeWin<=0)return}
/* first level only: shows the keys until he has run and jumped */
function keyHint(){if(lvl||tutM>30&&tutJ||touchOn()||portrait)return;const s=46,y=20,x0=W/2-150;const cap=(x,w,on,fn)=>{cx.fillStyle=on?BLUE2:'#fff';cx.strokeStyle=INK;cx.lineWidth=3;cx.beginPath();cx.roundRect?cx.roundRect(x,y,w,s,9):cx.rect(x,y,w,s);cx.fill();cx.stroke();cx.fillStyle=on?'#fff':BLUE2;fn(x+w/2,y+s/2)};
const tri=d=>(x,y)=>{cx.beginPath();cx.moveTo(x+9*d,y);cx.lineTo(x-7*d,y-10);cx.lineTo(x-7*d,y+10);cx.fill()};
cap(x0,s,held('l'),tri(-1));cap(x0+s+8,s,held('r'),tri(1));cap(x0+s*2+34,166,held('j'),(x,y)=>{cx.font='800 17px "Trebuchet MS",sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('SPACE to jump',x,y+1);cx.textBaseline='alphabetic'})}
/* an arrow at the screen edge: the shoe first, then the switch, then the door */
function pointer(){if(mode!=='play'||g.won)return;let q=null,c=BLUE2;if(g.shoe){q=[g.shoe.x,g.shoe.y];c='#c23a20'}else{const f=g.switchOn?'D':'S';if(g.aim!==f){g.aim=f;for(let y=0;y<g.ROWS;y++)for(let x=0;x<g.COLS;x++)if(g.grid[y][x]===f)g.aimAt=[x+.5,y+.5]}q=g.aimAt}
if(!q)return;const X=px(q[0]),Y=py(q[1]),m=30,top=portrait?118:m;if(X>0&&X<W&&Y>0&&Y<VH)return;const ex=Math.max(m,Math.min(W-m,X)),ey=Math.max(top,Math.min(VH-m,Y)),a=Math.atan2(Y-ey,X-ex);
cx.save();cx.translate(ex,ey);cx.fillStyle='#fff';cx.strokeStyle=INK;cx.lineWidth=3;cx.beginPath();cx.arc(0,0,17,0,7);cx.fill();cx.stroke();cx.rotate(a);cx.fillStyle=c;cx.beginPath();cx.moveTo(11,0);cx.lineTo(-6,-8);cx.lineTo(-6,8);cx.fill();cx.restore()}
/* title picture: he jogs along, trips, gets up, for ever. Also used for the store covers. */
function logo(c,X,Y,z){c.save();c.translate(X,Y);c.rotate(-.045);c.font='900 '+z+'px "Trebuchet MS","Segoe UI",sans-serif';c.textAlign='center';c.lineJoin='round';[['BLUE',0,BLUE],['BELT',z*.86,'#fff']].forEach(([t,y,f])=>{c.lineWidth=z*.24;c.strokeStyle=INK;c.strokeText(t,z*.03,y+z*.05);c.strokeText(t,0,y);c.fillStyle=f;c.fillText(t,0,y)});c.restore()}
function scene(c,w,h,k,o){o=o||{};const s=o.s||Math.min(w*.4,h*.3),fy=o.floor||h*.66,cyc=k%300,down=cyc>210&&cyc<=262?262-cyc:0,mov=cyc<=210,sx=(k-Math.max(0,cyc-210))*s*.022;
backdrop(c,o.world||0,sx*2.2,0,w,h);
const t=s*.42,P=PAL[o.world||0],off=sx%t;c.save();for(let x=-1;x<w/t+2;x++)for(let y=0;y<(h-fy)/t;y++)tileArt(c,'#',x+Math.floor(sx/t),y,x*t-off,fy+y*t,t,P,(a,b)=>b<0?'.':'#',0);c.restore();
for(let i=0;i<4;i++){const gx=((i*w*.42-sx)%(w*1.68)+w*1.68)%(w*1.68)-w*.2;if(gx>w*.5+s*.35||o.coins)coin(c,gx,fy-s*(.34+.16*(i%2)),s*.55,k*.05+i)}
const X=w*(o.x||.5);ninja(c,X,fy,s,{face:1,down:o.down===undefined?down:o.down,kind:'trip',ground:true,vx:mov||o.run?.16:0,run:k*.24,tick:k,shoe:o.shoe||shoeNow().color,belt:o.belt||beltNow(),lost:down>0||o.lost});
if(down>0||o.lost){const q=o.lost?.12:1-down/52,qx=o.lost?X+s*o.sx:X+s*(.35+q*.9),qy=o.lost?fy-s*o.sy:fy-s*(.25+Math.sin(q*3.1)*1.05);c.save();c.translate(qx,qy);c.rotate(q*9);shoeArt(c,s,o.shoe||shoeNow().color);c.restore();if(!o.quiet)words(c,'OUCH!',X-s*.1,fy-s*.75,s*.3,BLUE2)}}
function drawTitle(){const land=!portrait;scene(cx,W,H,tick,{floor:H*(land?.8:.6),s:land?H*.42:Math.min(W*.44,H*.25),x:land?.3:.5});const z=land?Math.min(H*.23,W*.13):Math.min(W*.25,H*.14);logo(cx,W*(land?.72:.5),land?H*.24:H*.17,z);
const n=stripes();if(n){cx.font='700 15px "Trebuchet MS",sans-serif';cx.textAlign='center';words(cx,n+' of '+LEVELS.length*3+' stripes   '+goldTotal()+' of '+GOLD+' gold',W*(land?.72:.5),(land?H*.24:H*.17)+z*1.45,16,INK,5)}}
/* the reason for the shoes */
function drawEnd(){const s=Math.min(W*.2,H*.2),fy=H*.72,k=tick;backdrop(cx,1,0,0,W,H);cx.fillStyle='#b8694d';cx.fillRect(0,fy,W,H);cx.fillStyle=INK;cx.fillRect(0,fy,W,4);
const bx=W/2-s*.4,bw=Math.min(W*.5,s*2.9),bh=s*2.3;cx.strokeStyle=INK;cx.lineWidth=4;cx.fillStyle='#fff8dc';cx.fillRect(bx,fy-bh,bw,bh);cx.strokeRect(bx,fy-bh,bw,bh);cx.fillStyle=BLUE;for(let i=0;i<5;i++){cx.fillStyle=i%2?'#fff':BLUE;cx.fillRect(bx+bw*i/5,fy-bh,bw/5,s*.32);cx.strokeRect(bx+bw*i/5,fy-bh,bw/5,s*.32)}
cx.font='900 '+s*.3+'px "Trebuchet MS",sans-serif';cx.textAlign='center';cx.fillStyle=INK;cx.fillText('NOODLES',bx+bw*.5,fy-bh+s*.68);
cx.fillStyle='#fff';cx.fillRect(bx+bw*.46,fy-s*1.42,bw*.48,s*.66);cx.strokeRect(bx+bw*.46,fy-s*1.42,bw*.48,s*.66);cx.fillStyle='#c23a20';cx.font='900 '+Math.min(s*.19,bw*.075)+'px "Trebuchet MS",sans-serif';cx.fillText('NO SHOES',bx+bw*.7,fy-s*1.15);cx.fillText('NO SERVICE',bx+bw*.7,fy-s*.9);
door(cx,bx+bw*.12,fy-s*.86,s*.86,true);
const X=Math.min(bx-s*.35,-s+k*s*.022),st=X>=bx-s*.36;ninja(cx,X,fy,s,{face:1,ground:true,vx:st?0:.16,run:k*.24,tick:k,shoe:shoeNow().color,belt:beltNow()});
const y=H*.13;if(st){words(cx,'So that is what they were for.',W/2,y,Math.min(28,W*.062),INK);words(cx,sv.ouches+' ouches. One bowl of noodles.',W/2,y+36,Math.min(20,W*.047),BLUE2)}
if(k>200&&k%60<42)words(cx,'Tap or press jump',W/2,H*.86,16,INK)}
/* ---------- loop ---------- */
function step(){tick++;if(mode!=='play'||busy)return;if(shake>0)shake--;
prev=[camX,camY,g.p.x,g.p.y];tutor();
if(!isOpen()&&$('win').hidden){const p=g.p;if(!g.won){if(g.started&&g.time%5===0)trail.push([+p.x.toFixed(1),+p.y.toFixed(1),p.face]);g.step(held('l'),held('r'),held('j'));
if(g.shoeType.honk&&p.ground&&Math.abs(p.vx)>.1){const q=Math.floor(p.run/3.14);if(q!==lastStep){lastStep=q;BBAudio.play('honk')}}
if(tick%6===0&&p.down<=0){if(p.ground&&Math.abs(p.vx)>.16)puff(p.x+.3-p.face*.2,p.y+p.h,1,'rgba(255,255,255,.9)',.07,16);else if(p.sliding)puff(p.x+(p.wall>0?p.w:0),p.y+p.h*.6,2,'rgba(255,255,255,.9)',.07,16)}
const bx=Math.floor(p.x+.3)+','+Math.floor(p.y+.85);if(p.sprung&&p.vy<-.55)springT[bx]=12}
else if(--freezeWin===0)$('win').hidden=false;
for(const k in springT)if(--springT[k]<=0)delete springT[k];
parts=parts.filter(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.008;return--q.life>0});bubbles=bubbles.filter(b=>{b.y-=.01;return--b.life>0})}
camera(false)}
function tutor(){if(lvl)return;if(held('l')||held('r'))tutM++;if(held('j'))tutJ=1;padEls.r.classList.toggle('hint',tutM<20);padEls.j.classList.toggle('hint',tutM>=20&&!tutJ)}
let last=performance.now(),acc=0,shown='';
function frame(now){acc+=Math.min(100,Math.max(0,now-last));last=now;pollJoy();while(acc>=1000/60){step();acc-=1000/60}render();requestAnimationFrame(frame)}
function render(){BBAudio.pause(isOpen()||document.hidden);const now=playing();if(HOST&&now!==live)HOST.play(now);live=now;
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
