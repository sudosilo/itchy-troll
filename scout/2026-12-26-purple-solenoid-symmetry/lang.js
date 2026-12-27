// The music compiler. Text in, list of timed hits out. No sound and no 3D in here.
(function(root){
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
function midi(n){const m=/^([A-Ga-g])([#b]?)(\d)$/.exec(n||'');if(!m)return null;return (+m[3]+1)*12+SEMI[m[1].toUpperCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0);}
function noteName(m){return NAMES[((m%12)+12)%12]+(Math.floor(m/12)-1);}
// PURPLE EDIT: every part that makes noise, what it can do, and the notes it can reach
const NOTES={floppy:['a floppy drive','C2','C5'],stepper:['a stepper motor','C2','C6'],piezo:['a piezo speaker','C4','C8']};
const DO={piston:{hits:'hit'},printer:{feeds:'feed',cuts:'cut',prints:'print'},motor:{thumps:'thump'},gearmotor:{thumps:'thump'},relay:{clicks:'click'},hdd:{clicks:'click',seeks:'seek'},pump:{runs:'run'},fan:{runs:'run'},shaker:{runs:'run'},rack:{slides:'slide'}};
const LONG={runs:1,slides:.75,seeks:.5,feeds:.5,cuts:.5,prints:.5};
const strip=l=>l.replace(/\/\/.*$/,'').trim();
class Oops extends Error{}
const fail=m=>{throw new Oops(m)};

function outline(src){ // find the sections and which lines sit in each
  const lines=src.split('\n'), secs=[{name:'',bars:0,from:0,lines:[]}];
  lines.forEach((raw,i)=>{const l=strip(raw);const m=/^section\s+([a-z][\w-]*)(?:\s+(\d+))?(?:\s+bars?)?$/i.exec(l);
    if(m)secs.push({name:m[1].toLowerCase(),bars:Math.min(64,Math.max(1,+(m[2]||4))),from:i,lines:[]});
    else secs[secs.length-1].lines.push(i);});
  return {lines,secs};
}
function parseBar(txt){
  const toks=txt.match(/\[|\](?:\*\d+)?|[^\s\[\]]+/g)||[];const stack=[[]];
  for(const t of toks){
    if(t==='['){stack.push([]);continue;}
    if(t[0]===']'){if(stack.length<2)fail('There is a ] with no [ before it.');const seq={seq:stack.pop()};const n=Math.min(32,+(t.slice(2)||1))||1;stack[stack.length-1].push(n>1?{seq:Array(n).fill(seq)}:seq);continue;}
    const m=/^(.+?)\*(\d+)$/.exec(t);
    if(m){const n=Math.min(32,+m[2])||1;stack[stack.length-1].push({seq:Array(n).fill({v:m[1]})});}
    else stack[stack.length-1].push({v:t});
  }
  if(stack.length>1)fail('There is a [ that never gets its ].');
  return {seq:stack[0]};
}
function spread(node,t,d,out){
  if(node.seq){const n=node.seq.length;node.seq.forEach((c,i)=>spread(c,t+d*i/n,d/n,out));return;}
  if(node.v==='.'||node.v==='~')return void(out.gap=true);
  if(node.v==='-'){if(out.length&&!out.gap)out[out.length-1].d+=d;return;}
  out.gap=false;out.push({t,d,v:node.v});
}
function rng(seed){let x=seed*2654435761>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return (x>>>0)/4294967296;}
function applyMod(f,mod,lineNo){
  const w=mod.trim().split(/\s+/),k=w[0].toLowerCase(),n=parseFloat(w[1]);
  const need=(lo,hi)=>{if(!(n>=lo&&n<=hi))fail(`"${k}" needs a number from ${lo} to ${hi}, like "${k} ${k==='chance'?50:2}".`);};
  if(k==='fast'){need(1,8);const N=Math.round(n);return b=>{let o=[];for(let i=0;i<N;i++)o=o.concat(f(b*N+i).map(e=>({...e,t:(e.t+i)/N,d:e.d/N})));return o;};}
  if(k==='slow'){need(1,8);const N=Math.round(n);return b=>{const q=b%N;return f(Math.floor(b/N)).map(e=>({...e,t:e.t*N-q,d:e.d*N})).filter(e=>e.t>=-1e-9&&e.t<1-1e-9);};}
  if(k==='reverse'||k==='backwards')return b=>f(b).map(e=>({...e,t:Math.max(0,1-e.t-e.d)}));
  if(k==='shift'){need(-4,4);return b=>f(b).map(e=>({...e,t:(((e.t+n/4)%1)+1)%1}));}
  if(k==='up'||k==='down'){need(0,36);const s=k==='up'?n:-n;return b=>f(b).map(e=>({...e,up:(e.up||0)+s}));}
  if(k==='chance'){need(0,100);return b=>f(b).filter((e,i)=>rng(lineNo*7919+b*131+i*17+1)*100<n);}
  if(k==='soft')return b=>f(b).map(e=>({...e,vel:.42}));
  if(k==='loud')return b=>f(b).map(e=>({...e,vel:1}));
  if(k==='every'){need(2,32);const rest=w.slice(2).join(' ');if(!rest)fail('Say what happens, like "every 4 reverse".');const g=applyMod(f,rest,lineNo),N=Math.round(n);return b=>((b+1)%N===0?g:f)(b);}
  fail(`I don't know the word "${k}" after the | mark. Try fast, slow, reverse, shift, up, down, chance, soft, loud or every.`);
}
function parseLine(l,riffs,lineNo,secBars){
  const [head,...mods]=l.split('|');
  const m=/^(\S+)\s+(hits|feeds|cuts|prints|plays|thumps|clicks|seeks|runs|slides)\b\s*(.*)$/i.exec(head.trim());
  if(!m)fail('I can\'t read this line. Try "piston1 hits on 1 and 3" or "floppy1 plays C3 . E3 .".');
  const target=m[1].toLowerCase(),verb=m[2].toLowerCase();let rest=m[3].trim(),f,said=null;
  if(verb==='plays'){
    if(!rest)fail('Tell it what to play, like "C3 . E3 .".');
    for(let i=0;i<6;i++){const key=rest.toLowerCase();if(riffs[key]!=null){rest=riffs[key];continue;}
      const next=rest.replace(/[^\s\[\]\/*]+/g,w=>{const r=riffs[w.toLowerCase()];if(r==null)return w;if(r.includes('/'))fail(`The riff "${w}" is longer than a bar, so it has to be on its own.`);return '['+r+']';});
      if(next===rest)break;rest=next;}
    const bars=rest.split('/').map(parseBar);
    f=b=>{const o=[];spread(bars[b%bars.length],0,1,o);return o;};
  }else{
    const h=/^(?:(\S+)\s+)?(on|every)\s+(.+?)(?:\s+for\s+([\d.]+)(?:\s+beats?)?)?(?:\s+in\s+bars?\s+(.+))?$/i.exec(rest);
    if(!h)fail(`Tell it when, like "${target} ${verb} on 1 and 3" or "${target} ${verb} every 0.5".`);
    said=h[1]?h[1].toLowerCase():null;
    const nums=s=>s.replace(/,/g,' ').split(/\s+/).filter(x=>x&&!/^(and|beats?)$/i.test(x)).map(x=>{const v=Number(x);if(isNaN(v))fail(`"${x}" should be a number.`);return v;});
    let beats;
    if(h[2].toLowerCase()==='on'){beats=nums(h[3]);if(beats.some(b=>b<1||b>=5))fail('A bar has beats 1 to 4. In between is fine, like 2.5 or 4.75.');}
    else{const s=nums(h[3])[0];if(!(s>=.125&&s<=4))fail('"every" needs a number of beats from 0.125 to 4.');beats=[];for(let b=0;b<4-1e-6;b+=s)beats.push(b+1);}
    const only=h[5]?nums(h[5]):null,v=/^(feeds|cuts|prints)$/.test(verb)?verb.slice(0,-1):'x',len=h[4]?+h[4]:LONG[verb]||.25;if(!(len>0&&len<=16))fail('"for" needs a number of beats up to 16.');
    f=b=>only&&!only.includes((b%secBars)+1)?[]:beats.map(x=>({t:(x-1)/4,d:len/4,v}));
  }
  mods.forEach(x=>{if(x.trim())f=applyMod(f,x,lineNo);});
  return {target,verb,said,f};
}
// bench: [{id,type,over}] where over is the word for whatever sits above a piston
function compile(src,bench){
  const {lines,secs}=outline(src),problems=[],riffs={},events=[];let tempo=112,looseBars=0,order=null;
  const say=(line,msg)=>{if(!problems.some(p=>p.line===line&&p.msg===msg))problems.push({line,msg});};
  const parsed=lines.map(()=>null);
  const pistons=bench.filter(p=>p.type==='piston'),groups={floppies:'floppy',steppers:'stepper',piezos:'piezo'};
  lines.forEach((raw,i)=>{const l=strip(raw),m=/^riff\s+([a-z][\w-]*)\s*=\s*(.+)$/i.exec(l);
    if(m){if(midi(m[1])!=null||/^(x|o|feed|cut|print)$/i.test(m[1]))say(i,`"${m[1]}" already means something, so pick another riff name.`);else riffs[m[1].toLowerCase()]=m[2].trim();}});
  secs.forEach(s=>s.lines.forEach(i=>{const l=strip(lines[i]);let m;if(!l||/^riff\s/i.test(l)){if(l&&!/^riff\s+[a-z][\w-]*\s*=\s*\S/i.test(l))say(i,'A riff looks like "riff bass = A2 . A2 .".');return;}
    if(m=/^tempo\s+(\d+)$/i.exec(l)){tempo=Math.min(240,Math.max(30,+m[1]));return;}
    if(m=/^bars\s+(\d+)$/i.exec(l)){looseBars=Math.min(64,Math.max(1,+m[1]));return;}
    if(m=/^song\s+(.+)$/i.exec(l)){order={line:i,words:m[1].toLowerCase().split(/[\s,]+/)};return;}
    if(/^section\b/i.test(l)){say(i,'A section looks like "section verse 4", where 4 is how many bars.');return;}
    try{parsed[i]=parseLine(l,riffs,i,s.bars||looseBars||1);}catch(e){if(!(e instanceof Oops))throw e;say(i,e.message);}
  }));
  const named=secs.filter(s=>s.name);let play=[];
  if(!named.length)play=[{name:'',bars:looseBars||Math.max(1,...lines.map(l=>/\splays\s/i.test(l)?strip(l).split('/').length:1)),sec:null}];
  else if(order){for(const w of order.words){const x=/^x(\d+)$/.exec(w);if(x&&play.length){const last=play[play.length-1];for(let k=1;k<Math.min(16,+x[1]);k++)play.push({...last});continue;}
      const s=named.find(q=>q.name===w);if(!s)say(order.line,`There is no section called "${w}".`);else play.push({name:s.name,bars:s.bars,sec:s});}}
  if(!named.length&&order)say(order.line,'Make a section first, like "section verse 4", then the song line can use it.');
  if(!play.length)play=named.map(s=>({name:s.name,bars:s.bars,sec:s}));
  let bar=0;const out=[];
  const emit=(i,b,abs)=>{const p=parsed[i];if(!p)return;let evs=p.f(b);
    let who=bench.find(q=>q.id===p.target),over=!who&&pistons.filter(q=>q.over&&q.over.toLowerCase()===p.target);
    if(!who&&over&&over.length)who=over[0];
    const push=(id,act,e,note)=>{if(events.length<8000)events.push({t:abs*4+e.t*4,d:e.d*4,part:id,act,note:note==null?null:note,vel:e.vel||(e.v==='o'?.42:.8),line:i});};
    if(p.target==='xylo'){for(const e of evs)for(const w of e.v.split('+')){let n=midi(w);if(n==null){say(i,`"${w}" is not a note. Xylophone notes look like C5 or G5.`);continue;}n=Math.round(n+(e.up||0));const nm=noteName(n),q=pistons.find(x=>x.over&&midi(x.over)===n);if(q)push(q.id,'hit',e);else say(i,`No piston has ${/^[AEF]/.test(nm)?'an':'a'} ${nm} bar above it, so that note is silent.`);}return;}
    if(groups[p.target]){const set=bench.filter(q=>q.type===groups[p.target]);if(p.verb!=='plays'){say(i,`"${p.target}" plays chords, like "${p.target} plays C4+E4".`);return;}for(const e of evs)e.v.split('+').forEach((w,k)=>{const n=midi(w);if(n==null)return say(i,`"${w}" is not a note. Notes look like C3 or A2.`);const q=set[k];if(!q)return say(i,`That chord needs more than the ${set.length} ${p.target} on the bench.`);flop(q,e,n);});return;}
    if(!who&&/^(bell|can|block|pipe|panel)$/.test(p.target)){say(i,`No piston has a ${p.target} above it. Drag one over a piston first.`);return;}
    if(!who){say(i,`There is no "${p.target}" on the bench.`);return;}
    function flop(q,e,n){const r=NOTES[q.type];n=Math.round(n+(e.up||0));if(n<midi(r[1])||n>midi(r[2]))return say(i,`${noteName(n)} is outside what ${r[0]} can reach here. Stay between ${r[1]} and ${r[2]}.`);push(q.id,'note',e,n);}
    if(NOTES[who.type]){if(p.verb!=='plays')return say(i,`${who.id} plays notes, like "${who.id} plays C4 . E4 .".`);
      for(const e of evs){if(e.v.includes('+')){say(i,`${who.id} makes one note at a time. Use "floppies plays C3+E3" for chords.`);continue;}const n=midi(e.v);if(n==null){say(i,`"${e.v}" is not a note. Notes look like C3 or A2.`);continue;}flop(who,e,n);}return;}
    if(who.type==='printer'){for(const e of evs){if(!/^(feed|cut|print)$/.test(e.v)){say(i,'A printer can feed, cut or print.');continue;}push(who.id,e.v,e);}return;}
    if(DO[who.type]){const acts=DO[who.type],words=Object.keys(acts),act=p.verb==='plays'?acts[words[0]]:acts[p.verb];
      if(!act){say(i,`${who.id} ${words.join(' or ')}, like "${who.id} ${words[0]} on 1 and 3".`);return;}
      if(p.said&&(who.over||'').toLowerCase()!==p.said)say(i,`This says ${p.said}, but ${who.id} has ${who.over?'the '+who.over:'nothing'} ${who.type==='piston'?'above':'beside'} it.`);
      for(const e of evs){if(!/^[xo]$/.test(e.v)){say(i,`${who.id} uses x for a hit, o for a soft hit and . for a rest.`);continue;}push(who.id,act,e);}return;}
    say(i,`${who.id} doesn't make a sound.`);
  };
  for(const s of play){for(let b=0;b<s.bars&&bar<512;b++,bar++){secs[0].lines.forEach(i=>emit(i,s.sec?bar:b,bar));if(s.sec)s.sec.lines.forEach(i=>emit(i,b,bar));}out.push({name:s.name,start:bar-s.bars,bars:s.bars});}
  // lines in sections the song never uses still get checked
  const quiet=events.length;named.filter(s=>!play.some(p=>p.sec===s)).forEach(s=>s.lines.forEach(i=>emit(i,0,0)));events.length=quiet;
  events.sort((a,b)=>a.t-b.t);problems.sort((a,b)=>a.line-b.line);
  return {tempo,beats:bar*4,events,problems,secs,order:out,parsed};
}
// Grid side: read a line as 16 boxes, or say it is too clever for the grid
function gridRead(text,verb){
  const l=strip(text);if(l.includes('|'))return null;
  if(verb==='plays'){const m=/^\S+\s+plays\s+(.+)$/i.exec(l);if(!m||/[\[\]\/*+]/.test(m[1]))return null;const t=m[1].split(/\s+/);if(16%t.length)return null;if(t.some(x=>x!=='.'&&x!=='-'&&midi(x)==null))return null;
    const k=16/t.length,o=[];t.forEach(x=>{o.push(x);for(let i=1;i<k;i++)o.push(x==='.'?'.':'-');});return o;}
  const m=/^\S+\s+\w+\s+(?:(?!on\b)\S+\s+)?on\s+(.+)$/i.exec(l);if(!m||/\bin\b/i.test(m[1]))return null;
  const o=Array(16).fill('.');for(const x of m[1].replace(/,/g,' ').split(/\s+/)){if(!x||/^and$/i.test(x))continue;const s=(Number(x)-1)*4;if(!(s>=0&&s<16)||s%1)return null;o[s]='x';}return o;
}
function gridWrite(target,verb,word,cells){
  if(verb==='plays')return cells.every(c=>c==='.'||c==='-')?null:`${target} plays ${cells.join(' ')}`;
  const b=cells.map((c,i)=>c==='.'?null:String(i/4+1)).filter(Boolean);if(!b.length)return null;
  return `${target} ${verb}${word?' '+word:''} on ${b.length>1?b.slice(0,-1).join(' ')+' and '+b[b.length-1]:b[0]}`;
}
const api={NOTES,DO,compile,outline,midi,noteName,gridRead,gridWrite,strip};
if(typeof module!=='undefined')module.exports=api;root.Lang=api;
})(typeof window!=='undefined'?window:globalThis);
