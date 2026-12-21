const L = require('./_lib.js');
const ONEMONEY = require('./_onemoney.js');

// Counts one visit per person per site per day. People are told apart by a hashed address that expires after a day.
// With no site, returns every site's total. Open to every origin so any of the apps can report, wherever it is hosted.
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|node-fetch|axios/i;

module.exports = async function (req, res) {
  if (req.query.onemoney) return ONEMONEY(req, res);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (!req.query.site) {
    // no site given: return the totals for every site (read by mohave.wtf)
    try {
      const raw = (await L.redis([['HGETALL', 'visits']]))[0] || [], visits = {};
      for (let i = 0; i < raw.length; i += 2) visits[raw[i]] = Number(raw[i + 1]);
      res.setHeader('Cache-Control', 'public, max-age=300');
      return L.send(res, 200, { ok: true, visits: visits });
    } catch (e) { return L.fail(res, 503, 'service_unavailable'); }
  }
  const site = String(req.query.site || '').toLowerCase().slice(0, 120);
  if (!/^[a-z0-9.-]+(\/[a-z0-9._-]+)?$/.test(site)) return L.fail(res, 400, 'bad_site');
  if (BOTS.test(String(req.headers['user-agent'] || ''))) return L.send(res, 200, { ok: true, counted: false });
  const day = new Date().toISOString().slice(0, 10);
  try {
    const first = (await L.redis([['SET', 'vseen:' + day + ':' + site + ':' + L.ipKey(req), '1', 'NX', 'EX', '90000']]))[0];
    let total;
    if (first) total = (await L.redis([['HINCRBY', 'visits', site, 1], ['HINCRBY', 'visits:' + day, site, 1], ['EXPIRE', 'visits:' + day, 3456000]]))[0];
    else total = Number((await L.redis([['HGET', 'visits', site]]))[0] || 0);
    L.send(res, 200, { ok: true, counted: !!first, visits: total });
  } catch (e) {
    L.fail(res, 503, 'service_unavailable');
  }
};
