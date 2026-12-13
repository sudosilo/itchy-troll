// Self updating launcher. Pulls the latest code from this repo on GitHub at start, runs it, and restarts
// itself when new code lands (never in the middle of a build). Pushing to the repo is all an update needs.
const fs = require('fs');
const path = require('path');

const OWNER = process.env.GITHUB_OWNER || 'sudosilo';
const REPO = process.env.STATUS_REPO || '2026-12-11-orange-corebuilder';
const LIVE = '/tmp/live';
const KEEP = /^(server\.js|ui\.html|package\.json|lib\/.+|spec\/.+)$/;

const api = (p, accept) => fetch('https://api.github.com/repos/' + OWNER + '/' + REPO + p, {
  headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: accept || 'application/vnd.github+json', 'User-Agent': 'core-builder-boot' }
});

async function codeSha() {
  const r = await api('/commits?per_page=20');
  if (!r.ok) throw new Error('commits ' + r.status);
  const list = await r.json();
  const c = list.find((x) => !/^status:/.test(x.commit.message));
  return c ? c.sha : list[0].sha;
}

async function pull(sha) {
  const r = await api('/git/trees/' + sha + '?recursive=1');
  if (!r.ok) throw new Error('tree ' + r.status);
  const tree = (await r.json()).tree.filter((t) => t.type === 'blob' && KEEP.test(t.path));
  fs.rmSync(LIVE, { recursive: true, force: true });
  for (const t of tree) {
    const f = await api('/contents/' + t.path + '?ref=' + sha, 'application/vnd.github.raw');
    if (!f.ok) throw new Error('file ' + t.path + ' ' + f.status);
    const dest = path.join(LIVE, t.path);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(await f.arrayBuffer()));
  }
}

(async () => {
  let running = null;
  try {
    running = await codeSha();
    await pull(running);
    console.log('boot: running ' + running.slice(0, 7) + ' from GitHub');
    require(path.join(LIVE, 'server.js'));
  } catch (e) {
    console.log('boot: GitHub pull failed, running bundled code: ' + e.message);
    running = null;
    require('./server.js');
  }
  setInterval(async () => {
    try {
      const latest = await codeSha();
      if (running && latest === running) return;
      if (!running) running = latest;
      const busy = global.__busy || {};
      if (Object.values(busy).some(Boolean)) return;
      console.log('boot: new code ' + latest.slice(0, 7) + ', restarting');
      process.exit(1);
    } catch (e) {
      console.log('boot: update check failed ' + e.message);
    }
  }, 120000);
})();
