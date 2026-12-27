'use strict';
// BLUE PHONE EDIT: Shadowlode drawing and touch, version one.
(()=>{
const {Mine,W,H,N,GY,SKY,SOFT,HARD,EDGE,OPEN,DEBRIS,ORES,HIRE,YARD,DUMP,LAMP}=Lode;
const $=id=>document.getElementById(id),KEY='2026-12-20-blue-shadowlode';
const cv=$('cv'),g=cv.getContext('2d'),base=document.createElement('canvas'),b=base.getContext('2d');
const INK='#17191d',OCOL=['','#2b2f3a','#b5502b','#1f9a86','#f2b705'],OLITE=['','#8d93a3','#d79a7f','#84c9bd','#f5dc84'];
const UNK='#86a3cb',UNK2='#7593bf',ROCK={1:'#dcc7a1',2:'#b7bac2',3:'#6d7f9b',5:'#c9ad84'},TUN='#dbe4ef',LIT='255,232,140';
let m,vw=0,vh=0,dpr=1,cam={x:30,y:GY-14,z:13},tool='look',speeds=[1,3,8],sp=0,paused=false,sel=null,dirty=true,lastRev=-1,logged=0,noteT=0,ptr=new Map(),moved=0,start=null,pinch=null,clock=0;
const hash=(a,k)=>{let h=Math.imul(a+1,374761393)^Math.imul(k+7,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
function begin(fresh){
 m=null;if(!fresh)try{const t=localStorage.getItem(KEY);if(t)m=Mine.load(t);}catch(e){m=null;}
 if(!m)m=Mine.fresh(Math.floor(Math.random()*1e9));
 logged=m.log.length;lastLog=m.log[m.log.length-1];sel=null;dirty=true;home();panel();window.game=m;
}
let lastLog='';
function save(){try{localStorage.setItem(KEY,m.save());}catch(e){}}
function note(s){$('note').textContent=s;$('note').classList.add('show');noteT=4.5;}
function home(){const s=m.sites[0];cam.z=Math.max(11,vw/32);cam.x=s.x-11;cam.y=s.y-vh/cam.z*.5;clampCam();}
function clampCam(){const lo=Math.min(vw/W,vh/H);cam.z=Math.max(lo,Math.min(46,cam.z));const w=vw/cam.z,h=vh/cam.z;cam.x=w>=W?(W-w)/2:Math.max(0,Math.min(W-w,cam.x));cam.y=h>=H?(H-h)/2:Math.max(-6,Math.min(H-h,cam.y));dirty=true;}
function size(){const r=$('stage').getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);vw=r.width;vh=r.height;for(const c of [cv,base]){c.width=Math.round(vw*dpr);c.height=Math.round(vh*dpr);}if(m)clampCam();dirty=true;}
// ---------- the rock, redrawn only when it changes ----------
function edgeLine(x1,y1,x2,y2,k){const w=cam.z*.09,j=(hash(k,1)-.5)*w*2,q=(hash(k,2)-.5)*w*2;b.moveTo(x1,y1);b.quadraticCurveTo((x1+x2)/2+j,(y1+y2)/2+q,x2,y2);}
function drawBase(){
 const z=cam.z,X=x=>(x-cam.x)*z,Y=y=>(y-cam.y)*z,fine=z>=8;
 b.setTransform(dpr,0,0,dpr,0,0);b.fillStyle='#eaf3fb';b.fillRect(0,0,vw,vh);
 const x0=Math.max(0,Math.floor(cam.x)),x1=Math.min(W,Math.ceil(cam.x+vw/z)),y0=Math.max(0,Math.floor(cam.y)),y1=Math.min(H,Math.ceil(cam.y+vh/z));
 scenery(X,Y,z,x0,x1);
 const e=.6;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const c=y*W+x,t=m.t[c];if(t===SKY)continue;const px=X(x),py=Y(y);
  if(!m.seen[c]){b.fillStyle=UNK;b.fillRect(px,py,z+e,z+e);if(fine&&hash(c,3)<.3){b.strokeStyle=UNK2;b.lineWidth=z*.1;b.beginPath();b.moveTo(px+z*.2,py+z*.8);b.lineTo(px+z*(.6+.3*hash(c,4)),py+z*.25);b.stroke();}continue;}
  if(t===OPEN){b.fillStyle=TUN;b.fillRect(px,py,z+e,z+e);continue;}
  b.fillStyle=ROCK[t];b.fillRect(px,py,z+e,z+e);
  if(t===DEBRIS){b.fillStyle='#8f7650';b.strokeStyle=INK;b.lineWidth=Math.max(.7,z*.05);for(let i=0;i<4;i++){b.beginPath();b.arc(px+z*(.25+.5*(i%2)),py+z*(.3+.42*(i>>1)),z*(.16+.1*hash(c,i)),0,7);b.fill();if(fine)b.stroke();}continue;}
  if(m.ore[c]){b.fillStyle=OLITE[m.ore[c]];b.fillRect(px,py,z+e,z+e);b.fillStyle=OCOL[m.ore[c]];for(let i=0;i<4;i++){const a=px+z*(.12+.5*(i%2)+.2*hash(c,i)),q=py+z*(.1+.48*(i>>1)+.18*hash(c,i+9)),s=z*(.2+.14*hash(c,i+4));b.beginPath();b.moveTo(a,q+s*.6);b.lineTo(a+s*.5,q);b.lineTo(a+s*1.1,q+s*.5);b.lineTo(a+s*.6,q+s*1.2);b.fill();}}
  else if(m.stain[c]){b.fillStyle=OLITE[m.stain[c]];b.globalAlpha=.65;b.fillRect(px,py,z+e,z+e);b.globalAlpha=1;}
  else if(fine&&hash(c,5)<.35){b.fillStyle=t===HARD?'#969ba7':'#c0a878';b.fillRect(px+z*hash(c,6)*.7,py+z*hash(c,7)*.7,z*.2,z*.13);}
 }
 // black crayon outline wherever rock meets air
 b.strokeStyle=INK;b.lineCap='round';b.lineWidth=Math.max(1,z*.15);b.beginPath();
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const c=y*W+x;if(m.solid(c))continue;const px=X(x),py=Y(y);
  if(y<H-1&&m.solid(c+W))edgeLine(px,py+z,px+z,py+z,c*4);if(y>0&&m.solid(c-W))edgeLine(px,py,px+z,py,c*4+1);
  if(x>0&&m.solid(c-1))edgeLine(px,py,px,py+z,c*4+2);if(x<W-1&&m.solid(c+1))edgeLine(px+z,py,px+z,py+z,c*4+3);}
 b.stroke();
 // what the engineers built, and what is lying around
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const c=y*W+x;if(m.solid(c))continue;const px=X(x),py=Y(y);
  if(m.timber[c]){let h=1;while(m.open(c+h*W)&&!m.plat[c+(h-1)*W]&&h<9)h++;b.fillStyle='#a5682f';b.strokeStyle=INK;b.lineWidth=Math.max(.8,z*.07);const w=z*.17;for(const a of [px+z*.02,px+z*.81]){b.fillRect(a,py+z*.1,w,z*h-z*.1);if(fine)b.strokeRect(a,py+z*.1,w,z*h-z*.1);}b.fillRect(px-z*.18,py+z*.04,z*1.36,z*.2);if(fine)b.strokeRect(px-z*.18,py+z*.04,z*1.36,z*.2);}
  if(m.ladder[c]){b.strokeStyle='#7a4a1d';b.lineWidth=Math.max(1,z*.1);b.beginPath();for(const a of [.26,.74]){b.moveTo(px+z*a,py);b.lineTo(px+z*a,py+z);}for(const a of [.2,.55,.9]){b.moveTo(px+z*.26,py+z*a);b.lineTo(px+z*.74,py+z*a);}b.stroke();}
  if(m.plat[c]){b.fillStyle='#a5682f';b.fillRect(px,py+z*.86,z+e,z*.2);b.strokeStyle=INK;b.lineWidth=Math.max(.8,z*.06);b.strokeRect(px,py+z*.86,z,z*.2);}
  if(m.rail[c]){b.strokeStyle='#7a4a1d';b.lineWidth=z*.12;b.beginPath();for(const a of [.2,.7]){b.moveTo(px+z*a,py+z*.95);b.lineTo(px+z*(a+.15),py+z*.95);}b.stroke();b.strokeStyle='#1f5fd6';b.lineWidth=Math.max(1,z*.1);b.beginPath();b.moveTo(px,py+z*.86);b.lineTo(px+z,py+z*.86);b.stroke();}
  if(m.t[c]===OPEN)heap(px,py,z,c);
  if(m.nodig[c]&&m.t[c]===OPEN)zone(px,py,z);}
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const c=y*W+x;if(m.nodig[c]&&m.solid(c))zone(X(x),Y(y),z);}
}
function zone(px,py,z){b.fillStyle='rgba(31,95,214,.22)';b.fillRect(px,py,z+.5,z+.5);b.strokeStyle='#1f5fd6';b.lineWidth=Math.max(1,z*.11);b.beginPath();b.moveTo(px,py+z);b.lineTo(px+z,py);b.stroke();}
function heap(px,py,z,c){
 const w=m.waste[c];let i=0;const put=(col,n)=>{for(let k=0;k<n&&i<10;k++,i++){const a=px+z*(.12+.19*(i%5)),q=py+z*(.88-.17*(i/5|0));b.fillStyle=col;b.beginPath();b.arc(a,q,z*.125,0,7);b.fill();if(z>=12){b.strokeStyle=INK;b.lineWidth=.8;b.stroke();}}};
 put('#a48c66',Math.min(w,6));for(let k=1;k<5;k++)put(OCOL[k],Math.min(4,m.piles[c*5+k]));
}
function tree(x,gy,z,X,Y,s){const px=X(x+.5),py=Y(gy);b.fillStyle='#7a4a1d';b.fillRect(px-z*.12,py-z*.8*s,z*.24,z*.8*s);b.fillStyle='#4f9a58';b.strokeStyle=INK;b.lineWidth=Math.max(1,z*.1);for(let i=0;i<3;i++){const w=z*(1.05-.25*i)*s,t=py-z*(.6+i*.85)*s;b.beginPath();b.moveTo(px-w,t);b.lineTo(px,t-z*1.3*s);b.lineTo(px+w,t);b.closePath();b.fill();b.stroke();}}
function mound(x,n,z,X,Y,col){if(n<=0)return;const h=Math.min(5.5,.35+Math.sqrt(n)*.23),w=h*1.5+.6,px=X(x+.5),py=Y(GY);b.fillStyle=col;b.strokeStyle=INK;b.lineWidth=Math.max(1,z*.12);b.beginPath();b.moveTo(px-w*z,py);b.quadraticCurveTo(px-w*.35*z,py-h*z*1.1,px,py-h*z);b.quadraticCurveTo(px+w*.45*z,py-h*z*.95,px+w*z,py);b.fill();b.stroke();}
function scenery(X,Y,z){
 b.fillStyle='#5aa0e8';b.strokeStyle=INK;b.lineWidth=Math.max(1,z*.12);b.beginPath();b.ellipse(X(3),Y(GY),z*2.4,z*.35,0,0,7);b.fill();b.stroke();
 for(let x=6;x<16;x+=2)tree(x,GY,z,X,Y,1.15+hash(x,8)*.5);
 for(let x=33;x<W-3;x++)if(hash(x,m.seed)<.2&&!m.sites.some(s=>Math.abs(s.x-x)<3))tree(x,m.ground[x],z,X,Y,.6+hash(x,9)*.5);
 mound(DUMP+1,m.dumped,z,X,Y,'#c0a878');
 // lumber yard
 const px=X(YARD),py=Y(GY);b.fillStyle='#fff';b.strokeStyle=INK;b.lineWidth=Math.max(1,z*.12);b.fillRect(px-z*.9,py-z*2.1,z*2.8,z*2.1);b.strokeRect(px-z*.9,py-z*2.1,z*2.8,z*2.1);b.fillStyle='#1f5fd6';b.beginPath();b.moveTo(px-z*1.3,py-z*2.1);b.lineTo(px+z*.5,py-z*3.3);b.lineTo(px+z*2.3,py-z*2.1);b.closePath();b.fill();b.stroke();
 b.fillStyle='#a5682f';const n=Math.min(9,Math.ceil(m.wood/12));for(let i=0;i<n;i++){b.beginPath();b.arc(px-z*.45+z*.5*(i%5),py-z*(.25+.45*(i/5|0)),z*.22,0,7);b.fill();b.stroke();}
 let q=0;for(let k=1;k<5;k++)q+=m.pile[k];mound(YARD+5,q,z,X,Y,'#8d93a3');
}
// ---------- men and light, every frame ----------
function pos(a){const x=a.c%W,y=a.c/W|0;if(a.path.length){const n=a.path[0],u=Math.min(1,a.mv);return[x+(n%W-x)*u,y+((n/W|0)-y)*u];}return[x,y];}
const lx=new Float32Array(W*H);
function light(a,x,y,z){
 const R=4.6,k=Math.min(1,a.lamp/25),fl=1+.04*Math.sin(clock*9+a.id*3),px=(x+.5-cam.x)*z,py=(y+.35-cam.y)*z,gr=g.createRadialGradient(px,py,0,px,py,R*z*fl);
 gr.addColorStop(0,'rgba('+LIT+','+.6*k+')');gr.addColorStop(.5,'rgba('+LIT+','+.36*k+')');gr.addColorStop(1,'rgba('+LIT+',0)');g.fillStyle=gr;g.beginPath();
 const seen=new Set([a.c]),q=[a.c];while(q.length){const c=q.shift(),cx=c%W,cy=c/W|0;g.rect((cx-cam.x)*z,(cy-cam.y)*z,z+.4,z+.4);for(const d of [1,-1,W,-W]){const n=c+d;if(n<0||n>=N||seen.has(n)||m.t[n]!==OPEN)continue;const dx=n%W-x,dy=(n/W|0)-y;if(dx*dx+dy*dy>R*R)continue;seen.add(n);q.push(n);}}
 g.fill();
}
function man(a,x,y,z){
 const px=(x+.5-cam.x)*z,py=(y+1-cam.y)*z-z*.06,s=z*.92,f=a.face,walk=a.path.length>0,ph=clock*11+a.id,sw=walk?Math.sin(ph)*.16:0,busy=!walk&&(a.act==='dig'||a.act==='build'||a.act==='chop'),swing=busy?Math.sin(clock*7+a.id)*.8:.2;
 const dark=a.lamp<=0&&m.t[a.c]===OPEN;
 if(dark){g.fillStyle='rgba(40,56,86,.55)';g.fillRect(px-z*.5,py-z*.94,z,z);}
 g.strokeStyle=INK;g.fillStyle=INK;g.lineCap='round';g.lineWidth=s*.15;
 g.beginPath();g.moveTo(px,py-s*.36);g.lineTo(px-s*(.13+sw),py);g.moveTo(px,py-s*.36);g.lineTo(px+s*(.13+sw),py);g.stroke();
 g.lineWidth=s*.27;g.beginPath();g.moveTo(px,py-s*.36);g.lineTo(px+f*s*.02,py-s*.56);g.stroke();
 g.beginPath();g.arc(px+f*s*.03,py-s*.77,s*.185,0,7);g.fill();
 if(z<8)return;
 // tool in hand tells you the job
 g.save();g.translate(px+f*s*.08,py-s*.52);g.scale(f,1);g.rotate(-.5+swing);
 g.lineWidth=s*.09;g.beginPath();g.moveTo(0,0);g.lineTo(s*.36,-s*.08);g.stroke();
 if(a.job==='miner'){g.lineWidth=s*.07;g.strokeStyle='#7a4a1d';g.beginPath();g.moveTo(s*.2,s*.06);g.lineTo(s*.46,-s*.36);g.stroke();g.strokeStyle='#3d4655';g.lineWidth=s*.09;g.beginPath();g.moveTo(s*.26,-s*.46);g.quadraticCurveTo(s*.5,-s*.42,s*.62,-s*.2);g.stroke();}
 else if(a.job==='engineer'){g.strokeStyle='#7a4a1d';g.lineWidth=s*.07;g.beginPath();g.moveTo(s*.28,0);g.lineTo(s*.4,-s*.34);g.stroke();g.fillStyle='#1f5fd6';g.fillRect(s*.26,-s*.46,s*.28,s*.16);}
 else if(a.job==='logger'){g.strokeStyle='#7a4a1d';g.lineWidth=s*.07;g.beginPath();g.moveTo(s*.24,.04*s);g.lineTo(s*.42,-s*.4);g.stroke();g.fillStyle='#8d93a3';g.fillRect(s*.4,-s*.46,s*.2,s*.2);}
 g.restore();
 if(a.job==='engineer'){g.fillStyle='#1f5fd6';g.beginPath();g.arc(px+f*s*.03,py-s*.82,s*.2,Math.PI,0);g.fill();g.fillRect(px-s*.24+f*s*.05,py-s*.85,s*.52,s*.06);}
 if(a.co[0]){g.strokeStyle='#a5682f';g.lineWidth=s*.2;g.beginPath();g.moveTo(px-s*.5,py-s*.62);g.lineTo(px+s*.5,py-s*.62);g.stroke();}
 const load=a.cw+a.co[1]+a.co[2]+a.co[3]+a.co[4];
 if(load){let col='#a48c66';for(let k=1;k<5;k++)if(a.co[k])col=OCOL[k];g.strokeStyle=INK;g.lineWidth=Math.max(1,s*.06);
  if(m.rail[a.c]){const cx=px+f*s*.62;g.fillStyle=col;g.beginPath();g.arc(cx,py-s*.42,s*.26,Math.PI,0);g.fill();g.fillStyle='#fff';g.fillRect(cx-s*.32,py-s*.44,s*.64,s*.32);g.strokeRect(cx-s*.32,py-s*.44,s*.64,s*.32);g.fillStyle=INK;for(const w of [-.17,.17]){g.beginPath();g.arc(cx+s*w,py-s*.07,s*.09,0,7);g.fill();}}
  else{g.fillStyle=col;g.beginPath();g.arc(px-f*s*.24,py-s*.55,s*(.15+.03*Math.min(4,load)),0,7);g.fill();g.stroke();}}
 if(!dark&&m.t[a.c]===OPEN){g.fillStyle='#ffd84d';g.beginPath();g.arc(px+f*s*.18,py-s*.86,s*.09,0,7);g.fill();}
 if(!dark||(clock+a.id)%3>.25){g.fillStyle='#fff';for(const o of [-.02,.12]){g.beginPath();g.arc(px+f*s*o,py-s*.77,s*.042,0,7);g.fill();}}
 if(a.trap){g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.arc(px,py-s*1.35,s*.27,0,7);g.fill();g.stroke();g.fillStyle='#d4311f';g.font='800 '+s*.45+'px system-ui';g.textAlign='center';g.fillText('!',px,py-s*1.19);}
 if(a===sel){g.strokeStyle='#1f5fd6';g.lineWidth=2.5;g.beginPath();g.arc(px,py-s*.45,s*.75,0,7);g.stroke();}
}
let dust=[];
function draw(dt){
 if(dirty||m.rev!==lastRev){drawBase();dirty=false;lastRev=m.rev;}
 const z=cam.z;g.setTransform(1,0,0,1,0,0);g.drawImage(base,0,0);g.setTransform(dpr,0,0,dpr,0,0);
 const on=m.men.map(a=>[a,...pos(a)]).filter(([a,x,y])=>x>cam.x-6&&x<cam.x+vw/z+6&&y>cam.y-6&&y<cam.y+vh/z+6);
 for(const [a,x,y] of on)if(a.lamp>0&&m.t[a.c]===OPEN)light(a,x,y,z);
 // grit falls where the roof is working too hard
 if(z>=8)for(let y=Math.max(0,cam.y|0);y<Math.min(H,cam.y+vh/z);y++)for(let x=Math.max(0,cam.x|0);x<Math.min(W,cam.x+vw/z);x++){const c=y*W+x,s=m.stress[c];if(s>0&&hash(c,11)<.3+s*.6){const u=(clock*(.7+s)+hash(c,12))%1;g.fillStyle='rgba(110,82,45,'+(1-u)+')';g.fillRect((x+hash(c,13)-cam.x)*z,(y+u-cam.y)*z,z*.12,z*.12);}}
 for(const [a,x,y] of on)man(a,x,y,z);
 wagon(z);
 while(m.fx.length){const f=m.fx.shift();for(let i=0;i<7;i++)dust.push({x:f.c%W+Math.random(),y:(f.c/W|0)+Math.random(),vx:(Math.random()-.5)*3,vy:-Math.random(),l:1.6});}
 dust=dust.filter(d=>(d.l-=dt)>0);for(const d of dust){d.x+=d.vx*dt;d.y+=d.vy*dt;g.fillStyle='rgba(160,130,90,'+d.l*.4+')';g.beginPath();g.arc((d.x-cam.x)*z,(d.y-cam.y)*z,z*(1.1-d.l*.4),0,7);g.fill();}
}
function wagon(z){
 const t=m.wagon,out=45-t;let x;if(t<7)x=YARD+5-t*3.6;else if(out<7)x=YARD+5-out*3.6;else return;
 const px=(x-cam.x)*z,py=(GY-cam.y)*z;g.fillStyle='#1f5fd6';g.strokeStyle=INK;g.lineWidth=Math.max(1.5,z*.12);g.fillRect(px-z*1.3,py-z*1.5,z*2.6,z*.95);g.strokeRect(px-z*1.3,py-z*1.5,z*2.6,z*.95);g.fillStyle='#fff';for(const w of [-.8,.8]){g.beginPath();g.arc(px+w*z,py-z*.4,z*.4,0,7);g.fill();g.stroke();g.beginPath();const a=x*2;g.moveTo(px+w*z-Math.cos(a)*z*.4,py-z*.4-Math.sin(a)*z*.4);g.lineTo(px+w*z+Math.cos(a)*z*.4,py-z*.4+Math.sin(a)*z*.4);g.stroke();}
}
// ---------- panels ----------
const JOB={miner:'Miners',engineer:'Engineers',hauler:'Haulers',logger:'Loggers'},ACT={idle:'Looking around',dig:'Digging',build:'Building',haul:'Hauling a load out',load:'Going for a load',lamp:'Going to fill his lamp',fetch:'Going for wood and rail',chop:'Cutting trees',wood:'Carrying logs back',dark:'Sitting in the dark','no wood':'Waiting on wood','no pitch':'Waiting on lamp oil'};
const cost={wood:[20,15,'Wood'],pitch:[10,12,'Lamp oil'],steel:[10,30,'Rail']};
function build(){
 for(const j in JOB){const d=document.createElement('div');d.className='line';d.innerHTML='<span id="n_'+j+'"></span><button id="h_'+j+'"></button>';$('crew').append(d);$('h_'+j).onclick=()=>{const e=m.hire(j);if(e)note(e);panel();};}
 for(const k in cost){const d=document.createElement('div');d.className='line';d.innerHTML='<span>'+cost[k][2]+', '+cost[k][0]+'</span><button>Buy $'+cost[k][1]+'</button>';$('shop').append(d);d.lastChild.onclick=()=>{const e=m.buy(k);if(e)note(e);panel();};}
 ['Follow any vein','Coal first','Iron first','Copper first','Gold first'].forEach((t,i)=>{const e=document.createElement('button');e.textContent=t;e.dataset.f=i;e.onclick=()=>{m.focus=i;panel();};$('focus').append(e);});
}
let lastPanel='';
function panel(){
 $('sMoney').textContent='$'+m.money;$('sWood').textContent=m.wood;$('sPitch').textContent=m.pitch;$('sSteel').textContent=m.steel;$('sOre').textContent=m.pile.reduce((a,c)=>a+c,0);
 for(const j in JOB){$('n_'+j).textContent=JOB[j]+', '+m.men.filter(a=>a.job===j).length;$('h_'+j).textContent='Hire $'+m.price(j);}
 document.querySelectorAll('[data-f]').forEach(e=>e.classList.toggle('on',+e.dataset.f===m.focus));
 document.querySelectorAll('[data-tool]').forEach(e=>e.classList.toggle('on',e.dataset.tool===tool));
 $('speed').textContent=paused?'Paused':['Slow','Fast','Faster'][sp];$('pause').textContent=paused?'Keep digging':'Pause';
 const w=$('who');if(sel&&m.men.includes(sel)){w.style.display='block';const sk=sel.skill<.3?'Green':sel.skill<.7?'Decent':'Expert';w.innerHTML='<b>'+sel.name+'</b>, '+sk.toLowerCase()+' '+sel.job+'<br>'+(sel.trap?(sel.lamp>0?'Trapped, digging out':'Trapped in the dark'):ACT[sel.act]||'Working')+'<br>Lamp '+Math.max(0,Math.round(sel.lamp/LAMP*100))+'%';}else w.style.display='none';
}
let yes=null;function ask(t,f){$('askT').textContent=t;yes=f;$('ask').classList.add('open');}
$('askNo').onclick=()=>$('ask').classList.remove('open');$('askYes').onclick=()=>{$('ask').classList.remove('open');yes&&yes();};
$('menuBtn').onclick=()=>{$('info').classList.remove('open');$('menu').classList.toggle('open');};$('infoBtn').onclick=()=>{$('menu').classList.remove('open');$('info').classList.toggle('open');};
document.querySelectorAll('[data-close]').forEach(e=>e.onclick=()=>$(e.dataset.close).classList.remove('open'));
document.querySelectorAll('[data-tool]').forEach(e=>e.onclick=()=>{tool=e.dataset.tool;if(tool==='nodig')note('Paint the rock to leave alone.');if(tool==='erase')note('Wipe off no dig paint.');if(tool==='hole')note('Tap a slope. A new hole costs $160.');panel();});
$('speed').onclick=()=>{if(paused)paused=false;else sp=(sp+1)%speeds.length;panel();};$('pause').onclick=()=>{paused=!paused;panel();};
$('fresh').onclick=()=>ask('Leave this mountain and start a new one?',()=>{begin(true);save();$('menu').classList.remove('open');});
let whole=false;$('fit').onclick=()=>{whole=!whole;if(whole){cam.z=0;clampCam();}else home();$('fit').textContent=whole?'Entrance':'Mountain';};
// ---------- touch ----------
const at=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
const cell=p=>[Math.floor(cam.x+p.x/cam.z),Math.floor(cam.y+p.y/cam.z)];
function paint(p,q){const n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/cam.z*2)),v=tool==='nodig'?1:0;for(let i=0;i<=n;i++){const [x,y]=cell({x:p.x+(q.x-p.x)*i/n,y:p.y+(q.y-p.y)*i/n});for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const a=x+dx,c=y+dy;if(a<1||a>=W-1||c<0||c>=H-2)continue;const k=c*W+a;if(m.t[k]!==SKY)m.nodig[k]=v;}}dirty=true;}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const p=at(e);ptr.set(e.pointerId,p);if(ptr.size===1){start=p;moved=0;}else if(ptr.size===2){const [a,c]=[...ptr.values()];pinch={d:Math.hypot(a.x-c.x,a.y-c.y)||1,z:cam.z,wx:cam.x+(a.x+c.x)/2/cam.z,wy:cam.y+(a.y+c.y)/2/cam.z};moved=99;}});
cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const p=at(e),o=ptr.get(e.pointerId);ptr.set(e.pointerId,p);
 if(ptr.size>=2&&pinch){const [a,c]=[...ptr.values()];cam.z=pinch.z*Math.hypot(a.x-c.x,a.y-c.y)/pinch.d;clampCam();cam.x=pinch.wx-(a.x+c.x)/2/cam.z;cam.y=pinch.wy-(a.y+c.y)/2/cam.z;clampCam();return;}
 if(pinch)return;moved=Math.max(moved,Math.hypot(p.x-start.x,p.y-start.y));if(moved<7)return;
 if(tool==='nodig'||tool==='erase')paint(o,p);else{cam.x-=(p.x-o.x)/cam.z;cam.y-=(p.y-o.y)/cam.z;clampCam();}});
function up(e){if(!ptr.has(e.pointerId))return;const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(ptr.size)return;const pin=pinch;pinch=null;if(pin||moved>=7||e.type==='pointercancel')return;
 if(tool==='nodig'||tool==='erase'){paint(p,p);return;}
 const [x,y]=cell(p);
 if(tool==='hole'){const er=m.tryOpen(x);if(er)note(er);else{tool='look';dirty=true;}panel();return;}
 let bd=2;sel=null;for(const a of m.men){const [ax,ay]=pos(a),d=Math.hypot(ax+.5-cam.x-p.x/cam.z,ay+.5-cam.y-p.y/cam.z);if(d<bd){bd=d;sel=a;}}panel();}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const p=at(e),wx=cam.x+p.x/cam.z,wy=cam.y+p.y/cam.z;cam.z*=e.deltaY<0?1.15:.87;clampCam();cam.x=wx-p.x/cam.z;cam.y=wy-p.y/cam.z;clampCam();},{passive:false});
// ---------- clock ----------
let last=0,acc=0,pt=0,st=0;
function frame(t){
 const dt=Math.min(.1,(t-last)/1000||0);last=t;clock+=dt;
 if(!paused&&!$('ask').classList.contains('open')){acc+=dt*speeds[sp];let n=0;while(acc>=.05&&n++<20){m.step(.05);acc-=.05;}if(n>20)acc=0;}
 const l=m.log[m.log.length-1];if(l!==lastLog){lastLog=l;note(l);}
 if(noteT>0&&(noteT-=dt)<=0)$('note').classList.remove('show');
 if((pt+=dt)>.3){pt=0;panel();}if((st+=dt)>12){st=0;save();}
 draw(dt);requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});window.addEventListener('pagehide',save);window.addEventListener('resize',size);
build();size();begin(false);size();home();requestAnimationFrame(frame);
window.lode={cam,clampCam,get m(){return m;},redraw(){dirty=true;}};
})();
