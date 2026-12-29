/* axiom-v4-engine.js
   PURPLE PHONE EDIT: v4 sound engine. Two oscillators, sub, noise, a filter envelope, a wobble (LFO),
   drive, chorus, glide, pitch bend, drums, swing, pattern chaining, loops that hold the beat, and WAV takes.
   The v3 voice handling, timing worker and compressor carry on underneath. */
'use strict';

const synth = Object.assign({}, SOUND_DEFAULTS);
function snapshot(src) { const o = {}; PARAM_KEYS.forEach(k => { o[k] = src[k]; }); return o; }

let bpm = 120;
let swing = 0;        // 0 to 0.6 of a step, pushes the off steps later
let gate = 0.8;       // share of a step that a note rings
let drumLevel = 0.8;
let kit = 'Tight';
let ctx = null;
let voiceBus, driveNode, masterGain, comp, analyser, reverbWet, delayNode, delayFb, delayWet, chorusWet, drumBus;
let lfo, bendSrc, wheelGain, noiseBuf, takeDest, outGain;

function initAudio() {
  if (ctx) {
    if (ctx.state !== 'running') ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { setStatus('This browser has no sound engine'); return false; }
  ctx = new AC({ latencyHint: 'interactive' });

  voiceBus = ctx.createGain(); voiceBus.gain.value = 0.3;
  driveNode = ctx.createWaveShaper(); driveNode.oversample = '2x';
  masterGain = ctx.createGain(); masterGain.gain.value = synth.volume;

  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 8;
  comp.attack.value = 0.003; comp.release.value = 0.2;

  analyser = ctx.createAnalyser(); analyser.fftSize = 2048;

  voiceBus.connect(driveNode); driveNode.connect(masterGain); masterGain.connect(comp);

  // Chorus: two short delays drifting in opposite directions, one on each side
  chorusWet = ctx.createGain(); chorusWet.gain.value = 0;
  const chLfo = ctx.createOscillator(); chLfo.frequency.value = 0.55;
  [[-0.8, 0.013, 0.0032], [0.8, 0.019, -0.0032]].forEach(([pan, base, depth]) => {
    const d = ctx.createDelay(0.05); d.delayTime.value = base;
    const g = ctx.createGain(); g.gain.value = depth;
    chLfo.connect(g); g.connect(d.delayTime);
    masterGain.connect(d);
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; d.connect(p); p.connect(chorusWet); }
    else d.connect(chorusWet);
  });
  chLfo.start(); chorusWet.connect(comp);

  const conv = ctx.createConvolver(); conv.buffer = makeReverbBuffer(2.5, 2);
  reverbWet = ctx.createGain(); reverbWet.gain.value = synth.reverb;
  masterGain.connect(conv); conv.connect(reverbWet); reverbWet.connect(comp);

  delayNode = ctx.createDelay(2);
  delayFb = ctx.createGain(); delayFb.gain.value = 0.38;
  delayWet = ctx.createGain(); delayWet.gain.value = synth.delay;
  masterGain.connect(delayNode); delayNode.connect(delayFb); delayFb.connect(delayNode);
  delayNode.connect(delayWet); delayWet.connect(comp);

  drumBus = ctx.createGain(); drumBus.gain.value = drumLevel; drumBus.connect(comp);

  outGain = ctx.createGain(); outGain.gain.value = 0.88;   // headroom, so busy songs never clip
  comp.connect(outGain); outGain.connect(analyser); analyser.connect(ctx.destination);

  lfo = ctx.createOscillator(); lfo.frequency.value = synth.lfoRate; lfo.start();
  bendSrc = ctx.createConstantSource(); bendSrc.offset.value = 0; bendSrc.start();
  wheelGain = ctx.createGain(); wheelGain.gain.value = 0; lfo.connect(wheelGain);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  updateDelayTime(); applyFx(); startClock();
  if (ctx.state !== 'running') ctx.resume();
  return true;
}

function makeReverbBuffer(duration, decay) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function updateDelayTime() {
  if (delayNode) delayNode.delayTime.setTargetAtTime(Math.min(1.9, (60 / bpm) * 0.75), ctx.currentTime, 0.05);
}

let driveSet = -1;
function driveCurve(amount) {
  if (amount < 0.005) return null;
  const n = 1024, c = new Float32Array(n), k = 1 + amount * 14, norm = Math.tanh(k * 0.6) / 0.6;
  for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * k) / norm;
  return c;
}

function applyFx() {
  if (!ctx) return;
  const now = ctx.currentTime;
  reverbWet.gain.setTargetAtTime(synth.reverb, now, 0.03);
  delayWet.gain.setTargetAtTime(synth.delay, now, 0.03);
  chorusWet.gain.setTargetAtTime(synth.chorus * 0.8, now, 0.03);
  masterGain.gain.setTargetAtTime(synth.volume, now, 0.03);
  drumBus.gain.setTargetAtTime(drumLevel, now, 0.03);
  lfo.frequency.setTargetAtTime(synth.lfoRate, now, 0.03);
  if (driveSet !== synth.drive) { driveSet = synth.drive; driveNode.curve = driveCurve(synth.drive); }
}

/* ---------- voices ---------- */
const voices = new Set();
const MAX_VOICES = 32;
let lastHandFreq = 0;

function midiToFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

function envValueAt(v, t) {
  const dt = t - v.start;
  if (dt <= 0) return 0;
  if (dt < v.p.attack) return dt / v.p.attack;
  const d2 = dt - v.p.attack;
  if (d2 < v.p.decay) return 1 + (v.p.sustain - 1) * (d2 / v.p.decay);
  return v.p.sustain;
}

const LFO_SCALE = { filter: 3600, pitch: 400, volume: 0.5 };

function createVoice(midi, when, params, vel) {
  if (voices.size >= MAX_VOICES) {
    let oldest = null;
    voices.forEach(v => { if (!oldest || v.start < oldest.start) oldest = v; });
    if (oldest) { releaseVoice(oldest, ctx.currentTime, 0.015, true); voices.delete(oldest); }
  }
  const p = Object.assign({}, SOUND_DEFAULTS, params);
  p.attack = Math.max(0.001, p.attack);
  p.decay = Math.max(0.005, p.decay);
  p.sustain = Math.min(1, Math.max(0.0001, p.sustain));
  p.release = Math.max(0.01, p.release);
  const freq = midiToFreq(midi);
  const nodes = [], sources = [], tuned = [];

  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(p.cutoff, when);
  filt.Q.setValueAtTime(p.resonance, when);

  const osc = ctx.createOscillator();
  osc.type = p.wave;
  osc.frequency.setValueAtTime(freq, when);
  osc.connect(filt);
  sources.push(osc); tuned.push([osc, 1]);

  const addOsc = (type, ratio, level, cents) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq * ratio, when); o.detune.value = cents;
    g.gain.value = level; o.connect(g); g.connect(filt);
    nodes.push(g); sources.push(o); tuned.push([o, ratio]);
  };
  if (p.mix2 > 0.005) addOsc(p.wave2, Math.pow(2, p.semi2 / 12), p.mix2, p.detune);
  if (p.sub > 0.005) addOsc('sine', 0.5, p.sub, 0);
  if (p.noise > 0.005) {
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = noiseBuf; n.loop = true; g.gain.value = p.noise * 0.7;
    n.connect(g); g.connect(filt); nodes.push(g); sources.push(n);
  }

  if (Math.abs(p.fenv) > 0.005) {
    const top = p.fenv * 6000;
    filt.detune.setValueAtTime(0, when);
    filt.detune.linearRampToValueAtTime(top, when + Math.max(0.002, p.fattack));
    filt.detune.setTargetAtTime(0, when + Math.max(0.002, p.fattack), Math.max(0.01, p.fdecay / 3));
  }

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(1, when + p.attack);
  env.gain.linearRampToValueAtTime(p.sustain, when + p.attack + p.decay);

  const amp = ctx.createGain();
  amp.gain.value = (vel == null ? 1 : vel) / Math.sqrt(1 + p.mix2 * p.mix2 * 0.8 + p.sub * p.sub * 0.8);
  filt.connect(env); env.connect(amp); amp.connect(voiceBus);
  nodes.push(filt, env, amp);

  const v = { osc, filt, env, amp, midi, start: when, p, sources, tuned, nodes, live: false, released: false, lfoG: null };
  if (p.lfoAmt > 0.005) wireLfo(v);

  sources.forEach(s => s.start(when));
  voices.add(v);
  osc.onended = () => {
    voices.delete(v);
    try {
      if (v.lfoG) lfo.disconnect(v.lfoG);
      if (v.hand) { tuned.forEach(([o]) => { bendSrc.disconnect(o.detune); wheelGain.disconnect(o.detune); }); }
      sources.concat(nodes).forEach(n => n.disconnect());
    } catch (e) {}
  };
  return v;
}

function wireLfo(v) {
  if (v.lfoG) { try { lfo.disconnect(v.lfoG); v.lfoG.disconnect(); } catch (e) {} v.lfoG = null; }
  if (v.p.lfoAmt <= 0.005) return;
  const g = ctx.createGain();
  g.gain.value = v.p.lfoAmt * LFO_SCALE[v.p.lfoDest];
  lfo.connect(g);
  if (v.p.lfoDest === 'pitch') v.tuned.forEach(([o]) => g.connect(o.detune));
  else if (v.p.lfoDest === 'volume') g.connect(v.amp.gain);
  else g.connect(v.filt.detune);
  v.lfoG = g; v.nodes.push(g);
}

// Voices under the fingers also listen to the bend and wobble strips
function wireHand(v) {
  v.hand = true;
  v.tuned.forEach(([o]) => { bendSrc.connect(o.detune); wheelGain.connect(o.detune); });
}

function glideVoice(v, from, to, when, time) {
  v.tuned.forEach(([o, ratio]) => {
    o.frequency.cancelScheduledValues(when);
    if (time > 0.004 && from > 0) {
      o.frequency.setValueAtTime(from * ratio, when);
      o.frequency.exponentialRampToValueAtTime(to * ratio, when + time);
    } else o.frequency.setValueAtTime(to * ratio, when);
  });
}

function releaseVoice(v, when, relOverride, force) {
  if (v.released && !force) return;
  v.released = true;
  const t = Math.max(when, ctx.currentTime);
  const rel = relOverride != null ? relOverride : v.p.release;
  const g = v.env.gain, level = envValueAt(v, t);
  g.cancelScheduledValues(t);
  g.setValueAtTime(level, t);
  g.linearRampToValueAtTime(0, t + rel);
  v.sources.forEach(s => { try { s.stop(t + rel + 0.05); } catch (e) {} });
}

function applyLiveFilter() {
  if (!ctx) return;
  const now = ctx.currentTime;
  voices.forEach(v => {
    if (!v.live) return;
    v.filt.frequency.setTargetAtTime(synth.cutoff, now, 0.02);
    v.filt.Q.setTargetAtTime(synth.resonance, now, 0.02);
    if (v.p.lfoDest !== synth.lfoDest || !v.lfoG || synth.lfoAmt <= 0.005) {
      if (v.p.lfoAmt !== synth.lfoAmt || v.p.lfoDest !== synth.lfoDest) { v.p.lfoAmt = synth.lfoAmt; v.p.lfoDest = synth.lfoDest; wireLfo(v); }
    } else { v.p.lfoAmt = synth.lfoAmt; v.lfoG.gain.setTargetAtTime(synth.lfoAmt * LFO_SCALE[synth.lfoDest], now, 0.02); }
  });
}

/* ---------- drums, all made from scratch, no samples ---------- */
let openHat = null;
function drumHit(i, when, level) {
  const k = KITS[kit] || KITS.Tight;
  const lv = level == null ? 1 : level;
  const out = g => g.connect(drumBus);
  const tone = (type, f0, f1, drop, len, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0 * k.tune, when);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1 * k.tune, when + drop);
    g.gain.setValueAtTime(vol * lv, when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + len * k.len);
    o.connect(g); out(g); o.start(when); o.stop(when + len * k.len + 0.02);
    o.onended = () => { o.disconnect(); g.disconnect(); };
  };
  const hiss = (type, freq, q, len, vol, at) => {
    const t = when + (at || 0), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noiseBuf; f.type = type; f.frequency.value = Math.min(16000, freq * k.bright); f.Q.value = q;
    g.gain.setValueAtTime(vol * lv, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    n.connect(f); f.connect(g); out(g);
    n.start(t, Math.random() * 1.2); n.stop(t + len + 0.02);
    n.onended = () => { n.disconnect(); f.disconnect(); g.disconnect(); };
    return g;
  };
  switch (i) {
    case 0: tone('sine', 165, 46, 0.09, 0.38, 0.95); hiss('lowpass', 3000, 0.5, 0.012, 0.35); break;
    case 1: tone('triangle', 215, 165, 0.05, 0.14, 0.45); hiss('highpass', 1500, 0.6, 0.19 * k.len, 0.42); break;
    case 2: [0, 0.011, 0.023].forEach(a => hiss('bandpass', 1500, 1.1, a === 0.023 ? 0.2 * k.len : 0.012, 0.75, a)); break;
    case 3:
      if (openHat) { openHat.gain.cancelScheduledValues(when); openHat.gain.setTargetAtTime(0.0001, when, 0.006); openHat = null; }
      hiss('highpass', 8200, 0.9, 0.045 * k.len, 0.3); break;
    case 4: openHat = hiss('highpass', 7600, 0.9, 0.32 * k.len, 0.26); break;
    case 5: tone('sine', 190, 95, 0.16, 0.34, 0.65); break;
    case 6: tone('square', 1650, 1650, 0, 0.03, 0.2); hiss('bandpass', 2600, 2, 0.025, 0.3); break;
    case 7: tone('square', 562, 562, 0, 0.26, 0.12); tone('square', 845, 845, 0, 0.26, 0.12); break;
  }
}

/* ---------- patterns ---------- */
function blankPattern() {
  return {
    grid: Array.from({ length: SEQ_ROWS }, () => Array(SEQ_STEPS).fill(false)),
    drums: Array.from({ length: DRUMS.length }, () => Array(SEQ_STEPS).fill(false))
  };
}
let patterns = [blankPattern(), blankPattern(), blankPattern(), blankPattern()];
let patIndex = 0;      // the pattern on screen
let playPat = 0;       // the pattern sounding
let nextPat = -1;      // waits for the bar line
let chain = false;
let drumMutes = DRUMS.map(() => false);
let seqSound = null;   // null means the steps follow the keys

function patternFilled(p) { return p.grid.some(r => r.includes(true)) || p.drums.some(r => r.includes(true)); }
function chainList() { const l = [0, 1, 2, 3].filter(i => patternFilled(patterns[i])); return l.length ? l : [patIndex]; }

const SEQ_NOTES = [60, 62, 64, 65, 67, 69, 71, 72].map(m => ({ midi: m, name: noteName(m) }));

let seqPlaying = false;
let seqStep = 0;
let seqNextTime = 0;
let barStart = 0;      // audio time of step one in the current bar
const uiQueue = [];

function stepDur() { return 60 / bpm / 4; }
function barDur() { return stepDur() * SEQ_STEPS; }

function onBar(bar) {
  if (chain) {
    const l = chainList();
    if (bar != null) playPat = l[((bar % l.length) + l.length) % l.length];
    else { const at = l.indexOf(playPat); playPat = l[(at + 1) % l.length]; }
  } else if (nextPat >= 0) { playPat = nextPat; }
  nextPat = -1;
}

function scheduleStep(step, when) {
  if (step === 0) barStart = when;
  const t = when + (step % 2 ? swing * stepDur() : 0);
  const p = seqSound || snapshot(synth), pat = patterns[playPat];
  for (let r = 0; r < SEQ_ROWS; r++) {
    if (!pat.grid[r][step]) continue;
    const v = createVoice(SEQ_NOTES[r].midi, t, p);
    v.live = !seqSound;
    releaseVoice(v, t + stepDur() * gate);
  }
  for (let d = 0; d < DRUMS.length; d++) if (pat.drums[d][step] && !drumMutes[d]) drumHit(d, t);
  uiQueue.push({ step, pat: playPat, time: t });
  if (uiQueue.length > 64) uiQueue.splice(0, uiQueue.length - 64);
}

function startSeq() {
  if (!initAudio()) return;
  restartSeqFromTop();
  seqPlaying = true;
  onSeqState();
  bandOnPlay();
}
function stopSeq() {
  seqPlaying = false;
  uiQueue.length = 0;
  onSeqState();
}
function restartSeqFromTop() {
  if (!ctx) return;
  seqStep = 0;
  nextPat = -1;
  playPat = chain ? chainList()[0] : patIndex;
  seqNextTime = ctx.currentTime + 0.06;
  barStart = seqNextTime;
  seqFresh = true;
  uiQueue.length = 0;
}
let seqFresh = true;

function setBpm(v, fromBand) {
  v = Math.min(240, Math.max(40, Math.round(v) || bpm));
  if (v === bpm) { onBpm(); return; }
  const f = bpm / v;
  if (ctx) loops.forEach(l => {
    if (!l.fit) return;
    const now = ctx.currentTime;
    l.notes.forEach(n => { n.t *= f; n.dur *= f; });
    l.length *= f;
    l.iterStart = now - (now - l.iterStart) * f;
  });
  bpm = v;
  onBpm();
  updateDelayTime();
  if (!fromBand) bandSendTempo(v);
}

/* ---------- clock ---------- */
const LOOKAHEAD = 0.12;
let clockStarted = false;
function startClock() {
  if (clockStarted) return;
  clockStarted = true;
  try {
    const src = "let id=null;onmessage=function(e){if(e.data==='start'){clearInterval(id);id=setInterval(function(){postMessage('t')},25);}};";
    const worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = schedulerTick;
    worker.postMessage('start');
  } catch (e) { setInterval(schedulerTick, 25); }
}

function schedulerTick() {
  if (!ctx) return;
  const now = ctx.currentTime, horizon = now + LOOKAHEAD;
  if (seqPlaying && bandLocked()) bandSchedule(now);
  else if (seqPlaying) {
    if (seqNextTime < now - 0.2) seqNextTime = now + 0.02;
    while (seqNextTime < horizon) {
      if (seqStep === 0) { if (!seqFresh) onBar(); seqFresh = false; }
      scheduleStep(seqStep, seqNextTime);
      seqNextTime += stepDur();
      seqStep = (seqStep + 1) % SEQ_STEPS;
    }
  }
  arpTick(now, horizon);
  for (const l of loops) scheduleLoop(l, now, horizon);
}

/* ---------- arpeggiator ---------- */
const arp = { on: false, mode: 'up', rate: 1, octaves: 1, gate: 0.6 };   // rate counts in steps
const arpHeld = [];   // {midi, vel} in the order they were pressed
let arpNext = 0, arpIdx = 0;

function arpPool() {
  const base = arp.mode === 'as played' ? arpHeld.slice() : arpHeld.slice().sort((a, b) => a.midi - b.midi);
  let out = [];
  for (let o = 0; o < arp.octaves; o++) base.forEach(n => out.push({ midi: n.midi + 12 * o, vel: n.vel }));
  if (arp.mode === 'down') out.reverse();
  if (arp.mode === 'up and down' && out.length > 2) out = out.concat(out.slice(1, -1).reverse());
  return out;
}
function arpAlign() {
  const now = ctx.currentTime;
  arpIdx = 0;
  if (!seqPlaying) { arpNext = now + 0.005; return; }
  const len = stepDur() * arp.rate;
  arpNext = barStart + Math.ceil((now - barStart - 0.01) / len) * len;
}
function arpTick(now, horizon) {
  if (!arp.on || !arpHeld.length) return;
  const len = stepDur() * arp.rate;
  if (arpNext < now - 0.2) arpAlign();
  const pool = arpPool();
  while (arpNext < horizon) {
    const n = arp.mode === 'random' ? pool[Math.floor(Math.random() * pool.length)] : pool[arpIdx % pool.length];
    arpIdx++;
    const slot = Math.round((arpNext - barStart) / stepDur());
    const t = Math.max(now, arpNext + (arp.rate === 1 && slot % 2 ? swing * stepDur() : 0));
    const v = createVoice(n.midi, t, snapshot(synth), n.vel);
    v.live = true; wireHand(v);
    releaseVoice(v, t + len * arp.gate);
    recPush(n.midi, t, len * arp.gate, n.vel);
    arpNext += len;
  }
}

/* ---------- looper ---------- */
let recording = false, recStart = 0, recLength = 0, recNotes = [], recParams = null;
const recOpen = new Map();
let loops = [], loopCounter = 0, loopFit = true;

function recNoteOn(midi, vel) { if (recording) recOpen.set(midi, { t: ctx.currentTime - recStart, vel }); }
function recNoteOff(midi) {
  if (!recording || !recOpen.has(midi)) return;
  const o = recOpen.get(midi);
  recNotes.push({ midi, t: o.t, dur: Math.max(0.03, ctx.currentTime - recStart - o.t), vel: o.vel });
  recOpen.delete(midi);
}
function recPush(midi, when, dur, vel) { if (recording && when >= recStart) recNotes.push({ midi, t: when - recStart, dur, vel }); }

function startRecording() {
  if (!initAudio()) return;
  recording = true;
  recStart = ctx.currentTime;
  recNotes = []; recOpen.clear(); recLength = 0;
  onRecState();
  setStatus('Recording. Play the keys, then tap Save loop.');
}
function stopRecording() {
  if (!recording) return;
  const end = ctx.currentTime - recStart;
  recOpen.forEach((o, midi) => recNotes.push({ midi, t: o.t, dur: Math.max(0.03, end - o.t), vel: o.vel }));
  recOpen.clear();
  recLength = end;
  recParams = snapshot(synth);
  recording = false;
  onRecState();
}
function saveLoop() {
  stopRecording();
  if (!recNotes.length) { setStatus('Nothing recorded yet. Tap Record and play some keys.'); return; }
  const notes = recNotes.slice().sort((a, b) => a.t - b.t);
  let length = Math.max(0.25, recLength, notes[notes.length - 1].t + 0.05);
  const now = ctx.currentTime;
  let iterStart = now + 0.05, idx = 0;
  if (loopFit) {
    // Whole bars, and still counted from where recording began, so the loop lands back in time
    length = Math.max(1, Math.ceil(length / barDur() - 0.12)) * barDur();
    while (notes.length > 1 && notes[notes.length - 1].t >= length) notes.pop();
    iterStart = recStart + Math.floor((now - recStart) / length) * length;
    while (idx < notes.length && iterStart + notes[idx].t < now) idx++;
  }
  loopCounter++;
  loops.push({ id: loopCounter, name: 'Loop ' + loopCounter, notes, length, params: recParams || snapshot(synth), muted: false, level: 1, fit: loopFit, iterStart, idx });
  recNotes = [];
  renderLoops();
  setStatus('Loop ' + loopCounter + ' saved. Record the next layer.');
}
function scheduleLoop(l, now, horizon) {
  if (l.iterStart + l.length < now - 0.2) {
    l.iterStart += Math.floor((now - l.iterStart) / l.length) * l.length;
    l.idx = 0;
  }
  let guard = 0;
  while (guard++ < 256) {
    if (l.idx >= l.notes.length) {
      if (l.iterStart + l.length >= horizon) break;
      l.iterStart += l.length; l.idx = 0;
    }
    const n = l.notes[l.idx], when = l.iterStart + n.t;
    if (when >= horizon) break;
    if (!l.muted && when >= now - 0.03) {
      const v = createVoice(n.midi, Math.max(when, now), l.params, (n.vel == null ? 1 : n.vel) * l.level);
      releaseVoice(v, when + n.dur);
    }
    l.idx++;
  }
}

/* ---------- WAV takes ---------- */
let taker = null, takeChunks = [];
function startTake() {
  if (!initAudio()) return false;
  if (!window.MediaRecorder || !ctx.createMediaStreamDestination) { setStatus('This browser cannot record audio'); return false; }
  if (!takeDest) { takeDest = ctx.createMediaStreamDestination(); outGain.connect(takeDest); }
  takeChunks = [];
  taker = new MediaRecorder(takeDest.stream, { audioBitsPerSecond: 256000 });
  taker.ondataavailable = e => { if (e.data.size) takeChunks.push(e.data); };
  taker.start(500);
  return true;
}
function stopTake() {
  return new Promise((resolve, reject) => {
    if (!taker) { reject(new Error('no take')); return; }
    taker.onstop = async () => {
      try {
        const raw = await new Blob(takeChunks, { type: taker.mimeType }).arrayBuffer();
        taker = null;
        resolve(wavBlob(await ctx.decodeAudioData(raw)));
      } catch (e) { taker = null; reject(e); }
    };
    taker.stop();
  });
}
function wavBlob(buf) {
  const ch = Math.min(2, buf.numberOfChannels), n = buf.length, out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const str = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVEfmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true);
  out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { out.setInt16(o, Math.max(-1, Math.min(1, data[c][i])) * 32767, true); o += 2; }
  return new Blob([out.buffer], { type: 'audio/wav' });
}
