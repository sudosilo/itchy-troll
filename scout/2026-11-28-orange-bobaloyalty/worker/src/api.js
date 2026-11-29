// Boba Breakeven loyalty API. Cloudflare Worker with D1. Frontend is on GitHub Pages.
// Members are identified by a random card code plus a secret device token.
// No phone number, email or name is ever collected or stored.

const STAMPS_PER_REWARD = 10;
const MAX_STAMPS_PER_VISIT = 12;
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

function randomString(len, alphabet) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function normCode(raw) {
  const c = String(raw || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  const body = c.startsWith("BB") ? c.slice(2) : c;
  return body.length === 8 ? "BB-" + body : null;
}

// Fixed window limiter stored in D1. Keyed by a hash so raw IPs are never stored.
async function limited(env, request, bucket, max, windowSec) {
  const ip = request.headers.get("cf-connecting-ip") || "none";
  const k = await sha256(bucket + ":" + ip);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare("SELECT n, window_start FROM attempts WHERE k = ?").bind(k).first();
  if (!row || now - row.window_start > windowSec) {
    await env.DB.prepare(
      "INSERT INTO attempts (k, n, window_start) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = 1, window_start = excluded.window_start"
    ).bind(k, now).run();
    return false;
  }
  if (row.n >= max) return true;
  await env.DB.prepare("UPDATE attempts SET n = n + 1 WHERE k = ?").bind(k).run();
  return false;
}

async function memberFromToken(env, request) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  return env.DB.prepare("SELECT * FROM members WHERE token_hash = ?").bind(await sha256(token)).first();
}

// Staff PIN hash lives in the D1 settings table, so no dashboard secret is needed.
async function staffOk(env, request) {
  const pin = request.headers.get("x-staff-pin") || "";
  if (!pin) return false;
  const row = await env.DB.prepare("SELECT v FROM settings WHERE k = 'staff_pin_hash'").first();
  if (!row) return false;
  return row.v === (await sha256("bb-staff:" + pin));
}

function publicCard(m) {
  return {
    code: m.code,
    stamps: m.stamps,
    rewards: m.rewards,
    lifetime: m.lifetime,
    perReward: STAMPS_PER_REWARD,
  };
}

async function history(env, memberId) {
  const { results } = await env.DB.prepare(
    "SELECT kind, amount, at FROM events WHERE member_id = ? ORDER BY at DESC LIMIT 20"
  ).bind(memberId).all();
  return results;
}

async function body(request) {
  try { return await request.json(); } catch { return {}; }
}

const ALLOWED_ORIGINS = ["https://sudosilo.github.io", "http://127.0.0.1:8788", "http://localhost:8788"];

function cors(request) {
  const origin = request.headers.get("origin") || "";
  return {
    "access-control-allow-origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization, x-staff-pin",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) });
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api/, "") || "/";
    const res = await handle(request, env, path);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors(request))) out.headers.set(k, v);
    return out;
  },
};

async function handle(request, env, path) {
  const method = request.method;
  const now = Math.floor(Date.now() / 1000);

  try {
    if (path === "/health") {
      const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM members").first();
      return json({ ok: true, members: r.n });
    }

    if (path === "/join" && method === "POST") {
      if (await limited(env, request, "join", 10, 3600)) return json({ error: "Too many new cards from here. Try later." }, 429);
      const token = randomToken();
      const recovery = randomString(12, CODE_ALPHABET);
      for (let i = 0; i < 5; i++) {
        const code = "BB-" + randomString(8, CODE_ALPHABET);
        try {
          await env.DB.prepare(
            "INSERT INTO members (code, token_hash, recovery_hash, created_at) VALUES (?, ?, ?, ?)"
          ).bind(code, await sha256(token), await sha256(recovery), now).run();
          return json({ code, token, recovery, stamps: 0, rewards: 0, lifetime: 0, perReward: STAMPS_PER_REWARD });
        } catch (e) {
          if (!String(e).includes("UNIQUE")) throw e;
        }
      }
      return json({ error: "Could not make a card. Try again." }, 500);
    }

    if (path === "/me" && method === "GET") {
      const m = await memberFromToken(env, request);
      if (!m) return json({ error: "Card not found on this device." }, 401);
      return json({ ...publicCard(m), history: await history(env, m.id) });
    }

    if (path === "/recover" && method === "POST") {
      if (await limited(env, request, "recover", 8, 900)) return json({ error: "Too many tries. Wait 15 minutes." }, 429);
      const b = await body(request);
      const code = normCode(b.code);
      const rec = String(b.recovery || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
      if (!code || rec.length !== 12) return json({ error: "Check the card code and recovery code." }, 400);
      const m = await env.DB.prepare("SELECT * FROM members WHERE code = ?").bind(code).first();
      if (!m || m.recovery_hash !== (await sha256(rec))) return json({ error: "Those codes do not match a card." }, 404);
      const token = randomToken();
      await env.DB.prepare("UPDATE members SET token_hash = ? WHERE id = ?").bind(await sha256(token), m.id).run();
      return json({ ...publicCard(m), token });
    }

    if (path.startsWith("/staff/")) {
      if (await limited(env, request, "staff", 600, 900)) return json({ error: "Too many staff requests. Wait 15 minutes." }, 429);
      if (!(await staffOk(env, request))) return json({ error: "Wrong staff PIN." }, 403);

      if (path === "/staff/check" && method === "POST") return json({ ok: true });

      const b = method === "POST" ? await body(request) : {};
      const code = normCode(b.code || new URL(request.url).searchParams.get("code"));
      if (!code) return json({ error: "Card codes look like BB-XXXXXXXX." }, 400);
      const m = await env.DB.prepare("SELECT * FROM members WHERE code = ?").bind(code).first();
      if (!m) return json({ error: "No card with that code." }, 404);

      if (path === "/staff/lookup" && method === "GET") {
        return json({ ...publicCard(m), history: await history(env, m.id) });
      }

      if (path === "/staff/stamp" && method === "POST") {
        const count = Math.floor(Number(b.count));
        if (!(count >= 1 && count <= MAX_STAMPS_PER_VISIT)) return json({ error: "Stamps per visit must be 1 to " + MAX_STAMPS_PER_VISIT + "." }, 400);
        // One atomic statement so two registers stamping the same card cannot lose stamps.
        const fresh = await env.DB.prepare(
          "UPDATE members SET stamps = (stamps + CAST(?1 AS INTEGER)) % CAST(?2 AS INTEGER), rewards = rewards + (stamps + CAST(?1 AS INTEGER)) / CAST(?2 AS INTEGER), lifetime = lifetime + CAST(?1 AS INTEGER) WHERE id = ?3 RETURNING *"
        ).bind(count, STAMPS_PER_REWARD, m.id).first();
        const earned = Math.floor(fresh.lifetime / STAMPS_PER_REWARD) - Math.floor((fresh.lifetime - count) / STAMPS_PER_REWARD);
        const stmts = [env.DB.prepare("INSERT INTO events (member_id, kind, amount, at) VALUES (?, 'stamp', ?, ?)").bind(m.id, count, now)];
        if (earned > 0) stmts.push(env.DB.prepare("INSERT INTO events (member_id, kind, amount, at) VALUES (?, 'earned', ?, ?)").bind(m.id, earned, now));
        await env.DB.batch(stmts);
        return json({ ...publicCard(fresh), earned });
      }

      if (path === "/staff/redeem" && method === "POST") {
        const r = await env.DB.prepare("UPDATE members SET rewards = rewards - 1 WHERE id = ? AND rewards > 0").bind(m.id).run();
        if (!r.meta.changes) return json({ error: "No free drinks on this card yet." }, 400);
        await env.DB.prepare("INSERT INTO events (member_id, kind, amount, at) VALUES (?, 'redeem', 1, ?)").bind(m.id, now).run();
        const fresh = await env.DB.prepare("SELECT * FROM members WHERE id = ?").bind(m.id).first();
        return json(publicCard(fresh));
      }
    }

    return json({ error: "Not found" }, 404);
  } catch (e) {
    return json({ error: "Server error", detail: String(e && e.message || e) }, 500);
  }
}
