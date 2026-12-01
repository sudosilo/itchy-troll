/* Finds every app listed on Orange's stores and saves stores-v1.json for the hub, so each app row shows a store mark.
   itch.io, Shopify and Gumroad are read from their public pages. Etsy needs an ETSY_KEY secret (keystring:shared_secret). */
const fs = require("fs");
const ITCH = "sudosilo.itch.io";
const ETSY_SHOP = "mohavetech";
const GUMROAD = "silosurge.gumroad.com";
const NEWGROUNDS = (process.env.NEWGROUNDS_USER || "sudosilo,silosurge,mohavetech").split(",");
const SHOPIFY = process.env.SHOPIFY_STORE || "ia1hub-9v.myshopify.com"; // store address, like name.myshopify.com

const day = t => (t ? new Date(t).toISOString().slice(0, 10) : null);
const decode = s => s.replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
async function get(url, headers) {
  const r = await fetch(url, { headers: Object.assign({ "User-Agent": "mohave-sync-bot" }, headers || {}) });
  if (!r.ok) throw new Error(url + " answered " + r.status);
  return r;
}

async function itch() {
  const html = await (await get("https://" + ITCH + "/")).text();
  const out = [], seen = {};
  const re = /<a[^>]*class="[^"]*\btitle game_link\b[^"]*"[^>]*href="https?:\/\/([^"]+)"[^>]*>([^<]+)<\/a>/g;
  let m;
  while ((m = re.exec(html))) {
    if (seen[m[1]]) continue;
    seen[m[1]] = 1;
    out.push({ name: decode(m[2]), domain: m[1].replace(/\/$/, ""), kind: "site", store: "itch.io", lastDeploy: null });
  }
  return out;
}

async function etsy() {
  const key = process.env.ETSY_KEY;
  if (!key) { console.log("etsy: ETSY_KEY secret is missing, skipped"); return []; }
  const h = { "x-api-key": key };
  const shop = await (await get("https://openapi.etsy.com/v3/application/shops?shop_name=" + ETSY_SHOP, h)).json();
  const id = shop.results && shop.results[0] && shop.results[0].shop_id;
  if (!id) { console.log("etsy: shop not found"); return []; }
  const out = [];
  for (let off = 0; off < 1000; off += 100) {
    const j = await (await get(`https://openapi.etsy.com/v3/application/shops/${id}/listings/active?limit=100&offset=${off}`, h)).json();
    (j.results || []).forEach(l => out.push({ name: decode(l.title), domain: String(l.url || "www.etsy.com/listing/" + l.listing_id).replace(/^https?:\/\//, "").split("?")[0], kind: "site", store: "Etsy", lastDeploy: day((l.last_modified_timestamp || l.updated_timestamp) * 1000) }));
    if (!j.results || j.results.length < 100) break;
  }
  return out;
}

async function gumroad() {
  const html = (await (await get("https://" + GUMROAD + "/")).text()).replace(/\\\//g, "/");
  const slugs = [...new Set([...html.matchAll(/gumroad\.com\/l\/([A-Za-z0-9_-]+)/g)].map(m => m[1]))];
  const out = [];
  for (const slug of slugs) {
    const url = GUMROAD + "/l/" + slug;
    let name = slug;
    try {
      const page = await (await get("https://" + url)).text();
      const t = page.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/) || page.match(/<title>([^<]+)<\/title>/);
      if (t) name = decode(t[1]).replace(/\s*[|\-]\s*Gumroad\s*$/i, "");
    } catch (e) {}
    out.push({ name, domain: url, kind: "site", store: "Gumroad", lastDeploy: null });
  }
  return out;
}

async function newgrounds() {
  const out = [], seen = {};
  for (const user of NEWGROUNDS) {
    let html;
    try { html = await (await get("https://" + user + ".newgrounds.com/games", { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "en-US,en;q=0.9" })).text(); } catch (e) { console.log("newgrounds " + user + ": " + e.message); continue; }
    const re = /href="(?:https?:)?\/\/www\.newgrounds\.com\/portal\/view\/(\d+)"[^>]*?(?:title="([^"]*)")?[^>]*>([\s\S]{0,600}?)<\/a>/g;
    let m, n = 0;
    while ((m = re.exec(html))) {
      if (seen[m[1]]) continue;
      const h = m[3].match(/<h4[^>]*>([^<]+)</) || m[3].match(/alt="([^"]+)"/);
      const name = decode(m[2] || (h && h[1]) || "");
      if (!name) continue;
      seen[m[1]] = 1; n++;
      out.push({ name, domain: "www.newgrounds.com/portal/view/" + m[1], kind: "site", store: "Newgrounds", lastDeploy: null });
    }
    console.log("newgrounds " + user + ": " + n + " games");
    if (n) break;
  }
  return out;
}

/* Stores that block scans (Newgrounds, CrazyGames): add each live game here by hand as { name, url }. */
const MANUAL = {
  Newgrounds: [],
  CrazyGames: []
};
async function manual() {
  const out = [];
  for (const store in MANUAL) MANUAL[store].forEach(g => out.push({ name: g.name, domain: g.url.replace(/^https?:\/\//, ""), kind: "site", store, lastDeploy: null }));
  return out;
}

async function shopify() {
  if (!SHOPIFY) { console.log("shopify: no store address yet, skipped"); return []; }
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const j = await (await get(`https://${SHOPIFY}/products.json?limit=250&page=${page}`)).json();
    (j.products || []).forEach(p => out.push({ name: decode(p.title), domain: SHOPIFY + "/products/" + p.handle, kind: "site", store: "Shopify", lastDeploy: day(p.updated_at) }));
    if (!j.products || j.products.length < 250) break;
  }
  return out;
}

(async () => {
  const sites = [];
  for (const [name, fn] of [["itch.io", itch], ["Etsy", etsy], ["Shopify", shopify], ["Gumroad", gumroad], ["Newgrounds", newgrounds], ["Manual", manual]]) {
    try { const s = await fn(); sites.push(...s); console.log(name + ": " + s.length + " listings"); s.forEach(x => console.log("  " + x.name)); }
    catch (e) { console.log(name + ": " + e.message); }
  }
  let old = { sites: [] };
  try { old = JSON.parse(fs.readFileSync("stores-v1.json", "utf8")); } catch (e) {}
  // keep a store's old listings if it could not be read this time
  const got = new Set(sites.map(s => s.store));
  (old.sites || []).forEach(s => { if (!got.has(s.store)) sites.push(s); });
  fs.writeFileSync("stores-v1.json", JSON.stringify({ generated: new Date().toISOString(), sites }, null, 1) + "\n");
  console.log("saved", sites.length, "store listings");
})();
