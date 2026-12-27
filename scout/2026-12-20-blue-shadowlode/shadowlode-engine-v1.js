'use strict';
// BLUE PHONE EDIT: Shadowlode mine engine, version one. No drawing in here.
(function(root){
const W=128,H=88,N=W*H,GY=54;                       // GY is the ground row
const SKY=0,SOFT=1,HARD=2,EDGE=3,OPEN=4,DEBRIS=5;   // what fills a cell
const ORES=['','coal','iron','copper','gold'],PRICE=[0,3,5,8,25];
const YARD=22,DUMP=17;                              // camp columns
const LAMP=170,PILEMAX=6,LEVEL=6,COLUMN=9;
const NAMES='Mort Gus Ink Soot Pip Vern Dusk Otis Clem Bram Nib Fitch Moss Hob Ash Dell Rook Tam Wick Jory Slate Burl Fen Knox Lum Perk Grub Odd Zeke Bolt Cob Dirk Ebb Finn Gil Hank Ike Jeb Kit Lark'.split(' ');
const HIRE={miner:45,engineer:60,hauler:35,logger:30};

function rng(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

class Mine{
 constructor(seed){
  this.seed=seed;this.r=rng(seed);
  for(const k of ['t','ore','stain','seen','nodig','timber','ladder','plat','rail','owner','waste'])this[k]=new Uint8Array(N);
  this.piles=new Uint8Array(N*5);this.age=new Float32Array(N);
  this.claim=new Int32Array(N).fill(-1);
  this.ground=new Int16Array(W);
  this.time=0;this.money=140;this.wood=40;this.pitch=24;this.steel=12;
  this.pile=[0,0,0,0,0];this.dumped=0;this.earned=0;this.dug=0;this.falls=0;
  this.focus=0;this.sites=[];this.men=[];this.nid=0;this.log=[];this.fx=[];
  this.wagon=40;this.secs=0;this.rev=0;this.demand=null;this.stress=new Float32Array(N);
  this.dist=new Int32Array(N);this.prev=new Int32Array(N);this.q=new Int32Array(N);
  this.oref=new Uint8Array(N);
 }
 static fresh(seed){
  const m=new Mine(seed);m.makeMountain();m.makeVeins();
  const x=m.footLeft();m.addSite(x,GY-1,1,true);
  for(const [job,n] of [['miner',4],['engineer',2],['hauler',3],['logger',1]])for(let i=0;i<n;i++)m.addMan(job);
  m.say('The crew is heading in.');return m;
 }
 say(s){this.log.push(s);if(this.log.length>30)this.log.shift();}
 // ---------- mountain ----------
 makeMountain(){
  const r=this.r,g=this.ground,L=32,R=W-8,P=66+Math.floor(r()*14),top=9;
  const ctl=[[L,GY],[L+9,GY-8],[P-13,GY-29],[P,top],[P+10,top+7],[R-14,GY-15],[R,GY]];
  for(let x=0;x<W;x++){
   let y=GY;
   if(x>L&&x<R){let i=0;while(ctl[i+1][0]<x)i++;const a=ctl[i],b=ctl[i+1],u=(x-a[0])/(b[0]-a[0]);y=a[1]+(b[1]-a[1])*u+Math.sin(x*.7+this.seed)*1.1+Math.sin(x*.31)*1.4;}
   g[x]=Math.min(GY,Math.round(y));
  }
  for(let k=0;k<3;k++){for(let x=1;x<W;x++)g[x]=Math.max(g[x-1]-1,Math.min(g[x-1]+1,g[x]));for(let x=W-2;x>=0;x--)g[x]=Math.max(g[x+1]-1,Math.min(g[x+1]+1,g[x]));}
  const blobs=[];for(let i=0;i<34;i++)blobs.push([r()*W,r()*H,3+r()*7,2+r()*4]);
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){
   const c=y*W+x;
   if(y<g[x]){this.t[c]=SKY;this.seen[c]=1;continue;}
   if(y>=H-2||x<2||x>=W-2){this.t[c]=EDGE;continue;}
   let hard=(y-g[x])>12+4*Math.sin(x*.2);
   for(const b of blobs)if(((x-b[0])/b[2])**2+((y-b[1])/b[3])**2<1)hard=!hard;
   this.t[c]=hard?HARD:SOFT;
   if(y===g[x])this.seen[c]=1;
  }
 }
 footLeft(){for(let x=30;x<W-8;x++){let ok=true;for(let i=0;i<8;i++)if(this.ground[x+i]>=GY)ok=false;if(ok)return x;}return 40;}
 // ---------- veins: planted deep, grown crooked toward the surface ----------
 putOre(x,y,rad,k){
  const R=Math.ceil(rad);
  for(let dx=-R;dx<=R;dx++)for(let dy=-R;dy<=R;dy++){
   if(dx*dx+dy*dy>rad*rad+.3)continue;
   const a=Math.round(x)+dx,b=Math.round(y)+dy;if(a<3||a>=W-3||b<2||b>=H-3)continue;
   const c=b*W+a;if((this.t[c]===SOFT||this.t[c]===HARD)&&!this.ore[c]&&b>this.ground[a])this.ore[c]=k;
  }
 }
 grow(k,x,y,tx,ty,fat,depth){
  const r=this.r;let ang=Math.atan2(ty-y,tx-x),gap=0;const total=Math.hypot(tx-x,ty-y)||1;
  for(let i=0;i<220;i++){
   const left=Math.hypot(tx-x,ty-y);if(left<1.5)break;
   const want=Math.atan2(ty-y,tx-x);let d=Math.atan2(Math.sin(want-ang),Math.cos(want-ang));
   ang+=d*.18+(r()-.5)*(k===1?.35:k===3?1.1:.75);
   x+=Math.cos(ang)*.8;y+=Math.sin(ang)*(k===1?.45:.8);
   if(x<4||x>W-5||y<3||y>H-5)break;
   const u=left/total,w=Math.max(.35,fat*(.3+.7*u)*(.65+.6*Math.sin(i*.33+k)));
   if(gap>0)gap--;else{this.putOre(x,y,w,k);if(r()<(k===4?.07:.018))gap=2+Math.floor(r()*3);}
   if(depth>0&&r()<(k===3?.055:.022)){const s=r()<.5?1:-1,a=ang+s*(.6+r()*.7),l=7+r()*13;this.grow(k,x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,fat*.6,depth-1);}
  }
 }
 pocket(k,x,y,fat){for(let i=0;i<4;i++)this.putOre(x+(this.r()-.5)*4,y+(this.r()-.5)*3,fat*(.7+this.r()*.5),k);}
 makeVeins(){
  const r=this.r,foot=this.footLeft();
  // a first iron tip always crosses the first level, a short dig from the entrance
  const plan=[[2,58+r()*8,60+r()*8,foot+10+r()*3,GY-2,1.5],[1,74+r()*8,GY-9,foot+18,GY-6,1.3],[3,78+r()*10,58+r()*9,60+r()*8,28,1.1],
   [2,92+r()*8,50+r()*8,W-24,40,1.6],[4,68+r()*12,70+r()*8,56+r()*10,GY-6,.75],[4,88+r()*8,34+r()*8,84,20,.7],[3,46+r()*8,72+r()*6,50,GY-1,1.1],[1,96+r()*6,66+r()*8,72,60,1.4]];
  for(const [k,x,y,tx,ty,f] of plan){this.pocket(k,x,y,f*1.7);this.grow(k,x,y,tx,ty,f,2);}
  for(let c=0;c<N;c++)if(this.ore[c]){const x=c%W,y=c/W|0;for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const a=x+dx,b=y+dy;if(a<0||a>=W||b<0||b>=H)continue;const n=b*W+a;if(!this.ore[n]&&this.t[n]>=SOFT&&this.t[n]<=HARD&&!this.stain[n])this.stain[n]=this.ore[c];}}
 }
 // ---------- cells ----------
 open(c){const t=this.t[c];return t===SKY||t===OPEN;}
 solid(c){const t=this.t[c];return t!==SKY&&t!==OPEN;}
 stand(c){if(c<0||c>=N-W||!this.open(c))return false;return this.solid(c+W)||!!this.ladder[c]||!!this.plat[c]||!!this.ladder[c+W];}
 near(c,out){ // every step a man can take from here
  let n=0;const x=c%W,up=c-W,dn=c+W;
  for(const s of [-1,1]){
   if(x+s<1||x+s>=W-1)continue;const a=c+s;
   if(this.open(a)){if(this.stand(a))out[n++]=a;if(!this.plat[a]&&this.open(a+W)&&this.stand(a+W))out[n++]=a+W;}
   if(up>=W&&this.open(up)&&!this.plat[up]&&this.stand(up+s))out[n++]=up+s;
  }
  if(up>=0&&(this.ladder[c]||this.ladder[up])&&this.open(up)&&this.stand(up)&&!this.plat[up]||up>=0&&this.ladder[c]&&this.open(up)&&this.stand(up))out[n++]=up;
  if(this.open(dn)&&(this.ladder[dn]||(this.ladder[c]&&!this.plat[c]&&this.stand(dn))))out[n++]=dn;
  return n;
 }
 flood(from){
  const {dist,prev,q}=this;dist.fill(-1);let h=0,t=0;q[t++]=from;dist[from]=0;prev[from]=-1;const o=this._o||(this._o=new Int32Array(12));
  while(h<t){const c=q[h++],n=this.near(c,o);for(let i=0;i<n;i++){const a=o[i];if(dist[a]<0){dist[a]=dist[c]+1;prev[a]=c;q[t++]=a;}}}
  this.qn=t;return t;
 }
 path(to){const p=[];let c=to;while(c>=0&&this.prev[c]!==-1){p.push(c);c=this.prev[c];}p.reverse();return p;}
 surf(x){return(this.ground[x]-1)*W+x;}
 // ---------- sites and crew ----------
 addSite(x,y,dir,free){
  if(!free){if(this.money<160)return'Opening a hole costs more than you have.';this.money-=160;}
  const s={x,y,dir,rail:0,id:this.sites.length};this.sites.push(s);
  this.men.filter(m=>m.job==='miner').forEach((m,i)=>m.site=i%this.sites.length);
  return'';
 }
 tryOpen(x){
  if(x<33||x>W-10)return'Tap the side of the mountain.';
  const y=this.ground[x]-1,l=this.ground[x-2],r=this.ground[x+2];
  if(l===r)return'Too flat to dig in there. Tap a slope.';
  const dir=l>r?1:-1;
  for(const s of this.sites)if(Math.abs(s.x-x)<5)return'Too close to a hole you already have.';
  let mx=x;for(let i=0;i<4&&this.ground[mx]>y;i++)mx+=dir;
  if(this.nodig[y*W+mx])return'That spot is marked no dig.';
  const e=this.addSite(mx,y,dir,false);if(!e)this.say('New hole opened.');return e;
 }
 addMan(job){
  const m={id:this.nid++,name:NAMES[this.men.length%NAMES.length]+(this.men.length>=NAMES.length?' the Next':''),job,skill:job==='miner'?.05+this.r()*.12:.2,
   c:this.surf(YARD-3+Math.floor(this.r()*7)),path:[],mv:0,from:0,lamp:LAMP,act:'idle',wait:this.r()*2,work:0,tgt:-1,cw:0,co:[0,0,0,0,0],kit:0,steel:0,site:0,trap:false,fall:0,face:1};
  m.from=m.c;if(job==='miner'){const n=this.men.filter(a=>a.job==='miner').length;m.site=n%Math.max(1,this.sites.length);}
  this.men.push(m);return m;
 }
 price(job){return Math.round(HIRE[job]*Math.pow(1.18,Math.max(0,this.men.filter(m=>m.job===job).length-2))/5)*5;}
 hire(job){const p=this.price(job);if(this.men.length>=60)return'The bunkhouse is full.';if(this.money<p)return'Not enough money.';this.money-=p;const m=this.addMan(job);this.say(m.name+' hired as '+job+'.');return'';}
 buy(what){
  const D={wood:[20,15],pitch:[10,12],steel:[10,30]}[what];if(this.money<D[1])return'Not enough money.';
  this.money-=D[1];this[what]+=D[0];return'';
 }
 // ---------- digging ----------
 settle(c){let n=0;while(this.open(c+W)&&!this.plat[c]&&n++<H)c+=W;return c;}
 pileAt(c){let s=this.waste[c];for(let k=1;k<5;k++)s+=this.piles[c*5+k];return s;}
 reveal(c){const x=c%W,y=c/W|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=x+dx,b=y+dy;if(a>=0&&a<W&&b>=0&&b<H)this.seen[b*W+a]=1;}}
 dig(c,site){
  const was=this.t[c],k=was===DEBRIS?0:this.ore[c];
  this.t[c]=OPEN;this.ore[c]=0;this.stain[c]=0;this.owner[c]=site+1;this.age[c]=0;this.dug++;
  if(this.timber[c+W])this.timber[c+W]=0;
  if(this.t[c-W]===SKY)this.plat[c-W]=1;                    // a deck so the hillside trail still goes across
  this.reveal(c);const p=this.settle(c);
  if(k)this.piles[p*5+k]=Math.min(250,this.piles[p*5+k]+1);else this.waste[p]=Math.min(250,this.waste[p]+1);
  // anything lying on the cell above drops too
  if(this.open(c-W)&&!this.plat[c-W]){this.waste[p]+=this.waste[c-W];this.waste[c-W]=0;for(let j=1;j<5;j++){this.piles[p*5+j]+=this.piles[(c-W)*5+j];this.piles[(c-W)*5+j]=0;}}
  this.rail[c-W]=0;this.rev++;return k;
 }
 oreField(){ // how close is ore we have already seen, through rock
  const f=this.oref;f.fill(0);const l=[];
  for(let c=0;c<N;c++)if(this.ore[c]&&this.seen[c]&&!this.nodig[c]&&this.t[c]<=HARD&&(!this.focus||this.ore[c]===this.focus)){f[c]=9;l.push(c);}
  for(let i=0;i<l.length;i++){const c=l[i],v=f[c]-3;if(v<=0)continue;for(const d of [1,-1,W,-W]){const n=c+d;if(n>=0&&n<N&&f[n]<v&&(this.t[n]===SOFT||this.t[n]===HARD)){f[n]=v;l.push(n);}}}
 }
 roofRun(c){ // unsupported width of the roof over this cell
  if(!this.solid(c-W))return 0;let a=c,b=c;
  while(this.open(a-1)&&this.solid(a-1-W)&&!this.timber[a])a--;
  while(this.open(b+1)&&this.solid(b+1-W)&&!this.timber[b])b++;
  return this.timber[c]?0:b-a+1;
 }
 limit(c){return this.t[c-W]===HARD?5:3;}
 pickDig(m){
  this.flood(m.c);this.oreField();const r=this.r,green=1-m.skill,rogue=r()<green*.22?13:1+5*green*green;const cand=[];let far=null;
  const digger=m.job==='miner';
  const st=this.sites[m.site]||this.sites[0];
  const anyTrap=this.men.some(a=>a.trap);
  for(let i=0;i<this.qn;i++){
   const s=this.q[i],sx=s%W,sy=s/W|0,under=this.t[s]===OPEN;
   const mouth=this.sites.find(a=>a.y===sy&&(sx===a.x-a.dir));
   if(!under&&!mouth)continue;
   const tr=[[1,0],[-1,0],[0,-1],[0,1]];
   if(under&&this.open(s-W)){tr.push([0,-2],[1,-1],[-1,-1]);}
   if(under){if(this.open(s+1))tr.push([1,1]);if(this.open(s-1))tr.push([-1,1]);}
   for(const [dx,dy] of tr){
    if(!under&&!(dy===0&&dx===mouth.dir))continue;
    const x=sx+dx,y=sy+dy,c=y*W+x,t=this.t[c];
    if(t!==SOFT&&t!==HARD&&t!==DEBRIS)continue;
    if(this.nodig[c]&&t!==DEBRIS)continue;
    if(!digger&&t!==DEBRIS)continue;
    if(this.claim[c]>=0&&this.claim[c]!==m.id)continue;
    const own=mouth&&!under?mouth.id:this.owner[s]-1;
    const o=this.sites[own]||st;
    const lead=(x-o.x)*o.dir;
    if(t!==DEBRIS&&(this.ground[x]>=GY||lead<0||((this.t[c-W]===SKY||this.t[c-W-W]===SKY)&&!(y===o.y&&lead<5))))continue;       // never peel the skin off the mountain
    if(dy===1&&dx===0&&(this.rail[s]||this.ladder[s]))continue;
    let v=-.3*Math.min(this.dist[s],22)+r()*rogue;
    if(own!==m.site)v-=14;
    if(t===DEBRIS)v+=anyTrap?40:9;
    else if(this.ore[c]&&this.seen[c]&&(!this.focus||this.ore[c]===this.focus))v+=24+this.ore[c];
    else if(this.oref[c]>0)v+=8+this.oref[c];
    else{
     if(this.stain[c]&&this.seen[c])v+=5;
     const lvl=(o.y-y)%LEVEL===0,col=lead>5&&lead%COLUMN===0;
     if(dy===0&&dx===o.dir&&y===o.y)v+=9;
     else if(dy===0&&lvl&&lead>4)v+=3;
     else if(dx===0&&col)v+=(dy<0?2:.5);
     else v-=dy>0?13:10;                                             // off the plan, only green guys do this
     if(dx!==0&&dy!==0)v-=3;
    }
    if(t!==DEBRIS){
     const pc=this.settle(s);if(this.pileAt(pc)>=PILEMAX)v-=30;
     const run=this.roofRun(s),cap=this.limit(s)+2+Math.round(4*green);
     if(run>cap)v-=26;
    }
    if(v>-16)cand.push({c,s,v});
   }
  }
  cand.sort((a,b)=>b.v-a.v);let best=null;
  for(let i=0;i<cand.length&&i<8;i++)if(this.safe(cand[i])){best=cand[i];break;}
  // ore we can see but nobody can reach becomes a request to the engineers
  if(!this.demand||this.demand.done){
   for(let c=0;c<N;c++)if(this.oref[c]===9&&this.claim[c]<0){
    for(const d of [1,-1,W,-W,W+W]){const a=c+d;if(a>0&&a<N&&this.t[a]===OPEN&&this.dist[a]<0){let ok=true;for(const e of [1,-1,W,-W])if(this.dist[c+e]>=0)ok=false;if(ok){far=a;break;}}}
    if(far!==null)break;
   }
   if(far!==null)this.demand={c:far,age:0};
  }
  return best;
 }
 // would digging here leave the digger in a pit he can't climb out of
 safe(k){
  if(this.t[k.c]===DEBRIS)return true;
  const men=this.men.filter(a=>Math.abs(a.c%W-k.s%W)<4&&Math.abs((a.c/W|0)-(k.s/W|0))<4&&!a.trap).map(a=>a.c);men.push(k.s);
  const old=this.t[k.c],pl=this.plat[k.c-W];this.t[k.c]=OPEN;if(this.t[k.c-W]===SKY)this.plat[k.c-W]=1;this.flood(this.surf(YARD));let ok=true;
  for(const c of men)if(this.dist[this.settle(c)]<0&&!this.stand(c)||this.stand(c)&&this.dist[c]<0)ok=false;
  this.t[k.c]=old;this.plat[k.c-W]=pl;
  if(!ok&&k.c===k.s+W&&!this.ladder[k.s])this.wantLadder=k.s;
  return ok;
 }
 // ---------- the build router: ladders go up and down, platforms go across ----------
 route(from,to){
  const cost=this._rc||(this._rc=new Int32Array(N)),pv=this._rp||(this._rp=new Int32Array(N));cost.fill(1e9);cost[from]=0;pv[from]=-1;
  const bk=[[from]];
  for(let d=0;d<bk.length&&d<400;d++){const l=bk[d];if(!l)continue;for(let i=0;i<l.length;i++){const c=l[i];if(cost[c]!==d)continue;if(c===to){const p=[];let a=c;while(a>=0){p.push(a);a=pv[a];}return p.reverse();}
   const x=c%W;for(const e of [1,-1,W,-W]){if((e===1&&x>=W-2)||(e===-1&&x<=1))continue;const a=c+e;if(a<W||a>=N-W||!this.open(a))continue;
    let w=1;if(e===W&&!this.ladder[a])w=4;else if(e===-W&&!this.ladder[c])w=4;else if((e===1||e===-1)&&!this.stand(a))w=5;
    if(this.t[a]===SKY&&!this.stand(a))w=60;
    const n=d+w;if(n<cost[a]){cost[a]=n;pv[a]=c;(bk[n]=bk[n]||[]).push(a);}}
   const o=this._o2||(this._o2=new Int32Array(12)),k=this.stand(c)?this.near(c,o):0;for(let j=0;j<k;j++){const a=o[j],n=d+1;if(n<cost[a]){cost[a]=n;pv[a]=c;(bk[n]=bk[n]||[]).push(a);}}
  }}
  return null;
 }
 nextLink(from,to){
  const p=this.route(from,to);if(!p)return null;
  for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],o=this._o3||(this._o3=new Int32Array(12)),n=this.near(a,o);let ok=false;for(let j=0;j<n;j++)if(o[j]===b)ok=true;if(ok)continue;
   if(b===a+W)return{kind:'ladder',c:b,s:a};
   if(b===a-W)return{kind:'ladder',c:a,s:a};
   return{kind:'platform',c:b,s:a};
  }
  return null;
 }
 pickBuild(m){
  this.flood(m.c);const jobs=[];const claimed=c=>this.men.some(a=>a!==m&&a.job==='engineer'&&a.tgt===c);
  if(m.trap){const l=this.nextLink(m.c,this.surf(YARD));return l&&this.dist[l.s]>=0&&m.kit>0?{...l,cost:1}:null;}
  const stuck=this.men.find(a=>a.trap&&a.pit&&this.dist[a.c]<0);
  if(stuck){const l=this.nextLink(m.c,stuck.c);if(l&&this.dist[l.s]>=0&&!claimed(l.c))return{...l,cost:1};}
  if(this.demand&&!this.demand.done){
   if(this.dist[this.demand.c]>=0||!this.open(this.demand.c))this.demand=null;
   else{const l=this.nextLink(m.c,this.demand.c);if(l&&this.dist[l.s]>=0){if(!claimed(l.c))return{...l,cost:1};}else if(!l)this.demand=null;}
  }
  let best=null,bs=-1e9;
  const wl=this.wantLadder;if(wl>0){if(this.ladder[wl]||this.dist[wl]<0)this.wantLadder=0;else if(!claimed(wl)){bs=11;best={kind:'ladder',c:wl,s:wl,cost:1};}}
  for(let i=0;i<this.qn;i++){
   const c=this.q[i];if(this.t[c]!==OPEN)continue;
   // a chimney: open above, rock on both sides
   if(!this.ladder[c]&&this.open(c-W)&&this.t[c-W]===OPEN&&this.solid(c-W-1)&&this.solid(c-W+1)&&!this.plat[c-W]&&!claimed(c)){const v=12-.2*this.dist[c];if(v>bs){bs=v;best={kind:'ladder',c,s:c,cost:1};}}
   // roof over this column
   let u=c,h=1;while(this.open(u-W)&&h<7&&!this.ladder[u]&&!this.plat[u-W]){u-=W;h++;}
   if(this.solid(c+W)&&this.solid(u-W)&&this.t[u-W]!==EDGE&&!this.timber[u]&&!claimed(u)){
    const run=this.roofRun(u),lim=this.limit(u);
    if(run>=lim){
     let a=u;while(this.open(a-1)&&this.solid(a-1-W)&&!this.timber[a-1])a--;
     const off=u-a+1,mid=Math.abs(off-Math.min(lim-1,Math.ceil(run/2)));
     const v=14+3*(run-lim)-2*mid-.25*this.dist[c]-h;
     if(v>bs){bs=v;best={kind:'timber',c:u,s:c,cost:h};}
    }
   }
  }
  if(m.steel>0||this.steel>0)for(const s of this.sites){
   let x=s.x;for(let i=0;i<60;i++,x+=s.dir){const c=s.y*W+x;if(this.rail[c])continue;if(this.t[c]===OPEN&&this.dist[c]>=0&&(this.solid(c+W)||this.plat[c])&&!this.ladder[c+W]){const v=6-.1*this.dist[c];if(v>bs&&!claimed(c)){bs=v;best={kind:'rail',c,s:c,cost:0};}}
    else if(this.t[c]===OPEN&&(this.dist[c-s.dir]>=0)&&this.open(c+W)&&!this.plat[c]&&i>0&&this.open(c+s.dir)){if(!claimed(c)&&8>bs){bs=8;best={kind:'platform',c,s:c-s.dir,cost:1};}}
    break;}
  }
  return best;
 }
 build(m,j){
  if(j.kind==='rail'){if(m.steel<1)return;m.steel--;this.rail[j.c]=1;}
  else{if(m.kit<j.cost)return;m.kit-=j.cost;if(j.kind==='timber'){this.timber[j.c]=1;}else if(j.kind==='ladder')this.ladder[j.c]=1;else this.plat[j.c]=1;}
  m.skill=Math.min(1,m.skill+.004);this.rev++;
 }
 // ---------- roof ----------
 roofs(){
  this.stress.fill(0);
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
   const c=y*W+x;if(this.t[c]!==OPEN||this.solid(c-W)===false)continue;
   let e=x;while(e<W-2&&this.t[y*W+e]===OPEN&&this.solid((y-1)*W+e)&&!this.timber[y*W+e])e++;
   const n=e-x;if(n<=0)continue;
   let lim=5,tall=0;for(let i=x;i<e;i++){if(this.t[(y-1)*W+i]!==HARD)lim=3;let h=0;while(h<9&&this.open((y+h)*W+i))h++;tall=Math.max(tall,h);}
   const over=n-lim+(n>lim?Math.max(0,tall-2)*.4:0);
   if(over>0){
    for(let i=x;i<e;i++){this.stress[y*W+i]=Math.min(1,over/6);this.age[y*W+i]+=1;}
    const mid=y*W+((x+e)>>1);
    if(this.age[mid]>20&&this.r()<.0016*over*over){this.cave(y,x,e);}
   }
   x=Math.max(x,e-1);
  }
 }
 cave(y,x,e){
  const n=Math.min(e-x,2+Math.floor(this.r()*4)),a=x+Math.floor(this.r()*(e-x-n+1));let any=false;
  for(let i=a;i<a+n;i++){
   let c=y*W+i;const f=this.settle(c);
   if(this.sites.some(s=>s.y===(f/W|0)&&Math.abs(s.x-(f%W))<1))continue;
   this.t[f]=DEBRIS;this.age[f]=0;this.rail[f]=0;this.ladder[f]=0;this.plat[f]=0;this.waste[f]=0;for(let k=1;k<5;k++)this.piles[f*5+k]=0;
   this.fx.push({k:'dust',c:f});any=true;
   for(let u=c;u<f;u+=W)this.ladder[u]=0;
  }
  if(!any)return;this.falls++;this.rev++;
  for(const m of this.men){
   if(this.solid(m.c)){ // knocked clear, never crushed
    const x0=m.c%W,y0=m.c/W|0;let b=-1,bd=99;for(let dx=-6;dx<=6;dx++)for(let dy=-3;dy<=3;dy++){const c=(y0+dy)*W+x0+dx,d=Math.abs(dx)+Math.abs(dy)*2;if(c>0&&c<N&&d<bd&&this.stand(c)){b=c;bd=d;}}
    if(b>=0){m.c=b;m.from=b;}else this.t[m.c]=OPEN;
    m.wait=3;
   }
   this.drop(m);
  }
  this.say('Cave in!');this.checkTraps(true);
 }
 checkTraps(loud){
  this.flood(this.surf(YARD));const lost=[];
  for(const m of this.men){const was=m.trap;m.trap=this.dist[m.c]<0&&this.stand(m.c);if(m.trap&&!was)lost.push(m.name);if(was&&!m.trap){this.say(m.name+' is out.');m.wait=0;m.act='idle';}
   m.pit=false;}
  if(this.men.some(m=>m.trap)){for(const m of this.men)if(m.trap){const p=this.route(this.surf(YARD),m.c);m.pit=!!p;}}
  if(lost.length&&loud)this.say('Trapped: '+lost.join(', ')+'.');
 }
 // ---------- men ----------
 drop(m){if(m.claimc>=0&&this.claim[m.claimc]===m.id)this.claim[m.claimc]=-1;m.claimc=-1;m.tgt=-1;m.job2=null;m.path=[];m.work=0;m.act='idle';}
 speed(m){let v=3.4;if(this.rail[m.c])v*=2.1;if(this.ladder[m.c]&&!this.solid(m.c+W))v*=.7;if(this.waste[m.c]>3)v*=.6;if(m.lamp<=0&&this.t[m.c]===OPEN)v*=.5;if(this.load(m)>4&&!this.rail[m.c])v*=.75;return v;}
 load(m){return m.cw+m.co[1]+m.co[2]+m.co[3]+m.co[4];}
 go(m,to,act){if(this.dist[to]<0)return false;m.path=this.path(to);m.act=act;return true;}
 outside(m){return this.t[m.c]===SKY;}
 think(m){
  this.drop(m);
  if(m.trap&&m.lamp<=0){m.act='dark';m.wait=2;return;}
  // lamp
  if(!m.trap&&m.job!=='logger'&&m.lamp<LAMP*.28){
   const y=this.surf(YARD);
   if(m.c===y){if(this.pitch>0){this.pitch--;m.lamp=LAMP;}else{m.act='no pitch';m.wait=3;}return;}
   this.flood(m.c);if(this.go(m,y,'lamp'))return;
  }
  if(m.job==='engineer'&&m.trap&&m.kit>0){const j=this.pickBuild(m);if(j){m.tgt=j.c;m.job2=j;this.flood(m.c);if(this.go(m,j.s,'build'))return;this.drop(m);}}
  const help=m.job==='hauler'&&!this.load(m)&&this.men.some(a=>a.trap&&!a.pit)&&!this.men.some(a=>a.job==='miner'&&!a.trap);
  if(m.job==='miner'||m.trap||help){
   const b=this.pickDig(m);
   if(b){this.flood(m.c);this.claim[b.c]=m.id;m.claimc=b.c;m.tgt=b.c;if(this.go(m,b.s,'dig'))return;this.drop(m);}
   if(!help){m.wait=1.5+this.r()*2;return;}
  }
  if(m.job==='engineer'){
   const y=this.surf(YARD);
   if(m.kit<2){if(m.c===y){const k=Math.min(10-m.kit,this.wood);if(!k){m.act='no wood';m.wait=3;return;}this.wood-=k;m.kit+=k;const s=Math.min(6-m.steel,this.steel);this.steel-=s;m.steel+=s;}else{this.flood(m.c);if(this.go(m,y,'fetch'))return;}}
   const j=this.pickBuild(m);
   if(j){
    if((j.kind==='rail'&&m.steel<1)||(j.kind!=='rail'&&m.kit<j.cost)){
     if(m.c===y){const k=Math.min(10-m.kit,this.wood),s=Math.min(6-m.steel,this.steel);this.wood-=k;m.kit+=k;this.steel-=s;m.steel+=s;if(!k&&!s){m.act='no wood';m.wait=3;return;}}
     else{this.flood(m.c);if(this.go(m,y,'fetch'))return;}
    }
    this.flood(m.c);m.tgt=j.c;m.job2=j;if(this.go(m,j.s,'build'))return;this.drop(m);
   }
   m.wait=1.5+this.r();return;
  }
  if(m.job==='hauler'){
   const cap=this.capacity();
   this.flood(m.c);
   if(this.load(m)<cap){
    let b=-1,bs=-1e9;const taken=c=>this.men.reduce((n,a)=>n+(a!==m&&a.job==='hauler'&&a.tgt===c?1:0),0);
    for(let i=0;i<this.qn;i++){const c=this.q[i];if(this.t[c]===SKY&&!this.waste[c])continue;const p=this.pileAt(c);if(!p)continue;const o=p-this.waste[c],left=p-taken(c)*cap;if(left<=0)continue;
     if(this.load(m)&&this.dist[c]>9)continue;
     const v=Math.min(left,cap)*2.2+o*1.4-.22*this.dist[c]+(p>=PILEMAX?8:0);if(v>bs){bs=v;b=c;}}
    if(b>=0){m.tgt=b;if(this.go(m,b,'load'))return;}
   }
   if(this.load(m)){const o=this.load(m)-m.cw;if(this.go(m,this.surf(o?YARD+4:DUMP),'haul'))return;}
   m.wait=1+this.r();return;
  }
  // logger: the trees never run out
  if(m.co[0]){this.flood(m.c);if(this.go(m,this.surf(YARD),'wood'))return;}
  const tr=[6,8,10,12,14][Math.floor(this.r()*5)];this.flood(m.c);m.tgt=tr;this.go(m,this.surf(tr),'chop');
 }
 capacity(){return this.sites.some(s=>{let n=0;while(this.rail[s.y*W+s.x+n*s.dir])n++;return n>=5;})?9:4;}
 arrive(m,dt){
  const a=m.act;
  if(a==='dig'){
   const c=m.tgt,t=this.t[c];if(t!==SOFT&&t!==HARD&&t!==DEBRIS||(this.nodig[c]&&t!==DEBRIS)){this.drop(m);return;}
   const sx=m.c%W;if(c%W!==sx)m.face=c%W>sx?1:-1;
   m.work+=dt*(.7+.9*m.skill)*(m.job==='miner'?1:.45);
   const need=t===HARD?7:t===DEBRIS?3.5:3.6;
   if(m.work>=need){const s=this.owner[m.c]?this.owner[m.c]-1:m.site;const k=this.dig(c,s);if(k&&!this.found)this.found={};if(k&&!this.found[k]){this.found[k]=1;this.say(m.name+' hit '+ORES[k]+'.');}
    if(t===DEBRIS)this.checkTraps(false);m.skill=Math.min(1,m.skill+(m.job==='miner'?.006:0));this.drop(m);}
   return;
  }
  if(a==='build'){const j=m.job2;if(!j){this.drop(m);return;}m.work+=dt*(.7+.8*m.skill);if(m.work>=(j.kind==='timber'?3.2:2)){this.build(m,j);this.drop(m);}return;}
  if(a==='load'){m.work+=dt;if(m.work>=.7){m.work=0;const c=m.tgt;let room=this.capacity()-this.load(m);for(let k=4;k>0&&room>0;k--){const n=Math.min(room,this.piles[c*5+k]);this.piles[c*5+k]-=n;m.co[k]+=n;room-=n;}
    if(room>0&&!(m.co[1]+m.co[2]+m.co[3]+m.co[4])){const n=Math.min(room,this.waste[c]);this.waste[c]-=n;m.cw+=n;}else if(room>0){const n=Math.min(room,this.waste[c]);this.waste[c]-=n;m.cw+=n;}this.rev++;m.act='idle';}return;}
  if(a==='haul'){m.work+=dt;if(m.work>=.6){m.work=0;const o=this.load(m)-m.cw;if(o){for(let k=1;k<5;k++){this.pile[k]+=m.co[k];m.co[k]=0;}if(m.cw){this.flood(m.c);this.go(m,this.surf(DUMP),'haul');return;}}else{this.dumped+=m.cw;m.cw=0;}this.drop(m);}return;}
  if(a==='chop'){m.work+=dt;if(m.work>=6){m.co[0]=1;this.drop(m);}return;}
  if(a==='wood'){this.wood+=4;this.pitch+=1;m.co[0]=0;this.drop(m);return;}
  this.drop(m);m.think=true;
 }
 step(dt){
  this.time+=dt;this.secs+=dt;
  if(this.secs>=1){this.secs-=1;this.roofs();if(this.demand&&++this.demand.age>90)this.demand=null;
   for(const m of this.men)if(!m.path.length&&!this.stand(m.c)&&this.open(m.c)&&m.fall<=0)m.fall=.1;
   if(Math.floor(this.time)%3===0)this.checkTraps(true);}
  this.wagon-=dt;if(this.wagon<=0){this.wagon=45;let v=0;for(let k=1;k<5;k++){v+=this.pile[k]*PRICE[k];this.pile[k]=0;}const w=this.men.length*2,pay=Math.min(w,this.money+v);this.money+=v-pay;this.earned+=v;if(v)this.say('The wagon paid '+v+'. Wages took '+pay+'.');}
  for(const m of this.men){
   if(this.t[m.c]===OPEN&&m.lamp>0){m.lamp-=dt;if(m.lamp<=0&&m.trap)this.say(m.name+' ran out of light.');}
   if(this.open(m.c)&&!this.stand(m.c)){m.fall+=dt;if(m.fall>.09){m.fall=0;if(m.path.length)this.drop(m);if(this.open(m.c+W)){m.from=m.c;m.c+=W;m.mv=1;}}continue;}
   m.fall=0;
   if(m.wait>0){m.wait-=dt;continue;}
   if(m.path.length){
    m.mv+=dt*this.speed(m);
    while(m.mv>=1&&m.path.length){const n=m.path[0],o=this._o4||(this._o4=new Int32Array(12)),k=this.near(m.c,o);let ok=false;for(let i=0;i<k;i++)if(o[i]===n)ok=true;
     if(!ok){const cw=m.act;this.drop(m);break;}
     m.mv-=1;m.path.shift();m.from=m.c;if(n%W!==m.c%W)m.face=n%W>m.c%W?1:-1;m.c=n;}
    if(!m.path.length)m.mv=1;continue;
   }
   if(m.act==='idle'||m.act==='dark'||m.act==='no wood'||m.act==='no pitch')this.think(m);else this.arrive(m,dt);
  }
 }
 // ---------- save ----------
 save(){
  const o={v:1};for(const k in this){const v=this[k];if(k[0]==='_'||typeof v==='function'||['r','dist','prev','q','stress','oref','fx'].includes(k))continue;
   if(ArrayBuffer.isView(v)){const b=new Uint8Array(v.buffer);let s='';for(let i=0;i<b.length;){let n=1;while(i+n<b.length&&b[i+n]===b[i]&&n<65535)n++;s+=b[i].toString(36)+(n>1?'.'+n.toString(36):'')+',';i+=n;}o[k]={b:s};}else o[k]=v;}
  return JSON.stringify(o);
 }
 static load(txt){
  const o=JSON.parse(txt);if(o.v!==1)throw 0;const m=new Mine(o.seed);
  for(const k in o){if(k==='v')continue;const v=o[k];if(v&&typeof v==='object'&&typeof v.b==='string'){const b=new Uint8Array(m[k].buffer);let i=0;for(const p of v.b.split(',')){if(!p)continue;const [a,n]=p.split('.'),l=n?parseInt(n,36):1;b.fill(parseInt(a,36),i,i+l);i+=l;}}else m[k]=v;}
  m.r=rng((o.seed^Math.floor(o.time*1000))>>>0);return m;
 }
}
root.Lode={Mine,W,H,N,GY,SKY,SOFT,HARD,EDGE,OPEN,DEBRIS,ORES,PRICE,HIRE,YARD,DUMP,LAMP};
})(typeof module!=='undefined'?module.exports:window);
