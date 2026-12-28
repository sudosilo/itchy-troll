// Snowball v1 nightly price and dividend fetcher.
// Runs in GitHub Actions, writes data/snowball-v1-prices.json.
import fs from 'node:fs';

const OUT = 'data/snowball-v1-prices.json';
const TICKERS = ['MCD','KO','PEP','PG','JNJ','WMT','HD','YUM','SBUX','O','VZ','T','XOM','CVX','AAPL','MSFT','NVDA','TSLA','AMZN','SCHD','VOO','JEPI'];
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'Accept': 'application/json,text/csv,*/*' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = s => new Date(s * 1000).toISOString().slice(0, 10);

let prev = { dates: [], tickers: {} };
try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}

function prevSeries(sym) {
  const p = prev.tickers && prev.tickers[sym];
  if (!p || !prev.dates) return null;
  const m = new Map();
  prev.dates.forEach((d, i) => { if (p.c[i] != null) m.set(d, p.c[i]); });
  return { name: p.name || sym, prices: m, divs: p.div || [] };
}

async function yahoo(sym) {
  for (const host of ['query1', 'query2']) {
    for (let i = 0; i < 3; i++) {
      try {
        const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5y&interval=1d&events=div%2Csplit&includeAdjustedClose=false`;
        const r = await fetch(url, { headers: UA });
        if (!r.ok) throw new Error('status ' + r.status);
        const j = await r.json();
        const res = j.chart.result[0];
        const cl = res.indicators.quote[0].close;
        const prices = new Map();
        res.timestamp.forEach((t, k) => { if (cl[k] != null) prices.set(day(t), +cl[k].toFixed(2)); });
        const divs = Object.values((res.events && res.events.dividends) || {})
          .map(d => [day(d.date), +(+d.amount).toFixed(4)])
          .sort((a, b) => a[0] < b[0] ? -1 : 1);
        if (prices.size < 50) throw new Error('too few rows');
        return { name: res.meta.longName || res.meta.shortName || sym, prices, divs };
      } catch (e) {
        console.log(`yahoo ${host} ${sym} try ${i + 1}: ${e.message}`);
        await sleep(1500 * (i + 1));
      }
    }
  }
  return null;
}

async function stooq(sym) {
  try {
    const r = await fetch(`https://stooq.com/q/d/l/?s=${sym.toLowerCase()}.us&i=d`, { headers: UA });
    if (!r.ok) throw new Error('status ' + r.status);
    const txt = await r.text();
    const rows = txt.trim().split('\n').slice(1);
    const cutoff = new Date(); cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 5);
    const cut = cutoff.toISOString().slice(0, 10);
    const prices = new Map();
    for (const row of rows) {
      const [d, , , , c] = row.split(',');
      if (d >= cut && c && !isNaN(+c)) prices.set(d, +(+c).toFixed(2));
    }
    if (prices.size < 50) throw new Error('too few rows');
    return { name: sym, prices, divs: [] };
  } catch (e) {
    console.log(`stooq ${sym}: ${e.message}`);
    return null;
  }
}

// PURPLE EDIT: third price source
async function nasdaq(sym) {
  const kind = ['SCHD', 'VOO', 'JEPI'].includes(sym) ? 'etf' : 'stocks';
  const iso = s => { const [m, d, y] = String(s).split('/'); return y ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : ''; };
  const num = s => +String(s).replace(/[$,]/g, '');
  const get = async q => {
    const r = await fetch('https:' + '//api.nasdaq.com/api/quote/' + sym + q, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('status ' + r.status);
    return (await r.json()).data;
  };
  try {
    const now = new Date().toISOString().slice(0, 10), cut = (now.slice(0, 4) - 5) + '-' + now.slice(5, 7) + '-01';
    const h = await get(`/historical?assetclass=${kind}&fromdate=${cut}&todate=${now}&limit=9999`);
    const prices = new Map();
    for (const x of h.tradesTable.rows) if (iso(x.date) && num(x.close) > 0) prices.set(iso(x.date), num(x.close));
    if (prices.size < 50) throw new Error('too few rows');
    let divs = null;
    try {
      const v = await get(`/dividends?assetclass=${kind}`);
      divs = v.dividends.rows.map(x => [iso(x.exOrEffDate), num(x.amount)]).filter(x => x[0] >= cut && x[1] > 0).sort((a, b) => a[0] < b[0] ? -1 : 1);
    } catch (e) { console.log(`nasdaq dividends ${sym}: ${e.message}`); }
    return { name: sym, prices, divs };
  } catch (e) { console.log(`nasdaq ${sym}: ${e.message}`); return null; }
}

const series = {};
let misses = 0;
let fresh = 0;
for (const sym of TICKERS) {
  let s = misses < 2 ? await yahoo(sym) : null;
  if (!s) misses++;
  const old = prevSeries(sym);
  if (!s) {
    s = await nasdaq(sym);
    if (s && !s.divs) s.divs = old ? old.divs : [];
    if (s && old) s.name = old.name;
  }
  if (!s) {
    s = await stooq(sym);
    if (s && old) { s.name = old.name; s.divs = old.divs; }
  }
  if (s) fresh++;
  else if (old) s = old;
  if (s) series[sym] = s;
  await sleep(400);
}

const allDates = [...new Set(Object.values(series).flatMap(s => [...s.prices.keys()]))].sort();
const out = { updated: new Date().toISOString(), fresh, dates: allDates, tickers: {} };
for (const [sym, s] of Object.entries(series)) {
  let lastPx = null;
  const c = allDates.map(d => {
    if (s.prices.has(d)) lastPx = s.prices.get(d);
    return lastPx;
  });
  out.tickers[sym] = { name: s.name, c, div: s.divs };
}

fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`wrote ${OUT}: ${Object.keys(out.tickers).length} tickers, ${fresh} fresh, ${allDates.length} days`);
