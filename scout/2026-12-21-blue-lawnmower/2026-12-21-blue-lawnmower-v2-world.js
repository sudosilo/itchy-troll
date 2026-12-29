// BLUE PHONE EDIT: Lawn Mower Simulator v1, the estate (terrain, plan, buildings, mower models)
'use strict';
const WORLD=204.8,HALF=WORLD/2,HN=256,HC=WORLD/HN;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
let SEED=7;const rnd=()=>{SEED=(SEED*1664525+1013904223)>>>0;return SEED/4294967296;};
function hsh(ix,iz){let h=Math.imul(ix|0,374761393)^Math.imul(iz|0,668265263);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function vnoise(x,z){const ix=Math.floor(x),iz=Math.floor(z),u=x-ix,v=z-iz,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return mix(mix(hsh(ix,iz),hsh(ix+1,iz),a),mix(hsh(ix,iz+1),hsh(ix+1,iz+1),a),b);}

// ---- places. x is east, z is south, north is up on the map
const POND={x:-58,z:62,rx:21,rz:13},TEMPLE={x:58,z:64},PART={x:54,z:4,r:18},FOUNT={x:0,z:2},GLASS={x:-82,z:-6,w:9,d:22},TERR=3.6;
function rawH(x,z){
  let h=(vnoise(x/46+9,z/46+4)-.5)*3.4+(vnoise(x/19,z/19)-.5)*.9;
  h*=sst(4,16,Math.abs(x)+ (z<20?0:4));                                   // level along the drive
  const er=Math.max(Math.abs(x),Math.abs(z));h*=1-sst(84,98,er);
  h+=6.6*(1-sst(5.5,29,Math.hypot(x-TEMPLE.x,z-TEMPLE.z)));
  const pr=Math.max(Math.abs(x-PART.x),Math.abs(z-PART.z));h=mix(.5,h,sst(PART.r+1,PART.r+9,pr));
  const gd=Math.max(Math.abs(x-GLASS.x)-GLASS.w/2,Math.abs(z-GLASS.z)-GLASS.d/2);h=mix(.4,h,sst(1,7,gd));
  const fr=Math.hypot(x-FOUNT.x,z-FOUNT.z);h=mix(0,h,sst(10,18,fr));
  const q=Math.hypot((x-POND.x)/POND.rx,(z-POND.z)/POND.rz);h=mix(-1.9,h,sst(1.02,1.5,q));
  const dx=Math.max(0,Math.abs(x)-42),dz=Math.max(0,z+37,-80-z);h=mix(TERR,h,sst(0,8.5,Math.hypot(dx,dz)));
  return h;
}
const HT=new Float32Array((HN+1)*(HN+1));
for(let j=0;j<=HN;j++)for(let i=0;i<=HN;i++)HT[j*(HN+1)+i]=rawH(i*HC-HALF,j*HC-HALF);
function th(x,z){const u=clamp((x+HALF)/HC,0,HN-.001),v=clamp((z+HALF)/HC,0,HN-.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*(HN+1)+i;
  return mix(mix(HT[k],HT[k+1],a),mix(HT[k+HN+1],HT[k+HN+2],a),b);}

// ---- ground plan. PC is color, MC is mask (red lawn, green water, blue gravel or stone)
const PN=2048,MN=1024;
function mkC(n){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:n===MN});x.setTransform(n/WORLD,0,0,n/WORLD,n/2,n/2);return[c,x];}
const[PCV,PC]=mkC(PN),[MCV,MC]=mkC(MN);
PC.fillStyle='#4d7a2a';PC.fillRect(-HALF,-HALF,WORLD,WORLD);MC.fillStyle='#f00';MC.fillRect(-HALF,-HALF,WORLD,WORLD);
const KIND={gravel:['#d9c9a4','#00f'],stone:['#cfc8b8','#00f'],mulch:['#5d412b','#000'],water:['#2f6f9f','#0f0']};
function plan(kind,fn){const k=KIND[kind];PC.fillStyle=k[0];MC.fillStyle=k[1];for(const c of[PC,MC]){c.beginPath();fn(c);c.fill();}}
const pRect=(k,x0,z0,x1,z1)=>plan(k,c=>c.rect(x0,z0,x1-x0,z1-z0)),pCirc=(k,x,z,r,r2)=>plan(k,c=>c.ellipse(x,z,r,r2||r,0,0,7));

// ---- colliders. circles and square boxes
const COL=[];
const cCirc=(x,z,r,pad)=>{COL.push({t:0,x,z,r});if(pad)pCirc('mulch',x,z,r+pad);};
const cBox=(x0,z0,x1,z1,pad)=>{COL.push({t:1,x0,z0,x1,z1});if(pad)pRect('mulch',x0-pad,z0-pad,x1+pad,z1+pad);};

// ---- mesh builder, flat shaded colored triangles
class Mesh{
  constructor(){this.d=[];this.ox=0;this.oy=0;this.oz=0;this.ry=0;}
  at(x,y,z,ry){this.ox=x;this.oy=y;this.oz=z;this.ry=ry||0;return this;}
  tri(a,b,c,col,j){const s=Math.sin(this.ry),k=Math.cos(this.ry),t=p=>[p[0]*k+p[2]*s+this.ox,p[1]+this.oy,-p[0]*s+p[2]*k+this.oz];
    a=t(a);b=t(b);c=t(c);const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
    const f=j?1+(rnd()-.5)*j:1;for(const p of[a,b,c])this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0]*f,col[1]*f,col[2]*f);}
  quad(a,b,c,d,col,j){this.tri(a,b,c,col,j);this.tri(a,c,d,col,j);}
  box(x0,y0,z0,x1,y1,z1,col,j){const q=this.quad.bind(this);
    q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],col,j);q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],col,j);
    q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],col,j);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],col,j);
    q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],col,j);q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],col,j);}
  cyl(x,y0,z,r0,r1,h,n,col,j,cap){for(let i=0;i<n;i++){const a=i/n*6.28319,b=(i+1)/n*6.28319,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)];
    const p=(q,r,y)=>[x+q[0]*r,y,z+q[1]*r];
    if(r1>.001)this.quad(p(B,r0,y0),p(A,r0,y0),p(A,r1,y0+h),p(B,r1,y0+h),col,j);else this.tri(p(B,r0,y0),p(A,r0,y0),[x,y0+h,z],col,j);
    if(cap!==0&&r1>.001)this.tri(p(B,r1,y0+h),p(A,r1,y0+h),[x,y0+h,z],col,j);}}
  wheel(x,y,z,r,w,col,hub){const n=14,h=w/2;for(let i=0;i<n;i++){const a=i/n*6.28319,b=(i+1)/n*6.28319,p=(q,k,s)=>[x+s,y+Math.cos(q)*k,z+Math.sin(q)*k];
    this.quad(p(a,r,-h),p(a,r,h),p(b,r,h),p(b,r,-h),i&1?col:col.map(c=>c*.72));
    for(const s of[-1,1]){const A=p(a,r,h*s),B=p(b,r,h*s),C=[x+h*s,y,z],a2=p(a,r*.55,h*s*1.12),b2=p(b,r*.55,h*s*1.12);
      if(s>0){this.tri(A,C,B,col);this.tri(a2,[x+h*1.12,y,z],b2,i%7<1?hub.map(c=>c*.6):hub);}else{this.tri(B,C,A,col);this.tri(b2,[x-h*1.12,y,z],a2,i%7<1?hub.map(c=>c*.6):hub);}}}}
  ball(x,y,z,rx,ry,rz,n,col,j,rough,half){const m=half?Math.ceil(n/2):n,P=[];for(let k=0;k<=m;k++){const v=k/n*Math.PI,row=[];for(let i=0;i<=n+2;i++){const w=i%(n+2),u=w/(n+2)*6.28319,f=1+(rough?(hsh(w*7+((x*31)|0),k*13+((z*17)|0))-.5)*rough:0)*(k===0||k===n?0:1);
      row.push([x+Math.sin(v)*Math.cos(u)*rx*f,y+Math.cos(v)*ry*f,z+Math.sin(v)*Math.sin(u)*rz*f]);}P.push(row);}
    for(let k=0;k<m;k++)for(let i=0;i<n+2;i++){const a=P[k][i],b=P[k][i+1],c=P[k+1][i+1],d=P[k+1][i],sh=.82+.36*(1-k/n),cc=[col[0]*sh,col[1]*sh,col[2]*sh];if(k>0)this.tri(a,b,c,cc,j);if(k<n-1)this.tri(a,c,d,cc,j);}}
  arr(){return new Float32Array(this.d);}
}
const W_=new Mesh();
const LIME=[.93,.88,.76],LIME2=[.84,.78,.65],WHITE=[.97,.96,.92],SLATE=[.33,.42,.55],SLATE2=[.28,.36,.48],GLS=[.42,.6,.76],DOOR=[.13,.3,.55],HEDGE=[.19,.36,.14],BARK=[.36,.27,.19];

// ---- the big house, facing south
function windowS(m,x,y,z,w,h,s,top){ // s is 1 south, 2 north, 3 east, 4 west. x,z is the wall point
  m.at(x,y,z,[0,0,Math.PI,Math.PI/2,-Math.PI/2][s]);const f=.12;
  m.box(-w/2-f,-f,0,w/2+f,h+f,.09,WHITE);m.box(-w/2,0,.05,w/2,h,.12,GLS,.18);m.box(-.035,0,.1,.035,h,.15,WHITE);
  for(let k=1;k<3;k++)m.box(-w/2,h*k/3-.03,.1,w/2,h*k/3+.03,.15,WHITE);
  m.box(-w/2-.25,-.28,0,w/2+.25,-f,.26,LIME2);
  if(top===1){m.box(-w/2-.25,h+f,0,w/2+.25,h+f+.16,.28,WHITE);m.tri([-w/2-.3,h+.3,.26],[w/2+.3,h+.3,.26],[0,h+.75,.26],WHITE);m.quad([-w/2-.3,h+.3,.26],[0,h+.75,.26],[0,h+.75,0],[-w/2-.3,h+.3,0],LIME2);m.quad([0,h+.75,.26],[w/2+.3,h+.3,.26],[w/2+.3,h+.3,0],[0,h+.75,0],LIME2);}
  else m.box(-w/2-.2,h+f,0,w/2+.2,h+f+.14,.2,WHITE);
  m.at(0,0,0);
}
function hip(m,x0,x1,y,z0,z1,h,o,col){x0-=o;x1+=o;z0-=o;z1+=o;const s=Math.min(x1-x0,z1-z0)/2*.94,a=[x0,y,z1],b=[x1,y,z1],c=[x1,y,z0],d=[x0,y,z0],zm=(z0+z1)/2,xm=(x0+x1)/2,wide=x1-x0>z1-z0;
  const e=wide?[x0+s,y+h,zm]:[xm,y+h,z1-s],f=wide?[x1-s,y+h,zm]:[xm,y+h,z0+s];
  const strip=(p,q,r,t)=>{for(let k=0;k<7;k++){const l=(u,v,w)=>[mix(u[0],v[0],w),mix(u[1],v[1],w),mix(u[2],v[2],w)],A=k/7,B=(k+1)/7;m.quad(l(p,t,A),l(q,r,A),l(q,r,B),l(p,t,B),k&1?col:col.map(v=>v*.92),.05);}};
  if(wide){strip(a,b,f,e);strip(c,d,e,f);strip(b,c,f,f);strip(d,a,e,e);}else{strip(a,b,e,e);strip(c,d,f,f);strip(b,c,f,e);strip(d,a,e,f);}}
function block(m,x0,x1,z0,z1,y,h,rows,skip){
  m.at(0,0,0);m.box(x0,y-1,z0,x1,y+h,z1,LIME,.02);m.box(x0-.15,y-1,z0-.15,x1+.15,y+.8,z1+.15,LIME2);
  m.box(x0-.12,y+h*.5-.12,z0-.12,x1+.12,y+h*.5+.12,z1+.12,WHITE);m.box(x0-.35,y+h-.35,z0-.35,x1+.35,y+h,z1+.35,WHITE);m.box(x0-.5,y+h,z0-.5,x1+.5,y+h+.18,z1+.5,WHITE);
  for(const[x,z]of[[x0,z0],[x1,z0],[x0,z1],[x1,z1]])for(let k=0;k<Math.floor((h-1)/.55);k++){const w=k&1?.55:.36;m.box(x-w,y+.8+k*.55,z-w*.0-.1*(z===z0?1:-1)-.1,x+w,y+.8+k*.55+.48,z+.1,LIME2);}
  const n=Math.max(1,Math.round((x1-x0)/3.4)),hw=rows*.0+1.25;
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){const x=mix(x0,x1,(i+.5)/n),yy=y+(r?h*.5+.7:1.15),hh=r?h*.5-1.9:h*.5-2.1;
    if(!(skip&&Math.abs(x)<skip&&!r))windowS(m,x,yy,z1,hw,hh,1,r?0:1);windowS(m,x,yy,z0,hw,hh,2,0);}
  const nz=Math.max(1,Math.round((z1-z0)/3.8));for(let r=0;r<2;r++)for(let i=0;i<nz;i++){const z=mix(z0,z1,(i+.5)/nz),yy=y+(r?h*.5+.7:1.15),hh=r?h*.5-1.9:h*.5-2.1;windowS(m,x1,yy,z,hw,hh,3,0);windowS(m,x0,yy,z,hw,hh,4,0);}
}
function column(m,x,y,z,r,h,n){m.box(x-r*1.4,y,z-r*1.4,x+r*1.4,y+r*.7,z+r*1.4,WHITE);m.cyl(x,y+r*.7,z,r*1.2,r,r*.5,n,WHITE);m.cyl(x,y+r*1.2,z,r,r*.84,h-r*2.4,n,WHITE,.03);m.cyl(x,y+h-r*1.2,z,r*.84,r*1.35,r*.6,n,WHITE);m.box(x-r*1.45,y+h-r*.6,z-r*1.45,x+r*1.45,y+h,z+r*1.45,WHITE);}
function balus(m,x0,x1,y,z){m.box(x0,y,z-.12,x1,y+.14,z+.12,WHITE);m.box(x0,y+.85,z-.15,x1,y+1,z+.15,WHITE);const n=Math.round((x1-x0)/.55);for(let i=0;i<=n;i++){const x=mix(x0,x1,i/n);if(i%8===0)m.box(x-.2,y,z-.2,x+.2,y+1.12,z+.2,WHITE);else m.cyl(x,y+.14,z,.1,.07,.71,5,LIME,0,0);}}
function chimney(m,x,y,z){m.box(x-.7,y,z-.5,x+.7,y+3,z+.5,LIME2);m.box(x-.85,y+3,z-.65,x+.85,y+3.25,z+.65,WHITE);for(const o of[-.35,.35])m.cyl(x+o,y+3.25,z,.18,.14,.6,7,[.72,.42,.28]);}
(function house(){const m=W_,y=TERR;
  pRect('mulch',-35,-73,35,-50.4);
  block(m,-24,-11,-67,-57,y,8.2,2);block(m,11,24,-67,-57,y,8.2,2);
  block(m,-33,-24,-69,-54.5,y,9.4,2);block(m,24,33,-69,-54.5,y,9.4,2);
  block(m,-11,11,-70,-55,y,11.4,3,2.4);
  hip(m,-24.5,-10,y+8.38,-67,-57,2.9,.4,SLATE);hip(m,10,24.5,y+8.38,-67,-57,2.9,.4,SLATE);
  hip(m,-33,-24,y+9.58,-69,-54.5,3.8,.6,SLATE2);hip(m,24,33,y+9.58,-69,-54.5,3.8,.6,SLATE2);hip(m,-11,11,y+11.58,-70,-55,3.4,.6,SLATE);
  m.at(0,0,0);balus(m,-23.4,-11.6,y+8.38,-56.7);balus(m,11.6,23.4,y+8.38,-56.7);
  for(const x of[-28.5,28.5]){m.cyl(x,y+13.1,-61.7,.5,.5,.5,8,WHITE);m.ball(x,y+14,-61.7,.45,.6,.45,8,[.83,.66,.25]);}
  // portico
  m.box(-8,y-.5,-55,8,y+.8,-50.6,LIME2);for(let k=0;k<4;k++)m.box(-7+k*.0,y-.5,-50.6,7,y+.8-(k+1)*.2,-50.6+(k+1)*.38,WHITE,.02);
  for(let i=0;i<6;i++)column(m,-6.7+i*2.68,y+.8,-51.3,.46,8.6,12);
  m.box(-7.6,y+9.4,-55,7.6,y+10.5,-50.6,WHITE);m.box(-8,y+10.5,-55,8,y+10.75,-50.2,WHITE);
  m.tri([-7.8,y+10.75,-50.7],[7.8,y+10.75,-50.7],[0,y+13.6,-50.7],LIME);m.quad([-8.2,y+10.75,-50.1],[0,y+13.95,-50.1],[0,y+13.95,-57],[-8.2,y+10.75,-57],SLATE);m.quad([0,y+13.95,-50.1],[8.2,y+10.75,-50.1],[8.2,y+10.75,-57],[0,y+13.95,-57],SLATE);
  for(const s of[-1,1])m.quad([s*8.2,y+10.75,-50.1],[s*8.2,y+11.1,-50.1],[0,y+13.95,-50.1],[0,y+13.6,-50.1],WHITE);
  m.quad([8.2,y+10.75,-50.1],[8.2,y+11.1,-50.1],[0,y+13.95,-50.1],[0,y+13.55,-50.1],WHITE);m.quad([-8.2,y+11.1,-50.1],[-8.2,y+10.75,-50.1],[0,y+13.55,-50.1],[0,y+13.95,-50.1],WHITE);
  m.cyl(0,0,0,0,0,0,3,WHITE);m.at(0,y+11.95,-50.6,0);m.ball(0,0,0,.75,.75,.08,10,[.2,.42,.72]);m.at(0,0,0);
  m.box(-1.3,y+.8,-55,1.3,y+4.6,-54.8,DOOR);m.box(-.04,y+.8,-54.82,.04,y+4.6,-54.74,WHITE);m.box(-1.6,y+.8,-55,-1.3,y+5,-54.7,WHITE);m.box(1.3,y+.8,-55,1.6,y+5,-54.7,WHITE);m.box(-1.9,y+4.6,-55,1.9,y+5.1,-54.6,WHITE);
  // cupola
  m.cyl(0,y+13.4,-62.5,2.5,2.5,1.8,12,WHITE);for(let i=0;i<8;i++){const a=i/8*6.283;m.cyl(Math.cos(a)*2,y+15.2,-62.5+Math.sin(a)*2,.2,.17,2.6,6,WHITE);}m.cyl(0,y+15.2,-62.5,1.45,1.45,2.6,10,GLS);
  m.cyl(0,y+17.8,-62.5,2.5,2.5,.35,14,WHITE);m.ball(0,y+18.1,-62.5,2.2,2.3,2.2,14,SLATE,.04,0,true);m.cyl(0,y+20.3,-62.5,.22,.12,.7,6,[.83,.66,.25]);m.ball(0,y+21.2,-62.5,.28,.28,.28,6,[.83,.66,.25]);
  for(const x of[-18,18])chimney(m,x,y+9.4,-62);for(const x of[-9.5,9.5])chimney(m,x,y+11.4,-62.5);
  cBox(-33.2,-70,33.2,-54.4);cBox(-8,-55,8,-49);
  // forecourt and drive up the bank
  pRect('gravel',-15,-50.4,15,-39);
  // grand steps down the bank, stone sides
  pRect('stone',-7,-39,7,-26.5);
  for(let k=0;k<18;k++){const z0=-37.4+k*.55,yy=TERR-(k+1)*.19;m.box(-5.4,yy-1.6,z0,5.4,yy+.1,z0+.56,WHITE,.05);}
  for(const s of[-1,1]){for(let k=0;k<4;k++){const z0=-38+k*2.7,yy=TERR+1-k*.86;m.box(s*6-.45,yy-3.2,z0,s*6+.45,yy,z0+2.7,LIME);m.box(s*6-.58,yy,z0-.05,s*6+.58,yy+.16,z0+2.75,WHITE);}
    m.box(s*6-.6,-1.5,-27.4,s*6+.6,1.9,-26.2,LIME2);urn(m,s*6,1.9,-26.8,.9);urn(m,s*6,TERR+1.16,-37.4,.9);}
  cBox(-6.7,-38.2,6.7,-26);
})();
function urn(m,x,y,z,s){m.at(x,y,z);m.box(-.3*s,0,-.3*s,.3*s,.14*s,.3*s,WHITE);m.cyl(0,.14*s,0,.12*s,.16*s,.2*s,8,WHITE);m.cyl(0,.34*s,0,.16*s,.45*s,.42*s,10,WHITE);m.cyl(0,.76*s,0,.5*s,.5*s,.08*s,10,WHITE);m.ball(0,.95*s,0,.5*s,.4*s,.5*s,7,[.24,.45,.7],.4,.3);m.at(0,0,0);}

// ---- drive, fountain
pRect('gravel',-2.8,2,2.8,HALF);pCirc('gravel',FOUNT.x,FOUNT.z,9.5);pRect('gravel',-2.8,-27,2.8,2);pRect('gravel',2,.4,PART.x-PART.r-.5,3.6);
(function(){const m=W_;m.at(0,th(0,2),2);m.cyl(0,-.3,0,4.4,4.4,.75,24,LIME2);m.cyl(0,.45,0,4.55,4.55,.14,24,WHITE);m.cyl(0,.5,0,4.1,4.1,.1,24,[.36,.62,.8],.1);
  m.cyl(0,.4,0,.8,.45,1.5,10,WHITE);m.cyl(0,1.9,0,.45,2,.45,16,WHITE);m.cyl(0,2.3,0,1.8,1.8,.08,16,[.45,.7,.86],.1);m.cyl(0,2.3,0,.35,.25,1,8,WHITE);m.cyl(0,3.3,0,.25,1,.3,12,WHITE);m.ball(0,3.75,0,.28,.35,.28,8,[.45,.7,.86]);
  for(let i=0;i<12;i++){const a=i/12*6.283;for(let k=0;k<4;k++){const r=1+k*.42,y=3.6-k*k*.17-.0;m.cyl(Math.cos(a)*r*.95,y-.55,Math.sin(a)*r*.95,.035,.05,.6,4,[.86,.94,.99],.1,0);}}
  m.at(0,0,0);cCirc(0,2,4.6);})();

// ---- plants
const LEAF=[[.27,.45,.16],[.31,.5,.18],[.24,.41,.17],[.36,.5,.17]];
function oak(x,z,s){const y=th(x,z),m=W_,c=LEAF[(rnd()*4)|0];cCirc(x,z,.45*s,1.1);m.at(x,y,z,rnd()*6);m.cyl(0,-.3,0,.5*s,.28*s,3.3*s,7,BARK,.12,0);
  for(let i=0;i<3;i++){const a=i*2.1;m.cyl(Math.cos(a)*.6*s,2.4*s,Math.sin(a)*.6*s,.2*s,.1*s,1.8*s,5,BARK,.1,0);}
  m.ball(0,5.6*s,0,2.7*s,2.2*s,2.7*s,9,c,.16,.28);for(let i=0;i<6;i++){const a=i/6*6.283+rnd(),r=1.9*s;m.ball(Math.cos(a)*r,(4.5+rnd()*1.3)*s,Math.sin(a)*r,1.7*s,1.4*s,1.7*s,7,c,.18,.32);}m.at(0,0,0);}
function clipped(x,z,s){const y=th(x,z),m=W_;cCirc(x,z,.22,.95);m.at(x,y,z,rnd()*6);m.cyl(0,-.2,0,.16,.13,2.2*s,7,BARK,.1,0);m.ball(0,3.35*s,0,1.45*s,1.45*s,1.45*s,10,[.25,.44,.17],.14,.09);m.at(0,0,0);}
function cypress(x,z,s,nc){const y=th(x,z),m=W_;if(!nc)cCirc(x,z,.5,.85);m.at(x,y,z,rnd()*6);m.cyl(0,-.2,0,.15,.15,.6,5,BARK,0,0);for(let k=0;k<5;k++)m.cyl(0,.35+k*1.25*s,0,(.88-k*.13)*s,(.62-k*.14)*s,1.45*s,8,[.17,.34,.18],.16);m.cyl(0,6.5*s,0,.3*s,0,1.3*s,7,[.17,.34,.18],.1);m.at(0,0,0);}
function cone(x,z,h){const m=W_;m.at(x,th(x,z),z);m.cyl(0,-.1,0,.75,0,h,10,HEDGE,.14);m.at(0,0,0);}
function hedge(x0,z0,x1,z1,h,pad){const m=W_,L=Math.max(x1-x0,z1-z0),n=Math.max(1,Math.round(L/2)),al=x1-x0>z1-z0;m.at(0,0,0);for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,X0=al?mix(x0,x1,a):x0,X1=al?mix(x0,x1,b):x1,Z0=al?z0:mix(z0,z1,a),Z1=al?z1:mix(z0,z1,b),y=th((X0+X1)/2,(Z0+Z1)/2),e=rnd()*.05;m.box(X0,y-.8,Z0,X1,y+h+e,Z1,HEDGE,.16);}cBox(x0,z0,x1,z1,pad===undefined?.55:pad);}

// flowers: x,z,color index. killed ones shrink
const FLW=[];const FCOL=[[.88,.2,.27],[.96,.76,.18],[.32,.42,.9],[.95,.95,.93],[.86,.38,.7],[.45,.62,.95]];
function bed(x0,z0,x1,z1,den,cols){pRect('mulch',x0,z0,x1,z1);const n=(x1-x0)*(z1-z0)*den;for(let i=0;i<n;i++)FLW.push([mix(x0+.15,x1-.15,rnd()),mix(z0+.15,z1-.15,rnd()),cols[(rnd()*cols.length)|0]]);}

// avenue
for(let z=18;z<=92;z+=9.2)for(const x of[-6.2,6.2])clipped(x,z,1);
// house plants and terrace beds
for(const x of[-30.8,-26.2,-20.5,-14.5,14.5,20.5,26.2,30.8])cone(x,x*x>576?-53:-55.4,2.4);
bed(-34,-54,-9,-50.6,3.2,[2,3,5]);bed(9,-54,34,-50.6,3.2,[2,3,5]);
for(const s of[-1,1]){for(const z of[-73,-62,-51])cypress(s*38.5,z,1.15);bed(Math.min(s*16,s*21),-47,Math.max(s*16,s*21),-42,3,[0,1]);bed(Math.min(s*28,s*33),-47,Math.max(s*28,s*33),-42,3,[4,3]);}
hedge(-38,-79,38,-77.8,2.4);

// ---- parterre
(function(){const c=PART,r=c.r,g=2.6,h=.75;pCirc('gravel',c.x,c.z,3.1);
  for(const s of[-1,1]){hedge(c.x-r,c.z+s*r-.4,c.x-g,c.z+s*r+.4,h+.4);hedge(c.x+g,c.z+s*r-.4,c.x+r,c.z+s*r+.4,h+.4);
    hedge(c.x+s*r-.4,c.z-r+.4,c.x+s*r+.4,c.z-g,h+.4);hedge(c.x+s*r-.4,c.z+g,c.x+s*r+.4,c.z+r-.4,h+.4);}
  let k=0;for(const sx of[-1,1])for(const sz of[-1,1]){const x=c.x+sx*9,z=c.z+sz*9,q=4.3,cs=[[0,3],[1,3],[2,5],[4,3]][k++];
    pRect('mulch',x-q-.7,z-q-.7,x+q+.7,z+q+.7);bed(x-q,z-q,x+q,z+q,3.6,cs);
    hedge(x-q,z-q,x+q,z-q+.5,h,0);hedge(x-q,z+q-.5,x+q,z+q,h,0);hedge(x-q,z-q+.5,x-q+.5,z+q-.5,h,0);hedge(x+q-.5,z-q+.5,x+q,z+q-.5,h,0);COL.push({t:1,x0:x-q,z0:z-q,x1:x+q,z1:z+q});
    cone(x,z,3.2);for(const a of[-1,1])for(const b of[-1,1]){W_.at(x+a*(q-.25),th(x,z),z+b*(q-.25));W_.ball(0,1,0,.55,.55,.55,8,HEDGE,.14,.08);W_.at(0,0,0);}}
  const y=th(c.x,c.z);W_.cyl(c.x,y-.2,c.z,1.3,1.3,.5,14,LIME2);W_.cyl(c.x,y+.3,c.z,.5,.38,1.1,8,WHITE);urn(W_,c.x,y+1.4,c.z,1.3);cCirc(c.x,c.z,1.4);})();

// ---- glasshouse
(function(){const m=W_,g=GLASS,y=th(g.x,g.z),x0=g.x-g.w/2,x1=g.x+g.w/2,z0=g.z-g.d/2,z1=g.z+g.d/2,P=[.72,.86,.95];cBox(x0,z0,x1,z1,1.1);
  m.box(x0,y-.8,z0,x1,y+.8,z1,LIME2);const n=11;for(let i=0;i<n;i++){const a=mix(z0,z1,i/n),b=mix(z0,z1,(i+1)/n);
    for(const s of[-1,1]){const X=g.x+s*g.w/2,q=(p,q2,r,t)=>s>0?m.quad(p,q2,r,t,P,.12):m.quad(t,r,q2,p,P,.12);q([X,y+.8,b],[X,y+.8,a],[X,y+3.2,a],[X,y+3.2,b]);q([X,y+3.2,b],[X,y+3.2,a],[g.x+s*2.6,y+5,a],[g.x+s*2.6,y+5,b]);q([g.x+s*2.6,y+5,b],[g.x+s*2.6,y+5,a],[g.x,y+5.7,a],[g.x,y+5.7,b]);
      m.box(X-.06,y+.8,a-.05,X+.06,y+3.2,a+.05,WHITE);}
  }
  for(const s of[0,1]){const Z=s?z1:z0,f=(...p)=>{if(!s)p.reverse();for(let i=1;i<p.length-1;i++)m.tri(p[0],p[i],p[i+1],P,.08);};f([x0,y+.8,Z],[x1,y+.8,Z],[x1,y+3.2,Z],[g.x+2.6,y+5,Z],[g.x,y+5.7,Z],[g.x-2.6,y+5,Z],[x0,y+3.2,Z]);
    for(let i=0;i<=6;i++){const x=mix(x0,x1,i/6),d=Math.abs(x-g.x),t=d>2.6?mix(5,3.2,(d-2.6)/1.9):mix(5.7,5,d/2.6);m.box(x-.05,y+.8,Z-.07,x+.05,y+t,Z+.07,WHITE);}m.box(g.x-.8,y,Z-.1,g.x+.8,y+2.7,Z+.1,DOOR);}
  m.box(x0-.1,y+3.12,z0-.1,x0+.1,y+3.28,z1+.1,WHITE);m.box(x1-.1,y+3.12,z0-.1,x1+.1,y+3.28,z1+.1,WHITE);m.box(g.x-.12,y+5.6,z0-.1,g.x+.12,y+6,z1+.1,WHITE);
  bed(x1+.3,z0,x1+2.3,z1,3.4,[0,1,4]);})();

// ---- temple on the hill
(function(){const m=W_,t=TEMPLE,y=th(t.x,t.z);cCirc(t.x,t.z,4.9,.9);m.at(t.x,y,t.z);for(let k=0;k<3;k++)m.cyl(0,-.8+k*.25,0,5-k*.4,5-k*.4,.95,24,k&1?LIME:WHITE);
  for(let i=0;i<10;i++){const a=(i+.5)/10*6.283;column(m,Math.cos(a)*3.5,.62,Math.sin(a)*3.5,.29,4.3,9);}
  m.cyl(0,4.9,0,4.05,4.05,.7,24,WHITE);m.cyl(0,5.6,0,4.35,4.35,.2,24,LIME2);m.ball(0,5.75,0,3.8,2.9,3.8,18,SLATE,.05,0,true);m.cyl(0,8.6,0,.25,.1,.8,6,[.83,.66,.25]);
  m.cyl(0,.6,0,.7,.6,1,8,LIME2);m.cyl(0,1.6,0,.32,.4,1.1,8,WHITE);m.ball(0,3,0,.27,.33,.27,8,WHITE);m.box(-.62,2.1,-.13,.62,2.4,.13,WHITE);m.at(0,0,0);
  for(let i=0;i<8;i++){const a=i/8*6.283+.39;cypress(t.x+Math.cos(a)*11,t.z+Math.sin(a)*11,.72);}})();

// ---- pond, gate, wall
pCirc('stone',POND.x,POND.z,POND.rx+.8,POND.rz+.8);pCirc('water',POND.x,POND.z,POND.rx,POND.rz);
for(let i=0;i<46;i++){const a=i/46*6.283,x=POND.x+Math.cos(a)*(POND.rx+.35),z=POND.z+Math.sin(a)*(POND.rz+.35);W_.at(x,th(x,z),z,a);W_.ball(0,.02,0,.8,.28,.55,6,[.7,.68,.62],.15,.2);if(i%5===0)for(let k=0;k<9;k++)W_.cyl(-1+rnd(),0,rnd()*2-1,.03,.01,1+rnd()*.7,3,[.38,.52,.2],.2,0);}W_.at(0,0,0);
for(let i=0;i<14;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*.7,x=POND.x+Math.cos(a)*r*POND.rx,z=POND.z+Math.sin(a)*r*POND.rz;W_.cyl(x,-1.9,z,.55,.55,.05,8,[.3,.55,.25],.1);if(i%3===0)W_.ball(x,-1.75,z,.2,.18,.2,6,[.95,.8,.9]);}
(function(){const m=W_,E=100.4;m.at(0,0,0);for(const s of[-1,1])for(let k=0;k<40;k++){const a=-E+k*E/20,b=a+E/20;
    m.box(a,-1,s*E-.3,b,1.7,s*E+.3,LIME2,.08);m.box(a,1.7,s*E-.42,b,1.88,s*E+.42,WHITE);m.box(s*E-.3,-1,a,s*E+.3,1.7,b,LIME2,.08);m.box(s*E-.42,1.7,a,s*E+.42,1.88,b,WHITE);
    if(k%4===0){m.box(a-.45,-1,s*E-.45,a+.45,2.2,s*E+.45,LIME);m.ball(a,2.5,s*E,.36,.36,.36,7,WHITE);m.box(s*E-.45,-1,a-.45,s*E+.45,2.2,a+.45,LIME);m.ball(s*E,2.5,a,.36,.36,.36,7,WHITE);}}
  for(const s of[-1,1]){m.box(s*3.6-.8,-1,99.4,s*3.6+.8,4.6,101.2,LIME,.03);m.box(s*3.6-1,4.6,99.2,s*3.6+1,4.9,101.4,WHITE);urn(m,s*3.6,4.9,100.3,1.3);for(let k=0;k<9;k++)m.box(s*(.2+k*.32)-.04,.1,100,s*(.2+k*.32)+.04,2.4+k*.12,100.08,[.12,.25,.45]);m.box(Math.min(0,s*2.9),.5,99.98,Math.max(0,s*2.9),.6,100.1,[.12,.25,.45]);}
  const L=HALF;pRect('mulch',-L,-L,L,-98.6);pRect('mulch',-L,98.6,-2.8,L);pRect('mulch',2.8,98.6,L,L);pRect('mulch',-L,-L,-98.6,L);pRect('mulch',98.6,-L,L,L);
  // countryside past the wall
  const G=[.42,.58,.26],B=900;m.quad([-B,-.05,B],[B,-.05,B],[B,-.05,L],[-B,-.05,L],G);m.quad([-B,-.05,-L],[B,-.05,-L],[B,-.05,-B],[-B,-.05,-B],G);m.quad([-B,-.05,L],[-L,-.05,L],[-L,-.05,-L],[-B,-.05,-L],G);m.quad([L,-.05,L],[B,-.05,L],[B,-.05,-L],[L,-.05,-L],G);
  for(let i=0;i<150;i++){const a=i/150*6.283,r=(118+rnd()*34)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))*.96,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<7&&z>0)continue;const s=1.5+rnd()*1.3;m.ball(x,3.4*s,z,3.2*s,3.3*s,3.2*s,7,LEAF[(rnd()*4)|0],.16,.3);}
  for(let i=0;i<26;i++){const a=i/26*6.283,r=420+rnd()*160;m.ball(Math.cos(a)*r,-10,Math.sin(a)*r,120,38+rnd()*28,120,10,[.4,.56,.32],.03,.1);}
})();

// ---- specimen trees
for(const[x,z,s]of[[-88,20,1.4],[-62,-22,1.2],[-30,24,1.25],[-90,-50,1.4],[-64,-52,1.2],[-78,-84,1.5],[-52,-88,1.1],[58,-50,1.3],[84,-62,1.5],[68,-86,1.2],[88,-24,1.2],[-24,46,1.2],[-22,82,1.35],[-90,88,1.4],[-86,42,1.1],[28,40,1.15],[26,84,1.3],[90,92,1.4],[92,40,1.2],[-44,90,1.1],[24,-18,1]])oak(x,z,s);
for(const x of[-10.5,10.5])for(const z of[-21,-14])cypress(x,z,.8);
// a gnome, because there is always a gnome
(function(){const x=-33.5,z=66,m=W_;cCirc(x,z,.22,.35);m.at(x,th(x,z),z,1.4);m.cyl(0,0,0,.2,.17,.35,8,[.18,.42,.78]);m.ball(0,.45,0,.15,.15,.15,7,[.95,.75,.62]);m.cyl(0,.32,.08,.13,.03,.2,7,WHITE);m.cyl(0,.52,0,.18,0,.42,8,[.85,.18,.16]);m.at(0,0,0);})();

// ---- mower models. x right, y up, minus z is forward. body, wheels and driver are separate meshes
const BLK=[.13,.13,.14],GRY=[.55,.57,.6],YEL=[1,.82,.25],TIRE=[.16,.16,.17];
const MOWERS=[
 {k:'rider',n:'Backyard Rider',d:'Three and a half foot deck. Slow, loud and proud, with a cup holder.',cost:0,deck:1.1,dz:.05,v:3.4,L:1.25,T:.46,H:.66,pw:1,col:[.16,.42,.8],r:.72,fr:.2,rr:.27,fx:.4,rx:.45,fz:-.68,rz:.52},
 {k:'tractor',n:'Garden Tractor',d:'Five foot deck, big hood, does not slow down much in tall grass.',cost:600,deck:1.55,dz:0,v:4.1,L:1.45,T:.54,H:.7,pw:1.8,col:[.1,.32,.64],r:.82,fr:.24,rr:.38,fx:.48,rx:.52,fz:-.82,rz:.6},
 {k:'zero',n:'Zero Turn',d:'Six foot deck, sits low, spins on the spot.',cost:2200,deck:1.85,dz:-.25,v:5.6,L:1.3,T:.66,H:.6,pw:2.8,col:[.2,.55,.92],r:.95,fr:.18,rr:.36,fx:.52,rx:.66,fz:-.95,rz:.45,zero:true},
 {k:'wide',n:'Estate Wide Boy',d:'Three decks, fourteen feet across. Mows a lawn like erasing a whiteboard.',cost:7500,deck:4.3,dz:-1.05,v:6.4,L:1.9,T:.8,H:.86,pw:6,col:[.08,.27,.56],r:1.25,fr:.3,rr:.5,fx:.75,rx:.8,fz:-.85,rz:.95}];
function mowerMesh(o){const b=new Mesh(),d=new Mesh(),C=o.col,D=C.map(v=>v*.7),w=o.deck/2;
  const drv=(x,y,z)=>{const S=[.95,.93,.86],J=[.25,.35,.6],K=[.85,.64,.5];d.at(x,y,z);d.box(-.19,0,-.12,.19,.52,.12,S);d.box(-.2,-.08,-.5,-.04,.08,.08,J);d.box(.04,-.08,-.5,.2,.08,.08,J);d.box(-.19,-.5,-.52,-.05,.02,-.38,J);d.box(.05,-.5,-.52,.19,.02,-.38,J);
    d.box(-.27,.16,-.42,-.18,.27,.0,K);d.box(.18,.16,-.42,.27,.27,.0,K);d.box(-.29,.2,-.12,-.17,.5,.1,S);d.box(.17,.2,-.12,.29,.5,.1,S);d.ball(0,.68,0,.13,.15,.13,8,K);d.cyl(0,.74,0,.27,.25,.035,12,YEL);d.cyl(0,.76,0,.15,.13,.13,9,YEL);d.cyl(0,.77,0,.155,.15,.04,9,C);d.at(0,0,0);};
  const deck=(x,z,W)=>{b.box(x-W/2,.09,z-.42,x+W/2,.27,z+.42,D);b.box(x-W/2-.02,.07,z-.44,x+W/2+.02,.13,z+.44,BLK);const n=W>1.5?3:2;for(let i=0;i<n;i++)b.cyl(x+(i-(n-1)/2)*W/n,.27,z,.12,.1,.09,9,GRY);};
  if(o.k==='wide'){deck(0,o.dz,1.7);deck(-1.45,o.dz+.55,1.4);deck(1.45,o.dz+.55,1.4);b.box(-1.5,.36,o.dz+.45,1.5,.44,o.dz+.6,YEL);b.box(-.6,.35,-1,.6,.62,1.2,BLK);b.box(-.62,.55,.45,.62,1.15,1.5,C);b.box(-.5,1.15,.6,.5,1.2,1.4,D);for(let i=0;i<5;i++)b.box(-.45,.65+i*.09,1.5,.45,.69+i*.09,1.53,BLK);b.box(-.45,.55,-.95,.45,.85,-.5,C);
    b.box(-.3,.62,-.05,.3,.78,.45,BLK);b.box(-.3,.78,.32,.3,1.3,.44,BLK);for(const s of[-1,1]){b.box(s*.58-.04,1.1,.5,s*.58+.04,2.25,.58,BLK);b.box(s*.58-.04,.6,-.75,s*.58+.04,2.25,-.67,BLK);}b.box(-.75,2.22,-.9,.75,2.32,.75,C);b.cyl(0,.85,-.62,.05,.05,.3,6,BLK);drv(0,.86,.2);}
  else if(o.zero){deck(0,o.dz,o.deck);b.box(-.42,.3,-1,.42,.42,.8,BLK);b.box(-.45,.4,.3,.45,.8,.95,C);b.box(-.38,.8,.45,.38,.95,.88,BLK);b.box(-.62,.42,-.3,-.34,.72,.35,C);b.box(.34,.42,-.3,.62,.72,.35,C);b.box(-.4,.42,-1.02,.4,.52,-.62,C);b.box(-.26,.55,-.18,.26,.68,.26,YEL);b.box(-.26,.68,.18,.26,1.15,.28,YEL);
    for(const s of[-1,1]){b.box(s*.44-.03,.7,-.3,s*.44+.03,1.06,-.24,GRY);b.box(s*.3-.14,1.03,-.33,s*.3+.14,1.09,-.27,BLK);b.box(s*.46-.04,.7,.4,s*.46+.04,1.75,.47,BLK);}b.box(-.5,1.7,.4,.5,1.78,.47,BLK);drv(0,.76,.05);}
  else{const s=o.k==='tractor'?1.15:1;deck(0,o.dz,o.deck);b.box(-.22*s,.3,-1*s,.22*s,.42,.85*s,BLK);b.box(-.27*s,.4,-1.02*s,.27*s,.82*s,-.3*s,C);b.box(-.22*s,.82*s,-.95*s,.22*s,.88*s,-.32*s,D);b.box(-.23*s,.45,-1.05*s,.23*s,.76*s,-1.02*s,BLK);for(const q of[-1,1])b.box(q*.15*s-.05,.64*s,-1.08*s,q*.15*s+.05,.74*s,-1.04*s,YEL);
    b.box(-.24*s,.4,-.3*s,.24*s,.98*s,-.2*s,BLK);b.box(-.44*s,.34,-.25*s,.44*s,.4,.2*s,GRY);for(const q of[-1,1])b.box(q*.45*s-.15,.52*s,.2*s,q*.45*s+.15,.6*s,.84*s,C);b.box(-.32*s,.4,.18*s,.32*s,.58*s,.86*s,C);b.box(-.23,.58*s,.15,.23,.66*s,.55,YEL);b.box(-.23,.66*s,.48,.23,1.06*s,.57,YEL);b.box(-.03,.8*s,-.26*s,.03,1*s,-.1*s,BLK);for(let i=0;i<8;i++){const a=i/8*6.283;b.box(Math.cos(a)*.17-.05,1*s+Math.sin(a)*.07,-.1*s+Math.sin(a)*.14-.04,Math.cos(a)*.17+.05,1.03*s+Math.sin(a)*.07,-.1*s+Math.sin(a)*.14+.04,BLK);}drv(0,.74*s,.32);
    b.box(w-.02,.13,o.dz-.2,w+.22,.24,o.dz+.2,BLK);}
  const f=new Mesh(),r=new Mesh(),fw=o.k==='wide'?.28:.16,rw=o.k==='wide'?.42:o.k==='rider'?.24:.3;f.wheel(0,0,0,o.fr,fw,TIRE,o.k==='wide'?YEL:[.95,.95,.92]);r.wheel(0,0,0,o.rr,rw,TIRE,o.k==='wide'?YEL:[.95,.95,.92]);
  return{b:b.arr(),d:d.arr(),f:f.arr(),r:r.arr()};}

// lawns with their own progress
const LAWNS=['House terrace','West lawn','Flower garden','Pond side','Temple hill'];
const lawnOf=(x,z)=>z<-30?0:z<32?(x<0?1:2):(x<0?3:4);
