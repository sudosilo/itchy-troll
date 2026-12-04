// Request access and approvals. Anyone can send a request from the sign in page.
// Only a login listed in manualrebuild_admins can see, approve or deny requests.
const SB_URL = 'https://zasyjjoypkpvyqdueums.supabase.co';
const SB_PUB = 'sb_publishable_iFsIWHo1XN6bO6S5z5vJEg_k6IRq94z';
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const hits = new Map();
const svc = () => process.env.MR_SB_SECRET || '';
function sh(extra) { const k = svc(), h = Object.assign({ apikey: k, 'Content-Type': 'application/json' }, extra || {}); if (/^eyJ/.test(k)) h.Authorization = 'Bearer ' + k; return h; }
async function rest(path, opt) { const r = await fetch(SB_URL + '/rest/v1/' + path, Object.assign({}, opt, { headers: sh((opt || {}).headers) })); const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = t; } if (!r.ok) throw new Error((d && (d.message || d.msg)) || ('database error ' + r.status)); return d; }
async function who(req) { const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''); if (!t) return null; const r = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_PUB, Authorization: 'Bearer ' + t } }); if (!r.ok) return null; return r.json(); }
async function isAdmin(u) { if (!u || !u.id) return false; const d = await rest('manualrebuild_admins?select=user_id&user_id=eq.' + encodeURIComponent(u.id)); return Array.isArray(d) && d.length > 0; }
function tempPass() { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const b = require('crypto').randomBytes(14); for (const x of b) s += a[x % a.length]; return s; }
const okEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);

module.exports = async (req, res) => {
  const origin = req.headers.origin || '';
  const ok = ALLOWED.some(r => r.test(origin));
  if (ok) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!ok) return res.status(403).json({ error: 'Not allowed from this site' });
  if (!svc()) return res.status(500).json({ error: 'Access requests are not set up on the server yet' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  try {
    if (b.action === 'request') {
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x', now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 3600000);
      if (list.length >= 5) return res.status(429).json({ error: 'Too many requests, try again later' });
      list.push(now); hits.set(ip, list);
      const email = String(b.email || '').trim().toLowerCase().slice(0, 254), name = String(b.name || '').trim().slice(0, 100), note = String(b.note || '').trim().slice(0, 500);
      if (!okEmail(email)) return res.status(400).json({ error: 'Enter a real email' });
      const open = await rest('manualrebuild_access_requests?select=id&status=eq.pending&email=eq.' + encodeURIComponent(email));
      if (!open.length) await rest('manualrebuild_access_requests', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ email, name, note }) });
      return res.status(200).json({ ok: true });
    }
    const u = await who(req);
    if (!u) return res.status(401).json({ error: 'Sign in again' });
    const admin = await isAdmin(u);
    if (b.action === 'me') return res.status(200).json({ admin });
    if (!admin) return res.status(403).json({ error: 'Only the admin can do that' });
    if (b.action === 'list') {
      const d = await rest('manualrebuild_access_requests?select=id,email,name,note,created_at&status=eq.pending&order=created_at.asc');
      return res.status(200).json({ requests: d });
    }
    const id = String(b.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'Bad request id' });
    const rows = await rest('manualrebuild_access_requests?select=id,email,status&id=eq.' + id);
    if (!rows.length || rows[0].status !== 'pending') return res.status(404).json({ error: 'That request is already handled' });
    if (b.action === 'deny') {
      await rest('manualrebuild_access_requests?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'denied', decided_at: new Date().toISOString() }) });
      return res.status(200).json({ ok: true });
    }
    if (b.action === 'approve') {
      const pass = tempPass();
      const r = await fetch(SB_URL + '/auth/v1/admin/users', { method: 'POST', headers: sh(), body: JSON.stringify({ email: rows[0].email, password: pass, email_confirm: true }) });
      const d = await r.json().catch(() => ({}));
      const exists = r.status === 422 || /already/i.test(d.msg || d.message || '');
      if (!r.ok && !exists) return res.status(502).json({ error: d.msg || d.message || 'Could not make the login' });
      await rest('manualrebuild_access_requests?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'approved', decided_at: new Date().toISOString() }) });
      return res.status(200).json({ ok: true, email: rows[0].email, password: exists ? null : pass, existed: exists });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    return res.status(502).json({ error: e.message });
  }
};
