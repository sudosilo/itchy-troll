/* axiom-v4-app.js
   PURPLE PHONE EDIT: v4 controls. Everything on screen, the keys, saving, and the band link. */
'use strict';
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
function setStatus(msg) { $('status-note').textContent = msg; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }
/* A row of buttons where one is lit. paint(value) lights it, pick(value) is the tap. */
function segment(id, pick) {
  const el = $(id);
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { paint(b.dataset.v); pick(b.dataset.v); } });
  function paint(v) { el.querySelectorAll('button').forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  return paint;
}
function toggle(id, on) { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on); }

/* ---------- finish ---------- */
const FINISHES = { lilac: '#d9d4ea', sky: '#cfdfee', mint: '#cfe5dc' };
let colors = {};
function setFinish(name) {
  if (!FINISHES[name]) name = 'lilac';
  document.documentElement.dataset.finish = name;
  document.querySelector('meta[name=theme-color]').content = FINISHES[name];
  document.querySelectorAll('#finishes button').forEach(b => { b.classList.toggle('on', b.dataset.finish === name); b.setAttribute('aria-pressed', b.dataset.finish === name); });
  const cs = getComputedStyle(document.documentElement);
  colors = { ink: cs.getPropertyValue('--glass-ink').trim(), hi: cs.getPropertyValue('--glass-hi').trim(), beat: cs.getPropertyValue('--beat').trim() };
  store.set('axiom-finish', name);
}
$('finishes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFinish(b.dataset.finish); });
setFinish(store.get('axiom-finish', 'lilac'));

const canFull = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
if (!canFull) $('btn-full').hidden = true;
$('btn-full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else { const p = canFull.call(document.documentElement); if (p && p.catch) p.catch(() => setStatus('Full screen was refused by the browser')); }
});
document.addEventListener('fullscreenchange', () => { $('btn-full').textContent = document.fullscreenElement ? 'Exit full' : 'Full screen'; });

/* ---------- pages ---------- */
function showPage(name) {
  if (!$('page-' + name)) name = 'sound';
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + name));
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.page === name));
  $('pages').scrollTop = 0;
  store.set('axiom-page', name);
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showPage(b.dataset.page); });

/* ---------- knobs ---------- */
const pct = v => Math.round(v * 100) + '%';
const sec = v => v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(2) + ' s';
const KNOBS = [
  { p: 'mix2', label: 'Blend', min: 0, max: 1, group: 'knobs-osc', f: pct },
  { p: 'semi2', label: 'Interval', min: -24, max: 24, step: 1, group: 'knobs-osc', f: v => (v > 0 ? '+' : '') + v + ' st' },
  { p: 'detune', label: 'Detune', min: 0, max: 50, group: 'knobs-osc', f: v => Math.round(v) + ' ct' },
  { p: 'sub', label: 'Sub', min: 0, max: 1, group: 'knobs-osc', f: pct },
  { p: 'noise', label: 'Noise', min: 0, max: 1, group: 'knobs-osc', f: pct },
  { p: 'glide', label: 'Glide', min: 0, max: 0.6, group: 'knobs-osc', f: sec },
  { p: 'cutoff', label: 'Cutoff', min: 80, max: 18000, log: true, group: 'knobs-filter', f: v => v < 1000 ? Math.round(v) + ' Hz' : (v / 1000).toFixed(1) + ' kHz' },
  { p: 'resonance', label: 'Resonance', min: 0.1, max: 25, group: 'knobs-filter', f: v => v.toFixed(1) },
  { p: 'fenv', label: 'Sweep', min: -1, max: 1, group: 'knobs-filter', f: pct },
  { p: 'fattack', label: 'Rise', min: 0.002, max: 2, log: true, group: 'knobs-filter', f: sec },
  { p: 'fdecay', label: 'Fall', min: 0.02, max: 3, log: true, group: 'knobs-filter', f: sec },
  { p: 'attack', label: 'Attack', min: 0.001, max: 2, log: true, group: 'knobs-env', f: sec },
  { p: 'decay', label: 'Decay', min: 0.01, max: 2, log: true, group: 'knobs-env', f: sec },
  { p: 'sustain', label: 'Sustain', min: 0, max: 1, group: 'knobs-env', f: pct },
  { p: 'release', label: 'Release', min: 0.01, max: 4, log: true, group: 'knobs-env', f: sec },
  { p: 'lfoRate', label: 'Speed', min: 0.05, max: 20, log: true, group: 'knobs-lfo', f: v => v.toFixed(v < 1 ? 2 : 1) + ' Hz' },
  { p: 'lfoAmt', label: 'Depth', min: 0, max: 1, group: 'knobs-lfo', f: pct },
  { p: 'drive', label: 'Drive', min: 0, max: 1, group: 'knobs-fx', f: pct },
  { p: 'chorus', label: 'Chorus', min: 0, max: 1, group: 'knobs-fx', f: pct },
  { p: 'delay', label: 'Echo', min: 0, max: 1, group: 'knobs-fx', f: pct },
  { p: 'reverb', label: 'Reverb', min: 0, max: 1, group: 'knobs-fx', f: pct },
  { p: 'volume', label: 'Volume', min: 0, max: 1, group: 'knobs-fx', f: pct }
];
const knobBy = {};
function toNorm(k, v) { return k.log ? Math.log(v / k.min) / Math.log(k.max / k.min) : (v - k.min) / (k.max - k.min); }
function fromNorm(k, n) {
  n = Math.min(1, Math.max(0, n));
  const v = k.log ? k.min * Math.pow(k.max / k.min, n) : k.min + n * (k.max - k.min);
  return k.step ? Math.round(v / k.step) * k.step : v;
}
function renderKnob(k) {
  const v = Math.min(k.max, Math.max(k.min, synth[k.p])), t = k.f(v);
  k.el.style.setProperty('--n', toNorm(k, v));
  k.el.setAttribute('aria-valuenow', Math.round(toNorm(k, v) * 100));
  k.el.setAttribute('aria-valuetext', t);
  k.val.textContent = t;
}
let soundName = '303 Acid', homeSound = Object.assign({}, SOUND_DEFAULTS, PRESETS[0]);
function setParam(k, v) { synth[k.p] = v; renderKnob(k); applyLiveFilter(); applyFx(); }

KNOBS.forEach(k => {
  knobBy[k.p] = k;
  const wrap = document.createElement('div');
  wrap.className = 'knob-wrap';
  wrap.innerHTML = '<div class="knob" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-label="' + k.label + '"></div><div class="knob-label">' + k.label + '</div><div class="knob-val"></div>';
  $(k.group).appendChild(wrap);
  k.el = wrap.firstChild; k.val = wrap.lastChild;
  let y0 = 0, x0 = 0, n0 = 0, drag = false, lastTap = 0, moved = false;
  k.el.addEventListener('pointerdown', e => {
    e.preventDefault();
    drag = true; moved = false; y0 = e.clientY; x0 = e.clientX; n0 = toNorm(k, Math.min(k.max, Math.max(k.min, synth[k.p])));
    try { k.el.setPointerCapture(e.pointerId); } catch (err) {}
  });
  k.el.addEventListener('pointermove', e => {
    if (!drag) return;
    const d = (y0 - e.clientY) + (e.clientX - x0) * 0.5;
    if (Math.abs(d) > 3) moved = true;
    if (moved) setParam(k, fromNorm(k, n0 + d / 170));
  });
  const end = () => {
    if (drag && !moved) { const t = Date.now(); if (t - lastTap < 350) { setParam(k, homeSound[k.p]); setStatus(k.label + ' put back'); } lastTap = t; }
    drag = false;
  };
  k.el.addEventListener('pointerup', end);
  k.el.addEventListener('pointercancel', () => { drag = false; });
  k.el.addEventListener('keydown', e => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (!d) return;
    e.preventDefault();
    if (k.step) setParam(k, Math.min(k.max, Math.max(k.min, synth[k.p] + d)));
    else setParam(k, fromNorm(k, toNorm(k, synth[k.p]) + d * 0.02));
  });
});

/* ---------- sounds ---------- */
let mySounds = store.get('axiom-v4-sounds', []);
const allSounds = () => PRESETS.concat(mySounds);
function wavePaint(id, key) { document.querySelectorAll('#' + id + ' button').forEach(b => { b.classList.toggle('on', b.dataset.wave === synth[key]); b.setAttribute('aria-pressed', b.dataset.wave === synth[key]); }); }
const paintLfo = segment('lfo-dest', v => { synth.lfoDest = v; applyLiveFilter(); });
function renderSound() {
  KNOBS.forEach(renderKnob);
  wavePaint('wave-btns', 'wave'); wavePaint('wave2-btns', 'wave2');
  paintLfo(synth.lfoDest);
  toggle('tog-mono', synth.mono);
  $('snd-name').textContent = soundName;
  document.querySelectorAll('#presets-row button[data-name]').forEach(b => b.classList.toggle('on', b.dataset.name === soundName));
}
function applyParams(params) {
  const wasMono = synth.mono;
  PARAM_KEYS.forEach(k => { synth[k] = params[k] !== undefined ? params[k] : SOUND_DEFAULTS[k]; });
  if (wasMono !== synth.mono) letGo();
  renderSound(); applyLiveFilter(); applyFx();
}
function chooseSound(p, scroll) {
  soundName = p.name; homeSound = Object.assign({}, SOUND_DEFAULTS, p);
  applyParams(p);
  if (scroll) { const b = document.querySelector('#presets-row .on'); if (b) $('presets-row').scrollLeft = b.offsetLeft - $('presets-row').offsetLeft - 60; }
}
function stepSound(d) {
  const l = allSounds(), i = l.findIndex(s => s.name === soundName);
  chooseSound(l[(i + d + l.length) % l.length], true);
}
$('snd-prev').addEventListener('click', () => stepSound(-1));
$('snd-next').addEventListener('click', () => stepSound(1));
$('snd-name').addEventListener('click', () => { if ($('deck').classList.contains('big')) setBig(false); showPage('sound'); });
function buildSounds() {
  $('presets-row').innerHTML = allSounds().map((s, i) => '<button data-i="' + i + '" data-name="' + esc(s.name) + '">' + esc(s.name) + '</button>' +
    (i >= PRESETS.length ? '<button class="x" data-del="' + (i - PRESETS.length) + '" aria-label="Delete ' + esc(s.name) + '">&times;</button>' : '')).join('');
}
$('presets-row').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.del != null) { mySounds.splice(+b.dataset.del, 1); store.set('axiom-v4-sounds', mySounds); buildSounds(); renderSound(); return; }
  chooseSound(allSounds()[+b.dataset.i]);
});
$('snd-save').addEventListener('click', () => {
  const name = $('snd-save-name').value.trim();
  if (!name) { setStatus('Type a name first, then tap Save sound'); $('snd-save-name').focus(); return; }
  if (PRESETS.some(p => p.name === name)) { setStatus('That name belongs to a built in sound. Pick another.'); return; }
  mySounds = mySounds.filter(s => s.name !== name).concat(Object.assign({ name }, snapshot(synth)));
  if (!store.set('axiom-v4-sounds', mySounds)) { setStatus('This browser would not save it'); return; }
  $('snd-save-name').value = ''; $('snd-save-name').blur();
  buildSounds(); chooseSound(mySounds[mySounds.length - 1], true); setStatus(name + ' saved');
});
$('snd-random').addEventListener('click', () => {
  const r = Math.random, pick = a => a[Math.floor(r() * a.length)], w = ['sawtooth', 'square', 'sine', 'triangle'];
  soundName = 'Surprise';
  homeSound = Object.assign({}, SOUND_DEFAULTS, {
    wave: pick(w), wave2: pick(w), mix2: r() < 0.25 ? 0 : r(), semi2: pick([0, 0, 0, 7, 12, 12, 19, -12, 5]), detune: r() * 20, sub: r() < 0.5 ? 0 : r() * 0.7, noise: r() < 0.8 ? 0 : r() * 0.25,
    attack: pick([0.002, 0.005, 0.02, 0.2, 0.6]), decay: 0.1 + r(), sustain: r(), release: 0.1 + r() * 1.5,
    cutoff: 300 * Math.pow(30, r()), resonance: r() * r() * 14, fenv: r() < 0.4 ? 0 : r() * 0.7, fdecay: 0.1 + r() * 0.8,
    lfoAmt: r() < 0.5 ? 0 : r() * 0.4, lfoRate: 0.2 + r() * 7, lfoDest: pick(['filter', 'filter', 'volume']),
    drive: r() < 0.6 ? 0 : r() * 0.5, chorus: r() < 0.5 ? 0 : r() * 0.7, reverb: r() * 0.6, delay: r() * 0.35, volume: 0.7
  });
  applyParams(homeSound); setStatus('New sound. Save it if you like it.');
});
[['wave-btns', 'wave'], ['wave2-btns', 'wave2']].forEach(([id, key]) => $(id).addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  synth[key] = b.dataset.wave;
  if (key === 'wave2' && synth.mix2 < 0.02) synth.mix2 = 0.5;
  renderSound();
}));

/* ---------- key and scale ---------- */
let keyRoot = 0, scaleName = 'major', rowOct = 4, lockScale = false;
document.querySelectorAll('.key-sel').forEach(s => { s.innerHTML = NOTE_NAMES.map((n, i) => '<option value="' + i + '">' + n + '</option>').join(''); s.addEventListener('change', () => { keyRoot = +s.value; applyScale(); }); });
document.querySelectorAll('.scale-sel').forEach(s => { s.innerHTML = Object.keys(SCALES).map(n => '<option value="' + n + '">' + n[0].toUpperCase() + n.slice(1) + '</option>').join(''); s.addEventListener('change', () => { scaleName = s.value; applyScale(); }); });
const inScale = midi => SCALES[scaleName].includes((((midi - keyRoot) % 12) + 12) % 12);
function snap(midi) { if (!lockScale) return midi; for (let i = 0; i < 12; i++) { if (inScale(midi - i)) return midi - i; } return midi; }
function applyScale() {
  letGo();
  const iv = SCALES[scaleName], root = 12 * (rowOct + 1) + keyRoot;
  SEQ_NOTES.forEach((n, i) => { n.midi = root + Math.floor(i / iv.length) * 12 + iv[i % iv.length]; n.name = noteName(n.midi); });
  document.querySelectorAll('.key-sel').forEach(s => { s.value = keyRoot; });
  document.querySelectorAll('.scale-sel').forEach(s => { s.value = scaleName; });
  $('row-oct').textContent = rowOct;
  stepRows.forEach((r, i) => { r.label.textContent = SEQ_NOTES[i].name; r.label.setAttribute('aria-label', 'Hear ' + SEQ_NOTES[i].name); });
  markKeys();
}
$('row-dn').addEventListener('click', () => { rowOct = Math.max(1, rowOct - 1); applyScale(); });
$('row-up').addEventListener('click', () => { rowOct = Math.min(6, rowOct + 1); applyScale(); });

/* ---------- playing notes by hand ---------- */
let chordOn = false, chordType = 'scale', hold = false, touchVol = true;
const downKeys = new Map();    // key -> notes it started
const latched = new Set();
const fingers = new Map();     // key -> how many fingers or keys hold it
const sounding = new Map();    // note -> { v, n }
let monoVoice = null; const monoStack = [];

function chordFor(key) {
  const base = snap(key);
  if (!chordOn || synth.mono) return [base];
  if (chordType === 'scale') {
    const iv = SCALES[scaleName]; let r = base; while (!inScale(r)) r--;
    const deg = iv.indexOf((((r - keyRoot) % 12) + 12) % 12);
    return [0, 2, 4].map(d => r + iv[(deg + d) % iv.length] + 12 * Math.floor((deg + d) / iv.length) - iv[deg]);
  }
  return CHORDS[chordType].map(i => base + i);
}
function noteOn(midi, vel) {
  if (arp.on) { if (!arpHeld.length) arpAlign(); arpHeld.push({ midi, vel }); return; }
  const now = ctx.currentTime, f = midiToFreq(midi);
  if (synth.mono) {
    monoStack.push({ midi, vel });
    if (monoVoice && !monoVoice.released) { recNoteOff(monoVoice.midi); glideVoice(monoVoice, midiToFreq(monoVoice.midi), f, now, synth.glide); monoVoice.midi = midi; }
    else { monoVoice = createVoice(midi, now, snapshot(synth), vel); monoVoice.live = true; wireHand(monoVoice); if (lastHandFreq) glideVoice(monoVoice, lastHandFreq, f, now, synth.glide); }
    lastHandFreq = f; recNoteOn(midi, vel); return;
  }
  const s = sounding.get(midi);
  if (s) { s.n++; return; }
  const v = createVoice(midi, now, snapshot(synth), vel);
  v.live = true; wireHand(v);
  if (synth.glide > 0.004 && lastHandFreq) glideVoice(v, lastHandFreq, f, now, synth.glide);
  lastHandFreq = f;
  sounding.set(midi, { v, n: 1 });
  recNoteOn(midi, vel);
}
function noteOff(midi) {
  const a = arpHeld.findIndex(n => n.midi === midi);
  if (a >= 0) { arpHeld.splice(a, 1); return; }
  const m = monoStack.findIndex(n => n.midi === midi);
  if (m >= 0) {
    monoStack.splice(m, 1);
    if (!monoVoice || monoVoice.midi !== midi) return;
    recNoteOff(midi);
    const back = monoStack[monoStack.length - 1];
    if (back) { glideVoice(monoVoice, midiToFreq(midi), midiToFreq(back.midi), ctx.currentTime, synth.glide); monoVoice.midi = back.midi; lastHandFreq = midiToFreq(back.midi); recNoteOn(back.midi, back.vel); }
    else { releaseVoice(monoVoice, ctx.currentTime); monoVoice = null; }
    return;
  }
  const s = sounding.get(midi);
  if (s && --s.n <= 0) { releaseVoice(s.v, ctx.currentTime); sounding.delete(midi); recNoteOff(midi); }
}
function startKey(key, vel) {
  const notes = chordFor(key);
  downKeys.set(key, notes);
  notes.forEach(n => noteOn(n, vel));
  if (keyEls[key]) keyEls[key].classList.add('active');
  $('note-now').textContent = notes.map(noteName).join(' ');
}
function endKey(key) {
  const notes = downKeys.get(key);
  latched.delete(key);
  if (!notes) return;
  downKeys.delete(key);
  notes.forEach(noteOff);
  if (keyEls[key]) keyEls[key].classList.remove('active');
}
function pressKey(key, vel) {
  if (!initAudio()) return;
  const n = fingers.get(key) || 0, first = fingers.size === 0;
  fingers.set(key, n + 1);
  if (n) return;
  if (hold && latched.size) {
    if (latched.has(key)) { endKey(key); return; }
    if (first) Array.from(latched).forEach(endKey);
  }
  if (downKeys.has(key)) endKey(key);
  startKey(key, vel == null ? 1 : vel);
  if (hold) latched.add(key);
}
function releaseKey(key, sliding) {
  const n = (fingers.get(key) || 0) - 1;
  if (n > 0) { fingers.set(key, n); return; }
  fingers.delete(key);
  if (hold && latched.has(key) && !sliding) return;
  endKey(key);
}
function letGo() { fingers.clear(); Array.from(downKeys.keys()).forEach(endKey); latched.clear(); touches.clear(); }

/* ---------- the keys on screen. One finger can slide across them. ---------- */
const BLACK = [1, 3, 6, 8, 10];
const kbEl = $('keyboard');
const keyEls = {}, touches = new Map();
let kbOct = 4, kbCount = 10, whites = [], kbLow = 60, kbHigh = 76;
function buildKeys() {
  letGo();
  kbEl.innerHTML = ''; for (const k in keyEls) delete keyEls[k];
  whites = []; kbLow = 12 * (kbOct + 1);
  for (let m = kbLow; whites.length < kbCount; m++) if (!BLACK.includes(m % 12)) whites.push(m);
  kbHigh = whites[whites.length - 1];
  const w = 100 / whites.length;
  whites.forEach((m, i) => {
    const el = document.createElement('div');
    el.className = 'white-key'; el.innerHTML = '<span>' + (m % 12 === 0 ? noteName(m) : NOTE_NAMES[m % 12]) + '</span>';
    kbEl.appendChild(el); keyEls[m] = el;
    if (i && whites[i] - whites[i - 1] === 2) {
      const b = document.createElement('div');
      b.className = 'black-key'; b.style.left = (i * w - w * 0.31) + '%'; b.style.width = (w * 0.62) + '%';
      kbEl.appendChild(b); keyEls[m - 1] = b;
    }
  });
  $('oct-now').textContent = noteName(kbLow);
  markKeys();
}
function markKeys() {
  for (const k in keyEls) {
    const m = +k, inn = inScale(m), c = keyEls[k].classList, plain = scaleName === 'chromatic';
    c.toggle('in', inn && !plain); c.toggle('root', inn && !plain && ((m - keyRoot) % 12 + 12) % 12 === 0); c.toggle('out', lockScale && !inn);
  }
}
let kbRect = null;
function keyAt(x, y) {
  const r = kbRect, w = r.width / whites.length, px = x - r.left;
  if (y < r.top - 30 || y > r.bottom + 40) return null;
  const i = Math.min(whites.length - 1, Math.max(0, Math.floor(px / w)));
  const fy = Math.min(1, Math.max(0, (y - r.top) / r.height));
  if (fy < 0.62) {
    const near = Math.round(px / w);
    if (near > 0 && near < whites.length && whites[near] - whites[near - 1] === 2 && Math.abs(px - near * w) < w * 0.31) return { key: whites[near] - 1, vel: vel(fy / 0.62) };
  }
  return { key: whites[i], vel: vel(fy) };
}
function vel(f) { return touchVol ? 0.5 + 0.5 * Math.min(1, f * 1.15) : 1; }
kbEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  kbRect = kbEl.getBoundingClientRect();
  try { kbEl.setPointerCapture(e.pointerId); } catch (err) {}
  const k = keyAt(e.clientX, e.clientY); if (!k) return;
  touches.set(e.pointerId, k.key); pressKey(k.key, k.vel);
});
kbEl.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  const was = touches.get(e.pointerId), k = keyAt(e.clientX, e.clientY);
  if (!k || k.key === was) return;
  touches.set(e.pointerId, k.key);
  if (synth.mono) { pressKey(k.key, k.vel); releaseKey(was, true); }
  else { releaseKey(was, true); pressKey(k.key, k.vel); }
});
function lift(e) { if (!touches.has(e.pointerId)) return; const k = touches.get(e.pointerId); touches.delete(e.pointerId); releaseKey(k); }
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => kbEl.addEventListener(t, lift));
kbEl.addEventListener('contextmenu', e => e.preventDefault());

function setOct(o) { kbOct = Math.min(7, Math.max(1, o)); buildKeys(); }
$('oct-dn').addEventListener('click', () => setOct(kbOct - 1));
$('oct-up').addEventListener('click', () => setOct(kbOct + 1));
const paintZoom = segment('kb-zoom', v => { kbCount = +v; store.set('axiom-keys', kbCount); buildKeys(); });

const KB_MAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };
const typed = new Map();
const typing = e => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
window.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
  const c = e.key.toLowerCase();
  if (c === 'z') { setOct(kbOct - 1); return; }
  if (c === 'x') { setOct(kbOct + 1); return; }
  if (c === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('btn-play-seq').click(); return; }
  if (KB_MAP[c] === undefined || typed.has(c)) return;
  const m = 12 * (kbOct + 1) + KB_MAP[c]; typed.set(c, m); pressKey(m);
});
window.addEventListener('keyup', e => { const c = e.key.toLowerCase(); if (typed.has(c)) { releaseKey(typed.get(c)); typed.delete(c); } });
function guard() { typed.clear(); touches.clear(); fingers.clear(); Array.from(downKeys.keys()).forEach(k => { if (!latched.has(k)) endKey(k); }); }
window.addEventListener('blur', guard);
document.addEventListener('visibilitychange', () => { if (document.hidden) guard(); else if (ctx && ctx.state !== 'running') ctx.resume(); });

/* ---------- play page ---------- */
function chips(id, names, pick) {
  $(id).innerHTML = names.map(n => '<button data-v="' + n + '">' + n[0].toUpperCase() + n.slice(1) + '</button>').join('');
  return segment(id, pick);
}
const paintChord = chips('chord-row', Object.keys(CHORDS), v => { letGo(); chordOn = v !== 'off'; if (chordOn) chordType = v; toggle('tog-chord', chordOn); });
document.querySelector('#chord-row [data-v=scale]').textContent = 'From the scale';
function setChord(on) { letGo(); chordOn = on; toggle('tog-chord', on); paintChord(on ? chordType : 'off'); if (on && synth.mono) { synth.mono = false; renderSound(); } }
$('tog-chord').addEventListener('click', () => setChord(!chordOn));
const paintArp = chips('arp-mode', ['off', 'up', 'down', 'up and down', 'random', 'as played'], v => { if (v !== 'off') arp.mode = v; setArp(v !== 'off'); });
function setArp(on) { letGo(); arp.on = on; toggle('tog-arp', on); paintArp(on ? arp.mode : 'off'); }
$('tog-arp').addEventListener('click', () => setArp(!arp.on));
const paintRate = segment('arp-rate', v => { arp.rate = +v; if (ctx) arpAlign(); });
const paintArpOct = segment('arp-oct', v => { arp.octaves = +v; });
$('tog-hold').addEventListener('click', () => { hold = !hold; if (!hold) Array.from(latched).forEach(endKey); toggle('tog-hold', hold); });
$('tog-lock').addEventListener('click', () => { letGo(); lockScale = !lockScale; toggle('tog-lock', lockScale); markKeys(); });
$('tog-mono').addEventListener('click', () => { letGo(); synth.mono = !synth.mono; if (synth.mono && chordOn) setChord(false); toggle('tog-mono', synth.mono); });
$('tog-touch').addEventListener('click', () => { touchVol = !touchVol; toggle('tog-touch', touchVol); });
function setBig(on) { $('deck').classList.toggle('big', on); toggle('tog-big', on); letGo(); resizeCanvas(); }
$('tog-big').addEventListener('click', () => setBig(!$('deck').classList.contains('big')));

function strip(id, spring, fn) {
  const el = $(id); let on = false, val = spring ? 0.5 : 0;
  const set = p => { val = Math.min(1, Math.max(0, p)); el.style.setProperty('--p', val); el.setAttribute('aria-valuenow', Math.round(spring ? (val - 0.5) * 200 : val * 100)); fn(val); };
  const at = e => { const r = el.getBoundingClientRect(); set((e.clientX - r.left - 15) / (r.width - 30)); };
  let x0 = 0;
  el.addEventListener('pointerdown', e => { e.preventDefault(); on = true; x0 = e.clientX; try { el.setPointerCapture(e.pointerId); } catch (err) {} if (!spring) at(e); });
  // Bend counts from where the thumb lands, so touching it never jumps the pitch
  el.addEventListener('pointermove', e => { if (!on) return; if (spring) set(0.5 + (e.clientX - x0) / el.clientWidth * 1.4); else at(e); });
  const end = () => { if (on && spring) set(0.5); on = false; };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, end));
  el.addEventListener('keydown', e => { const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key]; if (d) { e.preventDefault(); set(val + d); } });
  el.addEventListener('keyup', () => { if (spring) set(0.5); });
  return set;
}
function setBend(cents) { if (initAudio()) bendSrc.offset.setTargetAtTime(cents, ctx.currentTime, 0.008); }
const setBendStrip = strip('strip-bend', true, p => setBend((p - 0.5) * 400));
strip('strip-wheel', false, p => { if (initAudio()) wheelGain.gain.setTargetAtTime(p * 70, ctx.currentTime, 0.02); });

/* tilt */
let tiltMode = 'off', tiltSeen = false, tiltZero = null;
const paintTilt = segment('tilt', async v => {
  if (tiltMode === 'bend') setBend(0);
  tiltMode = v; tiltSeen = false; tiltZero = null;
  window.removeEventListener('deviceorientation', onTilt);
  if (v === 'off') return;
  const D = window.DeviceOrientationEvent;
  if (!D) { setStatus('This device has no tilt sensor'); tiltMode = 'off'; paintTilt('off'); return; }
  if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') throw 0; } catch (e) { setStatus('Tilt was not allowed'); tiltMode = 'off'; paintTilt('off'); return; } }
  initAudio();
  window.addEventListener('deviceorientation', onTilt);
  setStatus('Tilt side to side to move the ' + (v === 'filter' ? 'filter' : 'pitch'));
  setTimeout(() => { if (tiltMode !== 'off' && !tiltSeen) { setStatus('No tilt signal from this device'); tiltMode = 'off'; paintTilt('off'); } }, 2500);
});
function onTilt(e) {
  if (e.gamma == null) return;
  tiltSeen = true;
  const a = (screen.orientation && screen.orientation.angle) || 0;
  const side = a === 90 ? e.beta : a === 270 ? -e.beta : e.gamma;
  if (tiltZero == null) tiltZero = side;
  const n = Math.max(-1, Math.min(1, (side - tiltZero) / 35));
  if (tiltMode === 'filter') setParam(knobBy.cutoff, fromNorm(knobBy.cutoff, 0.55 + n * 0.45));
  else setBend((Math.abs(n) < 0.08 ? 0 : n) * 200);
}

/* MIDI, only where the browser has it */
if (navigator.requestMIDIAccess) {
  $('btn-midi').hidden = false;
  $('btn-midi').addEventListener('click', async () => {
    try {
      const midi = await navigator.requestMIDIAccess(); initAudio();
      const wire = () => { let n = 0; midi.inputs.forEach(i => { n++; i.onmidimessage = m => {
        const [s, d1, d2] = m.data, t = s & 0xf0;
        if (t === 0x90 && d2) pressKey(d1, 0.3 + 0.7 * d2 / 127);
        else if (t === 0x80 || t === 0x90) releaseKey(d1);
        else if (t === 0xe0) setBend(((d2 << 7 | d1) - 8192) / 8192 * 200);
        else if (t === 0xb0 && d1 === 1) wheelGain.gain.setTargetAtTime(d2 / 127 * 70, ctx.currentTime, 0.02);
      }; }); setStatus(n ? n + (n === 1 ? ' MIDI input' : ' MIDI inputs') + ' connected' : 'No MIDI keyboard found. Plug one in.'); };
      midi.onstatechange = wire; wire();
    } catch (e) { setStatus('MIDI was not allowed'); }
  });
}

/* ---------- grids ---------- */
const stepRows = [], drumRows = [];
function buildGrid(host, rows, names, which, hear) {
  const n = names.length;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'), label = document.createElement('button');
    el.className = 'g-row'; label.textContent = names[i]; label.addEventListener('click', () => hear(i));
    el.appendChild(label);
    const cells = [];
    for (let s = 0; s < SEQ_STEPS; s++) {
      const c = document.createElement('div');
      c.className = 'cell' + (Math.floor(s / 4) % 2 === 0 ? ' down' : '');
      c.dataset.r = i; c.dataset.s = s; el.appendChild(c); cells.push(c);
    }
    rows[i] = { el, label, cells };
  }
  (which === 'grid' ? rows.slice().reverse() : rows).forEach(r => host.appendChild(r.el));
  // Tap one, or drag sideways to paint a run
  let paint = null, start = null;
  const put = c => {
    const r = +c.dataset.r, s = +c.dataset.s, g = patterns[patIndex][which];
    if (g[r][s] === paint) return;
    g[r][s] = paint; c.classList.toggle('on', paint); renderPats();
    if (paint && !seqPlaying) hear(r);
  };
  host.addEventListener('pointerdown', e => { const c = e.target.closest('.cell'); if (c) { start = { c, x: e.clientX, y: e.clientY }; paint = null; } });
  host.addEventListener('pointermove', e => {
    if (!start) return;
    if (paint === null) { if (Math.abs(e.clientX - start.x) < 8) return; paint = !start.c.classList.contains('on'); put(start.c); }
    const c = document.elementFromPoint(e.clientX, e.clientY);
    if (c && c.classList.contains('cell') && host.contains(c) && c.dataset.r === start.c.dataset.r) put(c);
  });
  host.addEventListener('pointerup', () => { if (start && paint === null) { paint = !start.c.classList.contains('on'); put(start.c); } start = null; });
  host.addEventListener('pointercancel', () => { start = null; });
}
buildGrid($('step-grid'), stepRows, SEQ_NOTES.map(n => n.name), 'grid', r => {
  if (!initAudio()) return;
  const v = createVoice(SEQ_NOTES[r].midi, ctx.currentTime, seqSound || snapshot(synth)); releaseVoice(v, ctx.currentTime + 0.18);
});
buildGrid($('drum-grid'), drumRows, DRUMS, 'drums', r => { if (initAudio()) drumHit(r, ctx.currentTime); });
// Holding a drum name mutes it
drumRows.forEach((r, i) => {
  let t = null;
  r.label.addEventListener('pointerdown', () => { t = setTimeout(() => { drumMutes[i] = !drumMutes[i]; r.label.classList.toggle('muted', drumMutes[i]); setStatus(DRUMS[i] + (drumMutes[i] ? ' muted' : ' back in')); }, 450); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => r.label.addEventListener(n, () => clearTimeout(t)));
  r.label.addEventListener('contextmenu', e => e.preventDefault());
});
function renderGrids() {
  const p = patterns[patIndex];
  stepRows.forEach((r, i) => r.cells.forEach((c, s) => c.classList.toggle('on', p.grid[i][s])));
  drumRows.forEach((r, i) => { r.cells.forEach((c, s) => c.classList.toggle('on', p.drums[i][s])); r.label.classList.toggle('muted', drumMutes[i]); });
  renderPats();
}
document.querySelectorAll('.pats').forEach(el => {
  el.innerHTML = ['A', 'B', 'C', 'D'].map((n, i) => '<button class="btn" data-pat="' + i + '" aria-label="Pattern ' + n + '">' + n + '</button>').join('') + '<button class="btn" data-copy aria-label="Copy to the next pattern">Copy</button><button class="btn" data-chain aria-label="Play the filled patterns in order">Chain</button>';
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pat != null) { patIndex = +b.dataset.pat; if (seqPlaying && !chain) nextPat = patIndex; else if (!seqPlaying) playPat = patIndex; renderGrids(); }
    else if (b.hasAttribute('data-copy')) {
      pushUndo(); const to = (patIndex + 1) % 4; patterns[to] = JSON.parse(JSON.stringify(patterns[patIndex])); patIndex = to; if (!chain) nextPat = to; renderGrids(); setStatus('Copied to pattern ' + 'ABCD'[to]);
    } else { chain = !chain; if (!chain) nextPat = patIndex; renderPats(); setStatus(chain ? 'Filled patterns play one after another' : 'One pattern repeats'); }
  });
});
let shownPat = -1;
function renderPats() {
  document.querySelectorAll('.pats').forEach(el => {
    el.querySelectorAll('[data-pat]').forEach(b => { const i = +b.dataset.pat; b.classList.toggle('on', i === patIndex); b.classList.toggle('filled', patternFilled(patterns[i])); b.classList.toggle('sounding', seqPlaying && i === shownPat); });
    el.querySelector('[data-chain]').classList.toggle('on', chain);
  });
}
let uiStep = -1;
function setCurrentStep(step) {
  if (uiStep === step) return;
  [stepRows, drumRows].forEach(rows => rows.forEach(r => { if (uiStep >= 0) r.cells[uiStep].classList.remove('now'); if (step >= 0) r.cells[step].classList.add('now'); }));
  uiStep = step;
}

/* ---------- transport ---------- */
function onSeqState() {
  document.querySelector('#btn-play-seq span').textContent = seqPlaying ? 'Stop' : 'Play';
  $('btn-play-seq').classList.toggle('playing', seqPlaying);
  $('band-play').textContent = seqPlaying ? 'Stop' : 'Play'; $('band-play').classList.toggle('on', seqPlaying);
  if (!seqPlaying) { setCurrentStep(-1); shownPat = -1; renderPats(); }
  keepAwake(seqPlaying);
}
['btn-play-seq', 'band-play'].forEach(id => $(id).addEventListener('click', () => { if (seqPlaying) stopSeq(); else startSeq(); }));
const bpmInput = $('bpm-input');
function onBpm() { bpmInput.value = bpm; }
bpmInput.addEventListener('change', () => setBpm(+bpmInput.value));
bpmInput.addEventListener('keydown', e => { if (e.key === 'Enter') bpmInput.blur(); });
[['bpm-dn', -1], ['bpm-up', 1]].forEach(([id, d]) => {
  let t = null; const go = () => setBpm(bpm + d), stop = () => { clearTimeout(t); clearInterval(t); t = null; };
  $(id).addEventListener('pointerdown', () => { stop(); t = setTimeout(() => { t = setInterval(go, 60); }, 400); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => $(id).addEventListener(n, stop));
  $(id).addEventListener('click', go); $(id).addEventListener('contextmenu', e => e.preventDefault());
});
let taps = [];
$('btn-tap').addEventListener('pointerdown', () => {
  const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 1800) taps = [];
  taps.push(t); taps = taps.slice(-5);
  if (taps.length > 1) setBpm(60000 / ((t - taps[0]) / (taps.length - 1))); else setStatus('Keep tapping in time');
});
let wake = null;
function keepAwake(on) {
  if (!navigator.wakeLock) return;
  if (on && !wake) navigator.wakeLock.request('screen').then(w => { wake = w; w.addEventListener('release', () => { wake = null; }); if (!seqPlaying) w.release(); }).catch(() => {});
  else if (!on && wake) wake.release();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && seqPlaying) keepAwake(true); });

/* ---------- steps and drums settings ---------- */
const paintSeqSound = segment('seq-sound', v => { seqSound = v === 'own' ? snapshot(synth) : null; setStatus(seqSound ? 'Steps keep this sound. Change the keys freely.' : 'Steps follow the keys'); });
function slider(id, fn) { $(id).addEventListener('input', () => { fn(+$(id).value); paintSliders(); }); }
slider('swing', v => { swing = v / 100; });
slider('gate', v => { gate = v / 100; });
slider('drum-vol', v => { drumLevel = v / 100; applyFx(); });
function paintSliders() { [['swing', swing], ['gate', gate], ['drum-vol', drumLevel]].forEach(([id, v]) => { $(id).value = Math.round(v * 100); $(id + '-v').textContent = pct(v); }); }
$('kit-seg').innerHTML = Object.keys(KITS).map(k => '<button data-v="' + k + '">' + k + '</button>').join('');
const paintKit = segment('kit-seg', v => { kit = v; });
function fillGroove(name) { const g = GROOVES[name]; patterns[patIndex].drums = DRUMS.map((_, i) => Array.from({ length: SEQ_STEPS }, (_, s) => !!g && (g[i] || '')[s] === 'x')); }
$('groove-row').innerHTML = Object.keys(GROOVES).map(n => '<button data-v="' + n + '">' + n + '</button>').join('');
$('groove-row').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pushUndo(); fillGroove(b.dataset.v); renderGrids(); if (!seqPlaying) startSeq(); } });
$('btn-clear-seq').addEventListener('click', () => { pushUndo(); patterns[patIndex].grid = blankPattern().grid; renderGrids(); });
$('btn-clear-drums').addEventListener('click', () => { pushUndo(); patterns[patIndex].drums = blankPattern().drums; renderGrids(); });

/* ---------- loops ---------- */
function onRecState() { ['btn-record', 'btn-record2'].forEach(id => { $(id).classList.toggle('on', recording); $(id).querySelector('span').textContent = recording ? 'Stop' : 'Record'; }); }
['btn-record', 'btn-record2'].forEach(id => $(id).addEventListener('click', () => {
  if (!recording) { startRecording(); return; }
  if (id === 'btn-record') saveLoop(); else { stopRecording(); setStatus('Stopped. Tap Save loop to keep it.'); }
}));
$('btn-save-loop').addEventListener('click', saveLoop);
$('btn-clear-rec').addEventListener('click', () => { stopRecording(); recNotes = []; setStatus('Recording discarded'); });
$('tog-fit').addEventListener('click', () => { loopFit = !loopFit; toggle('tog-fit', loopFit); });
function renderLoops() {
  $('loops-row').innerHTML = loops.length ? loops.map(l => '<div class="item' + (l.muted ? ' muted' : '') + '" data-id="' + l.id + '"><div><strong>' + esc(l.name) + '</strong><span>' + l.notes.length + (l.notes.length === 1 ? ' note, ' : ' notes, ') + l.length.toFixed(1) + ' s</span></div><input type="range" min="0" max="120" value="' + Math.round(l.level * 100) + '" aria-label="Volume of ' + esc(l.name) + '"><button class="btn small" data-act="mute">' + (l.muted ? 'Unmute' : 'Mute') + '</button><button class="btn small" data-act="del">Delete</button></div>').join('') : '<p class="empty">No loops yet. Tap Record and play some keys.</p>';
}
$('loops-row').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = +b.closest('.item').dataset.id;
  if (b.dataset.act === 'mute') { const l = loops.find(x => x.id === id); l.muted = !l.muted; } else loops = loops.filter(x => x.id !== id);
  renderLoops();
});
$('loops-row').addEventListener('input', e => { const l = loops.find(x => x.id === +e.target.closest('.item').dataset.id); if (l) l.level = e.target.value / 100; });

let takeT0 = 0, takeOn = false;
$('btn-take').addEventListener('click', async () => {
  const b = $('btn-take');
  if (!takeOn) { if (!startTake()) return; takeOn = true; takeT0 = Date.now(); b.classList.add('on'); b.querySelector('span').textContent = 'Stop and save'; setStatus('Recording a WAV of everything you hear'); return; }
  takeOn = false; b.classList.remove('on'); b.querySelector('span').textContent = 'Start WAV'; b.disabled = true; $('take-info').textContent = 'Saving';
  try {
    const blob = await stopTake(), d = new Date(), z = n => String(n).padStart(2, '0');
    const name = 'axiom-eight-v4-take-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()) + '.wav';
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $('take-info').textContent = (blob.size / 1048576).toFixed(1) + ' MB'; setStatus('Saved ' + name);
  } catch (e) { $('take-info').textContent = ''; setStatus('That take could not be saved'); }
  b.disabled = false;
});

/* ---------- songs: save, load, undo, links ---------- */
const packRows = rows => rows.map(r => parseInt(r.map(b => b ? 1 : 0).join(''), 2).toString(16).padStart(4, '0')).join('');
const unpackRows = (s, n) => Array.from({ length: n }, (_, i) => (parseInt(String(s).substr(i * 4, 4), 16) || 0).toString(2).padStart(16, '0').slice(-16).split('').map(c => c === '1'));
const slim = o => { const r = {}; PARAM_KEYS.forEach(k => { if (o[k] !== SOUND_DEFAULTS[k]) r[k] = typeof o[k] === 'number' ? +o[k].toPrecision(4) : o[k]; }); return r; };
function cleanSound(o) {
  const r = {}; o = o && typeof o === 'object' ? o : {};
  PARAM_KEYS.forEach(k => {
    const d = SOUND_DEFAULTS[k], v = o[k]; r[k] = d;
    if (typeof v !== typeof d) return;
    if (typeof d === 'number') { const kn = knobBy[k]; if (isFinite(v)) r[k] = kn ? Math.min(kn.max, Math.max(kn.min, v)) : v; }
    else if (typeof d === 'boolean') r[k] = v;
    else if ((k === 'lfoDest' ? ['filter', 'pitch', 'volume'] : ['sawtooth', 'square', 'sine', 'triangle']).includes(v)) r[k] = v;
  });
  return r;
}
function exportSong(withLoops) {
  const o = { v: 4, n: soundName, s: slim(synth), q: seqSound ? slim(seqSound) : 0, b: bpm, w: swing, g: gate, dl: drumLevel, k: kit, kr: keyRoot, sc: scaleName, ro: rowOct,
    p: patterns.map(p => packRows(p.grid) + packRows(p.drums)), i: patIndex, c: chain, m: drumMutes.map(x => x ? 1 : 0).join('') };
  if (withLoops) o.l = loops.map(l => ({ name: l.name, notes: l.notes, length: l.length, params: l.params, muted: l.muted, level: l.level, fit: l.fit }));
  return o;
}
const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
function importSong(o) {
  if (!o || o.v !== 4 || !Array.isArray(o.p)) return false;
  soundName = String(o.n || 'Sound').slice(0, 24);
  const s = cleanSound(o.s); homeSound = Object.assign({}, s); applyParams(s);
  seqSound = o.q ? cleanSound(o.q) : null;
  swing = num(o.w, 0, 0.6, 0); gate = num(o.g, 0.1, 2, 0.8); drumLevel = num(o.dl, 0, 1.2, 0.8); kit = KITS[o.k] ? o.k : 'Tight';
  keyRoot = Math.round(num(o.kr, 0, 11, 0)); scaleName = SCALES[o.sc] ? o.sc : 'major'; rowOct = Math.round(num(o.ro, 1, 6, 4));
  patterns = [0, 1, 2, 3].map(i => ({ grid: unpackRows((o.p[i] || '').slice(0, 32), SEQ_ROWS), drums: unpackRows((o.p[i] || '').slice(32), DRUMS.length) }));
  patIndex = Math.round(num(o.i, 0, 3, 0)); chain = !!o.c; drumMutes = DRUMS.map((_, i) => String(o.m || '')[i] === '1');
  if (seqPlaying) nextPat = patIndex; else playPat = patIndex;
  if (!bandLocked()) setBpm(num(o.b, 40, 240, 120));
  if (Array.isArray(o.l)) {
    const now = ctx ? ctx.currentTime : 0;
    loops = o.l.filter(l => l && Array.isArray(l.notes) && l.length > 0).map(l => ({ id: ++loopCounter, name: String(l.name), notes: l.notes.map(n => ({ midi: n.midi, t: n.t, dur: n.dur, vel: n.vel })), length: l.length, params: cleanSound(l.params), muted: !!l.muted, level: num(l.level, 0, 1.2, 1), fit: !!l.fit, iterStart: now + 0.1, idx: 0 }));
    renderLoops();
  }
  applyScale(); renderSettings(); renderGrids(); applyFx();
  return true;
}
function renderSettings() { paintSliders(); paintKit(kit); paintSeqSound(seqSound ? 'own' : 'keys'); }

const undos = [];
function pushUndo() { undos.push(exportSong(false)); if (undos.length > 20) undos.shift(); paintUndo(); }
function paintUndo() { document.querySelectorAll('.undo').forEach(b => { b.disabled = !undos.length; }); }
document.querySelectorAll('.undo').forEach(b => b.addEventListener('click', () => { const u = undos.pop(); if (u) importSong(u); paintUndo(); }));

let mySongs = store.get('axiom-v4-songs', []);
function renderSongs() {
  $('song-list').innerHTML = mySongs.length ? mySongs.map((s, i) => '<div class="item" data-i="' + i + '"><div><strong>' + esc(s.name) + '</strong><span>' + s.song.b + ' bpm, ' + NOTE_NAMES[s.song.kr] + ' ' + esc(s.song.sc) + '</span></div><button class="btn small" data-act="load">Load</button><button class="btn small" data-act="del">Delete</button></div>').join('') : '<p class="empty">Songs you save on this phone show up here, loops included.</p>';
}
$('song-save').addEventListener('click', () => {
  const name = $('song-name').value.trim(); if (!name) { setStatus('Type a name first, then tap Save song'); $('song-name').focus(); return; }
  mySongs = [{ name, song: exportSong(true) }].concat(mySongs.filter(s => s.name !== name));
  if (!store.set('axiom-v4-songs', mySongs)) { setStatus('This browser would not save it'); return; }
  $('song-name').value = ''; $('song-name').blur(); renderSongs(); setStatus(name + ' saved');
});
$('song-list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const i = +b.closest('.item').dataset.i;
  if (b.dataset.act === 'load') { pushUndo(); initAudio(); importSong(mySongs[i].song); setStatus(mySongs[i].name + ' loaded'); }
  else { const n = mySongs[i].name; mySongs.splice(i, 1); store.set('axiom-v4-songs', mySongs); renderSongs(); setStatus(n + ' deleted'); }
});
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
$('btn-link').addEventListener('click', async () => {
  const url = location.href.split('#')[0] + '#s=' + enc(exportSong(false));
  try { await navigator.clipboard.writeText(url); setStatus('Song link copied. Loops stay on this phone.'); }
  catch (e) {
    const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (err) {} t.remove();
    setStatus(ok ? 'Song link copied. Loops stay on this phone.' : 'The browser would not copy the link');
  }
});

/* ---------- demo mode, 50 templates ---------- */
let demoCount = 0, demoAt = -1, demoDrums = true;
const paintDemoDrums = segment('demo-drums', v => { demoDrums = v === 'on'; });
$('demo-pick').innerHTML = '<option value="">Choose one of 50</option>' + DEMO_TEMPLATES.map((t, i) => '<option value="' + i + '">' + t.name + ', ' + t.genre + '</option>').join('');
function randomizePresetParams(template) {
  const base = PRESETS.find(p => p.name === template.preset) || PRESETS[0];
  const jitter = (v, pct) => Math.max(0, v + (Math.random() - 0.5) * 2 * v * pct);
  return Object.assign({}, SOUND_DEFAULTS, {
    wave: base.wave,
    attack: Math.min(2, jitter(base.attack, 0.5)),
    decay: Math.min(2, jitter(base.decay, 0.4)),
    sustain: Math.min(1, jitter(base.sustain, 0.3)),
    release: Math.min(4, jitter(base.release, 0.4)),
    cutoff: Math.min(18000, Math.max(80, jitter(base.cutoff, 0.4))),
    resonance: Math.min(25, Math.max(0.1, jitter(base.resonance, 0.5))),
    reverb: Math.min(1, jitter(base.reverb, 0.5)),
    delay: Math.min(1, jitter(base.delay, 0.6)),
    volume: base.volume
  });
}

function fireDemo(index) {
  if (!initAudio()) return;
  pushUndo();
  demoCount++;
  demoAt = index != null ? index : (demoAt + 1) % DEMO_TEMPLATES.length;
  const t = DEMO_TEMPLATES[demoAt];
  $('demo-counter').textContent = String(demoCount).padStart(2, '0');
  $('demo-pick').value = demoAt;
  if (!bandLocked()) setBpm(Math.floor(t.bpmRange[0] + Math.random() * (t.bpmRange[1] - t.bpmRange[0] + 1)));
  const roots = [48, 50, 52, 53, 55, 57], root = roots[Math.floor(Math.random() * roots.length)];
  keyRoot = root % 12; rowOct = 3; scaleName = t.scale; applyScale();
  patterns[patIndex].grid = genPattern(t.rhythmStyle, t.rowFocus, t.density);
  if (demoDrums) fillGroove(STYLE_GROOVE[t.rhythmStyle]); else patterns[patIndex].drums = blankPattern().drums;
  seqSound = null; chain = false; renderSettings();
  const p = randomizePresetParams(t); soundName = t.preset; homeSound = Object.assign({}, p); applyParams(p);
  renderGrids();
  $('demo-song-name').textContent = t.name;
  $('demo-song-meta').textContent = t.genre + ', ' + bpm + ' bpm, ' + NOTE_NAMES[keyRoot] + ' ' + t.scale;
  setStatus(t.name + ', ' + t.genre);
  if (seqPlaying) restartSeqFromTop(); else startSeq();
}
$('btn-demo').addEventListener('click', () => fireDemo());
$('demo-pick').addEventListener('change', e => { if (e.target.value !== '') fireDemo(+e.target.value); });

/* ---------- the window: drag it to move the filter, watch the sound ---------- */
const canvas = $('osc-viz'), c2 = canvas.getContext('2d');
let gw = 0, gh = 0, vizBuf = null;
function resizeCanvas() {
  const d = window.devicePixelRatio || 1; gw = canvas.clientWidth; gh = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(gw * d)); canvas.height = Math.max(1, Math.round(gh * d)); c2.setTransform(d, 0, 0, d, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe($('glass'));
const glass = $('glass');
let glassFinger = null;
function glassMove(e) {
  const r = glass.getBoundingClientRect();
  setParam(knobBy.cutoff, fromNorm(knobBy.cutoff, (e.clientX - r.left) / r.width));
  const y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top - 34) / (r.height - 58)));
  setParam(knobBy.resonance, fromNorm(knobBy.resonance, y));
  setStatus('Cutoff ' + knobBy.cutoff.f(synth.cutoff) + ', resonance ' + knobBy.resonance.f(synth.resonance));
}
glass.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); glassFinger = e.pointerId; try { glass.setPointerCapture(e.pointerId); } catch (err) {} glassMove(e); });
glass.addEventListener('pointermove', e => { if (e.pointerId === glassFinger) glassMove(e); });
['pointerup', 'pointercancel'].forEach(t => glass.addEventListener(t, e => { if (e.pointerId === glassFinger) glassFinger = null; }));

/* The curve of a resonant low pass, worked out directly so it draws before any sound has started */
function lowpass(f) {
  const w = f / synth.cutoff, q = Math.max(0.5, Math.pow(10, synth.resonance / 20)), a = 1 - w * w, b = w / q;
  return 1 / Math.sqrt(a * a + b * b);
}
function frame() {
  requestAnimationFrame(frame);
  if (ctx && seqPlaying) {
    let q = null; while (uiQueue.length && uiQueue[0].time <= ctx.currentTime) q = uiQueue.shift();
    if (q) { if (q.pat !== shownPat) { shownPat = q.pat; renderPats(); } setCurrentStep(q.pat === patIndex ? q.step : -1); }
  }
  if (!gw) return;
  c2.clearRect(0, 0, gw, gh);
  const base = gh - 26, top = 34, span = base - top, K = knobBy.cutoff;
  c2.beginPath(); c2.moveTo(0, gh);
  for (let x = 0; x <= gw; x += 3) {
    const db = 20 * Math.log10(lowpass(fromNorm(K, x / gw)));
    c2.lineTo(x, base - Math.max(-0.4, Math.min(1.1, (db + 14) / 40)) * span);
  }
  c2.lineTo(gw, gh); c2.closePath(); c2.fillStyle = colors.hi; c2.fill();
  const cx = toNorm(K, Math.max(80, synth.cutoff)) * gw, cy = top + (1 - toNorm(knobBy.resonance, synth.resonance)) * (gh - 58);
  c2.fillStyle = colors.beat; c2.strokeStyle = colors.ink; c2.lineWidth = 2;
  c2.beginPath(); c2.arc(Math.min(gw - 12, Math.max(12, cx)), cy, 8, 0, 7); c2.fill(); c2.stroke();

  c2.lineWidth = 2.4; c2.lineJoin = 'round'; c2.beginPath();
  const mid = gh * 0.55;
  if (!ctx) { c2.moveTo(0, mid); c2.lineTo(gw, mid); }
  else {
    if (!vizBuf) vizBuf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(vizBuf);
    // Start on a rising edge so a held note stands still
    let z = 0; const n = 900; for (let i = 1; i < vizBuf.length - n; i++) if (vizBuf[i - 1] < 0 && vizBuf[i] >= 0) { z = i; break; }
    for (let i = 0; i < n; i += 2) { const x = i / (n - 2) * gw, y = mid - Math.max(-1, Math.min(1, vizBuf[z + i] * 1.5)) * gh * 0.3; if (i) c2.lineTo(x, y); else c2.moveTo(x, y); }
  }
  c2.stroke();
}

/* ---------- band sync, carried over from v3 (BLUE PHONE) ----------
   The server sends a clock and a loop state: tempo, epoch (server time where bar barOffset begins) and a pending
   change that lands on a bar line. While the loop runs, every pattern is one bar and starts on the shared bar line. */
const BAND_URL = (window.AXIOM_CONFIG && window.AXIOM_CONFIG.syncUrl) || '';
let bandRoom = null;
let bandCursor = 0;
let bandTrim = 0;

const bandBarMs = tempo => 240000 / tempo;
function bandPendingAt(s) { return s.epoch + (s.pending.atBar - s.barOffset) * bandBarMs(s.tempo); }
function bandBarTime(s, bar) {
  if (s.pending && bar >= s.pending.atBar) return bandPendingAt(s) + (bar - s.pending.atBar) * bandBarMs(s.pending.tempo);
  return s.epoch + (bar - s.barOffset) * bandBarMs(s.tempo);
}
function bandBarAt(s, t) {
  if (s.pending) { const at = bandPendingAt(s); if (t >= at) return s.pending.atBar + Math.floor((t - at) / bandBarMs(s.pending.tempo)); }
  return s.barOffset + Math.floor((t - s.epoch) / bandBarMs(s.tempo));
}
function bandTempoAt(s, bar) { return s.pending && bar >= s.pending.atBar ? s.pending.tempo : s.tempo; }

const bandClock = createServerClock({
  send: m => bandSync.send(m.type, m),
  onChange: () => renderBand()
});
const bandSync = createBoardSync({
  app: 'axiom', schema: 1, url: BAND_URL,
  exportState: () => null, loadState: () => false, applyChange: () => {},
  onStatus: s => {
    if (s === 'live') { bandClock.start(); bandBeat(); } else { bandClock.stop(); bandRoom = null; }
    renderBand();
  }
});
bandSync.on('pong', m => bandClock.pong(m));
bandSync.on('loop', m => {
  const s = m.state;
  bandRoom = s && typeof s.tempo === 'number' && s.tempo > 0 && typeof s.epoch === 'number' ? s : null;
  bandPhones = m.phones || 0;
  renderBand();
});
let bandPhones = 0;

// True while this phone should take its timing from the band.
function bandLocked() {
  return !!(bandRoom && bandRoom.playing && bandSync.status === 'live' && bandClock.synced);
}

function bandSchedule(now) {
  const sNow = bandClock.now();
  const sHorizon = sNow + LOOKAHEAD * 1000;
  if (bandCursor < sNow - 50 || bandCursor > sHorizon) bandCursor = sNow;
  const tempoNow = bandTempoAt(bandRoom, bandBarAt(bandRoom, sNow));
  if (tempoNow !== bpm) setBpm(tempoNow, true);
  const late = (bandTrim - 1000 * (ctx.outputLatency || 0)) / 1000;
  for (let bar = Math.max(bandBarAt(bandRoom, bandCursor), bandRoom.barOffset); bandBarTime(bandRoom, bar) < sHorizon; bar++) {
    const t0 = bandBarTime(bandRoom, bar);
    const ms = bandBarMs(bandTempoAt(bandRoom, bar));
    for (let step = 0; step < SEQ_STEPS; step++) {
      const t = t0 + step * ms / SEQ_STEPS;
      if (t < bandCursor || t >= sHorizon) continue;
      const when = Math.max(now, now + (t - sNow) / 1000 + late);
      if (step === 0) onBar(bar);
      scheduleStep(step, when);
    }
  }
  bandCursor = sHorizon;
}

// PLAY on this phone starts the band loop for the room when it is not running yet.
function bandOnPlay() {
  if (bandSync.status !== 'live') return;
  bandBeat();
  if (bandRoom && !bandRoom.playing) bandSync.send('transport', { action: 'start' });
}
function bandSendTempo(v) {
  if (bandSync.status === 'live' && bandRoom && v !== (bandRoom.pending || bandRoom).tempo) bandSync.send('transport', { action: 'tempo', tempo: v });
}
// A phone that is playing and on screen tells the server every 10 seconds. With no player the server stops the loop.
function bandBeat() {
  if (seqPlaying && bandSync.status === 'live' && document.visibilityState === 'visible') bandSync.send('beat');
}
setInterval(bandBeat, 10000);
document.addEventListener('visibilitychange', bandBeat);

function renderBand() {
  const st = bandSync.status;
  $('dot-band').classList.toggle('on', st === 'live');
  let text = st === 'off' ? 'Band off' : st === 'no room' ? 'Type a room code' : st;
  if (st === 'live') {
    text = bandPhones + (bandPhones === 1 ? ' phone' : ' phones') + ' in room, ';
    if (bandRoom && bandRoom.playing) text += seqPlaying ? 'locked to band at ' + bpm + ' bpm' : 'band is playing, tap Play here to join';
    else text += bandRoom && bandRoom.idle ? 'paused, no player' : 'band stopped, tap Play here to start';
  }
  document.getElementById('band-status').textContent = text;
  document.getElementById('band-clock').textContent = bandClock.synced ? 'Clock locked, trip ' + Math.round(bandClock.rtt) + ' ms' : 'Clock off';
}
setInterval(renderBand, 1000);

(function initBand() {
  if (!BAND_URL) return;
  $('tab-band').hidden = false;
  const roomEl = document.getElementById('band-room');
  roomEl.value = bandSync.room;
  roomEl.addEventListener('change', () => { roomEl.value = bandSync.setRoom(roomEl.value); });
  roomEl.addEventListener('keydown', e => { if (e.key === 'Enter') roomEl.blur(); });
  const trimEl = document.getElementById('band-trim');
  function setTrim(ms) {
    bandTrim = Math.min(300, Math.max(-300, Math.round(ms) || 0));
    try { localStorage.setItem('axiom-band-trim', String(bandTrim)); } catch (e) {}
    trimEl.textContent = (bandTrim > 0 ? '+' : '') + bandTrim + ' ms';
  }
  let saved = 0;
  try { saved = +localStorage.getItem('axiom-band-trim'); } catch (e) {}
  setTrim(saved);
  document.getElementById('band-trim-dn').addEventListener('click', () => setTrim(bandTrim - 5));
  document.getElementById('band-trim-up').addEventListener('click', () => setTrim(bandTrim + 5));
  bandSync.connect();
  renderBand();
})();


/* ---------- start ---------- */
buildSounds();
const autoKeys = () => window.innerWidth < 520 ? 10 : window.innerWidth < 1000 ? 14 : 21;
kbCount = store.get('axiom-keys', 0);
if (![7, 10, 14, 21].includes(kbCount)) kbCount = autoKeys();
window.addEventListener('resize', () => { if (!store.get('axiom-keys', 0) && autoKeys() !== kbCount) { kbCount = autoKeys(); paintZoom(kbCount); buildKeys(); } });
if (kbCount === 21) kbOct = 3;
paintZoom(kbCount); paintChord('off'); paintArp('off'); paintRate(1); paintArpOct(1); paintTilt('off'); paintDemoDrums('on');
toggle('tog-touch', touchVol); toggle('tog-fit', loopFit);
['tog-hold', 'tog-chord', 'tog-arp', 'tog-big', 'tog-lock'].forEach(id => toggle(id, false));
buildKeys(); chooseSound(PRESETS[0]); renderLoops(); renderSongs(); paintUndo(); resizeCanvas();

let opened = false;
if (location.hash.startsWith('#s=')) {
  try { opened = importSong(dec(location.hash.slice(3))); } catch (e) {}
  setStatus(opened ? 'Song opened from a link. Tap Play.' : 'That song link is damaged');
  history.replaceState(null, '', location.pathname + location.search);
}
if (!opened) opened = importSong(store.get('axiom-v4-session', null));
if (!opened) { applyScale(); renderSettings(); renderGrids(); }
showPage(store.get('axiom-page', 'sound'));
let lastSaved = '';
function autosave() { const s = exportSong(false), j = JSON.stringify(s); if (j !== lastSaved) { lastSaved = j; store.set('axiom-v4-session', s); } }
setInterval(autosave, 3000);
window.addEventListener('pagehide', autosave);
requestAnimationFrame(frame);
