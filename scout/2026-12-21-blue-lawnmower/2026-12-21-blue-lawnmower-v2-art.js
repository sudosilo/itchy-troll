// BLUE PHONE EDIT: Lawn Mower Simulator v2, grass art. pictures, words, a judge
'use strict';
const ART_X=-37,ART_Z=-1,ART_R=20,ART_N=200,ART_S=16.6,AI0=Math.round((ART_X-ART_R+HALF)/CELL),AJ0=Math.round((ART_Z-ART_R+HALF)/CELL);
// ---- drawings. lines in a box from minus one to one, y points up
const arcP=(x,y,r,a,b,ry)=>{const n=Math.max(6,Math.ceil(Math.abs(b-a)/12)),o=[];for(let i=0;i<=n;i++){const t=(a+(b-a)*i/n)*DEG;o.push([x+Math.cos(t)*r,y+Math.sin(t)*(ry||r)]);}return o;};
const PICS={
 smiley:['Smiley','a smiley',[arcP(0,0,1,90,450),[[-.36,.18],[-.36,.46]],[[.36,.18],[.36,.46]],arcP(0,-.05,.56,205,335)],150],
 text:['Text smile','a text smile',[[[-.95,.38],[-.95,.52]],[[-.95,-.52],[-.95,-.38]],[[-.5,0],[.05,0]],arcP(-.35,0,1.2,-46,46)],110],
 heart:['Heart','a heart',[Array.from({length:41},(_,i)=>{const t=i/40*6.28319;return[Math.pow(Math.sin(t),3),(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/16];})],100],
 star:['Star','a star',[Array.from({length:11},(_,i)=>{const a=(90+i*36)*DEG,r=i&1?.42:1;return[Math.cos(a)*r,Math.sin(a)*r];})],130],
 pine:['Pine tree','a pine tree',[[[0,1],[.45,.4],[.22,.4],[.62,-.15],[.34,-.15],[.8,-.7],[-.8,-.7],[-.34,-.15],[-.62,-.15],[-.22,.4],[-.45,.4],[0,1]],[[0,-.7],[0,-1]]],150],
 oak:['Tree','a tree',[arcP(0,.35,.65,-90,270),[[0,-.3],[0,-1]]],80],
 house:['House','a house',[[[-.8,.15],[-.8,-.95],[.8,-.95],[.8,.15],[-.8,.15],[0,.95],[.8,.15]],[[-.22,-.95],[-.22,-.35],[.22,-.35],[.22,-.95]]],130],
 fish:['Fish','a fish',[[...arcP(-.2,-.62,1.02,37,143),...arcP(-.2,.62,1.02,217,323)],[[.6,0],[1,.45],[1,-.45],[.6,0]],[[-.62,.1],[-.6,.1]]],140],
 cat:['Cat','a cat',[[...arcP(0,-.15,.8,58,122),[-.72,.95],...arcP(0,-.15,.8,155,385),[.72,.95],arcP(0,-.15,.8,58,60)[0]],[[-.3,0],[-.3,.14]],[[.3,0],[.3,.14]],[[-.22,-.48],[0,-.35],[.22,-.48]]],170],
 flower:['Flower','a flower',[arcP(0,.4,.2,0,360),...[90,18,-54,-126,162].map(a=>arcP(Math.cos(a*DEG)*.38,.4+Math.sin(a*DEG)*.38,.24,a-125,a+125)),[[0,-.12],[0,-1]],[[0,-.75],[.4,-.45]]],170],
 bolt:['Lightning','a lightning bolt',[[[.3,1],[-.55,-.1],[0,-.1],[-.3,-1],[.6,.25],[.05,.25],[.3,1]]],110],
 boat:['Sailboat','a sailboat',[[[-.95,-.45],[-.6,-.95],[.6,-.95],[.95,-.45],[-.95,-.45]],[[0,-.45],[0,1],[.75,-.15],[0,-.15]],[[0,.7],[-.6,-.15],[0,-.15]]],140]};
const FONT={A:'002640,1232',B:'00063645443303,3342413000',C:'4536160501103041',D:'00062644422000',E:'46060040,0333',F:'460600,0333',G:'45361605011030414323',H:'0006,4046,0343',I:'2026',J:'4641301001',K:'0006,460340',L:'060040',M:'0006234640',N:'00064046',O:'100105163645413010',P:'00063645443303',Q:'100105163645413010,2240',R:'00063645443303,2340',S:'453616050413334241301001',T:'0646,2620',U:'060110304146',V:'062046',W:'0610233046',X:'0046,0640',Y:'062346,2320',Z:'06460040',
 0:'100105163645413010',1:'152620',2:'05163645440040',3:'05163645443323,334241301001',4:'30360242',5:'460603334241301001',6:'4536160501103041423303',7:'064610',8:'13040516364544331302011030414233',9:'0110304145361605041343','!':'2622,2021'};
const glyph=c=>FONT[c].split(',').map(l=>l.match(/../g).map(p=>[+p[0],+p[1]]));
function wordLines(w){const rows=w.split(' '),W=Math.max(...rows.map(r=>r.length*4+(r.length-1)*2.4)),H=rows.length*6+(rows.length-1)*2.6,k=2/Math.max(W,H),o=[];
  rows.forEach((r,j)=>{const x0=-(r.length*4+(r.length-1)*2.4)/2,y0=H/2-6-j*8.6;[...r].forEach((c,i)=>glyph(c).forEach(l=>o.push(l.map(p=>[(x0+i*6.4+p[0])*k,(y0+p[1])*k]))));});return o;}
const SAYS=['HI','YO','LOL','HI MOM','YEE HAW','SEND HELP'];
const cleanWord=t=>t.toUpperCase().replace(/[^A-Z0-9! ]/g,'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w.slice(0,4)).join(' ');
function trace(x,L,s){x.beginPath();for(const l of L){l.forEach((p,i)=>i?x.lineTo(p[0]*s,-p[1]*s):x.moveTo(p[0]*s,-p[1]*s));}}
function thumb(L){const c=document.createElement('canvas');c.width=c.height=168;const x=c.getContext('2d');x.fillStyle='#456f27';x.fillRect(0,0,168,168);x.fillStyle='#4f7b2c';for(let i=0;i<260;i++)x.fillRect((i*67)%168,(i*113)%168,2,6);x.translate(84,84);x.lineCap=x.lineJoin='round';x.strokeStyle='#a5dc62';x.lineWidth=11;trace(x,L,68);x.stroke();return c;}

// ---- the field. your own lawn is put aside and comes back untouched
function raster(L,w){const c=document.createElement('canvas');c.width=c.height=ART_N;const x=c.getContext('2d',{willReadFrequently:true});x.setTransform(1/CELL,0,0,1/CELL,ART_N/2,ART_N/2);x.lineCap=x.lineJoin='round';x.strokeStyle='#fff';x.lineWidth=w;trace(x,L,ART_S);x.stroke();const d=x.getImageData(0,0,ART_N,ART_N).data,o=new Uint8Array(ART_N*ART_N);for(let i=0;i<o.length;i++)o[i]=d[i*4+3];return o;}
function fillField(){for(let j=-8;j<ART_N+8;j++)for(let i=-8;i<ART_N+8;i++){const k=(AJ0+j)*N+AI0+i;if(REG[k]>8)continue;const a=hsh(i,j)*6.283;ST[k*4]=205+hsh(j,i)*40;ST[k*4+1]=128+Math.cos(a)*20;ST[k*4+2]=128+Math.sin(a)*20;}upload(0,N);}
function startArt(t){ // t has key, name, lines. no lines means freehand
  if(!G.started)go(false);lnEnd();
  if(!ART){saveLawn();ART={keep:ST.slice(),x:G.x,z:G.z,a:G.a,mo:MO,t0:performance.now(),view:'sky'};MO=MOWERS[2];}
  const g=new Uint8Array(N*N);
  Object.assign(ART,{t,core:null,tol:null,n:0,paint:!!t.lines&&S.paint!==false});
  if(t.lines){ART.core=raster(t.lines,1.3);ART.tol=raster(t.lines,4.1);for(const v of ART.core)if(v>127)ART.n++;if(ART.paint){const b=raster(t.lines,1.7);for(let j=0;j<ART_N;j++)for(let i=0;i<ART_N;i++)g[(AJ0+j)*N+AI0+i]=b[j*ART_N+i];}}
  paintGuide(g);fillField();
  let sx=ART_X,sz=ART_Z+ART_R-1;Object.assign(G,{x:sx,z:sz,a:0,v:0,w:0,wheel:0,lift:0,liftV:0,side:0,rolled:0,look:0,lookY:0});CAM.a=0;CAM.init=false;setLever(0);setBlade(false);pose(0);PA.length=0;
  $('art').hidden=$('res').hidden=true;$('linebox').hidden=true;$('artbox').hidden=false;$('aName').textContent=t.name;mapT=0;say(t.lines?ART.paint?'Drive to a line, then blades on':'Match the little map, no lines this time':'Draw something the judge can name');}
function leaveArt(){if(!ART)return;ST.set(ART.keep);G.x=ART.x;G.z=ART.z;G.a=CAM.a=ART.a;MO=ART.mo;growAcc+=(performance.now()-ART.t0)/1000*230/GROWS[S.grow][1];ART=null;Object.assign(G,{v:0,w:0,wheel:0,lift:0,liftV:0,side:0,rolled:0});CAM.init=false;PA.length=0;
  paintGuide(new Uint8Array(N*N));recount();upload(0,N);setLever(0);setBlade(false);pose(0);$('artbox').hidden=$('res').hidden=true;$('linebox').hidden=false;mapT=0;dirtySave=true;}
const cutAt=(i,j)=>ST[((AJ0+j)*N+AI0+i)*4]<LONG;
function artScore(){let c=0,s=0,t=0;for(let j=0;j<ART_N;j++)for(let i=0;i<ART_N;i++)if(cutAt(i,j)){t++;const k=j*ART_N+i;if(ART.core){if(ART.core[k]>127)c++;else if(ART.tol[k]<128)s++;}}
  const cov=ART.n?c/ART.n:0,mess=ART.n?s/ART.n:0;return{cov,mess,t,p:Math.round(100*clamp(cov-mess*.7,0,1))};}
function artPic(x,n,ghost){const I=x.createImageData(n,n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=(i*ART_N/n)|0,b=(j*ART_N/n)|0,k=b*ART_N+a,o=(j*n+i)*4,c=cutAt(a,b),v=(hsh(a,b)-.5)*14,z=(ST[((AJ0+b)*N+AI0+a)*4+2]-128)*-.14;let q=c?[140+z+v*.5,205+z+v*.5,82]:[72+v,112+v,40];if(ghost&&!c&&ART.core&&ART.core[k]>127)q=[205,222,240];if(ghost&&c&&ART.tol&&ART.tol[k]<128)q=[205,120,70];I.data[o]=q[0];I.data[o+1]=q[1];I.data[o+2]=q[2];I.data[o+3]=255;}x.putImageData(I,0,0);}
function artHud(){artPic(mx,164,true);const p=164/(ART_R*2);mx.save();mx.translate((G.x-ART_X+ART_R)*p,(G.z-ART_Z+ART_R)*p);mx.rotate(G.a);mx.fillStyle='#1c5fae';mx.strokeStyle='#fff';mx.lineWidth=2.5;mx.beginPath();mx.moveTo(0,-11);mx.lineTo(8,8);mx.lineTo(-8,8);mx.closePath();mx.fill();mx.stroke();mx.restore();
  if(ART.core){const s=artScore();txt($('aPct'),s.p+'%'+(s.mess>.05?'  messy':''));}else txt($('aPct'),G.blade?'Cutting':'Blades off');}

// ---- the judge. compares what got cut with every picture and letter, at any angle
const JN=48,JT=[];
function jDist(m){const d=new Float32Array(JN*JN).fill(99);for(let i=0;i<d.length;i++)if(m[i])d[i]=0;const g=(i,j,v)=>i<0||j<0||i>=JN||j>=JN?99:d[j*JN+i]+v;
  for(let j=0;j<JN;j++)for(let i=0;i<JN;i++){const k=j*JN+i;d[k]=Math.min(d[k],g(i-1,j,1),g(i,j-1,1),g(i-1,j-1,1.41),g(i+1,j-1,1.41));}
  for(let j=JN-1;j>=0;j--)for(let i=JN-1;i>=0;i--){const k=j*JN+i;d[k]=Math.min(d[k],g(i+1,j,1),g(i,j+1,1),g(i+1,j+1,1.41),g(i-1,j+1,1.41));}return d;}
function jNorm(P,a){const c=Math.cos(a),s=Math.sin(a),q=[];let x0=9e9,x1=-9e9,y0=9e9,y1=-9e9;for(const p of P){const x=p[0]*c-p[1]*s,y=p[0]*s+p[1]*c;q.push([x,y]);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const h=Math.max(x1-x0,y1-y0)/2||1,cx=(x0+x1)/2,cy=(y0+y1)/2,m=new Uint8Array(JN*JN),k=(JN-5)/2;for(const p of q){const i=Math.round((p[0]-cx)/h*k+JN/2-.5),j=Math.round((p[1]-cy)/h*k+JN/2-.5);m[j*JN+i]=1;}
  const l=[];for(let i=0;i<m.length;i++)if(m[i])l.push(i);return{d:jDist(m),l};}
function jInit(){if(JT.length)return;const add=(k,name,L,pay,fill)=>{for(const w of[.1,.19]){const c=document.createElement('canvas');c.width=c.height=110;const x=c.getContext('2d',{willReadFrequently:true});x.translate(55,55);x.lineCap=x.lineJoin='round';x.lineWidth=w*48;trace(x,L,46);x.stroke();if(fill){x.fill();}const d=x.getImageData(0,0,110,110).data,P=[];for(let i=0;i<12100;i++)if(d[i*4+3]>127)P.push([i%110,(i/110)|0]);JT.push({k,name,pay,fill:!!fill,...jNorm(P,0)});if(fill)break;}};
  for(const k in PICS){const p=PICS[k];add(k,p[1],p[2],p[3]);if(['heart','star','pine','oak','house','fish','bolt'].includes(k))add(k,p[1],p[2],p[3],true);}
  for(const c in FONT)if(c>='A')add(c,(('AEFHILMNORSX').includes(c)?'an ':'a ')+c,glyph(c).map(l=>l.map(p=>[(p[0]-2)/3,(p[1]-3)/3])),45);}
function jErr(u,t){let a=0,b=0;for(const i of u.l){const v=Math.max(0,t.d[i]-1);a+=v*Math.min(v,6);}for(const i of t.l){const v=Math.max(0,u.d[i]-1);b+=v*Math.min(v,6);}return Math.sqrt(a/u.l.length)+Math.sqrt(b/t.l.length);}
const SIMPLE='ILVTJCUODPX';
function judge(P,o){jInit();o=o||{};const st=Math.max(1,Math.floor(P.length/2500));if(st>1)P=P.filter((_,i)=>i%st===0);let best=null;const A=o.up?[-10,0,10]:Array.from({length:24},(_,i)=>i*15-180);
  for(const a of A){const u=jNorm(P,a*DEG);for(const t of JT){const L=t.k.length===1;if(o.letters&&!L)continue;if(o.auto&&(t.fill||L&&SIMPLE.includes(t.k)))continue;let e=jErr(u,t)+(t.fill?.7:0)+Math.abs(a)*(L?.004:.0012);if(!best||e<best.e)best={e,k:t.k,name:t.name,pay:t.pay};}}
  if(best)best.q=clamp(1-(best.e-.35)/1.5,0,1);return best;}
const J_OK=1.3,W_OK=2; // anything worse than this and the judge shrugs
// groups of cut cells on a coarse grid
function groups(at,n,m){const id=new Int32Array(n*m).fill(-1),G2=[];for(let s=0;s<n*m;s++){if(id[s]>=0||!at(s%n,(s/n)|0))continue;const g={c:[],x0:n,x1:0,y0:m,y1:0},q=[s];id[s]=G2.length;while(q.length){const k=q.pop(),x=k%n,y=(k/n)|0;g.c.push([x,y]);g.x0=Math.min(g.x0,x);g.x1=Math.max(g.x1,x);g.y0=Math.min(g.y0,y);g.y1=Math.max(g.y1,y);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=n||Y>=m)continue;const K=Y*n+X;if(id[K]<0&&at(X,Y)){id[K]=G2.length;q.push(K);}}}G2.push(g);}return G2;}
function readWord(gs){gs=gs.filter(g=>g.c.length>12);if(gs.length<2||gs.length>8)return null;const h=Math.max(...gs.map(g=>g.y1-g.y0));const rows=[];for(const g of gs.sort((a,b)=>a.y0-b.y0)){const y=(g.y0+g.y1)/2,r=rows.find(r=>Math.abs(r.y-y)<h*.5);r?r.g.push(g):rows.push({y,g:[g]});}
  let w=[],e=0;for(const r of rows){let s='';for(const g of r.g.sort((a,b)=>a.x0-b.x0)){const j=judge(g.c,{up:true,letters:true});if(!j||j.e>W_OK)return null;s+=j.k;e+=j.e;}w.push(s);}return{word:w.join(' '),n:gs.length,q:clamp(1-(e/gs.length-.35)/1.5,0,1)};}
// on the estate: turn the blades off and the judge has a look
function spotArt(){const n=256,k=N/n,at=(x,y)=>{const o=(y*k+2)*N+x*k+2;return REG[o]<9&&ST[o*4]<LONG;},gs=groups(at,n,n).filter(g=>g.c.length>3);if(!gs.length)return;const u=HALF/.8,px=G.x/.8+u,py=G.z/.8+u;let m=null,md=6;for(const g of gs)for(const c of g.c){const d=Math.hypot(c[0]-px,c[1]-py);if(d<md){md=d;m=g;}}if(!m)return;
  const b={x0:m.x0,x1:m.x1,y0:m.y0,y1:m.y1,c:m.c.slice()},used=new Set([m]);for(let go=true;go;){go=false;for(const g of gs){if(used.has(g)||g.x0>b.x1+3||g.x1<b.x0-3||g.y0>b.y1+3||g.y1<b.y0-3)continue;used.add(g);go=true;b.c.push(...g.c);b.x0=Math.min(b.x0,g.x0);b.x1=Math.max(b.x1,g.x1);b.y0=Math.min(b.y0,g.y0);b.y1=Math.max(b.y1,g.y1);}}
  const sz=Math.max(b.x1-b.x0,b.y1-b.y0)*.8;if(sz<9||sz>75)return;const j=judge(b.c,{auto:true});if(!j||j.e>1.1)return;
  const cx=((b.x0+b.x1)/2-u)*.8,cz=((b.y0+b.y1)/2-u)*.8,now=Date.now();S.art=(S.art||[]).filter(a=>now-a.t<864e5);const old=S.art.find(a=>Math.hypot(a.x-cx,a.z-cz)<sz*.5+4),pay=Math.round(j.pay*(.6+.6*j.q)),add=pay-(old?old.p:0);if(old&&(old.k===j.k||add<=0))return;
  if(old)Object.assign(old,{p:pay,k:j.k,t:now});else S.art.push({x:cx,z:cz,p:pay,k:j.k,t:now});earn(add);say('Grass art! That is '+j.name+'  +$'+add);chime(6);save();}

// ---- results
const starsOf=p=>p>=90?3:p>=75?2:p>=50?1:0,starTxt=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const NOPE=['The judge squinted, tilted his head and wrote down potato.','The judge thinks it is a crop circle. The aliens want credit.','Could be a cow. Could be a map of Ohio. No prize for either.','Bold work. Nobody knows what it is.'];
function finishArt(){if(!ART)return;const t=ART.t,s=artScore();if(!s.t){say('Nothing is mowed yet',true);return;}setLever(0);G.v=0;let ti,st='',d;S.stars=S.stars||{};
  if(t.lines){const n=starsOf(s.p),b=S.stars[t.key]||0,base=(t.pay||120)*[0,.4,.7,1][n]*(ART.paint?1:2),pay=Math.round(n>b?base:base*.4);earn(pay);if(n>b)S.stars[t.key]=n;ti=n===3?'Hang it in the mansion':n===2?'You can tell what it is':n===1?'If you squint':'The goats could do better';st=starTxt(n);d=t.name+', '+s.p+'%. '+(s.mess>.25?'You cut a lot outside the lines. ':s.cov<.75?'Some of it never got mowed. ':'')+(pay?'You earned $'+pay+(ART.paint?'.':' with double pay for no paint.'):'No prize this time.');if(n)chime(n*2);}
  else{const P=[];for(let j=0;j<ART_N;j+=2)for(let i=0;i<ART_N;i+=2)if(cutAt(i,j))P.push([i,j]);const j=judge(P),w=readWord(groups((x,y)=>cutAt(x*2,y*2),ART_N/2,ART_N/2)),whole=j&&j.e<=J_OK;
    if(whole&&!(w&&w.q>j.q+.12)){const pay=Math.round(j.pay*(.6+.6*j.q));earn(pay);ti='That is '+j.name;st=starTxt(j.q>.8?3:j.q>.62?2:1);d='The judge got it from across the field. You earned $'+pay+'.';chime(5);}
    else if(w){const pay=Math.round(w.n*50*(.6+.6*w.q));earn(pay);ti='It says '+w.word;st=starTxt(w.q>.8?3:w.q>.62?2:1);d='The judge can read it. You earned $'+pay+'.';chime(5);}
    else{earn(10);ti='No idea';st=starTxt(0);d=NOPE[(Math.random()*NOPE.length)|0]+' Here is $10 for gas.';}}
  save();$('rT').textContent=ti;$('rS').textContent=st;$('rD').textContent=d;artPic($('rC').getContext('2d'),600,false);$('res').hidden=false;$('res').scrollTop=0;rel();}
function openArt(){rel();const mk=(p,L,name,key,go)=>{const b=document.createElement('button'),s=document.createElement('small'),n=(S.stars||{})[key]||0;s.textContent=n?starTxt(n):'';b.append(thumb(L),name,s);b.onclick=go;p.append(b);};
  const pl=()=>{$('aPaint').textContent='Paint on the grass: '+(S.paint!==false?'on':'off');const m=document.createElement('small');m.textContent=S.paint!==false?'White lines show where to mow. Off pays double.':'No lines. Match the picture on the little map for double pay.';$('aPaint').append(m);};pl();$('aPaint').onclick=()=>{S.paint=S.paint===false;save();pl();};
  $('aGrid').replaceChildren();$('aSay').replaceChildren();for(const k in PICS){const p=PICS[k];mk($('aGrid'),p[2],p[0],k,()=>startArt({key:k,name:p[0],lines:p[2],pay:p[3]}));}
  for(const w of SAYS)mk($('aSay'),wordLines(w),w,'w'+w,()=>startWord(w));$('art').hidden=false;$('art').scrollTop=0;}
function startWord(w){startArt({key:'w'+w,name:w,lines:wordLines(w),pay:40+30*w.replace(' ','').length});}
$('aForm').onsubmit=e=>{e.preventDefault();const w=cleanWord($('aWord').value);$('aWord').blur();if(!w){$('aHint').textContent='Type some letters first. Up to two words, four letters each.';return;}startWord(w);};
$('aFree').onclick=()=>startArt({key:'free',name:'Freehand',lines:null});
$('aX').onclick=()=>{$('art').hidden=true;};$('aLeave').onclick=()=>{leaveArt();say('Back on the estate');};$('aDone').onclick=finishArt;
$('rA').onclick=()=>startArt(ART.t);$('rB').onclick=()=>{$('res').hidden=true;openArt();};$('rC2').onclick=()=>{leaveArt();say('Back on the estate');};
$('goArt').onclick=()=>{go(true);openArt();};
