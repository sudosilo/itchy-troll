// Patchwatch agent: polls Aikido, writes a vague public security patch log,
// and rotates low risk repos off the scan list so waiting repos get scanned.
const http = require('http');
const { createClient } = require('redis');
const { runHunt, advisoryDraft } = require('./patchwatch-hunter-v1');

const BASE = process.env.AIKIDO_BASE || 'https://app.aikido.dev';
const CAP = Number(process.env.REPO_CAP || 250);
const ROTATE_PER_RUN = Number(process.env.ROTATE_PER_RUN || 10);
const LOOP_MINUTES = Number(process.env.LOOP_MINUTES || 60);
const HUNT_HOURS = Number(process.env.HUNT_HOURS || 24);
const HUNT_KEY = process.env.HUNT_KEY || '';
const PORT = Number(process.env.PORT || 8080);
const BLOCKING = ['critical', 'high', 'medium'];
const DOMAIN_CAP = Number(process.env.DOMAIN_CAP || 100);
const VERCEL_TOKEN = process.env.VERCEL_TOKEN || '';
// BLUE PHONE EDIT: daily report settings
const REPORT_HOUR = Number(process.env.REPORT_HOUR || 17);
const NTFY_TOPIC = process.env.NTFY_TOPIC || '';
const TZ = 'America/Los_Angeles';

const CATEGORY = {
  open_source: 'a third party library',
  leaked_secret: 'credential handling',
  sast: 'application code',
  iac: 'deployment configuration',
  surface_monitoring: 'web server configuration',
  scm_security: 'the build pipeline',
  mobile: 'the Android app',
  cloud: 'cloud configuration',
  eol: 'an outdated runtime',
  malware: 'a third party library',
  ai_pentest: 'application behavior',
};

const redis = createClient({ url: process.env.REDIS_URL });
redis.on('error', (e) => console.error('redis', e.message));

let token = null;
let tokenExpires = 0;
let lastRun = null;
let running = false;

async function getToken() {
  if (token && Date.now() < tokenExpires - 60000) return token;
  const basic = Buffer.from(`${process.env.AIKIDO_CLIENT_ID}:${process.env.AIKIDO_CLIENT_SECRET}`).toString('base64');
  const r = await fetch(`${BASE}/api/oauth/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ grant_type: 'client_credentials' }),
  });
  if (!r.ok) throw new Error(`token ${r.status} ${await r.text()}`);
  const j = await r.json();
  token = j.access_token;
  tokenExpires = Date.now() + (j.expires_in || 3600) * 1000;
  return token;
}

let lastCall = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(method, path, body, retried) {
  const wait = lastCall + 3500 - Date.now();
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();
  const t = await getToken();
  const r = await fetch(`${BASE}/api/public/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 429 && !retried) {
    await sleep(65000);
    return api(method, path, body, true);
  }
  if (!r.ok) throw new Error(`${method} ${path} ${r.status} ${await r.text()}`);
  return r.json();
}

async function listRepos(includeInactive) {
  const out = [];
  for (let page = 0; page < 100; page++) {
    const batch = await api('GET', `/repositories/code?per_page=200&page=${page}&include_inactive=${includeInactive}`);
    const items = Array.isArray(batch) ? batch : batch.repositories || batch.data || [];
    out.push(...items);
    if (items.length < 200) break;
  }
  return out;
}

async function exportIssues() {
  const j = await api('GET', '/issues/export?format=json&filter_status=all');
  return Array.isArray(j) ? j : j.issues || j.data || [];
}

function dayOf(ts) {
  const ms = ts > 1e12 ? ts : ts * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

const FIXES_URL = process.env.FIXES_URL || 'https://raw.githubusercontent.com/sudosilo/2026-12-05-blue-patchwatch/main/patchwatch-v1-fixes.json';
const LOG_VERSION = '2';

function host(v) {
  return String(v || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
}

async function loadFixes() {
  const r = await fetch(`${FIXES_URL}?t=${Date.now()}`, { headers: { 'Cache-Control': 'no-cache' } });
  if (!r.ok) throw new Error(`fixes ${r.status}`);
  const j = await r.json();
  return Array.isArray(j.fixes) ? j.fixes : [];
}

async function resetLogIfOld() {
  if ((await redis.get('pw:log-version')) === LOG_VERSION) return;
  await redis.del(['pw:log', 'pw:log-keys', 'pw:logged-issues', 'pw:logged-fixes']);
  await redis.set('pw:log-version', LOG_VERSION);
  console.log('patch log reset to verified fixes only');
}

// A fix reaches the public log only when it was pushed (listed in the fixes
// file) and Aikido has since closed an issue in that same repo or domain.
// An issue that closes on its own with no recorded fix is never logged.
async function writePatchLog(issues) {
  const fixes = await loadFixes();
  const closed = issues.filter((i) => i.status === 'closed' && i.closed_at && i.type !== 'license');
  let added = 0;
  let pending = 0;
  for (const f of fixes) {
    const key = `${f.date}|${f.repo}|${f.summary}`;
    if (await redis.sIsMember('pw:logged-fixes', key)) continue;
    const fixDay = String(f.date);
    const where = f.where || f.repo;
    const match = closed
      .filter((i) => dayOf(i.closed_at) >= fixDay)
      .filter((i) => (i.code_repo_name && i.code_repo_name === f.repo)
        || (i.container_repo_name && i.container_repo_name === f.repo)
        || (f.where && i.domain_name && host(i.domain_name) === host(f.where)))
      .sort((a, b) => a.closed_at - b.closed_at)[0];
    if (!match) { pending++; continue; }
    await redis.sAdd('pw:logged-fixes', key);
    await redis.lPush('pw:log', JSON.stringify({ date: dayOf(match.closed_at), where, text: `Security update to ${f.area} in ${where}`, severity: f.severity }));
    added++;
  }
  return { added, pending };
}

async function rotate(activeRepos, allRepos, openIssues) {
  const activeIds = new Set(activeRepos.map((r) => r.id));
  const waiting = allRepos.filter((r) => !activeIds.has(r.id));
  const now = Date.now();
  for (const r of activeRepos) await redis.hSetNX('pw:activated-at', String(r.id), '0');

  const risky = new Set(openIssues.filter((i) => BLOCKING.includes(i.severity) && i.code_repo_id).map((i) => i.code_repo_id));
  const activatedAt = await redis.hGetAll('pw:activated-at');
  const lowRisk = activeRepos
    .filter((r) => r.last_scanned_at && r.last_scanned_at > 0 && !r.scan_error)
    .filter((r) => {
      const scannedMs = r.last_scanned_at > 1e12 ? r.last_scanned_at : r.last_scanned_at * 1000;
      return scannedMs > Number(activatedAt[String(r.id)] || 0);
    })
    .filter((r) => !risky.has(r.id))
    .sort((a, b) => a.last_scanned_at - b.last_scanned_at);

  const off = [];
  const howMany = Math.min(lowRisk.length, waiting.length, ROTATE_PER_RUN);
  for (const r of lowRisk.slice(0, howMany)) {
    await api('POST', '/repositories/code/deactivate', { code_repo_id: r.id });
    await redis.sAdd('pw:deactivated', String(r.id));
    await redis.hDel('pw:activated-at', String(r.id));
    off.push(r.name);
  }

  const freeSlots = CAP - (activeRepos.length - off.length);
  const queue = waiting.sort((a, b) => (a.last_scanned_at || -1) - (b.last_scanned_at || -1));
  const on = [];
  for (const r of queue.slice(0, Math.max(0, freeSlots))) {
    await api('POST', '/repositories/code/activate', { code_repo_id: r.id });
    await redis.sRem('pw:deactivated', String(r.id));
    await redis.hSet('pw:activated-at', String(r.id), String(now));
    on.push(r.name);
  }
  if (off.length || on.length) {
    await redis.lPush('pw:rotation', JSON.stringify({ at: new Date().toISOString(), off, on }));
    await redis.lTrim('pw:rotation', 0, 999);
  }
  return { off, on };
}

async function vercel(path) {
  const r = await fetch(`https://api.vercel.com${path}`, { headers: { Authorization: `Bearer ${VERCEL_TOKEN}` } });
  if (!r.ok) throw new Error(`vercel ${path} ${r.status}`);
  return r.json();
}

async function vercelProductionHosts() {
  const scopes = [''];
  try {
    const t = await vercel('/v2/teams?limit=100');
    for (const team of t.teams || []) scopes.push(`teamId=${team.id}&`);
  } catch (e) { console.error(e.message); }
  const hosts = new Set();
  for (const scope of scopes) {
    let until = '';
    for (let page = 0; page < 50; page++) {
      let j;
      try { j = await vercel(`/v9/projects?${scope}limit=100${until ? `&until=${until}` : ''}`); } catch (e) { console.error(e.message); break; }
      for (const pr of j.projects || []) {
        const aliases = (pr.targets && pr.targets.production && pr.targets.production.alias) || [];
        const custom = aliases.find((a) => !a.endsWith('.vercel.app'));
        const pick = custom || aliases.sort((a, b) => a.length - b.length)[0];
        if (pick) hosts.add(pick.toLowerCase());
      }
      if (!j.pagination || !j.pagination.next) break;
      until = j.pagination.next;
    }
  }
  return [...hosts];
}

async function syncDomains() {
  if (!VERCEL_TOKEN) return [];
  const existing = await api('GET', '/domains');
  const list = Array.isArray(existing) ? existing : existing.domains || [];
  const have = new Set(list.map((d) => String(d.domain).replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()));
  let room = DOMAIN_CAP - list.length;
  const added = [];
  for (const host of await vercelProductionHosts()) {
    if (room <= 0) break;
    if (have.has(host)) continue;
    try {
      await api('POST', '/domains', { domain: `https://${host}`, kind: 'front_end' });
      added.push(host);
      room--;
    } catch (e) {
      console.error('domain add stopped', host, e.message);
      break;
    }
  }
  return added;
}

async function runOnce() {
  if (running) return;
  running = true;
  try {
    const activeRepos = await listRepos(false);
    const allRepos = await listRepos(true);
    const issues = await exportIssues();
    const { added, pending } = await writePatchLog(issues);
    const openIssues = issues.filter((i) => i.status === 'open');
    const { off, on } = await rotate(activeRepos, allRepos, openIssues);
    let domainsAdded = [];
    try { domainsAdded = await syncDomains(); } catch (e) { console.error('domain sync', e.message); }
    lastRun = { at: new Date().toISOString(), active: activeRepos.length, total: allRepos.length, open: openIssues.length, logged: added, pending, off, on, domainsAdded };
    console.log('run', JSON.stringify(lastRun));
  } catch (e) {
    lastRun = { at: new Date().toISOString(), error: e.message };
    console.error('run failed', e.message);
  } finally {
    running = false;
    // BLUE PHONE EDIT: keep every run for the daily report
    if (lastRun) { try { await redis.lPush('pw:runs', JSON.stringify(lastRun)); await redis.lTrim('pw:runs', 0, 999); } catch (e) { console.error('run save', e.message); } }
  }
}

let huntRunning = false;
async function huntOnce() {
  if (huntRunning || !HUNT_KEY) return;
  huntRunning = true;
  // BLUE PHONE EDIT: keep every hunt for the daily report
  let rec;
  try { rec = { at: new Date().toISOString(), candidates: await runHunt(redis) }; } catch (e) { rec = { at: new Date().toISOString(), error: e.message }; console.error('hunt failed', e.message); } finally { huntRunning = false; }
  try { await redis.lPush('pw:hunts', JSON.stringify(rec)); await redis.lTrim('pw:hunts', 0, 199); } catch (e) { console.error('hunt save', e.message); }
}

async function forkRepo(fullName) {
  const token = process.env.GITHUB_HUNT_TOKEN;
  if (!token) throw new Error('no token');
  const [owner, name] = fullName.split('/');
  const r = await fetch(`https://api.github.com/repos/${owner}/${name}/forks`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'patchwatch-hunter' },
  });
  if (!r.ok && r.status !== 202) throw new Error(`fork ${r.status}`);
  return true;
}

async function huntList() {
  const all = await redis.hGetAll('pw:hunt');
  return Object.values(all).map((s) => JSON.parse(s))
    .filter((r) => r.status !== 'dismissed')
    .sort((a, b) => b.score - a.score)
    .map((r) => ({ repo: r.repo, score: r.score, status: r.status, reporting: r.reporting, leads: (r.code || []).map((c) => ({ label: c.label, file: c.file, line: c.line })), deps: (r.deps || []).length }));
}

// BLUE PHONE EDIT: daily report, written in plain sentences, saved and pushed
function ptDay(iso) { return new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ }); }
function ptHour() { return Number(new Date().toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' })); }
function longDay(day) { return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }); }
function plural(n, one, many) { return `${n} ${n === 1 ? one : many}`; }
function shortError(msg) {
  const m = String(msg || '').match(/"error":"([^"]+)"/);
  const t = m ? m[1] : String(msg || '').slice(0, 140);
  return t.charAt(0).toLowerCase() + t.slice(1);
}

async function buildReport(day) {
  const runs = (await redis.lRange('pw:runs', 0, 999)).map((x) => JSON.parse(x)).filter((r) => ptDay(r.at) === day);
  const hunts = (await redis.lRange('pw:hunts', 0, 199)).map((x) => JSON.parse(x)).filter((r) => ptDay(r.at) === day);
  const log = (await redis.lRange('pw:log', 0, 999)).map((x) => JSON.parse(x));
  const failed = runs.filter((r) => r.error);
  const good = runs.filter((r) => !r.error);
  const logged = good.reduce((n, r) => n + (r.logged || 0), 0);
  const parts = [`Patchwatch report for ${longDay(day)}.`];
  if (!runs.length) parts.push('The scan loop did not run today.');
  else if (!failed.length) parts.push(`The scan loop ran ${plural(runs.length, 'time', 'times')} with no failures.`);
  else parts.push(`The scan loop ran ${plural(runs.length, 'time', 'times')} and ${failed.length === runs.length ? (runs.length === 1 ? 'failed' : `failed all ${failed.length}`) : `failed ${failed.length}`}, with the last error saying ${shortError(failed[0].error)}.`);
  if (good.length) {
    const g = good[0];
    const rot = good.reduce((n, r) => n + (r.on || []).length + (r.off || []).length, 0);
    parts.push(`Aikido is watching ${g.active} of ${g.total} repos with ${plural(g.open, 'open issue', 'open issues')}, and ${plural(rot, 'repo was', 'repos were')} rotated today.`);
  }
  parts.push(`The public log gained ${plural(logged, 'entry', 'entries')} today and holds ${log.length}${log.length ? `, newest dated ${longDay(log[0].date)}` : ''}.`);
  if (!hunts.length) parts.push('The hunt job did not run today.');
  else if (hunts[0].error) parts.push(`The hunt job failed, saying ${shortError(hunts[0].error)}.`);
  else parts.push(`The hunt job ran and listed ${plural(hunts[0].candidates, 'public repo', 'public repos')} with leads.`);
  let last;
  if (!runs.length) last = 'The agent is down and needs a restart.';
  else if (failed.length === runs.length && /free plan/i.test(failed[0].error)) last = 'Scanning is stopped because the Aikido account is on the free plan.';
  else if (failed.length === runs.length) last = 'Scanning is stopped by the error above.';
  else if (failed.length) last = 'Patchwatch is running with some failed runs.';
  else last = 'Patchwatch is running normally.';
  parts.push(last);
  return { day, at: new Date().toISOString(), runs: runs.length, failed: failed.length, text: parts.join(' ') };
}

async function pushReport(rep) {
  if (!NTFY_TOPIC) return false;
  const r = await fetch(`https://ntfy.sh/${NTFY_TOPIC}`, { method: 'POST', headers: { Title: `Patchwatch ${longDay(rep.day)}`, Tags: rep.failed ? 'warning' : 'white_check_mark' }, body: rep.text });
  return r.ok;
}

async function dailyReport(force) {
  const day = ptDay(new Date().toISOString());
  if (!force && ptHour() < REPORT_HOUR) return null;
  if (!force && await redis.get(`pw:report-sent:${day}`)) return null;
  const rep = await buildReport(day);
  try { rep.pushed = await pushReport(rep); } catch (e) { rep.pushed = false; console.error('report push', e.message); }
  const list = (await redis.lRange('pw:reports', 0, 99)).map((x) => JSON.parse(x));
  if (list[0] && list[0].day === day) await redis.lPop('pw:reports');
  await redis.lPush('pw:reports', JSON.stringify(rep));
  await redis.lTrim('pw:reports', 0, 89);
  await redis.set(`pw:report-sent:${day}`, '1', { EX: 3 * 86400 });
  console.log('report', rep.text);
  return rep;
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/log') {
      const items = (await redis.lRange('pw:log', 0, 999)).map((s) => JSON.parse(s));
      return send(res, 200, { updated: lastRun && lastRun.at, entries: items.map(({ date, where, text }) => ({ date, where, text })) });
    }
    if (url.pathname === '/report') {
      const items = (await redis.lRange('pw:reports', 0, 89)).map((x) => JSON.parse(x));
      return send(res, 200, { reports: items.map(({ day, at, text }) => ({ day, at, text })) });
    }
    if (url.pathname === '/report/today') return send(res, 200, { report: await buildReport(ptDay(new Date().toISOString())) });
    if (url.pathname === '/health') return send(res, 200, { ok: true, lastRun: lastRun && { at: lastRun.at, error: lastRun.error || null } });

    if (url.pathname.startsWith('/hunt')) {
      if (!HUNT_KEY || url.searchParams.get('key') !== HUNT_KEY) return send(res, 403, { error: 'forbidden' });
      const repo = url.searchParams.get('repo');
      if (url.pathname === '/hunt') return send(res, 200, { candidates: await huntList() });
      if (url.pathname === '/hunt/run') { huntOnce(); return send(res, 200, { started: true }); }
      if (url.pathname === '/hunt/draft' && repo) {
        const rec = await redis.hGet('pw:hunt', repo);
        if (!rec) return send(res, 404, { error: 'unknown repo' });
        return send(res, 200, { draft: advisoryDraft(JSON.parse(rec)) });
      }
      if (url.pathname === '/hunt/dismiss' && repo) { await redis.hSet('pw:hunt-status', repo, 'dismissed'); const r = await redis.hGet('pw:hunt', repo); if (r) { const o = JSON.parse(r); o.status = 'dismissed'; await redis.hSet('pw:hunt', repo, JSON.stringify(o)); } return send(res, 200, { ok: true }); }
      if (url.pathname === '/hunt/confirm' && repo) {
        try { await forkRepo(repo); } catch (e) { return send(res, 502, { error: `fork failed: ${e.message}` }); }
        await redis.hSet('pw:hunt-status', repo, 'confirmed');
        const r = await redis.hGet('pw:hunt', repo); if (r) { const o = JSON.parse(r); o.status = 'confirmed'; await redis.hSet('pw:hunt', repo, JSON.stringify(o)); }
        return send(res, 200, { ok: true, forked: repo });
      }
      return send(res, 404, { error: 'not found' });
    }

    send(res, 404, { error: 'not found' });
  } catch (e) {
    send(res, 500, { error: 'server error' });
  }
}).listen(PORT, async () => {
  await redis.connect();
  await resetLogIfOld();
  console.log('patchwatch listening', PORT);
  runOnce();
  setInterval(runOnce, LOOP_MINUTES * 60000);
  huntOnce();
  setInterval(huntOnce, HUNT_HOURS * 3600000);
  setTimeout(() => dailyReport(false).catch((e) => console.error('report', e.message)), 90000);
  setInterval(() => dailyReport(false).catch((e) => console.error('report', e.message)), 5 * 60000);
});
