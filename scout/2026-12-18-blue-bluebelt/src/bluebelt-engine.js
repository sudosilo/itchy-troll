/* BLUE PHONE EDIT: Blue Belt engine. Pure game rules, no drawing, so every level can be checked by a solver. */
const BBEngine=(()=>{
const G=0.022,MAXF=0.5,ACC_G=0.014,ACC_A=0.013,MAXV=0.2,JUMP=0.24,HOLD=16,THRUST=0.02,WJX=0.13,WJY=0.26,SLIDE=0.07,SPLAT=7,SPRING=0.62,WOB=40,BELT=.075;
const SHOES=[
{id:'big',name:'Two Sizes Too Big',cost:0,color:'#2f7de1',about:'The only pair he could find.',trip:1,lose:.45},
{id:'flip',name:'Flip Flops',cost:20,color:'#19a7a0',about:'Trips half as often. They fly off almost every time he falls.',trip:.5,lose:.9},
{id:'bunny',name:'Bunny Slippers',cost:55,color:'#f29bb8',about:'So quiet that guards take twice as long to notice. Slides a little.',trip:1,lose:.45,quiet:2,fric:.92},
{id:'skate',name:'Roller Skates',cost:100,color:'#e0563b',about:'Much faster. Stopping is a separate skill.',trip:1.4,lose:.1,fast:1.25,fric:.975},
{id:'moon',name:'Moon Boots',cost:155,color:'#8a94a6',about:'Floats down slowly and never lands hard.',trip:.8,lose:.2,float:.62,soft:true},
{id:'clown',name:'Clown Shoes',cost:215,color:'#e8b923',about:'Trips constantly and honks. Jumps higher, for some reason.',trip:3.5,lose:.6,jump:1.08,honk:true},
{id:'ninja',name:'Shoes That Fit',cost:290,color:'#1b3f7a',about:'He never trips. It is a little unsettling.',trip:0,lose:0}
];
const LUCK=["Landed on a pile of laundry","A pigeon broke the fall","Pants snagged a nail on the way down","Bounced off a convenient mattress","Fell on his own hat","Rolled it off like he meant it","Somehow landed on a pillow shipment","A cardboard box took the hit","Slipped, spun, and stuck the landing by accident","Belt caught a hook. Lucky"];
const TRIP=["Tripped on nothing","Stepped on his own belt","These shoes are two sizes too big","Wrong shoes. Needs them later though","Shoe folded under his foot","Ninjas do not carry shoes. So he wears them. Badly","Kicked his own ankle","Waved at someone who was not waving at him"];
const SHOT=['Shot right in the belt buckle','Bullet bounced off his lucky coin','Took one to the headband. Still here'];
const ROBOT=['Lost a fight with a vacuum','The vacuum had right of way','Vacuumed. Mostly fine'];
const LONG=['Stepped on his own belt. It is too long','The belt got under his foot again','Tied the belt to his other foot'];
const SPIKE=['Sat on a spike. Somehow fine','The spike was mostly rust','Found the one blunt spike'];

const ITEM={'*':'star',K:'smoke',U:'umbrella'};
function make(def,opt){
opt=opt||{};
const rnd=opt.rnd||Math.random,emit=opt.emit||(()=>{}),shoeType=opt.shoe||SHOES[0],clumsy=opt.clumsy===undefined?1:opt.clumsy;
const m=def.map,ROWS=m.length,COLS=m[0].length;
const g={def,ROWS,COLS,grid:[],turrets:[],bullets:[],golds:[],robots:[],crumble:new Map(),switchOn:false,shoe:null,tick:0,time:0,started:false,won:false,ouches:0,saves:0,shoeType,hidden:false,p:null,sinceTrip:0,blind:0,items:[],held:null,clouds:[],dummies:0,belt:null,gotBelt:false,aim:opt.aim===undefined?.05:opt.aim,chase:null,doors:{},marks:[]};
let sx=1,sy=ROWS-2;
for(let y=0;y<ROWS;y++){g.grid[y]=[];for(let x=0;x<COLS;x++){let c=m[y][x];
if(c==='P'){sx=x;sy=y;c='.'}
else if(c==='G'){g.golds.push({x:x+.5,y:y+.5,got:false});c='.'}
else if(c==='T'){g.turrets.push({x:x+.5,y:y+.5,base:Math.PI/2,ph:x*.7+y,see:0,cd:0,ang:Math.PI/2,lit:false});c='.'}
else if(c==='R'){g.robots.push({x:x+.5,y:y+1,dir:1,stun:0});c='.'}
else if(ITEM[c]){g.items.push({kind:ITEM[c],x:x+.5,y:y+.72,hx:x+.5,hy:y+.72,vx:0,vy:0,rest:true,spin:0,away:0,wait:0});c='.'}
else if(c==='M'){g.marks.push({x:x+.5,y:y+1,on:false});c='.'}
else if(c==='Z'){g.belt={x:x+.5,y:y+.5};c='.'}
else if(c==='A')g.dummies++;
else if(c>='1'&&c<='5')(g.doors[c]=g.doors[c]||[]).push([x,y]);
if(c==='.'&&m[y][x]!=='.'){const h=(a,b)=>(m[b]||'')[a]==='H',l=h(x-1,y),r=h(x+1,y);if((l&&r)||((l||r)&&(h(x,y-1)||h(x,y+1))))c='H'}
g.grid[y][x]=c}}
const p=g.p={x:sx+.2,y:sy+.1,w:.6,h:.9,vx:0,vy:0,hold:0,peak:sy,ground:false,wall:0,face:1,down:0,downKind:'',run:0,coyote:0,buf:0,inv:0,sprung:false,on:'',squash:0,wob:0,tp:0};
const tile=g.tile=(x,y)=>(x<0||y<0||x>=COLS||y>=ROWS)?'#':g.grid[y][x];
const solid=g.solid=(x,y)=>{const t=tile(x,y);return t==='#'||t==='I'||t==='>'||t==='<'||t==='X'||(t==='C'&&!(g.crumble.get(y*COLS+x)<0))};
g.ouch=(kind,dur,msg)=>{g.ouches++;p.down=dur;p.downKind=kind;p.inv=dur+45;emit('ouch',{kind,msg});
if(!g.shoe&&(kind==='trip'||kind==='splat')&&rnd()<shoeType.lose*(clumsy?1:0)){g.shoe={x:p.x+p.w/2,y:p.y+p.h*.7,vx:(rnd()<.5?-1:1)*(.08+rnd()*.08),vy:-.3,rest:false,spin:0};emit('shoeoff',{msg:'Lost a shoe. He needs that later'})}};
const pick=a=>a[Math.floor(rnd()*a.length)];
function moveX(){p.x+=p.vx;const r0=Math.floor(p.y),r1=Math.floor(p.y+p.h-.001);
if(p.vx>0){const c=Math.floor(p.x+p.w);for(let r=r0;r<=r1;r++)if(solid(c,r)){p.x=c-p.w-.0001;p.vx=0;break}}
else if(p.vx<0){const c=Math.floor(p.x);for(let r=r0;r<=r1;r++)if(solid(c,r)){p.x=c+1.0001;p.vx=0;break}}}
function moveY(){const pre=p.vy,feet=p.y+p.h;if(!p.ground&&p.y<p.peak)p.peak=p.y;p.y+=p.vy;const c0=Math.floor(p.x),c1=Math.floor(p.x+p.w-.001),was=p.ground;p.ground=false;
if(p.vy>0){const r=Math.floor(p.y+p.h);for(let c=c0;c<=c1;c++){const t=tile(c,r);if(solid(c,r)||(t==='-'&&feet<=r+.001)){
p.y=r-p.h-.0001;p.vy=0;p.ground=true;p.on=t;
for(let k=c0;k<=c1;k++)if(tile(k,r)==='C'){const i=r*COLS+k;if(!g.crumble.has(i)){g.crumble.set(i,34);emit('crack',{x:k,y:r})}}
if(!was)land(pre,p.y-p.peak);p.peak=p.y;break}}}
else if(p.vy<0){const r=Math.floor(p.y);for(let c=c0;c<=c1;c++)if(solid(c,r)){p.y=r+1.0001;p.vy=0;p.hold=0;break}}}
function land(v,drop){const lim=p.sprung?SPLAT+5:SPLAT;p.sprung=false;if(drop>lim&&p.down<=0&&!shoeType.soft&&!(g.held&&g.held.kind==='umbrella')){g.ouch('splat',55,pick(LUCK));p.vx*=.3}else if(v>.15){p.squash=8;emit('land',{v})}}
function touchWall(d){const c=Math.floor(d>0?p.x+p.w+.03:p.x-.03);for(let r=Math.floor(p.y+.1);r<=Math.floor(p.y+p.h-.1);r++)if(solid(c,r))return true;return false}
const los=(ax,ay,bx,by)=>{const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d*4);for(let i=1;i<n;i++){const t=i/n;if(solid(Math.floor(ax+(bx-ax)*t),Math.floor(ay+(by-ay)*t)))return false}return true};
/* BLUE PHONE EDIT: a stumble gives fair warning, and a fresh jump press catches it */
g.press=()=>{p.buf=8;if(p.wob>0){p.wob=0;g.sinceTrip=0;g.saves++;emit('save',{n:g.saves})}};
/* BLUE PHONE EDIT: the big vacuum. It never kills him, it spits him back to the start of the run. */
if(def.chase)g.chase={dir:def.chase.dir||1,v:def.chase.v*(opt.rush||1),t:0,x:0};
const homeC=()=>{const c=g.chase;c.t=0;c.x=sx+.5-c.dir*11};if(g.chase)homeC();
/* BLUE PHONE EDIT: hands. He picks things up by walking over them and uses them with one button. Boxes are part of the level until he lifts one. */
const cx0=()=>p.x+p.w/2,hand=()=>p.y+p.h*.38;
const boxNear=()=>{const x=Math.floor(cx0()),y=Math.floor(p.y+p.h-.1);for(const [a,b] of [[x+p.face,y],[x+p.face,y-1],[x,y+1],[x-p.face,y]])if(tile(a,b)==='X'&&tile(a,b-1)!=='X')return[a,b];return null};
g.can=()=>g.held?g.held.kind:boxNear()?'grab':'';
/* what he would throw at: the closest thing in front of him that a star can do something to */
g.target=()=>{const x=cx0(),y=hand();let best=null,bd=1e9;const t=(a,b)=>{const dx=a-x,dy=b-y,d=Math.hypot(dx,dy);if(dx*p.face<.3||d>11||Math.abs(dy)>Math.abs(dx)*2.2||d>=bd||!los(x,y,a,b))return;bd=d;best=[a,b]};
for(let b=Math.max(0,Math.floor(y-11));b<Math.min(ROWS,y+11);b++)for(let a=Math.max(0,Math.floor(x-11));a<Math.min(COLS,x+11);a++){const c=g.grid[b][a];if(c==='A'||c==='O'&&g.blind<=0||c==='S'&&!g.switchOn)t(a+.5,b+.5)}
g.turrets.forEach(q=>{if(!(q.out>0))t(q.x,q.y)});g.robots.forEach(q=>{if(q.stun<=0)t(q.x,q.y-.25)});return best};
g.use=()=>{if(p.down>0||g.won)return false;const h=g.held,x=cx0(),y=hand();
if(!h){const b=boxNear();if(!b)return false;g.grid[b[1]][b[0]]='.';g.held={kind:'box',spin:0};emit('grab',{kind:'box'});return true}
if(h.kind==='box'){const c=Math.floor(x)+p.face;let r=Math.floor(p.y+p.h-.1);if(solid(c,r))r--;const t=tile(c,r);if(solid(c,r)||t!=='.'&&t!=='H'||Math.max(p.x,c)<Math.min(p.x+p.w,c+1)-.02&&Math.max(p.y,r)<Math.min(p.y+p.h,r+1)){emit('hint',{msg:'No room to put it down'});return false}
g.held=null;g.items.push({kind:'box',x:c+.5,y:r+.5,vx:0,vy:0,rest:false,spin:0});emit('drop');return true}
g.held=null;h.wait=45;h.away=0;h.rest=false;h.x=x+p.face*.35;h.y=y;h.hit=false;
if(h.kind==='umbrella'){h.vx=p.face*.05;h.vy=-.1;h.x=x;h.wait=90;g.items.push(h);emit('drop');return true}
if(h.kind==='smoke'){h.vx=p.face*.17+p.vx*.5;h.vy=-.16;h.air=true;g.items.push(h);emit('throw',{kind:'smoke'});return true}
const t=g.target();let a=t?Math.atan2(t[1]-y,t[0]-x):p.face>0?0:Math.PI;a+=(rnd()+rnd()-1)*g.aim;h.vx=Math.cos(a)*.4;h.vy=Math.sin(a)*.4;h.air=true;h.life=90;g.items.push(h);emit('throw',{kind:'star'});
if(g.aim>.35&&rnd()<.12){h.vx=p.face*.02;h.vy=.2;h.air=false;h.x=x;g.ouch('trip',30,'Threw it at his own foot')}return true};
const hitStar=s=>{const x=Math.floor(s.x),y=Math.floor(s.y);const done=k=>{s.hit=true;s.air=false;s.vx*=-.15;s.vy=-.1;emit('hit',{kind:k,x:s.x,y:s.y});return true};
for(let b=y-1;b<=y+1;b++)for(let a=x-1;a<=x+1;a++){const c=tile(a,b);if('AOS'.includes(c)&&Math.hypot(a+.5-s.x,b+.4-s.y)<.72){
if(c==='A'){g.grid[b][a]='a';if(--g.dummies===0&&!g.hasS){g.switchOn=true;emit('switch',{x:a,y:b})}return done('dummy')}
if(c==='O'&&g.blind<200){g.blind=300;emit('gong',{x:a,y:b});return done('gong')}
if(c==='S'&&!g.switchOn){g.switchOn=true;g.grid[b][a]='s';emit('switch',{x:a,y:b});return done('switch')}}}
for(const q of g.turrets)if(!(q.out>0)&&Math.hypot(q.x-s.x,q.y-s.y)<.7){q.out=480;q.see=0;return done('lamp')}
for(const q of g.robots)if(q.stun<=0&&Math.hypot(q.x-s.x,q.y-.25-s.y)<.65){q.stun=240;return done('robot')}
const c=g.chase;if(c&&!(c.stall>0)&&s.y>ROWS-5.6&&(s.x-c.x)*c.dir<.4&&(s.x-c.x)*c.dir>-3){c.stall=75;return done('big')}return false};
g.hasS=m.some(r=>r.includes('S'));
function stepItems(){const x=cx0(),y=p.y+p.h/2;
for(const s of g.items){if(s.wait>0)s.wait--;
if(!s.rest){if(s.kind==='star'&&s.air){for(let k=0;k<2;k++){const nx=s.x+s.vx/2,ny=s.y+s.vy/2;if(solid(Math.floor(nx),Math.floor(ny))){s.rest=true;s.air=false;emit('clink',{x:s.x,y:s.y});break}s.x=nx;s.y=ny;if(hitStar(s))break}s.spin+=.7;if(s.air&&--s.life<=0)s.air=false}
else if(s.kind==='box'){s.vy=Math.min(.4,s.vy+G);s.y+=s.vy;const c=Math.floor(s.x),r=Math.floor(s.y+.5);if(solid(c,r)||tile(c,r)==='-'){const q=r-1;s.gone=true;g.grid[q][c]='X';if(Math.max(p.x,c)<Math.min(p.x+p.w,c+1)&&Math.max(p.y,q)<Math.min(p.y+p.h,q+1)){p.y=q-p.h-.0001;p.vy=0}emit('boxed',{x:c,y:q})}}
else{s.vy=Math.min(s.kind==='umbrella'?.06:MAXF,s.vy+G);const nx=s.x+s.vx;if(solid(Math.floor(nx),Math.floor(s.y)))s.vx*=-.4;else s.x=nx;const ny=s.y+s.vy;if(s.vy>0?solid(Math.floor(s.x),Math.floor(ny+.28))||tile(Math.floor(s.x),Math.floor(ny+.28))==='-'&&Math.floor(s.y+.28)<Math.floor(ny+.28):solid(Math.floor(s.x),Math.floor(ny-.1))){if(s.vy>0){s.rest=true;s.vx=0}s.vy=0;
if(s.kind==='smoke'&&s.air){s.air=false;g.clouds.push({x:s.x,y:s.y-.3,life:330});emit('smoke',{x:s.x,y:s.y});s.x=s.hx;s.y=s.hy;s.rest=true;s.vx=0;s.wait=480;s.spin=0;continue}}else s.y=ny;s.spin+=s.vx*2}}
if(s.kind==='box')continue;
if(Math.abs(s.x-s.hx)+Math.abs(s.y-s.hy)>1.5){if(++s.away>720&&!s.air){s.x=s.hx;s.y=s.hy;s.rest=true;s.vx=s.vy=0;s.away=0;s.spin=0;emit('back',{x:s.x,y:s.y})}}
if(!g.held&&s.wait<=0&&!s.air&&p.down<=0&&Math.abs(s.x-x)<.7&&Math.abs(s.y-y)<.95){g.held=s;s.taken=true;emit('grab',{kind:s.kind})}}
g.items=g.items.filter(s=>!s.gone&&s!==g.held);g.clouds=g.clouds.filter(c=>--c.life>0);
const b=g.belt;if(b&&!g.gotBelt&&Math.abs(b.x-x)<.7&&Math.abs(b.y-y)<.8){g.gotBelt=true;emit('belt',{x:b.x,y:b.y})}}
/* one tick of the ninja alone */
g.stepBody=(L,R,J)=>{
if(p.buf>0)p.buf--;if(p.inv>0)p.inv--;if(p.squash>0)p.squash--;
const maxv=MAXV*(shoeType.fast||1);
if(p.down>0){p.down--;p.vx*=p.ground?.9:.99;p.buf=0;p.hold=0}
else{const dir=(R?1:0)-(L?1:0),wax=p.ground&&p.on==='I',acc=p.ground?(wax?ACC_G*.45:ACC_G):ACC_A;
if(dir){p.vx+=dir*acc;p.face=dir}
if(p.ground&&(!dir||(wax&&dir*p.vx<0)))p.vx*=wax?.985:(shoeType.fric||.8);
if(p.vx>maxv)p.vx=maxv;if(p.vx<-maxv)p.vx=-maxv;
p.wall=0;if(!p.ground){if(touchWall(1))p.wall=1;else if(touchWall(-1))p.wall=-1}
if(p.ground)p.coyote=6;else if(p.coyote>0)p.coyote--;
if(p.buf>0){const k=shoeType.jump||1;if(p.coyote>0){p.vy=-JUMP*k;p.coyote=0;p.buf=0;p.ground=false;p.hold=HOLD;emit('jump')}
else if(p.wall){const toward=(p.wall===1&&R)||(p.wall===-1&&L);p.vy=-WJY*k;p.vx=-p.wall*(toward?WJX*.75:WJX*1.5);p.face=-p.wall;p.buf=0;p.hold=Math.floor(HOLD*.6);emit('walljump')}}
if(p.hold>0){if(J||p.hold>HOLD-4){p.vy-=THRUST;p.hold--}else{p.hold=0;if(p.vy<0)p.vy*=.55}}
p.sliding=false;
if(p.wall&&((p.wall===1&&R)||(p.wall===-1&&L))){if(p.vy>SLIDE)p.vy=SLIDE;if(p.vy>0){p.peak=Math.max(p.peak,p.y-2);p.sliding=true}}
if(p.ground)p.peak=p.y}
/* wind lifts him, and he never lands hard out of it */
const mid=tile(Math.floor(p.x+p.w/2),Math.floor(p.y+p.h/2));
if(mid==='W'){p.vy-=.04;if(p.vy<-.2)p.vy=-.2;p.peak=p.y}
p.vy+=(p.vy>0&&shoeType.float)?G*shoeType.float:G;const mf=g.held&&g.held.kind==='umbrella'&&p.down<=0?.1:shoeType.float?MAXF*.5:MAXF;if(p.vy>mf)p.vy=mf;
const ride=p.ground?(p.on==='>'?BELT:p.on==='<'?-BELT:0):0;p.vx+=ride;moveX();if(p.vx!==0)p.vx-=ride;moveY();
/* a revolving wall swaps him to its twin */
const dx=Math.floor(p.x+p.w/2),dy=Math.floor(p.y+p.h/2),dt=tile(dx,dy);
if(dt>='1'&&dt<='5'){if(p.tp<=0){const q=g.doors[dt].find(v=>v[0]!==dx||v[1]!==dy);if(q){emit('revolve',{x:dx,y:dy});p.x=q[0]+.2;p.y=q[1]+.0999;p.peak=p.y;p.vy=Math.min(p.vy,0);p.tp=12;emit('revolve',{x:q[0],y:q[1]})}}else p.tp=12}else if(p.tp>0)p.tp--;
if(p.ground)p.run+=Math.abs(p.vx)*2.2;
/* springs */
const bx=Math.floor(p.x+p.w/2),by=Math.floor(p.y+p.h-.05);
if(tile(bx,by)==='B'&&p.vy>=0&&p.y+p.h>by+.45){p.y=by+.45-p.h;p.vy=-SPRING;p.ground=false;p.coyote=0;p.hold=0;p.peak=p.y;p.sprung=true;p.down=0;emit('spring',{x:bx,y:by})}
};
g.step=(L,R,J)=>{g.tick++;if(g.won)return;
if(!g.started&&(L||R||J))g.started=true;if(g.started)g.time++;
g.sinceTrip++;
g.stepBody(L,R,J);
if(p.down<=0&&p.wob<=0&&clumsy&&g.time>90){
if(p.ground&&Math.abs(p.vx)>.13&&g.sinceTrip>200&&rnd()<.0032*clumsy*shoeType.trip*(opt.trip||1)){g.sinceTrip=0;p.wob=WOB;emit('wobble')}
else if(!p.ground&&p.vy<-.2&&g.sinceTrip>200&&rnd()<.001*clumsy*shoeType.trip*(opt.trip||1)){g.sinceTrip=0;p.wob=WOB;emit('wobble')}}
stepItems();
if(p.wob>0){if(p.down>0)p.wob=0;else if(--p.wob===0){g.sinceTrip=0;if(p.ground){g.ouch('trip',40,pick(opt.long&&rnd()<.45?LONG:TRIP));p.vx*=1.25;p.vy=-.08}else g.ouch('flail',25,'Forgot how arms work mid jump')}}
for(const [i,v] of g.crumble){const n=v-1;if(n===0){g.crumble.set(i,-1);emit('crumble',{x:i%COLS,y:Math.floor(i/COLS)})}
else if(n<-170){const x=i%COLS,y=Math.floor(i/COLS);if(!(p.x<x+1&&p.x+p.w>x&&p.y<y+1&&p.y+p.h>y))g.crumble.delete(i)}else g.crumble.set(i,n)}
const pcx=p.x+p.w/2,pcy=p.y+p.h/2;
if(g.blind>0)g.blind--;
/* a blue mat he has stood on is where the big vacuum spits him out from then on */
for(const q of g.marks)if(!q.on&&(pcx-q.x)*(g.chase?g.chase.dir:1)>-.6&&Math.abs(pcx-q.x)<3&&p.ground){q.on=true;sx=Math.floor(q.x);sy=q.y-1;emit('mark',{x:q.x,y:q.y})}
const c=g.chase;if(c&&g.started){c.t++;if(c.t>60){if(c.stall>0)c.stall--;else c.x+=c.dir*c.v;const far=pcx-c.dir*15;if((far-c.x)*c.dir>0)c.x=far}
if((pcx-c.x)*c.dir<1.5){g.ouches++;p.x=sx+.2;p.y=sy+.1;p.vx=0;p.vy=0;p.down=30;p.downKind='splat';p.inv=80;p.wob=0;p.peak=p.y;g.shoe=null;homeC();emit('sucked',{msg:g.marks.some(q=>q.on)?'Vacuumed up. Spat out at the blue mat':'Vacuumed up. Spat out where he started'});return}}
g.hidden=tile(Math.floor(pcx),Math.floor(pcy))==='H'||g.clouds.some(q=>Math.hypot(q.x-pcx,q.y-pcy)<2.1);
for(let y=Math.floor(p.y);y<=Math.floor(p.y+p.h-.001);y++)for(let x=Math.floor(p.x);x<=Math.floor(p.x+p.w-.001);x++){const t=tile(x,y);
if(t==='^'&&p.down<=0&&p.inv<=0&&p.y+p.h>y+.4){p.vy=-.3;p.vx=-p.face*.08;g.ouch('spike',35,pick(SPIKE))}
if(t==='O'&&g.blind<200){g.blind=300;emit('gong',{x,y})}
if(t==='S'&&!g.switchOn){g.switchOn=true;g.grid[y][x]='s';emit('switch',{x,y})}
if(t==='D'&&!g.won){if(g.switchOn&&!g.shoe){g.won=true;emit('win');return}
if(g.tick%90===0)emit('hint',{msg:g.switchOn?'Not leaving without that shoe':g.hasS?'Locked. Find the blue switch':'Locked. Hit every dummy'})}}
g.golds.forEach((c,i)=>{if(!c.got&&Math.abs(c.x-pcx)<.65&&Math.abs(c.y-pcy)<.75){c.got=true;emit('gold',{x:c.x,y:c.y,i})}});
const s=g.shoe;
if(s){if(!s.rest){s.vy=Math.min(MAXF,s.vy+G);const nx=s.x+s.vx;if(solid(Math.floor(nx),Math.floor(s.y)))s.vx*=-.5;else s.x=nx;const ny=s.y+s.vy,oneway=s.vy>0&&tile(Math.floor(s.x),Math.floor(ny+.15))==='-'&&Math.floor(s.y+.15)<Math.floor(ny+.15);
if(oneway||solid(Math.floor(s.x),Math.floor(ny+.15))){s.vy=0;s.vx*=.6;if(Math.abs(s.vx)<.01)s.rest=true}else if(solid(Math.floor(s.x),Math.floor(ny-.15)))s.vy=0;else s.y=ny;s.spin+=s.vx*3}
s.age=(s.age||0)+1;
if(s.age>25&&Math.abs(s.x-pcx)<.65&&Math.abs(s.y-pcy)<.85){g.shoe=null;emit('shoeon',{msg:'Shoe back on'})}}
g.robots.forEach(r=>{if(r.stun>0){r.stun--}else{const nx=r.x+r.dir*.045,ex=Math.floor(nx+r.dir*.42),fy=Math.floor(r.y-.2);if(solid(ex,fy)||!(solid(ex,fy+1)||tile(ex,fy+1)==='-')||tile(ex,fy)==='B'||tile(ex,fy)==='^')r.dir*=-1;else r.x=nx}
if(Math.abs(pcx-r.x)<.68&&p.y+p.h>r.y-.45&&p.y<r.y){if(p.vy>.04&&p.y+p.h<r.y-.02&&p.down<=0){p.vy=-.36;p.y=r.y-.45-p.h;p.hold=0;p.peak=p.y;r.stun=110;emit('stomp',{x:r.x,y:r.y})}
else if(r.stun<=0&&p.down<=0&&p.inv<=0){p.vx=(pcx<r.x?-1:1)*.16;p.vy=-.2;g.ouch('trip',40,pick(ROBOT));r.dir*=-1}}});
const need=25*(shoeType.quiet||1);
g.turrets.forEach(t=>{if(t.out>0){t.out--;t.lit=false;return}t.ang=t.base+Math.sin(g.tick*.018+t.ph)*1.25;const dx=pcx-t.x,dy=pcy-t.y,d=Math.hypot(dx,dy)||1;let a=Math.atan2(dy,dx)-t.ang;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;
const was=t.lit;t.lit=g.blind<=0&&!g.hidden&&d<9&&Math.abs(a)<.33&&los(t.x,t.y,pcx,pcy);
if(t.lit){if(!was&&t.see<2)emit('spotted');t.see++;t.base+=a*.04}else{t.see=Math.max(0,t.see-1);let b=Math.PI/2-t.base;t.base+=b*.004}
t.need=need;if(t.cd>0)t.cd--;
if(t.see>need&&t.cd<=0){t.cd=55;g.bullets.push({x:t.x,y:t.y,vx:dx/d*.17,vy:dy/d*.17,life:200});emit('shoot')}});
g.bullets=g.bullets.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.life--;if(solid(Math.floor(b.x),Math.floor(b.y))){emit('ping',{x:b.x,y:b.y});return false}
if(b.x>p.x&&b.x<p.x+p.w&&b.y>p.y&&b.y<p.y+p.h&&p.inv<=0){p.vx=Math.sign(b.vx)*.2;p.vy=-.22;g.ouch('shot',45,pick(SHOT));return false}return b.life>0})};
return g}
return{make,SHOES,T60:60}})();
if(typeof module!=='undefined')module.exports=BBEngine;
