// Minimal GitHub REST client for repo checks, file push and Pages enable.
const API = 'https://api.github.com';
const OWNER = () => process.env.GITHUB_OWNER || 'sudosilo';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gh(path, opts = {}) {
  const r = await fetch(API + path, {
    ...opts,
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'core-builder',
      ...(opts.body ? { 'content-type': 'application/json' } : {}),
      ...(opts.headers || {})
    }
  });
  const text = await r.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: r.status, ok: r.ok, body };
}

async function getRepo(name) {
  const r = await gh(`/repos/${OWNER()}/${name}`);
  return r.ok ? r.body : null;
}

async function repoExists(name) {
  return !!(await getRepo(name));
}

async function getFile(name, path) {
  const r = await gh(`/repos/${OWNER()}/${name}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`);
  if (!r.ok || !r.body || Array.isArray(r.body)) return null;
  return { sha: r.body.sha, text: Buffer.from(r.body.content || '', 'base64').toString('utf8') };
}

async function listRoot(name) {
  const r = await gh(`/repos/${OWNER()}/${name}/contents/`);
  return r.ok && Array.isArray(r.body) ? r.body.map((f) => f.name) : [];
}

async function putFileOnce(name, path, text, message) {
  const existing = await getFile(name, path);
  const body = {
    message,
    content: Buffer.from(text, 'utf8').toString('base64'),
    ...(existing ? { sha: existing.sha } : {})
  };
  const r = await gh(`/repos/${OWNER()}/${name}/contents/${path}`, { method: 'PUT', body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`push ${path} failed ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`);
  return r.body;
}

// Rule: on push failure wait 15 seconds, retry once, then stop.
async function putFile(name, path, text, message) {
  try {
    return await putFileOnce(name, path, text, message);
  } catch (e) {
    await sleep(15000);
    return await putFileOnce(name, path, text, message);
  }
}

// The agent makes the repo itself with the owner's token. Returns false so the phone alert path still works if GitHub refuses.
async function createRepo(name) {
  const r = await gh('/user/repos', {
    method: 'POST',
    body: JSON.stringify({ name, private: false, auto_init: true })
  });
  if (r.ok || r.status === 422) { await sleep(3000); return repoExists(name); }
  return false;
}

async function enablePages(name) {
  const repo = await getRepo(name);
  const branch = (repo && repo.default_branch) || 'main';
  const r = await gh(`/repos/${OWNER()}/${name}/pages`, {
    method: 'POST',
    body: JSON.stringify({ source: { branch, path: '/' } })
  });
  if (r.ok || r.status === 409) return true;
  throw new Error(`pages enable failed ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`);
}

module.exports = { gh, getRepo, repoExists, getFile, listRoot, putFile, enablePages, createRepo, OWNER, sleep };
