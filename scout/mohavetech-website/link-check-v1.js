/* Weekly check of every app address on the hub. Saves broken-v1.json with the ones that did not load,
   so the hub can flag those rows and Statistics can list them. */
const fs = require("fs");
const read = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return {}; } };
const urls = new Set();
for (const m of fs.readFileSync("index.html", "utf8").matchAll(/<p><a href="(https?:\/\/[^"]+)"/g)) urls.add(m[1]);
(read("pages-v1.json").sites || []).forEach(s => urls.add("https://" + String(s.url).replace(/^https?:\/\//, "")));
[read("railway-sites-v1.json"), read("cloudflare-sites-v1.json")].forEach(j => (j.sites || []).filter(s => s.kind === "site").forEach(s => urls.add("https://" + s.domain)));
const list = [...urls].filter(u => !/github\.com|mohave\.wtf\/?$/.test(u));
async function code(u) {
  for (let i = 0; i < 2; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    try { const r = await fetch(u, { signal: c.signal, redirect: "follow" }); if (r.status < 400) return r.status; if (i) return r.status; }
    catch (e) { if (i) return 0; } finally { clearTimeout(t); }
    await new Promise(r => setTimeout(r, 3000));
  }
}
(async () => {
  const broken = [];
  for (let i = 0; i < list.length; i += 8) {
    const part = list.slice(i, i + 8), codes = await Promise.all(part.map(code));
    part.forEach((u, k) => { if (!(codes[k] >= 200 && codes[k] < 400)) broken.push({ url: u, code: codes[k] }); });
  }
  fs.writeFileSync("broken-v1.json", JSON.stringify({ checked: new Date().toISOString(), total: list.length, broken }, null, 1) + "\n");
  console.log("checked", list.length, "addresses,", broken.length, "did not load");
  broken.forEach(b => console.log(b.code, b.url));
})();
