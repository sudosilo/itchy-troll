"use strict";
/* ---------- THE BOOK: federal tables 6B-1 to 6B-4, Oregon handbook 3.4 and 3.7 ---------- */
const LW=12, SSD={25:155,30:200,35:250,40:305,45:360};
const gapFor=v=>v<=30?100:350;
const taperLen=(w,v)=>v<=40?w*v*v/60:w*v;
const DIR={E:{u:[1,0],r:[0,1],road:'ew',opp:'W',name:'Eastbound'},W:{u:[-1,0],r:[0,-1],road:'ew',opp:'E',name:'Westbound'},
 N:{u:[0,-1],r:[1,0],road:'ns',opp:'S',name:'Northbound'},S:{u:[0,1],r:[-1,0],road:'ns',opp:'N',name:'Southbound'}};
const SIGN={work:['Road work ahead','RW'],lane:['Lane closed ahead','LC'],merge:['Merge','M'],one:['One lane road ahead','1L'],fl:['Flagger ahead','F'],end:['End road work','END'],swc:['Sidewalk closed','SW']};
const st=(d,p)=>[p[0]*DIR[d].u[0]+p[1]*DIR[d].u[1],p[0]*DIR[d].r[0]+p[1]*DIR[d].r[1]];
const xy=(d,s,t)=>[s*DIR[d].u[0]+t*DIR[d].r[0]+0,s*DIR[d].u[1]+t*DIR[d].r[1]+0];
const rectST=(d,q)=>{const a=st(d,[q.x,q.y]),b=st(d,[q.x+q.w,q.y+q.h]);return{s0:Math.min(a[0],b[0]),s1:Math.max(a[0],b[0]),t0:Math.min(a[1],b[1]),t1:Math.max(a[1],b[1])}};

function analyze(job){
  const A={dirs:{},flagging:false,near:false,err:null};
  const list=job.ns?['E','W','N','S']:['E','W'];
  for(const d of list){
    const road=job[DIR[d].road],n=road.n,v=road.v,hw=n*LW,w=rectST(d,job.work);
    const cross=job.ns?job[DIR[d].road==='ew'?'ns':'ew']:null,half=cross?cross.n*LW+10:null;
    const blk=[];for(let i=0;i<n;i++)if(Math.min(w.t1,12*i+12)-Math.max(w.t0,12*i)>1)blk.push(i);
    A.dirs[d]={d,n,v,hw,half,s0:w.s0,s1:w.s1,blk,mode:!blk.length?'open':blk.length<n?'merge':'full',B:SSD[v],G:gapFor(v)};
  }
  const D=A.dirs;
  if(list.every(d=>D[d].mode==='open')&&!(job.ped&&(()=>{for(const d of list){const w=rectST(d,job.work),h=D[d].hw;if(w.t1>h+3.5&&w.t0<h+8.5)return true}})()))A.err='Nothing is blocked. Put the dig somewhere in the road and the crew can stop leaning on shovels.';
  for(const d of list)if(D[d].mode==='full'){
    A.flagging=true;
    if(D[d].n>1)A.err=DIR[d].name+' loses every lane it has. On a road that wide the book sends you to a crossover or a detour, and this version does not grade those.';
    else if(D[DIR[d].opp].mode==='full')A.err='Both directions are gone. That is a closed road, not a traffic zone. It needs a detour.';
    const x=D[d];if(job.ns&&x.s1>-x.half-x.B-200&&x.s0<x.half+x.B+200)A.near=true;
  }
  for(const d of list){const x=D[d];
    if(x.mode==='merge'){const outer=x.blk.includes(x.n-1);x.T0=outer?x.hw:0;x.T1=outer?12*x.blk[0]:12*(x.blk[x.blk.length-1]+1);x.L=taperLen(Math.abs(x.T0-x.T1),x.v)}
    if(x.mode==='full'){x.T0=x.hw;x.T1=0;x.L=50}
    x.flag=A.flagging&&(A.near||x.mode==='full'||D[DIR[d].opp].mode==='full');
    x.seq=x.mode==='merge'?(x.flag?['work','lane','fl']:['work','lane','merge']):x.flag?['work','one','fl']:null;
  }
  A.off=A.flagging&&A.near&&job.ctl!=='none';
  return A;
}
/* where the flagger zone begins, in that direction's own feet */
function zoneOf(A,x,taperStart){
  if(taperStart!=null)return taperStart;
  let z=Infinity;if(A.near)z=-x.half;
  if(A.dirs[DIR[x.d].opp].mode==='full')z=Math.min(z,x.s0-50);
  if(x.mode==='full')z=Math.min(z,x.s0-x.B-50);
  return z;
}
function segRect(a,b,q){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];
  for(const[p,r]of[[-dx,a[0]-q.x],[dx,q.x+q.w-a[0]],[-dy,a[1]-q.y],[dy,q.y+q.h-a[1]]]){
    if(p===0){if(r<0)return false}else{const k=r/p;if(p<0){if(k>t1)return false;if(k>t0)t0=k}else{if(k<t0)return false;if(k<t1)t1=k}}}
  return true}
const things=job=>[...job.bld,...job.trk,...scene(job).trees.map(t=>R(t[0]-t[2]*.7,t[1]-t[2]*.7,t[2]*1.4,t[2]*1.4))];
const sees=(job,x,s,t)=>!things(job).some(q=>segRect(xy(x.d,s-x.B,x.hw-6),xy(x.d,s,t),q));
const escapes=(job,x,s,t)=>!things(job).some(q=>{const r=rectST(x.d,q);return r.s1>s-3&&r.s0<s+3&&r.t1>t-1&&r.t0<t+10});

/* ---------- THE BOOK'S OWN PLAN ---------- */
function solve(job){
  const A=analyze(job),objs=[];if(A.err)return{objs,off:false,err:A.err};
  for(const d in A.dirs){const x=A.dirs[d];let start=null;
    if(x.mode!=='open'){
      const L=Math.ceil((x.mode==='full'?60:x.L)/5)*5;let e=Math.floor((x.s0-x.B)/5)*5;
      if(x.half!=null&&e-L<x.half&&e>-x.half)e=-Math.ceil(x.half/5)*5-5;
      start=e-L;objs.push({k:'taper',a:xy(d,start,x.T0),b:xy(d,e,x.T1)});
      const line=(p,q)=>{if(q-p>4)objs.push({k:'line',a:xy(d,p,x.T1),b:xy(d,q,x.T1)})};
      if(x.half!=null&&e<x.half&&x.s0>-x.half){line(e,-x.half);line(x.half,x.s0)}else line(e,x.s0);
    }
    let ref=start;
    if(x.flag){let s=zoneOf(A,x,start)-(A.near?5:25),t=x.hw+6;const lim=s-135;
      while(s>lim&&!(sees(job,x,s,t)&&escapes(job,x,s,t)))s-=5;
      objs.push({k:'flag',p:xy(d,s,t)});ref=s}
    if(x.seq){let s=ref;for(const type of [...x.seq].reverse()){s-=x.G;
        if(x.half!=null&&s>-x.half-5&&s<x.half+5)s=-x.half-10;
        const hit=()=>things(job).some(q=>{const r=rectST(d,q);return s>r.s0-3&&s<r.s1+3&&x.hw+8>r.t0-3&&x.hw+8<r.t1+3});
        let g=0;while(hit()&&g++<30)s-=5;
        objs.push({k:'sign',t:type,p:xy(d,s,x.hw+8)})}}
    if(x.mode!=='open'){let s=x.s1+60;if(x.half!=null&&s>-x.half-5&&s<x.half+5)s=x.half+15;objs.push({k:'sign',t:'end',p:xy(d,s,x.hw+8)})}
  }
  solveMore(job,A,objs);
  return{objs,off:A.off};
}
/* ---------- THE GRADER ---------- */
function grade(job,plan){
  const A=analyze(job);if(A.err)return{err:A.err};
  const out=[],add=(max,got,msg,kill)=>out.push({max,got:Math.max(0,Math.min(max,got)),msg,kill:!!kill});
  const posts={};
  const runs=plan.objs.filter(o=>o.k==='taper'||o.k==='line'),signs=plan.objs.filter(o=>o.k==='sign'),flags=plan.objs.filter(o=>o.k==='flag');
  for(const d in A.dirs){const x=A.dirs[d],nm=DIR[d].name;let start=null;
    if(x.mode!=='open'){
      let best=null;
      for(const r of runs)if(r.k==='taper'){let a=st(d,r.a),b=st(d,r.b);if(a[0]>b[0])[a,b]=[b,a];
        if(Math.abs(a[1]-x.T0)<=3&&Math.abs(b[1]-x.T1)<=3&&b[0]<=x.s0+1&&(!best||b[0]>best.b[0]))best={a,b}}
      const need=Math.round(x.L);
      if(!best){add(20,0,nm+' has no taper. Start it at the '+(x.T0===0?'center line':'curb')+' and end it on the '+(x.T1===0?'center line':'lane line')+', before the dig.');add(12,0,nm+' has no buffer, because there is no taper to measure from.');add(8,0,nm+' has no cone line from the taper to the dig.')}
      else{start=best.a[0];const len=best.b[0]-start,L=Math.round(len);
        if(x.mode==='full'){const ok=len>=47&&len<=103;add(20,ok?20:8,nm+' flagger taper is '+L+' feet. The book wants 50 to 100.')}
        else add(20,len>=x.L-3?20:20*len/x.L*.8,nm+' taper is '+L+' feet. The book wants at least '+need+'.');
        const buf=x.s0-best.b[0];add(12,buf>=x.B-5?12:12*buf/x.B*.8,nm+' buffer is '+Math.round(buf)+' feet. Stopping distance at '+x.v+' is '+x.B+'.');
        let tot=0,cov=0;const ls=runs.filter(r=>r.k==='line').map(r=>[st(d,r.a),st(d,r.b)]).filter(q=>q.every(p=>Math.abs(p[1]-x.T1)<=3)).map(q=>[Math.min(q[0][0],q[1][0])-4,Math.max(q[0][0],q[1][0])+4]);
        for(let s=best.b[0]+2;s<x.s0;s+=4){if(x.half!=null&&Math.abs(s)<x.half)continue;tot++;if(ls.some(q=>s>=q[0]&&s<=q[1]))cov++}
        const c=tot?cov/tot:1;add(8,c>=.85?8:8*c,nm+' cone line covers '+Math.round(c*100)+' percent of the way from the taper to the dig.')}
    }
    let ref=start;
    if(x.flag){const z=zoneOf(A,x,start);let f=null;
      for(const o of flags){const p=st(d,o.p);if(p[1]>=x.hw&&p[1]<=x.hw+22&&p[0]<=z+3&&p[0]>=z-(A.near?160:320)&&(!f||p[0]>f[0]))f=p}
      if(!f){add(14,0,nm+' needs a flagger on the right shoulder, just ahead of the zone.');add(8,0,nm+' has no flagger for drivers to see.')}
      else{posts[d]=f;add(14,14,nm+' flagger is posted on the shoulder.');const a=sees(job,x,f[0],f[1]),b=escapes(job,x,f[0],f[1]);
        add(8,(a?5:0)+(b?3:0),nm+' flagger '+(a?'can be seen from '+x.B+' feet back':'is hidden from drivers '+x.B+' feet back')+(b?' and has a way out.':', and has something solid blocking the way out.'));ref=start==null?f[0]:Math.min(start,f[0])}
      if(ref==null)ref=z;
    }else if(ref==null&&x.mode!=='open')ref=x.s0-x.B-x.L;
    if(x.seq){let from=ref;const max=2*x.G+(x.half?2*x.half+60:0)+30;
      for(const type of [...x.seq].reverse()){let b=null;for(const o of signs)if(o.t===type){const p=st(d,o.p);if(p[1]>=x.hw&&p[1]<=x.hw+30&&p[0]<from&&(!b||p[0]>b[0]))b=p}
        const lab=nm+' "'+SIGN[type][0]+'" sign ';
        if(!b){add(4,0,lab+'is missing or out of order.');from-=x.G}
        else{const g=from-b[0],ok=g>=x.G*.9&&g<=max;add(4,ok?4:2,lab+'sits '+Math.round(g)+' feet ahead of the next thing. The book wants about '+x.G+'.');from=b[0]}}}
    if(x.mode!=='open'){const ok=signs.some(o=>{const p=st(d,o.p);return o.t==='end'&&p[1]>=x.hw&&p[1]<=x.hw+30&&p[0]>=x.s1&&p[0]<=x.s1+600});add(2,ok?2:0,nm+' "End road work" sign '+(ok?'is up.':'is missing past the dig.'))}
  }
  if(runs.length){let bad=null;
    for(const r of runs){const L=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]);for(let i=0;i<=L;i+=4){const k=L?i/L:0,p=[r.a[0]+(r.b[0]-r.a[0])*k,r.a[1]+(r.b[1]-r.a[1])*k];
      for(const d in A.dirs){const x=A.dirs[d],t=st(d,p)[1],i2=Math.floor(t/12);if(t>0&&i2<x.n&&!x.blk.includes(i2)&&t-12*i2>3&&t-12*i2<9)bad=d}}}
    add(12,bad?0:12,bad?'Cones are sitting in an open '+DIR[bad].name.toLowerCase()+' lane. Somebody just adopted one with their bumper.':'Every open lane is still open.',bad)}
  const inRoad=flags.some(o=>{for(const d in A.dirs){const t=st(d,o.p)[1];if(t>=0&&t<A.dirs[d].hw)return true}return false});
  if(flags.length)add(8,inRoad?0:8,inRoad?'A flagger is standing in a lane. The shoulder is right there.':'No flagger is standing in a lane.',inRoad);
  if(job.ns&&job.ctl!=='none'){const w=job.ctl==='signal'?'signal':'stop signs';
    if(A.off)add(12,plan.off?12:0,plan.off?'The '+w+' '+(job.ctl==='signal'?'is':'are')+' out of the argument, so the flaggers are in charge.':'You are flagging against a live '+(job.ctl==='signal'?'signal':'stop sign')+'. Only a uniformed officer gets to do that.');
    else if(!A.flagging){const ok=!plan.off&&!flags.length;add(6,ok?6:0,ok?'Nobody is flagging, so the '+w+' can keep working.':plan.off?'The '+w+' did not need to be shut down here.':'No flagger is needed here, and one would fight the '+w+'.')}
    else add(6,plan.off?0:6,plan.off?'The '+w+' did not need to be shut down here.':'The '+w+' can stay on. The dig is far enough away.')}
  gradeMore(job,A,plan,add,posts);
  const max=out.reduce((a,c)=>a+c.max,0),got=out.reduce((a,c)=>a+c.got,0);
  const full=out.every(c=>c.got>=c.max-.001),deadly=(A.off&&!plan.off)||out.some(c=>c.kill);
  return{score:full?100:Math.min(deadly?60:99,Math.floor(100*got/max)),deadly,checks:out,near:A.near&&(job.ew.n>1||job.ns.n>1)};
}
/* ---------- JOBS ---------- */
const R=(x,y,w,h)=>({x,y,w,h});
const corners=(a,b)=>[R(-a-95,-b-75,80,55),R(a+18,-b-90,110,70),R(-a-120,b+20,100,60),R(a+22,b+18,70,85)];
const JOBS=[
{id:'pothole',name:'Pothole with its own zip code',note:'Two lane street, 25. The eastbound lane is gone. Two flaggers, one paddle war.',ew:{n:1,v:25},ns:null,ctl:'none',work:R(-10,1,30,10),bld:[R(-150,30,90,50),R(60,-90,120,60)],trk:[]},
{id:'rightlane',name:'Right lane, wrong day',note:'Four lane road, 35, no cross street. The right eastbound lane is dug up.',ew:{n:2,v:35},ns:null,ctl:'none',work:R(0,13,60,10),bld:[R(-200,45,140,60),R(90,-120,160,75)],trk:[]},
{id:'pastlight',name:'Just past the light',note:'The dig is past the intersection, so the taper has to land before it. No tapers in the middle of a cross street.',ew:{n:2,v:35},ns:{n:1,v:25},ctl:'signal',work:R(130,13,50,10),bld:corners(12,24),trk:[]},
{id:'quarter',name:'The southeast quarter',note:'Two streets, 25, stop signs north and south. One quarter of the intersection is a hole.',ew:{n:1,v:25},ns:{n:1,v:25},ctl:'stop',work:R(1,1,11,11),bld:corners(12,12),trk:[]},
{id:'truck',name:'Somebody parked there',note:'A box truck is on the shoulder with its hazards on, which makes it legal in the driver\'s heart.',ew:{n:1,v:30},ns:{n:1,v:30},ctl:'signal',work:R(-11,1,10,10),bld:corners(12,12),trk:[R(45,-21,25,8)]},
{id:'bigcorner',name:'Corner of a big one',note:'Two four lane roads, 35. The southeast corner takes a lane from two directions. The signal stays on.',ew:{n:2,v:35},ns:{n:2,v:35},ctl:'signal',work:R(13,13,10,10),bld:corners(24,24),trk:[]},
{id:'fiber',name:'Fiber in the freaking middle',note:'A manhole dead center in a four lane crossing. It takes the inside lane from everybody.',ew:{n:2,v:35},ns:{n:2,v:35},ctl:'signal',work:R(-7,-7,14,14),hole:1,bld:corners(24,24),trk:[]},
{id:'graveyard',name:'Graveyard shift',note:'Night, two lane street, 25. Two flaggers, and nobody can see either one until you light them up.',ew:{n:1,v:25},ns:null,ctl:'none',work:R(20,1,24,10),bld:[R(-150,34,90,50),R(60,-94,120,60)],trk:[],night:1},
{id:'sidewalk',name:'Everybody walks here',note:'The dig eats the right lane and the sidewalk with it. People on foot need a way around, or they will invent one.',ew:{n:2,v:35},ns:{n:1,v:25},ctl:'signal',work:R(140,20,40,14),bld:corners(12,24),trk:[],ped:1},
{id:'circus',name:'The whole circus',note:'Night, stop signs, people walking, and a fire truck that does not care about your cones.',ew:{n:1,v:30},ns:{n:1,v:25},ctl:'stop',work:R(40,7,30,15),bld:[R(-107,-87,80,55),R(30,-102,110,70),R(-132,32,100,60),R(84,32,70,85)],trk:[],night:1,ped:1,em:1}];
JOBS.forEach((j,i)=>j.seed=i+3);
const blank=()=>({name:'My intersection',seed:1+Math.floor(Math.random()*9999),note:'',ew:{n:2,v:35},ns:{n:1,v:25},ctl:'signal',work:R(-40,13,24,10),bld:corners(12,24),trk:[]});
/* ---------- PURPLE PHONE EDIT: SCENERY AND UTILITIES ----------
   Colors are the standard locate paint colors. Positions are invented for the game. */
const UTIL={electric:['Buried electric','#d42a2a','E'],gas:['Gas main','#c99700','G'],fiber:['Fiber and phone','#ee6c00','F'],water:['Water main','#1f6fd1','W'],sewer:['Sewer','#22863a','S'],storm:['Storm drain','#22863a','D'],reclaim:['Reclaimed water','#8a3fc0','R']};
const LAYERS=[['Above ground',[['bld','Buildings'],['trees','Trees'],['power','Power lines'],['lights','Street lights'],['hyd','Hydrants'],['walk','Sidewalks and crosswalks']]],['Under the road',Object.keys(UTIL).map(k=>[k,UTIL[k][0],UTIL[k][1]])]];
let scKey='',scVal=null;
function scene(j){const key=JSON.stringify([j.seed,j.bare,j.ew.n,j.ns&&j.ns.n,j.bld,j.add]);if(key===scKey)return scVal;
  let a=(j.seed||1)*2654435761>>>0;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const S={trees:[],power:[],util:[],lights:[],hyd:[]},F=3000;
  if(!j.bare)for(const rd of j.ns?['ew','ns']:['ew']){const hw=j[rd].n*LW,ch=j.ns?j[rd==='ew'?'ns':'ew'].n*LW:0,p=(s,t)=>rd==='ew'?[s,t]:[t,s];
    const U=(k,t)=>S.util.push({k,a:p(-F,t),b:p(F,t)});
    U('water',hw-3);U('gas',-(hw-4));U('sewer',j.hole?-4:3);U('storm',hw+2);U('electric',-(hw+8));U('fiber',j.hole?0:hw+10);if(rd==='ns')U('reclaim',-(hw+4));
    if(rd==='ew'||j.ns.n>1){const off=-(hw+13),q=[];for(let s=-2100;s<=2100;s+=140)q.push(p(Math.abs(s)<ch+20?(s<0?-1:1)*(ch+24):s,off));S.power.push(q)}
    for(let s=-2000,i=0;s<=2000;s+=170,i++)if(Math.abs(s)>ch+25)S.lights.push({p:p(s,(i%2?1:-1)*(hw+9.5)),q:p(s,(i%2?1:-1)*(hw-1))});
    for(const s of[-420,ch+34,560])S.hyd.push(p(s,hw+7));
    for(const side of[-1,1])for(let s=-2100;s<2100;s+=60+rnd()*110){const r=6+rnd()*5,t=side*(hw+24+rnd()*16),q=p(s,t);if(Math.abs(s)<ch+30+r)continue;if(j.bld.some(b=>q[0]>b.x-r-3&&q[0]<b.x+b.w+r+3&&q[1]>b.y-r-3&&q[1]<b.y+b.h+r+3))continue;S.trees.push([q[0],q[1],r])}}
  const d=j.add||{};S.trees.push(...d.trees||[]);S.util.push(...d.util||[]);for(const w of d.power||[]){const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),n=Math.max(1,Math.round(L/140)),q=[];for(let i=0;i<=n;i++)q.push([w.a[0]+(w.b[0]-w.a[0])*i/n,w.a[1]+(w.b[1]-w.a[1])*i/n]);S.power.push(q)}
  scKey=key;return scVal=S}
const underDig=j=>{const w=j.work;return[...new Set(scene(j).util.filter(u=>segRect(u.a,u.b,w)).map(u=>u.k))]};
const overDig=j=>{const w=j.work,q=R(w.x-15,w.y-15,w.w+30,w.h+30);return scene(j).power.some(l=>l.some((p,i)=>i&&segRect(l[i-1],p,q)))};
/* ---------- STATE ---------- */
const $=id=>document.getElementById(id);
const store={get(k,f){try{const v=JSON.parse(localStorage.getItem('dtflagging.'+k));return v==null?f:v}catch(e){return f}},set(k,v){try{localStorage.setItem('dtflagging.'+k,JSON.stringify(v));return true}catch(e){return false}}};
const on=Object.assign({},...LAYERS.flatMap(l=>l[1].map(q=>({[q[0]]:true}))),store.get('layers',{}));
let job,plan,mode='job',tool='move',signType='work',utilType='water',hist=[],view={x:0,y:0,z:1},trace=false,graded=false,wide=false,siteId=null,drag=null,ruler=null,book=null;
const clone=o=>JSON.parse(JSON.stringify(o));
const snapNow=()=>{hist.push(clone({job,plan}));if(hist.length>60)hist.shift()};
function changed(){book=null;graded=mode==='craft';if(mode==='job'){trace=false;store.set('plan.'+job.id,plan)}else store.set('draft',{job,plan,siteId});if(open_==='result')shut();if(sim)simStart(level);ui();draw()}
function sane(j){const num=(v,a,b,f)=>Number.isFinite(+v)?Math.min(b,Math.max(a,+v)):f,rd=r=>({n:num(r&&r.n,1,2,1)|0,v:SSD[r&&r.v]?+r.v:25}),rc=q=>R(num(q.x,-3000,3000,0),num(q.y,-3000,3000,0),num(q.w,4,600,20),num(q.h,4,600,20));
  const pt=a=>Array.isArray(a)&&a.length>=2&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<5000),D=j.add||{},A=a=>(Array.isArray(a)?a:[]).slice(0,80);
  return{night:j.night?1:0,ped:j.ped?1:0,em:j.em?1:0,seed:num(j.seed,1,99999,1)|0,bare:j.bare?1:0,add:{trees:A(D.trees).filter(t=>pt(t)&&t.length===3).map(t=>[t[0],t[1],num(t[2],3,20,8)]),util:A(D.util).filter(u=>UTIL[u.k]&&pt(u.a)&&pt(u.b)),power:A(D.power).filter(u=>pt(u.a)&&pt(u.b))},name:String(j.name||'Shared zone').slice(0,60),note:'',ew:rd(j.ew),ns:j.ns?rd(j.ns):null,ctl:['signal','stop','none'].includes(j.ctl)?j.ctl:'none',work:rc(j.work||{}),hole:j.hole?1:0,bld:(j.bld||[]).slice(0,60).map(rc),trk:(j.trk||[]).slice(0,60).map(rc)}}
function sanePlan(p){const pt=a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<5000);
  return{off:!!(p&&p.off),objs:((p&&p.objs)||[]).slice(0,400).filter(o=>(o.k==='taper'||o.k==='line')?pt(o.a)&&pt(o.b):o.k==='sign'?SIGN[o.t]&&pt(o.p):o.k==='path'?pt(o.a)&&pt(o.b):['flag','tower','bar'].includes(o.k)&&pt(o.p))}}
function openJob(j){mode='job';job=clone(j);plan=sanePlan(store.get('plan.'+j.id,null));reset();store.set('last',j.id)}
function openCraft(j,p,id){mode='craft';job=sane(j);plan=sanePlan(p);siteId=id||null;reset()}
function reset(){night=job.night?true:mode==='craft'?false:store.get('night',false);hist=[];trace=false;graded=mode==='craft';tool='move';ruler=null;drag=null;book=null;wide=false;if(cam)leave();close_();simStart(level);ui();draw();say(job.name+'. '+(job.note||'Draw your own zone, then grade it against the book.'),9000)}
/* ---------- VIEW ---------- */
const cv=$('c'),g=cv.getContext('2d');let W=0,H=0,dpr=1;
function size(){dpr=Math.min(3,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;paint()}
const toS=p=>[(p[0]-view.x)*view.z+W/2,(p[1]-view.y)*view.z+H/2],toW=(x,y)=>[(x-W/2)/view.z+view.x,(y-H/2)/view.z+view.y];
function close_(){const w=job.work;view={x:job.ns?(w.x+w.w/2)/2:w.x+w.w/2,y:job.ns?(w.y+w.h/2)/2:0,z:Math.max(.6,(W||390)/330)}}
function whole(){const b=getBook();let a=[job.work.x,job.work.y,job.work.x+job.work.w,job.work.y+job.work.h];for(const o of [...b.objs,...plan.objs])for(const p of[o.a,o.b,o.p])if(p)a=[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])];
  view={x:(a[0]+a[2])/2,y:(a[1]+a[3])/2,z:Math.min(W/(a[2]-a[0]+80),H/(a[3]-a[1]+80),3)}}
const getBook=()=>book||(book=solve(job));
/* ---------- DRAWING ---------- */
const INK='#1d2b45',CONE='#d9480f',PEN='#1c64b8';
function ln(a,b){const p=toS(a),q=toS(b);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
function hatch(q,col,step){const a=toS([q.x,q.y]),w=q.w*view.z,h=q.h*view.z;g.save();g.beginPath();g.rect(a[0],a[1],w,h);g.clip();g.strokeStyle=col;g.lineWidth=1;g.beginPath();for(let i=-h;i<w;i+=step){g.moveTo(a[0]+i,a[1]+h);g.lineTo(a[0]+i+h,a[1])}g.stroke();g.restore()}
function box(q,fill,col,lw){const a=toS([q.x,q.y]);g.fillStyle=fill;g.fillRect(a[0],a[1],q.w*view.z,q.h*view.z);g.strokeStyle=col;g.lineWidth=lw;g.strokeRect(a[0],a[1],q.w*view.z,q.h*view.z)}
function cone(p,col){const s=toS(p);if(s[0]<-9||s[1]<-9||s[0]>W+9||s[1]>H+9)return;const r=Math.max(2.4,1.3*view.z);g.fillStyle=col;g.beginPath();g.moveTo(s[0],s[1]-r*1.3);g.lineTo(s[0]+r,s[1]+r);g.lineTo(s[0]-r,s[1]+r);g.fill()}
const conesOf=o=>{const L=Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1]),v=runV(o),sp=o.k==='path'?9:o.k==='line'?2*v:L<=105?20:v,n=Math.max(1,Math.ceil(L/sp-.01)),r=[];for(let i=0;i<=n;i++)r.push([o.a[0]+(o.b[0]-o.a[0])*i/n,o.a[1]+(o.b[1]-o.a[1])*i/n]);return r};
/* PURPLE PHONE EDIT: layers on the paper */
function under(){const S=scene(job);if(on.walk){const D=job.ns?['E','W','N','S']:['E','W'];for(const d of D){const hw=job[DIR[d].road].n*LW,h=job.ns?job[DIR[d].road==='ew'?'ns':'ew'].n*LW:0;for(const[a,b]of h?[[-6000,-h-3],[h+3,6000]]:[[-6000,6000]]){const p=toS(xy(d,a,hw+3)),q=toS(xy(d,b,hw+9));g.fillStyle='rgba(150,160,178,.22)';g.fillRect(Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]))}
    if(h&&view.z>.5){g.strokeStyle='rgba(120,130,150,.5)';g.lineWidth=1.6*view.z;for(let t=2;t<hw;t+=4)ln(xy(d,-h-8.5,t),xy(d,-h-2,t))}}}
  for(const u of S.util)if(on[u.k]){const c=UTIL[u.k];g.strokeStyle=c[1];g.globalAlpha=.8;g.lineWidth=Math.max(1,Math.min(2.6,.7*view.z));g.setLineDash([9,5]);ln(u.a,u.b);g.setLineDash([]);g.globalAlpha=1;
    if(view.z>.45){const a=toS(u.a),b=toS(u.b),L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=[(b[0]-a[0])/L,(b[1]-a[1])/L],o=(Object.keys(UTIL).indexOf(u.k)*37)%170,s0=Math.max(0,(W/2-a[0])*e[0]+(H/2-a[1])*e[1]-600);const k0=Math.ceil((s0-o)/190);for(let k=k0;k<k0+8;k++){const s=o+k*190;if(s>L||s<0)continue;const x=a[0]+e[0]*s,y=a[1]+e[1]*s;g.fillStyle='#fcfdf6';g.fillRect(x-6,y-6,12,12);g.fillStyle=c[1];g.font='700 11px Verdana,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(c[2],x,y+.5)}}}}
function over(){const S=scene(job),vis=(p,m)=>{const s=toS(p);return s[0]>-m&&s[1]>-m&&s[0]<W+m&&s[1]<H+m?s:null};
  if(on.hyd)for(const h of S.hyd){const s=vis(h,9);if(s){const r=Math.max(2.5,1.2*view.z);g.fillStyle='#d42a2a';g.fillRect(s[0]-r,s[1]-r/2,2*r,r);g.fillRect(s[0]-r/2,s[1]-r,r,2*r)}}
  if(on.lights&&view.z>.25)for(const l of S.lights){const s=vis(l.p,40);if(s){g.strokeStyle='#7d889c';g.lineWidth=1.3;ln(l.p,l.q);g.fillStyle='#7d889c';g.beginPath();g.arc(s[0],s[1],Math.max(1.6,.7*view.z),0,7);g.fill()}}
  if(on.trees)for(const t of S.trees){const s=vis(t,40);if(!s)continue;const r=Math.max(2,t[2]*view.z);g.fillStyle='rgba(150,190,120,.45)';g.strokeStyle='#4e7a3a';g.lineWidth=1.1;g.beginPath();if(r<6)g.arc(s[0],s[1],r,0,7);else for(let i=0;i<=8;i++){const a=i*Math.PI/4,b=a-Math.PI/8;i?g.quadraticCurveTo(s[0]+r*1.22*Math.cos(b),s[1]+r*1.22*Math.sin(b),s[0]+r*.88*Math.cos(a),s[1]+r*.88*Math.sin(a)):g.moveTo(s[0]+r*.88,s[1])}g.fill();g.stroke();if(r>6){g.fillStyle='#7a5b3a';g.beginPath();g.arc(s[0],s[1],r*.13,0,7);g.fill()}}
  if(on.power)for(const l of S.power){g.strokeStyle='#5a4632';g.lineWidth=1;for(let i=1;i<l.length;i++)ln(l[i-1],l[i]);for(const p of l){const s=vis(p,20);if(!s)continue;const r=Math.max(2.2,1*view.z);g.fillStyle='#7a5b3a';g.beginPath();g.arc(s[0],s[1],r,0,7);g.fill();if(view.z>.5){const a=l[0],b=l[l.length-1],h=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]),k=4*view.z;g.beginPath();h?(g.moveTo(s[0],s[1]-k),g.lineTo(s[0],s[1]+k)):(g.moveTo(s[0]-k,s[1]),g.lineTo(s[0]+k,s[1]));g.lineWidth=1.6;g.stroke()}}}}
function carsOn(){if(!sim)return;for(const c of sim.cars){const hwd=c.em&&c.em!=='cop'?4:3.2,a=toS(xy(c.d,c.s,c.t-hwd)),b=toS(xy(c.d,c.s-c.len,c.t+hwd));let x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);if(x>W||y>H||x+w<0||y+h<0)continue;const m=3.2;if(w<m){x-=(m-w)/2;w=m}if(h<m){y-=(m-h)/2;h=m}g.fillStyle=c.a<-3&&!c.em?'#f0787a':c.col;g.strokeStyle=INK;g.lineWidth=1;g.fillRect(x,y,w,h);if(view.z>.5){g.strokeRect(x,y,w,h);const p=toS(xy(c.d,c.s-c.len*.28,c.t-2.6)),q=toS(xy(c.d,c.s-c.len*.42,c.t+2.6));g.fillStyle='#37445e';g.fillRect(Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]))}}}
function road(){const ew=job.ew.n*LW,ns=job.ns?job.ns.n*LW:0,F=6000,c=10,o=ns+c,pw='#fcfdf6';g.fillStyle=pw;
  const fr=(x,y,w,h)=>{const a=toS([x,y]);g.fillRect(a[0],a[1],w*view.z,h*view.z)};
  fr(-F,-ew,2*F,2*ew);if(job.ns)fr(-ns,-F,2*ns,2*F);
  g.strokeStyle=INK;g.lineWidth=Math.max(1.4,Math.min(3,.5*view.z));
  if(!job.ns){ln([-F,-ew],[F,-ew]);ln([-F,ew],[F,ew])}
  else for(const sx of[-1,1])for(const sy of[-1,1]){const a=toS([sx*F,sy*ew]),b=toS([sx*(ns+c),sy*ew]),k=toS([sx*ns,sy*ew]),e=toS([sx*ns,sy*(ew+c)]),f=toS([sx*ns,sy*F]);
    g.fillStyle=pw;g.beginPath();g.moveTo(b[0],b[1]);g.quadraticCurveTo(k[0],k[1],e[0],e[1]);g.lineTo(k[0],k[1]);g.fill();
    g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.quadraticCurveTo(k[0],k[1],e[0],e[1]);g.lineTo(f[0],f[1]);g.stroke()}
  const seg=(d,s0,s1)=>{const n=job[DIR[d].road].n,k=.5;g.lineWidth=Math.max(.9,.35*view.z);g.strokeStyle='#b8860b';g.setLineDash([]);ln(xy(d,s0,k),xy(d,s1,k));
    g.strokeStyle='#7a859b';g.setLineDash([10*view.z,30*view.z]);for(let i=1;i<n;i++)ln(xy(d,s0,12*i),xy(d,s1,12*i));g.setLineDash([])};
  for(const d of job.ns?['E','W','N','S']:['E','W']){const h=job.ns?(DIR[d].road==='ew'?ns:ew)+c:0;if(h){seg(d,-F,-h);seg(d,h,F)}else seg(d,-F,F);
    const hw=job[DIR[d].road].n*LW;if(h&&job.ctl!=='none'&&(job.ctl==='signal'||DIR[d].road==='ns')){g.strokeStyle=INK;g.lineWidth=Math.max(2,1.5*view.z);ln(xy(d,-h-2,1),xy(d,-h-2,hw-1))}
    if(view.z>.5){for(let i=0;i<job[DIR[d].road].n;i++){const p=toS(xy(d,-(h||0)-45,12*i+6)),u=DIR[d].u,L=4*view.z;g.strokeStyle='#9aa4b6';g.lineWidth=Math.max(1,.5*view.z);g.beginPath();g.moveTo(p[0]-u[0]*L,p[1]-u[1]*L);g.lineTo(p[0]+u[0]*L,p[1]+u[1]*L);for(const m of[-1,1]){g.moveTo(p[0]+u[0]*L,p[1]+u[1]*L);g.lineTo(p[0]+u[0]*L*.3+u[1]*m*L*.45,p[1]+u[1]*L*.3+u[0]*m*L*.45)}g.stroke()}}
    if(h&&(job.ctl==='signal'||(job.ctl==='stop'&&DIR[d].road==='ns'))){const p=toS(xy(d,-h,hw+4)),r=Math.max(4,2*view.z);
      if(job.ctl==='signal'){g.fillStyle='#fffef8';g.strokeStyle=INK;g.lineWidth=1.2;g.fillRect(p[0]-r,p[1]-r*2,2*r,r*4);g.strokeRect(p[0]-r,p[1]-r*2,2*r,r*4);['#c92a2a','#e0a800','#2b8a3e'].forEach((q,i)=>{const sg=sig(d);g.fillStyle=plan.off||(sg&&sg!=='ryg'[i])?'#c5cad4':q;g.beginPath();g.arc(p[0],p[1]+(i-1)*r*1.25,r*.5,0,7);g.fill()})}
      else{oct(p,r*1.5,plan.off?'#c5cad4':'#c92a2a')}
      if(plan.off){g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.moveTo(p[0]-r*1.4,p[1]-r*1.8);g.lineTo(p[0]+r*1.4,p[1]+r*1.8);g.moveTo(p[0]+r*1.4,p[1]-r*1.8);g.lineTo(p[0]-r*1.4,p[1]+r*1.8);g.stroke()}}}
}
function oct(p,r,col){g.fillStyle=col;g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;g.lineTo(p[0]+r*Math.cos(a),p[1]+r*Math.sin(a))}g.fill()}
function runV(o){return Math.abs(o.a[0]-o.b[0])>=Math.abs(o.a[1]-o.b[1])||!job.ns?job.ew.v:job.ns.v}
function obj(o,col){if(objMore(o,col))return;
  if(o.k==='taper'||o.k==='line'){const L=Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1]),v=runV(o),sp=o.k==='line'?2*v:L<=105?20:v,n=Math.max(1,Math.ceil(L/sp-.01));
    g.strokeStyle=col||CONE;g.globalAlpha=.55;g.lineWidth=1.3;ln(o.a,o.b);g.globalAlpha=1;for(let i=0;i<=n;i++)cone([o.a[0]+(o.b[0]-o.a[0])*i/n,o.a[1]+(o.b[1]-o.a[1])*i/n],col||CONE)}
  else if(o.k==='sign'){const s=toS(o.p),r=Math.max(12,3*view.z);g.fillStyle=col?'#e4eefb':'#ff9f1c';g.strokeStyle=col||INK;g.lineWidth=1.4;g.beginPath();
    if(o.t==='end')g.rect(s[0]-r*1.15,s[1]-r*.6,r*2.3,r*1.2);else{g.moveTo(s[0],s[1]-r);g.lineTo(s[0]+r,s[1]);g.lineTo(s[0],s[1]+r);g.lineTo(s[0]-r,s[1]);g.closePath()}g.fill();g.stroke();
    g.fillStyle=col||INK;g.font='700 '+r*.72+'px Verdana,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(SIGN[o.t][1],s[0],s[1]+.5)}
  else{const s=toS(o.p),r=Math.max(8,2.4*view.z),c=col||'#1f7a3a';g.strokeStyle=c;g.fillStyle=c;g.lineWidth=2.2;g.beginPath();g.arc(s[0],s[1]-r*.9,r*.4,0,7);g.fill();g.beginPath();g.moveTo(s[0],s[1]-r*.5);g.lineTo(s[0],s[1]+r*.4);g.lineTo(s[0]-r*.4,s[1]+r*1.1);g.moveTo(s[0],s[1]+r*.4);g.lineTo(s[0]+r*.4,s[1]+r*1.1);g.moveTo(s[0],s[1]-r*.1);g.lineTo(s[0]+r*.85,s[1]-r*.3);g.stroke();oct([s[0]+r*1.05,s[1]-r*.75],r*.55,col||(sim&&sim.Z&&sim.Z.go===dirAt(o.p)?'#ff9f1c':'#c92a2a'))}
}
let queued=false;function draw(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;paint()})}}
function paint(){if(!W||!job)return;if(cam&&paint3())return;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#f4f8ea';g.fillRect(0,0,W,H);
  const sq=view.z>.7?10:view.z>.14?50:250,a=toW(0,0),b=toW(W,H);
  road();
  for(const[st_,col,lw]of[[sq,'rgba(120,170,90,.28)',1],[sq*5,'rgba(90,145,65,.42)',1.2]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();for(let x=Math.ceil(a[0]/st_)*st_;x<b[0];x+=st_){const p=(x-view.x)*view.z+W/2;g.moveTo(p,0);g.lineTo(p,H)}for(let y=Math.ceil(a[1]/st_)*st_;y<b[1];y+=st_){const p=(y-view.y)*view.z+H/2;g.moveTo(0,p);g.lineTo(W,p)}g.stroke()}
  under();
  if(on.bld)for(const q of job.bld){box(q,'rgba(255,254,248,.85)',INK,1.6);hatch(q,'rgba(29,43,69,.38)',8)}
  for(const q of job.trk){box(q,'#dfe5ee',INK,1.6);const m=q.w>=q.h;g.strokeStyle=INK;m?ln([q.x+q.w*.25,q.y],[q.x+q.w*.25,q.y+q.h]):ln([q.x,q.y+q.h*.25],[q.x+q.w,q.y+q.h*.25])}
  const w=job.work;box(w,'rgba(217,72,15,.16)',CONE,2);hatch(w,'rgba(217,72,15,.6)',6);
  for(const p of[[w.x,w.y],[w.x+w.w,w.y],[w.x,w.y+w.h],[w.x+w.w,w.y+w.h]])cone(p,CONE);
  if(job.hole){const p=toS([w.x+w.w/2,w.y+w.h/2]);g.fillStyle='#fffef8';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(p[0],p[1],Math.max(3,2*view.z),0,7);g.fill();g.stroke()}
  carsOn();over();if(night)dark2();lifeOn();
  for(const o of plan.objs)obj(o);
  if(trace){g.fillStyle='rgba(255,255,255,.45)';g.fillRect(0,0,W,H);for(const o of getBook().objs)obj(o,PEN)}
  if(drag&&drag.rect){box(drag.rect,'rgba(28,100,184,.15)',PEN,2)}
  if(drag&&drag.obj)drag.obj.k==='util'?(g.strokeStyle=drag.obj.c,g.lineWidth=2.5,ln(drag.obj.a,drag.obj.b)):obj(drag.obj);
  const m=drag&&drag.rule||ruler;if(m){g.strokeStyle=PEN;g.lineWidth=2;g.setLineDash([6,4]);ln(m.a,m.b);g.setLineDash([])}
  if(drag&&drag.lens&&drag.pt)lens();
  readout(sq);
}
function lens(){const s=toS(drag.pt),r=52,cx=s[0]<W/2?W-r-60:r+10,cy=r+44;g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();g.fillStyle='#fff';g.fillRect(cx-r,cy-r,2*r,2*r);const k=2.6,h=r/k;g.setTransform(1,0,0,1,0,0);g.drawImage(cv,(s[0]-h)*dpr,(s[1]-h)*dpr,2*h*dpr,2*h*dpr,(cx-r)*dpr,(cy-r)*dpr,2*r*dpr,2*r*dpr);g.setTransform(dpr,0,0,dpr,0,0);g.restore();g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke()}
function readout(sq){let t='1 square = '+sq+' ft';const o=drag&&drag.obj,m=drag&&drag.rule||ruler;
  if(o&&o.a)t=(o.k==='taper'?'Taper ':o.k==='line'?'Cones ':'Line ')+Math.round(Math.max(Math.abs(o.a[0]-o.b[0]),Math.abs(o.a[1]-o.b[1])))+' ft';
  else if(drag&&drag.rect)t=Math.round(drag.rect.w)+' by '+Math.round(drag.rect.h)+' ft';
  else if(m)t='Ruler '+Math.round(Math.hypot(m.a[0]-m.b[0],m.a[1]-m.b[1]))+' ft';$('read').textContent=t}
