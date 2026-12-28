// Agent 2: Scores Agent. Interrogates which game modes exist, adds the missing ones, wires every mode into the score hub.
const gh = require('../github');
const { mayPush } = require('../gate');
const { extractJson } = require('../claude');
const { interrogate } = require('../checklist');
const { RULES, loadGame, rewrite, auditRepair, gameKey, ask } = require('../common');

const SCORE_REPO = () => process.env.SCORE_REPO || '2026-10-30-orange-scores';
const SCORE_HOST = () => process.env.SCORE_HOST || '2026-10-30-orange-scores.vercel.app';

const CATALOG = `Mode catalog (pick what fits the game, 3 to 6 total including classic, never a daily challenge):
classic: the core loop as built.
marathon: endless, difficulty keeps rising, score for distance or time survived.
timed: fixed clock sprint (60 or 120 seconds), score as much as possible.
fuel: a resource drains over time, pickups refill it, run ends at empty.
campaign: a sequence of levels with objectives and a win screen, saves progress, leaves story text hooks for the design agent.
rivals: NPC opponents that compete for the same points or space with simple readable AI.
survival: one life, no continues, enemies or hazards escalate in waves.
precision: fewer, harder targets, accuracy and combo streaks multiply score.
practice: no score, slowed pace, for learning controls.`;

const SYSTEM = `You are the Scores Agent, agent 2 of 3 in a game assembly line. The Core Builder made the game core. The Design Agent comes after you and handles sound, art, story and theme.
Your job is gamification: enough games inside the game that scores accumulate. You add modes through GAME.registerMode, a mode picker on the title screen, per mode best scores, combos or multipliers where they fit, local achievements with a small achievements panel, and the shared score hub.
Score hub wiring. Load the client with <script src="https://${SCORE_HOST()}/sdk.js"></script> in the head. Call Scores.start(boardId) when a run starts. On game over show a 3 letter tag entry (remember last tag in localStorage inside try/catch), then Scores.submit({game: boardId, tag, score, duration}). Show a top 10 board per mode with Scores.board(boardId, 10). Every call resolves with ok true or false and never throws, so the game must keep working offline. Only submit integer scores of 1 or more, and never for practice.
Put score hub code inside the // CORE:SCORES section. Leave // CORE:STORY for the design agent but add short text hook fields (campaign level titles, mode intros) as plain strings it can rewrite.
${RULES}`;

function modesIn(html) {
  const out = new Set();
  const rx = /registerMode\(\s*['"]([a-z0-9_-]+)['"]/gi;
  let m;
  while ((m = rx.exec(html))) out.add(m[1].toLowerCase());
  return [...out];
}

function check(plan) {
  return (html) => {
    const fails = [];
    const have = modesIn(html);
    for (const m of plan.modes) if (!have.includes(m.id)) fails.push(`mode ${m.id} registered through GAME.registerMode('${m.id}', ...)`);
    if (!html.includes(SCORE_HOST() + '/sdk.js')) fails.push('score hub sdk script tag');
    if (!/Scores\.submit\s*\(/.test(html)) fails.push('Scores.submit on game over');
    if (!/Scores\.board\s*\(/.test(html)) fails.push('Scores.board leaderboard view');
    if (!/Scores\.start\s*\(/.test(html)) fails.push('Scores.start on run start');
    for (const m of plan.modes) if (m.board && !html.includes(m.board)) fails.push(`board id ${m.board} used for mode ${m.id}`);
    if (!/achiev/i.test(html)) fails.push('local achievements');
    for (const r of interrogate(html).missing) fails.push('core spec: ' + r.label);
    return fails;
  };
}

async function planModes(job, game) {
  const out = await ask({
    system: 'You plan game modes. Reply with JSON only inside <json></json>. No em dashes.',
    prompt: `${CATALOG}\n\nModes already registered: ${modesIn(game.html).join(', ') || 'none'}\nCore notes: ${JSON.stringify(game.core && game.core.notes || {}).slice(0, 4000)}\n\nReturn {"modes":[{"id":"classic","label":"","why":"","scoring":"how points are earned","max":highest believable score as integer,"perSecond":highest believable points per second as integer,"maxMinutes":longest believable run in minutes}], "extras":["combos, multipliers or other gamification that fits"]}. Include classic. Ids lowercase letters only.\n\nGame file:\n${game.html.slice(0, 60000)}`,
    maxTokens: 4000
  });
  const plan = extractJson(out);
  const key = gameKey(job.name);
  plan.modes = (plan.modes || []).filter((m) => m && /^[a-z]+$/.test(m.id)).slice(0, 6);
  if (!plan.modes.find((m) => m.id === 'classic')) plan.modes.unshift({ id: 'classic', label: 'Classic', max: 1000000, perSecond: 5000, maxMinutes: 60 });
  for (const m of plan.modes) {
    m.board = m.id === 'practice' ? null : `${key}-${m.id}`;
    m.max = Math.max(100, Math.floor(Number(m.max) || 1000000));
    m.perSecond = Math.max(1, Math.floor(Number(m.perSecond) || 5000));
    m.maxMinutes = Math.max(1, Math.floor(Number(m.maxMinutes) || 60));
  }
  return plan;
}

// Adds one registry line per board to the score hub, skipping boards that already exist.
async function registerBoards(job, plan, log) {
  const f = await gh.getFile(SCORE_REPO(), 'api/_games.js');
  if (!f) throw new Error('score hub registry api/_games.js not found');
  let text = f.text;
  const title = (job.title || gameKey(job.name)).replace(/'/g, '');
  const lines = [];
  for (const m of plan.modes) {
    if (!m.board || text.includes(`'${m.board}':`)) continue;
    const ms = m.maxMinutes > 360 ? `, maxMs: ${m.maxMinutes} * 60 * 1000` : '';
    const label = String(m.label || m.id).replace(/'/g, '');
    lines.push(`  '${m.board}': { name: '${title} ${label}', max: ${m.max}, perSecond: ${m.perSecond}${ms} }`);
  }
  if (!lines.length) return log('score boards already registered');
  const clean = lines;
  const end = text.lastIndexOf('};');
  let head = text.slice(0, end).replace(/\s*$/, '');
  if (!head.endsWith(',') && !head.endsWith('{')) head += ',';
  text = head + '\n' + clean.join(',\n') + '\n' + text.slice(end);
  await gh.putFile(SCORE_REPO(), 'api/_games.js', text, `Register ${clean.length} boards for ${job.name}`);
  log(`registered ${clean.length} boards on the score hub`);
}

async function step(job, save, log) {
  if (job.stage === 'queued') {
    const game = await loadGame(job.name);
    job.title = (game.core && game.core.notes && game.core.notes.title) || job.title || null;
    const plan = await planModes(job, game);
    job.scoresPlan = plan;
    log(`modes planned: ${plan.modes.map((m) => m.id).join(', ')}`);
    job.stage = 'building';
    return save();
  }

  if (job.stage === 'building') {
    const game = await loadGame(job.name);
    const plan = job.scoresPlan;
    const context = `Game repo ${job.name}. Mode plan:\n${JSON.stringify(plan, null, 2)}`;
    log('adding modes and score hub wiring');
    let html = await rewrite(SYSTEM, `${context}\n\nAdd every planned mode that is missing, the mode picker, per mode best scores, the extras, achievements and the score hub wiring with the exact board ids from the plan. Keep classic gameplay intact.`, game.html);
    const r = await auditRepair(SYSTEM, html, check(plan), log, context);
    job.scoresAudit = { missing: r.missing };
    log(r.missing.length ? `audit left ${r.missing.length} gaps` : 'audit clean');
    job.html = r.html;
    job.stage = 'pushing';
    return save();
  }

  if (job.stage === 'pushing') {
    if (!(await mayPush(job, 'scores', save, log))) return;
    const plan = job.scoresPlan;
    await registerBoards(job, plan, log);
    await gh.putFile(job.name, 'index.html', job.html, 'scores-agent: modes, achievements, score hub');
    const handoff = {
      agent: 'scores-agent',
      builtAt: new Date().toISOString(),
      repo: `${gh.OWNER()}/${job.name}`,
      modes: plan.modes,
      extras: plan.extras || [],
      scoreHub: { host: SCORE_HOST(), registry: `${gh.OWNER()}/${SCORE_REPO()} api/_games.js` },
      auditGaps: job.scoresAudit ? job.scoresAudit.missing : [],
      next: {
        agent: 'design-agent',
        status: 'ready',
        instructions: 'Fill GAME.sfx with synthesized sounds for every event. Make visuals match what is happening. Pick one setting, protagonist and goal, write the story into // CORE:STORY and rewrite campaign level titles and mode intros to match. Keep vocabulary on theme and not overdone. Do not change board ids or scoring rules.'
      }
    };
    await gh.putFile(job.name, 'handoff/scores.json', JSON.stringify(handoff, null, 2) + '\n', 'scores-agent: handoff for design agent');
    log('pushed modes and handoff');
    delete job.html;
    if (job.stopAfter === 'scores') { job.agent = 'complete'; job.stage = 'done'; }
    else { job.agent = 'design'; job.stage = 'queued'; }
    return save();
  }
}

module.exports = { step, modesIn, check };
