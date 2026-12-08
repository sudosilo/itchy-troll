// GREEN PHONE EDIT
// Fleet index for FileCensus: every phone pushes its census, any phone can ask which phone holds what.
// Redis keeps the data; this process keeps a searchable copy in memory.
import http from "node:http";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { createClient } from "redis";

const PORT = process.env.PORT || 8080;
const KEY = process.env.FLEET_KEY || "";
const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const MAX_BODY = 40 * 1024 * 1024;
const SHOT_TTL = 7 * 86400;          // checkpoint screenshots live a week
const DONE_TTL = 30 * 86400;         // answered checkpoints live a month

// Row layout sent by phones:
// [path, size, mtime, dt, kind, fp, hash, ai, shot, gps, nick]
const R = { path: 0, size: 1, mtime: 2, dt: 3, kind: 4, fp: 5, hash: 6, ai: 7, shot: 8, gps: 9, nick: 10 };

const redis = createClient({ url: REDIS_URL });
redis.on("error", e => console.error("redis", e.message));

const devices = new Map();   // id -> { meta, rows, lower }
const uploads = new Map();   // uploadId -> { device, rows, at }

let twinCache = null;

// ------------------------------------------------------------------ control loop
// Machines: the laptop and every phone, with how to reach each one over Tailscale.
// Checkpoints: a step only a person may do (accept terms, a CAPTCHA, a password, a payment).
// A Claude session posts one, the phone in Blue's hand shows it, he does the step on the VNC screen and taps Done,
// and the waiting Claude session picks the answer up from /wait.
const machines = new Map();          // id -> machine
const checkpoints = new Map();       // id -> checkpoint (no screenshot)
const waiters = new Map();           // id -> [resolve]

function clean(v, n) { return String(v == null ? "" : v).slice(0, n); }

function machineIn(b, old) {
  const m = { ...(old || {}) };
  m.id = clean(b.id || (old && old.id), 64);
  for (const [k, n] of [["name", 40], ["color", 20], ["role", 20], ["tailscale", 120], ["model", 80], ["sshUser", 40], ["os", 40], ["notes", 2000]])
    if (b[k] != null) m[k] = clean(b[k], n);
  for (const k of ["vncPort", "sshPort"]) if (b[k] != null) m[k] = Math.max(0, Math.min(65535, +b[k] || 0));
  if (Array.isArray(b.can)) m.can = b.can.slice(0, 40).map(x => clean(x, 200));
  m.seenAt = Date.now();
  if (!m.role) m.role = "phone";
  return m;
}

async function loadControl() {
  const all = await redis.hGetAll("fleet:machines");
  for (const [id, j] of Object.entries(all)) { try { machines.set(id, JSON.parse(j)); } catch (e) { } }
  const ids = await redis.sMembers("fleet:cps");
  for (const id of ids) {
    const j = await redis.get("fleet:cp:" + id);
    if (j) checkpoints.set(id, JSON.parse(j)); else await redis.sRem("fleet:cps", id);
  }
  console.log("loaded", machines.size, "machines and", checkpoints.size, "checkpoints");
}

async function saveCheckpoint(cp) {
  checkpoints.set(cp.id, cp);
  const m = redis.multi().set("fleet:cp:" + cp.id, JSON.stringify(cp)).sAdd("fleet:cps", cp.id);
  if (cp.state !== "open") m.expire("fleet:cp:" + cp.id, DONE_TTL);
  await m.exec();
}

function wake(id) {
  const list = waiters.get(id) || [];
  waiters.delete(id);
  for (const r of list) r();
}

function cpList(state) {
  const now = Date.now();
  for (const [id, cp] of checkpoints) if (cp.state !== "open" && now - (cp.answeredAt || 0) > DONE_TTL * 1000) checkpoints.delete(id);
  return [...checkpoints.values()].filter(c => !state || state === "all" || c.state === state)
    .sort((a, b) => b.createdAt - a.createdAt).slice(0, 200);
}

function manifest() {
  const list = [...machines.values()].sort((a, b) => (a.role === "laptop" ? -1 : 1) - (b.role === "laptop" ? -1 : 1) || String(a.name).localeCompare(String(b.name)));
  return {
    service: "fleetindex control loop",
    machines: list,
    howTo: [
      "Every machine is on Tailscale. Reach a phone by SSH into Termux at its tailscale name and sshPort with sshUser, or by its VNC screen at the tailscale name and vncPort.",
      "Do all work through a command line first. Drive a screen over VNC only for apps that have no command line.",
      "When a step needs a person (accepting terms or agreements, a CAPTCHA or human check, typing a password, entering payment details, approving a permission prompt), stop and post a checkpoint.",
      "POST /v1/checkpoints with JSON: title (short), steps (plain words saying exactly what to tap and type), machine (a machine id from this list), why (what the step unlocks), shot (optional screenshot of that screen as a data URL or base64 PNG or JPEG), from (which Claude is asking). It answers with the checkpoint id.",
      "Then call GET /v1/checkpoints/ID/wait?timeout=50 in a loop until state is done or cannot. Read note for anything Blue typed back. After done, take a fresh look at the screen to check the result before going on.",
      "Every request carries the header Authorization: Bearer FLEET_KEY."
    ]
  };
}        // cross-phone duplicate sets, rebuilt after any push or removal

function index(meta, rows) {
  twinCache = null;
  devices.set(meta.id, { meta, rows, lower: rows.map(r => String(r[R.path]).toLowerCase() + "\u0000" + String(r[R.nick] || "").toLowerCase()) });
}

async function load() {
  const ids = await redis.sMembers("fleet:devices");
  for (const id of ids) {
    try {
      const meta = JSON.parse(await redis.get("fleet:dev:" + id));
      const blob = await redis.get("fleet:idx:" + id);
      const rows = blob ? JSON.parse(zlib.gunzipSync(Buffer.from(blob, "base64")).toString("utf8")) : [];
      index(meta, rows);
    } catch (e) {
      console.error("could not load", id, e.message);
    }
  }
  console.log("loaded", devices.size, "phones");
}

function authorized(req) {
  const h = req.headers.authorization || "";
  const got = Buffer.from(h.startsWith("Bearer ") ? h.slice(7) : "");
  const want = Buffer.from(KEY);
  return KEY.length > 0 && got.length === want.length && crypto.timingSafeEqual(got, want);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let n = 0;
    req.on("data", c => { n += c.length; if (n > MAX_BODY) { reject(new Error("body too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => {
      try {
        let buf = Buffer.concat(chunks);
        if ((req.headers["content-encoding"] || "").includes("gzip")) buf = zlib.gunzipSync(buf);
        resolve(buf.length ? JSON.parse(buf.toString("utf8")) : {});
      } catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

function send(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj));
  const gz = body.length > 2048;
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Content-Encoding",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    ...(gz ? { "Content-Encoding": "gzip" } : {})
  });
  res.end(gz ? zlib.gzipSync(body) : body);
}

function rowOut(dev, r) {
  return {
    device: dev.meta.id, phone: dev.meta.name, color: dev.meta.color,
    path: r[R.path], size: r[R.size], mtime: r[R.mtime], dt: r[R.dt], kind: r[R.kind],
    fp: r[R.fp] || "", hash: r[R.hash] || "", ai: r[R.ai] || 0, shot: r[R.shot] || 0, gps: !!r[R.gps], nick: r[R.nick] || ""
  };
}

function search(p) {
  const words = String(p.get("q") || "").toLowerCase().split(/\s+/).filter(Boolean);
  const kind = p.get("kind") || "";
  const only = p.get("device") || "";
  const fp = p.get("fp") || "";
  const minSize = +(p.get("minSize") || 0);
  const limit = Math.max(1, Math.min(1000, +(p.get("limit") || 200)));
  const offset = Math.max(0, +(p.get("offset") || 0));
  const perPhone = {};
  const hits = [];
  let total = 0;
  for (const dev of devices.values()) {
    if (only && dev.meta.id !== only) continue;
    let n = 0;
    for (let i = 0; i < dev.rows.length; i++) {
      const r = dev.rows[i];
      if (kind && r[R.kind] !== kind) continue;
      if (fp && r[R.fp] !== fp) continue;
      if (minSize && r[R.size] < minSize) continue;
      if (words.length) {
        const l = dev.lower[i];
        let ok = true;
        for (const w of words) if (!l.includes(w)) { ok = false; break; }
        if (!ok) continue;
      }
      n++;
      if (total >= offset && hits.length < limit) hits.push(rowOut(dev, r));
      total++;
    }
    perPhone[dev.meta.id] = n;
  }
  return { total, perPhone, items: hits };
}

// Twins: the same file (same fingerprint, which already folds in the size) held by more than one phone.
function twinSets() {
  if (twinCache) return twinCache;
  const byFp = new Map();
  for (const dev of devices.values()) {
    for (const r of dev.rows) {
      const f = r[R.fp];
      if (!f || !(+r[R.size] > 0)) continue;
      let g = byFp.get(f);
      if (!g) byFp.set(f, g = []);
      g.push([dev, r]);
    }
  }
  const sets = [];
  for (const [fp, list] of byFp) {
    const phones = new Set(list.map(x => x[0].meta.id));
    if (phones.size < 2) continue;
    list.sort((a, b) => (+a[1][R.mtime] || 0) - (+b[1][R.mtime] || 0));
    const size = +list[0][1][R.size];
    sets.push({ fp, size, kind: list[0][1][R.kind], phones, list, extra: size * (list.length - 1) });
  }
  sets.sort((a, b) => b.extra - a.extra || (a.fp < b.fp ? -1 : 1));
  twinCache = sets;
  return sets;
}

function twinFilter(p) {
  const kind = p.get("kind") || "";
  const only = p.get("device") || "";
  const minSize = +(p.get("minSize") || 0);
  return twinSets().filter(t => (!kind || t.kind === kind) && (!only || t.phones.has(only)) && (!minSize || t.size >= minSize));
}

function twins(p) {
  const sets = twinFilter(p);
  const me = p.get("me") || "";
  const limit = Math.max(1, Math.min(200, +(p.get("limit") || 20)));
  const offset = Math.max(0, +(p.get("offset") || 0));
  let files = 0, extra = 0, mine = 0, mineBytes = 0;
  const pairs = {};
  for (const t of sets) {
    files += t.list.length;
    extra += t.extra;
    if (me) for (const [dev] of t.list) if (dev.meta.id === me) { mine++; mineBytes += t.size; }
    const ids = [...t.phones].sort();
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const k = ids[i] + "|" + ids[j];
      const e = pairs[k] || (pairs[k] = { a: ids[i], b: ids[j], sets: 0, bytes: 0 });
      e.sets++; e.bytes += t.size;
    }
  }
  return {
    sets: sets.length, files, extra, mine, mineBytes,
    pairs: Object.values(pairs).sort((x, y) => y.bytes - x.bytes),
    items: sets.slice(offset, offset + limit).map(t => ({
      fp: t.fp, size: t.size, kind: t.kind, phones: t.phones.size, copies: t.list.length, extra: t.extra,
      files: t.list.map(([dev, r]) => rowOut(dev, r))
    }))
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const path = url.pathname;
  try {
    if (req.method === "OPTIONS") return send(res, 204, {});
    if (path === "/" || path === "/health") return send(res, 200, { ok: true, phones: devices.size, machines: machines.size, open: [...checkpoints.values()].filter(c => c.state === "open").length, service: "fleetindex" });
    if (!authorized(req)) return send(res, 401, { error: "wrong or missing fleet key" });

    if (req.method === "GET" && path === "/v1/devices") {
      return send(res, 200, { devices: [...devices.values()].map(d => d.meta).sort((a, b) => (b.pushedAt || 0) - (a.pushedAt || 0)) });
    }
    if (req.method === "GET" && path === "/v1/search") return send(res, 200, search(url.searchParams));
    if (req.method === "GET" && path === "/v1/twins") return send(res, 200, twins(url.searchParams));
    if (req.method === "GET" && path === "/v1/twins/fps") {
      return send(res, 200, { fps: twinFilter(url.searchParams).map(t => t.fp) });
    }
    if (req.method === "GET" && path === "/v1/where") {
      const fps = (url.searchParams.get("fp") || "").split(",").filter(Boolean).slice(0, 500);
      const out = {};
      for (const f of fps) out[f] = [];
      if (fps.length) {
        const want = new Set(fps);
        for (const dev of devices.values()) for (const r of dev.rows) if (want.has(r[R.fp])) out[r[R.fp]].push(rowOut(dev, r));
      }
      return send(res, 200, { where: out });
    }
    if (req.method === "POST" && path === "/v1/census/begin") {
      const b = await readBody(req);
      const d = b.device || {};
      if (!d.id || !/^[A-Za-z0-9_-]{6,64}$/.test(d.id)) return send(res, 400, { error: "device id missing" });
      const id = crypto.randomBytes(12).toString("hex");
      uploads.set(id, { device: { id: d.id, name: String(d.name || "Phone").slice(0, 40), color: String(d.color || "gray").slice(0, 20), model: String(d.model || "").slice(0, 80) }, rows: [], at: Date.now() });
      return send(res, 200, { upload: id });
    }
    if (req.method === "POST" && path === "/v1/census/chunk") {
      const b = await readBody(req);
      const up = uploads.get(b.upload);
      if (!up) return send(res, 404, { error: "upload expired, start again" });
      if (Array.isArray(b.rows)) for (const r of b.rows) if (Array.isArray(r) && typeof r[0] === "string") up.rows.push(r.slice(0, 11));
      up.at = Date.now();
      return send(res, 200, { received: up.rows.length });
    }
    if (req.method === "POST" && path === "/v1/census/commit") {
      const b = await readBody(req);
      const up = uploads.get(b.upload);
      if (!up) return send(res, 404, { error: "upload expired, start again" });
      uploads.delete(b.upload);
      const t = b.totals || {};
      const bytes = up.rows.reduce((a, r) => a + (+r[R.size] || 0), 0);
      const meta = { ...up.device, pushedAt: Date.now(), files: up.rows.length, bytes, census: t.census || 0, kinds: t.kinds || {}, app: String(t.app || "") };
      const blob = zlib.gzipSync(Buffer.from(JSON.stringify(up.rows))).toString("base64");
      await redis.multi()
        .set("fleet:idx:" + meta.id, blob)
        .set("fleet:dev:" + meta.id, JSON.stringify(meta))
        .sAdd("fleet:devices", meta.id)
        .exec();
      index(meta, up.rows);
      return send(res, 200, { ok: true, files: meta.files, bytes });
    }
    if (req.method === "DELETE" && path.startsWith("/v1/devices/")) {
      const id = decodeURIComponent(path.slice("/v1/devices/".length));
      await redis.multi().del("fleet:idx:" + id).del("fleet:dev:" + id).sRem("fleet:devices", id).exec();
      devices.delete(id);
      twinCache = null;
      return send(res, 200, { ok: true });
    }
    // ---------------------------------------------------------------- control loop routes
    if (req.method === "GET" && path === "/v1/manifest") return send(res, 200, manifest());
    if (req.method === "GET" && path === "/v1/machines") return send(res, 200, { machines: [...machines.values()] });
    if (req.method === "POST" && path === "/v1/machines") {
      const b = await readBody(req);
      if (!b.id || !/^[A-Za-z0-9_.-]{3,64}$/.test(b.id)) return send(res, 400, { error: "machine id missing" });
      const m = machineIn(b, machines.get(b.id));
      machines.set(m.id, m);
      await redis.hSet("fleet:machines", m.id, JSON.stringify(m));
      return send(res, 200, { ok: true, machine: m });
    }
    if (req.method === "DELETE" && path.startsWith("/v1/machines/")) {
      const id = decodeURIComponent(path.slice("/v1/machines/".length));
      machines.delete(id);
      await redis.hDel("fleet:machines", id);
      return send(res, 200, { ok: true });
    }
    if (req.method === "GET" && path === "/v1/checkpoints") {
      const list = cpList(url.searchParams.get("state") || "open");
      return send(res, 200, { open: [...checkpoints.values()].filter(c => c.state === "open").length, checkpoints: list });
    }
    if (req.method === "POST" && path === "/v1/checkpoints") {
      const b = await readBody(req);
      if (!b.title) return send(res, 400, { error: "title missing" });
      const id = "cp-" + crypto.randomBytes(6).toString("hex");
      const cp = {
        id, title: clean(b.title, 140), steps: clean(b.steps, 4000), why: clean(b.why, 1000), machine: clean(b.machine, 64),
        from: clean(b.from, 80), state: "open", note: "", createdAt: Date.now(), answeredAt: 0, hasShot: false
      };
      let shot = String(b.shot || "");
      if (shot) {
        if (!shot.startsWith("data:image/")) shot = "data:image/" + (shot.startsWith("/9j/") ? "jpeg" : "png") + ";base64," + shot;
        if (shot.length < 12 * 1024 * 1024) { await redis.set("fleet:cpshot:" + id, shot, { EX: SHOT_TTL }); cp.hasShot = true; }
      }
      await saveCheckpoint(cp);
      return send(res, 200, { ok: true, id, checkpoint: cp });
    }
    const cpm = path.match(/^\/v1\/checkpoints\/(cp-[a-f0-9]{12})(\/(shot|answer|wait))?$/);
    if (cpm) {
      const cp = checkpoints.get(cpm[1]);
      if (!cp) return send(res, 404, { error: "no such checkpoint" });
      const sub = cpm[3] || "";
      if (req.method === "GET" && !sub) return send(res, 200, cp);
      if (req.method === "DELETE" && !sub) {
        checkpoints.delete(cp.id);
        await redis.multi().del("fleet:cp:" + cp.id).del("fleet:cpshot:" + cp.id).sRem("fleet:cps", cp.id).exec();
        cp.state = "cancelled"; wake(cp.id);
        return send(res, 200, { ok: true });
      }
      if (req.method === "GET" && sub === "shot") return send(res, 200, { shot: (await redis.get("fleet:cpshot:" + cp.id)) || "" });
      if (req.method === "POST" && sub === "answer") {
        const b = await readBody(req);
        const state = b.state === "cannot" ? "cannot" : "done";
        Object.assign(cp, { state, note: clean(b.note, 2000), answeredAt: Date.now(), answeredBy: clean(b.by, 40) });
        await saveCheckpoint(cp);
        wake(cp.id);
        return send(res, 200, { ok: true, checkpoint: cp });
      }
      if (req.method === "GET" && sub === "wait") {
        if (cp.state === "open") {
          const secs = Math.max(1, Math.min(55, +(url.searchParams.get("timeout") || 50)));
          await new Promise(r => {
            const t = setTimeout(r, secs * 1000);
            const list = waiters.get(cp.id) || [];
            list.push(() => { clearTimeout(t); r(); });
            waiters.set(cp.id, list);
          });
        }
        return send(res, 200, checkpoints.get(cp.id) || { ...cp, state: "cancelled" });
      }
    }
    return send(res, 404, { error: "no such route" });
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
});

// stale uploads are dropped after an hour
setInterval(() => { const now = Date.now(); for (const [k, u] of uploads) if (now - u.at > 3600000) uploads.delete(k); }, 600000);

await redis.connect();
await load();
await loadControl();
server.listen(PORT, () => console.log("fleetindex listening on", PORT, KEY ? "" : "(FLEET_KEY is not set, every request will be refused)"));
