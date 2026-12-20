// Food pickup spots from OpenStreetMap. Each map tile is stashed in Redis for a week and reused.
// Only the spot type and cuisine are sent to the game, never a business name.
const { createClient } = require("redis");
let client;
async function db() {
  if (!client) { client = createClient({ url: process.env.REDIS_URL }); client.on("error", () => {}); await client.connect(); }
  return client;
}
const TILE = 0.05; // about 5 km

module.exports = async (req, res) => {
  try {
    const lat = Number(req.query.lat), lng = Number(req.query.lng);
    if (!isFinite(lat) || !isFinite(lng)) return res.status(400).json({ error: "lat and lng required" });
    const ty = Math.floor(lat / TILE), tx = Math.floor(lng / TILE);
    const key = "eats:" + ty + ":" + tx;
    let r = null;
    try { r = await db(); const hit = await r.get(key); if (hit) return res.status(200).json(JSON.parse(hit)); } catch (e) { r = null; }
    const s = (ty - 1) * TILE, w = (tx - 1) * TILE, n = (ty + 2) * TILE, e = (tx + 2) * TILE;
    const q = '[out:json][timeout:25];(node["amenity"~"^(restaurant|fast_food|cafe)$"](' + s + "," + w + "," + n + "," + e + ');' +
      'way["amenity"~"^(restaurant|fast_food|cafe)$"](' + s + "," + w + "," + n + "," + e + "););out center 400;";
    const o = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "field-dispatch-game" },
      body: "data=" + encodeURIComponent(q)
    });
    if (!o.ok) return res.status(502).json({ error: "overpass " + o.status });
    const data = await o.json();
    const out = (data.elements || []).map(el => {
      const la = el.lat !== undefined ? el.lat : el.center && el.center.lat, lo = el.lon !== undefined ? el.lon : el.center && el.center.lon;
      if (la === undefined || lo === undefined) return null;
      const t = el.tags || {};
      return { id: el.type[0] + el.id, lat: +la.toFixed(5), lng: +lo.toFixed(5), kind: t.amenity, cuisine: String(t.cuisine || "").split(";")[0].trim().toLowerCase() };
    }).filter(Boolean);
    if (r) await r.set(key, JSON.stringify(out), { EX: 604800 });
    res.setHeader("Cache-Control", "s-maxage=86400");
    res.status(200).json(out);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};
