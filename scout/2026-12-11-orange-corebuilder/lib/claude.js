// Anthropic Messages API over streaming fetch. No SDK needed.
const KEY = () => process.env.ANTHROPIC_API_KEY;
const MODEL = () => process.env.MODEL || 'claude-sonnet-5-5';

async function ask({ system, prompt, maxTokens = 32000 }) {
  if (!KEY()) throw new Error('ANTHROPIC_API_KEY not set');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': KEY(),
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL(),
      max_tokens: maxTokens,
      stream: true,
      system,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!r.ok) throw new Error('anthropic ' + r.status + ' ' + (await r.text()).slice(0, 400));
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let out = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const d = line.slice(5).trim();
      if (!d) continue;
      let ev;
      try { ev = JSON.parse(d); } catch { continue; }
      if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') out += ev.delta.text;
      if (ev.type === 'error') throw new Error('anthropic stream: ' + (ev.error && ev.error.message));
    }
  }
  return out;
}

function extractBetween(text, open, close) {
  const a = text.indexOf(open);
  const b = text.lastIndexOf(close);
  if (a < 0 || b < 0 || b <= a) return null;
  return text.slice(a + open.length, b).trim();
}

function extractJson(text) {
  const tagged = extractBetween(text, '<json>', '</json>');
  const src = tagged || text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return JSON.parse(src);
}

module.exports = { ask, extractBetween, extractJson, MODEL };
