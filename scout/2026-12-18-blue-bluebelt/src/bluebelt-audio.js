/* BLUE PHONE EDIT: all sound is made on the spot, no audio files. */
const BBAudio=(()=>{
let ac=null,master,mus,sfx,noise,timer=null,nextT=0,stepN=0,world=0,on={sound:true,music:true},paused=true,quiet=false;
function init(){if(ac)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}
master=ac.createGain();master.gain.value=quiet?0:.55;const c=ac.createDynamicsCompressor();master.connect(c);c.connect(ac.destination);
mus=ac.createGain();mus.gain.value=on.music?.34:0;mus.connect(master);sfx=ac.createGain();sfx.gain.value=on.sound?1:0;sfx.connect(master);
noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
timer=setInterval(sched,90)}
function wake(){init();if(ac&&ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{})}
function tone(out,type,f0,f1,t,len,vol){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.03)}
function hiss(out,f,t,len,vol,q){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q||1;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random()*.2,len+.02)}
/* a small cartoon "ow": one buzzy voice through two moving vowel filters */
function ow(t,pitch){const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(pitch*1.25,t);o.frequency.exponentialRampToValueAtTime(pitch*.62,t+.32);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.5,t+.02);g.gain.setValueAtTime(.5,t+.14);g.gain.exponentialRampToValueAtTime(.001,t+.34);
[[850,420],[1250,780]].forEach(([a,b])=>{const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=7;f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+.28);o.connect(f);f.connect(g)});g.connect(sfx);o.start(t);o.stop(t+.36)}
const S={jump:t=>tone(sfx,'triangle',300,560,t,.13,.22),walljump:t=>{tone(sfx,'triangle',380,700,t,.12,.22);hiss(sfx,900,t,.06,.15)},land:t=>hiss(sfx,260,t,.08,.3),
gold:(t,n)=>{const k=Math.pow(2,Math.min(12,(n||0)*2)/12);tone(sfx,'square',988*k,988*k,t,.07,.08);tone(sfx,'square',1319*k,1319*k,t+.06,.16,.08)},
switch:t=>{[392,523,659].forEach((f,i)=>tone(sfx,'triangle',f,f,t+i*.08,.18,.25))},
spotted:t=>{tone(sfx,'square',1400,1400,t,.05,.07);tone(sfx,'square',1400,1400,t+.09,.05,.07)},
shoot:t=>{tone(sfx,'sawtooth',700,120,t,.13,.16);hiss(sfx,1800,t,.07,.16)},ping:t=>hiss(sfx,3200,t,.04,.07,4),
spring:t=>{tone(sfx,'sine',160,760,t,.2,.4);tone(sfx,'sine',420,900,t+.08,.18,.15)},crack:t=>hiss(sfx,1500,t,.05,.2,3),crumble:t=>hiss(sfx,420,t,.28,.32),
stomp:t=>{tone(sfx,'square',220,70,t,.2,.14);tone(sfx,'sine',500,250,t+.05,.2,.12)},
honk:t=>{tone(sfx,'square',330,300,t,.11,.07)},
shoeoff:t=>tone(sfx,'sine',900,300,t+.1,.4,.22),shoeon:t=>{tone(sfx,'triangle',500,500,t,.08,.2);tone(sfx,'triangle',750,750,t+.07,.12,.2)},
ouch:t=>{hiss(sfx,200,t,.12,.5);ow(t+.03,190+Math.random()*70)},
win:t=>[523,659,784,1047,784,1047].forEach((f,i)=>tone(sfx,'triangle',f,f,t+i*.1,.26,.24)),wobble:t=>{tone(sfx,'sine',520,360,t,.1,.2);tone(sfx,'sine',520,330,t+.13,.12,.2)},save:t=>{tone(sfx,'triangle',520,780,t,.1,.25);tone(sfx,'triangle',780,1170,t+.08,.16,.22)},
ui:t=>tone(sfx,'triangle',620,620,t,.05,.14)};
/* four original loops, one per world: root, scale, tempo, lead and bass */
const M=[{r:220,b:.17,s:[0,3,5,7,10,12,15],l:'0.24.3.2|4.53.2.0|0.24.56.|5.4.2.1.',k:'0...0...|3...3...|0...0...|2...3...'},
{r:261.6,b:.145,s:[0,2,4,7,9,12,14],l:'2.34.5.4|3.2.1.2.|4.5.65.4|3.4.2...',k:'0..0..0.|3..3..3.|4..4..4.|2..2..3.'},
{r:196,b:.155,s:[0,2,5,7,9,12,14],l:'0.0.3.2.|4.4.3.1.|0.2.4.5.|5.33.1.0',k:'0.0.4.0.|2.2.3.2.|0.0.4.0.|3.3.2.1.'},
{r:174.6,b:.19,s:[0,2,3,7,8,12,14],l:'4...3.2.|1.2.0...|4...5.6.|5.3.2.1.',k:'0...0..0|2...2..2|3...3..3|1...3..1'}].map(m=>({...m,l:m.l.replace(/\|/g,''),k:m.k.replace(/\|/g,'')}));
const hz=(m,d)=>m.r*Math.pow(2,m.s[d]/12);
function sched(){if(!ac||ac.state!=='running'||paused||!on.music){return}
if(nextT<ac.currentTime)nextT=ac.currentTime+.06;const m=M[world];
while(nextT<ac.currentTime+.35){const i=stepN%32,turn=Math.floor(stepN/32)%4,l=m.l[i],k=m.k[i];
if(l!=='.'&&turn!==3){const f=hz(m,+l)*(turn===2?2:1);tone(mus,'triangle',f*2,f*2,nextT,.32,.3);tone(mus,'sine',f*4,f*4,nextT,.1,.07)}
if(k!=='.')tone(mus,'sine',hz(m,+k)/2,hz(m,+k)/2,nextT,.36,.55);
if(turn===3&&i%4===2)tone(mus,'triangle',hz(m,(i/2)%5|0)*2,hz(m,(i/2)%5|0)*2,nextT,.2,.2);
if(i%8===4)hiss(mus,2400,nextT,.05,.16);if(i%4===2)hiss(mus,7000,nextT,.03,.07);
nextT+=m.b;stepN++}}
['pointerup','touchend','keydown','click'].forEach(e=>addEventListener(e,wake,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else ac.resume().catch(()=>{})});
return{mute(v){quiet=v;if(ac)master.gain.setTargetAtTime(v?0:.55,ac.currentTime,.02)},play(n,a){if(ac&&ac.state==='running'&&on.sound&&S[n])S[n](ac.currentTime,a)},set(k,v){on[k]=v;if(ac)(k==='music'?mus:sfx).gain.setTargetAtTime(v?(k==='music'?.34:1):0,ac.currentTime,.03)},world(w){if(w!==world){world=w;stepN=0}},pause(v){paused=v}}})();
