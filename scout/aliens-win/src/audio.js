// PURPLE EDIT: every sound is made in code, no audio files.
let ac, master, musicBus, noiseBuf, rollSrc, rollGain, rollFilter, on = true, playing = false, nextT = 0, stepN = 0, timer;
const strings = new Map();
export function setSound(v){ on = v; if (master) master.gain.setTargetAtTime(v ? .9 : 0, ac.currentTime, .03); }
export function unlock(){
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = on ? .9 : 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .3; musicBus.connect(master);
    const echo = ac.createDelay(1); echo.delayTime.value = .21; const fb = ac.createGain(); fb.gain.value = .28;
    musicBus.connect(echo); echo.connect(fb); fb.connect(echo); fb.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
    rollSrc = ac.createBufferSource(); rollSrc.buffer = noiseBuf; rollSrc.loop = true;
    rollFilter = ac.createBiquadFilter(); rollFilter.type = 'lowpass'; rollFilter.frequency.value = 160;
    rollGain = ac.createGain(); rollGain.gain.value = 0; rollSrc.connect(rollFilter); rollFilter.connect(rollGain); rollGain.connect(master); rollSrc.start();
  }
  if (ac.state === 'suspended') ac.resume();
}
export function roll(speed){ if (!ac) return; const t = ac.currentTime; rollGain.gain.setTargetAtTime(Math.min(.55, speed*.028), t, .05); rollFilter.frequency.setTargetAtTime(90+speed*18, t, .05); }
function noise(dur, freq, q, vol, type='bandpass', at=0){
  if (!ac) return; const t = ac.currentTime+at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t+dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()*.5, dur+.02);
}
function tone(f0, f1, dur, vol, type='sine', at=0){
  if (!ac) return; const t = ac.currentTime+at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1), t+dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+.02);
}
let lastClack = 0, clacks = 0;
export function clack(v){
  if (!ac) return; const t = ac.currentTime; if (t-lastClack > .05) { clacks = 0; lastClack = t; } if (++clacks > 3) return;
  const k = Math.min(1, v/9), f = 900+Math.random()*900; tone(f, f*.7, .07, .22*k+.03, 'triangle'); noise(.05, 2300+Math.random()*1200, 2, .35*k);
}
export function thud(v){ const k = Math.min(1, v/12); tone(130, 45, .18, .5*k, 'sine'); noise(.08, 300, 1, .3*k, 'lowpass'); }
export const sfx = {
  tap(){ tone(520, 700, .05, .12, 'triangle'); },
  launch(p){ noise(.25, 500, .7, .35, 'bandpass'); tone(120, 60+p*60, .2, .35); },
  boost(){ tone(180, 900, .35, .22, 'sawtooth'); noise(.4, 1200, .6, .3); },
  grow(){ tone(90, 240, .35, .4, 'triangle'); tone(60, 160, .4, .3); },
  split(){ [0,.05,.1].forEach((a,i)=>tone(400+i*160, 700+i*220, .12, .2, 'square', a)); },
  hop(){ tone(220, 760, .2, .28, 'triangle'); },
  slam(){ tone(300, 40, .22, .5); noise(.2, 260, .8, .6, 'lowpass'); },
  zap(){ tone(1400, 60, .35, .25, 'sawtooth'); noise(.45, 1800, .5, .6); tone(80, 30, .5, .6); },
  pull(){ tone(420, 50, 1.1, .3, 'sine'); tone(210, 40, 1.1, .2, 'triangle'); },
  strike(){ [392,494,587,784].forEach((f,i)=>{ pluck(f, i*.07, .55); }); cheer(1); },
  spare(){ [392,587].forEach((f,i)=>pluck(f, i*.09, .5)); cheer(.5); },
  bad(){ tone(300, 210, .25, .16, 'triangle'); tone(220, 120, .5, .18, 'triangle', .22); },
  cash(){ tone(1200, 1210, .09, .14, 'square'); tone(1600, 1610, .3, .14, 'square', .09); },
  honk(){ tone(330, 326, .18, .07, 'square'); tone(415, 410, .18, .07, 'square'); },
  press(){ for (let i=0;i<5;i++) noise(.05, 700, 1, .3, 'bandpass', i*.09); },
};
export function cheer(k){ for (let i=0;i<10;i++) noise(.5+Math.random()*.6, 700+Math.random()*1100, 1.4, .1*k, 'bandpass', Math.random()*.35); }
// plucked string so the band sounds like a cheap surf combo
function stringBuf(f){
  const key = Math.round(f*10); if (strings.has(key)) return strings.get(key);
  const sr = ac.sampleRate, n = Math.floor(sr*.9), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr/f), r = new Float32Array(N);
  for (let i=0;i<N;i++) r[i] = Math.random()*2-1;
  for (let i=0,p=0;i<n;i++){ const q=(p+1)%N, v=r[p]; r[p]=(r[p]*.52+r[q]*.48)*.9965; d[i]=v*(1-i/n); p=q; }
  strings.set(key, b); return b;
}
function pluck(f, at, vol, bus){ if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = stringBuf(f); g.gain.value = vol; s.connect(g); g.connect(bus||master); s.start(typeof at==='number' && bus ? at : ac.currentTime+at); }
const N = n => 440*Math.pow(2,(n-69)/12);
// E phrygian dominant, two phrases
const LEAD = [64,0,65,64,68,0,69,68, 71,0,69,68,65,0,64,0, 72,0,71,69,68,0,69,71, 69,68,65,68,64,0,0,0,
              76,0,76,77,76,0,74,72, 71,0,72,74,72,0,71,0, 69,0,71,72,71,69,68,65, 64,0,65,68,64,0,0,0];
const BASS = [40,40,47,40, 41,41,48,41, 45,45,52,45, 40,47,40,40];
function tick(){
  if (!playing || !ac) return;
  while (nextT < ac.currentTime+.25) {
    const s = stepN%64, st = 60/152/2, bar = Math.floor(stepN/64)%3;
    if (LEAD[s] && bar!==2) pluck(N(LEAD[s]), nextT, .5, musicBus);
    if (bar===2 && s%8===4) [64,68,71].forEach((n,i)=>pluck(N(n), nextT+i*.012, .3, musicBus));
    if (s%2===0) pluck(N(BASS[(s/4|0)%16]), nextT, .75, musicBus);
    const g = ac.createGain(), b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = noiseBuf; f.type='highpass'; f.frequency.value = s%4===2?1600:6000;
    g.gain.setValueAtTime(s%4===2?.24:.07, nextT); g.gain.exponentialRampToValueAtTime(.001, nextT+(s%4===2?.12:.04)); b.connect(f); f.connect(g); g.connect(musicBus); b.start(nextT, Math.random()*.5, .15);
    nextT += st; stepN++;
  }
}
export function music(v){ if (!ac) return; if (v && !playing) { playing = true; nextT = ac.currentTime+.08; timer = setInterval(tick, 80); } else if (!v) { playing = false; clearInterval(timer); } }
export function duck(v){ if (ac) musicBus.gain.setTargetAtTime(v?.12:.3, ac.currentTime, .15); }
export function sleep(v){ if (!ac) return; v ? ac.suspend() : ac.resume(); }
