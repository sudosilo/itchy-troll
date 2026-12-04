// BLUE PHONE EDIT: Claude follows the web (paper, film, foil) through a machine figure in order,
// from the unwind or infeed to the rewind or outfeed, so Web Path 3D can rebuild it.
const MODELS = new Set(['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5']);
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const hits = new Map();
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');

function prompt(b) {
  return `You are helping a field technician rebuild the web path of a web handling machine from its printed manual, so it can be shown as a moving 3D model. The web is the continuous sheet the machine carries: paper, film, foil, label stock, fabric. Machines like this include unwind stands, feeders, unwinders and rewinders, slitter rewinders, splicers, laminators, coaters, printing presses, sheeters and folders.

Image 1 is the figure being rebuilt. It is ${b.w} pixels wide and ${b.h} pixels tall, origin top left. Any other images are other figures from the same manual, from the same page or the pages next to it, labeled with where they came from. Often one is a top view or end view of the same machine. Use them, the page text and the manual title to work out the threading path, how many lanes the web runs in, and where each lane sits across the width of the machine.

Manual title: ${b.title || 'unknown'}
Figure name: ${b.figName || 'unknown'}
Page text:
${b.text || '(none)'}

Round parts already found in image 1 (ref, name, center x, center y, radius, in image 1 pixels):
${b.rounds || '(none)'}

Other named parts already found in image 1 (name and box):
${b.others || '(none)'}

Follow the web from where it enters the machine to where it leaves, in threading order. Every roller, idler, nip, dancer, drum, chill roll, spreader, splice roller and roll the web touches is one step, in the order the web reaches it. The parent roll on the unwind is the first step when it is drawn, and the finished roll on the rewind is the last step when it is drawn. If the web enters or leaves without a drawn roll, start or end with a point step where it enters or leaves. A roller the web never touches is not a step. If the web is slit into lanes that go to separate rewinds, splits into separate paths, or more than one web runs through the machine, put the widest or first lane in path and every other lane in lanes, each followed in threading order from where it leaves the main path (or enters the machine) to where it leaves.

Reply with JSON only, no other words, in exactly this shape:
{"machine":"what the machine is","flow":"one sentence on how the web travels through it","across":[start,end],"path":[{"ref":ref number from the list above or null,"name":"short name a technician would use","kind":"unwind, rewind, roller, nip, dancer, chill, drum, spreader, drive or point","x":center x,"y":center y,"r":radius,"what":"one short sentence on what this step does to the web"}],"lanes":[{"name":"short lane name","splits_after":index in path of the last main step this lane shares, or null,"across":[start,end],"path":[steps in the same shape as path]}],"boxes":[{"name":"short name","box":[left,top,right,bottom],"what":"one short sentence"}]}

across is where that web or lane sits across the width of the machine, as fractions from 0 at the operator side to 1 at the far side, worked out from top or end views when there are any. Use [0.1,0.9] for a single full width web when you cannot tell. Use an empty lanes list when the web runs as one lane.

Use the listed ref when a step is one of the round parts above, and copy its center and radius. For anything else give its center and radius in image 1 pixels. For a point step use r 0.
boxes are the cabinets, stands, frames, ovens, dryers, guards, splicer heads, motors and control panels in image 1 that the web passes through or beside, as tight pixel rectangles in image 1 pixels. Leave out side plates that cover the whole machine.`;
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
  const info = { w: +b.w || 0, h: +b.h || 0, title: String(b.title || '').slice(0, 200), figName: String(b.figName || '').slice(0, 100), text: String(b.text || '').slice(0, 8000), rounds: String(b.rounds || '').slice(0, 8000), others: String(b.others || '').slice(0, 6000) };

  const content = [];
  const caps = Array.isArray(b.captions) ? b.captions.map(c => String(c || '').slice(0, 80)) : [];
  imgs.forEach((data, i) => { content.push({ type: 'text', text: 'Image ' + (i + 1) + (i ? ', another figure, ' + (caps[i] || 'from the same page') : ', the figure being rebuilt') }); content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }); });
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
    if (!out || !Array.isArray(out.path) || out.path.length < 2) return res.status(502).json({ error: 'Claude answered but not in the expected shape, try again' });
    return res.status(200).json(Object.assign(out, { model }));
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Claude: ' + e.message });
  }
};
