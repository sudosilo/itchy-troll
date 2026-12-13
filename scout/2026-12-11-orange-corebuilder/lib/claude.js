// Anthropic Messages API over streaming fetch. No SDK needed.
const KEY = () => process.env.ANTHROPIC_API_KEY;
const MODEL = () => process.env.MODEL || 'claude-sonnet-5-5';

async function askOnce({ system, messages, maxTokens }) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': KEY(),
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({ model: MODEL(), max_tokens: maxTokens, stream: true, system, messages })
  });
  if (!r.ok) throw new Error('anthropic ' + r.status + ' ' + (await r.text()).slice(0, 400));
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let out = '';
  let stop = null;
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
      if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason;
      if (ev.type === 'error') throw new Error('anthropic stream: ' + (ev.error && ev.error.message));
    }
  }
  return { out, stop };
}

// Long outputs: when the model hits the token limit, ask it to carry on from the exact spot, up to 4 more passes.
async function ask({ system, prompt, maxTokens = 32000 }) {
  if (!KEY()) throw new Error('ANTHROPIC_API_KEY not set');
  let text = '';
  for (let pass = 0; pass < 5; pass++) {
    const messages = [{ role: 'user', content: prompt }];
    if (text) {
      messages.push({ role: 'assistant', content: text });
      messages.push({ role: 'user', content: 'Your reply was cut off by the length limit. Continue from the exact character where it stopped. Output only the continuation, with no repeated text, no preamble and no code fence.' });
    }
    const { out, stop } = await askOnce({ system, messages, maxTokens });
    text += out;
    if (stop !== 'max_tokens') break;
  }
  return text;
}

function extractBetween(text, open, close) {
  const a = text.indexOf(open);
  const b = text.lastIndexOf(close);
  if (a >= 0 && b > a) return text.slice(a + open.length, b).trim();
  // Fallbacks for html files: a fenced html block, or a bare document from doctype to closing html tag.
  if (open === '<html_file>') {
    const fence = text.match(/```html\s*([\s\S]*?)```/i);
    if (fence && /<html[\s>]/i.test(fence[1])) return fence[1].trim();
    const d = text.search(/<!doctype html/i);
    const e = text.toLowerCase().lastIndexOf('</html>');
    if (d >= 0 && e > d) return text.slice(d, e + 7).trim();
  }
  return null;
}

function extractJson(text) {
  const tagged = extractBetween(text, '<json>', '</json>');
  const src = tagged || text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  return JSON.parse(src);
}

module.exports = { ask, extractBetween, extractJson, MODEL };
