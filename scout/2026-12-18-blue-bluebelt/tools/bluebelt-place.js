// BLUE PHONE EDIT: hides one belt in every level, off the quick way through, and leaves stars and other things on the floor. Uses the solver's own search, so nothing lands where he cannot go.
process.env.BARE='1';const fs=require('fs');const src=fs.readFileSync(__dirname+'/bluebelt-solve.js','utf8');
const cut=src.slice(0,src.indexOf('for(const def of L){if(only'));const search=new Function('require','process','__dirname',cut+';return{search,L}')(require,{argv:[],env:process.env},__dirname);
const out={},L0=search.L.map(l=>l.name);const NO={'First Steps':1};
const GIVE={'Tall Order':'*','Long Hallway':'**','Roof Hop':'*','Crossfire Room':'*K','Loose Tiles':'*','Kite Weather':'*','The Chimney':'*U','Skyline Dash':'*K','Gutter Run':'*','Wet Floor':'*','Spin Cycle':'**','Folding Room':'*K','The Dryer Shaft':'*U','Night Shift':'*K','Searchlight Yard':'*K','Rinse And Run':'*','Paper Walls':'*K','The Long Drop':'U*','Guard Change':'*K','Crossfire Tower':'*','Everything At Once':'*KU','Everything Must Go':'*','The Reason For Shoes':'**KU','Spring Cleaning':'*','Ring The Gong':'*','The Wrong Wall':'*'};
for(const def of search.L){const r=search.search(def),g=r.g,at=[],ground=new Map();const seen=new Set();
r.nodes.forEach((p,i)=>{const x=Math.floor(p.x+.3),y=Math.floor(p.y+.45);seen.add(x+','+y);if(p.ground&&'#-I'.includes(g.tile(x,y+1))&&!ground.has(x+','+y))ground.set(x+','+y,i)});
const path=n=>{const o=[];while(n>=0){o.push(r.nodes[n]);n=r.par[n]}return o.reverse()};
const r2=search.search(def,{...r.nodes[r.hit.S]});const p2=(n=>{const o=[];while(n>=0){o.push(r2.nodes[n]);n=r2.par[n]}return o.reverse()})(r2.hit.D);const way=[...path(r.hit.S),...p2].map(p=>[p.x+.3,p.y+.45]);
const free=(x,y)=>g.tile(x,y)==='.'&&def.map[y][x]==='.';const spots=[...seen].map(s=>s.split(',').map(Number)).filter(([x,y])=>free(x,y)&&!r.golds.some(q=>Math.hypot(q.x-x-.5,q.y-y-.5)<2)&&g.tile(x,y+1)!=='^'&&g.tile(x,y+2)!=='^');
const far=([x,y])=>Math.min(...way.map(w=>Math.hypot(w[0]-x-.5,w[1]-y-.5))),start=way[0];
let best=null,bs=-1;for(const q of spots){if(def.chase&&(Math.hypot(q[0]-start[0],q[1]-start[1])<14))continue;const stand='#-IC><'.includes(g.tile(q[0],q[1]+1))||'#-IC><'.includes(g.tile(q[0],q[1]+2)),d=Math.min(far(q),def.chase?3.6:12)+(stand?1.5:0)-(q[1]<4?6:0)+Math.min(6,Math.hypot(q[0]-start[0],q[1]-start[1])*.1);if(d>bs){bs=d;best=q}}
if(def.name==='First Steps')best=[32+def.at[0],4+def.at[1]];const E=out[def.name]=[['Z',...best]];
const gs=[...ground.keys()].map(s=>s.split(',').map(Number)).filter(([x,y])=>free(x,y)&&Math.hypot(x-best[0],y-best[1])>2&&!g.robots.some(b=>Math.hypot(b.x-x,b.y-y)<3)&&!r.golds.some(q=>Math.hypot(q.x-x-.5,q.y-y-.5)<1.2));
[...(GIVE[def.name]||'')+(L0.indexOf(def.name)>4&&!def.chase?'*':'')].forEach((c,i,a)=>{const want=way[Math.floor(way.length*(c==='U'&&i===0?.04:.1+.62*i/Math.max(1,a.length)))];const q=gs.filter(([x,y])=>!E.some(e=>Math.hypot(e[1]-x,e[2]-y)<2.5)).sort((m,n)=>Math.hypot(m[0]+.5-want[0],m[1]+.5-want[1])-Math.hypot(n[0]+.5-want[0],n[1]+.5-want[1]))[0];if(q)E.push([c,...q])});
console.log(def.name.padEnd(22),'belt',best.join(','),'off the path by',far(best).toFixed(1),E.slice(1).map(e=>e.join(' ')).join(' | '))}
fs.writeFileSync(__dirname+'/bluebelt-extras.json',JSON.stringify(out).replace(/\]\],/g,']],\n'));
