// Hunt job: scans public repos for CVE-ready leads in their own code.
// Reads code and dependency files through the GitHub API (no git, no exec),
// scores candidates, and keeps a private ranked list. Nothing is reported,
// forked, or published automatically. Blue confirms each one first.

const GH = 'https://api.github.com';
const OSV = 'https://api.osv.dev/v1/query';

// High signal patterns for flaws in a project's OWN code (what earns a new CVE),
// not stale dependencies. Each hit is a lead for a human to confirm, never proof.
const RULES = [
  { id: 'cmd-exec', weight: 40, langs: ['js', 'ts'], label: 'Shell command built from a variable', re: /(?:exec|execSync|spawn|spawnSync)\s*\(\s*[`'"][^`'"]*\$\{|(?:exec|execSync)\s*\(\s*[a-zA-Z_$][\w$]*\s*\+/ },
  { id: 'eval-var', weight: 30, langs: ['js', 'ts'], label: 'eval or Function on a variable', re: /\beval\s*\(\s*[a-zA-Z_$][\w$.]*\s*\)|new\s+Function\s*\(\s*[a-zA-Z_$]/ },
  { id: 'path-read', weight: 35, langs: ['js', 'ts'], label: 'File read from request input', re: /readFile(?:Sync)?\s*\([^)]*req\.(?:query|params|body)|sendFile\s*\([^)]*req\.(?:query|params|body)/ },
  { id: 'sql-concat', weight: 35, langs: ['js', 'ts'], label: 'SQL built by string concatenation', re: /(?:query|execute)\s*\(\s*[`'"][^`'"]*(?:SELECT|INSERT|UPDATE|DELETE)[^`'"]*\$\{|(?:SELECT|INSERT|UPDATE|DELETE)[^`'";]*["'`]\s*\+\s*[a-zA-Z_$]/i },
  { id: 'py-shell', weight: 40, langs: ['py'], label: 'Python shell call with shell=True on input', re: /subprocess\.(?:run|call|Popen|check_output)\([^)]*shell\s*=\s*True|os\.system\s*\(\s*[a-zA-Z_]\w*\s*[+%]/ },
  { id: 'py-eval', weight: 30, langs: ['py'], label: 'Python eval or pickle on input', re: /\beval\s*\(\s*request\.|pickle\.loads?\s*\(\s*request\./ },
  { id: 'jwt-hardcoded', weight: 45, langs: ['js', 'ts', 'py'], label: 'Signing secret written into the code', re: /(?:jwt\.sign|verify)\s*\([^)]*,\s*[`'"][A-Za-z0-9_\-]{6,}[`'"]|SECRET_KEY\s*=\s*['"][^'"]{6,}['"]/ },
  { id: 'no-authz', weight: 20, langs: ['js', 'ts'], label: 'Admin or delete route with no auth check nearby', re: /(?:app|router)\.(?:post|delete|put)\s*\(\s*[`'"][^`'"]*(?:admin|delete|remove|user|account)[^`'"]*[`'"]\s*,\s*(?:async\s*)?\(/ },
];

const EXT = { '.js': 'js', '.jsx': 'js', '.ts': 'ts', '.tsx': 'ts', '.mjs': 'js', '.cjs': 'js', '.py': 'py' };
const LOCKFILES = ['package-lock.json', 'requirements.txt', 'Cargo.lock', 'yarn.lock', 'go.sum'];
const MAX_FILES = 60;
const MAX_FILE_BYTES = 200000;

function ghHeaders(token) {
  const h = { Accept: 'application/vnd.github+json', 'User-Agent': 'patchwatch-hunter' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

let ghLast = 0;
async function gh(path, token, raw) {
  const wait = ghLast + 800 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  ghLast = Date.now();
  const r = await fetch(path.startsWith('http') ? path : `${GH}${path}`, { headers: ghHeaders(token) });
  if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(r.headers.get('x-ratelimit-reset') || 0) * 1000;
    const nap = Math.max(1000, reset - Date.now());
    await new Promise((res) => setTimeout(res, Math.min(nap, 120000)));
    return gh(path, token, raw);
  }
  if (!r.ok) throw new Error(`gh ${path} ${r.status}`);
  return raw ? r.text() : r.json();
}

async function reportingEnabled(owner, name, token) {
  try {
    const j = await gh(`/repos/${owner}/${name}/private-vulnerability-reporting`, token);
    return !!j.enabled;
  } catch (e) {
    return false;
  }
}

async function osvLeads(owner, name, branch, token) {
  const leads = [];
  for (const lf of LOCKFILES) {
    let text;
    try { text = await gh(`https://raw.githubusercontent.com/${owner}/${name}/${branch}/${lf}`, token, true); } catch (e) { continue; }
    const pairs = [];
    if (lf === 'package-lock.json') {
      try {
        const j = JSON.parse(text);
        const pkgs = j.packages || {};
        for (const k of Object.keys(pkgs)) {
          const nm = k.replace(/^node_modules\//, '');
          if (nm && pkgs[k].version) pairs.push(['npm', nm, pkgs[k].version]);
        }
      } catch (e) { /* skip */ }
    } else if (lf === 'requirements.txt') {
      for (const line of text.split('\n')) {
        const m = line.match(/^([A-Za-z0-9_.\-]+)==([0-9][\w.\-]*)/);
        if (m) pairs.push(['PyPI', m[1], m[2]]);
      }
    }
    for (const [eco, pkg, ver] of pairs.slice(0, 200)) {
      try {
        const r = await fetch(OSV, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ package: { name: pkg, ecosystem: eco }, version: ver }) });
        if (!r.ok) continue;
        const j = await r.json();
        for (const v of j.vulns || []) leads.push({ kind: 'dependency', pkg, ver, id: v.id, severity: v.database_specific && v.database_specific.severity });
      } catch (e) { /* skip */ }
    }
    break;
  }
  return leads;
}

async function codeLeads(owner, name, branch, token) {
  const leads = [];
  let tree;
  try { tree = await gh(`/repos/${owner}/${name}/git/trees/${branch}?recursive=1`, token); } catch (e) { return leads; }
  const files = (tree.tree || [])
    .filter((n) => n.type === 'blob' && EXT[(n.path.match(/\.[a-z]+$/i) || [''])[0]] && n.size && n.size < MAX_FILE_BYTES)
    .filter((n) => !/(^|\/)(node_modules|dist|build|vendor|test|tests|__tests__|spec|fixtures?|examples?|demo|bench|benchmarks?|scripts?|bin)(\/|$)|\.min\.|\.(test|spec)\.[jt]sx?$|_test\.py$|test_[^/]*\.py$/i.test(n.path))
    .slice(0, MAX_FILES);
  for (const f of files) {
    const lang = EXT[(f.path.match(/\.[a-z]+$/i) || [''])[0]];
    let text;
    try { text = await gh(`https://raw.githubusercontent.com/${owner}/${name}/${branch}/${f.path}`, token, true); } catch (e) { continue; }
    const lines = text.split('\n');
    for (const rule of RULES) {
      if (!rule.langs.includes(lang)) continue;
      for (let i = 0; i < lines.length; i++) {
        if (rule.re.test(lines[i])) {
          leads.push({ kind: 'code', rule: rule.id, label: rule.label, weight: rule.weight, file: f.path, line: i + 1, excerpt: lines[i].trim().slice(0, 160) });
        }
      }
    }
  }
  return leads;
}

function score(codeLeadsArr, reporting) {
  const base = codeLeadsArr.reduce((s, l) => s + (l.weight || 0), 0);
  return base + (reporting ? 25 : 0);
}

async function targets(token) {
  const list = (process.env.HUNT_WATCHLIST || '').split(',').map((s) => s.trim()).filter(Boolean);
  const out = list.map((fn) => ({ owner: fn.split('/')[0], name: fn.split('/')[1] })).filter((t) => t.owner && t.name);
  const queries = (process.env.HUNT_SEARCH || '').split('||').map((s) => s.trim()).filter(Boolean);
  const seen = new Set(out.map((t) => `${t.owner}/${t.name}`));
  for (const q of queries) {
    try {
      const j = await gh(`/search/repositories?q=${encodeURIComponent(q)}&sort=updated&per_page=40`, token);
      for (const r of j.items || []) {
        const k = `${r.owner.login}/${r.name}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push({ owner: r.owner.login, name: r.name, default_branch: r.default_branch });
      }
    } catch (e) { console.error('hunt search', e.message); }
  }
  return out;
}

async function runHunt(redis) {
  const token = process.env.GITHUB_HUNT_TOKEN || '';
  const started = new Date().toISOString();
  const found = [];
  const old = await redis.hGetAll('pw:hunt');
  for (const [k, v] of Object.entries(old)) { if (JSON.parse(v).status === 'new') await redis.hDel('pw:hunt', k); }
  for (const t of await targets(token)) {
    try {
      let branch = t.default_branch;
      if (!branch) { const meta = await gh(`/repos/${t.owner}/${t.name}`, token); branch = meta.default_branch; }
      const reporting = await reportingEnabled(t.owner, t.name, token);
      const code = await codeLeads(t.owner, t.name, branch, token);
      const deps = await osvLeads(t.owner, t.name, branch, token);
      const sc = score(code, reporting);
      if (!code.length) continue;
      const id = `${t.owner}/${t.name}`;
      const rec = { id, repo: id, branch, reporting, score: sc, code, deps, foundAt: started, status: (await redis.hGet('pw:hunt-status', id)) || 'new' };
      found.push(rec);
      await redis.hSet('pw:hunt', id, JSON.stringify(rec));
    } catch (e) {
      console.error('hunt', t.owner, t.name, e.message);
    }
  }
  await redis.set('pw:hunt-run', JSON.stringify({ at: started, scanned: found.length }));
  console.log('hunt run', JSON.stringify({ at: started, candidates: found.length }));
  return found.length;
}

function advisoryDraft(rec) {
  const top = (rec.code || []).slice().sort((a, b) => b.weight - a.weight)[0];
  const lines = [];
  lines.push(`Security advisory draft for ${rec.repo}`);
  lines.push('');
  lines.push('Status: unconfirmed lead. Confirm by hand before sending anything.');
  lines.push(`Disclosure channel: ${rec.reporting ? 'private vulnerability reporting is enabled on this repo' : 'no private reporting button; find a SECURITY.md contact first'}.`);
  lines.push('');
  if (top) {
    lines.push(`Summary: ${top.label} in ${top.file}.`);
    lines.push(`Location: ${top.file} line ${top.line}.`);
    lines.push(`What the scanner saw: ${top.excerpt}`);
    lines.push('');
    lines.push('Impact: describe what an attacker controls and what it reaches, once you confirm the input path.');
    lines.push('Suggested fix: validate and parameterize the input, or replace the risky call with a safe equivalent.');
  }
  if ((rec.deps || []).length) {
    lines.push('');
    lines.push('Outdated dependencies with known advisories (these carry existing IDs, not a new CVE):');
    for (const d of rec.deps.slice(0, 20)) lines.push(`  ${d.pkg} ${d.ver} affected by ${d.id}`);
  }
  lines.push('');
  lines.push('Do not include working exploit code in the report. State the flaw, the location, and the fix.');
  return lines.join('\n');
}

module.exports = { runHunt, advisoryDraft };
