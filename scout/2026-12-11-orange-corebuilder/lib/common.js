// Shared helpers for the three agents: load a game repo, rewrite the whole file, audit and repair.
const { ask, extractBetween } = require('./claude');
const gh = require('./github');

const MAX_REPAIRS = 3;
const RULES = 'Never use em dash characters anywhere, including comments. Never use a dark theme. Never put real personal names, real business names or real project names into game text. Never add daily challenge modes. Never add automatic camera zoom or view changes. Keep the window.GAME contract and every // CORE: section marker intact. Output the complete file between <html_file> and </html_file>. Nothing truncated, no placeholder comments standing in for code.';

async function loadGame(name) {
  const f = await gh.getFile(name, 'index.html');
  if (!f) throw new Error(`index.html not found in ${gh.OWNER()}/${name}`);
  const read = async (p) => {
    const x = await gh.getFile(name, p);
    if (!x) return null;
    try { return JSON.parse(x.text); } catch { return null; }
  };
  return { html: f.text, core: await read('handoff/core.json'), scores: await read('handoff/scores.json'), design: await read('handoff/design.json') };
}

async function rewrite(system, task, html) {
  const out = await ask({ system, prompt: `${task}\n\n<current>\n${html}\n</current>` });
  const next = extractBetween(out, '<html_file>', '</html_file>');
  if (!next) throw new Error('model returned no html_file block');
  return next.replace(/\u2014/g, '-');
}

// check(html) returns array of failed labels. Repairs until clean or out of passes.
async function auditRepair(system, html, check, log, context) {
  let missing = check(html);
  for (let i = 0; i < MAX_REPAIRS && missing.length; i++) {
    log(`audit missing ${missing.length}, repair pass ${i + 1}`);
    html = await rewrite(system, `${context}\n\nThis file fails these checks:\n${missing.map((m) => '- ' + m).join('\n')}\n\nFix every one without removing working features. Return the whole file.`, html);
    missing = check(html);
  }
  return { html, missing };
}

// Short game key for the score service, from the repo name: 2026-12-11-orange-catrun -> catrun
function gameKey(name) {
  const parts = String(name).split('-');
  const tail = parts.length > 4 ? parts.slice(4).join('-') : name;
  return tail.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'game';
}

module.exports = { RULES, loadGame, rewrite, auditRepair, gameKey, ask };
