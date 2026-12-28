// Game assembly line server. Three agents, each with its own loop: Core Builder, Scores Agent, Design Agent.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AGENTS = {
  core: require('./lib/agents/core'),
  scores: require('./lib/agents/scores'),
  design: require('./lib/agents/design')
};
const { MODEL } = require('./lib/claude');
const { announce } = require('./lib/notify');
const gate = require('./lib/gate');
const status = require('./lib/status');

const PORT = process.env.PORT || 8080;
const PIN = process.env.ACCESS_PIN || '';
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILE = path.join(DATA, 'jobs.json');
const TICK_MS = 15000;

fs.mkdirSync(DATA, { recursive: true });
let jobs = [];
try { jobs = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { jobs = []; }
const save = () => fs.writeFileSync(FILE, JSON.stringify(jobs, null, 2));

for (const j of jobs) if (!j.agent) j.agent = j.stage === 'done' ? 'complete' : 'core';

// Stop everything: env AGENTS_PAUSED=true, or the Stop everything button (saved in data/paused).
const PAUSE_FILE = path.join(DATA, 'paused');
const paused = () => process.env.AGENTS_PAUSED === 'true' || fs.existsSync(PAUSE_FILE);

// ---------- the loops, one per agent ----------
const busy = {};
global.__busy = busy;
async function tickAgent(name) {
  if (busy[name]) return;
  busy[name] = true;
  try {
    if (paused()) return;
    for (const job of jobs.filter((j) => j.agent === name && !['failed', 'stopped', 'awaiting_approval'].includes(j.stage))) {
      const log = (msg) => { job.log.push(new Date().toISOString().slice(11, 19) + ' ' + name + ': ' + msg); save(); };
      try {
        await AGENTS[name].step(job, save, log);
      } catch (e) {
        job.stage = 'failed';
        job.error = String(e.message || e);
        log('failed: ' + job.error);
      }
      await announce(job);
      save();
    }
  } finally {
    busy[name] = false;
  }
}
const tick = () => { Object.keys(AGENTS).forEach(tickAgent); status.write(jobs); };
setInterval(tick, TICK_MS);
(async () => {
  if (!jobs.length) {
    const back = await status.resume();
    if (back.length) { jobs.push(...back); save(); }
  }
  await status.bootCheck().catch((e) => console.log('boot check failed', e.message));
  status.write(jobs);
  tick();
})();

// ---------- http ----------
function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); }
    });
  });
}

function publicJob(j) {
  const { html, ...rest } = j;
  return rest;
}

const PAGE = fs.readFileSync(path.join(__dirname, 'ui.html'), 'utf8');

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/') return send(res, 200, PAGE, 'text/html; charset=utf-8');
  if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, model: MODEL(), jobs: jobs.length, paused: paused() });
  if (req.method === 'GET' && url.pathname === '/jobs') return send(res, 200, jobs.slice().reverse().map(publicJob));

  if (req.method === 'POST' && url.pathname === '/build') {
    const b = await readBody(req);
    if (PIN && b.pin !== PIN) return send(res, 401, { error: 'bad pin' });
    const idea = String(b.idea || '').trim();
    const repo = String(b.repo || '').trim();
    if (!idea && !repo) return send(res, 400, { error: 'idea or existing repo required' });
    const startAt = AGENTS[b.startAt] ? b.startAt : 'core';
    if (startAt !== 'core' && !repo) return send(res, 400, { error: 'scores or design start needs an existing repo' });
    const job = {
      agent: startAt,
      stopAfter: ['core', 'scores'].includes(b.stopAfter) ? b.stopAfter : null,
      id: crypto.randomUUID().slice(0, 8),
      idea: idea || '(existing repo, interrogate and complete the core)',
      existing: !!repo,
      name: repo || null,
      hostOverride: b.host || null,
      stage: 'queued',
      createdAt: Date.now(),
      log: []
    };
    jobs.push(job);
    save();
    tick();
    return send(res, 200, publicJob(job));
  }

  // Approve or Stop from the phone alert buttons (job token) or the page (PIN).
  if (req.method === 'POST' && (url.pathname === '/approve' || url.pathname === '/stop')) {
    const b = await readBody(req);
    const id = url.searchParams.get('id') || b.id;
    const t = url.searchParams.get('t');
    const job = jobs.find((j) => j.id === id);
    if (!job) return send(res, 404, { error: 'no job' });
    const byToken = t && job.gateToken && t === job.gateToken;
    if (!byToken && PIN && b.pin !== PIN) return send(res, 401, { error: 'bad pin' });
    let ok;
    if (url.pathname === '/approve') ok = gate.approve(job, byToken ? t : job.gateToken);
    else ok = gate.stop(job, byToken ? 'stopped from phone alert' : 'stopped from page');
    save();
    if (ok && url.pathname === '/approve') tick();
    return send(res, ok ? 200 : 409, { ok, stage: job.stage });
  }

  if (req.method === 'POST' && (url.pathname === '/stopall' || url.pathname === '/resume')) {
    const b = await readBody(req);
    if (PIN && b.pin !== PIN) return send(res, 401, { error: 'bad pin' });
    if (url.pathname === '/stopall') {
      fs.writeFileSync(PAUSE_FILE, new Date().toISOString());
      for (const j of jobs) gate.stop(j, 'stop everything');
    } else {
      try { fs.unlinkSync(PAUSE_FILE); } catch {}
    }
    save();
    return send(res, 200, { ok: true, paused: paused() });
  }

  if (req.method === 'POST' && url.pathname === '/retry') {
    const b = await readBody(req);
    if (PIN && b.pin !== PIN) return send(res, 401, { error: 'bad pin' });
    const job = jobs.find((j) => j.id === b.id);
    if (!job) return send(res, 404, { error: 'no job' });
    if (job.html) job.stage = 'pushing';
    else if (job.agent === 'core' && job.name && job.host && !job.existing) { job.stage = 'waiting_repo'; job.waitSince = Date.now(); }
    else if (job.agent === 'core' && job.existing && job.host) job.stage = 'building';
    else job.stage = 'queued';
    delete job.error;
    job.log.push('retry requested');
    save();
    tick();
    return send(res, 200, publicJob(job));
  }

  send(res, 404, { error: 'not found' });
}).listen(PORT, () => console.log('assembly line listening on ' + PORT));
