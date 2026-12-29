// BLUE PHONE EDIT 2026-12-28
// A Canticle for Pajamastan, the dungeon game, sound, version one. Every sound is made on the spot.
(function (root) {
  var ac = null, out, musicBus, muted = false, area = -1, heat = 0, next = 0, step = 0, noiseBuf;
  try { muted = localStorage.getItem('canticle-game-mute') === 'y'; } catch (e) {}
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var C = root.AudioContext || root.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; var cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.34; musicBus.connect(out); var dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = 0.33; fb.gain.value = 0.32; musicBus.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = ac.currentTime + 0.1;
  }
  function tone(type, f0, f1, t, vol, when, bus) { if (!ac) return; when = when || ac.currentTime; var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + t); g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(vol, when + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, when + t); o.connect(g); g.connect(bus || out); o.start(when); o.stop(when + t + 0.03); }
  function noise(f0, f1, t, vol, q, when, bus) { if (!ac) return; when = when || ac.currentTime; var s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = 'bandpass'; b.Q.value = q || 1; b.frequency.setValueAtTime(f0, when); b.frequency.exponentialRampToValueAtTime(f1, when + t); g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.0001, when + t); s.connect(b); b.connect(g); g.connect(bus || out); s.start(when, Math.random() * 0.5); s.stop(when + t + 0.03); }
  function chord(l, t, v) { l.forEach(function (f, i) { tone('triangle', f, f, t, v, ac.currentTime + i * 0.07); }); }
  var S = {
    swing: function () { noise(900, 2600, 0.12, 0.25, 1.2); }, shot: function () { noise(2600, 500, 0.13, 0.4, 0.8); tone('square', 420, 90, 0.1, 0.13); }, hit: function () { noise(1500, 300, 0.09, 0.5, 0.7); tone('sine', 190, 70, 0.1, 0.5); }, hurt: function () { tone('sawtooth', 260, 90, 0.2, 0.22); noise(700, 200, 0.14, 0.3); },
    kill: function () { tone('square', 330, 80, 0.2, 0.12); noise(1800, 260, 0.2, 0.26); }, dodge: function () { noise(500, 1900, 0.18, 0.2, 2); }, 'break': function () { noise(2400, 500, 0.18, 0.45, 0.6); tone('triangle', 240, 90, 0.12, 0.3); }, boom: function () { noise(420, 50, 0.55, 1, 0.5); tone('sine', 120, 30, 0.5, 0.8); }, slam: function () { noise(300, 60, 0.28, 0.6, 0.6); tone('sine', 110, 36, 0.25, 0.6); },
    fire: function () { noise(500, 1700, 0.35, 0.5, 0.8); tone('sawtooth', 150, 330, 0.25, 0.1); }, ice: function () { [1900, 2500, 3100].forEach(function (f, i) { tone('sine', f, f * 0.8, 0.3, 0.09, ac.currentTime + i * 0.04); }); }, zap: function () { tone('sawtooth', 1500, 110, 0.2, 0.17); noise(4200, 1200, 0.18, 0.28, 2); }, heal: function () { chord([523, 659, 784, 1047], 0.4, 0.13); }, cast: function () { tone('sine', 380, 780, 0.25, 0.12); },
    coin: function () { tone('square', 988, 988, 0.07, 0.07); tone('square', 1319, 1319, 0.16, 0.07, ac.currentTime + 0.06); }, item: function () { tone('triangle', 660, 660, 0.1, 0.2); tone('triangle', 880, 880, 0.16, 0.2, ac.currentTime + 0.08); }, rare: function () { chord([659, 831, 988, 1319, 1661], 0.7, 0.16); }, key: function () { chord([784, 988, 1319], 0.35, 0.16); }, page: function () { chord([392, 494, 587, 784, 988], 0.9, 0.15); },
    level: function () { chord([392, 523, 659, 784, 1047], 0.6, 0.2); }, quest: function () { chord([523, 659, 784, 1047, 1319], 0.8, 0.17); }, 'switch': function () { tone('square', 300, 220, 0.07, 0.17); noise(1400, 900, 0.05, 0.3); }, open: function () { noise(200, 420, 0.5, 0.45, 1); tone('triangle', 196, 392, 0.45, 0.2); }, seal: function () { noise(500, 90, 0.4, 0.8, 0.8); tone('square', 98, 60, 0.4, 0.2); }, warn: function () { tone('square', 880, 880, 0.07, 0.08); tone('square', 880, 880, 0.07, 0.08, ac.currentTime + 0.12); },
    pew: function () { tone('square', 700, 260, 0.11, 0.07); }, howl: function () { tone('sawtooth', 300, 620, 0.35, 0.08); tone('sawtooth', 620, 360, 0.5, 0.08, ac.currentTime + 0.33); }, roar: function () { tone('sawtooth', 150, 48, 0.8, 0.35); noise(300, 90, 0.7, 0.5, 0.6); }, reveal: function () { tone('sine', 900, 280, 0.25, 0.1); }, no: function () { tone('square', 180, 140, 0.13, 0.12); }, tap: function () { tone('triangle', 520, 640, 0.06, 0.15); }, down: function () { [392, 330, 262, 196].forEach(function (f, i) { tone('triangle', f, f, 0.45, 0.22, ac.currentTime + i * 0.2); }); }
  };
  // a quiet tune that builds itself, one mood for the camp and one for each area
  var MOOD = [{ root: 146.8, sc: [0, 2, 4, 7, 9], ch: [0, 5, 7, 5], bpm: 84 }, { root: 146.8, sc: [0, 1, 4, 5, 7, 8], ch: [0, 1, 0, 5], bpm: 92 }, { root: 130.8, sc: [0, 3, 5, 6, 7, 10], ch: [0, 3, 5, 3], bpm: 100 }, { root: 123.5, sc: [0, 2, 3, 7, 8], ch: [0, 8, 3, 7], bpm: 80 }, { root: 130.8, sc: [0, 2, 4, 6, 7, 9, 11], ch: [0, 2, 7, 2], bpm: 88 }];
  function music() {
    if (!ac || ac.state !== 'running' || area < 0) return; if (next < ac.currentTime - 1) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      var m = MOOD[area], beat = 60 / m.bpm / 2, bar = Math.floor(step / 16), c = m.ch[bar % 4], s = step % 16;
      if (s === 0) [0, 7, 12].forEach(function (i) { tone('triangle', m.root * Math.pow(2, (c + i) / 12), m.root * Math.pow(2, (c + i) / 12), beat * 15, 0.13, next, musicBus); });
      if (Math.random() < (s % 4 === 0 ? 0.75 : 0.3)) { var n = m.sc[Math.floor(Math.random() * m.sc.length)] + (Math.random() < 0.4 ? 24 : 12), f = m.root * Math.pow(2, n / 12); tone(area === 2 ? 'square' : 'sine', f, f, 0.5, area === 2 ? 0.08 : 0.22, next, musicBus); }
      if (heat > 0.05) { if (s % 4 === 0) tone('sine', 110, 42, 0.16, 0.8 * heat, next, musicBus); if (s % 2 === 1) noise(6000, 5000, 0.04, 0.22 * heat, 1, next, musicBus); if (s % 8 === 4) noise(1500, 700, 0.12, 0.45 * heat, 0.7, next, musicBus); if (s % 2 === 0) { var b = m.root / 2 * Math.pow(2, c / 12); tone('sawtooth', b, b, beat * 0.9, 0.16 * heat, next, musicBus); } }
      next += beat; step++;
    }
  }
  root.CanticleAudio = { start: start, play: function (n) { if (ac && S[n]) S[n](); }, mood: function (a) { area = a; }, heat: function (h) { heat += (h - heat) * 0.03; }, tick: music, muted: function () { return muted; }, mute: function (m) { muted = m; if (ac) out.gain.value = m ? 0 : 0.8; try { localStorage.setItem('canticle-game-mute', m ? 'y' : 'n'); } catch (e) {} }, hush: function (h) { if (ac) { if (h) ac.suspend(); else ac.resume(); } } };
})(window);
