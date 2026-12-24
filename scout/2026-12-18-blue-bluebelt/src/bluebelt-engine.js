/* BLUE PHONE EDIT: Blue Belt engine. Pure game rules, no drawing, so every level can be checked by a solver. */
const BBEngine=(()=>{
const G=0.022,MAXF=0.5,ACC_G=0.014,ACC_A=0.013,MAXV=0.2,JUMP=0.24,HOLD=16,THRUST=0.02,WJX=0.13,WJY=0.26,SLIDE=0.07,SPLAT=7,SPRING=0.62,WOB=40;
const SHOES=[
{id:'big',name:'Two Sizes Too Big',cost:0,color:'#2f7de1',about:'The only pair he could find.',trip:1,lose:.45},
{id:'flip',name:'Flip Flops',cost:12,color:'#19a7a0',about:'Trips half as often. They fly off almost every time he falls.',trip:.5,lose:.9},
{id:'bunny',name:'Bunny Slippers',cost:30,color:'#f29bb8',about:'So quiet that guards take twice as long to notice. Slides a little.',trip:1,lose:.45,quiet:2,fric:.92},
{id:'skate',name:'Roller Skates',cost:55,color:'#e0563b',about:'Much faster. Stopping is a separate skill.',trip:1.4,lose:.1,fast:1.25,fric:.975},
{id:'moon',name:'Moon Boots',cost:85,color:'#8a94a6',about:'Floats down slowly and never lands hard.',trip:.8,lose:.2,float:.62,soft:true},
{id:'clown',name:'Clown Shoes',cost:120,color:'#e8b923',about:'Trips constantly and honks. Jumps higher, for some reason.',trip:3.5,lose:.6,jump:1.08,honk:true},
{id:'ninja',name:'Shoes That Fit',cost:160,color:'#1b3f7a',about:'He never trips. It is a little unsettling.',trip:0,lose:0}
];
const LUCK=["Landed on a pile of laundry","A pigeon broke the fall","Pants snagged a nail on the way down","Bounced off a convenient mattress","Fell on his own hat","Rolled it off like he meant it","Somehow landed on a pillow shipment","A cardboard box took the hit","Slipped, spun, and stuck the landing by accident","Belt caught a hook. Lucky"];
const TRIP=["Tripped on nothing","Stepped on his own belt","These shoes are two sizes too big","Wrong shoes. Needs them later though","Shoe folded under his foot","Ninjas do not carry shoes. So he wears them. Badly","Kicked his own ankle","Waved at someone who was not waving at him"];
const SHOT=['Shot right in the belt buckle','Bullet bounced off his lucky coin','Took one to the headband. Still here'];
const ROBOT=['Lost a fight with a vacuum','The vacuum had right of way','Vacuumed. Mostly fine'];
const SPIKE=['Sat on a spike. Somehow fine','The spike was mostly rust','Found the one blunt spike'];

function make(def,opt){
opt=opt||{};
const rnd=opt.rnd||Math.random,emit=opt.emit||(()=>{}),shoeType=opt.shoe||SHOES[0],clumsy=opt.clumsy===undefined?1:opt.clumsy;
const m=def.map,ROWS=m.length,COLS=m[0].length;
const g={def,ROWS,COLS,grid:[],turrets:[],bullets:[],golds:[],robots:[],crumble:new Map(),switchOn:false,shoe:null,tick:0,time:0,started:false,won:false,ouches:0,saves:0,shoeType,hidden:false,p:null,sinceTrip:0};
let sx=1,sy=ROWS-2;
for(let y=0;y<ROWS;y++){g.grid[y]=[];for(let x=0;x<COLS;x++){let c=m[y][x];
if(c==='P'){sx=x;sy=y;c='.'}
else if(c==='G'){g.golds.push({x:x+.5,y:y+.5,got:false});c='.'}
else if(c==='T'){g.turrets.push({x:x+.5,y:y+.5,base:Math.PI/2,ph:x*.7+y,see:0,cd:0,ang:Math.PI/2,lit:false});c='.'}
else if(c==='R'){g.robots.push({x:x+.5,y:y+1,dir:1,stun:0});c='.'}
if(c==='.'&&m[y][x]!=='.'){const h=(a,b)=>(m[b]||'')[a]==='H',l=h(x-1,y),r=h(x+1,y);if((l&&r)||((l||r)&&(h(x,y-1)||h(x,y+1))))c='H'}
g.grid[y][x]=c}}
const p=g.p={x:sx+.2,y:sy+.1,w:.6,h:.9,vx:0,vy:0,hold:0,peak:sy,ground:false,wall:0,face:1,down:0,downKind:'',run:0,coyote:0,buf:0,inv:0,sprung:false,on:'',squash:0,wob:0};
const tile=g.tile=(x,y)=>(x<0||y<0||x>=COLS||y>=ROWS)?'#':g.grid[y][x];
const solid=g.solid=(x,y)=>{const t=tile(x,y);return t==='#'||t==='I'||(t==='C'&&!(g.crumble.get(y*COLS+x)<0))};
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
function land(v,drop){const lim=p.sprung?SPLAT+5:SPLAT;p.sprung=false;if(drop>lim&&p.down<=0&&!shoeType.soft){g.ouch('splat',55,pick(LUCK));p.vx*=.3}else if(v>.15){p.squash=8;emit('land',{v})}}
function touchWall(d){const c=Math.floor(d>0?p.x+p.w+.03:p.x-.03);for(let r=Math.floor(p.y+.1);r<=Math.floor(p.y+p.h-.1);r++)if(solid(c,r))return true;return false}
const los=(ax,ay,bx,by)=>{const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d*4);for(let i=1;i<n;i++){const t=i/n;if(solid(Math.floor(ax+(bx-ax)*t),Math.floor(ay+(by-ay)*t)))return false}return true};
/* BLUE PHONE EDIT: a stumble gives fair warning, and a fresh jump press catches it */
g.press=()=>{p.buf=8;if(p.wob>0){p.wob=0;g.sinceTrip=0;g.saves++;emit('save',{n:g.saves})}};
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
p.vy+=(p.vy>0&&shoeType.float)?G*shoeType.float:G;const mf=shoeType.float?MAXF*.5:MAXF;if(p.vy>mf)p.vy=mf;
moveX();moveY();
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
if(p.ground&&Math.abs(p.vx)>.13&&g.sinceTrip>200&&rnd()<.0032*clumsy*shoeType.trip){g.sinceTrip=0;p.wob=WOB;emit('wobble')}
else if(!p.ground&&p.vy<-.2&&g.sinceTrip>200&&rnd()<.001*clumsy*shoeType.trip){g.sinceTrip=0;p.wob=WOB;emit('wobble')}}
if(p.wob>0){if(p.down>0)p.wob=0;else if(--p.wob===0){g.sinceTrip=0;if(p.ground){g.ouch('trip',40,pick(TRIP));p.vx*=1.25;p.vy=-.08}else g.ouch('flail',25,'Forgot how arms work mid jump')}}
for(const [i,v] of g.crumble){const n=v-1;if(n===0){g.crumble.set(i,-1);emit('crumble',{x:i%COLS,y:Math.floor(i/COLS)})}
else if(n<-170){const x=i%COLS,y=Math.floor(i/COLS);if(!(p.x<x+1&&p.x+p.w>x&&p.y<y+1&&p.y+p.h>y))g.crumble.delete(i)}else g.crumble.set(i,n)}
const pcx=p.x+p.w/2,pcy=p.y+p.h/2;
g.hidden=tile(Math.floor(pcx),Math.floor(pcy))==='H';
for(let y=Math.floor(p.y);y<=Math.floor(p.y+p.h-.001);y++)for(let x=Math.floor(p.x);x<=Math.floor(p.x+p.w-.001);x++){const t=tile(x,y);
if(t==='^'&&p.down<=0&&p.inv<=0&&p.y+p.h>y+.4){p.vy=-.3;p.vx=-p.face*.08;g.ouch('spike',35,pick(SPIKE))}
if(t==='S'&&!g.switchOn){g.switchOn=true;g.grid[y][x]='s';emit('switch',{x,y})}
if(t==='D'&&!g.won){if(g.switchOn&&!g.shoe){g.won=true;emit('win');return}
if(g.tick%90===0)emit('hint',{msg:g.switchOn?'Not leaving without that shoe':'Locked. Find the blue switch'})}}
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
g.turrets.forEach(t=>{t.ang=t.base+Math.sin(g.tick*.018+t.ph)*1.25;const dx=pcx-t.x,dy=pcy-t.y,d=Math.hypot(dx,dy)||1;let a=Math.atan2(dy,dx)-t.ang;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;
const was=t.lit;t.lit=!g.hidden&&d<9&&Math.abs(a)<.33&&los(t.x,t.y,pcx,pcy);
if(t.lit){if(!was&&t.see<2)emit('spotted');t.see++;t.base+=a*.04}else{t.see=Math.max(0,t.see-1);let b=Math.PI/2-t.base;t.base+=b*.004}
t.need=need;if(t.cd>0)t.cd--;
if(t.see>need&&t.cd<=0){t.cd=55;g.bullets.push({x:t.x,y:t.y,vx:dx/d*.17,vy:dy/d*.17,life:200});emit('shoot')}});
g.bullets=g.bullets.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.life--;if(solid(Math.floor(b.x),Math.floor(b.y))){emit('ping',{x:b.x,y:b.y});return false}
if(b.x>p.x&&b.x<p.x+p.w&&b.y>p.y&&b.y<p.y+p.h&&p.inv<=0){p.vx=Math.sign(b.vx)*.2;p.vy=-.22;g.ouch('shot',45,pick(SHOT));return false}return b.life>0})};
return g}
return{make,SHOES,T60:60}})();
if(typeof module!=='undefined')module.exports=BBEngine;
