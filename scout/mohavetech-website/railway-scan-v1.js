/* Finds every Railway service with a public address and checks whether it serves a web page or an API.
   Saves railway-sites-v1.json for the hub. Reads the live Railway feed at mohave.wtf/api/railway-v1. */
const fs = require("fs");
const FEED = process.env.RAILWAY_FEED || "https://mohave.wtf/api/railway-v1";

async function get(url, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 15000);
  try { return await fetch(url, { signal: c.signal, redirect: "follow" }); } finally { clearTimeout(t); }
}

(async () => {
  let feed;
  if (process.env.RAILWAY_TOKEN) {
    // read Railway directly with the same code the hub's Railway tab uses
    const handler = require("./api/railway-v1.js");
    feed = await new Promise(done => {
      const res = { statusCode: 200, setHeader() {}, end(body) { try { done(JSON.parse(body)); } catch (e) { done({ error: "bad answer" }); } } };
      handler({}, res);
    });
  } else {
    try { feed = await (await get(FEED, 60000)).json(); } catch (e) { console.log("Railway feed did not answer:", e.message); process.exit(1); }
  }
  if (!feed || !Array.isArray(feed.projects)) { console.log("Railway feed came back without projects:", JSON.stringify(feed).slice(0, 300)); process.exit(1); }
  const sites = [];
  for (const p of feed.projects) {
    for (const s of p.services || []) {
      if (!s.domain) continue;
      const domain = String(s.domain).replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      let kind = "unknown", code = 0;
      try {
        const r = await get("https://" + domain + "/");
        code = r.status;
        const type = r.headers.get("content-type") || "";
        kind = /text\/html/i.test(type) && r.ok ? "site" : r.ok ? "api" : "error";
      } catch (e) { kind = "down"; }
      sites.push({ name: s.name, project: p.name, domain, kind, code, status: s.status, lastDeploy: (s.lastDeploy || "").slice(0, 10), repo: s.repo || null, sleeping: !!s.sleeping });
      console.log(kind, code, domain, s.name);
    }
  }
  sites.sort((a, b) => a.name.localeCompare(b.name));
  fs.writeFileSync("railway-sites-v1.json", JSON.stringify({ generated: new Date().toISOString(), sites }, null, 1) + "\n");
  console.log("saved", sites.length, "Railway addresses,", sites.filter(s => s.kind === "site").length, "web pages");
})();
