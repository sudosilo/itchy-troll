const L = require('./_lib.js');

// One money tracking for the shared footer. With ?site= it counts one donate tap per person per site per day.
// With no site it returns every site's taps and every site's paid one money donations (recorded by stripe-webhook.js).
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|node-fetch|axios/i;

function hash(raw) { const o = {}; for (let i = 0; i < (raw || []).length; i += 2) o[raw[i]] = Number(raw[i + 1]); return o; }

module.exports = async function onemoney(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (!req.query.site) {
    try {
      const r = await L.redis([['HGETALL', 'onemoney:taps'], ['HGETALL', 'onemoney:paid'], ['HGETALL', 'onemoney:cents']]);
      return L.send(res, 200, { ok: true, taps: hash(r[0]), paid: hash(r[1]), cents: hash(r[2]) });
    } catch (e) { return L.fail(res, 503, 'service_unavailable'); }
  }
  const site = String(req.query.site || '').toLowerCase().slice(0, 120);
  if (!/^[a-z0-9.-]+(\/[a-z0-9._-]+)?$/.test(site)) return L.fail(res, 400, 'bad_site');
  if (BOTS.test(String(req.headers['user-agent'] || ''))) return L.send(res, 200, { ok: true, counted: false });
  const day = new Date().toISOString().slice(0, 10);
  try {
    const first = (await L.redis([['SET', 'omseen:' + day + ':' + site + ':' + L.ipKey(req), '1', 'NX', 'EX', '90000']]))[0];
    if (first) await L.redis([['HINCRBY', 'onemoney:taps', site, 1]]);
    L.send(res, 200, { ok: true, counted: !!first });
  } catch (e) { L.fail(res, 503, 'service_unavailable'); }
};
