/* Links Vercel projects to their GitHub repos and deploys them from GitHub, so pushes to those repos go live.
   Works through mohavetech-redeploy-v1.json in batches to stay under Vercel's daily deploy limit. */
const fs = require('fs');
const { execSync } = require('child_process');
// Head commit of a public repo branch, without using the GitHub API rate limit.
const head = (repo, branch) => { try { return execSync('git ls-remote https://github.com/' + repo + '.git ' + (branch || 'HEAD'), { encoding: 'utf8', timeout: 30000 }).split(/\s/)[0]; } catch (e) { return ''; } };
const FILE = 'mohavetech-redeploy-v1.json', BATCH = 80;
const token = process.env.VERCEL_TOKEN, slug = process.env.VERCEL_SLUG;
const api = async (method, path, body) => {
  const r = await fetch('https://api.vercel.com' + path + (path.includes('?') ? '&' : '?') + 'slug=' + slug, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, j };
};
(async () => {
  const st = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  // Items queued by repo only get their Vercel project looked up from each project's GitHub link.
  let byRepo = null;
  const lookup = async (repo) => {
    if (!byRepo) {
      byRepo = {};
      let until = '';
      for (let n = 0; n < 20; n++) {
        const r = await api('GET', '/v9/projects?limit=100' + (until ? '&until=' + until : ''));
        if (!r.ok) break;
        (r.j.projects || []).forEach(p => { if (p.link && p.link.repo) byRepo[(p.link.org + '/' + p.link.repo).toLowerCase()] = { project: p.name, branch: p.link.productionBranch || 'main' }; });
        until = r.j.pagination && r.j.pagination.next; if (!until) break;
      }
    }
    return byRepo[repo.toLowerCase()];
  };
  const batch = st.pending.splice(0, BATCH);
  for (const it of batch) {
    if (!it.project) {
      const f = await lookup(it.repo);
      if (!f) { st.done.push({ repo: it.repo, skipped: 'no Vercel project linked to this repo' }); continue; }
      it.project = f.project; it.branch = it.branch || f.branch;
    }
    // Skip projects whose newest production deploy already has the repo's newest commit.
    const last = await api('GET', '/v6/deployments?app=' + encodeURIComponent(it.project) + '&target=production&limit=1');
    const d0 = last.ok && last.j.deployments && last.j.deployments[0];
    const sha = head(it.repo, it.branch);
    if (d0 && sha && d0.meta && d0.meta.githubCommitSha === sha && d0.state !== 'ERROR') { st.done.push({ project: it.project, skipped: 'already current' }); continue; }
    const res = { project: it.project };
    const proj = await api('GET', '/v9/projects/' + encodeURIComponent(it.project));
    if (!proj.ok) { res.error = 'project: ' + (proj.j.error && proj.j.error.message || proj.status); st.done.push(res); continue; }
    if (!proj.j.link) {
      const ln = await api('POST', '/v9/projects/' + encodeURIComponent(it.project) + '/link', { type: 'github', repo: it.repo });
      res.link = ln.ok ? 'linked' : 'link failed: ' + (ln.j.error && ln.j.error.message || ln.status);
    } else res.link = 'already linked to ' + (proj.j.link.org || '') + '/' + (proj.j.link.repo || '');
    const [org, repo] = it.repo.split('/');
    const dep = await api('POST', '/v13/deployments', { name: it.project, project: it.project, target: 'production', gitSource: { type: 'github', org, repo, ref: it.branch } });
    res.deploy = dep.ok ? 'started ' + (dep.j.url || '') : 'deploy failed: ' + (dep.j.error && dep.j.error.message || dep.status);
    if (!dep.ok && /limited/i.test(JSON.stringify(dep.j))) { st.pending.unshift(it, ...batch.slice(batch.indexOf(it) + 1)); console.log('daily deploy limit reached, stopping until the next run'); break; }
    st.done.push(res);
    console.log(JSON.stringify(res));
  }
  fs.writeFileSync(FILE, JSON.stringify(st, null, 1));
  console.log('pending ' + st.pending.length);
})();
