// BLUE PHONE EDIT: makes the levels big. Every first map stays in one piece and new rooms are built onto its left and right, up and over it too.
// A room is drawn walking right, floor on its last row. A chain of rooms runs away from the old map, and a shaft (up/down) turns it around or carries it on.
const mk=(w,h)=>{const g=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x===0||y===0||x===w-1||y===h-1?'#':'.'));
const o={w,h,g,f:h-1,prize:null,
r(x,y,a,c=1,t='#'){for(let j=y;j<y+c;j++)for(let i=x;i<x+a;i++)if(i>0&&j>0&&i<w-1&&j<h)g[j][i]=t;return o},
p(t,x,y){if(x>0&&y>0&&x<w-1&&y<h-1&&g[y][x]==='.')g[y][x]=t;return o},hang(x,y,a=2){o.r(x,1,a,y-1);return o.p('T',x,y)}};return o};
const ROOM={
/* blocks to climb, a shelf route over the top */
steps(b,R){let x=5,ht=R(2,3),top=null;while(x<b.w-8){const bw=R(4,7);b.r(x,b.f-ht,bw,ht);if(!top||ht>top[1])top=[x,ht,bw];b.p('G',x+(bw>>1),b.f-ht-1);x+=bw;const gap=R(0,1)?R(3,5):0;if(gap&&x+gap<b.w-7){R(0,2)?b.r(x+1,b.f-1,gap-2,1,'^'):b.p('B',x+(gap>>1),b.f-1);x+=gap}ht=Math.max(2,Math.min(7,ht+[-3,-2,2,3,3][R(0,4)]))}
let y=b.f-top[1]-4,sx=top[0];for(let k=0;k<2&&y>4;k++,y-=4){b.r(sx,y,5,1,'-');b.prize=[sx+2,y-1];sx+=k%2?-4:4;if(sx>b.w-8)sx-=8}},
/* cracked tiles over spikes */
cracks(b,R){b.r(4,b.f-5,4,5);let x=10,y=b.f-6;const at=[];while(x<b.w-13){b.r(x,y,3,1,'C');at.push([x,y]);b.p('G',x+1,y-1);x+=3+R(2,3);y=Math.max(b.f-10,Math.min(b.f-5,y+R(-2,1)))}b.r(b.w-9,b.f-6,4,6);b.r(11,b.f-1,b.w-23,1,'^');const m=at[at.length>>1];b.r(m[0]-1,m[1]-4,5,1,'-');b.prize=[m[0]+1,m[1]-5]},
/* wind up one side of a tower, a drop down the other */
wind(b,R){for(let x=5;x<b.w-13;x+=15){const ht=R(8,Math.max(8,Math.min(12,b.f-6)));b.r(x,b.f-ht-1,3,ht+1,'W');b.r(x+3,b.f-ht,4,ht);b.p('G',x+5,b.f-ht-1);b.p('G',x+10,b.f-1);b.r(x+9,b.f-5,4,1,'-');b.p('G',x+11,b.f-6);b.prize=[x+4,b.f-ht-1]}},
/* two floors: lamps and curtains below, a vacuum on top */
watch(b,R){const s=b.f-8;b.r(8,s,b.w-16);b.r(3,b.f-4,4,1,'-').r(b.w-7,b.f-4,4,1,'-');for(let x=11;x<b.w-10;x+=9){b.p('T',x,s+1);b.r(x+3,b.f-3,3,3,'H');if(R(0,1))b.p('G',x+4,b.f-1)}for(let x=13;x<b.w-10;x+=16)b.p('R',x,s-1);const m=b.w>>1;b.r(m-3,s-4,6,1,'-');b.p('G',m-6,s-1).p('G',m+6,s-1);b.prize=[m,s-5]},
/* belts going the wrong way, spikes in the gaps */
belts(b,R){let x=5,k=R(0,1);const at=[];while(x<b.w-12){const bw=R(7,10),y=b.f-R(3,5);b.r(x,y,bw,1,(k++%2)?'<':'>');at.push([x,y,bw]);b.p('G',x+(bw>>1),y-1);x+=bw;b.r(x,b.f-1,2,1,'^');x+=R(2,4)}const m=at[at.length>>1];b.r(m[0],m[1]-4,7,1,k%2?'>':'<');b.prize=[m[0]+3,m[1]-5];b.p('R',at[0][0]+3,b.f-1)},
/* floors stacked back and forth with vacuums on them */
vacs(b,R){const a=b.f-5,c=b.f-10;b.r(6,a,b.w-20);b.r(b.w-11,a+1,6,1,'-');b.r(14,c,b.w-20);b.r(5,c+1,6,1,'-');b.p('R',12,b.f-1).p('R',b.w-14,b.f-1).p('R',14,a-1).p('R',20,c-1);b.r((b.w>>1)-1,a-2,2,2);b.p('G',b.w>>1,a-3).p('G',b.w>>1,b.f-1).p('G',17,c-1);b.prize=[b.w-9,c-1]},
/* walls from the floor and walls from the ceiling */
walls(b,R){let k=0;for(let x=8;x<b.w-8;x+=8,k++){if(k%2){b.r(x,1,2,b.f-5);b.p('G',x+1,b.f-1)}else{const t=R(4,5);b.r(x,t,2,b.f-t);b.p('G',x,t-1);for(let y=b.f-4,q=0;y>t+1;y-=4,q++){b.r(x-(q%2?6:4),y,4,1,'-');b.r(x+2+(q%2?2:0),y,4,1,'-')}b.prize=[x+4,b.f-9>t+1?b.f-9:b.f-5]}}},
/* springs and ledges he can only reach by bouncing */
springs(b,R){for(let x=6,k=0;x<b.w-10;x+=10,k++){b.p('B',x,b.f-1);const y=b.f-R(6,8);b.r(x+2,y,5,1,k%2?'#':'-');b.p('G',x+4,y-1);b.r(x+5,b.f-3,2,3);if(k%2&&y>7){b.p('B',x+3,y-1);b.r(x-5,y-7,6,1,'-');b.prize=[x-3,y-8]}}if(!b.prize)b.prize=[8,b.f-10]},
/* fresh wax */
wax(b,R){let x=4;const at=[];while(x<b.w-9){const bw=R(6,9),ht=R(1,4);b.r(x,b.f-ht,bw,ht);b.r(x,b.f-ht,bw,1,'I');at.push([x,ht,bw]);b.p('G',x+bw-2,b.f-ht-1);x+=bw;b.r(x,b.f-1,2,1,'^');x+=R(2,4)}const m=at[at.length>>1],y=b.f-m[1]-4;b.r(m[0],y,7,1,'I');b.r(m[0]+8,y-3,5,1,'-');b.prize=[m[0]+10,y-4]},
/* lamps hung low, a gong to bump */
gongs(b,R){for(let x=8;x<b.w-9;x+=11){b.hang(x+3,b.f-8);b.r(x,b.f-3,6,1);b.r(x+7,b.f-3,3,3,'H');b.p('G',x+4,b.f-4)}const m=b.w>>1;b.p('O',5,b.f-1).p('O',m,b.f-1);b.r(b.w-9,b.f-5,4,1,'-');b.prize=[b.w-7,b.f-6]},
/* thin towers, springs down between them */
towers(b,R){let x=5,ht=4;while(x<b.w-7){b.r(x,b.f-ht,3,ht);b.p('G',x+1,b.f-ht-1);b.prize=[x+1,b.f-ht-2];x+=3;const gap=R(4,5);if(x+gap<b.w-7)b.p('B',x+(gap>>1),b.f-1);x+=gap;ht=Math.max(3,Math.min(b.f-6,ht+[-2,3,4][R(0,2)]))}const m=b.w>>1;b.r(m-3,b.f-Math.min(b.f-4,14),6,1,'-')},
/* boxes to lift, ledges that want one */
boxes(b,R){b.p('X',6,b.f-1).p('X',7,b.f-1);b.r(12,b.f-5,6,5);b.p('G',14,b.f-6);b.p('X',20,b.f-1);b.r(25,b.f-6,7,1);b.p('G',28,b.f-7).p('G',28,b.f-1);b.r(26,b.f-11,5,1,'-');b.prize=[28,b.f-12];if(b.w>42){b.r(36,b.f-4,3,4);b.p('G',37,b.f-5)}},
/* dummies to hit */
dummies(b,R){b.p('*',5,b.f-1);b.p('A',11,b.f-1);b.r(16,b.f-4,6,4);b.p('A',20,b.f-5);b.r(26,b.f-8,8,1);b.p('*',28,b.f-9).p('A',32,b.f-9);b.r(23,b.f-5,3,1,'-');b.p('G',18,b.f-5).p('G',30,b.f-1);b.p('A',b.w-7,b.f-1);b.prize=[30,b.f-9]},
/* trick walls between closed off rooms, needs a free pair of numbers */
trick(b,R,a){const m=b.w>>1;b.r(m,1,2,b.f-1);b.r(m-9,b.f-5,6,1,'-').r(m-12,b.f-9,6,1,'-').p(a||'5',m-1,b.f-1).p(a||'5',b.w-6,b.f-6);b.r(b.w-9,b.f-5,6,1);b.r(m+4,b.f-4,4,1,'-');b.p('R',m+5,b.f-1).p('G',m+3,b.f-1).p('G',m-8,b.f-6);b.r(m+4,b.f-9,6,1,'-');b.prize=[m-10,b.f-10]},
/* low roofs with gaps, for a lot of running */
roofs(b,R){let x=1,y=b.f-R(4,6);b.r(1,b.f-1,1,1);x=5;while(x<b.w-9){const bw=R(7,11);b.r(x,y,Math.min(bw,b.w-6-x),b.f-y);b.p('G',x+3,y-1);if(bw>8&&R(0,1))b.r(x+5,y-2,1,2);x+=bw;const gap=R(4,5);b.p('B',x+(gap>>1),b.f-1);b.prize=[x-3,y-5];b.r(x-5,y-4,5,1,'-');x+=gap;y=Math.max(b.f-9,Math.min(b.f-3,y+R(-3,3)))}}
};
const DEF={steps:[42,20],cracks:[44,18],wind:[46,22],watch:[44,18],belts:[44,17],vacs:[40,18],walls:[42,20],springs:[40,21],wax:[44,16],gongs:[42,17],towers:[42,21],boxes:[44,18],dummies:[40,17],trick:[40,18],roofs:[46,19]};
/* a plain end where he starts or where the door is */
const cap=(b)=>b;
const shaft=n=>{const b=mk(13,n+6);b.up=n;let y=b.f-4,k=0;while(y>b.f-n){b.r(k%2?7:1,y,5,1,'-');y-=4;k++}b.k=k;return b};
/* spec: {L:[...],R:[...]} each entry "room", "room:w,h", "up:n" (turn back over the top), "Up:n" (carry on higher), "down:n", "Down:n". s = which right hand room holds the switch, counted from the end */
module.exports=function grow(lv,spec,seed,open){
let s=(seed*2654435761)>>>0;const R=(a,b)=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return a+s%(b-a+1)};
const cell=new Map(),own=new Set(),K=(x,y)=>x+','+y,put=(x,y,t)=>cell.set(K(x,y),t);
const m=lv.map.map(r=>r.split('')),w=m[0].length,h=m.length;let P,D,S;m.forEach((r,y)=>r.forEach((c,x)=>{if(c==='P')P=[x,y];if(c==='D')D=[x,y];if(c==='S')S=[x,y]}));
m.forEach((r,y)=>r.forEach((c,x)=>{put(x,y,c);own.add(K(x,y))}));
const paste=(b,x0,F,dir,skip)=>{const y0=F-b.f;for(let y=0;y<b.h;y++)for(let i=0;i<b.w;i++){const x=x0+(dir>0?i:b.w-1-i);if(own.has(K(x,y0+y)))throw lv.name+' rooms overlap at '+x+','+(y0+y);own.add(K(x,y0+y));let c=b.g[y][i];if(dir<0)c=c==='<'?'>':c==='>'?'<':c;put(x,y0+y,c)}};
const gap=(x,F,n=4)=>{for(let y=F-n;y<F;y++)if(cell.get(K(x,y))==='#'||!cell.has(K(x,y)))put(x,y,'.')};
(spec.fix||[]).forEach(([x,y,n,c])=>{for(let i=0;i<n;i++)put(x+i,y,c)});
const added=[];let mark=null;
const chain=(list,side)=>{let dir=side,x=side>0?w:-1,F=(side>0?(D[0]>w-9?D[1]:h-2):P[1])+1;if(spec[side>0?'fr':'fl']!==undefined)F=spec[side>0?'fr':'fl']+1;gap(side>0?w-1:0,F);const pr=[];
const wall=(b,x0)=>{gap(x0,F,b.h>12&&open?9:4);gap(x0+b.w-1,F,b.h>12&&open?9:4)};
for(const e of [...list,'end']){const [n,a]=e.split(':');if(/^(up|down)$/i.test(n)){const N=+a,up=n.toLowerCase()==='up',turn=n[0]===n[0].toLowerCase(),b=shaft(N),x0=dir>0?x:x-b.w+1,low=up?F:F+N;
paste(b,x0,low,dir);/* the way in and the way out */const inn=dir>0?x0:x0+b.w-1,far=dir>0?x0+b.w-1:x0,out=turn?inn:far;const hi=low-N;const inF=up?low:hi,outF=up?hi:low;gap(inn,inF);gap(out,outF);
const lip=(q,side)=>{for(let i=1;i<=4;i++)put(q+side*i,hi,'-')};up?lip(out,out===x0?1:-1):lip(inn,inn===x0?1:-1);
F=outF;if(turn){dir=-dir;x=dir>0?x0+b.w:x0-1}else x=dir>0?x0+b.w:x0-1;added.push([up?'up':'down']);continue}
if(n==='end'){const b=mk(10,9);const x0=dir>0?x:x-b.w+1;paste(b,x0,F,dir);gap(dir>0?x0:x0+b.w-1,F);mark=[x0+(dir>0?6:3),F-1];break}
const q=n.split('+'),z=(a||'').split(',').map(Number),b=mk(z[0]||DEF[q[0]][0],z[1]||DEF[q[0]][1]);ROOM[q[0]](b,(u,v)=>R(u,v),q[1]);const away=side<0;/* the left side is walked toward the old map */
const x0=dir>0?x:x-b.w+1;paste(b,x0,F,away?-dir:dir);wall(b,x0);const pz=b.prize&&[x0+((away?-dir:dir)>0?b.prize[0]:b.w-1-b.prize[0]),F-b.f+b.prize[1]];if(pz)pr.push(pz);x=dir>0?x0+b.w:x0-1}
return pr};
let prizes=[],door=null;
if(spec.R){const pr=chain(spec.R,1);const e=door=mark;put(...D,'.');put(...e,'D');if(S){put(...S,'G');const k=pr.length-1-(spec.s||0);put(...pr[k],'S');pr.splice(k,1)}prizes.push(...pr)}
let from=null;if(spec.L){const pr=chain(spec.L,-1);put(...P,'.');from=mark;put(...mark,'P');prizes.push(...pr)}
prizes.forEach(q=>{if(cell.get(K(...q))==='.')put(...q,'G')});
/* no more gold than a save can count */
const old=lv.map.join('').split('G').length-1,g=[...cell].filter(([k,c])=>c==='G').map(q=>q[0]),fresh=g.filter(k=>{const [x,y]=k.split(',').map(Number);return!(x>=0&&y>=0&&x<w&&y<h)&&!prizes.some(q=>K(...q)===k)});let n=g.length;const most=Math.min(28,Math.max(16,old+12));while(n>most&&fresh.length){cell.set(fresh.splice(R(0,fresh.length-1),1)[0],'.');n--}
const X=[...cell.keys()].map(k=>k.split(',').map(Number));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of X){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
const signs=(lv.signs||[]).map(q=>({...q}));if(from&&signs.length){const near=signs.sort((a,b)=>Math.abs(a.x-P[0])-Math.abs(b.x-P[0]))[0];if(Math.abs(near.x-P[0])<8){near.x=from[0]+1;near.y=from[1]-3.2}}
if(door)signs.forEach(q=>{if(Math.abs(q.x-D[0])<6.5){q.x=door[0]-2;q.y=door[1]-3.2}});
signs.forEach(q=>{q.x=Math.round((q.x-x0)*10)/10;q.y=Math.round((q.y-y0)*10)/10});
const map=[];for(let y=y0;y<=y1;y++){let r='';for(let x=x0;x<=x1;x++)r+=cell.get(K(x,y))||'#';map.push(r)}
return{...lv,map,signs,at:[-x0,-y0]}};
