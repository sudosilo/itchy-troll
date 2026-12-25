/* BLUE PHONE EDIT: the career. Belts, the belt rack rules, lessons and the story. No drawing in here. */
const CAREER=(()=>{
/* two of the same belt smash into the next one down this list. trip is how much the belt trips him, tail is how much of it drags */
const TIERS=[null,
{name:'White',color:'#ffffff',trip:1.5,tail:3,about:'A hand me down. Much too long.'},
{name:'Yellow',color:'#f5c92f',trip:1.25,tail:2,about:'Still long. He steps on it less.'},
{name:'Blue',color:'#2f7de1',trip:1,tail:1,about:'It fits. It is finally true.'},
{name:'Purple',color:'#8b5bd6',trip:.85,tail:1,about:'Smells like effort.'},
{name:'Brown',color:'#8a5a33',trip:.7,tail:1,about:'Sturdy. Holds pants up too.'},
{name:'Black',color:'#1d2433',trip:.5,tail:1,about:'Hard to see on a ninja.'},
{name:'Gold',color:'#e8b923',trip:.35,tail:1,about:'Heavy. Shiny. Bad for hiding.'},
{name:'Rainbow',color:'rainbow',trip:.2,tail:1,about:'Every belt he ever found, in one.'}];
/* the best belt he may smash up to, by how many belt tests he has passed */
const CAPS=[2,3,5,6,8];
const N=4;
const line=(d,i)=>Array.from({length:N},(_,k)=>d==='l'?i*N+k:d==='r'?i*N+N-1-k:d==='u'?k*N+i:(N-1-k)*N+i);
/* slide the whole rack one way, the way 2048 does. moves says where every belt went so the screen can show it */
function slide(grid,dir,cap){const out=Array(N*N).fill(0),moves=[],smash=[];let moved=false;
for(let i=0;i<N;i++){const L=line(dir,i);let at=0,last=null;for(const c of L){const v=grid[c];if(!v)continue;
if(last&&last.v===v&&!last.done&&v<cap){last.done=true;out[last.c]=v+1;moves.push([c,last.c,v]);smash.push({c:last.c,tier:v+1});moved=true;last=null;continue}
const to=L[at++];out[to]=v;moves.push([c,to,v]);if(to!==c)moved=true;last={c:to,v}}}
return{grid:out,moves,smash,moved}}
const pairs=(grid,cap)=>{const n={};grid.forEach(v=>{if(v)n[v]=(n[v]||0)+1});return Object.keys(n).some(v=>n[v]>1&&+v<cap)};
/* new belts wait in the basket until there is room on the rack */
function hang(grid,basket,rnd){const g=[...grid];let b=basket;while(b>0){const e=g.map((v,i)=>v?-1:i).filter(i=>i>=0);if(!e.length)break;g[e[Math.floor(rnd()*e.length)]]=1;b--}return{grid:g,basket:b}}
/* what a player who was here before the career gets, already smashed as far as his tests allow */
function pack(n,cap){const o=Array(N*N).fill(0);let i=0;for(let t=cap;t>0&&i<o.length;t--){const w=1<<(t-1);while(n>=w&&i<o.length){o[i++]=t;n-=w}}return{grid:o,basket:n}}
const worn=grid=>grid.filter(Boolean).sort((a,b)=>b-a);
/* bad aim that gets better: how far off a throw can go, in radians, by how many things he has hit */
const spread=hits=>Math.max(.03,.62*Math.exp(-hits/16));
const AIM=[[0,'Hits himself sometimes'],[4,'Hits the right wall'],[12,'Hits near things'],[25,'Hits things'],[50,'Hits what he meant to']];
const aimName=h=>AIM.reduce((a,b)=>h>=b[0]?b:a)[1];
const LESSONS=[['Falling down','First Steps'],['Hiding','Curtain Call'],['Throwing','Star Pupil'],['Carrying things','Heavy Lifting'],['Running away','Spring Cleaning'],['Vanishing','Smoke Break'],['Landing softly','Soft Landing'],['Finding lost things','Lost And Found'],['Being quiet','Quiet Hours'],['Leaning on walls','The Wrong Wall'],['Taxes',null]];
/* who: n is the storyteller, b is Blue Belt, m is Master Mop */
const STORY={
'First Steps':[['n','This is Blue Belt. That is his name. It is on his lunchbox.'],['n','It is not his belt. His belt is white and much too long.'],['m','I am Master Mop. I teach here now. The last teacher slipped.'],['m','Learn to run, climb, hide and throw. Then we talk about blue.']],
'Dojo Floor':[['m','Look for belts lying around. Two that match smash into a better one.'],['m','Wear the extras wherever they fit. Arms. Legs. Nobody will say anything.']],
'Star Pupil':[['m','This is a throwing star. Your aim is terrible. That is normal.'],['m','Hit every dummy to open the door. Each hit makes your aim a little better.']],
'Heavy Lifting':[['m','A ninja uses what is lying around. Here is a box.'],['m','Carry it. Put it down. Stand on it. That is the whole lesson.']],
'Spring Cleaning':[['m','This is the blue belt test. Get out before the vacuum gets you.'],['m','It has eaten four students. They were fine. Their shoes were not.']],
'+Spring Cleaning':[['m','You passed. You may now smash two yellow belts into a blue one.'],['n','He has never run to a belt rack so fast. He fell twice.']],
'Roof Hop':[['m','Training moves outside. Shoes are going missing all over town.'],['m','Follow the lint.']],
'Smoke Break':[['m','Throw this down and nobody can see you. Including you.']],
'Soft Landing':[['m','An umbrella. Hold it and float. Do not ask where I got it.']],
'Gutter Run':[['m','The next belt test. The vacuum learned about roofs.']],
'+Gutter Run':[['m','Passed. Purple and brown are open to you.']],
'Wet Floor':[['m','The lint leads to the laundry. So do the shoes.'],['m','I waxed this floor myself. I am sorry.']],
'Lost And Found':[['m','A star can hit a switch from far away. So can a shoe, but do not.']],
'Rinse And Run':[['m','Third belt test. Black belt. Try to look like you belong.']],
'+Rinse And Run':[['m','Passed. You may tie on a black belt. Nobody will be able to see it.']],
'Paper Walls':[['m','The castle. Whoever wants all those shoes is inside.'],['m','They do not let mops in. You are on your own.']],
'Night Class':[['m','Today we cover taxes.'],['b','No.'],['m','That is fair. Go hit something.']],
'Everything Must Go':[['m','The last test. It has eaten every shoe in town and it is still hungry.'],['b','Hungry for what?']],
'+Everything Must Go':[['m','You passed them all. Gold is open. So is one more, if you find every belt.']],
'The Reason For Shoes':[['n','He can smell something. It is not lint.']]};
const BLUE=[['n','It is blue. It fits. He tripped on nothing for a whole minute.'],['m','Your lunchbox is finally telling the truth.']];
/* What Master Mop says when a level is passed. Change the words here. o has: level, belt (the next one up), again, daily */
const pass=o=>o.daily?[['m','Congratulations! You passed today. Come back tomorrow. I will be here. I am a mop.']]:o.again?[['m','Congratulations! You passed '+o.level+'. Again. It still counts.']]:
[['m','Congratulations! You passed '+o.level+'.'],['m',o.belt?'You are one step closer to '+(o.belt==='Rainbow'?'the rainbow':'a '+o.belt.toLowerCase())+' belt.':'You have the last belt there is. You are one step closer to lunch.']];
return{pass,TIERS,CAPS,N,slide,pairs,hang,pack,worn,spread,aimName,LESSONS,STORY,BLUE}})();
if(typeof module!=='undefined')module.exports=CAREER;
