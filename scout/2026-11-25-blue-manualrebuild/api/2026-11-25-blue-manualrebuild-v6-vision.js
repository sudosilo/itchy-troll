// GREEN PHONE EDIT: two vision jobs for the parts studio.
// task "pcb": read a circuit board figure or photo and list every component with its reference, value, package and box.
// task "locate": find the parts of a figure inside a real photo, so the photo can carry labels over each part.
const MODELS = new Set(['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5']);
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const hits = new Map();
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');

function pcbPrompt(b) {
  return `You are helping a field technician identify the parts on a circuit board so they can troubleshoot and order replacements.

Image 1 is the board being read. It is ${b.w} pixels wide and ${b.h} pixels tall. Any other images are other figures from the same manual page or real photos of the same board. Use them, the page text and the manual title to read markings and work out what each part does.

Manual title: ${b.title || 'unknown'}
Figure name: ${b.figName || 'unknown'}
Page text:
${b.text || '(none)'}

List every component you can see in image 1: integrated circuits, microcontrollers, memory, regulators, transistors, MOSFETs, diodes, LEDs, resistors, capacitors (ceramic, electrolytic, film, tantalum), inductors, transformers, crystals, oscillators, fuses, relays, connectors, headers, terminal blocks, switches, buttons, potentiometers, jumpers, test points, heatsinks, batteries, displays, optocouplers. Include small parts. Skip copper traces, vias, mounting holes and silkscreen outlines with no part in them.

Reply with JSON only, no other words, in exactly this shape:
{"board":"what the board is and what it does","board_mm":[width,height],"callouts":[{"number":"callout number or letter printed in the figure","label":"what the legend or page text says it is, like Master LED","box":[left,top,right,bottom],"what":"one short sentence on what it means for the technician, like what the LED shows when lit"}],"components":[{"ref":"reference designator from the silkscreen, like R12, C3, U1, or your best guess with a question mark","type":"ic, resistor, capacitor, electrolytic, inductor, transformer, diode, led, transistor, mosfet, regulator, crystal, fuse, relay, connector, header, switch, potentiometer, heatsink, battery, display, other","value":"value or part number read off the part or silkscreen, like 10k, 100uF 25V, LM7805, ATmega328P, or empty","package":"package like 0805, SOIC-8, TO-220, DIP-16, radial, or empty","box":[left,top,right,bottom],"round":true or false,"height_mm":number,"what":"one short sentence on what it does on this board","check":"one short sentence on how to test it or what failure looks like","damage":"visible damage like bulging, burn marks, cracks or corrosion, or empty"}]}

callouts: many manual figures mark spots on the board with numbered balloons, arrows or leader lines and explain them in a legend or the page text. List every one. Its box is the part or spot on the board the leader line points to, not the balloon itself. Use an empty list if there are none.

Only list components that sit on the board itself, not legend swatches or drawings beside it. box is the tight pixel rectangle of the part in image 1, in image 1 pixels, origin top left. round is true when the part looks round from above, like an electrolytic capacitor or a buzzer. height_mm is how tall the part stands off the board. board_mm is your estimate of the board size in millimeters, or null.`;
}

// GREEN PHONE EDIT: task "diagram": read a block or wiring diagram into boxes, connectors and the wires between them.
function diagramPrompt(b) {
  return `Image 1 is a block, wiring or connection diagram from a technical manual. It is ${b.w} pixels wide and ${b.h} pixels tall. A technician wants it rebuilt as an editable 3D diagram.

Manual title: ${b.title || 'unknown'}
Figure name: ${b.figName || 'unknown'}
Page text:
${b.text || '(none)'}

Find every box (board, module, device, power supply, sensor, motor, panel or other unit), every connector or port drawn on a box (often labeled like P1, J3, CN2), and every wire, cable or line that joins them. Use the page text to say what each box is.

Reply with JSON only, no other words, in exactly this shape:
{"title":"short name for the diagram","nodes":[{"id":"n1","name":"label on the box","kind":"board, module, device, power, sensor, motor, panel or other","box":[left,top,right,bottom],"what":"one short sentence on what it is or does"}],"ports":[{"id":"p1","node":"n1","name":"connector label or empty","box":[left,top,right,bottom]}],"links":[{"from":"port id or node id","to":"port id or node id","label":"label written on or near the line, like P2, or empty","what":"one short sentence on what the cable carries, or empty"}]}

Boxes are tight pixel rectangles in image 1, origin top left. Every link must join two different boxes. When a line ends at a connector, use the port id, otherwise use the node id. When a line splits to two places, list a link to each.`;
}

// GREEN PHONE EDIT: task "narrate": write what a narrator says over one slide or manual page.
function narratePrompt(b) {
  return `Image 1 is one slide or page from a presentation or technical manual, shown full screen to an audience of field technicians. Write what a narrator says aloud while it is on screen.

Presentation title: ${b.title || 'unknown'}
Slide ${b.figName || ''}
Text on the slide or page:
${b.text || '(none)'}

Explain what the slide shows and why it matters, in plain spoken sentences a technician can follow by ear. Read out numbers, part names and steps clearly. Describe any diagram or photo briefly. Do not read every word on the slide, and do not say "this slide" more than once. About ${b.secs || 40} seconds of speech. No lists, no symbols, no markdown, no headings.

Reply with JSON only, no other words, in exactly this shape:
{"narration":"the words to speak"}`;
}

function locatePrompt(b) {
  return `Image 1 is a real photo of a machine or circuit board. Image 2 is a figure of the same thing from its manual. The technician wants labels over each part in the photo.

Here are the parts already identified in the figure, as id, name and what it does:
${b.parts}

Find each of those parts in image 1, the photo. Image 1 is ${b.w} pixels wide and ${b.h} pixels tall. Only include parts you can see in the photo. If you see important parts in the photo that are not on the list, add them with id "new".

Reply with JSON only, no other words, in exactly this shape:
{"found":[{"id":"the id from the list, or new","name":"part name","box":[left,top,right,bottom],"sure":"high, medium or low","what":"for new parts only, one short sentence on what it does"}],"notes":"one or two sentences on anything the technician should notice in the photo, like damage, missing parts or something different from the figure"}

box is the tight pixel rectangle of the part in image 1, in image 1 pixels, origin top left.`;
}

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
  if (list.length >= 10) return res.status(429).json({ error: 'Too many at once, wait a minute' });
  list.push(now); hits.set(ip, list);

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const task = ['locate', 'diagram', 'narrate'].includes(b.task) ? b.task : 'pcb';
  const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 5).map(s => String(s || '').replace(/^data:image\/\w+;base64,/, '')).filter(Boolean);
  if (!imgs.length || imgs.reduce((n, s) => n + s.length, 0) > 2.2e7) return res.status(400).json({ error: 'Missing or oversized images' });
  const labels = Array.isArray(b.labels) ? b.labels : [];
  const model = MODELS.has(b.model) ? b.model : 'claude-sonnet-5-5';
  const info = {
    w: +b.w || 0, h: +b.h || 0, secs: Math.max(10, Math.min(120, +b.secs || 40)), title: String(b.title || '').slice(0, 200), figName: String(b.figName || '').slice(0, 100), text: String(b.text || '').slice(0, 8000),
    parts: (Array.isArray(b.parts) ? b.parts : []).slice(0, 120).map(p => String(p.id).slice(0, 40) + ' | ' + String(p.name || '').slice(0, 60) + ' | ' + String(p.what || '').slice(0, 140)).join('\n') || '(none)'
  };

  const content = [];
  imgs.forEach((data, i) => { content.push({ type: 'text', text: 'Image ' + (i + 1) + (labels[i] ? ', ' + String(labels[i]).slice(0, 120) : '') }); content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }); });
  content.push({ type: 'text', text: task === 'pcb' ? pcbPrompt(info) : task === 'diagram' ? diagramPrompt(info) : task === 'narrate' ? narratePrompt(info) : locatePrompt(info) });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: task === 'diagram' || task === 'narrate' ? 6000 : 12000, temperature: 0, messages: [{ role: 'user', content }] })
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: (d.error && d.error.message) || 'Claude refused the image' });
    const t = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const a = t.indexOf('{'), z = t.lastIndexOf('}');
    let out = null; try { out = JSON.parse(t.slice(a, z + 1)); } catch (e) { }
    const listKey = task === 'pcb' ? 'components' : task === 'diagram' ? 'nodes' : 'found';
    if (task === 'narrate') { if (!out || typeof out.narration !== 'string') return res.status(502).json({ error: 'Claude answered but not in the expected shape, try again' }); return res.status(200).json({ narration: out.narration, model, task }); }
    if (!out || !Array.isArray(out[listKey])) return res.status(502).json({ error: 'Claude answered but not in the expected shape, try again' });
    return res.status(200).json(Object.assign(out, { model, task }));
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach Claude: ' + e.message });
  }
};
