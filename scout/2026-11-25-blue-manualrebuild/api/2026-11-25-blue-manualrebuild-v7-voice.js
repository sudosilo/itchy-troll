// GREEN PHONE EDIT: ElevenLabs voice for the slide narrator.
// GET lists the voices on the ElevenLabs account. POST {text, voice} returns the spoken audio as mp3.
const ALLOWED = [/^https:\/\/2026-11-25-blue-manualrebuild[a-z0-9-]*\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');
const hits = new Map();

module.exports = async (req, res) => {
  const origin = req.headers.origin || '';
  const ok = !origin || ALLOWED.some(r => r.test(origin));
  if (origin && ok) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!ok) return res.status(403).json({ error: 'Not allowed from this site' });
  if (!(await signedIn(req))) return res.status(401).json({ error: 'Sign in again, your session ran out' });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return res.status(501).json({ error: 'The ElevenLabs key is not set on the server yet' });

  if (req.method === 'GET') {
    try {
      const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key } });
      const d = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: (d.detail && (d.detail.message || d.detail)) || 'ElevenLabs refused' });
      const voices = (d.voices || []).map(v => ({ id: v.voice_id, name: v.name, accent: (v.labels && (v.labels.accent || v.labels.description)) || '', use: (v.labels && v.labels.use_case) || '' }));
      res.setHeader('Cache-Control', 'private, max-age=600');
      return res.status(200).json({ voices });
    } catch (e) { return res.status(502).json({ error: 'Could not reach ElevenLabs: ' + e.message }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST only' });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= 30) return res.status(429).json({ error: 'Too many at once, wait a minute' });
  list.push(now); hits.set(ip, list);

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const text = String(b.text || '').slice(0, 4500).trim();
  if (!text) return res.status(400).json({ error: 'Nothing to say' });
  const voice = /^[A-Za-z0-9]{10,40}$/.test(String(b.voice || '')) ? b.voice : 'JBFqnCBsd6RMkjVDRZzb';
  const model = b.fast ? 'eleven_flash_v2_5' : 'eleven_multilingual_v2';
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=mp3_44100_128', {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: Math.max(0.7, Math.min(1.2, +b.speed || 1)) } })
    });
    if (!r.ok) { let m = 'ElevenLabs refused'; try { const d = await r.json(); m = (d.detail && (d.detail.message || d.detail.status || JSON.stringify(d.detail))) || m; } catch (e) { } return res.status(r.status).json({ error: m }); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.status(200).send(buf);
  } catch (e) { return res.status(502).json({ error: 'Could not reach ElevenLabs: ' + e.message }); }
};
