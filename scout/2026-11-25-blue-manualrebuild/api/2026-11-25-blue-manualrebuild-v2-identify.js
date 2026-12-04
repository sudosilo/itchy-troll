// GREEN PHONE EDIT: Claude looks at a figure, the other figures on the same page and the page text,
// and names every component in the figure with where it sits, how deep it runs and what to check.
const MODELS = new Set(['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5']);
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const hits = new Map();
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');

function prompt(b) {
  return `You are helping a field technician rebuild a printed machine manual as an interactive exploded 3D view.

Image 1 is the figure being rebuilt. It is ${b.w} pixels wide and ${b.h} pixels tall. Any other images are other figures from the same manual page, often the same machine from another side or from the top, or real photos of the machine. Real photos show what parts look like and help you name them. Use them, the page text and the manual title to work out what each component is and how far it runs front to back.

Manual title: ${b.title || 'unknown'}
Figure name: ${b.figName || 'unknown'}
Page text:
${b.text || '(none)'}

List every distinct physical component you can see in image 1: frames, side plates, rollers, idlers, pulleys, the paper roll, spindles, motors, cylinders, guards, cabinets, sensors, splicers, dancers, brakes, panels. Include every roller and pulley, even small ones. Skip text, dimension lines, arrows, the web path line itself and hatching.

Reply with JSON only, no other words, in exactly this shape:
{"machine":"what the machine is","view":"side, top, front or other","components":[{"name":"short name a technician would use","kind":"roller, pulley, roll, frame, box, motor, cylinder, guard, panel or other","box":[left,top,right,bottom],"depth":[start,end],"what":"one short sentence on what it does","check":"one short sentence on what to check when troubleshooting it"}]}

box is the tight pixel rectangle of the component in image 1, in image 1 pixels, origin top left.
depth is where the component sits front to back across the machine as fractions from 0 (operator side) to 1 (far side), worked out from the top or end views if there are any. Use [0,1] for parts that span the full width, like rollers and side to side frames. If you cannot tell, use null.
Name rollers by job when you can tell (infeed nip roller, dancer roller, idler, chill roller). Number repeated ones left to right.`;
}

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
  if (list.length >= 10) return res.status(429).json({ error: 'Too many at once, wait a minute' });
  list.push(now); hits.set(ip, list);

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 5).map(s => String(s || '').replace(/^data:image\/\w+;base64,/, '')).filter(Boolean);
  if (!imgs.length || imgs.reduce((n, s) => n + s.length, 0) > 2.2e7) return res.status(400).json({ error: 'Missing or oversized images' });
  const model = MODELS.has(b.model) ? b.model : 'claude-sonnet-5-5';
  const info = { w: +b.w || 0, h: +b.h || 0, title: String(b.title || '').slice(0, 200), figName: String(b.figName || '').slice(0, 100), text: String(b.text || '').slice(0, 8000) };

  const content = [];
  const labels = Array.isArray(b.labels) ? b.labels : []; // GREEN PHONE EDIT: the app can mark an image as a real photo of the machine
  imgs.forEach((data, i) => { content.push({ type: 'text', text: 'Image ' + (i + 1) + ', ' + (String(labels[i] || '').slice(0, 120) || (i ? 'another figure from the same page' : 'the figure being rebuilt')) }); content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }); });
  content.push({ type: 'text', text: prompt(info) });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 8000, temperature: 0, messages: [{ role: 'user', content }] })
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Claude refused the figure' });
    const t = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const a = t.indexOf('{'), z = t.lastIndexOf('}');
    let out = null; try { out = JSON.parse(t.slice(a, z + 1)); } catch (e) { }
    if (!out || !Array.isArray(out.components)) return res.status(502).json({ error: 'Claude answered but not in the expected shape, try again' });
    return res.status(200).json(Object.assign(out, { model }));
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Claude: ' + e.message });
  }
};
