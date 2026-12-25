// Plays every level with the real engine: proves gold, switch and door reachable without touching a spike, finds dead ends, sets par.
const E=require('../src/bluebelt-engine.js');const {L}=require('./bluebelt-build-levels.js');const fs=require('fs');
const only=process.argv[2],part=process.env.PART;
/* a dummy is something to stand near, so the solver walks to every one. The last one stands in for the switch. */
L.forEach(l=>{const n=l.map.join('').split('A').length-1;if(n){let k=0;l.map=l.map.map(r=>r.replace(/A/g,()=>++k===n?'S':'G'))}});const par={};let bad=0;
const ACT=[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,0,1],[0,1,1]];const K=4;
function key(p){return Math.floor(p.x*2.5)+','+Math.floor(p.y*2.5)+','+Math.round(p.vx*14)+','+Math.round(p.vy*9)+','+(p.ground?1:0)+(p.hold>0?1+(p.hold>8?1:0):0)}
function search(def,start,allowSpike){const g=E.make(def,{rnd:()=>.99,clumsy:0});const W=g.COLS;
const nodes=[start||{...g.p}],par=[-1],act=[-1],idx=new Map([[key(nodes[0]),0]]),rev=[[]],hit={},spikes=[];
const golds=g.golds;
let fresh=0;const mark=(p,n)=>{const cx=p.x+p.w/2,cy=p.y+p.h/2;golds.forEach((c,i)=>{if(!(('g'+i) in hit)&&Math.abs(c.x-cx)<.6&&Math.abs(c.y-cy)<.7){hit['g'+i]=n;fresh=1}});
for(let y=Math.floor(p.y);y<=Math.floor(p.y+p.h-.001);y++)for(let x=Math.floor(p.x);x<=Math.floor(p.x+p.w-.001);x++){const t=g.tile(x,y);if(t==='S'&&!('S'in hit)){hit.S=n;fresh=1}if(t==='D'&&!('D'in hit)){hit.D=n;fresh=1}if(t==='^'&&p.y+p.h>y+.4&&!allowSpike)return false}return true};
for(let q=0;q<nodes.length&&q<6000000;q++){const base=nodes[q];
for(let a=0;a<6;a++){const p=g.p;Object.assign(p,base);const [l,r,j]=ACT[a];
// a fresh jump press when jump is asked and he is not already rising on a held jump
if(j&&p.hold<=0){if(!p.ground&&!p.wall&&p.coyote<=0)continue;p.buf=8}
let ok=true;const pend=nodes.length;let probe=[];
for(let k=0;k<K;k++){g.stepBody(l,r,j);let n=0;while(p.down>0&&n++<80)g.stepBody(0,0,0);probe.push({...p})}
const kk=key(p);let to=idx.get(kk);const old=to!==undefined;const nn=nodes.length;fresh=0;
for(const s of probe)if(!mark(s,nn)){ok=false;break}
if(!ok){for(const h in hit)if(hit[h]===nn)delete hit[h];continue}
if(!old||fresh){nodes.push({...p});par.push(q);act.push(a);rev.push([]);if(old)rev[to].push(nn);else idx.set(kk,nn);to=nn}
rev[to].push(q)}}
g.crumble.clear();
const depth=n=>{let d=0;while(par[n]>=0){n=par[n];d++}return d*K};
return{g,nodes,rev,hit,depth,golds,par,act}}
function co(rev,n,t){const s=new Uint8Array(n);const st=[t];s[t]=1;while(st.length){for(const u of rev[st.pop()])if(!s[u]){s[u]=1;st.push(u)}}return s}
for(const def of L){if(only&&!def.name.includes(only))continue;if(part&&L.indexOf(def)%2!=part)continue;const r=search(def);const miss=[];
r.golds.forEach((c,i)=>{if(!(('g'+i) in r.hit))miss.push('G'+Math.floor(c.x)+','+Math.floor(c.y))});for(const c of 'SD')if(!(c in r.hit))miss.push(c);
let stuck='';if(!miss.length){const names=Object.keys(r.hit);const seen={};for(const h of names){const s=co(r.rev,r.nodes.length,r.hit[h]);r.nodes.forEach((p,i)=>{if(p.ground&&!s[i]){let sp=0;for(let q=-2;q<=2;q++)if(r.g.tile(Math.floor(p.x+.3)+q,Math.floor(p.y+.5))==='^')sp=1;if(sp)return;const k=Math.floor(p.x+.3)+','+Math.floor(p.y+.5);(seen[k]=seen[k]||new Set()).add(h)}})}
const k=Object.keys(seen);if(k.length)stuck=' DEAD ENDS '+k.length+': '+k.slice(0,8).map(q=>q+'>'+[...seen[q]].slice(0,3)).join(' ')}
let t='';if('S'in r.hit&&'D'in r.hit){const a=r.depth(r.hit.S);const r2=search(def,{...r.nodes[r.hit.S]});const b=r2.depth(r2.hit.D);const best=(a+b)/60;par[def.name]=Math.ceil(best*2+4);t=' best '+best.toFixed(1)+'s par '+par[def.name]}
if(!miss.length){const seq=(R,n)=>{const o=[];while(R.par[n]>=0){o.push([R.act[n],n]);n=R.par[n]}return o.reverse().map(q=>q[0])};
const r2=search(def,{...r.nodes[r.hit.S]});const g=E.make(def,{rnd:()=>.99,clumsy:0,rush:1.2,emit:e=>{if(e==='sucked')spat++}});g.turrets=[];g.robots=[];g.items=[];let spat=0;
for(const a of [...seq(r,r.hit.S),...seq(r2,r2.hit.D)]){const [l,rr,j]=ACT[a];if(j&&g.p.hold<=0)g.press();for(let k=0;k<K;k++){g.step(l,rr,j);let n=0;while(g.p.down>0&&n++<80)g.step(0,0,0)}}
if(spat)stuck+=' CAUGHT BY THE VACUUM';if(!g.won)stuck+=' REPLAY DID NOT WIN'+(g.switchOn?' after switch':'');else t+=' replay won'}
if(miss.length||stuck)bad++;
console.log((miss.length?'FAIL ':stuck?'WARN ':'ok   ')+def.name,def.map[0].length+'x'+def.map.length,'states',r.nodes.length,miss.length?'MISSING '+miss.join(' '):'',stuck,t)}
if(!only)fs.writeFileSync(part?'/tmp/par'+part+'.json':__dirname+'/bluebelt-par.json',JSON.stringify(par));console.log('problem levels',bad);
