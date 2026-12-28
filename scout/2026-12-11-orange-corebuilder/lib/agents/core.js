// Core Builder pipeline. One job = one game idea taken from nothing to a deployed core with handoff.
const fs = require('fs');
const path = require('path');
const { ask, extractBetween, extractJson } = require('../claude');
const gh = require('../github');
const { mayPush } = require('../gate');
const { interrogate } = require('../checklist');

const SPEC = fs.readFileSync(path.join(__dirname, '..', '..', 'spec', 'core-spec.md'), 'utf8');
const PHONE_COLOR = () => process.env.PHONE_COLOR || 'orange';
const MAX_REPAIRS = 3;
const REPO_WAIT_MS = 45 * 60 * 1000;

function today() {
  return new Date().toLocaleDateString('en-CA', { timeZone: process.env.TZ_NAME || 'America/Los_Angeles' });
}

function slug(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'game';
}

// ---------- naming ----------
async function pickName(job) {
  const out = await ask({
    system: 'You name game projects. Reply with one lowercase word, letters only, 4 to 14 characters, describing the game. No other text.',
    prompt: job.idea,
    maxTokens: 50
  });
  const base = `${today()}-${PHONE_COLOR()}-${slug(out.trim().split(/\s+/)[0])}`;
  let name = base;
  for (let n = 2; await gh.repoExists(name); n++) name = `${base}${n}`;
  return name;
}

// ---------- host decision ----------
async function detectHost(job) {
  if (job.existing) {
    const repo = await gh.getRepo(job.name);
    const files = await gh.listRoot(job.name);
    if (files.includes('vercel.json') || /vercel\.app/.test((repo && repo.homepage) || '')) return 'vercel';
    return 'pages';
  }
  if (job.hostOverride === 'vercel' || job.hostOverride === 'pages') return job.hostOverride;
  if (process.env.VERCEL_FULL !== 'false') return 'pages';
  const out = await ask({
    system: 'Answer with one word: pages or vercel. Say vercel only if the game cannot work without a serverless function.',
    prompt: job.idea,
    maxTokens: 10
  });
  return /vercel/i.test(out) ? 'vercel' : 'pages';
}

function commandsFor(job) {
  const n = job.name;
  if (job.host === 'vercel') {
    return {
      phone: 'orange',
      env: 'Termux',
      command: `gh repo create ${gh.OWNER()}/${n} --public`,
      after: `cd ~ && pwd && gh repo clone ${gh.OWNER()}/${n} && cd ${n} && pwd && vercel link --yes && vercel git connect --yes`
    };
  }
  return { phone: 'orange', env: 'Termux', command: `gh repo create ${gh.OWNER()}/${n} --public`, after: null };
}

function urlFor(job) {
  return job.host === 'vercel' ? `${job.name}.vercel.app` : `${gh.OWNER()}.github.io/${job.name}`;
}

// ---------- generation ----------
const BUILD_SYSTEM = `You are Core Builder, agent 1 of 3 in a game assembly line.
You build the core of a browser game to the CORE SPEC below. Agent 2 (scores agent) adds modes and scoring. Agent 3 (design agent) adds sound, art, story and theme coherence. Build clean seams for them, do not do their jobs.
Never use em dash characters anywhere, including comments. Never use a dark theme. Never put real personal names, real business names or real project names into game text.
Output the complete file between <html_file> and </html_file>, with no commentary before or after it. Keep the core tight, around 900 to 1400 lines: a solid playable loop with clean seams, not every feature. Nothing is truncated, no placeholders like "rest of code here".

${SPEC}`;

async function generate(job) {
  const out = await ask({
    system: BUILD_SYSTEM,
    prompt: `Repo name: ${job.name}\nGame idea from the owner:\n${job.idea}\n\nBuild the core now.`
  });
  const html = extractBetween(out, '<html_file>', '</html_file>');
  if (!html) throw new Error('model returned no html_file block');
  return html;
}

async function repair(job, html, missing) {
  const out = await ask({
    system: BUILD_SYSTEM,
    prompt: `This game file fails these CORE SPEC checks:\n${missing.map((m) => '- ' + m.label).join('\n')}\n\nAdd what is missing without breaking or removing working gameplay. Return the whole corrected file.\n\nGame idea: ${job.idea}\n\n<current>\n${html}\n</current>`
  });
  const fixed = extractBetween(out, '<html_file>', '</html_file>');
  if (!fixed) throw new Error('repair returned no html_file block');
  return fixed;
}

async function summarize(job, html) {
  const out = await ask({
    system: 'You write machine readable handoff notes for the next game agent. Reply with JSON only inside <json></json>. No em dashes.',
    prompt: `Describe this game core. JSON keys: title (string), pitch (one sentence), genre (string), coreLoop (string), controls (string), entities (array of strings), configKeys (array of strings found in GAME.config), modesPresent (array), scoringEvents (array of what currently calls addScore), difficultyCurve (string), seamsForScoresAgent (array of concrete suggestions: candidate modes like marathon, timed, fuel, campaign, npc rivals; never suggest daily challenge modes), seamsForDesignAgent (array: sound moments, visual gaps, possible setting and protagonist, vocabulary theme words to keep consistent), knownIssues (array).\n\n${html}`,
    maxTokens: 4000
  });
  return extractJson(out);
}

function handoffDoc(job, notes, audit) {
  return {
    agent: 'core-builder',
    specVersion: 'core-spec v1',
    builtAt: new Date().toISOString(),
    repo: `${gh.OWNER()}/${job.name}`,
    host: job.host,
    url: urlFor(job),
    idea: job.idea,
    audit: { score: audit.score, missing: audit.missing.map((m) => m.id) },
    notes,
    next: {
      agent: 'scores-agent',
      status: 'ready',
      instructions: 'Read index.html section markers. Keep GAME contract intact. Interrogate which modes exist (marathon, timed, fuel, campaign, npc rivals, survival, practice and any that fit the idea), add the missing ones through GAME.registerMode, give each mode its own scoring and best score key, fill // CORE:SCORES with score hooks, wire the shared score service, then write handoff/scores.json for the design agent and set next.status to ready there.'
    },
    pipeline: ['core-builder', 'scores-agent', 'design-agent']
  };
}

// ---------- main job runner ----------
async function step(job, save, log) {
  if (job.stage === 'queued') {
    if (job.existing) {
      if (!(await gh.repoExists(job.name))) throw new Error(`repo ${job.name} not found under ${gh.OWNER()}`);
    } else {
      job.name = await pickName(job);
      log(`name picked ${job.name}`);
    }
    job.host = await detectHost(job);
    job.url = urlFor(job);
    log(`host ${job.host}`);
    if (job.existing) {
      job.stage = 'building';
    } else if (await gh.createRepo(job.name)) {
      log('repo created by agent');
      job.stage = 'building';
    } else {
      job.cmd = commandsFor(job);
      job.stage = 'waiting_repo';
      job.waitSince = Date.now();
      log('waiting for repo create command on orange phone');
    }
    return save();
  }

  if (job.stage === 'waiting_repo') {
    if (await gh.repoExists(job.name)) {
      log('repo found');
      job.stage = 'building';
      return save();
    }
    if (Date.now() - job.waitSince > REPO_WAIT_MS) throw new Error('repo never appeared, job timed out after 45 minutes');
    return; // poll again next tick
  }

  if (job.stage === 'building') {
    let html = null;
    if (job.existing) {
      const f = await gh.getFile(job.name, 'index.html');
      if (f) {
        html = f.text;
        const a = interrogate(html);
        log(`existing index.html audited ${a.score}`);
        if (a.missing.length) {
          html = await repair(job, html, a.missing);
          log('missing core pieces added');
        }
      }
    }
    if (!html) {
      log('generating core');
      html = await generate(job);
    }
    let audit = interrogate(html);
    // Small gaps go to the next agents; only a weak core gets a full rewrite.
    for (let i = 0; i < MAX_REPAIRS && audit.missing.length > 3; i++) {
      log(`audit ${audit.score}, repair pass ${i + 1}`);
      html = await repair(job, html, audit.missing);
      audit = interrogate(html);
    }
    html = html.replace(/\u2014/g, '-');
    audit = interrogate(html);
    log(`final audit ${audit.score}`);
    job.html = html;
    job.audit = { score: audit.score, missing: audit.missing.map((m) => m.label) };
    job.stage = 'pushing';
    return save();
  }

  if (job.stage === 'pushing') {
    if (!(await mayPush(job, 'core', save, log))) return;
    const notes = await summarize(job, job.html).catch((e) => ({ summaryError: String(e.message || e) }));
    const audit = interrogate(job.html);
    const handoff = handoffDoc(job, notes, audit);
    await gh.putFile(job.name, 'index.html', job.html, 'core-builder: game core v1');
    await gh.putFile(job.name, 'handoff/core.json', JSON.stringify(handoff, null, 2) + '\n', 'core-builder: handoff for scores agent');
    await gh.putFile(job.name, 'handoff/core-spec.md', SPEC, 'core-builder: spec contract');
    log('pushed index.html and handoff');
    if (job.host === 'pages') {
      await gh.enablePages(job.name);
      log('github pages enabled');
    }
    delete job.html;
    job.coreDoneAt = Date.now();
    log('core done, handing to scores agent');
    if (job.stopAfter === 'core') { job.agent = 'complete'; job.stage = 'done'; }
    else { job.agent = 'scores'; job.stage = 'queued'; }
    return save();
  }
}

module.exports = { step, urlFor, SPEC };
