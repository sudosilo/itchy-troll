"use strict";
/* ---------- PURPLE PHONE EDIT: NIGHT, PEOPLE ON FOOT, EMERGENCY VEHICLES ---------- */
/* ----- people on foot: what the dig closes, and the way around it ----- */
function closures(j){const A=analyze(j),out=[];for(const d in A.dirs){const x=A.dirs[d],w=rectST(d,j.work),hw=x.hw;
    if(Math.min(w.t1,hw+9)-Math.max(w.t0,hw+3)>.5&&(x.half==null||w.s0>x.half-10||w.s1<10-x.half))out.push({d,hw,s0:w.s0,s1:w.s1,w,x});
    if(x.half!=null){const h=x.half-10;if(w.s0<-h-2&&w.s1>-h-8.5&&w.t0<hw&&w.t1>-hw)out.push({cw:d,d,hw,h,x})}}
  return out}
/* never put things in the cross street */
const keep=(c,s)=>{const x=c.x;if(x.half==null)return s;const h=x.half-7;return Math.abs(s)<h?(c.s0>0||c.s1>h?h:-h):s};
const endOpen=(c,m)=>{const x=c.x;if(x.half==null)return true;const e=m<0?c.s0-5:c.s1+5;return Math.abs(e)>x.half-8&&!(m<0?c.s0>0&&e<0:c.s1<0&&e>0)};
function wayAround(j,c){if(c.x.half!=null){const h=c.x.half-8,a=c.s0-13,b=c.s1+13;if(a<h&&b>-h)return null}const x=c.x,w=c.w,at=(t)=>({t,pts:[[c.s0-10,c.hw+6],[c.s0-10,t],[c.s1+10,t],[c.s1+10,c.hw+6]]});
  if(x.mode!=='open'&&x.blk.includes(x.n-1)){const e=x.mode==='full'?0:12*x.blk[0];if(w.t0-e>=6.9)return at((e+w.t0)/2)}
  const t=Math.max(w.t1+4,c.hw+11.5);if(!things(j).some(q=>{const r=rectST(c.d,q);return r.s1>c.s0-14&&r.s0<c.s1+14&&r.t1>t-3&&r.t0<t+3}))return at(t);return null}
/* follow the walking path pieces the player laid, end to end */
function walkPath(c,pl){const seg=pl.objs.filter(o=>o.k==='path').map(o=>[st(c.d,o.a),st(c.d,o.b)]),N=[],id=p=>{let i=N.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<=3);if(i<0){N.push(p);i=N.length-1}return i};
  const E=seg.map(s=>[id(s[0]),id(s[1])]),side=p=>p[1]>=c.hw+1&&p[1]<=c.hw+11,from={},Q=[];N.forEach((p,i)=>{if(side(p)&&p[0]<=c.s0-2){from[i]=-1;Q.push(i)}});
  while(Q.length){const i=Q.shift();if(side(N[i])&&N[i][0]>=c.s1+2){const r=[];for(let k=i;k!==-1;k=from[k])r.unshift(N[k]);return r}for(const[a,b]of E){const k=a===i?b:b===i?a:null;if(k!=null&&from[k]===undefined){from[k]=i;Q.push(k)}}}return null}
function pathFault(j,c,r){for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;for(let k=0;k<=L;k+=2){const s=a[0]+(b[0]-a[0])*k/L,t=a[1]+(b[1]-a[1])*k/L;
      if(s>c.s0-2.3&&s<c.s1+2.3&&t>c.w.t0-2.3&&t<c.w.t1+2.3)return'goes through the dig';
      if(t<c.hw+2.4&&c.x.mode==='open')return'puts people in a live lane';if(t<c.hw+2.4){const lo=Math.floor((t-2.4)/12),hi=Math.floor((t+2.4)/12);for(let q=lo;q<=hi;q++)if(q<0||(q<c.x.n&&!c.x.blk.includes(q)))return'puts people in a live lane'}
      const p=xy(c.d,s,t);if([...j.bld,...j.trk].some(q=>p[0]>q.x&&p[0]<q.x+q.w&&p[1]>q.y&&p[1]<q.y+q.h))return'runs into something solid'}}return''}
/* ----- the book's plan gets these too, only on jobs that have them ----- */
function solveMore(j,A,objs){
  if(j.night)for(const o of objs.filter(o=>o.k==='flag')){const d=Object.keys(A.dirs).filter(d=>{const p=st(d,o.p),t=p[1]-A.dirs[d].hw;return A.dirs[d].flag&&t>4&&t<8&&p[0]<0+Math.max(0,A.dirs[d].s0)}).sort((a,b)=>Math.abs(st(a,o.p)[1]-A.dirs[a].hw-6)-Math.abs(st(b,o.p)[1]-A.dirs[b].hw-6))[0];if(!d)continue;const p=st(d,o.p),x=A.dirs[d];
    for(const k of[-12,-15,-18,12,15,18]){const q=xy(d,p[0]+k,x.hw+8);if(k>0&&x.half!=null&&Math.abs(p[0]+k)<x.half)continue;if(!things(j).some(r=>q[0]>r.x-2&&q[0]<r.x+r.w+2&&q[1]>r.y-2&&q[1]<r.y+r.h+2)||k===18){objs.push({k:'tower',p:q});break}}}
  if(j.ped)for(const c of closures(j)){if(c.cw){for(const m of[-1,1])objs.push({k:'bar',p:xy(c.d,-c.h-5.2,m*(c.hw+4))});continue}
    for(const m of[-1,1])if(endOpen(c,m)){const e=m<0?c.s0:c.s1;objs.push({k:'bar',p:xy(c.d,e+4*m,c.hw+6)},{k:'sign',t:'swc',p:xy(c.d,Math.abs(keep(c,e+16*m)-e)<5?e+5*m:keep(c,e+16*m),c.hw+11)})}
    const r=wayAround(j,c);if(r)for(let i=1;i<4;i++)objs.push({k:'path',a:xy(c.d,...r.pts[i-1]),b:xy(c.d,...r.pts[i])})}}
function gradeMore(j,A,pl,add,posts){const tw=pl.objs.filter(o=>o.k==='tower');
  if(j.night)for(const d in A.dirs){const x=A.dirs[d];if(!x.flag)continue;const f=posts[d],nm=DIR[d].name;if(!f){add(8,0,nm+' has no lit flagger station. At night it needs its own light.');continue}
    const T=tw.map(o=>st(d,o.p)).filter(p=>Math.hypot(p[0]-f[0],p[1]-f[1])<=20),g=T.find(p=>p[1]>=x.hw+4.5&&p[1]<=x.hw+10.5);
    add(8,g?8:T.length?4:0,nm+' flagger '+(g?'is lit up.':T.length?'has a light, but it belongs on the same shoulder, 5 to 10 feet off the lane.':'is standing in the dark. Put a light tower within 20 feet.'))}
  if(j.ped)for(const c of closures(j)){const nm=DIR[c.d].name,O=k=>pl.objs.filter(o=>o.k===k).map(o=>st(c.d,o.p)),B=O('bar');
    if(c.cw){for(const m of[-1,1]){const ok=B.some(p=>Math.abs(p[0]+c.h+5.2)<9&&p[1]*m>=c.hw-1&&p[1]*m<=c.hw+12);add(3,ok?3:0,'The '+nm.toLowerCase()+' crosswalk '+(ok?'is blocked off at this end.':'is dug up and one end is wide open. Barricade it.'))}continue}
    const S=pl.objs.filter(o=>o.k==='sign'&&o.t==='swc').map(o=>st(c.d,o.p));
    for(const[m,e]of[[-1,c.s0],[1,c.s1]]){if(!endOpen(c,m))continue;const w=m<0?'near':'far',b=B.some(p=>p[1]>=c.hw+1&&p[1]<=c.hw+11&&(p[0]-e)*m>=-1&&(p[0]-e)*m<=30),s=S.some(p=>p[1]>=c.hw&&p[1]<=c.hw+30&&(p[0]-e)*m>=-1&&(p[0]-e)*m<=60);
      add(4,b?4:0,'The '+w+' end of the '+nm.toLowerCase()+' sidewalk '+(b?'is barricaded.':'is open. Put a barricade all the way across it.'));add(3,s?3:0,'"Sidewalk closed" sign '+(s?'is up':'is missing')+' at the '+w+' end, '+nm.toLowerCase()+' side.')}
    if(wayAround(j,c)){const r=walkPath(c,pl),f=r&&pathFault(j,c,r);add(14,!r?0:f?4:14,!r?'People on foot have no way around. Lay a walking path from sidewalk to sidewalk.':f?'The walking path '+f+'.':'People on foot have their own way around.',!!r&&f==='puts people in a live lane')}}
  if(j.em){let bad='';for(const o of pl.objs){const P=o.p?[o.p]:o.k==='path'?[]:conesOf(o);for(const p of P)for(const d in A.dirs){const x=A.dirs[d],t=st(d,p)[1],i=Math.floor(t/12);if(t>0&&i<x.n&&!x.blk.includes(i)&&t-12*i>1&&t-12*i<11)bad=d}}
    add(8,bad?0:8,bad?'A fire truck cannot get through. Something is sitting in the open '+DIR[bad].name.toLowerCase()+' lane.':'A fire truck has a clear 10 foot lane. That one is a house rule, not the book.')}}
/* ----- night: every color goes through here ----- */
let night=false,NT=0;const GLOW=new Set(['#ff4d4d','#ffd23f','#4cd964','#ff2020','#fff3c4','#ff3b3b','#3b7bff','#fffbe0','#ffe9a8']),tc=new Map();
function tint(c){if(!NT||typeof c!=='string'||GLOW.has(c))return c;const L=Math.round(Math.min(1,NT)*20)/20,k=c+L;let v=tc.get(k);if(v)return v;let m=c.match(/^#(..)(..)(..)$/),a=1,r;if(m)r=m.slice(1).map(h=>parseInt(h,16));else if(m=c.match(/^#(.)(.)(.)$/))r=m.slice(1).map(h=>parseInt(h+h,16));else if(m=c.match(/^rgba?\(([^)]+)\)$/)){const q=m[1].split(',').map(Number);r=q;a=q[3]==null?1:q[3]}else return c;
  v='rgba('+Math.round(r[0]*L*(.72+.28*L))+','+Math.round(r[1]*L*(.8+.2*L))+','+Math.round(Math.min(255,r[2]*L*(1.12-.12*L)+8*(1-L)))+','+a+')';if(tc.size>4000)tc.clear();tc.set(k,v);return v}
for(const k of['fillStyle','strokeStyle']){const D=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,k);Object.defineProperty(g,k,{configurable:true,get(){return D.get.call(g)},set(v){D.set.call(g,NT?tint(v):v)}})}
function litAt(x,y){let L=.27;const S=scene(job);if(on.lights)for(const l of S.lights){const d=Math.abs(l.q[0]-x)+Math.abs(l.q[1]-y);if(d<62)L+=.5*(1-d/62)}
  for(const o of plan.objs)if(o.k==='tower'){const d=Math.hypot(o.p[0]-x,o.p[1]-y);if(d<48)L+=.9*(1-d/48)}
  if(cam&&cam.k==='car'){const c=C3,z=(x-c.x)*c.f[0]+(y-c.y)*c.f[1],l=Math.abs((x-c.x)*c.r[0]+(y-c.y)*c.r[1]);if(z>0&&l<9+z*.3)L+=.8*Math.exp(-z/170)}return Math.min(1,L)}
/* darkness on the paper, with holes where the light falls */
let dk=null;function dark2(){const k=3,w=Math.ceil(W/k),h=Math.ceil(H/k);if(!dk)dk=document.createElement('canvas');if(dk.width!==w||dk.height!==h){dk.width=w;dk.height=h}const q=dk.getContext('2d');q.globalCompositeOperation='source-over';q.clearRect(0,0,w,h);q.fillStyle='rgba(9,16,42,.74)';q.fillRect(0,0,w,h);q.globalCompositeOperation='destination-out';
  const hole=(p,r,a)=>{const s=toS(p),R0=r*view.z;if(R0<2||s[0]<-R0||s[1]<-R0||s[0]>W+R0||s[1]>H+R0)return;const G=q.createRadialGradient(s[0]/k,s[1]/k,0,s[0]/k,s[1]/k,R0/k);G.addColorStop(0,'rgba(0,0,0,'+a+')');G.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=G;q.beginPath();q.arc(s[0]/k,s[1]/k,R0/k,0,7);q.fill()};
  if(on.lights)for(const l of scene(job).lights)hole(l.q,52,.62);for(const o of plan.objs)if(o.k==='tower')hole(o.p,42,1);
  if(sim)for(const c of sim.cars){const a=toS(xy(c.d,c.s,c.t));if(a[0]<-200||a[1]<-200||a[0]>W+200||a[1]>H+200)continue;const b=toS(xy(c.d,c.s+80,c.t-15)),e=toS(xy(c.d,c.s+80,c.t+15)),m=toS(xy(c.d,c.s+80,c.t));const G=q.createLinearGradient(a[0]/k,a[1]/k,m[0]/k,m[1]/k);G.addColorStop(0,'rgba(0,0,0,.8)');G.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=G;q.beginPath();q.moveTo(a[0]/k,a[1]/k);q.lineTo(b[0]/k,b[1]/k);q.lineTo(e[0]/k,e[1]/k);q.fill()}
  g.drawImage(dk,0,0,W,H);
  if(sim)for(const c of sim.cars)for(const t of[-2.3,2.3]){const a=toS(xy(c.d,c.s-1,c.t+t)),b=toS(xy(c.d,c.s-c.len+1,c.t+t)),r=Math.max(1,.6*view.z);if(a[0]<-9||a[1]<-9||a[0]>W+9||a[1]>H+9)continue;g.fillStyle='#fff3c4';g.beginPath();g.arc(a[0],a[1],r,0,7);g.fill();g.fillStyle='#ff2020';g.beginPath();g.arc(b[0],b[1],r,0,7);g.fill()}}
/* ----- emergency vehicles ----- */
const EM={fire:['Fire truck',34,'#cf2a27'],amb:['Ambulance',23,'#f7f4ea'],cop:['Police car',17,'#26314a']};
let emNews='',folk=true,emRandom=true;
/* stretches where the center line is not usable, in this direction's own feet */
const spans=d=>{const p=sim.P[d],o=sim.P[DIR[d].opp],r=[];if(p.mb<Infinity)r.push([p.mb-250,p.x.s1+90]);if(o.mb<Infinity)r.push([-o.x.s1-90,-o.mb+90]);return r};
const tight=(d,s)=>spans(d).some(r=>s>r[0]&&s<r[1]);
const lined=(d,s)=>{const Z=sim.Z;return!!Z&&Z.stop[d]!=null&&s<=Z.stop[d]+1&&s>Z.stop[d]-1200};
const emFree=c=>!tight(c.d,c.s)||lined(c.d,c.s);
function sendEm(k,quiet){if(!sim){simStart('light')}if(sim.em){if(!quiet)say('One is already on the way.');return false}const D=Object.keys(sim.P),hot=D.filter(d=>sim.P[d].mb<Infinity&&(sim.P[d].open.length||sim.P[d].shift)),d=(hot.length?hot:D)[Math.floor(Math.random()*(hot.length||D.length))],p=sim.P[d];
  for(let s=-Math.min(p.sp,Math.max(1000,-Math.min(p.mb,0)+500));s>-p.sp-900;s-=25){if(sim.cars.some(c=>c.d===d?Math.abs(c.s-s)<75:c.d===DIR[d].opp&&Math.abs(-c.s-s)<75))continue;add(p,0,s);const c=sim.cars[sim.cars.length-1];Object.assign(c,{em:k,len:EM[k][1],col:EM[k][2],t:0,v0:Math.min(80,p.x.v*MPH*1.25),born:sim.t,sat:0,s00:s});c.v=c.v0*.8;sim.em=c;if(!quiet)say(EM[k][0]+' coming, '+DIR[d].name.toLowerCase()+'.');return true}return false}
function emDone(c){const T=Math.round(sim.t-c.born),free=(900-c.s00)/c.v0,late=Math.max(0,Math.round(sim.t-c.born-free));emNews=EM[c.em][0]+' got through in '+T+' seconds, '+(late<5?'with nothing in its way.':late+' slower than an empty road.')+(c.sat>3?' It sat still for '+Math.round(c.sat)+'.':'');sim.em=null;sim.nextEm=sim.t+70+Math.random()*90;if(!open_)say(emNews)}
/* cars ahead of a siren hug the right and stop, unless that would plug the work zone */
function yields(c){const e=sim.em;if(!e||c===e)return false;const p=sim.P[c.d],x=p.x,Z=sim.Z;let gap;if(c.d===e.d)gap=c.s-e.s;else if(c.d===DIR[e.d].opp)gap=-c.s-e.s;else return false;
  if(c.d!==e.d&&gap<260&&gap>-e.len-c.len-8&&!(Z&&Z.stop[c.d]!=null&&c.s>Z.stop[c.d]+1&&c.s-c.len<Z.exit[c.d])&&!sim.A.dirs[c.d].blk.length)return true;
  if(gap<(c.d===e.d?-e.len-8:-e.len-c.len-8)||gap>(c.d===e.d?420:650))return false;const at=c.d===e.d?c.s-c.len:-c.s;if(spans(e.d).some(r=>e.s<r[1]&&at>r[0]&&(c.d===e.d?at<r[1]+170||e.s<r[0]:!lined(c.d,c.s)||e.s<r[0]-60)))if(!(c.d===e.d&&lined(c.d,c.s)))return false;if(tight(c.d,c.s)&&!lined(c.d,c.s))return false;if(x.half!=null&&c.s>-x.half-4&&c.s-c.len<x.half+2)return false;if(Z&&Z.stop[c.d]!=null&&c.s>Z.stop[c.d]+1&&c.s-c.len<Z.exit[c.d])return false;return true}
/* ----- walkers ----- */
const SHIRT=['#c2410c','#2563a8','#7a3fa0','#2f7d4f','#a8325a','#5b6780','#b58900'];
function newWalker(any){const S=sim,D=Object.keys(S.P),d=D[Math.floor(Math.random()*D.length)],x=S.P[d].x,hw=x.hw,L=430,t0=hw+4.6+Math.random()*2.8,back=Math.random()<.5,P=[[-L,t0]];
  const ev=S.shutS.filter(c=>c.d===d&&!c.cw).map(c=>({s:c.s0,c}));if(x.half!=null)ev.push({s:-x.half+10,x:1});ev.sort((a,b)=>a.s-b.s);
  for(const e of ev){if(e.x){const h=x.half-10;P.push([-h-3.5,t0],[h+3.5,t0,1])}
    else{const c=e.c,r=walkPath(c,plan);if(r)P.push(...r.map(q=>[q[0],q[1]]));else{const t=c.w.t0-3.2;P.push([c.s0-9,t0],[c.s0-3,t,2],[c.s1+3,t,2],[c.s1+9,t0,2])}}}
  P.push([L,t0]);let Q=P;if(back){Q=P.slice().reverse().map((q,i,a)=>[q[0],q[1],i?a[i-1][2]:undefined])}
  const w={d,Q,i:1,s:Q[0][0],t:Q[0][1],v:3.6+Math.random()*1.3,col:SHIRT[Math.floor(Math.random()*7)],wait:0,n:Math.random()*6};
  if(any){const j=Math.floor(Math.random()*(Q.length-1));if(Q[j+1][2])return;const k=Math.random();w.i=j+1;w.s=Q[j][0]+(Q[j+1][0]-Q[j][0])*k;w.t=Q[j][1]+(Q[j+1][1]-Q[j][1])*k}
  const p=xy(d,w.s,w.t);w.x=p[0];w.y=p[1];S.walk.push(w)}
function mayCross(w,by){const S=sim,e=DIR[w.d].road==='ew'?['N','S']:['E','W'];if(S.em&&S.em.s>-900&&S.em.s<300)return false;const k=sigK(w.d);if(k!=null&&!(k<9))return false;
  return!e.some(d=>{const at=st(d,[w.x,w.y])[0];return by[d].some(c=>{const q=at-5-c.s;return q<0?c.s-c.len<at+5:c.v>1&&q<c.v*c.v/9+30})})}
function stepFolk(dt,by){const S=sim;S.nextW-=dt;if(folk&&on.walk&&S.nextW<0&&S.walk.length<18){newWalker();S.nextW=3+Math.random()*4}
  S.walk=S.walk.filter(w=>{const q=w.Q[w.i];if(!q)return false;w.go=q[2];const st0=Math.hypot(q[0]-w.s,q[1]-w.t);if(q[2]===1&&!w.on){if(!mayCross(w,by)){w.wait+=dt;w.still=1;return true}w.on=1}
    if(q[2]===2&&!w.cut){const hw=S.P[w.d].x.hw;if(q[1]<hw&&by[w.d].concat(by[DIR[w.d].opp]).some(c=>{const cs=c.d===w.d?c.s:-c.s+c.len;return c.v>1&&Math.abs((c.d===w.d?c.t:-c.t)-q[1])<9&&w.s-cs>-25&&w.s-cs<c.v*c.v/9+30})){w.still=1;return true}w.cut=1;S.cut++}
    w.still=0;const m=w.v*dt;w.n+=dt*w.v*1.6;if(st0<=m){w.s=q[0];w.t=q[1];w.i++;w.on=0;w.go=0}else{w.s+=(q[0]-w.s)/st0*m;w.t+=(q[1]-w.t)/st0*m}const p=xy(w.d,w.s,w.t);w.dx=p[0]-w.x;w.dy=p[1]-w.y;w.x=p[0];w.y=p[1];return true})}
/* how far this car has before somebody on foot */
function footAhead(c){let b=null;for(const w of sim.walk){const p=st(c.d,[w.x,w.y]),hw=sim.P[c.d].x.hw;if(p[1]<-hw-1||p[1]>hw+1)continue;const q=p[0]-7-c.s;if(q<-3||q>500)continue;const cross=w.on&&DIR[w.d].road!==DIR[c.d].road;
    if(cross){const m=st(c.d,[w.x+w.dx,w.y+w.dy])[1]-p[1];if(m*(p[1]-c.t)>0&&Math.abs(p[1]-c.t)>6.5)continue}else if(Math.abs(p[1]-c.t)>6)continue;
    if(q<c.v*c.v/48-2)continue;if(b==null||q<b)b=q}return b}
/* ----- drawing the new things on paper ----- */
function objMore(o,col){const v=view.z;
  if(o.k==='path'){g.save();g.lineCap='round';g.strokeStyle=col?'rgba(28,100,184,.45)':'rgba(47,125,79,.5)';g.lineWidth=Math.max(3,5*v);ln(o.a,o.b);g.strokeStyle=col||'#1f6b40';g.lineWidth=1.4;g.setLineDash([5,4]);ln(o.a,o.b);g.restore();return true}
  if(o.k==='tower'){const s=toS(o.p),r=Math.max(8,2*v);g.strokeStyle=col||INK;g.lineWidth=1.6;g.fillStyle=col?'#e4eefb':'#ffe9a8';g.beginPath();g.arc(s[0],s[1],r*.55,0,7);g.fill();g.stroke();g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4;g.moveTo(s[0]+r*.75*Math.cos(a),s[1]+r*.75*Math.sin(a));g.lineTo(s[0]+r*1.1*Math.cos(a),s[1]+r*1.1*Math.sin(a))}g.stroke();return true}
  if(o.k==='bar'){const s=toS(o.p),d=dirAt(o.p)||'E',u=DIR[d].r,L=Math.max(9,3.6*v),w=Math.max(4,1.2*v);g.save();g.translate(s[0],s[1]);g.rotate(Math.atan2(u[1],u[0]));g.fillStyle=col?'#e4eefb':'#fff';g.fillRect(-L,-w/2,2*L,w);g.fillStyle=col||CONE;for(let i=0;i<4;i++)g.fillRect(-L+i*L/2,-w/2,L/4,w);g.strokeStyle=col||INK;g.lineWidth=1;g.strokeRect(-L,-w/2,2*L,w);g.restore();return true}
  if(o.k==='sign'&&o.t==='swc'){const s=toS(o.p),r=Math.max(12,3*v);g.fillStyle=col?'#e4eefb':'#fff';g.strokeStyle=col||INK;g.lineWidth=1.5;g.beginPath();g.rect(s[0]-r*.95,s[1]-r*.65,r*1.9,r*1.3);g.fill();g.stroke();g.fillStyle=col||INK;g.font='700 '+r*.62+'px Verdana,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SW',s[0],s[1]);g.beginPath();g.moveTo(s[0]-r*.8,s[1]+r*.5);g.lineTo(s[0]+r*.8,s[1]-r*.5);g.stroke();return true}return false}
const flash=()=>sim?Math.floor(sim.t*2.4)%2:0;
function lifeOn(){if(!sim)return;for(const w of sim.walk){const s=toS([w.x,w.y]);if(s[0]<-6||s[1]<-6||s[0]>W+6||s[1]>H+6)continue;const r=Math.max(2.2,1*view.z);g.fillStyle=w.col;g.strokeStyle='#fffef8';g.lineWidth=1;g.beginPath();g.arc(s[0],s[1],r,0,7);g.fill();g.stroke();if(r>4){g.fillStyle='#e8c39e';g.beginPath();g.arc(s[0],s[1],r*.45,0,7);g.fill()}}
  const c=sim.em;if(c){const k=flash(),m=toS(xy(c.d,c.s-c.len*.3,c.t)),r=Math.max(5,2.2*view.z);for(const q of[0,1]){const p=toS(xy(c.d,c.s-c.len*.3,c.t+(q?2.6:-2.6)));g.fillStyle=(k===q)?'#ff3b3b':'#3b7bff';g.beginPath();g.arc(p[0],p[1],r*.55,0,7);g.fill()}g.strokeStyle=k?'#ff3b3b':'#3b7bff';g.lineWidth=2;g.beginPath();g.arc(m[0],m[1],r*2.6,0,7);g.stroke()}}
/* ----- and in the driver's view ----- */
function pool(p,r,a){const N=14,q=[];for(let i=0;i<N;i++)q.push([p[0]+r*Math.cos(i*2*Math.PI/N),p[1]+r*Math.sin(i*2*Math.PI/N),0]);poly(q,a)}
function ground3(){const s=NT;NT=0;const c=C3;if(cam.k==='car'){const L=(z,l)=>[c.x+c.f[0]*z+c.r[0]*l,c.y+c.f[1]*z+c.r[1]*l,0];for(const[z,w,a]of[[60,12,.16],[110,20,.12],[180,30,.08],[260,42,.05]])poly([L(6,-4),L(6,4),L(z,w),L(z,-w)],'rgba(255,243,196,'+a+')')}
  if(on.lights)for(const l of scene(job).lights)if(Math.hypot(l.q[0]-c.x,l.q[1]-c.y)<700){pool(l.q,42,'rgba(255,233,168,.07)');pool(l.q,24,'rgba(255,233,168,.1)')}for(const o of plan.objs)if(o.k==='tower'){pool(o.p,40,'rgba(255,251,224,.16)');pool(o.p,24,'rgba(255,251,224,.24)')}NT=s}
function life3(put,at){
  for(const o of plan.objs){
    if(o.k==='path'){for(const q of[o.a,o.b])put(q[0],q[1],()=>{const a=at(q[0],q[1],3);if(a){g.fillStyle='#2f7d4f';g.fillRect(a[0]-.3*a[2],a[1],.6*a[2],3*a[2])}})}
    else if(o.k==='tower')put(o.p[0],o.p[1],()=>{const a=at(o.p[0],o.p[1],0),b=at(o.p[0],o.p[1],18);if(!a||!b)return;wire([...o.p,0],[...o.p,18],'#5b6780',Math.max(1.2,.35*a[2]));box3(o.p[0]-2,o.p[1]-2,o.p[0]+2,o.p[1]+2,.5,3.4,'#e3c567','#e3c567',1);for(const x of[-1.5,-.5,.5,1.5]){g.fillStyle=night?'#fffbe0':'#cfd6e2';g.fillRect(b[0]+x*1.1*b[2]-.5*b[2],b[1]-.6*b[2],b[2],1.1*b[2])}if(night&&b[2]>.4){const s=NT;NT=0;const G=g.createRadialGradient(b[0],b[1],0,b[0],b[1],9*b[2]);G.addColorStop(0,'rgba(255,251,224,.55)');G.addColorStop(1,'rgba(255,251,224,0)');g.fillStyle=G;g.beginPath();g.arc(b[0],b[1],9*b[2],0,7);g.fill();NT=s}});
    else if(o.k==='bar'){const u=DIR[dirAt(o.p)||'E'].r;put(o.p[0],o.p[1],()=>{for(const h of[.3,2.2])for(let i=0;i<6;i++){const f=k=>[o.p[0]+u[0]*(k-3),o.p[1]+u[1]*(k-3)];poly([[...f(i),h],[...f(i+1),h],[...f(i+1),h+.9],[...f(i),h+.9]],i%2?'#ffffff':CONE,INK,.6)}},4,1)}
    else if(o.k==='sign'&&o.t==='swc')put(o.p[0],o.p[1],()=>{const a=at(o.p[0],o.p[1],0),m=at(o.p[0],o.p[1],5);if(!a||!m)return;const r=1.7*m[2];wire([...o.p,0],[...o.p,5],INK,Math.max(1,.2*a[2]));g.fillStyle='#ffffff';g.strokeStyle=INK;g.lineWidth=1.2;g.fillRect(m[0]-r,m[1]-r*.7,2*r,r*1.4);g.strokeRect(m[0]-r,m[1]-r*.7,2*r,r*1.4);if(r>12){txt('SIDEWALK',m[0],m[1]-r*.24,r*.31,INK);txt('CLOSED',m[0],m[1]+r*.24,r*.31,INK)}},0,1)}
  if(sim)for(const w of sim.walk)put(w.x,w.y,()=>{const a=at(w.x,w.y,0);if(!a)return;const k=a[2],x=a[0],y=a[1],q=w.still?0:Math.sin(w.n)*.6*k;g.strokeStyle='#37445e';g.lineWidth=Math.max(1,.42*k);g.beginPath();g.moveTo(x-q,y);g.lineTo(x,y-2.7*k);g.lineTo(x+q,y);g.stroke();g.fillStyle=w.col;g.fillRect(x-.65*k,y-4.8*k,1.3*k,2.3*k);g.fillStyle='#e8c39e';g.beginPath();g.arc(x,y-5.3*k,.45*k,0,7);g.fill()})}
/* light bars, headlights and boxy bodies */
function rig3(q,at){const top=q.em==='cop'?5.3:q.em==='amb'?9.4:10.6,k=flash();for(const m of[-1,1]){const p=xy(q.d,q.s-(q.em==='cop'?q.len*.5:3),q.t+m*2),a=at(p[0],p[1],top);if(!a)continue;g.fillStyle=(k?m>0:m<0)?'#ff3b3b':'#3b7bff';g.fillRect(a[0]-1.3*a[2],a[1]-.5*a[2],2.6*a[2],a[2]);const s=NT;NT=0;const R1=(night?14:6)*a[2],G=g.createRadialGradient(a[0],a[1],0,a[0],a[1],R1);G.addColorStop(0,(k?m>0:m<0)?'rgba(255,59,59,.5)':'rgba(59,123,255,.5)');G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.beginPath();g.arc(a[0],a[1],R1,0,7);g.fill();NT=s}}
function head3(q,at){for(const k of[-2.3,2.3]){const z=xy(q.d,q.s+.1,q.t+k),a=at(z[0],z[1],2.3);if(!a)continue;g.fillStyle='#fff3c4';g.beginPath();g.arc(a[0],a[1],Math.max(1,.45*a[2]),0,7);g.fill();const s=NT;NT=0;const r=3.2*a[2],G=g.createRadialGradient(a[0],a[1],0,a[0],a[1],r);G.addColorStop(0,'rgba(255,243,196,.55)');G.addColorStop(1,'rgba(255,243,196,0)');g.fillStyle=G;g.beginPath();g.arc(a[0],a[1],r,0,7);g.fill();NT=s}}
