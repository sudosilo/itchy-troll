// GREEN PHONE EDIT: Ask the manual. The app finds the pages that match a question and sends their text here,
// Claude answers only from those pages and cites each one so the app can link straight to it.
const MODELS = new Set(['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5']);
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');
const hits = new Map();

module.exports = async (req, res) => {
  const origin = req.headers.origin || '';
  const ok = !origin || ALLOWED.some(r => r.test(origin));
  if (origin && ok) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!ok) return res.status(403).json({ error: 'Not allowed from this site' });
  if (!(await signedIn(req))) return res.status(401).json({ error: 'Sign in again, your session ran out' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'The Claude key is not set on the server yet' });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= 15) return res.status(429).json({ error: 'Too many at once, wait a minute' });
  list.push(now); hits.set(ip, list);

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const model0 = MODELS.has(b.model) ? b.model : 'claude-sonnet-5-5';
  // GREEN PHONE EDIT: Tell Claude. The technician gives Claude a note to keep; Claude reads it back in a sentence or two.
  if (b.mode === 'note') {
    const note = String(b.note || '').slice(0, 4000).trim();
    if (!note) return res.status(400).json({ error: 'Write the note first' });
    const where = String(b.where || '').slice(0, 300), ctx = String(b.context || '').slice(0, 6000), scope0 = String(b.scope || 'this manual').slice(0, 200);
    const np = `You work inside a field technician's manual app for ${scope0}. The technician wants you to keep this note about ${where || 'a page'} and use it in every later answer, narration and diagram reading:

<note>${note}</note>

What the app knows about that spot:
${ctx || '(nothing yet)'}

Read the note back in one or two plain sentences that say what you will remember, using the exact names from the page, figure and parts where they match. If the note seems to conflict with the page or leaves something unclear, say so in one short sentence. No greeting, no markdown, no bullet symbols.`;
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: model0, max_tokens: 300, temperature: 0, messages: [{ role: 'user', content: np }] })
      });
      const d = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Claude refused the note' });
      return res.status(200).json({ ack: (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim() });
    } catch (e) { return res.status(502).json({ error: 'Could not reach Claude: ' + e.message }); }
  }
  // GREEN PHONE EDIT: the instructor. Writes a curveball from one page and keeps the answer, or grades an answer against it.
  if (b.mode === 'quiz' || b.mode === 'grade') {
    const text = String(b.text || '').slice(0, 6000).trim();
    if (!text) return res.status(400).json({ error: 'No page text to work from' });
    let qp;
    if (b.mode === 'quiz') {
      const avoid = (Array.isArray(b.avoid) ? b.avoid : []).slice(-10).map(x => String(x).slice(0, 300));
      qp = `You are a field service instructor drilling a technician who repairs ${String(b.scope || 'equipment').slice(0, 200)}. The technician has a manual app with a search box at the top that finds words in page text, notes, figure names, part names, part notes and wiring diagram boxes, and opens the page. Here is one page of the manual, ${String(b.ref || '').slice(0, 120)}:

<page>
${text}
</page>
${avoid.length ? '\nDo not repeat these earlier questions:\n' + avoid.join('\n') + '\n' : ''}
Write one curveball question a technician could face in the field whose answer is a short, specific fact stated on this page, like a number, setting, part name, connector, color, sequence step or limit. Phrase it as a field situation in your own words, not copied from the page, so a lazy word for word search will not find it, but the right search will. Do not name the page or the manual.

Reply with JSON only, no other text:
{"question":"the question","answer":"the short answer exactly as the page states it","words":["one to three search words or short phrases copied exactly from the page that lead to it, most unusual first"],"where":"text, figure, part, diagram or note, whichever part of the page holds the answer","route":"one plain sentence on the fastest way to find it in the app, naming what to type in the search"}`;
    } else {
      qp = `You are grading a field technician's answer.
Question: ${String(b.question || '').slice(0, 1000)}
Expected answer from the manual: ${String(b.expected || '').slice(0, 500)}
Technician's answer: ${String(b.given || '').slice(0, 500)}
Page it came from:
<page>
${text}
</page>
Count it correct if it means the same thing as the expected answer, allowing different wording, units written differently or small typos. Count it wrong if a number, name or step differs. Reply with JSON only: {"correct":true or false,"say":"one short plain sentence to the technician, without giving away the answer when it is wrong"}`;
    }
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: model0, max_tokens: 600, temperature: b.mode === 'quiz' ? 0.9 : 0, messages: [{ role: 'user', content: qp }] })
      });
      const d = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Claude refused' });
      const raw = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
      const m = raw.match(/\{[\s\S]*\}/);
      let out = null; try { out = m && JSON.parse(m[0]); } catch (e) {}
      if (!out) return res.status(502).json({ error: 'The instructor answered in the wrong shape, tap Next' });
      return res.status(200).json(out);
    } catch (e) { return res.status(502).json({ error: 'Could not reach Claude: ' + e.message }); }
  }
  const question = String(b.question || '').slice(0, 2000).trim();
  if (!question) return res.status(400).json({ error: 'Ask a question first' });
  const docs = (Array.isArray(b.docs) ? b.docs : []).slice(0, 16).map(d => ({ ref: String(d.ref || '').slice(0, 80), text: String(d.text || '').slice(0, 4000) }));
  const history = (Array.isArray(b.history) ? b.history : []).slice(-3).map(h => ({ q: String(h.q || '').slice(0, 1000), a: String(h.a || '').slice(0, 2000) }));
  const model = model0;
  const told = (Array.isArray(b.told) ? b.told : []).slice(-60).map(d => ({ ref: String(d.ref || '').slice(0, 80), text: String(d.text || '').slice(0, 800) }));
  const scope = String(b.scope || 'this manual').slice(0, 200);

  const excerpts = docs.map(d => '<page ref="' + d.ref.replace(/"/g, "'") + '">\n' + d.text + '\n</page>').join('\n\n') || '(no matching pages were found)';
  const toldTxt = told.map(t => '[' + t.ref + '] ' + t.text).join('\n');
  const past = history.map(h => 'Earlier question: ' + h.q + '\nEarlier answer: ' + h.a).join('\n\n');
  const prompt = `You are the reference assistant inside a field technician's manual app. The technician is searching ${scope}. Below are the pages from the manual that best match the question: page text, narration notes, figure and part names, part notes, wiring diagram boxes and cables.

${excerpts}

${toldTxt ? 'Notes the technician told you to remember, with the page each belongs to. Treat them as known facts, use them first, and cite their page:\n' + toldTxt + '\n\n' : ''}${past ? past + '\n\n' : ''}Question: ${question}

Answer from these pages only. Be direct and practical, the way one technician answers another: lead with the answer, then the details that matter, like names, addresses, part numbers, settings and steps. Put the page reference in square brackets right after every fact, copied exactly from the ref attribute, for example [${docs[0] ? docs[0].ref : 'p. 12'}]. Cross reference pages when they connect, for example when a diagram on one page and a table on another describe the same thing. If the pages do not answer the question, say so plainly, say what they do show, and suggest two or three words to search for instead. Plain sentences, no markdown headings, no bullet symbols.`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 1500, temperature: 0, messages: [{ role: 'user', content: prompt }] })
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Claude refused the question' });
    const answer = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
    return res.status(200).json({ answer, model });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Claude: ' + e.message });
  }
};
