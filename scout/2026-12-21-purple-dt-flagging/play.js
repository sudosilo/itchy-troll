"use strict";
/* ---------- SNAPPING ---------- */
function snap(p){const r5=v=>Math.round(v/5)*5,edge=(v,hw)=>{const k=Math.max(-hw,Math.min(hw,Math.round(v/12)*12));return Math.abs(v-k)<=6.01?k:Math.round(v)};
  const ew=job.ew.n*LW,ns=job.ns?job.ns.n*LW:0,onE=Math.abs(p[1])<=ew+8,onN=job.ns&&Math.abs(p[0])<=ns+8;
  if(onE&&(!onN||Math.abs(p[0])/ns>=Math.abs(p[1])/ew))return[r5(p[0]),edge(p[1],ew)];if(onN)return[edge(p[0],ns),r5(p[1])];return[r5(p[0]),r5(p[1])]}
const px=(a,b)=>{const p=toS(a);return Math.hypot(p[0]-b[0],p[1]-b[1])};
function segD(o,s){const a=toS(o.a),b=toS(o.b),dx=b[0]-a[0],dy=b[1]-a[1],k=Math.max(0,Math.min(1,((s[0]-a[0])*dx+(s[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a[0]+k*dx-s[0],a[1]+k*dy-s[1])}
function pick(s,lim){let b=null,bd=lim;plan.objs.forEach((o,i)=>{const d=o.p?px(o.p,s):segD(o,s);if(d<=bd){bd=d;b=i}});return b}
/* ---------- TOUCH ---------- */
const ptr=new Map();let pinch=null;
const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}ptr.set(e.pointerId,at(e));
  if(ptr.size===2){if(drag&&drag.undo)hist.pop();if(drag&&drag.back){plan=drag.back}drag=null;const q=[...ptr.values()];pinch={d:Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),m:[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2]};draw();return}
  if(ptr.size>2)return;const s=at(e),p=toW(...s);
  if(cam){drag={kind:'look',s,l:look};return}
  if(tool==='move'){const i=pick(s,16);if(i!=null){const o=plan.objs[i];let part='all';if(o.a){const da=px(o.a,s),db=px(o.b,s);if(Math.min(da,db)<22)part=da<db?'a':'b'}drag={kind:'obj',i,part,s,p0:p,orig:clone(o),back:clone(plan)}}else drag={kind:'pan',s,v:{...view}}}
  else if(tool==='taper'||tool==='line'){const q=snap(p);drag={kind:'run',obj:{k:tool,a:q,b:q},lens:1,pt:p}}
  else if(tool==='path'){const q=p.map(Math.round);drag={kind:'run',obj:{k:'path',a:q,b:q},lens:1,pt:p}}
  else if(tool==='util'||tool==='wires'){const q=p.map(Math.round);drag={kind:'util',obj:{k:'util',c:tool==='wires'?'#5a4632':UTIL[utilType][1],a:q,b:q}}}
  else if(tool==='ruler'){ruler=null;drag={kind:'rule',rule:{a:p,b:p}}}
  else if(['dig','bld'].includes(tool)){const q=p.map(Math.round);drag={kind:'rect',from:q,rect:R(q[0],q[1],0,0),lens:1,pt:p}}
  else drag={kind:'tap',s};draw()});
cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,at(e));
  if(pinch&&cam){return}if(pinch&&ptr.size>=2){const q=[...ptr.values()],d=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),m=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2],w=toW(...pinch.m);view.z=Math.max(.05,Math.min(14,view.z*d/(pinch.d||1)));view.x=w[0]-(m[0]-W/2)/view.z;view.y=w[1]-(m[1]-H/2)/view.z;pinch={d,m};draw();return}
  if(!drag)return;const s=at(e);if(drag.kind==='look'){look=drag.l-(s[0]-drag.s[0])/C3.F*(cam&&cam.k==='drone'?-1.6:1);draw();return}
  const p=toW(...s);drag.pt=p;
  if(drag.kind==='pan'){view.x=drag.v.x-(s[0]-drag.s[0])/view.z;view.y=drag.v.y-(s[1]-drag.s[1])/view.z}
  else if(drag.kind==='run')drag.obj.b=drag.obj.k==='path'?p.map(Math.round):snap(p);
  else if(drag.kind==='util'){const q=p.map(Math.round),a=drag.obj.a;if(Math.abs(q[0]-a[0])<8)q[0]=a[0];if(Math.abs(q[1]-a[1])<8)q[1]=a[1];drag.obj.b=q}
  else if(drag.kind==='rule')drag.rule.b=p;
  else if(drag.kind==='rect'){const q=p.map(Math.round),f=drag.from;drag.rect=R(Math.min(q[0],f[0]),Math.min(q[1],f[1]),Math.abs(q[0]-f[0]),Math.abs(q[1]-f[1]))}
  else if(drag.kind==='obj'&&(drag.moved||Math.hypot(s[0]-drag.s[0],s[1]-drag.s[1])>5)){if(!drag.moved){drag.moved=1;drag.undo=1;hist.push(clone({job,plan:drag.back}))}
    const o=plan.objs[drag.i],dx=p[0]-drag.p0[0],dy=p[1]-drag.p0[1],mv=a=>[Math.round(a[0]+dx),Math.round(a[1]+dy)];if(o.p)o.p=mv(drag.orig.p);else if(drag.part==='all'){const na=snap(mv(drag.orig.a));o.b=[na[0]+drag.orig.b[0]-drag.orig.a[0],na[1]+drag.orig.b[1]-drag.orig.a[1]];o.a=na}else{o[drag.part]=snap(p);drag.lens=1}}
  draw()});
function up(e){if(!ptr.has(e.pointerId))return;const s=at(e);ptr.delete(e.pointerId);if(pinch){if(ptr.size<2)pinch=null;return}const d=drag;drag=null;if(!d)return;
  if(e.type==='pointercancel'){if(d.back)plan=d.back;if(d.undo)hist.pop();draw();return}
  if(d.kind==='look')return;const p=toW(...s);
  if((d.kind==='pan'||d.kind==='obj'&&!d.moved)&&Math.hypot(s[0]-d.s[0],s[1]-d.s[1])<7)tell(s);
  if(d.kind==='util'){const o=d.obj;if(Math.hypot(o.a[0]-o.b[0],o.a[1]-o.b[1])>=20){snapNow();const A=job.add;tool==='wires'?A.power.push({a:o.a,b:o.b}):A.util.push({k:utilType,a:o.a,b:o.b});changed()}else say('Drag to run the line.')}
  else if(d.kind==='run'){const o=d.obj;if(Math.hypot(o.a[0]-o.b[0],o.a[1]-o.b[1])>=(o.k==='path'?4:10)){if(o.k==='path')for(const k of['a','b'])for(const q of plan.objs)if(q.k==='path')for(const e of[q.a,q.b])if(Math.hypot(e[0]-o[k][0],e[1]-o[k][1])<=6)o[k]=e.slice();snapNow();plan.objs.push(o);changed()}else say('Drag to lay cones. Start where the line begins, let go where it ends.')}
  else if(d.kind==='rule')ruler=d.rule;
  else if(d.kind==='rect'){if(d.rect.w>=4&&d.rect.h>=4){snapNow();if(tool==='dig'){job.work=d.rect;job.hole=0}else job.bld.push(d.rect);changed()}else say('Drag from one corner to the other.')}
  else if(d.kind==='obj'&&d.moved)changed();
  else if(d.kind==='tap'){const q=p.map(Math.round);
    if(tool==='sign'){snapNow();plan.objs.push({k:'sign',t:signType,p:q});changed()}
    else if(['flag','tower','bar'].includes(tool)){snapNow();plan.objs.push({k:tool,p:q});changed()}
    else if(tool==='tree'){snapNow();job.add.trees.push([q[0],q[1],9]);changed()}
    else if(tool==='trk'){snapNow();const ns=job.ns&&Math.abs(p[1])>Math.abs(p[0]);job.trk.push(ns?R(q[0]-4,q[1]-12,8,25):R(q[0]-12,q[1]-4,25,8));changed()}
    else if(tool==='erase'){const i=pick(s,22);if(i!=null){snapNow();plan.objs.splice(i,1);changed()}
      else if(mode==='craft'){const inR=r=>p[0]>=r.x&&p[0]<=r.x+r.w&&p[1]>=r.y&&p[1]<=r.y+r.h;for(const k of['trk','bld']){const j=job[k].findIndex(inR);if(j>=0){snapNow();job[k].splice(j,1);changed();return}}const A=job.add,lim=16;let hit=null;A.trees.forEach((t,i)=>{if(px(t,s)<Math.max(lim,t[2]*view.z))hit=['trees',i]});for(const k of['util','power'])A[k].forEach((u,i)=>{if(segD(u,s)<lim)hit=[k,i]});if(hit){snapNow();A[hit[0]].splice(hit[1],1);changed()}else say('Nothing you added is there. Scenery the game put in can be hidden in Layers.')}}}
  draw()}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
const zoomAt=(k,x,y)=>{if(cam){if(cam.k==='drone')cam.z=Math.max(.4,Math.min(5,(cam.z||1)/k));draw();return}const w=toW(x,y);view.z=Math.max(.05,Math.min(14,view.z*k));view.x=w[0]-(x-W/2)/view.z;view.y=w[1]-(y-H/2)/view.z;draw()};
cv.addEventListener('wheel',e=>{e.preventDefault();const s=at(e);zoomAt(e.deltaY<0?1.15:1/1.15,...s)},{passive:false});
$('zi').onclick=()=>zoomAt(1.4,W/2,H/2);$('zo').onclick=()=>zoomAt(1/1.4,W/2,H/2);$('fit').onclick=()=>{wide=!wide;wide?whole():close_();draw()};
/* ---------- PURPLE PHONE EDIT: TRAFFIC ----------
   Cars react to the plan that is drawn, not to the book. They only go straight. */
const MPH=1.4667,CARC=['#7fa6d6','#e6b8a2','#b9c99a','#d9d4c5','#9aa4b6','#e3c567','#c78f9b'];
let sim=null,level='off';
const dirAt=p=>{let b=null,m=99;for(const d of job.ns?['E','W','N','S']:['E','W']){const q=st(d,p),e=q[1]-job[DIR[d].road].n*LW;if(e>=-1&&e<=30&&e<m){m=e;b=d}}return b};
function simStart(lv){level=lv;if(lv==='off'){sim=null;return}
  const A=analyze(job),P={},S={P,walk:[],shutS:closures(job),cut:0,nextW:1,em:null,nextEm:job.em?18:60+Math.random()*80,cars:[],t:0,Z:null,out:0,hard:0,A,rate:lv==='busy'?4.5:10};
  const runs=plan.objs.filter(o=>o.k==='taper'||o.k==='line');
  for(const d in A.dirs){const x=A.dirs[d],bl=Array(x.n).fill(Infinity);x.blk.forEach(i=>bl[i]=x.s0);
    for(const r of runs){const L=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1])||1;for(let k=0;k<=L;k+=3){const q=st(d,[r.a[0]+(r.b[0]-r.a[0])*k/L,r.a[1]+(r.b[1]-r.a[1])*k/L]),i=Math.floor(q[1]/12);if(i>=0&&i<x.n&&q[1]-12*i>2.5&&q[1]-12*i<9.5)bl[i]=Math.min(bl[i],q[0])}}
    const sg=plan.objs.filter(o=>o.k==='sign'&&o.t!=='end'&&o.t!=='swc'&&dirAt(o.p)===d).map(o=>st(d,o.p)[0]),fl=plan.objs.filter(o=>o.k==='flag'&&dirAt(o.p)===d).map(o=>st(d,o.p)[0]);
    const mb=Math.min(...bl);P[d]={d,x,bl,open:bl.map((b,i)=>i).filter(i=>bl[i]===Infinity),mb,signs:sg.filter(s=>s<mb),fl,next:bl.map(()=>Math.random()*3),sp:Math.min(2600,Math.max(1100,-Math.min(0,...sg)+250))};
    P[d].warn=P[d].signs.length?Math.min(...P[d].signs):mb-130;P[d].told=P[d].signs.length>0||mb<x.s0-40}
  for(const d in P){const p=P[d],o=P[DIR[d].opp];if(p.open.length||p.x.n>1||p.x.mode!=='full'||!o.open.length)continue;p.shift=true;
    const ds=A.near?Object.keys(P):[d,DIR[d].opp];if(!S.Z)S.Z={dirs:ds,stop:{},exit:{},cur:0,go:null,t:0};
    for(const e of S.Z.dirs){const q=P[e],h=q.x.half;let s=e===d||q.shift?q.mb-52:e===DIR[d].opp?q.x.s0-70:Infinity;if(A.near)s=Math.min(s,-h-5);const f=q.fl.filter(v=>v<=s+15&&v>s-320);if(f.length)s=Math.min(s,Math.max(...f));
      S.Z.stop[e]=Math.min(s,S.Z.stop[e]??Infinity);S.Z.exit[e]=Math.max((e===d||e===DIR[d].opp)?q.x.s1+85:-1e9,e===DIR[d].opp?-(p.mb-55)+22:-1e9,A.near?h+18:-1e9,S.Z.exit[e]??-1e9)}}
  if(S.Z)S.rate*=S.Z.dirs.length===4?2.5:1.5;
  sim=S;const gap=lv==='busy'?230:480;for(const d in P){const p=P[d],end=Math.min(p.mb,S.Z&&S.Z.stop[d]!=null?S.Z.stop[d]:Infinity,p.x.half!=null?-p.x.half:Infinity,0)-160;
    for(let i=0;i<p.x.n;i++)for(let s=end-Math.random()*150;s>-p.sp+80;s-=gap*(.6+Math.random()*.8))add(p,i,s)}
  if(folk&&on.walk)for(let i=0;i<9;i++)newWalker(true);
}
let carId=0;
function add(p,i,s){const v=p.x.v*MPH*(.92+Math.random()*.14);sim.cars.push({id:++carId,d:p.d,lane:i,s,t:12*i+6,v:v*.9,v0:v,len:15+Math.random()*4,col:CARC[carId%CARC.length],wait:0,vt:0})}
function sigK(d){if(!sim||sim.Z&&sim.Z.dirs.length===4||plan.off||job.ctl!=='signal')return null;const m=sim.em;if(m&&m.s>-900&&m.s-m.len<sim.P[m.d].x.half)return DIR[d].road===DIR[m.d].road?12:30;return(sim.t%50-(DIR[d].road==='ew'?0:25)+50)%50}
function sig(d){const k=sigK(d);return k==null?null:k<19?'g':k<23.4?'y':'r'}
const inBox=c=>{const h=sim.P[c.d].x.half;return h!=null&&c.s>-h+2&&c.s-c.len<h-2};
function step(dt){const S=sim,P=S.P;S.t+=dt;const by={};for(const d in P)by[d]=[];for(const c of S.cars)by[c.d].push(c);for(const d in by)by[d].sort((a,b)=>b.s-a.s);
  if(S.em){const e=S.em;if(e.v<2)e.sat+=dt;e.jam=e.v<4?(e.jam||0)+dt:0;if(e.jam>25){e.jam=10;const near=o=>o.d===e.d?o.s-o.len-e.s:-o.s-e.s,b=S.cars.filter(o=>o!==e&&(o.d===e.d||o.d===DIR[e.d].opp)&&o.v<4&&near(o)>-30&&near(o)<60&&Math.abs((o.d===e.d?o.t:-o.t)-e.t)<9).sort((a,b)=>near(a)-near(b))[0];if(b&&!(cam&&cam.id===b.id))S.cars=S.cars.filter(o=>o!==b)}}else if(emRandom&&S.t>S.nextEm){S.nextEm=S.t+30;sendEm(['fire','amb','cop'][Math.floor(Math.random()*3)],true);if(S.em&&!open_)say(EM[S.em.em][0]+' coming, '+DIR[S.em.d].name.toLowerCase()+'.')}
  const Z=S.Z,EV=S.em&&Z&&Z.stop[S.em.d]!=null&&S.em.s>Z.stop[S.em.d]-900&&S.em.s-S.em.len<Z.exit[S.em.d]?S.em.d:null;if(Z){Z.t+=dt;const busy=Z.dirs.some(d=>by[d].some(c=>c.s>Z.stop[d]+1&&c.s-c.len<Z.exit[d])),want=d=>by[d].some(c=>c.s<=Z.stop[d]+1&&c.s>Z.stop[d]-220);
    if(EV&&Z.go===EV){}else if(EV&&Z.go){Z.go=null;Z.t=0}else if(EV){if(!busy&&Z.t>.8){Z.cur=Z.dirs.indexOf(EV);Z.go=EV;Z.t=0}}else if(Z.go){const o=Z.dirs.some(d=>d!==Z.go&&want(d));if(o&&(Z.t>16||(Z.t>3&&!want(Z.go)))){Z.go=null;Z.t=0}}
    else if(!busy&&Z.t>1.5)for(let i=1;i<=Z.dirs.length;i++){const k=(Z.cur+i)%Z.dirs.length;if(want(Z.dirs[k])){Z.cur=k;Z.go=Z.dirs[k];Z.t=0;break}}}
  const all4=Z&&Z.dirs.length===4;
  for(const d in P){const p=P[d],x=p.x,L=by[d];
    for(const c of L){let a=0;const vis=[];const lt=c.t;let v0=c.v0;
      const free=c.em&&emFree(c);let lead=null;for(const o of L)if(o!==c&&o.s>c.s&&!(o.em&&!c.em&&o.s-c.s>40&&o.v>c.v)&&(Math.abs(o.t-lt)<7.5||(!free&&!(c.em&&o.pull)&&o.lane===c.lane&&!(o.em&&Math.abs(o.t-lt)>=7.5&&c.pull))||(o.want===c.lane&&o.s-c.s>o.len+c.v*.7+8+Math.max(0,c.v*c.v-o.v*o.v)/13))&&(!lead||o.s<lead.s))lead=o;
      if(lead)vis.push([lead.s-lead.len-c.s,lead.v]);
      if(c.em)for(const o of by[DIR[d].opp]){const os=-o.s;if(os>c.s-4&&Math.abs(-o.t-c.t)<7.4)vis.push([os-c.s-4,0])}
      if(!c.em&&S.em&&S.em.d===DIR[d].opp){const e=S.em,es=-e.s;if(es>c.s-2&&Math.abs(-e.t-c.t)<7.3)vis.push([es-c.s-3,0])}
      c.pull=yields(c);const fa=footAhead(c);if(fa!=null)vis.push([fa+1,0]);
      if(!c.em&&p.signs.length&&c.s>p.warn&&c.s<x.s1+40)v0*=.85;
      if(Z&&Z.stop[d]!=null){if(c.s>Z.stop[d]-5&&c.s<Z.exit[d])v0=Math.min(v0,30);const q=Z.stop[d]-c.s;if(q>-1&&Z.go!==d&&q<(p.told||p.fl.length?700:220))vis.push([q+1,0])}
      const B=p.bl[c.lane];
      if(B<Infinity&&!p.shift&&c.s<B+5){let sa=B-(p.open.length?36:10);if(x.half!=null&&p.open.length&&sa>-x.half-6&&B<x.half+30)sa=-x.half-6;const q=sa-c.s;if(q<(p.told?800:170))vis.push([q,0]);
        if(p.open.length&&c.s>p.warn-60){const to=p.open.reduce((m,i)=>Math.abs(i-c.lane)<Math.abs(m-c.lane)?i:m,p.open[0]);c.want=c.v<12||q<250?to:null;
          const ok=!L.some(o=>o!==c&&o.lane===to&&!(c.v<1&&o.v<1&&o.s<c.s-c.len&&Math.abs(o.t-12*to-6)>5)&&(o.s>=c.s?o.s-o.len-c.s<8+c.v*.35+Math.max(0,c.v*c.v-o.v*o.v)/13:c.s-c.len-o.s<10+Math.max(0,o.v*o.v-c.v*c.v)/13+o.v*.4));if(ok&&!(S.em&&S.em!==c&&S.em.d===d&&Math.abs(S.em.t-12*to-6)<8&&S.em.s>c.s-c.len-12-S.em.v&&S.em.s-S.em.len<c.s+10+c.v)&&(c.v>1||q>-8)){c.lane=to;c.want=null}}}else c.want=null;
      if(x.half!=null&&!all4){const q=-x.half-3-c.s;if(q>-1.5){let hold=false;const g=sig(d);
          if(g)hold=g==='r'?q>c.v*c.v/34:g==='y'&&q>c.v*c.v/12;
          else if(x.half!=null&&DIR[d].road==='ns'){if(c.em)hold=['E','W'].some(e=>by[e].some(o=>o.v>3&&o.s-o.len<P[e].x.half&&(-P[e].x.half-o.s)<Math.max(20,o.v*3)));else if(!c.stp){hold=true;if(q<9&&c.v<1)c.wait+=dt;if(c.wait>1.2)c.stp=1}else hold=['E','W'].some(e=>by[e].some(o=>o.s-o.len<P[e].x.half&&(-P[e].x.half-o.s)<Math.max(20,o.v*5.5)))}
          if(!g&&S.em&&DIR[S.em.d].road!==DIR[d].road&&S.em.s>-700&&S.em.s-S.em.len<P[S.em.d].x.half&&q>c.v*c.v/34)hold=true;
          const cross=DIR[d].road==='ew'?['N','S']:['E','W'];if(!hold&&q<60&&cross.some(e=>by[e].some(inBox)))hold=true;
          if(hold&&q<600)vis.push([q+1,0])}}
      a=6*(1-Math.pow(c.v/v0,4));for(const[g,lv]of vis){const gp=Math.max(.5,g),ss=5+Math.max(0,c.v*1.25+c.v*(c.v-lv)/(2*Math.sqrt(48)));a=Math.min(a,6*(1-Math.pow(c.v/v0,4)-(ss/gp)*(ss/gp)))}
      if(c.pull)a=Math.min(a,c.v>0?-8:0);
      c.a=Math.max(-26,a);if(c.a<-17&&!c.hb){c.hb=1;S.hard++}
      let T=12*c.lane+6;if(p.shift&&c.s>p.mb-50&&c.s-c.len<x.s1+6)T=-6;else if(c.pull||(S.em&&!c.em&&S.em.d===DIR[d].opp&&-S.em.s>c.s-20&&-S.em.s<c.s+420))T=12*c.lane+9.8;else if(free||(c.em&&p.shift&&c.s<p.mb))T=!p.shift&&by[DIR[d].opp].some(o=>o.t<8.6&&-o.s+o.len>c.s-c.len-6&&-o.s<c.s+(c.v+o.v)*2.2+20)&&c.s-c.len<900?6:0;
      if(c.em&&c.T!==T&&Math.abs(T-c.t)>3&&[...L,...by[DIR[d].opp]].some(o=>{if(o===c)return false;const s=o.d===d?o.s:-o.s+o.len,t=o.d===d?o.t:-o.t;return s>c.s-c.len-8&&s-o.len<c.s+10&&Math.abs(t-T)<7.5}))T=c.t;c.T=T}}
  stepFolk(dt,by);
  for(const c of S.cars){c.v=Math.max(0,c.v+c.a*dt);c.s+=c.v*dt;const m=Math.max(c.pull||(c.em&&emFree(c))?3:0,Math.min(9,c.v*(c.v<16?.6:.34)))*dt,q=c.T-c.t;c.vt=Math.abs(q)<.01?0:Math.sign(q);c.t+=Math.max(-m,Math.min(m,q))}
  S.cars=S.cars.filter(c=>{if(c.s>900){S.out++;if(c===S.em)emDone(c);return false}return true});
  for(const d in P){const p=P[d];for(let i=0;i<p.x.n;i++){p.next[i]-=dt;if(p.next[i]<=0){if(!S.cars.some(c=>c.d===d&&c.lane===i&&c.s<-p.sp+110)&&S.cars.length<150)add(p,i,-p.sp);p.next[i]=S.rate*(.5+Math.random())}}}
}
/* ---------- PURPLE PHONE EDIT: DRIVER, FLAGGER, DIG AND DRONE VIEWS ---------- */
let cam=null,look=0,paused=false;
const C3={};
function camSet(){const c=C3;let d=cam.d,p,h=5.4,pt=0;
  if(cam.k==='car'){let q=sim.cars.find(q=>q.id===cam.id);if(!q){pickCar();q=sim.cars.find(q=>q.id===cam.id)}if(!q)return false;cam.car=q;p=xy(d,q.s-(q.em?3:5),q.t-1.3);h=q.em&&q.em!=='cop'?7:4}
  else if(cam.k==='flag'){const o=plan.objs[cam.i];if(!o||o.k!=='flag')return false;p=o.p}
  else if(cam.k==='dig'){const w=job.work;p=[w.x+w.w/2,w.y+w.h/2]}
  else{const w=job.work,z=cam.z||1;p=[w.x+w.w/2-DIR[d].u[0]*170*z,w.y+w.h/2-DIR[d].u[1]*170*z];h=125*z;pt=.6}
  let u=DIR[d].u;let a=Math.atan2(u[1],u[0])+(cam.k==='flag'||cam.k==='dig'?Math.PI:0);
  if(cam.k==='car'&&cam.car.v>2)a+=cam.car.vt*Math.min(.09,4/cam.car.v);a+=look;
  if(cam.k==='drone'){const w=job.work,z=cam.z||1;p=[w.x+w.w/2-Math.cos(a)*170*z,w.y+w.h/2-Math.sin(a)*170*z]}
  Object.assign(c,{x:p[0],y:p[1],h,f:[Math.cos(a),Math.sin(a)],r:[-Math.sin(a),Math.cos(a)],cp:Math.cos(pt),sp:Math.sin(pt),F:.62*Math.max(W,Math.min(H,W*1.7))});return true}
function pickCar(){const q=sim.cars.filter(c=>c.d===cam.d&&c.id!==cam.id&&!c.em),p=sim.P[cam.d];const pool=q.filter(c=>c.s<Math.min(p.mb,0)-350);const from=(pool.length?pool:q).sort((a,b)=>b.s-a.s);let c=from.find(c=>p.bl[c.lane]<Infinity)||from[0];if(!c){add(p,0,-p.sp);c=sim.cars[sim.cars.length-1]}cam.id=c.id}
const v3=(x,y,h)=>{const c=C3,dx=x-c.x,dy=y-c.y,z1=dx*c.f[0]+dy*c.f[1],l=dx*c.r[0]+dy*c.r[1],u=h-c.h;return[l,z1*c.sp+u*c.cp,z1*c.cp-u*c.sp]};
const sc=v=>[W/2+C3.F*v[0]/v[2],H*.47-C3.F*v[1]/v[2]];
function clip(P){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],A=a[2]>=1,B=b[2]>=1;if(A)o.push(a);if(A!==B){const k=(1-a[2])/(b[2]-a[2]);o.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,1])}}return o}
function poly(pts,fill,stroke,lw){const P=clip(pts.map(p=>v3(...p)));if(P.length<3)return;g.beginPath();P.forEach((v,i)=>{const s=sc(v);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1])});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1.2;g.stroke()}}
function wire(a,b,col,lw){let A=v3(...a),B=v3(...b);if(A[2]<1&&B[2]<1)return;if(A[2]<1||B[2]<1){const k=(1-A[2])/(B[2]-A[2]),m=[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,1];A[2]<1?A=m:B=m}const p=sc(A),q=sc(B);g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
const strip=(x0,y0,x1,y1,w,col)=>{const L=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/L*w/2,ny=(x1-x0)/L*w/2;{if(NT)NT=L<60?litAt((x0+x1)/2,(y0+y1)/2):.42}poly([[x0+nx,y0+ny,0],[x1+nx,y1+ny,0],[x1-nx,y1-ny,0],[x0-nx,y0-ny,0]],col)};
function box3(x0,y0,x1,y1,h0,h1,side,top,lw){const c=C3,q=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],vis=[c.y<y0,c.x>x1,c.y>y1,c.x<x0];for(let i=0;i<4;i++)if(vis[i]){const a=q[i],b=q[(i+1)%4];poly([[...a,h0],[...b,h0],[...b,h1],[...a,h1]],side,INK,lw)}if(c.h>h1)poly(q.map(p=>[...p,h1]),top||side,INK,lw)}
function txt(s,x,y,px,col){g.fillStyle=col;g.font='700 '+px+'px Verdana,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y)}
const DIA={work:['ROAD','WORK','AHEAD'],lane:['LANE','CLOSED','AHEAD'],merge:['MERGE'],one:['ONE LANE','ROAD','AHEAD'],fl:['FLAGGER','AHEAD']};
function paint3(){if(!camSet()){cam=null;$('ride').hidden=true;return false}const c=C3,S=scene(job);g.setTransform(dpr,0,0,dpr,0,0);NT=night?.3:0;
  const hz=sc(v3(c.x+c.f[0]*5e4,c.y+c.f[1]*5e4,0))[1];g.fillStyle='#eef5fb';if(night){const s=NT;NT=0;g.fillStyle='#0b1330';g.fillRect(0,0,W,H);g.fillStyle='#dfe6ff';for(let i=0;i<60;i++){const a=((i*2.399+0)%(2*Math.PI)),q=Math.atan2(Math.sin(a-Math.atan2(c.f[1],c.f[0])),Math.cos(a-Math.atan2(c.f[1],c.f[0])));if(Math.abs(q)<1)g.fillRect(W/2+C3.F*Math.tan(q),hz-20-(i*53%300),1.4,1.4)}NT=s}else g.fillRect(0,0,W,H);g.fillStyle='#eaf2da';g.fillRect(0,Math.max(0,hz),W,H);
  g.strokeStyle='#c3d8ae';const bx=Math.round(c.x/50)*50,by=Math.round(c.y/50)*50;for(let i=-9;i<=9;i++){wire([bx+i*50,by-450,0],[bx+i*50,by+450,0],'rgba(120,170,90,.35)',1);wire([bx-450,by+i*50,0],[bx+450,by+i*50,0],'rgba(120,170,90,.35)',1)}
  const ew=job.ew.n*LW,ns=job.ns?job.ns.n*LW:0,F=4000,rc='#fbfcf4';
  const D=job.ns?['E','W','N','S']:['E','W'];
  if(on.walk)for(const d of D){const hw=job[DIR[d].road].n*LW,h=job.ns?(DIR[d].road==='ew'?ns:ew)+3:0;const sw=(a,b)=>{poly([[...xy(d,a,hw+3),0],[...xy(d,b,hw+3),0],[...xy(d,b,hw+9),0],[...xy(d,a,hw+9),0]],'#e3e5df','#a9b0bd',1)};h?(sw(-F,-h),sw(h,F)):sw(-F,F)}
  poly([[-F,-ew,0],[F,-ew,0],[F,ew,0],[-F,ew,0]],rc);if(job.ns)poly([[-ns,-F,0],[ns,-F,0],[ns,F,0],[-ns,F,0]],rc);
  for(const d of D){const n=job[DIR[d].road].n,hw=n*LW,h=job.ns?(DIR[d].road==='ew'?ns:ew)+10:0,me=st(d,[c.x,c.y])[0],ed=(a,b,t,w,col)=>{const p=xy(d,a,t),q=xy(d,b,t);strip(p[0],p[1],q[0],q[1],w,col)};
    for(const[a,b]of h?[[-F,-h],[h,F]]:[[-F,F]]){ed(a,b,hw,.5,INK);ed(a,b,.6,.4,'#c99a10')}
    for(let i=1;i<n;i++)for(let s=Math.floor((me-500)/40)*40;s<me+600;s+=40)if(!h||Math.abs(s+5)>h+5)ed(s,s+10,12*i,.45,'#8a94a8');
    if(h&&job.ctl!=='none'&&(job.ctl==='signal'||DIR[d].road==='ns')){const p=xy(d,-h-2,1),q=xy(d,-h-2,hw-1);strip(p[0],p[1],q[0],q[1],1.5,INK)}
    if(h&&on.walk)for(let t=2;t<hw;t+=4){const p=xy(d,-h+1.5,t),q=xy(d,-h+8,t);strip(p[0],p[1],q[0],q[1],1.6,'#aeb6c4')}}
  for(const u of S.util)if(on[u.k]){const L=Math.hypot(u.b[0]-u.a[0],u.b[1]-u.a[1]),e=[(u.b[0]-u.a[0])/L,(u.b[1]-u.a[1])/L],m=(c.x-u.a[0])*e[0]+(c.y-u.a[1])*e[1];for(let s=Math.max(0,Math.floor((m-200)/16)*16);s<Math.min(L,m+260);s+=16)strip(u.a[0]+e[0]*s,u.a[1]+e[1]*s,u.a[0]+e[0]*(s+8),u.a[1]+e[1]*(s+8),.5,UTIL[u.k][1])}
  for(const o of plan.objs)if(o.k==='path')strip(o.a[0],o.a[1],o.b[0],o.b[1],5,'#cfe3c4');
  if(night){NT=.5;ground3()}
  const w=job.work;if(night)NT=litAt(w.x+w.w/2,w.y+w.h/2);poly([[w.x,w.y,0],[w.x+w.w,w.y,0],[w.x+w.w,w.y+w.h,0],[w.x,w.y+w.h,0]],'#8a6f55',CONE,2);
  const it=[],put=(x,y,f,pad,retro)=>{const z=(x-c.x)*c.f[0]+(y-c.y)*c.f[1],r=Math.hypot(x-c.x,y-c.y);if(z>-(pad||0)&&r<1900)it.push([r,f,x,y,retro])};
  const at=(x,y,h)=>{const v=v3(x,y,h);return v[2]<1?null:[...sc(v),C3.F/v[2]]};
  const cn=p=>put(p[0],p[1],()=>{const a=at(p[0],p[1],0),b=at(p[0],p[1],3);if(!a||!b)return;const r=.75*a[2];g.fillStyle=CONE;g.beginPath();g.moveTo(b[0]-r*.15,b[1]);g.lineTo(b[0]+r*.15,b[1]);g.lineTo(a[0]+r,a[1]);g.lineTo(a[0]-r,a[1]);g.fill();if(r>2){g.fillStyle='#fff';const y=a[1]+(b[1]-a[1])*.55,k=(a[1]-b[1])*.16;g.fillRect(a[0]-r*.5,y-k,r,k)}},0,1);
  const per=[[w.x,w.y,w.x+w.w,w.y],[w.x+w.w,w.y,w.x+w.w,w.y+w.h],[w.x+w.w,w.y+w.h,w.x,w.y+w.h],[w.x,w.y+w.h,w.x,w.y]];for(const e of per){const L=Math.hypot(e[2]-e[0],e[3]-e[1]),n=Math.max(1,Math.round(L/12));for(let i=0;i<n;i++)cn([e[0]+(e[2]-e[0])*i/n,e[1]+(e[3]-e[1])*i/n])}
  life3(put,at);
  for(const o of plan.objs){if(o.k==='path'||o.k==='tower'||o.k==='bar'||o.t==='swc')continue;if(o.a){for(const p of conesOf(o))cn(p)}
    else if(o.k==='sign'){const d=dirAt(o.p)||'E',u=DIR[d].u,front=u[0]*c.f[0]+u[1]*c.f[1]>.1;put(o.p[0],o.p[1],()=>{const a=at(o.p[0],o.p[1],0),m=at(o.p[0],o.p[1],7);if(!a||!m)return;const r=(o.t==='end'?2.3:2.9)*m[2];g.strokeStyle=INK;g.lineWidth=Math.max(1,.25*a[2]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(m[0],m[1]);g.stroke();g.fillStyle=front?'#ff9f1c':'#b9bfca';g.lineWidth=1.3;g.beginPath();if(o.t==='end')g.rect(m[0]-r*1.3,m[1]-r*.6,r*2.6,r*1.2);else{g.moveTo(m[0],m[1]-r);g.lineTo(m[0]+r,m[1]);g.lineTo(m[0],m[1]+r);g.lineTo(m[0]-r,m[1]);g.closePath()}g.fill();g.stroke();
      if(front&&r>11){const L=o.t==='end'?['END','ROAD WORK']:DIA[o.t],k=o.t==='end'?r*.4:r*.27;L.forEach((s,i)=>txt(s,m[0],m[1]+(i-(L.length-1)/2)*k*1.12,k,INK))}},0,1)}
    else if(!(cam.k==='flag'&&plan.objs[cam.i]===o))put(o.p[0],o.p[1],()=>{const a=at(o.p[0],o.p[1],0);if(!a)return;const k=a[2],x=a[0],y=a[1];g.strokeStyle=INK;g.lineWidth=Math.max(1,.5*k);g.beginPath();g.moveTo(x-.5*k,y);g.lineTo(x,y-2.8*k);g.lineTo(x+.5*k,y);g.stroke();g.fillStyle='#b6d92b';g.fillRect(x-.8*k,y-5*k,1.6*k,2.4*k);g.strokeStyle=INK;g.lineWidth=1;g.strokeRect(x-.8*k,y-5*k,1.6*k,2.4*k);g.fillStyle='#fffef8';g.beginPath();g.arc(x,y-5.6*k,.5*k,0,7);g.fill();g.stroke();
      const d=dirAt(o.p),go=sim&&sim.Z&&sim.Z.go===d;g.lineWidth=Math.max(1,.15*k);g.beginPath();g.moveTo(x-1.5*k,y);g.lineTo(x-1.5*k,y-6.5*k);g.stroke();if(go){g.fillStyle='#ff9f1c';g.beginPath();const q=1.1*k;g.moveTo(x-1.5*k,y-7*k-q);g.lineTo(x-1.5*k+q,y-7*k);g.lineTo(x-1.5*k,y-7*k+q);g.lineTo(x-1.5*k-q,y-7*k);g.fill()}else oct([x-1.5*k,y-7*k],k,'#c92a2a');if(k>9)txt(go?'SLOW':'STOP',x-1.5*k,y-7*k,k*.5,go?INK:'#fff')},0,1)}
  if(on.bld)job.bld.forEach((b,i)=>{const h=13+(b.x*7+b.y*3+i*11&15);put(Math.max(b.x,Math.min(b.x+b.w,c.x)),Math.max(b.y,Math.min(b.y+b.h,c.y)),()=>box3(b.x,b.y,b.x+b.w,b.y+b.h,0,h,'#f3ead8','#e6dcc6',1.4),150)});
  for(const q of job.trk)put(q.x+q.w/2,q.y+q.h/2,()=>box3(q.x,q.y,q.x+q.w,q.y+q.h,1.5,11,'#dfe5ee','#cfd6e2',1.4),20);
  if(on.trees)for(const t of S.trees)put(t[0],t[1],()=>{const a=at(t[0],t[1],0),b=at(t[0],t[1],t[2]*1.9);if(!a||!b)return;g.strokeStyle='#7a5b3a';g.lineWidth=Math.max(1,1.1*a[2]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();const r=t[2]*b[2];g.fillStyle='#b7d39a';g.strokeStyle='#4e7a3a';g.lineWidth=1.2;for(const[x,y,k]of[[-.45,.2,.62],[.45,.2,.62],[0,-.3,.75]]){g.beginPath();g.arc(b[0]+x*r,b[1]+y*r,k*r,0,7);g.fill();g.stroke()}});
  if(on.power)for(const l of S.power){l.forEach((p,i)=>{put(p[0],p[1],()=>{const q=l[i+1]||l[i-1],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=[-(q[1]-p[1])/L*4,(q[0]-p[0])/L*4],a=at(p[0],p[1],0);wire([...p,0],[...p,34],'#7a5b3a',Math.max(1.2,(a?a[2]:1)));wire([p[0]-n[0],p[1]-n[1],32],[p[0]+n[0],p[1]+n[1],32],'#7a5b3a',Math.max(1,(a?a[2]:1)*.6))});
      if(i&&Math.hypot(p[0]-c.x,p[1]-c.y)<800){const o=l[i-1],L=Math.hypot(p[0]-o[0],p[1]-o[1])||1,n=[-(p[1]-o[1])/L,(p[0]-o[0])/L];put((p[0]+o[0])/2,(p[1]+o[1])/2,()=>{for(const k of[-3.6,0,3.6])for(let j=0;j<4;j++){const f=e=>[o[0]+(p[0]-o[0])*e/4+n[0]*k,o[1]+(p[1]-o[1])*e/4+n[1]*k,32.5-3*Math.sin(Math.PI*e/4)];wire(f(j),f(j+1),'#4b566d',1)}},90)}})}
  if(on.lights)for(const l of S.lights)put(l.p[0],l.p[1],()=>{const a=at(l.p[0],l.p[1],0),k=Math.max(1,(a?a[2]:1)*.45);wire([...l.p,0],[...l.p,26],'#7d889c',k);wire([...l.p,26],[...l.q,27],'#7d889c',k)});
  if(on.hyd)for(const h of S.hyd)put(h[0],h[1],()=>{const a=at(h[0],h[1],0);if(!a)return;g.fillStyle='#d42a2a';g.fillRect(a[0]-.5*a[2],a[1]-2.4*a[2],a[2],2.4*a[2]);g.fillRect(a[0]-.9*a[2],a[1]-1.8*a[2],1.8*a[2],.6*a[2])});
  if(job.ns&&job.ctl!=='none')for(const d of D){const rd=DIR[d].road,hw=job[rd].n*LW,h=(rd==='ew'?ns:ew)+10,u=DIR[d].u,fr=u[0]*c.f[0]+u[1]*c.f[1]>.1;
    if(job.ctl==='signal'){const b=xy(d,h,hw+4),q=xy(d,h,hw-7);put(b[0],b[1],()=>{wire([...b,0],[...b,19],'#5b6780',2);wire([...b,19],[...q,19],'#5b6780',2);const a=at(q[0],q[1],17);if(!a)return;const k=a[2];g.fillStyle=fr?'#2b3448':'#5b6780';g.fillRect(a[0]-.8*k,a[1]-2.2*k,1.6*k,4.4*k);if(fr&&!plan.off){const s=sig(d);['r','y','g'].forEach((z,i)=>{g.fillStyle=!s||s===z?{r:'#ff4d4d',y:'#ffd23f',g:'#4cd964'}[z]:'#4a5469';g.beginPath();g.arc(a[0],a[1]+(i-1)*1.4*k,.55*k,0,7);g.fill()})}})}
    else if(rd==='ns'){const b=xy(d,-h,hw+4);put(b[0],b[1],()=>{const m=at(b[0],b[1],7.5);if(!m)return;wire([...b,0],[...b,7.5],'#5b6780',2);oct(m,1.4*m[2],plan.off||!fr?'#b9bfca':'#c92a2a');if(fr&&!plan.off&&m[2]>8)txt('STOP',m[0],m[1],m[2]*.8,'#fff')})}}
  if(sim)for(const q of sim.cars){if(cam.k==='car'&&q.id===cam.id)continue;const a=xy(q.d,q.s,q.t-3.2),b=xy(q.d,q.s-q.len,q.t+3.2),e=xy(q.d,q.s-q.len*.3,q.t-2.8),f=xy(q.d,q.s-q.len*.88,q.t+2.8),m=xy(q.d,q.s-q.len/2,q.t);const B=(p,r,h0,h1,s,t)=>box3(Math.min(p[0],r[0]),Math.min(p[1],r[1]),Math.max(p[0],r[0]),Math.max(p[1],r[1]),h0,h1,s,t,1.1);
    put(m[0],m[1],()=>{if(q.em&&q.em!=='cop'){const a1=xy(q.d,q.s-(q.em==='fire'?7:6),q.t-4),b1=xy(q.d,q.s-q.len,q.t+4),a2=xy(q.d,q.s,q.t-3.8),b2=xy(q.d,q.s-(q.em==='fire'?7:6),q.t+3.8),u0=DIR[q.d].u,away=u0[0]*c.f[0]+u0[1]*c.f[1]>0,cab=()=>{B(a2,b2,1.2,4.6,q.col,q.col);B(a2,b2,4.6,7.6,'#bcd3ea',q.col)},bod=()=>{B(a1,b1,1.4,5,q.col,q.col);B(a1,b1,5,q.em==='fire'?10:9,q.em==='fire'?q.col:'#fffef8','#e3e5df')};away?(cab(),bod()):(bod(),cab())}else{B(a,b,.8,2.9,q.col,q.col);B(e,f,2.9,4.7,'#e9f1f8',q.em?'#fffef8':q.col)}if(q.em)rig3(q,at);if(night){const u=DIR[q.d].u;if(u[0]*c.f[0]+u[1]*c.f[1]<0)head3(q,at)}const u=DIR[q.d].u;if(u[0]*c.f[0]+u[1]*c.f[1]>.3)for(const k of[-2.5,2.5]){const z=xy(q.d,q.s-q.len-.1,q.t+k),s=at(z[0],z[1],2.2);if(s){g.fillStyle=q.a<-1.5||q.v<1?'#ff2020':'#a33';g.fillRect(s[0]-.45*s[2],s[1]-.25*s[2],.9*s[2],.5*s[2])}}},10)}
  it.sort((a,b)=>b[0]-a[0]);for(const q of it){if(night)NT=q[4]?Math.min(1,litAt(q[2],q[3])+(cam.k==='car'&&q[0]<650?.6:.2)):litAt(q[2],q[3]);q[1]()}if(night)NT=.55;
  if(cam.k==='car'){const q=cam.car,y=H*.9;g.fillStyle='#37445e';g.beginPath();g.moveTo(0,H);g.lineTo(0,y+8);g.quadraticCurveTo(W/2,y-16,W,y+8);g.lineTo(W,H);g.fill();if(Math.abs(look)<.5){g.strokeStyle='#1d2b45';g.lineWidth=9;g.beginPath();g.arc(W*.36,H+34,66,Math.PI*1.08,Math.PI*1.92);g.stroke()}
    const x=sim.P[cam.d].x,k=Math.round(x.s0-q.s);$('read').textContent=DIR[cam.d].name+', '+Math.round(q.v/MPH)+' mph'+(x.mode==='open'?'':k>0?'. Dig in '+k+' ft':q.s-q.len<x.s1?'. At the dig':'. Past the dig')}
  else if(1)$('read').textContent=cam.k==='flag'?'Flagger\'s view':cam.k==='dig'?'Standing in the dig':'Drone, facing '+DIR[cam.d].name.toLowerCase().replace('bound','');
  if(cam.k==='car'&&cam.car.em)$('read').textContent=EM[cam.car.em][0]+', '+$('read').textContent;NT=0;return true}
let last=0;
function frame(t){requestAnimationFrame(frame);if(!sim&&!cam){last=0;return}if(document.hidden)return;const dt=last?Math.min(.1,(t-last)/1000):0;last=t;if(sim&&!paused){let k=dt;while(k>0){step(Math.min(.05,k));k-=.05}}paint()}
/* ---------- BUTTONS AND SHEETS ---------- */
const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
let hintT=0,open_=null;
const say=(t,ms)=>{$('hint').textContent=t;$('hint').hidden=false;clearTimeout(hintT);hintT=setTimeout(()=>$('hint').hidden=true,ms||6500)};
const TOOLS=[['move','Move','Drag the paper or anything you placed. Tap a pipe, wire or tree to see what it is.'],['taper','Taper','Drag from the curb or center line, in the direction of traffic, to the lane line.'],['line','Cone line','Drag along the lane line from the end of the taper to the dig.'],['flag','Flagger','Tap the right shoulder, ahead of the zone.'],['path','Walking path','Drag from sidewalk to sidewalk, around the dig. Pieces join end to end.'],['bar','Barricade','Tap a sidewalk to close it off.'],['tower','Light tower','Tap the shoulder, close to a flagger.'],['ruler','Ruler','Drag to measure anything.'],['erase','Erase','Tap something to remove it.']];
const CRAFT=[['dig','Dig','Drag a box where the hole goes. It replaces the old one.'],['bld','Building','Drag a box for a building.'],['trk','Parked truck','Tap a shoulder to park a truck in the worst spot.'],['tree','Tree','Tap to plant one. Big trees hide flaggers.'],['wires','Power line','Drag to string a power line. Poles go in by themselves.']];
const toolName=()=>tool==='sign'?SIGN[signType][0]:tool==='util'?UTIL[utilType][0]:[...TOOLS,...CRAFT].find(t=>t[0]===tool)[1];
const btn=(n,fn,pressed,cls)=>{const b=el('button',n,cls);if(pressed!=null)b.setAttribute('aria-pressed',!!pressed);b.onclick=fn;return b};
const row=(...k)=>{const r=el('div',null,'row');r.append(...k);return r};
function shut(){open_=null;$('sheet').hidden=true;mark();size()}
/* PURPLE PHONE EDIT: slim menus sit under the drawing and never cover it */
const LOW=['tools','layers','views'];
function mark(){for(const k of[...LOW,'menu'])$(k).setAttribute('aria-expanded',open_===k);$('tools').textContent=open_==='tools'?'Close':toolName();$('layers').textContent=open_==='layers'?'Close':'Layers';$('views').textContent=open_==='views'?'Close':'Views'}
function show(k){const E=$('sheet'),same=open_===k,y=same?E.scrollTop:0,xs=same?[...E.querySelectorAll('.row')].map(r=>r.scrollLeft):[],low=LOW.includes(k);open_=k;E.replaceChildren();E.className=low?'low':'';if(!low){const x=btn('Close',shut);x.id='x';E.append(x)}SHEET[k](E);E.hidden=false;E.scrollTop=y;[...E.querySelectorAll('.row')].forEach((r,i)=>r.scrollLeft=xs[i]||0);$('hint').hidden=true;mark();size()}
const toggle=k=>open_===k?shut():show(k);
const use=(k,h)=>{tool=k;if(k!=='ruler')ruler=null;if(cam)leave();shut();ui();say(h);draw()};
const SHEET={
tools(E){E.append(el('h2','Tools'),row(...TOOLS.map(t=>btn(t[1],()=>use(t[0],t[2]),tool===t[0]))));
  E.append(el('h2','Signs'),row(...Object.keys(SIGN).map(k=>btn(SIGN[k][0],()=>{signType=k;use('sign','Tap the right shoulder to stand it up.')},tool==='sign'&&signType===k))));
  if(mode==='craft'){E.append(el('h2','Build the place'),row(...CRAFT.map(t=>btn(t[1],()=>use(t[0],t[2]),tool===t[0]))));E.append(el('h2','Bury something'),row(...Object.keys(UTIL).map(k=>btn(UTIL[k][0],()=>{utilType=k;on[k]=true;use('util','Drag to run the line.')},tool==='util'&&utilType===k))))}
  const r=row();if(job.ns&&job.ctl!=='none')r.append(btn(job.ctl==='signal'?(plan.off?'Signal is off':'Signal is on'):(plan.off?'Stop signs covered':'Stop signs showing'),()=>{snapNow();plan.off=!plan.off;changed();show('tools')},plan.off));
  r.append(btn('Clear my zone',()=>{if(plan.objs.length||plan.off){snapNow();plan={objs:[],off:false};changed();shut()}}));E.append(el('h2','The rest'),r)},
layers(E){for(const[n,L]of LAYERS){E.append(el('h2',n));const r=row(),all=L.every(q=>on[q[0]]);r.append(btn(all?'Hide all':'Show all',()=>{L.forEach(q=>on[q[0]]=!all);store.set('layers',on);show('layers');draw()}));for(const[k,t,c]of L){const b=btn('',()=>{on[k]=!on[k];store.set('layers',on);show('layers');draw()},on[k]);if(c){const s=el('span',null,'sw');s.style.background=c;b.append(s)}b.append(t);r.append(b)}E.append(r)}
  E.append(el('p','Real locate colors, made up routes. Nobody dig by this.','dim'))},
views(E){const D=job.ns?['E','W','N','S']:['E','W'];E.append(el('h2','Time of day'),row(...[[false,'Day'],[true,'Night']].map(q=>btn(q[1],()=>{night=q[0];if(!job.night&&mode==='job')store.set('night',night);show('views');draw()},night===q[0]))));
  E.append(el('h2','Traffic'),row(...[['off','No cars'],['light','Light'],['busy','Busy']].map(q=>btn(q[1],()=>{if(cam&&q[0]==='off')leave();simStart(q[0]);store.set('traffic',q[0]);show('views');draw()},level===q[0])),btn('People',()=>{folk=!folk;store.set('folk',folk);if(!folk&&sim)sim.walk=[];else if(sim)for(let i=0;i<8;i++)newWalker(true);show('views');draw()},folk)));
  E.append(el('h2','Siren'),row(...Object.keys(EM).map(k=>btn(EM[k][0],()=>{sendEm(k);show('views')},!!(sim&&sim.em&&sim.em.em===k))),btn('Ride along',()=>{if(!sim||!sim.em)sendEm('fire',true);if(sim.em){const e=sim.em;ride('car',e.d);cam.id=e.id}}),btn('At random',()=>{emRandom=!emRandom;store.set('emRandom',emRandom);show('views')},emRandom)));
  E.append(el('h2','Ride in a car'),row(...D.map(d=>btn(DIR[d].name,()=>ride('car',d),cam&&cam.k==='car'&&cam.d===d))));
  const f=plan.objs.map((o,i)=>[o,i]).filter(q=>q[0].k==='flag'),r=row(btn('Plan on paper',()=>{leave();shut()},!cam));f.forEach(([o,i],n)=>{const d=dirAt(o.p)||'E';r.append(btn((f.length>1?DIR[d].name+' flagger':'Flagger'),()=>ride('flag',d,i),cam&&cam.k==='flag'&&cam.i===i))});
  r.append(btn('Drone',()=>ride('drone',D.find(d=>analyze(job).dirs[d].mode!=='open')||'E'),cam&&cam.k==='drone'),btn('Stand in the dig',()=>ride('dig',D.find(d=>analyze(job).dirs[d].mode!=='open')||'E'),cam&&cam.k==='dig'));E.append(el('h2','Stand somewhere'),r);
  if(sim)E.append(el('p',sim.out+' cars made it through. '+sim.cars.filter(c=>c.v<2).length+' are stopped.'+(sim.cut?' '+sim.cut+' people cut through the work zone.':'')+(emNews?' '+emNews:''),'dim'));},
menu(E){E.append(row(btn('Jobs',()=>show('jobs')),btn('Craft',()=>show('craft')),btn('Book',()=>show('book')),btn('Tracing paper',()=>{const b=getBook();if(!graded){say('Grade it first, then the book will show you its version.');shut();return}if(b.err){shut();say(b.err);return}if(cam)leave();trace=!trace;if(trace){whole();wide=true}shut();if(trace)say('Blue pencil is the book\'s version. Yours is underneath.');draw()},trace)));
  if(document.fullscreenEnabled)E.append(el('h2','Screen'),row(btn(document.fullscreenElement?'Leave full screen':'Full screen',()=>{document.fullscreenElement?document.exitFullscreen():$('app').requestFullscreen().catch(()=>say('This browser said no to full screen.'));shut()})));E.append(el('p',job.name+'. '+job.note))},
jobs(E){const b=store.get('best',{});E.append(el('h2','Jobs'));for(const j of JOBS){const k=el('button',null,'job');k.append(el('b',j.name),el('span',b[j.id]?'Best score '+b[j.id]:'Not graded yet','dim'));k.onclick=()=>{shut();openJob(j)};E.append(k)}},
book(E){E.append(el('h2','The book, for this job'));const t=el('table'),h=el('tr');['Road','Speed','Taper, one lane','Buffer','Sign gap'].forEach(x=>h.append(el('th',x)));t.append(h);
  for(const[n,r]of[['East and west',job.ew],['North and south',job.ns]])if(r){const q=el('tr');[n,r.v+' mph',Math.round(taperLen(12,r.v))+' ft',SSD[r.v]+' ft',gapFor(r.v)+' ft'].forEach(x=>q.append(el('td',x)));t.append(q)}E.append(t);
  for(const s of['A lane closure taper at 40 or under is lane width times speed squared, divided by 60. At 45 and up it is lane width times speed.','A one lane road with flaggers uses a short taper, 50 to 100 feet.','The buffer is the stopping distance for the speed. Nothing goes in it. Not even the fiber guy.','Signs for a lane closure go Road work, Lane closed, Merge. With flaggers they go Road work, One lane road, Flagger. If a lane closes and there is a flagger too, use Road work, Lane closed, Flagger.','Do not flag against a working signal or a stop sign. Shut it off or cover it first, then post one flagger on every approach.','A taper never crosses the middle of an intersection. If it does not fit after the cross street, move it before.','At night every flagger station needs its own light, on the same shoulder as the flagger, 5 to 10 feet off the lane. The lit spot is at least 40 feet across.','When the dig takes a sidewalk, block it off all the way across at both ends, put up Sidewalk closed signs, and give people a path at least 5 feet wide.','Locate paint is red for electric, yellow for gas, orange for fiber and phone, blue for water, green for sewer and drains, purple for reclaimed water. Before a real dig, call 811.','Sources are the federal traffic control manual, 11th edition, part 6, and the Oregon Temporary Traffic Control Handbook, 2026.'])E.append(el('p',s))},
result(E){const r=grade(job,plan);graded=true;
  if(r.err)E.append(el('h2','Hold up'),el('p',r.err));
  else{E.append(el('div',r.score+' out of 100','score'));
    E.append(el('p',r.deadly?'Capped at 60. Something in here gets a person hit.':r.score===100?'By the book. The inspector drove by and had nothing to write.':r.score>=85?'Solid zone. The inspector slowed down, squinted, and kept driving.':r.score>=50?'It would work until it didn\'t.':'The cones are present. That is the nicest thing in the report.'));
    if(mode==='job'){const b=store.get('best',{});if(r.score>(b[job.id]||0)){b[job.id]=r.score;store.set('best',b)}}
    for(const c of [...r.checks].sort((a,b)=>(a.got/a.max)-(b.got/b.max))){const ok=c.got>=c.max-.001,d=el('div',null,'chk '+(ok?'ok':'bad'));d.append(el('span',Math.floor(c.got+.001)+'/'+c.max),el('span',c.msg));E.append(d)}
    if(r.near)E.append(el('p','Not graded: the book also wants each approach cut to one through lane while flaggers run an intersection.','dim'))}
  if(job.ped&&closures(job).some(c=>!c.cw&&!wayAround(job,c)))E.append(el('p','There is no room for a walking path at this dig, so the path is not graded.','dim'));
  const u=underDig(job);E.append(el('h2','Under and over this dig'),el('p',(u.length?u.map(k=>UTIL[k][0]).join(', ')+'.':'Nothing marked.')+(overDig(job)?' Power lines are close enough overhead to worry anybody with a boom.':'')+' Not graded yet.'))},
craft(E){E.append(el('h2','Craft your own'));
  if(mode!=='craft'){E.append(el('p','Lay out any intersection, drop a hole in it, and build the zone.'),row(btn('Start a blank one',()=>{openCraft(blank(),null);show('craft')},null,'go'),btn('Use this job as a start',()=>{openCraft({...job,name:job.name+' remix'},plan);show('craft')})))}
  else{const f=(lab,opts,val,set)=>{const l=el('label',lab),s=el('select');for(const[v,n]of opts){const o=el('option',n);o.value=v;s.append(o)}s.value=val;s.onchange=()=>{snapNow();set(s.value);changed();show('craft')};l.append(s);E.append(l)};
    const l=el('label','Name'),i=el('input');i.maxLength=60;i.value=job.name;i.onchange=()=>{job.name=i.value.trim()||'My intersection';changed()};l.append(i);E.append(l);
    const sp=Object.keys(SSD).map(v=>[v,v+' mph']),ln2=[['1','Two lanes total'],['2','Four lanes total']];
    f('Shape',[['x','Four way'],['s','Straight road']],job.ns?'x':'s',v=>{job.ns=v==='x'?{n:1,v:25}:null;job.ctl=v==='x'?'signal':'none';plan.off=false});
    f('East and west road',ln2,job.ew.n,v=>job.ew.n=+v);f('East and west speed',sp,job.ew.v,v=>job.ew.v=+v);
    if(job.ns){f('North and south road',ln2,job.ns.n,v=>job.ns.n=+v);f('North and south speed',sp,job.ns.v,v=>job.ns.v=+v);f('Control',[['signal','Signal'],['stop','Stop signs, north and south'],['none','Nothing']],job.ctl,v=>{job.ctl=v;if(v==='none')plan.off=false})}
    f('Time of day',[['d','Day'],['n','Night']],job.night?'n':'d',v=>{job.night=v==='n'?1:0;night=!!job.night});f('Grade the sidewalks',[['y','Yes'],['n','No']],job.ped?'y':'n',v=>job.ped=v==='y'?1:0);f('Grade fire truck access',[['y','Yes'],['n','No']],job.em?'y':'n',v=>job.em=v==='y'?1:0);
    f('Trees, poles and pipes',[['y','Put in for me'],['n','I will add my own']],job.bare?'n':'y',v=>job.bare=v==='n'?1:0);
    const save=()=>{const a=store.get('sites',[]);const rec={id:siteId||'s'+Date.now(),job,plan},k=a.findIndex(q=>q.id===rec.id);k>=0?a[k]=rec:a.unshift(rec);siteId=rec.id;const ok=store.set('sites',a);show('craft');say(ok?'Saved on this phone.':'This browser would not save it. Use Copy link to keep it.')};
    E.append(row(btn('Save',save,null,'go'),btn('Save as new',()=>{siteId=null;save()}),btn('Copy link',async()=>{const u=location.href.split('#')[0]+'#z='+btoa(unescape(encodeURIComponent(JSON.stringify({job,plan})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');try{await navigator.clipboard.writeText(u);say('Link copied. It holds the whole drawing.')}catch(e){const t=el('input');t.value=u;t.style.maxWidth='100%';t.style.width='100%';E.append(t);t.focus();t.select();say('Copy the link from the box.')}}),btn('Start a blank one',()=>{openCraft(blank(),null);show('craft')})))}
  const a=store.get('sites',[]);if(a.length)E.append(el('h2','Saved'));for(const q of a){const o=btn(q.job.name,()=>{shut();openCraft(q.job,q.plan,q.id)});o.style.flex='1';o.style.textAlign='left';const x=btn('Delete',()=>{if(x.dataset.sure){store.set('sites',store.get('sites',[]).filter(z=>z.id!==q.id));if(siteId===q.id)siteId=null;show('craft')}else{x.dataset.sure=1;x.textContent='Tap again to delete'}});E.append(row(o,x))}}
};
function ride(k,d,i){look=0;paused=false;$('pause').textContent='Pause';if(k==='car'&&!sim)simStart('light');cam={k,d,i};if(k==='car')pickCar();$('ride').hidden=false;$('next').hidden=k!=='car';$('zoom').hidden=k!=='drone';$('fit').hidden=true;shut();say(k==='car'?'Drag to look around. This car is driving through the zone you built.':'Drag to look around.')}
function leave(){cam=null;$('ride').hidden=true;$('zoom').hidden=false;$('fit').hidden=false;paused=false;draw()}
$('next').onclick=()=>{look=0;pickCar()};$('plan').onclick=leave;$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Go':'Pause'};
for(const k of['tools','layers','views','menu'])$(k).onclick=()=>toggle(k);
$('grade').onclick=()=>open_==='result'?shut():show('result');
$('undo').onclick=()=>{const h=hist.pop();if(h){job=h.job;plan=h.plan;changed()}};
function ui(){mark();$('undo').disabled=!hist.length}
/* what is this thing */
function tell(s){let b=null,m=15;const S=scene(job),hit=(d,t)=>{if(d<m){m=d;b=t}};
  for(const u of S.util)if(on[u.k])hit(segD(u,s),UTIL[u.k][0]+'. Real locate crews mark it in '+{electric:'red',gas:'yellow',fiber:'orange',water:'blue',sewer:'green',storm:'green',reclaim:'purple'}[u.k]+' paint.'+(segRect(u.a,u.b,job.work)?' It runs right under this dig.':''));
  if(on.power)for(const l of S.power)for(let i=1;i<l.length;i++)hit(segD({a:l[i-1],b:l[i]},s),'Power line, up on poles. Keep the boom down.');
  if(on.trees)for(const t of S.trees)hit(Math.max(0,px(t,s)-t[2]*view.z)+3,'Tree. It does not move for flaggers.');if(on.hyd)for(const h of S.hyd)hit(px(h,s)-2,'Fire hydrant. Leave it reachable.');if(on.lights)for(const l of S.lights)hit(px(l.p,s),'Street light.');if(b)say(b)}
/* ---------- START ---------- */
level=store.get('traffic','light');folk=store.get('folk',true);emRandom=store.get('emRandom',true);
(function(){const m=location.hash.match(/^#z=(.+)/);if(m)try{const d=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')))));openCraft(d.job,d.plan);history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(!job)openJob(JOBS.find(j=>j.id===store.get('last',''))||JOBS[0]);size();close_();draw()})();
new ResizeObserver(size).observe($('stage'));requestAnimationFrame(frame);
