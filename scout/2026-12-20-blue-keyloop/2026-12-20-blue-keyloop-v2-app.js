/* BLUE PHONE EDIT: Keyloop v2 app. Keypad, four lines, math, games, band room and everything in the menu. */
(function(){
"use strict";
const KL=window.KL,A=KL.audio,$=s=>document.getElementById(s),all=s=>Array.from(document.querySelectorAll(s));
const PRE="2026-12-20-blue-keyloop";
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),pickOf=a=>a[Math.floor(Math.random()*a.length)];
const AHEAD=.13;

/* ---------- settings kept on this phone ---------- */
const DEF={skin:"desk",skinLine:true,line:"clean",amt:70,bpm:112,swing:0,metro:true,keyLock:true,key:9,greet:true,sayNums:false,bank:0,eqAll:true,seqStack:false,seqRate:1,shake:true,tilt:false,callers:true,calm:false,groove:true,share:false,followFx:false,speed:{},lineOpen:false,lastCaller:-1,seen:{},best:{},voices:{},choir:0};
let O=Object.assign({},DEF);
try{Object.assign(O,JSON.parse(localStorage.getItem(PRE+"-settings")||"{}"))}catch(e){}
if(!KL.SKINS[O.skin])O.skin="desk";
let saveT=null;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(PRE+"-settings",JSON.stringify(O))}catch(e){}},250)};
Object.keys(KL.SKINS).forEach(k=>KL.SKINS[k].id=k);
KL.skin=()=>KL.SKINS[O.skin];KL.calm=O.calm;KL.mail={};

/* ---------- engine state ---------- */
const E={running:false,calling:false,cycle:0,step:0,next:0,start:0,mode:"solo",abs:null,lastMs:-1,fill:0,drop:null,timer:null,pos:-1};
const L=[null,null,null,null];let sel=0,Q=[];
const pedals={wah:false,dist:false,chorus:false,trem:false,delay:false,reverb:false};
let entry="",eq=null,lastNum=null,lastPick=null,redial=null,entryT=null,flash="",flashUntil=0,fact="",heat=0,log=[],vis=[],finger=null,seq=null,G=null,ringing=null,seat=0;
const stage=KL.makeStage($("cv"),false),big=KL.makeStage($("cv2"),true);let bigOn=false;
const stages=fn=>{fn(stage);if(bigOn)fn(big)};
const bpmNow=()=>E.mode==="band"&&B.loop?tempoAt():O.bpm;
const stepDur=()=>60/bpmNow()/4,cycleDur=()=>stepDur()*32;
const say=(s,ms)=>{flash=s;flashUntil=performance.now()+(ms||2200)};
let toastT;const toast=s=>{$("toast").textContent=s;$("toast").classList.add("open");clearTimeout(toastT);toastT=setTimeout(()=>$("toast").classList.remove("open"),2600)};
const warm=v=>{heat=clamp(heat+v,0,1)};
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- band room, on the Stompbox Lab server ---------- */
const PAT=window.StompboxPattern;
const B={loop:null,players:[],status:"off",clock:null,sync:null,grooves:[],beatT:null,sent:0};
const bandUrl=window.KEYLOOP_SYNC_URL||"wss://stompbox-lab-api-production.up.railway.app";
B.clock=createServerClock({send:m=>B.sync.send(m.type,{t0:m.t0})});
const bare=l=>l?{bank:l.bank,n:l.n,rev:!!l.rev,shift:l.shift||0,oct:l.oct||0,speed:l.speed||1,vol:l.vol===undefined?.8:l.vol,voice:l.voice,pat:l.pat&&l.pat.map(x=>x.slice())}:null;
function okLine(v){return v&&KL.BANKS[v.bank]&&v.bank<6&&v.n>=1&&v.n<=99&&Number.isInteger(v.n)?{bank:v.bank,n:v.n,rev:!!v.rev,shift:clamp(+v.shift||0,-24,24),oct:clamp(+v.oct||0,-2,2),speed:[.5,1,2].includes(v.speed)?v.speed:1,vol:clamp(v.vol===undefined?.8:+v.vol||0,0,1)}:null}
B.sync=createBoardSync({app:"keyloop",schema:2,url:bandUrl,
  exportState:()=>({lines:L.map(bare)}),
  loadState:s=>{if(O.share&&s&&Array.isArray(s.lines)&&!L.some(Boolean))s.lines.slice(0,4).forEach((v,i)=>{const q=okLine(v);if(q)queue(i,q,true)})},
  applyChange:(p,v)=>{const m=/^line([0-3])$/.exec(p);if(m&&O.share){queue(+m[1],okLine(v),true);say("A bandmate dialed line "+(+m[1]+1))}},
  onStatus:s=>{B.status=s;if(s==="live")B.clock.start();else{B.clock.stop();if(s!=="connecting")B.loop=null}modeCheck();bandUi()}
});
B.sync.on("pong",m=>B.clock.pong(m));
B.sync.on("loop",m=>{B.loop=m.state&&m.state.tempo>0?m.state:null;if(Array.isArray(m.grooves)&&m.grooves.length!==B.grooves.length){B.grooves=m.grooves;grooveUi()}E.abs=null;modeCheck();bandUi()});
B.sync.on("seat",m=>{seat=+m.seat||0;bandUi()});
B.sync.on("roster",m=>{B.players=Array.isArray(m.phones)?m.phones:[];bandUi()});
B.sync.on("show-note",()=>{stages(s=>s.hit("n",(Math.random()*4)|0,heat));warm(.01)});
B.sync.on("show-fx",m=>{if(O.followFx&&m.fx)Object.keys(pedals).forEach(k=>{if(pedals[k]!==!!m.fx[k])pedal(k,!!m.fx[k],true)})});
const bandLive=()=>B.status==="live"&&B.loop&&B.loop.playing&&B.clock.synced;
function partNow(){const s=B.loop;return s.pending&&PAT.barAt(s,B.clock.now())>=s.pending.atBar?s.pending:s}
function tempoAt(){return partNow().tempo}
function modeCheck(){
  const want=bandLive()?"band":"solo";if(want===E.mode)return;
  E.mode=want;E.abs=null;E.lastMs=-1;
  if(!E.running)return;
  if(want==="solo"){const c=E.cycle;E.cycle=Math.max(1,c%100000);E.step=0;E.next=A.ctx.currentTime+.1;E.start=E.next;Q.forEach(q=>q.cycle=E.cycle)}
  else Q.forEach(q=>q.cycle=0);
  if(E.drop){endBuild();E.drop=null}A.tempo(bpmNow());
}
B.clockTick=setInterval(()=>{modeCheck();if(E.running&&B.status==="live"&&document.visibilityState==="visible")B.sync.send("beat")},10000);
setInterval(modeCheck,500);
const send=(a,x)=>B.sync.send("transport",Object.assign({action:a},x||{}));
function sendNote(midi,t){const now=performance.now();if(B.status!=="live"||now-B.sent<90||!Number.isFinite(midi))return;B.sent=now;
  B.sync.send("show-note",{n:clamp(Math.round(midi),0,127),v:100,at:B.clock.now()+(t-A.ctx.currentTime)*1000,patch:"keyloop",fx:pedals})}

/* ---------- transport ---------- */
function wake(){
  const fresh=!A.ctx;A.init();
  if(fresh){Object.keys(pedals).forEach(k=>A.pedal(k,pedals[k]));lineSound();A.tempo(bpmNow());applyVol()}
}
function startEngine(){
  if(E.running)return;wake();
  E.running=true;E.calling=true;E.cycle=0;E.step=0;log=[];vis=[];E.mode="solo";E.abs=null;E.lastMs=-1;
  E.next=A.ctx.currentTime+.1;E.start=E.next;A.N.out.gain.cancelScheduledValues(0);A.N.out.gain.setTargetAtTime(.78,A.ctx.currentTime,.01);
  if(B.status==="live"){B.sync.send("beat");if(B.loop&&!B.loop.playing)send("start")}
  modeCheck();clearInterval(E.timer);E.timer=setInterval(tick,25);tick();
}
function bandTick(){
  const s=B.loop;if(!s)return;const now=B.clock.now(),c=A.ctx.currentTime,late=A.ctx.outputLatency||0;
  const at=a=>{const bar=Math.floor(a/16),t0=PAT.barTime(s,bar);return t0+(PAT.barTime(s,bar+1)-t0)*(a-bar*16)/16};
  if(E.abs===null){const bar=Math.max(s.barOffset,PAT.barAt(s,now));let a=bar*16;while(at(a)<now+20)a++;E.abs=a}
  if(at(E.abs)<now-400){E.abs=null;return}
  while(at(E.abs)<now+AHEAD*1000){
    const ms=at(E.abs),a=E.abs++;if(ms<=E.lastMs+4&&ms>E.lastMs-2000)continue;E.lastMs=ms;
    const t=Math.max(c+.002,c+(ms-now)/1000-late);E.cycle=Math.floor(a/32);E.step=a%32;
    if(E.step===0)E.start=t;else E.start=t-(at(a)-at(a-E.step))/1000;
    schedule(E.step,t);bandGroove(a,t);E.step=(a+1)%32;if(!E.step){E.cycle++;E.start=c+(at(a+1)-now)/1000-late}
  }
}
function tick(){
  if(!E.running)return;
  if(E.mode==="band"){bandTick();return}
  if(E.next<A.ctx.currentTime-.5){const lost=Math.ceil((A.ctx.currentTime-E.next)/stepDur());for(let i=0;i<lost;i++){E.next+=stepDur();E.step++;if(E.step>=32){E.step=0;E.cycle++;E.start=E.next}}}
  while(E.next<A.ctx.currentTime+AHEAD){
    schedule(E.step,E.next);E.next+=stepDur();E.step++;
    if(E.step>=32){E.step=0;E.cycle++;E.start=E.next}
  }
}
const nextLoopAt=()=>E.step===0?E.start:E.start+cycleDur();
const seatOct=()=>E.mode==="band"?[0,12,-12,7][seat%4]:0;
function semis(l){
  if(l.def.fixed)return 0;let k=0;
  if(O.keyLock){k=(((36+O.key-l.def.root)%12)+12)%12;if(k>6)k-=12}
  return k+(l.shift||0)+(l.oct||0)*12+seatOct();
}
function schedule(step,t0){
  const sd=stepDur(),t=t0+(step%2?sd*O.swing/100*.66:0),bpm=bpmNow();
  if(step===0){
    let ch=false;
    while(true){const i=Q.findIndex(q=>q.cycle<=E.cycle);if(i<0)break;const q=Q.splice(i,1)[0];
      if(E.mode==="solo"&&E.cycle<1&&q.v){Q.unshift(Object.assign(q,{cycle:1}));break}
      if(L[q.line])redial=bare(L[q.line]);L[q.line]=q.v?load(q.v):null;ch=true;if(q.v){note(q.v);if(!q.quiet)vis.push({t:t,k:"num",s:String(q.v.n)})}}
    if(ch){applyVol(t);linesUi()}
    log.push({t:t0,cycle:E.cycle,d:sd*32});if(log.length>6)log.shift();
    if(E.drop&&E.cycle>=E.drop.at)boom(t);
    if(seqDue())seqStep();
    if(G)gameLoop(t);
    heat*=.93;
    if((O.callers||O.lineOpen)&&!G&&!chop&&!ringing&&!guest&&!recBusy&&E.cycle%100000>0&&(E.cycle>=nextRing||nextRing-E.cycle>60))ringIn();
    else if(ringing&&E.cycle>=ringing.until){ringing=null;nextRing=E.cycle+(O.lineOpen?3:12);callUi()}
  }
  if(guest&&step%4===2)judge();
  const busy=L.some(l=>l&&!l.hold);
  if(step%4===0){vis.push({t:t0,k:"beat"});if((E.mode==="solo"&&E.cycle===0)||!busy||O.metro)A.fire.tone(A.N.mix,t0,step===0?1800:1100,"square",(step===0?.22:.12)*(busy?.5:1),.03)}
  if(ringing&&step<6)A.fire.samp(A.N.sfx,t,A.buf("bellring"),step===0?.28:0,1,.9);
  L.forEach((l,i)=>{
    if(!l||l.hold)return;const ev=l.def.ev,d=A.N.lines[i],sm=semis(l),go=(s,tt)=>{const list=ev[l.rev?31-s:s];for(const e of list){if(e.skip===E.cycle){e.skip=null;continue}A.play(e,tt,d,sm,l.rev,bpm);show(e,i,tt,sm);if(chop&&e[0]==="z"&&chop.line===i)vis.push({t:tt,k:"key",s:String(e[2]+1)})}};
    if(l.speed===2){go(step*2%32,t);go((step*2+1)%32,t+sd/2)}
    else if(l.speed===.5){if(step%2===0)go((step>>1)+(E.cycle%2)*16,t)}
    else if(l.bank===6&&!l.pat){if(step===0)go(l.rev?31:0,t)}
    else go(step,t);
  });
  if(E.fill>0){E.fill--;const v=.35+.5*(1-E.fill/10);A.fire.samp(A.N.mix,t,A.buf("clap"),v*.6);A.fire.tone(A.N.mix,t,[420,340,260,190,150][Math.floor(Math.random()*5)],"triangle",.5*v,.12);A.fire.noise(A.N.mix,t+sd/2,1500,.3*v,.07);vis.push({t:t,k:"s",i:0})}
  if(E.drop&&E.cycle<E.drop.at){const left=(E.drop.at-E.cycle)*32-step,p=1-left/E.drop.len,div=left>16?4:left>8?2:1;
    if(left%div===0)A.fire.noise(A.N.sfx,t,900+p*1800,.12+p*.3,.07);if(left<=4)A.fire.noise(A.N.sfx,t+sd/2,2600,.38,.05);
    if(left%4===0)vis.push({t:t,k:"count",s:String(Math.ceil(left/4))})}
  if(A.dropping&&A.lineWet&&Math.random()<.13){const g=A.N.drop.gain;g.setValueAtTime(.04,t);g.setValueAtTime(1,t+sd*(.5+Math.random()*.6))}
  if(G&&G.kind==="tone"&&G.phase==="play"&&step%4===0){const d=G.seq[G.at];if(d!==undefined){const q=A.TT[d];A.fire.duo(A.N.sfx,t,q[0],q[1],.2,.13);vis.push({t:t,k:"key",s:d});G.at++}else{G.phase="input";G.in="";say("Your turn",9e5)}}
}
function show(e,i,t,sm){
  const k=e[0];
  if(k==="k"||k==="8")vis.push({t:t,k:"k",i:i});else if(k==="s"||k==="c"||(k==="w"&&/snare|clap/.test(e[1])))vis.push({t:t,k:"s",i:i});
  else if(k==="w"&&/kick/.test(e[1]))vis.push({t:t,k:"k",i:i});
  else if(k!=="h"&&k!=="r"&&vis.length<90)vis.push({t:t,k:"n",i:i});
  if(k==="p"||k==="g"||k==="x")sendNote(e[1]+sm,t);else if(k==="b"||k==="l")sendNote(69+12*Math.log2(e[1]/440)+sm,t);
}
/* the drums, bass, lead and pad patterns that the server runs for the whole band */
function bandGroove(a,t){
  if(!O.groove||a%16)return;const s=B.loop,bar=a/16,part=s.pending&&bar>=s.pending.atBar?s.pending:s,len=240/part.tempo,D=A.N.mix;
  ["drums","bass","lead","pad"].forEach(id=>{const src=part.slots&&part.slots[id];if(typeof src!=="string"||src.length>400)return;
    PAT.events(src,bar).forEach(ev=>{const at=t+ev.pos*len,d=ev.dur*len;
      if(id==="drums"){const n=ev.drum;if(n==="bd"){A.fire.kick(D,at,.75);vis.push({t:at,k:"k",i:0})}else if(n==="sd"||n==="cp")A.fire.samp(D,at,A.buf("clap"),.45);else if(n==="hh"||n==="oh")A.fire.noise(D,at,7000,.12,n==="oh"?.2:.04);else if(n)A.fire.samp(D,at,A.buf("tick"),.5)}
      else if(!ev.drum){const f=A.mtof(ev.note);if(id==="bass")A.fire.tone(D,at,f,"sawtooth",.24,Math.min(.5,d*.9),620);else if(id==="lead")A.fire.tone(D,at,f,"triangle",.1,Math.min(.4,d*.9));else A.fire.tone(D,at,f,"triangle",.035,d*.95)}
    })});
}
const load=v=>{if(v.bank===2||v.bank===7)A.loadMouth();const l=Object.assign({vol:.8,speed:1,oct:0,shift:0},v);l.def=l.bank===6?KL.mailLoop(l):KL.loop(l.bank,l.n);l.steps=l.def.ev.map(e=>e.length>0);if(l.rev)l.steps=l.steps.slice().reverse();if(l.bank===6&&!l.pat)l.steps=l.steps.map(()=>true);return l};
function applyVol(t){if(A.ctx)L.forEach((l,i)=>A.N.lines[i].gain.setTargetAtTime(l?l.vol*KL.BANKS[l.bank].gain:0,t||A.ctx.currentTime,.004))}
function note(v){const k=v.bank+":"+v.n;if(!O.seen[k]){O.seen[k]=1;save()}}

/* ---------- picking loops ---------- */
function queue(line,v,quiet){
  if(!E.running)startEngine();
  const at=nextLoopAt(),fresh=E.step===0;let target=fresh?E.cycle:E.cycle+1;
  if(at-A.ctx.currentTime<.05&&!fresh){target++;if(!quiet)say("Missed the downbeat, rolled over one loop")}
  const mine=Q.filter(q=>q.line===line);if(mine.length)target=Math.max(target,mine[mine.length-1].cycle+1);
  if(mine.length>=8)return;
  if(E.mode==="solo"&&target<1)target=1;
  Q.push({line:line,v:v,cycle:target,quiet:quiet});
  if(!quiet&&O.share&&B.status==="live"&&(!v||v.bank<6))B.sync.change("line"+line,bare(v));
  linesUi();
}
/* Any whole number becomes a loop: the last two digits dial it, hundreds lift the pitch, below zero plays it backwards. */
const STEP=[0,3,5,7,10,12,15,17,19];
function dialOf(v,bank){const a=Math.abs(Math.round(v));if(a===0)return null;return {bank:bank===undefined?O.bank:bank,n:a%100||99,rev:v<0,shift:STEP[Math.floor(a/100)%9]}}
function dial(n,line,quiet){
  const v=dialOf(n);line=line===undefined?sel:line;
  if(v&&v.bank===6&&!KL.mail[v.n]){fillBox=v.n;say("Mailbox "+v.n+" is empty. Press # to record it now.",6000);sad();return}
  if(v&&v.bank===7&&!KL.mail[O.choir]){say("Your choir needs a voice. Leave a message first.",4000);sad();return}
  if(v&&v.bank===6)v.voice=O.voices[v.n];fillBox=0;
  queue(line,v,quiet);lastNum=Math.round(n);if(v)lastPick=v;
  if(!quiet){fact=facts(n);warm(.12)}
}
function facts(n){
  const a=Math.abs(n),o=[];if(!a)return "Zero, back to the metronome";
  if(n<0)o.push("below zero, so backwards");
  if(a===1)o.push("one, the unit");else if(KL.isPrime(a))o.push("prime");else{let m=a,p=[];for(let i=2;i*i<=m;i++)while(m%i===0){p.push(i);m/=i}if(m>1)p.push(m);if(p.length<6)o.push(p.join(" \u00d7 "))}
  if(a>1&&KL.isSq(a))o.push("square");if(a>1&&KL.isSq(8*a+1))o.push("triangle");
  if(a>3&&(KL.isSq(5*a*a+4)||KL.isSq(5*a*a-4)))o.push("Fibonacci");if(a===6||a===28||a===496)o.push("perfect");
  return a+": "+o.join(", ");
}
function sad(){wake();const t=A.ctx.currentTime+.01;[950,1400,1800].forEach((f,i)=>A.fire.duo(A.N.sfx,t+i*.3,f,0,.27,.13));stages(s=>s.shake());buzz(120)}
function happy(){const t=A.ctx.currentTime+.01;[0,4,7,12].forEach((o,i)=>A.fire.samp(A.N.sfx,t+i*.07,A.buf("bell"),.3,Math.pow(2,o/12)*1.5,.8));stages(s=>s.burst(26));buzz(30)}

/* ---------- math ---------- */
const SIGN={"+":"+","-":"\u2212","*":"\u00d7","/":"\u00f7"};
function calc(a,o,b){if(o==="+")return {v:a+b};if(o==="-")return {v:a-b};if(o==="*")return {v:a*b};if(b===0)return null;const v=Math.trunc(a/b);return {v:v,r:Math.abs(a-v*b)}}
function op(o){
  wake();touchTone(o==="="?"#":"*");clearTimeout(entryT);
  if(G&&G.kind!=="make"){say("Just the digits in this game",1500);return}
  if(chop){if(o==="+"||o==="-"){chop.up=clamp(chop.up+(o==="+"?2:-2),-12,12);say(chop.up?"Pads "+Math.abs(chop.up)+(chop.up>0?" higher":" lower"):"Pads at your own pitch",1600)}else if(o==="*"){const l=L[chop.line];l.rev=!l.rev;l.steps.reverse();say(l.rev?"Pads backwards":"Pads forwards",1600)}render();return}
  if(o==="="){equals();return}
  if(entry[0]==="*")entry="";
  if(eq){if(entry!==""){const r=calc(eq.a,eq.o,+entry);if(!r){noNumber();return}eq={a:r.v,o:o,had:false,used:eq.used+" "+SIGN[eq.o]+" "+entry}}else eq.o=o;entry="";render();return}
  let a,had=false;if(entry!==""){a=+entry}else if(lastNum!==null){a=lastNum;had=true}else{say("Dial a number first",1500);return}
  eq={a:a,o:o,had:had,used:String(a)};entry="";render();
}
function noNumber(){eq=null;entry="";say("Nothing divides by zero. Your call cannot be completed as dialed.",4200);sad();stages(s=>s.flash())}
function equals(){
  clearTimeout(entryT);
  if(!eq){if(entry!==""&&entry[0]!=="*")submit();return}
  if(entry===""){return}
  const b=+entry,q=eq,r=calc(q.a,q.o,b);eq=null;entry="";
  if(!r){noNumber();return}
  const text=q.a+" "+SIGN[q.o]+" "+b+" = "+r.v+(r.r?" r "+r.r:"");
  if(G&&G.kind==="make"){makeCheck(r.v,q.used+" "+SIGN[q.o]+" "+b,text);return}
  if(O.eqAll){let i=sel;if(!q.had&&q.a)dial(q.a,i,true);if(b)dial(b,(i+1)%4,true);dial(r.v,(i+2)%4,true);if(r.r)dial(r.r,(i+3)%4,true)}
  else dial(r.v,sel,true);
  lastNum=r.v;fact=facts(r.v);say(text,5200);warm(.3);stages(s=>{s.number(String(r.v));s.burst(14)});
  if(O.sayNums)speak(r.v<0?"minus "+(-r.v):String(r.v));
}

/* ---------- number patterns that dial by themselves ---------- */
const PI="314159265358979323846264338327950288419716939937510582097494459230781640628620899862803482534211706798";
const fibo=[1,2];for(let i=2;i<40;i++)fibo.push(fibo[i-1]+fibo[i-2]);
const prim=[];for(let i=2;prim.length<60;i++)if(KL.isPrime(i))prim.push(i);
const SEQ={
  count:["Counting up",i=>i+1],fib:["Fibonacci",i=>fibo[i%24]],primes:["Primes",i=>prim[i%60]],squares:["Squares",i=>(i%31+1)*(i%31+1)],
  tri:["Triangle numbers",i=>{const k=i%40+1;return k*(k+1)/2}],two:["Powers of two",i=>Math.pow(2,i%16)],pi:["Digits of pi",i=>+PI.substr(i*2%100,2)||10],
  times:["Times table",(i,s)=>s.seed*(i%12+1)],collatz:["Up and down",(i,s)=>{let v=s.now||s.seed;const out=v;s.now=v===1?null:v%2?3*v+1:v/2;if(v===1)s.seed=7+Math.floor(Math.random()*90);return out}],lucky:["Lucky dial",()=>1+Math.floor(Math.random()*99)]
};
function seqGo(id,list){
  if(seq&&seq.id===id&&!list){seq=null;say("Math machine off");seqUi();return}
  seq={id:id,i:0,wait:0,seed:clamp(Math.abs(lastNum||7),2,99),now:null,list:list||null,name:list?"Dialed song":SEQ[id][0]};
  if(id==="collatz")seq.name="Up and down from "+seq.seed;if(id==="times")seq.name=seq.seed+" times table";
  if(!E.running)startEngine();say(seq.name,2600);seqUi();
}
/* runs at the top of a loop and dials for the loop after it */
const seqDue=()=>seq&&(seq.wait--<=0);
function seqStep(){
  const v=seq.list?seq.list[seq.i%seq.list.length]:SEQ[seq.id][1](seq.i,seq),line=O.seqStack?seq.i%4:sel;seq.i++;seq.wait=O.seqRate-1;
  const q=dialOf(v);if(q&&(q.bank===6||(q.bank===7&&!KL.mail[O.choir])))q.bank=0;
  Q=Q.filter(x=>x.line!==line);Q.push({line:line,v:q,cycle:E.cycle+1});lastNum=v;fact=facts(v);say(seq.name+": "+v,cycleDur()*O.seqRate*1000);warm(.05);linesUi();
}
const LET={A:2,B:2,C:2,D:3,E:3,F:3,G:4,H:4,I:4,J:5,K:5,L:5,M:6,N:6,O:6,P:7,Q:7,R:7,S:7,T:8,U:8,V:8,W:9,X:9,Y:9,Z:9};
function dialWord(s){
  const d=s.toUpperCase().replace(/[^A-Z0-9]/g,"").replace(/[A-Z]/g,c=>LET[c]);if(!d){toast("Type a word or a number first");return}
  const l=[];for(let i=0;i<d.length;i+=2)l.push(+d.substr(i,2)||10);
  wake();const t=A.ctx.currentTime+.05;d.split("").forEach((c,i)=>{A.fire.duo(A.N.sfx,t+i*.09,A.TT[c][0],A.TT[c][1],.06,.1);setTimeout(()=>glow(c),i*90)});
  seqGo("word",l);toast(s.toUpperCase()+" is "+d);menu(false);
}

/* ---------- games ---------- */
function game(kind){
  if(guest)dumpCaller();  chop=null;  menu(false);Q=[];for(let i=0;i<4;i++)L[i]=null;applyBlank();seq=null;ringing=null;entry="";eq=null;callUi();seqUi();if(!E.running)startEngine();
  G={kind:kind,score:0,lives:3,seq:"",at:0,phase:"wait",used:new Set(),kindName:{sum:"Quick sums",tone:"Tone memory",make:"Make the number"}[kind]};
  say(G.kindName+", here we go",2600);
}
const applyBlank=()=>{applyVol();linesUi()};
function ask(){
  const lv=G.score,r=(a,b)=>a+Math.floor(Math.random()*(b-a+1));let a,b,o,v;
  do{o=pickOf(lv<4?["+","-"]:lv<9?["+","-","*"]:["+","-","*","*","/"]);
    if(o==="*"){a=r(2,lv<14?9:12);b=r(2,9)}else if(o==="/"){b=r(2,9);a=b*r(2,11)}else{const m=lv<4?12:lv<10?40:70;a=r(2,m);b=r(1,Math.min(m,30))}
    v=calc(a,o,b).v}while(v<1||v>99);
  G.ans=v;G.q=a+" "+SIGN[o]+" "+b;G.due=E.cycle+(lv<6?4:lv<14?3:2);G.phase="input";entry="";
}
function gameLoop(){
  if(!G)return;
  if(G.kind==="sum"){if(G.phase==="wait"&&E.cycle>0)ask();else if(G.phase==="input"&&E.cycle>=G.due)miss("Time. It was "+G.ans)}
  if(G.kind==="make"&&G.phase==="wait"&&E.cycle>0){G.ans=12+Math.floor(Math.random()*85);G.phase="input"}
  if(G.kind==="tone"&&G.phase==="wait"&&E.cycle>0){G.seq+=Math.floor(Math.random()*10);if(!G.score&&G.seq.length<3)while(G.seq.length<3)G.seq+=Math.floor(Math.random()*10);G.at=0;G.phase="play";say("Listen",9e5)}
}
function gain(n){G.score++;happy();warm(.25);const line=(G.score-1)%4;queue(line,dialOf(n,O.bank>5?0:O.bank),true);stages(s=>s.number(String(n)));if(O.sayNums)speak(String(n))}
function miss(t){G.lives--;sad();const i=L.map((l,k)=>l?k:-1).filter(k=>k>=0).pop();if(i!==undefined)queue(i,null,true);if(G.lives<=0)over(t);else{say(t,2600);G.phase="wait"}}
function over(t){const best=Math.max(O.best[G.kind]||0,G.score);const fresh=G.score>(O.best[G.kind]||0);O.best[G.kind]=best;save();say(t+". Game over, score "+G.score+(fresh?", new best":", best "+best),6500);if(fresh&&G.score)stages(s=>s.burst(70));G=null;entry="";bestUi()}
function gameKey(k){
  if(G.kind==="tone"){if(G.phase!=="input"||!/\d/.test(k))return;G.in+=k;
    if(G.seq[G.in.length-1]!==k){const s=G.seq;miss("It was "+s.split("").join(" "));if(G){G.seq=s.slice(0,-1);}return}
    if(G.in.length===G.seq.length){gain(+G.seq.slice(-2)||10);G.phase="wait";say("Yes. "+G.seq.length+" tones",1600)}return}
  if(k==="*"){entry="";return}if(G.phase!=="input")return;
  if(/\d/.test(k))entry+=k;
  if(k==="#"||entry.length>=String(G.ans).length){if(entry==="")return;const v=+entry;entry="";if(v===G.ans){gain(v);say(G.q+" = "+v,1500);G.phase="wait"}else miss(G.q+" = "+G.ans)}
}
function makeCheck(v,used,text){
  const key=used.replace(/\s/g,"");
  if(v!==G.ans){miss(text+", not "+G.ans);if(G)G.phase="input";return}
  if(G.used.has(key)){say("Already used "+used,2000);return}
  G.used.add(key);gain(v);say(text,1800);G.phase="wait";
}

/* ---------- keypad ---------- */
function touchTone(k){const q=A.TT[k];if(!q)return;const t=A.ctx.currentTime;
  if(KL.skin().rotary){const n=k==="0"?10:+k||1;for(let i=0;i<n;i++)A.fire.samp(A.N.sfx,t+i*.035,A.buf("tick"),.6)}
  else A.fire.duo(A.N.sfx,t,q[0],q[1],.09,.1)}
function glow(k){const b=document.querySelector('[data-k="'+k+'"]');if(b){b.classList.add("pulse");setTimeout(()=>b.classList.remove("pulse"),170)}}
function key(k){
  wake();touchTone(k);warm(.025);buzz(8);
  const b=document.querySelector('[data-k="'+k+'"]');if(b){b.classList.add("hit");setTimeout(()=>b.classList.remove("hit"),120)}
  if(KL.skin().rotary)spinWheel(k);stages(s=>s.spin(.5));
  if(G&&(G.kind!=="make")){gameKey(k);render();return}
  if(chop){chopKey(k);render();return}
  if(k==="#"&&fillBox&&entry===""&&!eq){const id=fillBox;fillBox=0;leaveMessage(id);return}
  clearTimeout(entryT);
  if(k==="*"){if(entry||eq){entry="";eq=null}else entry="*";render();return}
  if(k==="#"){if(eq)equals();else if(entry!==""&&entry[0]!=="*")submit();render();return}
  if(entry[0]==="*"){entry+=k;if(entry.length===3){const c=entry.slice(1);entry="";star(c)}render();return}
  if(eq){if(entry.length<3)entry+=k;entryT=setTimeout(equals,G?6000:2600);render();return}
  entry+=k;
  if(G){if(entry.length>=3)entry=entry.slice(-3);render();return}
  if(entry.length>=2)submit();else entryT=setTimeout(submit,1200);
  render();
}
function submit(){clearTimeout(entryT);if(entry===""||entry[0]==="*")return;const n=+entry;entry="";stages(s=>s.number(String(n)));dial(n);render()}
function star(c){
  const f={"69":()=>{if(redial){queue(sel,Object.assign({},redial));say("Redial "+redial.n)}else say("No last call yet")},
    "11":()=>{for(let i=0;i<4;i++)dial(1+Math.floor(Math.random()*99),i,true);say("Conference call")},
    "22":()=>{L.forEach((l,i)=>{if(l)queue(i,Object.assign(bare(l),{rev:!l.rev}))});say("Everything backwards")},
    "33":()=>{const k=Object.keys(KL.SKINS);skin(k[(k.indexOf(O.skin)+1)%k.length]);say(KL.skin().name)},
    "44":()=>{bank((O.bank+1)%6);say(KL.BANKS[O.bank].name)},"55":()=>{fill();say("Fill")},
    "66":()=>{const l=L[sel];if(l){l.speed=l.speed===2?1:2;say(l.speed===2?"Double speed":"Normal speed")}else say("This line is empty")},
    "77":()=>dial(1+Math.floor(Math.random()*99)),"88":()=>{const on=!Object.values(pedals).some(Boolean);Object.keys(pedals).forEach(k=>pedal(k,on));say(on?"All pedals on":"All pedals off")},
    "99":()=>{for(let i=0;i<4;i++)if(L[i]||Q.some(q=>q.line===i))queue(i,null);seq=null;seqUi();say("All lines clearing")}}[c];
  if(f){wake();f();happy()}else{say("No such star code");sad()}
}
function fill(){if(!E.running)return;E.fill=8;warm(.2);stages(s=>s.burst(18))}

/* ---------- drop ---------- */
function drop(){
  if(E.drop)return;if(!E.running){startEngine();return}
  const steps=32-E.step+(32-E.step<12?32:0),at=E.cycle+(32-E.step<12?2:1),t=A.ctx.currentTime,dur=steps*stepDur();
  E.drop={at:at,len:steps};A.N.build.frequency.cancelScheduledValues(t);A.N.build.frequency.setValueAtTime(12,t);A.N.build.frequency.exponentialRampToValueAtTime(1400,t+dur);
  const c=A.ctx,s=c.createOscillator(),n=c.createGain();s.type="sawtooth";s.frequency.setValueAtTime(110,t);s.frequency.exponentialRampToValueAtTime(1300,t+dur);n.gain.setValueAtTime(.001,t);n.gain.exponentialRampToValueAtTime(.09,t+dur);s.connect(n);n.connect(A.N.sfx);s.start(t);s.stop(t+dur);E.drop.o=s;
  $("dropBtn").classList.add("armed");warm(.3);say(KL.skin().drop+" in",dur*1000);
}
function endBuild(){const t=A.ctx.currentTime;A.N.build.frequency.cancelScheduledValues(t);A.N.build.frequency.setValueAtTime(12,t);if(E.drop&&E.drop.o)try{E.drop.o.stop()}catch(e){}$("dropBtn").classList.remove("armed")}
function boom(t){
  A.N.build.frequency.cancelScheduledValues(t);A.N.build.frequency.setValueAtTime(12,t);
  A.fire.samp(A.N.sfx,t,A.buf("boom"),.85);A.fire.samp(A.N.sfx,t,A.buf("crash"),.5);if(O.skin==="pay")A.fire.samp(A.N.sfx,t,A.buf("coin"),.7);
  E.drop=null;if(guest)guest.dropped=true;vis.push({t:t,k:"boom"});heat=1;
}
/* ---------- surprise callers ---------- */
/* A shape rings in, says what it wants, and stays on the line until it hears it or runs out of patience. */
let guest=null,voices=[],keepU=[];
const pleased=()=>O.best.callers||0;
function ringIn(){let i;do{i=Math.floor(Math.random()*KL.CALLERS.length)}while(i===O.lastCaller);O.lastCaller=i;ringing={who:KL.CALLERS[i],until:E.cycle+3};fact="Press answer to hear them out";say(ringing.who.name+" is calling",cycleDur()*3000);callUi()}
function callVoice(who,text,done){
  let spoke=false,over=false;const fin=()=>{if(over)return;over=true;if(guest)guest.talk=0;A.duck(false);if(done)done()},words=text.split(" ").length;
  A.duck(true);if(guest)guest.talk=1;
  const mumble=()=>{const d=A.mumble(A.ctx.currentTime+.05,Math.min(22,words),who.pitch);setTimeout(fin,d*1000+200)};
  if(!synth){mumble();return}
  synth.cancel();if(!voices.length)voices=synth.getVoices().filter(v=>/^en/i.test(v.lang));
  const u=new SpeechSynthesisUtterance(text);u.pitch=who.pitch;u.rate=who.rate;if(voices.length)u.voice=voices[KL.CALLERS.indexOf(who)%voices.length];
  u.onstart=()=>{spoke=true};u.onend=fin;u.onerror=()=>{if(!spoke&&!over){spoke=true;mumble()}else fin()};keepU=[u];synth.speak(u);
  setTimeout(()=>{if(!spoke&&!over){spoke=true;u.onend=null;synth.cancel();mumble()}},1600);setTimeout(fin,4000+words*900);
}
function answer(){
  const who=ringing.who;ringing=null;flashUntil=0;G=null;chop=null;const lv=pleased(),r=KL.request(lv);
  guest={who:who,parts:r.parts,text:r.text,met:r.parts.map(()=>false),until:E.cycle+16,hinted:false,talk:0,mood:0,dropped:false,ready:performance.now()+2500};
  callUi();callVoice(who,who.hi+" "+r.text+"?",()=>{if(guest&&!guest.over)guest.until=Math.max(guest.until,E.cycle+14)});
}
function hintNow(){const i=guest.met.findIndex(x=>!x);if(i<0)return;guest.hint=guest.parts[i].h;callVoice(guest.who,"Let me put it another way. "+guest.hint)}
function sayAgain(){if(guest.over)return;guest.asks=(guest.asks||0)+1;if(guest.asks%2===0)hintNow();else{guest.hint=null;callVoice(guest.who,"I said, "+guest.text+".")}}
function hearing(){return {ls:L.filter(l=>l&&!l.hold&&!(l.pat&&!l.pat.some(p=>p.length))),fx:pedals,dropped:guest.dropped}}
function judge(){
  if(!guest||guest.over)return;const s=hearing(),was=guest.met.filter(Boolean).length;guest.met=guest.parts.map(p=>!!p.ok(s));const n=guest.met.filter(Boolean).length;
  if(n>was&&n<guest.met.length){A.fire.samp(A.N.sfx,A.ctx.currentTime+.01,A.buf("bell"),.35,1.5,.8);warm(.1);stages(q=>q.burst(12))}
  if(n===guest.met.length&&performance.now()>guest.ready){endCall(true);return}
  if(!guest.hinted&&E.cycle>=guest.until-7&&!guest.talk){guest.hinted=true;hintNow()}
  if(E.cycle>=guest.until)endCall(false);
}
function endCall(good){
  const g=guest;g.over=true;g.mood=good?1:-1;g.hint=good?g.who.ok:g.who.no;
  if(good){O.best.callers=pleased()+1;save();callersUi();A.endless(A.ctx.currentTime+.05);heat=1;stages(q=>{q.burst(90);q.flash()});buzz([40,40,90])}else sad();
  callVoice(g.who,g.hint,()=>setTimeout(()=>{if(guest===g){guest=null;callUi()}},900));callUi();
  nextRing=E.cycle+(O.lineOpen?4:14+Math.floor(Math.random()*8));
}
/* hanging up on somebody leaves the music alone */
function dumpCaller(){if(synth)synth.cancel();keepU=[];guest=null;A.duck(false);nextRing=E.cycle+(O.lineOpen?3:14);callUi();say("You hung up on them. The beat plays on.",2600)}
let nextRing=6;
/* the request shrinks until all of it shows */
function fitReq(b){const p=$("reqT");p.textContent=b;for(let z=14;z>=9.5;z-=.5){p.style.fontSize=z+"px";p.style.lineHeight=(z*1.17)+"px";if(p.scrollHeight<=p.clientHeight+1)break}}
function takeCall(){closeAll();wake();if(guest)return;G=null;chop=null;if(!E.running)startEngine();ringIn()}
const callersUi=()=>{$("served").textContent="Callers pleased: "+pleased()+"."};
const callUi=()=>{$("callBtn").textContent=ringing?"ANSWER":guest?"SAY AGAIN":"CALL";$("callBtn").classList.toggle("ring",!!ringing);$("endBtn").textContent=guest?"BYE":"HANG UP";document.body.classList.toggle("oncall",!!guest)};

/* ---------- announcer ---------- */
const synth=window.speechSynthesis;
function speak(s){if(!synth)return;const u=new SpeechSynthesisUtterance(s);u.rate=.85;u.pitch=.85;synth.speak(u)}
const greetLines=["Hello.","You have reached.","Mo hah vee.","Technology.","Group.","Press one, through ninety nine, to activate different sample loops."];
let greetNo=0;
function greet(done){
  if(!O.greet||!synth){if(done)done();return}
  synth.cancel();const my=++greetNo;let ended=false,spoke=false;const fin=()=>{if(!ended&&my===greetNo){ended=true;if(done)done()}};
  const all=greetLines.concat(KL.skin().say);
  all.forEach((line,i)=>{const u=new SpeechSynthesisUtterance(line);u.rate=.72;u.pitch=.85;u.onstart=()=>{spoke=true;warm(.1);stages(s=>s.hit("k",0,0))};if(i===all.length-1)u.onend=fin;u.onerror=fin;synth.speak(u)});
  setTimeout(()=>{if(!spoke)fin()},1800);setTimeout(fin,22000);
}
function call(){
  wake();if(ringing){answer();return}if(guest){sayAgain();return}
  if(E.running)return;
  if(E.calling){greetNo++;if(synth)synth.cancel();startEngine();return}
  E.calling=true;say("Connecting. Press call again to skip.",3500);
  const t=A.ctx.currentTime+.05;A.fire.duo(A.N.sfx,t,440,480,.7,.07);greet(()=>{if(E.calling&&!E.running)startEngine()});
}
function hangUp(){
  if(guest){dumpCaller();return}
  nextRing=6;  greetNo++;E.calling=false;E.running=false;clearInterval(E.timer);E.timer=null;Q=[];for(let i=0;i<4;i++){if(L[i])redial=bare(L[i]);L[i]=null}
  if(E.drop){endBuild();E.drop=null}entry="";eq=null;seq=null;chop=null;ringing=null;log=[];vis=[];heat=0;fact="";flashUntil=0;E.pos=-1;if(G)over("You hung up");E.fill=0;
  if(synth)synth.cancel();
  if(A.ctx){const g=A.N.out.gain,t=A.ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(0,t);g.setValueAtTime(.78,t+.5);setTimeout(()=>{if(!E.running)A.fire.samp(A.N.sfx,A.ctx.currentTime,A.buf("tick"),.8)},560)}
  callUi();seqUi();linesUi();render();
}

/* ---------- pedals and line sound ---------- */
function pedal(k,on,quiet){pedals[k]=on===undefined?!pedals[k]:on;wake();A.pedal(k,pedals[k]);all(".fx").forEach(b=>{b.classList.toggle("on",pedals[b.dataset.fx]);b.setAttribute("aria-pressed",pedals[b.dataset.fx])});if(!quiet&&B.status==="live")B.sync.send("show-fx",{fx:pedals})}
function lineSound(){A.line(O.line,O.amt/100)}
function skin(id,first){
  O.skin=id;save();const s=KL.skin(),r=document.documentElement.style,n=["page","body","edge","key","keyedge","keyink","acc","acc2","scr","ink"];
  n.forEach((k,i)=>r.setProperty("--"+k,s.c[i]));r.setProperty("--r",s.r+"px");
  $("art").innerHTML=KL.art(id);$("dropBtn").textContent=s.drop;document.body.classList.toggle("comic",!!s.comic);document.body.classList.toggle("rotary",!!s.rotary);
  all(".skin").forEach(b=>b.classList.toggle("on",b.dataset.skin===id));
  if(O.skinLine&&!first){O.line=s.line;$("lineSel").value=O.line;if(A.ctx)lineSound()}
  layRotary();if(!first)stages(q=>q.burst(30));
}
const RO=["1","2","3","4","5","6","7","8","9","0"];
function layRotary(){
  const on=KL.skin().rotary,p=$("pad"),w=p.clientWidth,h=p.clientHeight,d=Math.min(w,h),cx=w/2,cy=h/2,hole=d*.215;
  all(".k").forEach(b=>{if(!on){b.removeAttribute("style");return}
    const i=RO.indexOf(b.dataset.k);let x,y,z=hole;if(i>=0){const a=(-60-i*30)*Math.PI/180;x=cx+Math.cos(a)*d*.375;y=cy+Math.sin(a)*d*.375}else{z=Math.min(54,(w-d)/2+20,hole*1.15);z=Math.max(z,40);x=b.dataset.k==="*"?z/2-6:w-z/2+6;y=h-z/2}
    b.style.cssText="left:"+(x-z/2)+"px;top:"+(y-z/2)+"px;width:"+z+"px;height:"+z+"px;font-size:"+Math.round(z*.5)+"px"});
  $("wheel").style.cssText=on?"left:"+(cx-d/2)+"px;top:"+(cy-d/2)+"px;width:"+d+"px;height:"+d+"px":"";
}
let wheelT;function spinWheel(k){const i=RO.indexOf(k);if(i<0)return;const w=$("wheel");w.style.transform="rotate("+(70+i*28)+"deg)";clearTimeout(wheelT);wheelT=setTimeout(()=>{w.style.transform="rotate(0deg)"},190)}
function bank(i){O.bank=i;save();$("bankBtn").textContent=KL.BANKS[i].name;if(i===2){wake();A.loadMouth()}mapUi()}

/* ---------- screen ---------- */
function posNow(){if(!E.running||!log.length)return null;const now=A.ctx.currentTime;let c=null;for(const e of log)if(e.t<=now+.01)c=e;return c?{p:clamp((now-c.t)/c.d,0,.9999),cycle:c.cycle}:null}
let wave=null;
function render(){
  let s;
  if(chop)s="CHOP "+(chop.up?(chop.up>0?"+":"\u2212")+Math.abs(chop.up):chop.id);
  else if(G&&G.phase!=="play"&&G.kind==="sum"&&G.phase==="input")s=G.q+" ="+(entry?" "+entry:"");
  else if(G&&G.kind==="make"&&G.phase==="input"&&!eq&&!entry)s="Make "+G.ans;
  else if(G&&G.kind==="tone")s=G.phase==="input"?(G.in||"")+"\u00b7".repeat(Math.max(0,G.seq.length-(G.in||"").length)):"\u266a".repeat(Math.min(6,Math.max(1,G.at)));
  else if(eq)s=eq.a+" "+SIGN[eq.o]+" "+(entry||"\u00b7\u00b7");
  else s=entry===""?"\u00b7\u00b7":entry.padEnd(entry[0]==="*"?3:2,"\u00b7");
  const e=$("entry");if(e.textContent!==s){e.textContent=s;e.className="entry"+(s.length>9?" long":s.length>5?" mid":"")}
}
function text(){
  render();const p=posNow(),now=performance.now(),l=L[sel];let s;
  if(flashUntil>now)s=flash;else if(chop)s="Digits play your voice, plus and minus bend it";else if(G)s=G.kindName;else if(!E.calling)s="Tap Call, or just dial a number";else if(!E.running)s="Announcer on the line";
  else if(E.mode==="solo"&&(!p||p.cycle===0))s="Metronome count in";else if(!l)s=L.some(Boolean)?"Line "+(sel+1)+" is free":"Metronome";
  else s=(l.hold?"On hold: ":"")+KL.BANKS[l.bank].name+" "+l.n+", "+l.def.name;
  if($("status").textContent!==s)$("status").textContent=s;
  if(guest){const h=flashUntil>now&&!guest.over?flash:guest.who.name+"  "+guest.met.map(m=>m?"\u25cf":"\u25cb").join(" "),b=guest.hint||(guest.met.some(Boolean)||guest.text.length>120?guest.parts.filter((p,i)=>!guest.met[i]).map(p=>p.t).join(", "):guest.text);if($("reqN").textContent!==h)$("reqN").textContent=h;if($("reqT").textContent!==b){fitReq(b)}$("reqP").style.width=clamp((guest.until-E.cycle)/16,0,1)*100+"%"}
  let f=chop?"0 undo   # wipe   * finish":fact;if(G)f="Score "+G.score+"   Lives "+G.lives+(G.kind==="sum"&&G.phase==="input"?"   Loops left "+Math.max(0,G.due-E.cycle):"");if($("fact").textContent!==f)$("fact").textContent=f;
  const up=Q.filter(q=>q.v||L[q.line]).slice(0,4),n=up.length?"Next "+up.map(q=>(q.v?(q.v.rev?"\u2212":"")+q.v.n:"off")+" on "+(q.line+1)).join(", "):E.mode==="band"?"In the band at "+bpmNow():E.running?"Queue empty":"";
  if($("next").textContent!==n)$("next").textContent=n;
  const beat=p?Math.floor(p.p*8):-1,d=$("dots").children;for(let i=0;i<8;i++){const c=i===beat?(i===0?"down":"on"):"";if(d[i].className!==c)d[i].className=c}
}
function frame(ts){
  requestAnimationFrame(frame);if(document.hidden)return;
  if(A.ctx){const now=A.ctx.currentTime;if(!wave)wave=new Uint8Array(A.N.an.fftSize);A.N.an.getByteTimeDomainData(wave);
    for(let i=0;i<vis.length;i++){const v=vis[i];if(v.t>now)continue;vis.splice(i--,1);if(now-v.t>.3&&v.k!=="boom")continue;
      if(v.k==="num"||v.k==="count")stages(s=>s.number(v.s));else if(v.k==="key")glow(v.s);else if(v.k==="boom"){$("dropBtn").classList.remove("armed");stages(s=>{s.flash();s.burst(90);s.shake()});buzz([60,40,120])}else if(v.k==="beat"){if(!L.some(Boolean))stages(s=>s.hit("k",0,0))}else stages(s=>s.hit(v.k,v.i,heat))}}
  const p=posNow(),st={pos:p?p.p:-1,beat:p?p.p*8:0,on:E.calling,heat:heat,wave:wave,lines:L,ring:ringing&&true,caller:guest?guest.who:ringing?ringing.who:null,talk:guest?guest.talk:0,mood:guest?guest.mood:0,finger:finger,num:String(lastNum===null?0:lastNum).slice(-5)};
  (bigOn?big:stage).draw(ts,st);text();
}
const lineEls=[];
function linesUi(){lineEls.forEach((b,i)=>{const l=L[i],q=Q.find(x=>x.line===i);b.classList.toggle("sel",i===sel);b.classList.toggle("full",!!l||!!q);b.classList.toggle("wait",!!q);b.classList.toggle("hold",!!(l&&l.hold));
  const v=q&&q.v?q.v:l;b.lastChild.textContent=l&&l.hold?"on hold":q?(q.v?"coming up":"leaving"):l?l.def.name:"line "+(i+1);b.childNodes[1].textContent=v&&!(q&&!q.v&&!l)?(v.rev?"\u2212":"")+v.n:"\u00b7\u00b7"})
  mapLive()}
function pop(t,fn){$("popT").textContent=t;$("popB").innerHTML="";fn($("popB"));$("pop").classList.add("open");$("shade").classList.add("open")}
const el=(tag,cls,txt,fn)=>{const b=document.createElement(tag);if(cls)b.className=cls;if(txt!==undefined)b.textContent=txt;if(fn)b.addEventListener("click",fn);return b};
function lineSheet(i){
  const l=L[i];if(!l){toast("Line "+(i+1)+" is free. Tap it, then dial.");return}
  pop("Line "+(i+1)+", "+KL.BANKS[l.bank].name+" "+l.n,box=>{
    const o=el("div","opt"),r=el("input");r.type="range";r.min=0;r.max=100;r.value=l.vol*100;r.setAttribute("aria-label","Volume");r.addEventListener("input",()=>{l.vol=r.value/100;applyVol()});o.append(el("span","","Volume"),r);box.append(o);
    const g=el("div","row2");box.append(g);const again=()=>lineSheet(i);
    const t=(s,on,f)=>g.append(el("button","btn"+(on?" on":""),s,()=>{f();linesUi();again()}));
    t("On hold",l.hold,()=>{l.hold=!l.hold});t("Backwards",l.rev,()=>{l.rev=!l.rev;l.steps.reverse()});t("Half speed",l.speed===.5,()=>{l.speed=l.speed===.5?1:.5});t("Double speed",l.speed===2,()=>{l.speed=l.speed===2?1:2});
    t("Octave down",l.oct<0,()=>{l.oct=Math.max(-2,l.oct-1)});t("Octave up",l.oct>0,()=>{l.oct=Math.min(2,l.oct+1)});
    box.append(el("button","btn","Solo this line",()=>{const solo=L.every((x,k)=>k===i||!x||x.hold);L.forEach((x,k)=>{if(x&&k!==i)x.hold=!solo});l.hold=false;linesUi()}));
    box.append(el("button","btn rec","Hang up this line",()=>{queue(i,null);closeAll()}));
  });
}

/* ---------- menu ---------- */
function menu(o){$("menu").classList.toggle("open",o);$("shade").classList.toggle("open",o);if(o)mapUi()}
function closeAll(){menu(false);$("pop").classList.remove("open")}
function mapUi(){const b=KL.BANKS[O.bank],m=$("map");if(!m.children.length)for(let n=1;n<=99;n++){const x=el("button","",n,()=>{wake();dial(n)});x.dataset.n=n;m.append(x)}
  const seen=Object.keys(O.seen).filter(k=>k.startsWith(O.bank+":")).length;$("mapNote").textContent=b.name+". "+b.blurb+". Heard "+seen+" of 99.";
  const names=[];for(let n=1;n<=99;n+=(O.bank===1?9:O.bank===2||O.bank===3?11:10)){const s=KL.loop(O.bank,n).name;if(!names.includes(s))names.push(s)}$("fam").textContent=O.bank>3?"":names.join(", ");
  all("#map button").forEach(x=>x.classList.toggle("seen",!!O.seen[O.bank+":"+x.dataset.n]));mapLive()}
function mapLive(){if(!$("menu").classList.contains("open"))return;all("#map button").forEach(x=>x.classList.toggle("live",L.some(l=>l&&l.bank===O.bank&&l.n===+x.dataset.n)))}
function seqUi(){all("#seqs button").forEach(b=>b.classList.toggle("on",!!seq&&seq.id===b.dataset.seq))}
function bestUi(){$("bests").textContent="Best scores. Sums "+(O.best.sum||0)+", tones "+(O.best.tone||0)+", make "+(O.best.make||0)+"."}
function speedUi(){const m=$("speeds");m.innerHTML="";for(let i=0;i<10;i++){const k=String((i+1)%10),b=el("button",O.speed[k]?"seen":"",k,()=>speedDial(k));m.append(b)}}
function speedDial(k){
  const s=O.speed[k];if(s){wake();mailLoad();s.forEach((v,i)=>{const q=v&&v.bank===6?(KL.mail[v.n]?Object.assign({},v):null):v&&v.bank===7?(KL.mail[O.choir]?Object.assign({},v):null):okLine(v);if(q&&q.voice)KL.bend(q.n,q.voice,O.key);if(q&&q.bank===2)A.loadMouth();if(q||L[i])queue(i,q,true)});say("Speed dial "+k,2600);wake();happy();return}
  if(!L.some(Boolean)){say("Play something first, then hold a digit to save it",3000);return}
  O.speed[k]=L.map(bare);save();speedUi();say("Saved on speed dial "+k,2600);happy();
}
function grooveUi(){const g=$("grooves");g.innerHTML="";B.grooves.forEach(n=>{const b=el("button","btn",n,()=>send("groove",{groove:n}));b.dataset.g=n;g.append(b)})}
function bandUi(){
  const live=B.status==="live",b=$("bandBtn");b.classList.toggle("live",live);b.classList.toggle("wait",B.status==="connecting"||B.status==="reconnecting");
  const who={};B.players.forEach(p=>who[p.app]=(who[p.app]||0)+1);const list=Object.keys(who).map(k=>who[k]+" "+k.replace(/-/g," ")).join(", ");
  $("bandStatus").textContent=live?"Room "+B.sync.room+". Phones here: "+(list||"just you")+". "+(B.loop&&B.loop.playing?"Band is playing at "+tempoAt()+".":"Band is stopped."):B.status==="off"||B.status==="no room"?"Not in a room.":"Room "+B.sync.room+", "+B.status+".";
  const g=B.loop?(B.loop.pending||B.loop).groove:"";all("#grooves button").forEach(x=>x.classList.toggle("on",x.dataset.g===g));
  if(live&&B.loop){const t=(B.loop.pending||B.loop).tempo;$("tempo").value=t;$("tempoVal").textContent=t}
  else{$("tempo").value=O.bpm;$("tempoVal").textContent=O.bpm}
  if(A.ctx)A.tempo(bpmNow());
}
let tempoT;function tempo(v){v=clamp(Math.round(v),60,180);$("tempo").value=v;$("tempoVal").textContent=v;if(B.status==="live"){clearTimeout(tempoT);tempoT=setTimeout(()=>send("tempo",{tempo:v}),180)}else{O.bpm=v;save();if(A.ctx)A.tempo(v)}}

/* ---------- voicemail, one loop of the microphone on the beat ---------- */
let db=null;
const dbOpen=()=>new Promise((ok,no)=>{if(db)return ok(db);const r=indexedDB.open(PRE+"-voicemail",1);r.onupgradeneeded=()=>r.result.createObjectStore("m",{keyPath:"id"});r.onsuccess=()=>{db=r.result;ok(db)};r.onerror=()=>no(r.error)});
const store=(m,f)=>dbOpen().then(d=>new Promise((ok,no)=>{const r=f(d.transaction("m",m).objectStore("m"));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const mailRaw={};
function mailUi(){const m=$("mails");m.innerHTML="";Object.keys(mailRaw).forEach(id=>m.append(el("button","seen",id,()=>mailSheet(+id))))}
/* one message: bend the voice, chop it onto the keypad, let it sing, or send it to the band */
let chop=null,fillBox=0;
function mailSheet(id){
  wake();mailLoad();menu(false);if(!mailRaw[id])return;const now=O.voices[id]||"plain";
  pop("Mailbox "+id,box=>{
    const g=el("div","row2");KL.VOICES.forEach(([v,n])=>g.append(el("button","btn"+(v===now?" on":""),n,e=>{e.target.textContent="Bending";setVoice(id,v).then(()=>{if($("pop").classList.contains("open")&&$("popT").textContent==="Mailbox "+id)mailSheet(id)})})));box.append(g);
    const h=el("div","row2");h.append(el("button","btn","Play on line "+(sel+1),()=>{queue(sel,{bank:6,n:id,voice:O.voices[id]});closeAll()}),el("button","btn","Chop onto keypad",()=>chopOn(id)),
      el("button","btn"+(O.choir===id?" on":""),"Make it sing",()=>sing(id)),el("button","btn","Send to the band",()=>sendMail(id)));box.append(h);
    box.append(el("button","btn rec","Delete this message",()=>{store("readwrite",s=>s.delete(id)).catch(()=>{});delete mailRaw[id];delete KL.mail[id];delete O.voices[id];delete sent[id];if(chop&&chop.id===id)chop=null;if(O.choir===id){O.choir=KL.choirId=+Object.keys(mailRaw)[0]||0;if(O.choir)KL.study(O.choir)}save();
      Q=Q.filter(q=>!(q.v&&q.v.bank===6&&q.v.n===id));L.forEach((l,i)=>{if(l&&((l.bank===6&&l.n===id)||l.bank===7))queue(i,null)});linesUi();mailUi();closeAll()}));
  });
}
function setVoice(id,v){return KL.bend(id,v,O.key).then(()=>{O.voices[id]=v;save();L.concat(Q.map(q=>q.v)).forEach(l=>{if(l&&l.bank===6&&l.n===id){l.voice=v;if(l.def)l.def=KL.mailLoop(l)}});linesUi()})}
function sing(id){KL.study(id).then(()=>{O.choir=KL.choirId=id;save();bank(7);closeAll();L.forEach((l,i)=>{if(l&&l.bank===7)L[i]=load(bare(l))});dial(lastNum&&dialOf(lastNum)?lastNum:7);say("Your choir is ready. Dial any number.",3500)})}
function chopOn(id){
  if(guest)dumpCaller();
  KL.study(id).then(()=>{if(G)G=null;seq=null;seqUi();entry="";eq=null;if(!E.running)startEngine();
    let i=L.findIndex((l,k)=>l&&l.pat&&l.n===id);if(i<0){i=L.findIndex((l,k)=>!l&&!Q.some(q=>q.line===k));if(i<0)i=sel;Q=Q.filter(q=>q.line!==i);L[i]=load({bank:6,n:id,voice:O.voices[id],pat:Array.from({length:32},()=>[])});applyVol()}
    /* the whole message steps back so the pieces can be heard */
    L.forEach((l,k)=>{if(l&&l.bank===6&&!l.pat&&l.n===id&&k!==i)l.hold=true});Q=Q.filter(q=>!(q.v&&q.v.bank===6&&!q.v.pat&&q.v.n===id));
    sel=i;chop={id:id,line:i,up:0,past:[]};linesUi();closeAll();flashUntil=0;happy()});
}
function chopKey(k){
  const l=L[chop.line];if(k==="*"||!l||!l.pat){chop=null;say("Your beat stays on this line",2200);return}
  if(k==="#"){l.pat=l.pat.map(()=>[]);chop.past=[]}
  else if(k==="0"){const h=chop.past.pop();if(h)l.pat[h[0]]=l.pat[h[0]].filter(x=>x!==h[1])}
  else{
    const no=+k-1,rate=Math.pow(2,chop.up/12);A.slice(A.N.lines[chop.line],A.ctx.currentTime+.002,l.n,no,l.voice||"plain",rate,l.rev);stages(s=>s.hit("s",chop.line,heat));
    const p=posNow();if(!p)return;let s=Math.round(p.p*32),c=p.cycle;if(s>31){s=0;c++}if(l.rev)s=31-s;
    if(!l.pat[s].some(x=>x[0]===no&&x[1]===rate)){const h=[no,rate];l.pat[s].push(h);chop.past.push([s,h]);l.def=KL.mailLoop(l);const e=l.def.ev[s][l.def.ev[s].length-1];
      /* it already sounded under the finger, so the loop skips it this once if its step is still ahead */
      const from=E.cycle*32+E.step;if(c*32+(l.rev?31-s:s)>=from)e.skip=c;const q=l.rev?31-s:s;l.steps[q]=true}return}
  l.def=KL.mailLoop(l);l.steps=l.def.ev.map(e=>e.length>0);if(l.rev)l.steps.reverse();
}
/* messages travel as extra fields on the hello the room already passes along, so the server needed no change */
const sent={},parts={},got={};let gotN=0;
function sendMail(id,again){
  if(B.status!=="live"){if(!again)toast("Join a band room first");return}
  const m=sent[id]||(sent[id]={uid:Math.random().toString(36).slice(2,12),t:KL.packMail(mailRaw[id]),bpm:mailRaw[id].bpm,room:B.sync.room});if(again&&m.room!==B.sync.room)return;m.room=B.sync.room;
  const Z=40000,n=Math.ceil(m.t.length/Z);for(let i=0;i<n;i++)B.sync.send("hello",{mail:m.uid,part:i,of:n,bpm:m.bpm,voice:O.voices[id]||"plain",data:m.t.substr(i*Z,Z)});
  if(!again)toast("Sent to every Keyloop in the room");
}
B.sync.on("hello",m=>{
  if(!m.mail){setTimeout(()=>Object.keys(sent).forEach((id,i)=>{if(mailRaw[id])setTimeout(()=>sendMail(id,true),i*600)}),900);return}
  if(typeof m.mail!=="string"||m.mail.length>16||got[m.mail]||gotN>=20||!(m.of>=1&&m.of<=8)||!(m.part>=0&&m.part<m.of)||typeof m.data!=="string"||!(m.bpm>=40&&m.bpm<=220))return;
  const p=parts[m.mail]||(parts[m.mail]=[]);p[m.part]=m.data;for(let i=0;i<m.of;i++)if(!p[i])return;
  delete parts[m.mail];let d;try{d=KL.unpackMail(p.join(""))}catch(e){return}if(d.length<8000)return;got[m.mail]=1;gotN++;
  let id=1;while(mailRaw[id])id++;if(id>99)return;mailRaw[id]={id:id,rate:16000,bpm:m.bpm,data:d};store("readwrite",s=>s.put(mailRaw[id])).catch(()=>{});mailUi();
  if(A.ctx){mailLoad();if(KL.VOICES.some(v=>v[0]===m.voice))setVoice(id,m.voice)}toast("A bandmate left a message in mailbox "+id);stages(s=>s.burst(30));
});
function mailLoad(){Object.keys(mailRaw).forEach(id=>{if(KL.mail[id])return;const m=mailRaw[id],b=A.ctx.createBuffer(1,m.data.length,m.rate);b.getChannelData(0).set(m.data);KL.mail[id]={buf:b,bpm:m.bpm};KL.study(id);if(O.voices[id])KL.bend(id,O.voices[id],O.key)})}
let recBusy=false;
async function leaveMessage(want){
  if(recBusy)return;if(guest)dumpCaller();ringing=null;callUi();chop=null;let id=want>0&&!mailRaw[want]?want:1;while(mailRaw[id])id++;if(id>99){toast("All ninety nine mailboxes are full");return}
  if(!navigator.mediaDevices||!window.AudioWorkletNode){toast("This browser cannot record from the microphone");return}
  recBusy=true;wake();const btn=$("mailBtn");btn.textContent="Waiting for the microphone";let ms;
  try{ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:true}})}catch(e){recBusy=false;btn.textContent="Leave a message";toast("The microphone was not allowed");return}
  try{
    const c=A.ctx,url=URL.createObjectURL(new Blob(['registerProcessor("keyloop-tape",class extends AudioWorkletProcessor{process(i){if(i[0][0])this.port.postMessage([currentTime,i[0][0].slice()]);return true}})'],{type:"text/javascript"}));
    if(!A.tape){await c.audioWorklet.addModule(url);A.tape=true}URL.revokeObjectURL(url);
    if(!E.running)startEngine();const src=c.createMediaStreamSource(ms),w=new AudioWorkletNode(c,"keyloop-tape"),mute=c.createGain();mute.gain.value=0;src.connect(w);w.connect(mute);mute.connect(c.destination);
    let from=nextLoopAt();if(from-c.currentTime<1.2)from+=cycleDur();if(E.mode==="solo"&&E.cycle===0&&from<E.start+cycleDur()-.01)from=E.start+cycleDur();
    const dur=cycleDur(),bpm=bpmNow(),lag=(c.outputLatency||0)+(c.baseLatency||0)+.012,parts=[];
    w.port.onmessage=e=>parts.push(e.data);
    A.fire.duo(A.N.sfx,from-.32,1000,0,.22,.12);menu(false);$("pop").classList.remove("open");say("Leave your message after the beep",(from-c.currentTime)*1000);
    setTimeout(()=>say("Recording",dur*1000),Math.max(0,(from-c.currentTime)*1000));
    await new Promise(r=>setTimeout(r,(from-c.currentTime+dur+lag+.15)*1000));
    ms.getTracks().forEach(t=>t.stop());src.disconnect();w.disconnect();
    const data=new Float32Array(Math.round(dur*c.sampleRate)),z=from+lag;parts.forEach(p=>{let o=Math.round((p[0]-z)*c.sampleRate);for(let i=0;i<p[1].length;i++,o++)if(o>=0&&o<data.length)data[o]=p[1][i]});
    let pk=0;for(const v of data)pk=Math.max(pk,Math.abs(v));if(pk<.004){say("That message was silent. Try again.",3500);return}
    const k=.85/pk,f=Math.round(c.sampleRate*.006);for(let i=0;i<data.length;i++)data[i]*=k*Math.min(1,i/f,(data.length-i)/f);
    mailRaw[id]={id:id,rate:c.sampleRate,bpm:bpm,data:data};mailLoad();store("readwrite",s=>s.put(mailRaw[id])).catch(()=>toast("Saved for now, but this browser would not store it"));
    mailUi();delete O.voices[id];if(!KL.mail[O.choir]){O.choir=KL.choirId=id;save()}KL.study(id);queue(sel,{bank:6,n:id});say("Your message is mailbox "+id,3500);happy();mailSheet(id);
  }catch(e){toast("The recording did not work")}finally{ms.getTracks().forEach(t=>t.stop());recBusy=false;btn.textContent="Leave a message"}
}
store("readonly",s=>s.getAll()).then(l=>{l.forEach(m=>mailRaw[m.id]=m);mailUi();KL.choirId=O.choir;if(A.ctx)mailLoad()}).catch(()=>{});

/* ---------- record and share ---------- */
let rec=null;
function record(){
  if(rec){rec.stop();return}if(!window.MediaRecorder){toast("This browser cannot record");return}
  wake();if(!A.N.tap){A.N.tap=A.ctx.createMediaStreamDestination();A.N.out.connect(A.N.tap)}
  const type=["audio/webm;codecs=opus","audio/ogg;codecs=opus","audio/mp4"].find(t=>MediaRecorder.isTypeSupported(t)),bits=[];
  rec=new MediaRecorder(A.N.tap.stream,type?{mimeType:type}:{});rec.ondataavailable=e=>bits.push(e.data);
  rec.onstop=()=>{const t=rec.mimeType||"audio/webm";rec=null;$("recBtn").textContent="Record this performance";$("recBtn").classList.remove("rec");const a=el("a"),d=new Date(),p=n=>String(n).padStart(2,"0");a.href=URL.createObjectURL(new Blob(bits,{type:t}));a.download=PRE+"-v2-take-"+p(d.getMonth()+1)+p(d.getDate())+"-"+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+(/ogg/.test(t)?".ogg":/mp4/.test(t)?".m4a":".webm");document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);toast("Saved your take")};
  rec.start(1000);$("recBtn").textContent="Stop and save";$("recBtn").classList.add("rec");menu(false);toast("Recording everything you hear");
}
function share(){
  const lines=L.map(l=>l&&l.bank<6?bare(l):null);if(!lines.some(Boolean)){toast("Play something first");return}
  const h=btoa(JSON.stringify({b:bpmNow(),s:O.skin,l:lines,k:O.key,w:O.swing})).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),u=location.href.split("#")[0]+"#g="+h;
  const old=()=>{const t=el("textarea");t.value=u;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}t.remove();toast(ok?"Link copied":"Copying was blocked by the browser")};
  if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast("Link copied"),old);else old();
}
let gift=null;
(function(){const m=/#g=([\w-]+)/.exec(location.hash);if(!m)return;try{const d=JSON.parse(atob(m[1].replace(/-/g,"+").replace(/_/g,"/")));gift=(d.l||[]).slice(0,4).map(okLine);if(!gift.some(Boolean)){gift=null;return}O.bpm=clamp(Math.round(+d.b)||112,60,180);if(d.k>=0&&d.k<12)O.key=Math.round(d.k);O.swing=clamp(+d.w||0,0,60);if(Object.prototype.hasOwnProperty.call(KL.SKINS,d.s))O.skin=d.s;history.replaceState(null,"",location.pathname+location.search)}catch(e){gift=null}})();

/* ---------- build the page ---------- */
[["1",""],["2","ABC"],["3","DEF"],["4","GHI"],["5","JKL"],["6","MNO"],["7","PQRS"],["8","TUV"],["9","WXYZ"],["*","CLEAR"],["0","STOP"],["#","ENTER"]].forEach(([k,s])=>{
  const b=el("button","k",k);b.dataset.k=k;b.append(el("small","",s));let T=null;
  b.addEventListener("pointerdown",e=>{e.preventDefault();const first=entry===""&&!eq&&!G;key(k);clearTimeout(T);
    if(first&&/\d/.test(k))T=setTimeout(()=>{if(entry===k){clearTimeout(entryT);entry="";speedDial(k)}},600)});
  ["pointerup","pointercancel","pointerleave"].forEach(x=>b.addEventListener(x,()=>clearTimeout(T)));b.addEventListener("contextmenu",e=>e.preventDefault());$("pad").append(b)});
for(let i=0;i<10;i++){const b=el("b");const a=(i*30+15)*Math.PI/180;b.style.left=(47.5+Math.sin(a)*24)+"%";b.style.top=(47.5-Math.cos(a)*24)+"%";$("wheel").append(b)}
for(let i=0;i<8;i++)$("dots").append(el("span"));
for(let i=0;i<4;i++){const b=el("button","ln");b.style.setProperty("--c",KL.LINECOL[i]);b.append(el("i"),document.createTextNode("\u00b7\u00b7"),el("small"));b.setAttribute("aria-label","Line "+(i+1));let T,held=false;
  b.addEventListener("pointerdown",()=>{held=false;clearTimeout(T);T=setTimeout(()=>{held=true;lineSheet(i)},450)});["pointerup","pointercancel","pointerleave"].forEach(x=>b.addEventListener(x,()=>clearTimeout(T)));b.addEventListener("contextmenu",e=>e.preventDefault());
  b.addEventListener("click",()=>{if(held)return;if(sel===i&&L[i])L[i].hold=!L[i].hold;sel=i;linesUi()});lineEls.push(b);$("lines").append(b)}
[["+","plus"],["-","minus"],["*","times"],["/","divided by"],["=","equals"]].forEach(([o,n])=>{const b=el("button","op",SIGN[o]||"=");b.setAttribute("aria-label",n);b.addEventListener("pointerdown",e=>{e.preventDefault();op(o)});$("ops").append(b)});
A.PEDALS.forEach(([k,n])=>{const b=el("button","fx",n);b.dataset.fx=k;b.addEventListener("pointerdown",e=>{e.preventDefault();pedal(k);warm(.06);stages(s=>s.burst(8))});$("fxs").append(b)});
Object.keys(KL.SKINS).forEach(id=>{const b=el("button","skin");b.dataset.skin=id;const c=el("canvas");c.width=c.height=124;const x=c.getContext("2d");x.translate(62,66);x.scale(46,46);x.lineJoin="round";KL.GLYPH[id](x,{t:1,kick:.3,snare:0,lift:.4,wob:.05,spin:0,num:"42"});b.append(c,el("span","",KL.SKINS[id].name));b.addEventListener("click",()=>skin(id));$("skins").append(b)});
Object.keys(SEQ).forEach(id=>{const b=el("button","btn",SEQ[id][0],()=>{wake();seqGo(id)});b.dataset.seq=id;$("seqs").append(b)});
Object.keys(A.LINES).forEach(id=>{const o=el("option","",A.LINES[id].name);o.value=id;$("lineSel").append(o)});
["C","C sharp","D","E flat","E","F","F sharp","G","A flat","A","B flat","B"].forEach((n,i)=>{const o=el("option","","Key of "+n);o.value=i;$("keySel").append(o)});
$("lineSel").value=O.line;$("lineSel").addEventListener("change",e=>{O.line=e.target.value;save();wake();lineSound()});
$("keySel").value=O.key;$("keySel").addEventListener("change",e=>{O.key=+e.target.value;save();Object.keys(O.voices).forEach(i=>{if(O.voices[i]==="robot"&&KL.mail[i])KL.bend(i,"robot",O.key)})});
const bind=(id,k,fn)=>{const c=$(id);c.checked=!!O[k];c.addEventListener("change",()=>{O[k]=c.checked;save();if(fn)fn(c.checked)})};
bind("skinLine","skinLine");bind("seqStack","seqStack");bind("eqAll","eqAll");bind("metro","metro");bind("keyLock","keyLock");bind("callers","callers");bind("lineOpen","lineOpen",v=>{if(v)nextRing=E.cycle+1});$("takeBtn").addEventListener("click",takeCall);callersUi();bind("greetOn","greet");bind("sayNums","sayNums");bind("bandGroove","groove");bind("bandShare","share");bind("bandFx","followFx");
bind("calm","calm",v=>{KL.calm=v;document.body.classList.toggle("calm",v)});document.body.classList.toggle("calm",O.calm);
bind("shakeOn","shake");bind("tiltOn","tilt",v=>{if(!v&&A.ctx)A.finger(null)});
const slide=(id,k,fn)=>{const c=$(id),v=$(id+"Val");c.value=O[k];v.textContent=O[k];c.addEventListener("input",()=>{O[k]=+c.value;v.textContent=O[k];save();if(fn)fn()})};
slide("lineAmt","amt",()=>{wake();lineSound()});slide("swing","swing");slide("seqRate","seqRate");
$("tempo").value=O.bpm;$("tempoVal").textContent=O.bpm;$("tempo").addEventListener("input",e=>tempo(+e.target.value));
let taps=[];$("tapBtn").addEventListener("click",()=>{const n=performance.now();if(taps.length&&n-taps[taps.length-1]>1800)taps=[];taps.push(n);if(taps.length>6)taps.shift();if(taps.length>2)tempo(60000/((n-taps[0])/(taps.length-1)))});
$("wordBtn").addEventListener("click",()=>dialWord($("word").value));$("word").addEventListener("keydown",e=>{if(e.key==="Enter")dialWord($("word").value)});
all("[data-game]").forEach(b=>b.addEventListener("click",()=>{wake();game(b.dataset.game)}));
$("joinBtn").addEventListener("click",()=>{wake();const r=B.sync.setRoom($("room").value);if(!r)toast("Type a room code first");$("room").value=r});
$("room").value=B.sync.room;$("leaveBtn").addEventListener("click",()=>{B.sync.setRoom("");B.players=[];B.loop=null;modeCheck();bandUi()});
$("bandGo").addEventListener("click",()=>{if(B.status!=="live"){toast("Join a room first");return}wake();if(!E.running)startEngine();else{B.sync.send("beat");send("start")}});$("bandStop").addEventListener("click",()=>send("stop"));
$("mailBtn").addEventListener("click",()=>leaveMessage());$("speedClear").addEventListener("click",()=>{O.speed={};save();speedUi()});
$("recBtn").addEventListener("click",record);$("shareBtn").addEventListener("click",share);
$("showBtn").addEventListener("click",()=>{menu(false);$("show").classList.add("open");bigOn=true;big.size()});
$("showX").addEventListener("click",e=>{e.stopPropagation();$("show").classList.remove("open");bigOn=false});
$("callBtn").addEventListener("click",()=>{wake();if(gift&&!E.running){const g=gift;gift=null;startEngine();g.forEach((v,i)=>{if(v){if(v.bank===2)A.loadMouth();queue(i,v,true)}})}else call()});
$("endBtn").addEventListener("click",hangUp);$("dropBtn").addEventListener("click",()=>{wake();drop()});
$("burger").addEventListener("click",()=>menu(true));$("closeMenu").addEventListener("click",closeAll);$("shade").addEventListener("click",closeAll);$("popX").addEventListener("click",closeAll);
$("bandBtn").addEventListener("click",()=>{menu(true);$("bandBox").open=true;$("bandBox").scrollIntoView({block:"start"})});
$("bankBtn").addEventListener("click",()=>pop("Number books",box=>{const g=el("div","row2");KL.BANKS.forEach((b,i)=>{const x=el("button","btn bank"+(i===O.bank?" on":""),b.name,()=>{bank(i);closeAll()});x.append(el("small","",b.blurb));g.append(x)});box.append(g,el("button","btn rec","Leave a message",()=>{closeAll();leaveMessage()}));const ids=Object.keys(mailRaw);if(ids.length){box.append(el("p","note","Open a mailbox to bend it, chop it, sing it or send it."));const m=el("div","map");ids.forEach(i=>m.append(el("button","seen",i,()=>mailSheet(+i))));box.append(m)}}));
$("replay").addEventListener("click",()=>{const g=O.greet;O.greet=true;greet();O.greet=g});
/* drag on the screen to sweep the sound */
const scr=(node)=>{const mv=e=>{const r=node.getBoundingClientRect();finger={x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)};A.finger(finger.x,1-finger.y)};let on=false;
  node.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;wake();on=true;try{node.setPointerCapture(e.pointerId)}catch(x){}mv(e);warm(.05)});node.addEventListener("pointermove",e=>{if(on)mv(e)});["pointerup","pointercancel"].forEach(x=>node.addEventListener(x,()=>{if(!on)return;on=false;finger=null;A.finger(null)}))};
scr($("screen"));scr($("show"));
let shook=0,lastA=null;window.addEventListener("devicemotion",e=>{const a=e.accelerationIncludingGravity;if(!O.shake||!a||a.x===null||!E.running)return;if(lastA){const d=Math.abs(a.x-lastA.x)+Math.abs(a.y-lastA.y)+Math.abs(a.z-lastA.z);if(d>26&&performance.now()-shook>1100){shook=performance.now();fill()}}lastA={x:a.x,y:a.y,z:a.z}});
window.addEventListener("deviceorientation",e=>{if(!O.tilt||finger||!E.running||e.gamma===null)return;const x=clamp(.5+e.gamma/90,0,1);Math.abs(x-.5)<.09?A.finger(null):A.finger(x,.3)});
function onMidi(e){const s=e.data[0]&0xf0,d=e.data[1],v=e.data[2];if(s===0x90&&v>0){wake();if(d<=99)dial(d);else if(d-100<6)pedal(A.PEDALS[d-100][0])}if(s===0xb0&&d===1){wake();v<3?A.finger(null):A.finger(v/127,.4)}}
$("midiBtn").addEventListener("click",()=>{const m=t=>$("midiStatus").textContent=t;if(!navigator.requestMIDIAccess){m("This browser has no MIDI input. The keypad does the same job.");return}
  navigator.requestMIDIAccess().then(acc=>{const hook=()=>{const names=[];acc.inputs.forEach(i=>{i.onmidimessage=onMidi;names.push(i.name)});m(names.length?"Listening on "+names.join(", "):"MIDI ready. Plug in a controller.")};hook();acc.onstatechange=hook},()=>m("MIDI permission was refused."))});
document.addEventListener("keydown",e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.repeat||e.ctrlKey||e.metaKey)return;const k=e.key;
  if(/^[0-9]$/.test(k))key(k);else if(k==="+"||k==="-"||k==="/")op(k);else if(k==="x")op("*");else if(k==="=")op("=");else if(k==="*"||k==="Backspace")key("*");else if(k==="Escape")closeAll();else if(k==="#"||(k==="Enter"&&e.target.tagName!=="BUTTON"))key("#");else return;e.preventDefault()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&A.ctx&&A.ctx.state==="suspended"&&E.running)A.ctx.resume()});
const fit=()=>{if(guest)fitReq($("reqT").textContent);stage.size();if(bigOn)big.size();layRotary()};window.addEventListener("resize",fit);
skin(O.skin,true);$("bankBtn").textContent=KL.BANKS[O.bank].name;if(O.bank===2){const f=()=>{wake();A.loadMouth();removeEventListener("pointerdown",f)};addEventListener("pointerdown",f)}
speedUi();bestUi();linesUi();mapUi();bandUi();fit();
if(gift)say("Someone sent you a groove. Tap Call.",9e5);
if(B.sync.room)B.sync.connect();
/* messages stored on this phone need the audio engine before they can play */
addEventListener("pointerup",()=>{if(A.ctx)mailLoad()});
requestAnimationFrame(frame);
KL.debug={E:E,L:L,B:B,O:O,pedals:pedals,leaveMessage:leaveMessage,takeCall:takeCall,get guest(){return guest},get ringing(){return ringing},load:load,mailSheet:mailSheet,get chop(){return chop},get Q(){return Q},get G(){return G},get seq(){return seq},key:key,op:op,skin:skin,bank:bank};
})();
