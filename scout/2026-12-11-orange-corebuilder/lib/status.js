// Live status board. The server writes its own health and every job log into status/live.json
// in this repo, so the line can be checked from GitHub without touching Railway.
const gh = require('./github');
const { ask, MODEL } = require('./claude');

const REPO = () => process.env.STATUS_REPO || '2026-12-11-orange-corebuilder';
const PATH = 'status/live.json';
const MIN_GAP_MS = 60000;

let boot = { startedAt: new Date().toISOString(), checks: {} };
let lastBody = '';
let lastAt = 0;
let pending = null;

async function bootCheck() {
  const c = {};
  c.anthropicKeySet = !!process.env.ANTHROPIC_API_KEY;
  c.githubTokenSet = !!process.env.GITHUB_TOKEN;
  c.pinSet = !!process.env.ACCESS_PIN;
  c.ntfyTopicSet = !!process.env.NTFY_TOPIC;
  c.publicDomain = process.env.RAILWAY_PUBLIC_DOMAIN || null;
  c.model = MODEL();
  try {
    const r = await gh.gh('/user');
    c.github = r.ok ? 'ok as ' + r.body.login : 'failed ' + r.status;
  } catch (e) {
    c.github = 'failed ' + String(e.message || e);
  }
  try {
    const out = await ask({ system: 'Reply with the word ok.', prompt: 'ping', maxTokens: 50 });
    c.anthropic = out ? 'ok' : 'empty reply';
  } catch (e) {
    c.anthropic = 'failed ' + String(e.message || e).slice(0, 200);
  }
  boot.checks = c;
  return c;
}

function summarize(jobs) {
  return jobs.slice(-10).map((j) => ({
    id: j.id,
    agent: j.agent,
    stage: j.stage,
    name: j.name,
    url: j.url,
    idea: String(j.idea || '').slice(0, 160),
    error: j.error || null,
    audit: j.audit || null,
    log: (j.log || []).slice(-25)
  }));
}

async function write(jobs) {
  const body = JSON.stringify({ boot, jobs: summarize(jobs) }, null, 2) + '\n';
  if (body === lastBody) return;
  const wait = lastAt + MIN_GAP_MS - Date.now();
  if (wait > 0) {
    if (!pending) pending = setTimeout(() => { pending = null; write(jobs); }, wait);
    return;
  }
  lastBody = body;
  lastAt = Date.now();
  try {
    await gh.putFile(REPO(), PATH, JSON.stringify({ updatedAt: new Date().toISOString(), ...JSON.parse(body) }, null, 2) + '\n', 'status: live board');
  } catch (e) {
    console.log('status write failed', e.message);
  }
}

// After a redeploy the job file is gone. Rebuild unfinished jobs from the last status board so the line resumes on its own.
async function resume() {
  try {
    const f = await gh.getFile(REPO(), PATH);
    if (!f) return [];
    const prev = JSON.parse(f.text).jobs || [];
    return prev.filter((j) => j.name && j.agent !== 'complete').map((j) => ({
      agent: ['core', 'scores', 'design'].includes(j.agent) ? j.agent : 'core',
      stopAfter: null,
      id: j.id,
      idea: j.idea,
      existing: true,
      name: j.name,
      hostOverride: null,
      stage: 'queued',
      createdAt: Date.now(),
      resumed: true,
      log: ['resumed after restart' + (j.error ? ', last error: ' + j.error : '')]
    }));
  } catch (e) {
    console.log('resume failed', e.message);
    return [];
  }
}

module.exports = { bootCheck, write, resume };
