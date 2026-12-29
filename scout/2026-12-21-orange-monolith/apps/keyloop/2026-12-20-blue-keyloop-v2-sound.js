/* BLUE PHONE EDIT: Keyloop v2 sound. Voices, loop banks, pedals and phone lines. */
(function(){
"use strict";
const KL=window.KL=window.KL||{};
const MOUTH="2026-12-20-blue-keyloop-v2-mouth/";
const mtof=m=>440*Math.pow(2,(m-69)/12);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let ctx=null,N={},noiseBuf=null;
const bufs={},revs={},raw={};
const A=KL.audio={get ctx(){return ctx},N:N,mtof:mtof};

/* same seeded dice as version one, so every original loop sounds the way it did */
function rng(seed){let a=(seed*2654435761)>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
KL.rng=rng;

/* ---------- buffers made once ---------- */
function make(len,fn){const sr=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(sr*len),sr),d=b.getChannelData(0);fn(d,sr);return b}
function buildBuffers(){
  noiseBuf=make(1,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  /* plucked string at midi 57 */
  bufs.pluck=make(1.1,(d,sr)=>{const p=Math.round(sr/220),r=new Float32Array(p);for(let i=0;i<p;i++)r[i]=Math.random()*2-1;
    let j=0;for(let i=0;i<d.length;i++){const k=(j+1)%p,v=(r[j]+r[k])*.4975;d[i]=r[j]*Math.min(1,(d.length-i)/2000);r[j]=v;j=k}});
  /* struck bell at midi 69 */
  bufs.bell=make(1.6,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr,e=Math.exp(-t*3.2);d[i]=.7*Math.sin(2*Math.PI*440*t+2.4*Math.exp(-t*7)*Math.sin(2*Math.PI*1540*t))*e*Math.min(1,(1.6-t)*20)}});
  bufs.clap=make(.25,(d,sr)=>{let lp=0;for(let i=0;i<d.length;i++){const t=i/sr;let e=0;[0,.011,.023].forEach(o=>{if(t>=o)e=Math.max(e,Math.exp(-(t-o)*(o>.02?22:160)))});const n=Math.random()*2-1;lp+=.35*(n-lp);d[i]=(n-lp)*e*.9}});
  bufs.crash=make(1.8,(d,sr)=>{let lp=0;for(let i=0;i<d.length;i++){const t=i/sr,n=Math.random()*2-1;lp+=.5*(n-lp);d[i]=(n-lp)*Math.exp(-t*2.6)*.8*Math.min(1,(1.8-t)*10)}});
  bufs.boom=make(1.6,(d,sr)=>{let ph=0,lp=0;for(let i=0;i<d.length;i++){const t=i/sr;ph+=2*Math.PI*(34+130*Math.exp(-t*16))/sr;lp+=.05*((Math.random()*2-1)-lp);d[i]=Math.tanh(1.8*(Math.sin(ph)*Math.exp(-t*2.4)+lp*2.5*Math.exp(-t*3)))*Math.min(1,(1.6-t)*10)*.9}});
  bufs.tick=make(.05,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=(Math.random()*.7+Math.sin(2*Math.PI*1900*t))*Math.exp(-t*190)*.6}});
  bufs.coin=make(.7,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr;d[i]=.33*(Math.sin(2*Math.PI*3100*t)+Math.sin(2*Math.PI*4730*t)*.7+Math.sin(2*Math.PI*6210*t)*.4)*Math.exp(-t*8)}});
  bufs.modem=make(1.2,(d,sr)=>{let ph=0;for(let i=0;i<d.length;i++){const t=i/sr,b=Math.floor(t*150);const bit=((b*2654435761)>>>0)%3;ph+=2*Math.PI*[1200,2200,1650][bit]/sr;d[i]=.45*Math.sin(ph)+(t>.6?(Math.random()-.5)*.5:0)}});
  bufs.bellring=make(1,(d,sr)=>{for(let i=0;i<d.length;i++){const t=i/sr,h=(t*22)%1;d[i]=.3*(Math.sin(2*Math.PI*1180*t)+Math.sin(2*Math.PI*1510*t)+.5*Math.sin(2*Math.PI*2950*t))*(.35+.65*Math.exp(-h*4))*Math.min(1,(1-t)*12)}});
}
A.loadMouth=function(){
  if(A.mouthReady)return A.mouthReady;
  A.mouthReady=Promise.all(MOUTHS.map(n=>fetch(MOUTH+n+".wav").then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))).then(b=>{bufs["m:"+n]=b}).catch(()=>{raw[n]="gone"})));
  return A.mouthReady;
};

/* ---------- signal chain ---------- */
const curve=k=>{const c=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;c[i]=Math.tanh(k*x)/Math.tanh(k)}return c};
function g(v){const n=ctx.createGain();n.gain.value=v;return n}
function f(type,freq,q){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=freq;n.Q.value=q||.7;return n}
function lfo(type,rate,depth,param){const o=ctx.createOscillator(),d=g(depth);o.type=type;o.frequency.value=rate;o.connect(d);d.connect(param);o.start();return {o:o,d:d}}
const set=(p,v,s)=>p.setTargetAtTime(v,ctx.currentTime,s||.03);
A.set=set;
A.init=function(given){
  if(ctx){if(ctx.state==="suspended"&&ctx.resume)ctx.resume();return ctx}
  ctx=given||new (window.AudioContext||window.webkitAudioContext)({latencyHint:"interactive"});
  buildBuffers();
  N.lines=[0,1,2,3].map(()=>g(.8));
  N.mix=g(1);N.fx=g(1);N.dry=g(1);
  N.lines.forEach(l=>l.connect(N.mix));
  N.build=f("highpass",10);N.mix.connect(N.build);N.build.connect(N.fx);
  /* wah */
  N.wahD=g(1);N.wahW=g(0);N.wahF=f("bandpass",900,3.5);N.wahL=lfo("sine",1.6,620,N.wahF.frequency);
  const w=g(1);N.fx.connect(N.wahD);N.fx.connect(N.wahF);N.wahF.connect(N.wahW);N.wahD.connect(w);N.wahW.connect(w);
  /* fuzz */
  N.fzD=g(1);N.fzW=g(0);const fi=g(1.6),fs=ctx.createWaveShaper(),ft=f("lowpass",4200);fs.curve=curve(9);fs.oversample="2x";
  const z=g(1);w.connect(N.fzD);w.connect(fi);fi.connect(fs);fs.connect(ft);ft.connect(N.fzW);N.fzD.connect(z);N.fzW.connect(z);
  /* chorus */
  N.chW=g(0);const c1=ctx.createDelay(.1),c2=ctx.createDelay(.1);c1.delayTime.value=.017;c2.delayTime.value=.026;lfo("sine",.7,.004,c1.delayTime);lfo("sine",.93,.005,c2.delayTime);
  const ch=g(1);z.connect(ch);z.connect(c1);z.connect(c2);c1.connect(N.chW);c2.connect(N.chW);N.chW.connect(ch);
  /* tremolo */
  N.tr=g(1);N.trL=lfo("sine",6,0,N.tr.gain);ch.connect(N.tr);
  const sum=g(1);N.tr.connect(sum);
  /* echo */
  N.ecS=g(0);N.ec=ctx.createDelay(2);N.ec.delayTime.value=.4;N.ecF=g(.42);const et=f("lowpass",2800);
  N.tr.connect(N.ecS);N.ecS.connect(N.ec);N.ec.connect(et);et.connect(N.ecF);N.ecF.connect(N.ec);et.connect(sum);
  /* room */
  N.rmS=g(0);const cv=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.7),ctx.sampleRate);
  for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)}
  cv.buffer=ir;N.tr.connect(N.rmS);N.rmS.connect(cv);cv.connect(sum);
  /* phone line, crossfaded with the clean sound */
  N.lnD=g(1);N.lnW=g(0);N.wob=ctx.createDelay(.1);N.wob.delayTime.value=.02;N.wobL=lfo("sine",.8,0,N.wob.delayTime);N.wobL2=lfo("sine",6.1,0,N.wob.delayTime);
  N.hp=f("highpass",20);N.hp2=f("highpass",20);N.lp=f("lowpass",20000);N.lp2=f("lowpass",20000);N.lnS=ctx.createWaveShaper();N.lnS.curve=curve(.5);N.drop=g(1);
  N.cmb=ctx.createDelay(.05);N.cmb.delayTime.value=.0045;N.cmbF=g(0);N.cmbS=g(0);
  sum.connect(N.lnD);sum.connect(N.wob);N.wob.connect(N.hp);N.hp.connect(N.hp2);N.hp2.connect(N.lp);N.lp.connect(N.lp2);N.lp2.connect(N.lnS);N.lnS.connect(N.drop);
  N.lnS.connect(N.cmbS);N.cmbS.connect(N.cmb);N.cmb.connect(N.cmbF);N.cmbF.connect(N.cmb);N.cmb.connect(N.drop);N.drop.connect(N.lnW);
  N.hiss=g(0);const hs=ctx.createBufferSource(),hf=f("bandpass",1700,.5);hs.buffer=noiseBuf;hs.loop=true;hs.connect(hf);hf.connect(N.hiss);N.hiss.connect(N.lnW);hs.start();
  /* finger pad on the screen */
  N.padL=f("lowpass",20000,.7);N.padH=f("highpass",10,.7);N.lnD.connect(N.padL);N.lnW.connect(N.padL);N.padL.connect(N.padH);
  N.sfx=g(.9);
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-10;comp.knee.value=8;comp.ratio.value=8;comp.attack.value=.004;comp.release.value=.16;
  N.out=g(.78);N.padH.connect(comp);N.sfx.connect(comp);comp.connect(N.out);
  N.an=ctx.createAnalyser();N.an.fftSize=512;N.out.connect(N.an);N.out.connect(ctx.destination);
  return ctx;
};
/* ---------- pedals, the same six that Stompbox Lab has ---------- */
A.PEDALS=[["wah","WAH"],["dist","FUZZ"],["chorus","CHORUS"],["trem","TREM"],["delay","ECHO"],["reverb","ROOM"]];
A.pedal=function(id,on){
  if(!ctx)return;
  if(id==="wah"){set(N.wahD.gain,on?.3:1);set(N.wahW.gain,on?1.9:0)}
  if(id==="dist"){set(N.fzD.gain,on?.35:1);set(N.fzW.gain,on?.42:0)}
  if(id==="chorus")set(N.chW.gain,on?.5:0);
  if(id==="trem"){set(N.tr.gain,on?.55:1);set(N.trL.d.gain,on?.45:0)}
  if(id==="delay")set(N.ecS.gain,on?.5:0);
  if(id==="reverb")set(N.rmS.gain,on?.32:0);
};
A.tempo=function(bpm){if(!ctx)return;set(N.ec.delayTime,Math.min(1.9,60/bpm*.75),.05);N.trL.o.frequency.value=bpm/60*4;N.wahL.o.frequency.value=bpm/60};
/* ---------- phone lines ---------- */
A.LINES={
  clean:{name:"Crystal clear"},
  landline:{name:"Old landline",hp:300,lp:3400,dr:2,hiss:.01},
  speaker:{name:"Speakerphone",hp:420,lp:5200,dr:3,comb:.35},
  badcell:{name:"Breaking up",hp:380,lp:3100,dr:3,drop:1,hiss:.006},
  far:{name:"Long distance",hp:350,lp:2600,dr:2,wob:.0012,hiss:.03,comb:.25},
  walkie:{name:"Walkie talkie",hp:650,lp:2500,dr:9,hiss:.03},
  can:{name:"Tin can and string",hp:260,lp:3600,dr:2,comb:.72},
  water:{name:"Dropped in the sink",hp:20,lp:620,dr:1,wob:.004},
  hold:{name:"Hold music",hp:200,lp:3900,dr:2,wob:.0022,flut:.0003},
  space:{name:"Moon relay",hp:300,lp:4200,dr:3,comb:.5,wob:.003,hiss:.012}
};
A.line=function(id,amount){
  if(!ctx)return;const L=A.LINES[id]||A.LINES.clean,wet=id==="clean"?0:amount;
  A.dropping=!!L.drop;A.lineWet=wet;
  set(N.lnD.gain,1-wet);set(N.lnW.gain,wet*1.15);
  set(N.hp.frequency,L.hp||20);set(N.hp2.frequency,L.hp||20);set(N.lp.frequency,L.lp||20000);set(N.lp2.frequency,L.lp||20000);
  N.lnS.curve=curve(L.dr||.5);set(N.hiss.gain,L.hiss||0);set(N.cmbS.gain,L.comb?.6:0);set(N.cmbF.gain,L.comb||0);
  set(N.wobL.d.gain,L.wob||0);set(N.wobL2.d.gain,L.flut||0);
};
A.finger=function(x,y){
  if(!ctx)return;
  if(x===null){set(N.padL.frequency,20000,.06);set(N.padH.frequency,10,.06);set(N.padL.Q,.7);set(N.padH.Q,.7);return}
  const q=.7+y*9;
  if(x<.5){set(N.padL.frequency,180*Math.pow(90,x*2),.02);set(N.padH.frequency,10,.02)}
  else{set(N.padH.frequency,20*Math.pow(180,(x-.5)*2),.02);set(N.padL.frequency,20000,.02)}
  set(N.padL.Q,q,.02);set(N.padH.Q,q*.6,.02);
};

/* ---------- one shots ---------- */
function env(n,t,a,peak,dec){n.gain.setValueAtTime(.0001,t);n.gain.exponentialRampToValueAtTime(Math.max(peak,.0002),t+a);n.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function tone(d,t,fr,type,v,dec,cut){
  const o=ctx.createOscillator(),n=ctx.createGain();o.type=type;o.frequency.setValueAtTime(fr,t);let s=o;
  if(cut){const fl=f("lowpass",cut,6);o.connect(fl);s=fl}
  env(n,t,.004,v,dec);s.connect(n);n.connect(d);o.start(t);o.stop(t+dec+.06);
}
function kick(d,t,v){const o=ctx.createOscillator(),n=ctx.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);env(n,t,.003,v,.22);o.connect(n);n.connect(d);o.start(t);o.stop(t+.3)}
function noise(d,t,hp,v,dec,type){const s=ctx.createBufferSource(),fl=f(type||"highpass",hp),n=ctx.createGain();s.buffer=noiseBuf;env(n,t,.002,v,dec);s.connect(fl);fl.connect(n);n.connect(d);s.start(t,Math.random()*.5);s.stop(t+dec+.06)}
function samp(d,t,b,v,rate,dur){
  if(!b)return;const s=ctx.createBufferSource(),n=g(v);s.buffer=b;s.playbackRate.value=rate||1;s.connect(n);n.connect(d);s.start(t);
  if(dur){n.gain.setValueAtTime(v,t+dur);n.gain.linearRampToValueAtTime(0,t+dur+.02);s.stop(t+dur+.03)}
  return s;
}
function duo(d,t,a,b,dur,v){[a,b].forEach(x=>{if(!x)return;const o=ctx.createOscillator(),n=ctx.createGain();o.frequency.value=x;n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(v,t+.004);n.gain.setValueAtTime(v,t+dur);n.gain.linearRampToValueAtTime(0,t+dur+.012);o.connect(n);n.connect(d);o.start(t);o.stop(t+dur+.02)})}
function low808(d,t,m,dur,v){const o=ctx.createOscillator(),n=ctx.createGain(),fr=mtof(m);o.frequency.setValueAtTime(fr*3,t);o.frequency.exponentialRampToValueAtTime(fr,t+.05);env(n,t,.004,v,dur);const s=ctx.createWaveShaper();s.curve=A.c808||(A.c808=curve(2.2));o.connect(s);s.connect(n);n.connect(d);o.start(t);o.stop(t+dur+.06)}
function pad(d,t,m,dur,v){const n=ctx.createGain(),fl=f("lowpass",1500,.8);n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(v,t+Math.min(.25,dur/3));n.gain.setTargetAtTime(0,t+dur,.12);[-8,8].forEach(c=>{const o=ctx.createOscillator();o.type="sawtooth";o.frequency.value=mtof(m);o.detune.value=c;o.connect(fl);o.start(t);o.stop(t+dur+.7)});fl.connect(n);n.connect(d)}
function acid(d,t,m,dur,v,open){const o=ctx.createOscillator(),fl=f("lowpass",300,11),n=ctx.createGain(),fr=mtof(m);o.type="sawtooth";o.frequency.value=fr;fl.frequency.setValueAtTime(400+open*2600,t);fl.frequency.exponentialRampToValueAtTime(260,t+dur+.05);env(n,t,.004,v,dur);o.connect(fl);fl.connect(n);n.connect(d);o.start(t);o.stop(t+dur+.06)}
A.fire={tone:tone,kick:kick,noise:noise,samp:samp,duo:duo,low808:low808};
A.buf=n=>bufs[n];
function backwards(name,b){if(!b)return b;if(!revs[name]||revs[name].src!==b){const r=ctx.createBuffer(1,b.length,b.sampleRate);const d=r.getChannelData(0),s=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=s[s.length-1-i];revs[name]={src:b,b:r}}return revs[name].b}

/* one cut out of a message, with soft edges */
function piece(d,t,b,at,len,v,rate){const s=ctx.createBufferSource(),n=g(0),dur=len/rate;s.buffer=b;s.playbackRate.value=rate;n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(v,t+.005);n.gain.setValueAtTime(v,t+Math.max(.006,dur-.03));n.gain.linearRampToValueAtTime(0,t+dur);s.connect(n);n.connect(d);s.start(t,Math.max(0,at));s.stop(t+dur+.01)}
A.slice=function(d,t,id,no,voice,rate,back){const m=KL.mail[id],b=KL.mailBuf(id,voice);if(!b||!m.cuts)return;const c=m.cuts[no];piece(d,t,back?backwards("v"+id+voice,b):b,back?b.duration-c[0]-c[1]:c[0],c[1],1,rate)};
/* Plays one event. semis moves pitched voices, back swaps recordings for backwards ones. */
A.play=function(e,t,d,semis,back,bpm){
  const x=Math.pow(2,semis/12),B=n=>back?backwards(n,bufs[n]):bufs[n];
  switch(e[0]){
    case "k":kick(d,t,e[1]);break;
    case "s":noise(d,t,1200,e[1],.16);tone(d,t,190,"triangle",e[1]*.5,.08);break;
    case "h":noise(d,t,7000,e[1],e[2]?.18:.04);break;
    case "b":tone(d,t,e[1]*x,"sawtooth",.28,e[2],e[3]);break;
    case "l":tone(d,t,e[1]*x,e[2],e[3],e[4]);break;
    case "c":samp(d,t,B("clap"),e[1]);break;
    case "r":samp(d,t,bufs.tick,e[1]);break;
    case "p":samp(d,t,B("pluck"),e[2],mtof(e[1]+semis)/220,.9);break;
    case "g":samp(d,t,B("bell"),e[2],mtof(e[1]+semis)/440,1.1);break;
    case "8":low808(d,t,e[1]+semis,e[2],e[3]);break;
    case "d":pad(d,t,e[1]+semis,e[2]*60/bpm,e[3]);break;
    case "x":acid(d,t,e[1]+semis,e[2],e[3],e[4]);break;
    case "t":duo(d,t,e[1],e[2],e[3]*60/bpm,e[4]);break;
    case "n":samp(d,t,B(e[1]),e[2],e[3]||1,e[4]?e[4]*60/bpm:0);break;
    case "w":samp(d,t,B("m:"+e[1]),e[2],(e[3]||1)*(e[4]?x:1));break;
    case "v":{const m=KL.mail[e[1]],b=KL.mailBuf(e[1],e[2]);if(b)samp(d,t,back?backwards("v"+e[1]+e[2],b):b,.95,bpm/m.bpm)}break;
    case "z":A.slice(d,t,e[1],e[2],e[3],e[4],back);break;
    case "y":{const m=KL.mail[e[1]];if(!m||!m.hz)break;const rate=mtof(e[2]+semis)/m.hz;piece(d,t,m.buf,m.at,Math.min(e[4]*rate,.6),e[3],rate)}break;
  }
};

/* ---------- loop banks, ninety nine numbers each ---------- */
const FAM=["Drum kit","Bass line","Arpeggio","Chord stab","Bleeps","Drums and bass","Bass and arp","Full groove","Half time","Glitch"];
const PENT=[0,3,5,7,10];
const deg=i=>PENT[((i%5)+5)%5]+12*Math.floor(i/5);
const blank=()=>Array.from({length:32},()=>[]);
const LAYERS={drums:[0,5,7,8,9],bass:[1,5,6,7,8],arp:[2,6,7],chord:[3,7],bleep:[4,9]};
const S=(ev,str,mk)=>{for(let i=0;i<32;i++){const c=str[i%str.length];if(c!=="."&&c!==" ")ev[i].push(mk(c==="x"?1:c==="o"?.5:.3,i))}};

function classic(n){
  const r=rng(n*97+13),fam=Math.floor(n/10),root=36+((n*5)%12),pick=a=>a[Math.floor(r()*a.length)];
  const L={name:FAM[fam],root:root,ev:blank()},has=k=>LAYERS[k].includes(fam);
  if(has("drums")){const half=fam===8;for(let i=0;i<32;i++){
    if(half){if(i%16===0||(i%2===0&&r()<.12))L.ev[i].push(["k",1]);if(i%16===8)L.ev[i].push(["s",.55])}
    else{if(i%8===0||(i%4===0&&r()<.35)||(i%2===0&&r()<.1))L.ev[i].push(["k",1]);if(i%8===4)L.ev[i].push(["s",.5]);else if(r()<.06)L.ev[i].push(["s",.2])}
    if(fam===9){if(r()<.3)L.ev[i].push(["h",.2,r()<.3])}
    else if(i%2===0||r()<.3)L.ev[i].push(["h",i%4===2?.2:.1,i%8===6&&r()<.4]);
  }}
  if(has("bass"))for(let i=0;i<32;i++)if(i%4===0||r()<.28){const dg=pick(PENT)+(r()<.2?12:0);L.ev[i].push(["b",mtof(root+dg),.18+r()*.2,300+r()*900])}
  if(has("arp")){const rate=pick([1,2,2,4]),type=pick(["square","sawtooth","triangle"]),seq=[],len=4+Math.floor(r()*4);for(let j=0;j<len;j++)seq.push(pick(PENT)+12*Math.floor(r()*2));let k=0;for(let i=0;i<32;i+=rate){L.ev[i].push(["l",mtof(root+24+seq[k%seq.length]),type,.07,.12]);k++}}
  if(has("chord"))for(let bar=0;bar<2;bar++){const off=pick([0,5,7,3]),hits=new Set([0]);[6,10,12].forEach(h=>{if(r()<.6)hits.add(h)});hits.forEach(h=>{const i=bar*16+h;[0,3,7].forEach(q=>L.ev[i].push(["l",mtof(root+24+off+q),"triangle",.06,.35]))})}
  if(has("bleep"))for(let i=0;i<32;i++)if(r()<(fam===9?.35:.22))L.ev[i].push(["l",mtof(root+36+pick(PENT)),fam===9?"sawtooth":"sine",.06,.05+r()*.1]);
  /* the loops with no drums were very quiet next to the others */
  const up={2:2.4,3:2,4:2.8}[fam];if(up)L.ev.forEach(l=>l.forEach(e=>{e[3]*=up}));
  return L;
}
/* kick, snare, clap, hat, open hat, rim, then what plays the low, middle and top parts */
const G=[
  ["Boogie",  "x...x...x...x...","","....x.......x...","x.x.x.x.x.x.x.x.","..x...x...x...x.","", "oct","stab","p"],
  ["House",   "x...x...x...x...","","....x.......x...","o.o.o.o.o.o.o.o.","..x...x...x...x.","", "off","stab","g"],
  ["Jungle",  "x.........x.....x.x.......x.....","....x..o.o..x..o....x..o.o....x.","","xoxoxoxoxoxoxoxo","","", "808","pad","l"],
  ["Trap",    "x.....x...x.....x..x......x.....","","........x.......","x.x.x.xxx.x.xoxoxoxox.x.x.xxxxxx","","", "808","","g"],
  ["Dub",     "........x.......","........x.......","","..x...x...x...x.","","x..x..x.", "low","skank","l"],
  ["Electro", "x.....x...x.....","....x.......x...","","x.xxx.xxx.xxx.xx","......x.........","", "acid","","l"],
  ["Bossa",   "x..xx..xx..xx..x","","","oooooooooooooooo","","x..x..x...x.x...", "low","","p"],
  ["Acid",    "x...x...x...x...","","....x.......x...","..x...x...x...x.","","", "acid","",""],
  ["Marching","x.......x.......","x.xxx.xxx.xxxxxxx.xxx.xxx.x.x.x.","","","","x...x...", "oct","","g"],
  ["Slow jam","x......x..x.....","....x.......x...","","x.x.x.x.x.x.x.x.","","", "808","pad","p"],
  ["Carnival","x..x..x.x..x..x.","","...x..x....x..x.","xoxoxoxoxoxoxoxo","","x.xx.x.x", "oct","stab","p"],
  ["Orbit",   "x...............","","","","","....x..x..x.....", "low","pad","g"]
];
function groove(n){
  const gi=Math.floor(n/9)%12,q=G[gi],r=rng(n*733+5),pick=a=>a[Math.floor(r()*a.length)],root=36+((n*7)%12),ev=blank();
  S(ev,q[1],v=>["k",v]);S(ev,q[2],v=>["s",v*.5]);S(ev,q[3],v=>["c",v*.6]);S(ev,q[4],v=>["h",v*.17,false]);S(ev,q[5],v=>["h",v*.17,true]);S(ev,q[6],v=>["r",v*.5]);
  const prog=pick([[0,0],[0,-4],[0,5],[0,3],[0,-2],[0,7]]),at=i=>root+prog[i>>4];
  for(let i=0;i<32;i++){
    const m=at(i);
    if(q[7]==="oct"&&i%2===0)ev[i].push(["b",mtof(m+(i%4?12:0)),.16,500+r()*500]);
    if(q[7]==="off"&&i%4===2)ev[i].push(["b",mtof(m+pick([0,0,12,7])),.2,700]);
    if(q[7]==="808"&&(i%16===0||(i%2===0&&r()<.16)))ev[i].push(["8",m-(m>41?12:0)+pick([0,0,0,3,7]),.5,.75]);
    if(q[7]==="low"&&(i%8===0||(i%2===0&&r()<.2)))ev[i].push(["8",m-(m>43?12:0)+pick([0,0,7,10]),.34,.62]);
    if(q[7]==="acid"&&r()<.72)ev[i].push(["x",m+pick([0,0,0,12,3,10,7]),.13,.2,r()]);
    if(q[8]==="stab"&&(i%16===3||i%16===6||(i%16===11&&r()<.7)))[0,3,7,10].forEach(o=>ev[i].push(["l",mtof(m+24+o),"sawtooth",.028,.16]));
    if(q[8]==="skank"&&i%4===2)[0,3,7].forEach(o=>ev[i].push(["l",mtof(m+24+o),"square",.04,.09]));
    if(q[8]==="pad"&&i%16===0)[0,3,7,10].forEach(o=>ev[i].push(["d",m+24+o,3.7,.03]));
  }
  if(q[9]){const mel=[];for(let i=0;i<8;i++)mel.push(r()<.7?deg(Math.floor(r()*8)):null);
    for(let i=0;i<32;i+=2){const o=mel[(i>>1)%8];if(o===null||(i>=16&&i%8===6))continue;const m=root+24+o;ev[i].push(q[9]==="p"?["p",m,.42]:q[9]==="g"?["g",m+12,.2]:["l",mtof(m),"triangle",.09,.2])}}
  return {name:q[0],root:root,ev:ev};
}
const MOUTHS=["bass1","bass2","bass3","bass4","clap","crash1","crash2","crash3","explosion","fart","hehe","hihat1","hihat2","kick1","kick2","kick3","laser1","laser2","laser3","laser4","ohyeah","onetwothree","peacock","scratch1","scratch2","scratch3","scratch4","shamone","snap","snare1","snare2","snare3","snare4","snare5","snare6","swish","tom1","tom2","tom3","trumpet1","trumpet2","trumpet3","trumpet4","uhuh","winddown"];
function mouth(n){
  const r=rng(n*389+7),pick=a=>a[Math.floor(r()*a.length)],fam=Math.floor(n/11),ev=blank();
  const K=pick(["kick1","kick2","kick3"]),D=pick(["snare1","snare2","snare3","snare4","snare5","snare6","clap"]),H="hihat1";
  const names=["Boots and cats","Mouth bass","Lip horns","Scratch hands","Ray gun","Tom tongue","Whole crew","Party line","Farm call","Nonsense"];
  const kp=pick(["x.......x.x.....","x..x......x.....","x...x...x...x...","x.x.......x..x..","x......x..x....."]);
  S(ev,kp,()=>["w",K,.9]);S(ev,"....x.......x...",()=>["w",D,.75]);
  S(ev,pick(["..x...x...x...x.","x.x.x.x.x.x.x.x.","..x..x..x.x..x.."]),v=>["w",H,.5]);
  const put=(list,chance,v,tuned)=>{for(let i=0;i<32;i+=2)if(r()<chance)ev[i].push(["w",pick(list),v,tuned?Math.pow(2,pick(PENT)/12):1,tuned])};
  if([1,6].includes(fam))put(["bass"+(1+n%4)],.28,.7,1);
  if([2,6].includes(fam))put(["trumpet1","trumpet2","trumpet3"],.24,.5,1);
  if([3,6].includes(fam))put(["scratch1","scratch2","scratch3","scratch4"],.2,.6);
  if(fam===4)put(["laser1","laser2","laser3","laser4"],.2,.5);
  if(fam===5)put(["tom1","tom2","tom3"],.4,.65);
  if(fam===7){ev[pick([0,16])].push(["w",pick(["ohyeah","shamone","uhuh","onetwothree"]),.7]);ev[28].push(["w",pick(["uhuh","hehe"]),.6])}
  if(fam===8){ev[pick([8,16,24])].push(["w","peacock",.55]);ev[pick([6,14,22])].push(["w","fart",.6]);ev[30].push(["w","hehe",.5])}
  if(fam===9)put(["fart","snap","swish","laser4","scratch1","tom3","hehe"],.25,.5,1);
  return {name:names[fam],root:36,ev:ev,mouth:true};
}
const TT={"1":[697,1209],"2":[697,1336],"3":[697,1477],"4":[770,1209],"5":[770,1336],"6":[770,1477],"7":[852,1209],"8":[852,1336],"9":[852,1477],"*":[941,1209],"0":[941,1336],"#":[941,1477]};
A.TT=TT;
/* a tone that climbs for ever and never gets any higher */
A.endless=function(t){
  if(!bufs.endless)bufs.endless=make(3.6,(d,sr)=>{const ph=new Float64Array(8);for(let i=0;i<d.length;i++){const u=i/d.length;let v=0;for(let k=0;k<8;k++){const o=(k+u*2)%8,fr=55*Math.pow(2,o);ph[k]+=2*Math.PI*fr/sr;v+=Math.sin(ph[k])*Math.exp(-Math.pow((o-3.4)/1.5,2))}d[i]=v*.24*Math.min(1,u*12,(1-u)*4)}});
  samp(N.sfx,t,bufs.endless,.5);
};
/* mumbling for phones that have no voice installed */
A.mumble=function(t,words,pitch){
  for(let i=0;i<words;i++){const o=ctx.createOscillator(),n=ctx.createGain(),a=f("bandpass",350+Math.random()*500,5),b=f("bandpass",1100+Math.random()*1300,7),at=t+i*.17,fr=95+pitch*85;o.type="sawtooth";o.frequency.setValueAtTime(fr*(.9+Math.random()*.3),at);o.frequency.linearRampToValueAtTime(fr*(.85+Math.random()*.3),at+.14);
    n.gain.setValueAtTime(0,at);n.gain.linearRampToValueAtTime(.5,at+.03);n.gain.linearRampToValueAtTime(0,at+.15);o.connect(a);o.connect(b);a.connect(n);b.connect(n);n.connect(N.sfx);o.start(at);o.stop(at+.16)}
  return words*.17;
};
A.duck=on=>{if(ctx)set(N.mix.gain,on?.3:1,on?.08:.25)};
function board(n){
  const r=rng(n*577+3),pick=a=>a[Math.floor(r()*a.length)],fam=Math.floor(n/11),ev=blank(),dig=String(n*7919+1234567).split("");
  const names=["Touch tones","Dial tone chop","Busy signal","Bell ringer","Modem scream","Coin slot","Rotary clicks","Off the hook","Bad number","Night operator"];
  const beat=()=>{S(ev,pick(["x...x...x...x...","x.....x...x.....","x..x..x.x..x...."]),()=>["k",.95]);S(ev,"....x.......x...",()=>["r",.8]);S(ev,"..x...x...x...x.",()=>["r",.35])};
  beat();
  if(fam===0)for(let i=0;i<32;i++)if(i%2===0||r()<.15){const q=TT[dig[(i>>1)%dig.length]];ev[i].push(["t",q[0],q[1],.16,.07])}
  if(fam===1){const p=pick(["xx.xx.xx.x.xx.x.","x.x.x.x.x.x.x.x.","xxx.xxx.xxx.x.x."]);S(ev,p,()=>["t",350,440,.2,.09])}
  if(fam===2)S(ev,pick(["x...x...x...x...","x.x...x.x.x...x.","x..x..x..x..x.x."]),()=>["t",480,620,.4,.09]);
  if(fam===3){S(ev,pick(["x...............","x.......x......."]),()=>["n","bellring",.5,pick([1,1,.75,1.5]),1.6]);S(ev,"............x.x.",()=>["n","bellring",.35,1,.3])}
  if(fam===4)for(let i=0;i<32;i+=4)if(r()<.7)ev[i].push(["n","modem",.24,pick([.5,1,1,1.5,2]),pick([.25,.5,.9])]);
  if(fam===5)for(let i=0;i<32;i+=2)if(r()<.45)ev[i].push(["n","coin",.38,Math.pow(2,pick(PENT)/12)]);
  if(fam===6){let i=0;dig.slice(0,6).forEach(x=>{for(let k=0;k<(+x||10)&&i<32;k++,i++)ev[i].push(["r",.9]);i+=2})}
  if(fam===7)S(ev,"x.x.x.x.",(v,i)=>["t",1400,i%4?2060:2450,.12,.045]);
  if(fam===8)[950,1400,1800].forEach((q,k)=>{ev[k*2].push(["t",q,0,.45,.12]);if(n%2)ev[16+k*2].push(["t",[950,1400,1800][2-k],0,.45,.12])});
  if(fam===9)for(let i=0;i<32;i+=2)if(r()<.5){const q=pick([350,440,480,620,697,770,852,941]);ev[i].push(["t",q,q*1.5,.2,.07])}
  return {name:names[fam],root:36,ev:ev,fixed:true};
}
/* Spreads k hits as evenly as they go over n steps. */
const euclid=(k,n)=>Array.from({length:n},(_,i)=>k>0&&(i*k)%n<k);
KL.euclid=euclid;
function spread(n){
  const a=Math.floor(n/10),b=n%10,ev=blank(),root=36+((n*5)%12),r=rng(n*41+9),A1=euclid(a,16),B1=euclid(b,16);let m=0;
  for(let i=0;i<32;i++){
    if(A1[i%16]){ev[i].push(["k",.95]);ev[i].push(["8",root-(root>42?12:0)+(i%16?PENT[(a+i)%5]:0),.26,.4])}
    if(B1[i%16]){ev[i].push(["p",root+24+deg((m*b+a)%9),.5]);m++}
    if((a+b)%2?i%8===4:i%16===12)ev[i].push(["c",.5]);
    if(i%2===0)ev[i].push(["h",i%4?.14:.08,false]);
  }
  return {name:a+" and "+b+" over sixteen",root:root,ev:ev};
}
const isPrime=n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true};
const isSq=n=>n>=0&&Number.isInteger(Math.sqrt(n));
/* The times table of the number, walked round a twelve hour clock, becomes the tune. */
function table(n){
  const ev=blank(),root=36+((n*7)%12),pr=isPrime(n),sq=isSq(n);
  for(let i=0;i<32;i++){
    const step=(i*n)%12,on=n%2?(i%2===0||(i+n)%5===0):(i%2===0);if(!on)continue;const m=root+24+deg(step);
    if(pr)ev[i].push(["g",m+(m<72?12:0),.24]);else if(sq){if(i%4===0)[0,3,7].forEach(o=>ev[i].push(["l",mtof(m-(m%12)+(root%12)+o+(step>5?5:0)),"triangle",.07,.4]));else ev[i].push(["p",m,.35])}
    else if(n%2)ev[i].push(["x",m-12,.12,.16,step/12]);else ev[i].push(["p",m,.5]);
    if(i%8===0)ev[i].push(["8",root-(root>42?12:0)+PENT[((i>>3)*n)%5],.4,.5]);
  }
  return {name:"Times table",root:root,ev:ev};
}
KL.mailLoop=function(v){const ev=blank(),vo=v.voice||"plain";if(v.pat)v.pat.forEach((p,i)=>(p||[]).forEach(h=>ev[i%32].push(["z",v.n,h[0],vo,h[1]])));else ev[0].push(["v",v.n,vo]);
  return {name:v.pat?"Chopped up":vo==="plain"?"Your message":(KL.VOICES.find(x=>x[0]===vo)||["","Your message"])[1],root:36,ev:ev,fixed:true,n:v.n,bank:6}};
const mail=n=>KL.mailLoop({n:n});
/* the times table tune of the number, sung by the chosen message */
function choir(n){
  const ev=blank(),root=36+((n*7)%12),id=KL.choirId,m=KL.mail[id],lift=m&&m.hz?Math.round((69+12*Math.log2(m.hz/440)-70)/12)*12:0;
  for(let i=0;i<32;i++){const step=(i*n)%12;if(n%2?(i%2===0||(i+n)%7===0):i%2===0)ev[i].push(["y",id,root+24+deg(step)+lift,i%4?.62:.85,n%3?.2:.34]);
    if(i%16===0)[0,7].forEach(o=>ev[i].push(["y",id,root+24+o+lift,.4,.6]));
    if(i%8===0)ev[i].push(["8",root-(root>42?12:0)+PENT[((i>>3)*n)%5],.4,.5]);if(i%8===4)ev[i].push(["w","snap",.6])}
  return {name:"You, singing",root:root,ev:ev};
}
KL.BANKS=[
  {id:"classic",name:"Main line",blurb:"The original ninety nine loops",make:classic,gain:1},
  {id:"groove",name:"Party line",blurb:"Twelve styles, full production",make:groove,gain:.85},
  {id:"mouth",name:"Loud mouth",blurb:"Recorded beatbox voices",make:mouth,gain:.95},
  {id:"board",name:"Switchboard",blurb:"Real phone noises as beats",make:board,gain:.95},
  {id:"spread",name:"Even split",blurb:"First digit kicks, second digit plucks",make:spread,gain:.85},
  {id:"table",name:"Times tables",blurb:"The number writes its own tune",make:table,gain:.95},
  {id:"mail",name:"Voicemail",blurb:"Loops you recorded yourself",make:mail,gain:1},
  {id:"choir",name:"Your choir",blurb:"Your voice sings the number",make:choir,gain:.9}
];
const cache={};
KL.loop=function(bank,n){if(bank===6)return mail(n);if(bank===7)return Object.assign(choir(n),{n:n,bank:7});const k=bank+":"+n;return cache[k]||(cache[k]=Object.assign(KL.BANKS[bank].make(n),{n:n,bank:bank}))};
KL.isPrime=isPrime;KL.isSq=isSq;
})();
