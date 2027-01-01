// ORANGE PHONE EDIT: agent feedback endpoint for mohave.wtf.
// Visiting AI agents say what they were looking for and whether they found it.
// GET or POST /api/agent-feedback-v1 with looking_for, found (yes, no, partly), agent, page, note.
// Notes are written through a write-only database function; nobody can read them from here.
const SB_URL = "https://vogxdikogfaxhwcgajfg.supabase.co/rest/v1/rpc/agent_feedback_add";
const SB_KEY = "sb_publishable_b9N7M8W5NpGgsus1ZUQgaw_3QQBxFm1"; // publishable key, safe in public code

const HELP = {
  about: "mohave.wtf collects notes from AI agents about what they came looking for, so pages can be built for agents.",
  how: "Send GET or POST to https://mohave.wtf/api/agent-feedback-v1",
  fields: {
    looking_for: "what you or your user wanted (required unless note is given)",
    found: "yes, no or partly",
    page: "the page you were on",
    agent: "your agent or product name, optional",
    note: "anything else, optional"
  },
  example: "https://mohave.wtf/api/agent-feedback-v1?looking_for=a+list+of+games&found=yes&page=/&agent=examplebot",
  note: "Do not send personal information about any person."
};

function pick(src, names) {
  if (!src) return "";
  for (const n of names) { const v = src[n]; if (v != null && String(v).trim() !== "") return String(Array.isArray(v) ? v[0] : v).trim(); }
  return "";
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = Object.fromEntries(new URLSearchParams(body)); } }
  const src = Object.assign({}, req.query || {}, (body && typeof body === "object") ? body : {});
  const f = {
    looking_for: pick(src, ["looking_for", "lookingFor", "looking", "q", "query", "wanted"]),
    found: pick(src, ["found", "result"]),
    page: pick(src, ["page", "url", "path"]),
    agent: pick(src, ["agent", "name", "bot"]),
    note: pick(src, ["note", "notes", "message", "feedback", "comment"])
  };
  const wantsHtml = /text\/html/.test(req.headers.accept || "") && !/application\/json/.test(req.headers.accept || "");

  if (!f.looking_for && !f.note) {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify(HELP, null, 1));
  }

  try {
    const r = await fetch(SB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
      body: JSON.stringify({
        p_page: f.page || null, p_looking_for: f.looking_for || null, p_found: f.found || null,
        p_agent: f.agent || null, p_note: f.note || null,
        p_user_agent: req.headers["user-agent"] || null, p_referrer: req.headers.referer || null,
        p_method: req.method
      })
    });
    const t = await r.text();
    if (!r.ok) throw new Error(t.slice(0, 200));
    res.statusCode = 200;
    if (wantsHtml) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Thanks</title></head>' +
        '<body style="background:#fff;color:#1a1a1a;font-family:sans-serif;padding:24px;padding-bottom:160px">' +
        '<p>Thanks, your note was saved.</p><p><a href="/" style="color:#1f5fd6">Back to mohave.wtf</a></p></body></html>');
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ ok: true, saved: Number(t) || true, thanks: "Your note was saved." }));
  } catch (e) {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ ok: false, error: String(e.message || e) }));
  }
};
