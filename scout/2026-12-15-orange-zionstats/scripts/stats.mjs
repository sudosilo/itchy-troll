// Turns one full test bed state (GET /api/state?all=1) into compact statistics, a map layer and a daily report.
// Plain code. No language model is called anywhere in this file.
export const S = 79248; // chunk size in mm, same as the test bed engine

const VEHICLES = new Set(['car', 'truck', 'cart', 'bike']);
const PEOPLE = new Set(['person', 'cyclist']);
const lineLen = pts => { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return d; };
const world = (r, p) => [p[0], p[1]]; // record coordinates are already world mm
const dm = v => Math.round(v / 100); // mm to decimeters
// Turn stamps are UTC (2026-12-20T135633). Days in this record are Pacific days, so the afternoon run reports its own day.
export function pacificDay(stamp) {
  const m = String(stamp).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?/);
  if (!m) return String(stamp).slice(0, 10);
  if (!m[4]) return m[1] + '-' + m[2] + '-' + m[3];
  return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toLocaleDateString('en-CA', {timeZone: 'America/Los_Angeles'});
}
export const todayPacific = () => new Date().toLocaleDateString('en-CA', {timeZone: 'America/Los_Angeles'});

export function compute(state, date) {
  const recs = state.allRecords || [];
  const c = (state.census && state.census.totals) || {};
  const canon = state.canon || {};
  const agentInfo = {};
  for (const a of state.agents || []) agentInfo[a.id] = a.info || {};
  const per = {};
  const A = id => per[id] || (per[id] = {people: 0, vehicles: 0, streetM: 0, records: 0});
  const chunkMap = new Map();
  const ck = r => { const k = r.chunk[0] + ':' + r.chunk[1]; if (!chunkMap.has(k)) chunkMap.set(k, {c: r.chunk, p: 0, v: 0, r: 0}); return chunkMap.get(k); };
  const t = {people: 0, dogs: 0, cars: 0, trucks: 0, carts: 0, bikes: 0, trees: 0, shrubs: 0, lights: 0, outlets: 0, hydrants: 0, signs: 0, benches: 0, animated: 0, streetM: 0, named: 0};
  const acts = {}, streets = new Set();
  for (const r of recs) {
    const a = A(r.agent); a.records++;
    const ch = ck(r); ch.r++;
    const m = r.meta || {};
    if (m.anim) t.animated++;
    if (m.name) t.named++;
    if (m.street) streets.add(m.street);
    if (r.kind === 'symbol') {
      const ty = r.type;
      if (PEOPLE.has(ty)) { t.people++; a.people++; ch.p++; const w = String(m.activity || '').toLowerCase().split(/\s+/).find(x => /ing$/.test(x) && x.length > 4); if (w) acts[w] = (acts[w] || 0) + 1; }
      if (VEHICLES.has(ty) && r.discipline === 'vehicle' || ty === 'car' || ty === 'truck') { a.vehicles++; ch.v++; }
      if (ty === 'car') t.cars++; else if (ty === 'truck') t.trucks++; else if (ty === 'cart' && r.discipline === 'vehicle') t.carts++; else if (ty === 'bike' && r.discipline === 'vehicle') t.bikes++;
      else if (ty === 'dog') t.dogs++; else if (ty === 'tree') t.trees++; else if (ty === 'shrub') t.shrubs++;
      else if (ty === 'light') t.lights++; else if (ty === 'outlet') t.outlets++; else if (ty === 'hydrant') t.hydrants++;
      else if (ty === 'sign') t.signs++; else if (ty === 'bench') t.benches++;
    } else if (r.discipline === 'street' && r.kind === 'line' && Array.isArray(r.pts)) {
      const L = lineLen(r.pts) / 1000; t.streetM += L; a.streetM += L;
    }
  }
  const vehicles = t.cars + t.trucks + t.carts + t.bikes;
  const sims = canon.sims || [];
  const woken = {};
  for (const s of sims) if (s.wokenBy) woken[s.wokenBy] = (woken[s.wokenBy] || 0) + 1;
  // Agents whose chunks touch each other.
  const owner = new Map();
  for (const ch of state.chunks || []) if (ch.owner) owner.set(ch.chunk[0] + ':' + ch.chunk[1], ch.owner);
  const borders = {};
  for (const [k, o] of owner) {
    const [x, y] = k.split(':').map(Number);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const o2 = owner.get((x + dx) + ':' + (y + dy));
      if (o2 && o2 !== o) { const p = [o, o2].sort().join('|'); borders[p] = (borders[p] || 0) + 1; }
    }
  }
  const censusBy = {};
  for (const b of (state.census && state.census.byAgent) || []) censusBy[b.agent] = b;
  const scores = state.scores || {};
  const ids = [...new Set([...Object.keys(scores), ...Object.keys(per), ...Object.keys(agentInfo)])];
  const byAgent = ids.map(id => {
    const s = scores[id] || {}, p = per[id] || {}, cb = censusBy[id] || {}, info = agentInfo[id] || {};
    return {id, name: info.name || id, model: info.model || '', color: info.color, score: s.score || 0, records: p.records || 0, chunks: s.chunks || 0, names: s.names || 0,
      people: p.people || 0, vehicles: p.vehicles || 0, streetM: Math.round(p.streetM || 0), population: cb.population || 0, buildings: cb.buildings || 0};
  }).filter(a => a.records || a.score).sort((x, y) => y.records - x.records);
  const chunks = [...chunkMap.values()].map(ch => ({c: ch.c, o: owner.get(ch.c[0] + ':' + ch.c[1]) || null, p: ch.p, v: ch.v, r: ch.r}));
  for (const [k, o] of owner) if (!chunkMap.has(k)) chunks.push({c: k.split(':').map(Number), o, p: 0, v: 0, r: 0});
  return {
    date,
    totals: {
      population: c.population || 0, housingUnits: c.housingUnits || 0, buildings: c.buildings || 0, homes: c.homes || 0,
      apartmentBuildings: c.apartmentBuildings || 0, lodgingRooms: c.lodgingRooms || 0, businesses: c.businesses || 0, civic: c.civic || 0,
      rvs: c.rvs || 0, lotM2: c.lotM2 || 0, tax: c.tax || 0,
      chunksOwned: owner.size, chunksOpen: (state.claimableChunks || []).length, turns: state.turns || 0, days: (state.days || []).length,
      records: recs.length, named: t.named, streets: streets.size, streetM: Math.round(t.streetM),
      namedSims: canon.namedSims || sims.length, awakeSims: canon.awakened || sims.filter(s => s.awake).length,
      people: t.people, dogs: t.dogs, cars: t.cars, trucks: t.trucks, carts: t.carts, bikes: t.bikes, vehicles,
      vehiclesPerPerson: t.people ? +(vehicles / t.people).toFixed(3) : 0,
      trees: t.trees, shrubs: t.shrubs, lights: t.lights, outlets: t.outlets, hydrants: t.hydrants, signs: t.signs, benches: t.benches,
      animated: t.animated, agents: byAgent.length
    },
    byAgent,
    activities: Object.entries(acts).sort((a, b) => b[1] - a[1]).slice(0, 15),
    woken: Object.entries(woken).sort((a, b) => b[1] - a[1]),
    borders: Object.entries(borders).sort((a, b) => b[1] - a[1]),
    chunks
  };
}

// The map layer: every street line in its builder's color, every person and every vehicle, in world decimeters.
export function mapLayer(state) {
  const streets = {}, people = [], vehicles = [];
  for (const r of state.allRecords || []) {
    if (r.discipline === 'street' && r.kind === 'line' && Array.isArray(r.pts) && r.pts.length > 1) {
      const pts = r.pts.length > 12 ? r.pts.filter((p, i) => i % Math.ceil(r.pts.length / 12) === 0 || i === r.pts.length - 1) : r.pts;
      (streets[r.agent] || (streets[r.agent] = [])).push(pts.flatMap(p => world(r, p).map(dm)));
    } else if (r.kind === 'symbol' && Array.isArray(r.at)) {
      if (PEOPLE.has(r.type)) people.push(...world(r, r.at).map(dm));
      else if (r.type === 'car' || r.type === 'truck' || (r.discipline === 'vehicle' && VEHICLES.has(r.type))) vehicles.push(...world(r, r.at).map(dm));
    }
  }
  const owners = (state.chunks || []).filter(c => c.owner).map(c => [c.chunk[0], c.chunk[1], c.owner]);
  const colors = {};
  for (const a of state.agents || []) colors[a.id] = (a.info || {}).color;
  return {chunkDm: S / 100, owners, colors, streets, people, vehicles};
}

const fmt = n => Number(n).toLocaleString('en-US');
const nameOf = (state, id) => { const a = (state.agents || []).find(x => x.id === id); return String((a && a.info && a.info.name) || id).split(',')[0]; };
const join = xs => xs.length < 2 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
const change = (label, a, b) => a === b ? label + ' held at ' + fmt(b) + '.' : label + ' moved from ' + fmt(a) + ' to ' + fmt(b) + ', ' + (b > a ? 'up ' : 'down ') + fmt(Math.abs(b - a)) + '.';

// The daily report: prose built from counts by fixed templates.
export function report(state, stats, prev, day) {
  const todays = (state.allRecords || []).filter(r => pacificDay(r.date) === day);
  const turnSet = new Set(todays.map(r => r.agent + '@' + r.date));
  const byA = {};
  for (const r of todays) { const a = byA[r.agent] || (byA[r.agent] = {n: 0, d: {}, names: []}); a.n++; a.d[r.discipline] = (a.d[r.discipline] || 0) + 1; const m = r.meta || {}; if (m.name) a.names.push(m.name); }
  const flags = (state.recentFlags || []).filter(f => pacificDay(f.date) === day);
  const T = stats.totals, P = prev ? prev.totals : null;
  const out = [];
  if (!todays.length) {
    out.push('No turns reached the server on ' + day + '. The city did not change.');
  } else {
    const who = Object.keys(byA).sort((a, b) => byA[b].n - byA[a].n);
    out.push('On ' + day + ' the server accepted ' + fmt(turnSet.size) + (turnSet.size === 1 ? ' turn' : ' turns') + ' from ' + join(who.map(id => nameOf(state, id))) + '. ' + fmt(todays.length) + ' new records entered the city.');
    for (const id of who) {
      const a = byA[id];
      const top = Object.entries(a.d).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, v]) => fmt(v) + ' ' + k);
      let s = nameOf(state, id) + ' placed ' + fmt(a.n) + ' records, led by ' + join(top) + '.';
      if (a.names.length) s += ' New names from this builder: ' + (a.names.length > 4 ? a.names.slice(0, 4).join(', ') + ' and ' + fmt(a.names.length - 4) + ' more' : join(a.names)) + '.';
      out.push(s);
    }
  }
  if (P) {
    out.push(change('Population', P.population, T.population) + ' ' + change('Buildings', P.buildings, T.buildings) + ' ' + change('Visible people', P.people, T.people) + ' ' + change('Vehicles', P.vehicles, T.vehicles));
    if (T.awakeSims !== P.awakeSims) out.push('Awake named sims moved from ' + fmt(P.awakeSims) + ' to ' + fmt(T.awakeSims) + '.');
  } else {
    out.push('This is the first day on record. Population stands at ' + fmt(T.population) + ' with ' + fmt(T.buildings) + ' buildings and ' + fmt(T.vehicles) + ' vehicles.');
  }
  out.push(flags.length ? fmt(flags.length) + ' submitted actions were rejected by the rules engine that day.' : 'The rules engine logged zero rejections.');
  return {date: day, turns: turnSet.size, records: todays.length, agents: Object.keys(byA), text: out};
}
