// Static interrogation of a game file against the core spec.
// Each check returns true when the requirement is present.
const CHECKS = [
  ['viewport', 'viewport meta tag', (h) => /<meta[^>]+name=["']viewport["']/i.test(h)],
  ['raf', 'requestAnimationFrame loop', (h) => /requestAnimationFrame/.test(h)],
  ['game_obj', 'window.GAME global', (h) => /window\.GAME\s*=/.test(h)],
  ['stats', 'GAME.stats with score best level lives elapsed mode', (h) => /stats\s*[:=][\s\S]{0,300}score[\s\S]{0,300}best/.test(h)],
  ['bus', 'GAME.on and GAME.emit event bus', (h) => /\bon\s*[:(]/.test(h) && /\bemit\s*[:(]/.test(h)],
  ['register_mode', 'GAME.registerMode', (h) => /registerMode/.test(h)],
  ['classic', 'classic mode registered', (h) => /classic/.test(h)],
  ['add_score', 'GAME.addScore', (h) => /addScore/.test(h)],
  ['sfx', 'GAME.sfx sound hook', (h) => /sfx/.test(h)],
  ['theme_vars', 'CSS custom properties in :root', (h) => /:root\s*\{[^}]*--/.test(h)],
  ['touch', 'touch or pointer input', (h) => /(touchstart|pointerdown)/.test(h)],
  ['keys', 'keyboard input', (h) => /keydown/.test(h)],
  ['visibility', 'pause on visibilitychange', (h) => /visibilitychange/.test(h)],
  ['storage_guard', 'localStorage wrapped in try', (h) => /try\s*\{[^}]*localStorage/.test(h)],
  ['ev_start', 'emits start', (h) => /emit\(\s*['"]start['"]/.test(h)],
  ['ev_score', 'emits score', (h) => /emit\(\s*['"]score['"]/.test(h)],
  ['ev_gameover', 'emits gameover', (h) => /emit\(\s*['"]gameover['"]/.test(h)],
  ['ev_levelup', 'emits levelup', (h) => /emit\(\s*['"]levelup['"]/.test(h)],
  ...['CONFIG', 'THEME', 'STATE', 'MODES', 'INPUT', 'UPDATE', 'RENDER', 'AUDIO', 'STORY', 'SCORES'].map((m) => [
    'marker_' + m.toLowerCase(),
    'section marker // CORE:' + m,
    (h) => h.includes('// CORE:' + m)
  ]),
  ['no_dark', 'no dark page background', (h) => !/(body|:root)[^{]*\{[^}]*background(-color)?\s*:\s*#(0|1|2)[0-9a-f]{2,5}\b/i.test(h)],
  ['no_emdash', 'no em dash characters', (h) => !h.includes('\u2014')]
];

function interrogate(html) {
  const results = CHECKS.map(([id, label, fn]) => {
    let pass = false;
    try { pass = !!fn(html || ''); } catch { pass = false; }
    return { id, label, pass };
  });
  return { results, missing: results.filter((r) => !r.pass), score: results.filter((r) => r.pass).length + '/' + results.length };
}

module.exports = { interrogate };
