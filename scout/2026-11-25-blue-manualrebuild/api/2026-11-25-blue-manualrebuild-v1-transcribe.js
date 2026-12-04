// Reads one manual page photo with Claude and returns its text.
const MODELS = new Set(['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5']);
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const hits = new Map();
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');

const PROMPT = `You are transcribing one photographed page of a printed manual so it can be rebuilt as a clean digital book.

Return only the text printed on the main page, exactly as written. Rules:
Keep the original wording, spelling, numbers, units, part numbers and capitalization. Do not summarize, explain or fix the author's grammar.
Put each heading on its own line, with a blank line before and after it.
Separate paragraphs with one blank line. Join lines that wrap inside a paragraph into one line.
Put each numbered or bulleted list item on its own line, starting with its number or bullet as printed.
Keep key labels like [F1] or [400 fpm] exactly as printed.
Write a figure caption on its own line, as printed.
Skip text that shows through from the back of the sheet (faint, mirrored or reversed), text on other pages, binding, desk, labels or objects outside the page, and running page numbers at the very bottom or top.
Skip words that are only part of a screenshot or diagram unless they are a caption.
If a word is unreadable, write [unclear].
If the page has no readable text, return nothing.
No commentary, no markdown, no quotes around the output.`;

module.exports = async (req, res) => {
  const origin = req.headers.origin || '';
  const ok = ALLOWED.some(r => r.test(origin));
  if (ok) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!ok) return res.status(403).json({ error: 'Not allowed from this site' });
  if (!(await signedIn(req))) return res.status(401).json({ error: 'Sign in again, your session ran out' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'The Claude key is not set on the server yet' });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= 30) return res.status(429).json({ error: 'Too many pages at once, wait a minute' });
  list.push(now); hits.set(ip, list);

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const image = String(body.image || '').replace(/^data:image\/\w+;base64,/, '');
  const model = MODELS.has(body.model) ? body.model : 'claude-sonnet-5-5';
  const lang = String(body.lang || 'English').slice(0, 40);
  if (!image || image.length > 6e6) return res.status(400).json({ error: 'Missing or oversized image' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model, max_tokens: 4096, temperature: 0,
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
          { type: 'text', text: PROMPT + `\nThe manual is written in ${lang}.` }
        ] }]
      })
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Claude refused the page' });
    const text = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
    return res.status(200).json({ text, model });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Claude: ' + e.message });
  }
};
