// Agent 3: Design Agent. Sound, visuals that match the action, one coherent universe, story and canon, on-theme vocabulary.
const gh = require('../github');
const { mayPush } = require('../gate');
const { extractJson } = require('../claude');
const { interrogate } = require('../checklist');
const scores = require('./scores');
const { RULES, loadGame, rewrite, auditRepair, ask } = require('../common');

const SYSTEM = `You are the Design Agent, agent 3 of 3 in a game assembly line. Core Builder made the core, the Scores Agent added modes and the score hub. You make the game coherent, prettier and more fun.
Sound: fill GAME.sfx with Web Audio synthesized sounds (oscillators, noise, envelopes), no audio files. Every gameplay event gets a fitting sound. Add a mute toggle saved in localStorage inside try/catch. Start audio only after the first user gesture.
Visuals: everything drawn must make sense for what is happening. Light theme only, colors through the :root CSS variables and GAME.theme. Readable on a phone.
Universe: one setting, one protagonist, a clear goal or person to rescue, an antagonist or force if it fits. Write it as data in // CORE:STORY (title, setting, protagonist, goal, intro lines, campaign chapter titles and short chapter text, mode intro lines, game over lines). The campaign mode must follow the protagonist's story.
Vocabulary: all player-facing words follow the theme lexicon. Theme words used enough to feel the world, never so much it is a gimmick. No words from neighboring or opposing themes.
Gameplay: you may make small changes that serve the theme or fun. Never change score board ids, scoring rules, the mode list, or the score hub calls.
${RULES}`;

async function review(job, game) {
  const out = await ask({
    system: 'You are a game design reviewer. Reply with JSON only inside <json></json>. No em dashes.',
    prompt: `Review this game for coherence. Return {"title":"","setting":"","protagonist":"","goal":"","antagonist":"","themeWords":["words to use"],"offThemeWords":["player-facing words that break the theme, lowercase, single words"],"themeDensity":"too little | right | too much, with reason","soundMoments":["event: sound idea"],"visualIssues":[""],"storyGaps":[""],"campaignArc":["chapter titles in order"],"gameplayTweaks":["small changes that serve theme or fun"]}.\n\nScores handoff: ${JSON.stringify(game.scores || {}).slice(0, 3000)}\n\n${game.html.slice(0, 80000)}`,
    maxTokens: 5000
  });
  const r = extractJson(out);
  r.offThemeWords = (r.offThemeWords || []).map((w) => String(w).toLowerCase().trim()).filter((w) => /^[a-z]{3,}$/.test(w)).slice(0, 30);
  return r;
}

// Player-facing text: string literals and text between tags. Off-theme words are checked only there.
function visibleText(html) {
  const parts = [];
  html.replace(/>([^<>]{2,})</g, (_, t) => { parts.push(t); return _; });
  html.replace(/(['"`])((?:(?!\1)[^\\\n]|\\.){3,200})\1/g, (_, q, t) => { if (/\s/.test(t)) parts.push(t); return _; });
  return parts.join(' ').toLowerCase();
}

function check(plan, report) {
  return (html) => {
    const fails = [];
    if (!/AudioContext/.test(html)) fails.push('Web Audio synthesized sound in GAME.sfx');
    if (!/mute/i.test(html)) fails.push('mute toggle');
    const story = html.split('// CORE:STORY')[1] || '';
    if (!/protagonist/i.test(story.slice(0, 6000))) fails.push('story data with protagonist inside // CORE:STORY');
    const text = visibleText(html);
    for (const w of report.offThemeWords) if (new RegExp('\\b' + w + '\\b').test(text)) fails.push(`off-theme word "${w}" in player-facing text`);
    if (plan) for (const f of scores.check(plan)(html)) fails.push(f);
    else for (const r of interrogate(html).missing) fails.push('core spec: ' + r.label);
    return fails;
  };
}

async function step(job, save, log) {
  if (job.stage === 'queued') {
    const game = await loadGame(job.name);
    job.designReport = await review(job, game);
    if (!job.scoresPlan && game.scores && game.scores.modes) job.scoresPlan = { modes: game.scores.modes };
    log(`design review: ${job.designReport.setting || 'setting unset'}, density ${String(job.designReport.themeDensity || '').split(',')[0]}`);
    job.stage = 'building';
    return save();
  }

  if (job.stage === 'building') {
    const game = await loadGame(job.name);
    const context = `Game repo ${job.name}. Design review:\n${JSON.stringify(job.designReport, null, 2)}`;
    log('applying sound, visuals, story and vocabulary');
    let html = await rewrite(SYSTEM, `${context}\n\nApply the review: synthesized sounds for every event, visuals that match the action, the story and canon in // CORE:STORY, campaign tied to the protagonist, on-theme vocabulary at the right density, and the gameplay tweaks that fit.`, game.html);
    const r = await auditRepair(SYSTEM, html, check(job.scoresPlan, job.designReport), log, context);
    job.designAudit = { missing: r.missing };
    log(r.missing.length ? `audit left ${r.missing.length} gaps` : 'audit clean');
    job.html = r.html;
    job.stage = 'pushing';
    return save();
  }

  if (job.stage === 'pushing') {
    if (!(await mayPush(job, 'design', save, log))) return;
    await gh.putFile(job.name, 'index.html', job.html, 'design-agent: sound, visuals, story, theme');
    const handoff = {
      agent: 'design-agent',
      builtAt: new Date().toISOString(),
      repo: `${gh.OWNER()}/${job.name}`,
      review: job.designReport,
      auditGaps: job.designAudit ? job.designAudit.missing : [],
      next: { agent: null, status: 'line complete' }
    };
    await gh.putFile(job.name, 'handoff/design.json', JSON.stringify(handoff, null, 2) + '\n', 'design-agent: final handoff');
    log('pushed design pass, line complete');
    delete job.html;
    job.agent = 'complete';
    job.stage = 'done';
    job.doneAt = Date.now();
    return save();
  }
}

module.exports = { step };
