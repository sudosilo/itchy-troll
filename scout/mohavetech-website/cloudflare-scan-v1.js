/* Finds every Cloudflare Pages project and Worker on the account and checks which ones serve a web page.
   Saves cloudflare-sites-v1.json for the hub. Needs a CLOUDFLARE_TOKEN secret with read access to Pages and Workers. */
const fs = require("fs");
const API = "https://api.cloudflare.com/client/v4";
const token = process.env.CLOUDFLARE_TOKEN;

async function cf(path) {
  const r = await fetch(API + path, { headers: { Authorization: "Bearer " + token } });
  const j = await r.json().catch(() => ({}));
  if (!j.success) throw new Error(path + ": " + JSON.stringify(j.errors || r.status).slice(0, 200));
  return j.result;
}
async function probe(domain) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch("https://" + domain + "/", { signal: c.signal, redirect: "follow" });
    const type = r.headers.get("content-type") || "";
    return { code: r.status, kind: /text\/html/i.test(type) && r.ok ? "site" : r.ok ? "api" : "error" };
  } catch (e) { return { code: 0, kind: "down" }; } finally { clearTimeout(t); }
}

(async () => {
  if (!token) { console.log("CLOUDFLARE_TOKEN secret is missing"); process.exit(1); }
  const accounts = await cf("/accounts?per_page=50");
  const sites = [];
  for (const a of accounts) {
    let pages = [];
    try {
      for (let n = 1; n <= 20; n++) {
        const batch = await cf(`/accounts/${a.id}/pages/projects?page=${n}`);
        if (!batch || !batch.length) break;
        pages = pages.concat(batch);
        if (batch.length < 10) break;
      }
    } catch (e) { console.log("pages:", e.message); }
    for (const p of pages || []) {
      const domain = (p.domains || []).find(d => !/\.pages\.dev$/.test(d)) || p.subdomain || (p.name + ".pages.dev");
      const r = await probe(domain);
      sites.push({ name: p.name, type: "pages", domain, kind: r.kind, code: r.code, lastDeploy: String((p.latest_deployment && p.latest_deployment.created_on) || p.created_on || "").slice(0, 10), repo: p.source && p.source.config ? p.source.config.owner + "/" + p.source.config.repo_name : null });
      console.log("pages", r.kind, r.code, domain);
    }
    let sub = null;
    try { sub = (await cf(`/accounts/${a.id}/workers/subdomain`)).subdomain; } catch (e) {}
    let workers = [];
    try { workers = await cf(`/accounts/${a.id}/workers/scripts`); } catch (e) { console.log("workers:", e.message); }
    for (const w of workers || []) {
      if (!sub) continue;
      const domain = w.id + "." + sub + ".workers.dev";
      const r = await probe(domain);
      sites.push({ name: w.id, type: "worker", domain, kind: r.kind, code: r.code, lastDeploy: String(w.modified_on || "").slice(0, 10), repo: null });
      console.log("worker", r.kind, r.code, domain);
    }
  }
  sites.sort((a, b) => a.name.localeCompare(b.name));
  fs.writeFileSync("cloudflare-sites-v1.json", JSON.stringify({ generated: new Date().toISOString(), sites }, null, 1) + "\n");
  console.log("saved", sites.length, "Cloudflare addresses,", sites.filter(s => s.kind === "site").length, "web pages");
})().catch(e => { console.log(e.message); process.exit(1); });
