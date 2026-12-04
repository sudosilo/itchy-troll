const http = require("http");
const CATEGORIES = require("./printscout-v1-categories.js");

const PORT = process.env.PORT || 8080;
const KEY = (process.env.ETSY_API_KEY || "").trim();
const SECRET = (process.env.ETSY_SHARED_SECRET || "").trim();
const API = "https://openapi.etsy.com/v3/application";
const PAGES_PER_KEYWORD = 5;
const PAGE_SIZE = 100;
const SHOP_SAMPLE = 150;
const RESCAN_MS = 12 * 60 * 60 * 1000;

const KEYWORDS = [
  "3d printed",
  "3d print",
  "3d printed gift",
  "3d printed organizer",
  "3d printed holder",
  "3d printed stand",
  "3d printed decor",
  "3d printed toy",
  "3d printed mount",
  "3d printed replacement part"
];

let report = null;
let scanning = false;
let progress = { step: "idle", done: 0, total: 0 };
let lastError = null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function apiKeyHeader() {
  return SECRET ? KEY + ":" + SECRET : KEY;
}

async function etsy(path) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(API + path, {
      headers: { "x-api-key": apiKeyHeader(), accept: "application/json" }
    });
    if (res.status === 429 || res.status >= 500) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    const text = await res.text();
    if (!res.ok) throw new Error("Etsy " + res.status + ": " + text.slice(0, 300));
    return JSON.parse(text);
  }
  throw new Error("Etsy kept rate limiting or failing on " + path);
}

function looksPrinted(l) {
  const hay = [l.title || "", (l.tags || []).join(" "), (l.materials || []).join(" ")]
    .join(" ")
    .toLowerCase();
  return (
    hay.includes("3d print") ||
    hay.includes("3d-print") ||
    hay.includes("3d printed") ||
    /\b(pla|petg|abs filament|resin print)\b/.test(hay)
  );
}

function categorize(l) {
  const hay = (" " + (l.title || "") + " " + (l.tags || []).join(" ") + " ").toLowerCase();
  for (const c of CATEGORIES) {
    for (const w of c.words) {
      if (hay.includes(w)) return c.id;
    }
  }
  return "other";
}

function priceOf(l) {
  const p = l.price;
  if (!p || !p.divisor) return null;
  return p.amount / p.divisor;
}

function median(arr) {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

async function runScan() {
  if (scanning) return;
  if (!KEY) {
    lastError = "ETSY_API_KEY is not set on the server";
    return;
  }
  scanning = true;
  lastError = null;
  const started = Date.now();
  try {
    const listings = new Map();
    progress = { step: "listings", done: 0, total: KEYWORDS.length * PAGES_PER_KEYWORD };
    for (const kw of KEYWORDS) {
      for (let page = 0; page < PAGES_PER_KEYWORD; page++) {
        const q =
          "/listings/active?limit=" + PAGE_SIZE +
          "&offset=" + page * PAGE_SIZE +
          "&keywords=" + encodeURIComponent(kw) +
          "&sort_on=score";
        const data = await etsy(q);
        progress.done++;
        for (const l of data.results || []) {
          if (!listings.has(l.listing_id) && looksPrinted(l)) listings.set(l.listing_id, l);
        }
        if (!data.results || data.results.length < PAGE_SIZE) {
          progress.done += PAGES_PER_KEYWORD - page - 1;
          break;
        }
        await sleep(200);
      }
    }

    // Shop sales for the shops with the most favorited listings
    const shopFav = new Map();
    for (const l of listings.values()) {
      shopFav.set(l.shop_id, (shopFav.get(l.shop_id) || 0) + (l.num_favorers || 0));
    }
    const topShops = [...shopFav.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, SHOP_SAMPLE)
      .map((e) => e[0]);
    const shops = new Map();
    progress = { step: "shops", done: 0, total: topShops.length };
    for (const id of topShops) {
      try {
        const s = await etsy("/shops/" + id);
        shops.set(id, {
          name: s.shop_name,
          sold: s.transaction_sold_count || 0,
          active: s.listing_active_count || 0,
          url: s.url
        });
      } catch (e) {
        // skip shops that fail
      }
      progress.done++;
      await sleep(150);
    }

    // Bucket everything
    const buckets = new Map();
    const tagCounts = new Map();
    for (const l of listings.values()) {
      const id = categorize(l);
      if (!buckets.has(id)) buckets.set(id, { listings: [], shops: new Set() });
      const b = buckets.get(id);
      b.listings.push(l);
      b.shops.add(l.shop_id);
      for (const t of l.tags || []) {
        const k = t.toLowerCase().trim();
        if (!k || k.includes("3d print")) continue;
        tagCounts.set(k, (tagCounts.get(k) || 0) + 1);
      }
    }

    const labelOf = (id) => (CATEGORIES.find((c) => c.id === id) || { label: "Everything else" }).label;
    const parts = [...buckets.entries()].map(([id, b]) => {
      const favs = b.listings.reduce((s, l) => s + (l.num_favorers || 0), 0);
      const prices = b.listings.map(priceOf).filter((p) => p != null);
      let shopSales = 0;
      for (const sid of b.shops) if (shops.has(sid)) shopSales += shops.get(sid).sold;
      const examples = b.listings
        .slice()
        .sort((a, c) => (c.num_favorers || 0) - (a.num_favorers || 0))
        .slice(0, 5)
        .map((l) => ({
          title: l.title,
          url: l.url,
          favorites: l.num_favorers || 0,
          price: priceOf(l),
          currency: l.price ? l.price.currency_code : "USD",
          shop: shops.has(l.shop_id) ? shops.get(l.shop_id).name : null
        }));
      return {
        id,
        label: labelOf(id),
        listings: b.listings.length,
        shops: b.shops.size,
        favorites: favs,
        favoritesPerListing: b.listings.length ? favs / b.listings.length : 0,
        medianPrice: median(prices),
        shopSales,
        examples
      };
    });

    // Blended rank: listing count and favorites both normalized
    const maxCount = Math.max(1, ...parts.map((p) => p.listings));
    const maxFav = Math.max(1, ...parts.map((p) => p.favorites));
    const maxSales = Math.max(1, ...parts.map((p) => p.shopSales));
    for (const p of parts) {
      p.score =
        0.4 * (p.listings / maxCount) +
        0.4 * (p.favorites / maxFav) +
        0.2 * (p.shopSales / maxSales);
    }
    parts.sort((a, b) => b.score - a.score);

    const topTags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .map(([tag, count]) => ({ tag, count }));

    report = {
      generatedAt: new Date().toISOString(),
      seconds: Math.round((Date.now() - started) / 1000),
      keywords: KEYWORDS,
      totalListings: listings.size,
      shopsSampled: shops.size,
      parts,
      topTags
    };
    progress = { step: "done", done: 0, total: 0 };
  } catch (e) {
    lastError = String(e.message || e);
    progress = { step: "error", done: 0, total: 0 };
  } finally {
    scanning = false;
  }
}

function send(res, code, obj) {
  res.writeHead(code, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type"
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const path = url.pathname.replace(/^\/api/, "");
  if (req.method === "OPTIONS") return send(res, 204, {});
  if (path === "/" || path === "/printscout-v1/health") {
    return send(res, 200, { ok: true, keySet: !!KEY, secretSet: !!SECRET });
  }
  if (path === "/printscout-v1/report") {
    return send(res, 200, { scanning, progress, lastError, report });
  }
  if (path === "/printscout-v1/scan" && req.method === "POST") {
    if (!scanning) runScan();
    return send(res, 202, { started: true, scanning: true });
  }
  send(res, 404, { error: "not found" });
});

server.listen(PORT, () => {
  console.log("printscout backend on " + PORT);
  runScan();
  setInterval(runScan, RESCAN_MS);
});
