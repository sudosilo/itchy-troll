// GREEN PHONE EDIT: SkyFreight v2 game code. Simulation, drawing, modes, events, saves, stats and the stress test.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const css = getComputedStyle(document.documentElement);
  const C = n => css.getPropertyValue(n).trim();
  const COL = { ocean: C('--ocean'), land: C('--land'), landEdge: C('--land-edge'), ink: C('--ink'), muted: C('--muted'), plane: C('--plane'),
    ship: C('--ship'), cargo: C('--cargo'), pax: C('--pax'), mail: C('--mail'), freight: C('--freight'), danger: C('--danger'),
    ok: C('--ok'), warn: C('--warn'), high: C('--high') };
  const TINTS = ['#f7d3bb', '#cfe5c4', '#f5e3a6', '#d9d2ee', '#f3c9d0', '#c5e3dc', '#ecd8b8', '#cddcf0'];
  const FONT = '"Barlow", system-ui, sans-serif';
  const { PASSAGES, CANALS, LAKE_FEATURE, PORT_FIX, applyCanals, seaPath } = SEA;
  const N = CITY_DATA.length, TYPES = ['pax', 'mail', 'freight'], RAD = Math.PI / 180, KM = 6371;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('skyfreight.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('skyfreight.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem('skyfreight.' + k); } catch (e) {} }
  };
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const cash = n => { n = Math.round(n); const a = Math.abs(n), s = n < 0 ? '-$' : '$';
    return a >= 1e9 ? s + (a / 1e9).toFixed(2) + 'B' : a >= 1e7 ? s + (a / 1e6).toFixed(1) + 'M' : a >= 1e5 ? s + (a / 1e3).toFixed(0) + 'K' : s + a.toLocaleString('en-US'); };
  const clock = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

  // ---------- vehicles: upgrading a route moves every vehicle on it up a class ----------
  const VEH = {
    plane: { name: 'Plane', cost: 150, color: COL.plane, classes: [
      { name: 'Regional jet',  speed: 320, cap: [8, 6, 2] },
      { name: 'Narrowbody',    speed: 360, cap: [14, 8, 3],  up: 250 },
      { name: 'Widebody',      speed: 400, cap: [24, 12, 5], up: 450 },
      { name: 'Jumbo jet',     speed: 440, cap: [40, 18, 8], up: 700 },
      { name: 'Double decker', speed: 480, cap: [64, 26, 12], up: 1100 },
      { name: 'Stratoliner',   speed: 540, cap: [96, 38, 18], up: 1700 } ] },
    cargo: { name: 'Cargo plane', cost: 170, color: COL.cargo, classes: [
      { name: 'Turboprop freighter',  speed: 300, cap: [0, 8, 10] },
      { name: 'Narrowbody freighter', speed: 340, cap: [0, 12, 18], up: 250 },
      { name: 'Widebody freighter',   speed: 380, cap: [0, 16, 30], up: 450 },
      { name: 'Heavy freighter',      speed: 420, cap: [0, 22, 48], up: 700 },
      { name: 'Outsize freighter',    speed: 460, cap: [0, 30, 76], up: 1100 },
      { name: 'Super freighter',      speed: 510, cap: [0, 42, 116], up: 1700 } ] },
    ship: { name: 'Ship', cost: 220, color: COL.ship, classes: [
      { name: 'Coaster',       speed: 130, cap: [0, 4, 30] },
      { name: 'Feeder',        speed: 140, cap: [0, 6, 50],   up: 300 },
      { name: 'Panamax',       speed: 150, cap: [0, 8, 80],   up: 500 },
      { name: 'Post-Panamax',  speed: 160, cap: [0, 10, 120], up: 800 },
      { name: 'Neo-Panamax',   speed: 172, cap: [0, 14, 180], up: 1250 },
      { name: 'Ocean giant',   speed: 186, cap: [0, 20, 270], up: 1900 } ] }
  };
  const MODES = ['plane', 'cargo', 'ship'];
  const isAir = m => m !== 'ship';
  const cls = r => VEH[r.mode].classes[r.level - 1];
  const vehCost = r => Math.round(VEH[r.mode].cost * (1 + 0.5 * (r.level - 1)));
  const upCost = r => VEH[r.mode].classes[r.level].up * Math.max(1, r.v.length);
  const capText = c => (c[0] ? c[0] + ' passengers, ' : '') + c[1] + ' mail and ' + c[2] + ' freight';
  const PAY = [12, 9, 6];
  const CAPS = [30, 45, 60, 75, 90, 120, 160, 210, 270, 350], MAX_LEVEL = CAPS.length;
  const UPS = [230, 340, 450, 560, 900, 1400, 2100, 3000, 4200];
  const capOf = c => CAPS[c.level - 1];
  const upgradeCost = c => UPS[c.level - 1];
  const OVERLOAD_LIMIT = 30, WEEK_LEN = 60, START_COUNT = 6, SECOND_RING = 258;

  // ---------- cities ----------
  // Hubs are always for sale in career mode. Regional airports open once you own their hub, and the
  // outer ring of local airports opens once you own the bigger airport next to them.
  const HUBS = new Set(['JFK', 'ORD', 'LHR', 'RTM', 'MAD', 'MIA', 'ATL', 'LAX', 'DFW', 'DEN', 'SFO', 'SEA', 'IAH', 'BOS',
    'MSP', 'PHX', 'DTW', 'IAD', 'HNL', 'ANC', 'YYZ', 'YVR', 'YUL', 'MEX', 'PTY', 'BOG', 'LIM', 'GRU', 'EZE', 'SCL',
    'CDG', 'FCO', 'BER', 'SVO', 'IST', 'KEF', 'FRA', 'AMS', 'CPH', 'ATH', 'DXB', 'CAI', 'LOS', 'NBO', 'CPT', 'JNB',
    'DOH', 'JED', 'CMN', 'BOM', 'DEL', 'SIN', 'BKK', 'HKG', 'PVG', 'PEK', 'ICN', 'HND', 'CGK', 'MNL', 'SYD', 'PER',
    'AKL', 'CCU', 'KHI']);
  const vec = (lon, lat) => { const l = lon * RAD, p = lat * RAD; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
  const RAW = CITY_DATA.map(c => vec(c[2], c[1]));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const TIER = CITY_DATA.map((c, i) => HUBS.has(c[4]) ? 0 : i < SECOND_RING ? 1 : 2);
  const PARENT = CITY_DATA.map((c, i) => {
    if (!TIER[i]) return -1;
    let best = -1, bd = -2;
    for (let j = 0; j < SECOND_RING; j++) if (TIER[j] < TIER[i]) { const d = dot(RAW[i], RAW[j]); if (d > bd) { bd = d; best = j; } }
    return best;
  });
  const CODE = {}; CITY_DATA.forEach((c, i) => { CODE[c[4]] = i; });
  const DEMAND = CITY_DATA.map(c => Math.max(0.55, Math.min(2.1, 0.35 + Math.sqrt(c[5] / 1000) * 0.42)));

  let S = null;
  const geomLL = pts => {
    // waypoints to a fine list of unit vectors with running distance, so moving a vehicle is a cheap lookup
    const x = [], cum = []; let total = 0;
    for (let k = 1; k < pts.length; k++) {
      const a = vec(...pts[k - 1]), b = vec(...pts[k]), w = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))), d = w * KM;
      const n = Math.max(1, Math.ceil(d / 160)), s = Math.sin(w);
      for (let i = k === 1 ? 0 : 1; i <= n; i++) {
        const t = i / n, p = s < 1e-9 ? 1 - t : Math.sin((1 - t) * w) / s, q = s < 1e-9 ? t : Math.sin(t * w) / s;
        x.push(a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q); cum.push(total + d * t);
      }
      total += d;
    }
    return finishGeom(Float32Array.from(x), Float32Array.from(cum), total, pts);
  };
  function finishGeom(xyz, cum, dist, pts) {
    const n = cum.length, m = (n >> 1) * 3;
    let r = 0;
    for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(xyz[i * 3] - xyz[m], xyz[i * 3 + 1] - xyz[m + 1], xyz[i * 3 + 2] - xyz[m + 2]));
    return { xyz, cum, dist, pts, n, cx: xyz[m], cy: xyz[m + 1], cz: xyz[m + 2], r };
  }
  function airGeom(a, b, mode) {
    // planes climb off the globe in an arc; cargo aircraft also bow sideways so both lanes stay readable
    const A = a.p, B = b.p, w = Math.acos(Math.max(-1, Math.min(1, dot(A, B)))), s = Math.sin(w) || 1e-9;
    const nx = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], nl = Math.hypot(...nx) || 1;
    const n = Math.max(8, Math.min(56, Math.ceil(w * KM / 220))), xyz = new Float32Array((n + 1) * 3), cum = new Float32Array(n + 1);
    const lift = Math.min(0.17, 0.11 * w), bow = mode === 'cargo' ? 0.12 * w : 0;
    let total = 0, px, py, pz;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s, k = Math.sin(Math.PI * t);
      let x = A[0] * p + B[0] * q + nx[0] / nl * bow * k, y = A[1] * p + B[1] * q + nx[1] / nl * bow * k, z = A[2] * p + B[2] * q + nx[2] / nl * bow * k;
      const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      if (i) total += Math.acos(Math.min(1, x * px + y * py + z * pz)) * KM;
      px = x; py = y; pz = z; cum[i] = total;
      const h = 1 + lift * k; xyz[i * 3] = x * h; xyz[i * 3 + 1] = y * h; xyz[i * 3 + 2] = z * h;
    }
    return finishGeom(xyz, cum, total, null);
  }

  // ---------- modes ----------
  const CHALLENGES = [
    { id: 'mail', name: 'Night mail', text: 'Deliver 150 mail in 8 minutes.', cash: 1200, start: ['LHR', 'FRA', 'MAD', 'ATH', 'CPH'], goal: { type: 'mail', n: 150, time: 480 } },
    { id: 'steel', name: 'Steel and grain', text: 'Move 300 freight by ship in 12 minutes.', cash: 2200, start: ['RTM', 'JFK', 'GIG', 'LOS', 'CMN'], goal: { type: 'shipped', n: 300, time: 720 } },
    { id: 'islands', name: 'Island hopper', text: 'Grow from Honolulu to 24 airports in 10 minutes.', cash: 1800, start: ['HNL', 'LAX', 'HND'], goal: { type: 'airports', n: 24, time: 600 } },
    { id: 'storm', name: 'Storm season', text: 'Keep the network standing for 8 minutes while storms close airports.', cash: 2000, start: ['MIA', 'ATL', 'IAH', 'MEX', 'PTY', 'BOG'], storms: 24, goal: { type: 'survive', n: 480, time: 480 } },
    { id: 'shoe', name: 'Shoestring', text: 'Turn $350 into $9,000 of fares in 10 minutes.', cash: 350, start: ['BER', 'FCO', 'SVO'], goal: { type: 'earned', n: 9000, time: 600 } },
    { id: 'cont', name: 'Six continents', text: 'Fly routes to all six continents in 6 minutes.', cash: 450, start: ['CAI', 'IST', 'DXB'], goal: { type: 'continents', n: 6, time: 360 } },
    { id: 'lakes', name: 'Lake effect', text: 'Ship 160 freight between Great Lakes ports in 10 minutes.', cash: 2200, start: ['ORD', 'DTW', 'CLE', 'MKE', 'DLH'], goal: { type: 'shipped', n: 160, time: 600 } },
    { id: 'canal', name: 'Canal baron', text: 'Own all five canals in 15 minutes.', cash: 1500, start: ['JFK', 'RTM', 'PTY', 'CAI', 'YUL', 'DXB'], goal: { type: 'canals', n: 5, time: 900 } }
  ];
  const GOAL_WORD = { mail: 'mail delivered', shipped: 'freight shipped', airports: 'airports', survive: 'seconds standing', earned: 'dollars earned', continents: 'continents flown', canals: 'canals', pax: 'passengers flown', countries: 'countries' };
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dailyChallenge() {
    const day = today(), r = rng(+day.replace(/-/g, '') * 7919), hubs = [...HUBS], h0 = CODE[hubs[Math.floor(r() * hubs.length)]];
    const near = hubs.map(h => CODE[h]).filter(i => i !== h0).sort((a, b) => dot(RAW[b], RAW[h0]) - dot(RAW[a], RAW[h0])).slice(0, 4);
    const g = [{ type: 'pax', n: 260, time: 540 }, { type: 'mail', n: 170, time: 480 }, { type: 'earned', n: 11000, time: 600 }, { type: 'airports', n: 26, time: 600 }, { type: 'countries', n: 18, time: 600 }][Math.floor(r() * 5)];
    const money = 900 + Math.floor(r() * 8) * 100;
    return { id: 'daily-' + day, name: 'Daily run, ' + day, text: 'Start at ' + CITY_DATA[h0][0] + ' with ' + cash(money) + '. Reach ' + g.n.toLocaleString('en-US') + ' ' + GOAL_WORD[g.type] + ' in ' + clock(g.time) + '.',
      cash: money, start: [h0, ...near.slice(0, 3)].map(i => CITY_DATA[i][4]), goal: g, daily: true };
  }

  function newState(mode, ch) {
    const cities = CITY_DATA.map((c, i) => {
      const lon = PORT_FIX[i] ? PORT_FIX[i][0] : c[2], lat = PORT_FIX[i] ? PORT_FIX[i][1] : c[1];
      return { id: i, name: c[0], lat, lon, p: vec(lon, lat), port: c[3], code: c[4], pop: c[5], country: c[6], cont: c[7], tier: TIER[i], parent: PARENT[i],
        active: false, queue: [], overload: 0, level: 1, spawnT: Math.random() * 3, closed: 0, surge: 0, dem: DEMAND[i] };
    });
    const st = { gameMode: mode, challenge: ch || null, cities, routes: [], nv: 0, money: ({ career: 750, expansion: 600, free: 6000, race: 1400, stress: 0, demo: 0 })[mode] || 750,
      delivered: 0, time: 0, week: 1, speed: 1, mode: 'plane', selected: null, selectedRoute: null, selectedCanal: null, pending: null, nextUnlock: WEEK_LEN, over: false, hold: false,
      canals: new Set(), active: [], cum: null, tot: { pax: 0, mail: 0, freight: 0, shipped: 0, earned: 0, spent: 0 },
      weeks: [[0, 0, 0, 0]], recent: [], nextEvent: 95, effects: {}, deadline: mode === 'race' ? 240 : 0, countries: new Set(), conts: new Set(), overs: 0, rid: 1, won: false };
    if (ch) { st.money = ch.cash; ch.start.forEach(k => { cities[CODE[k]].active = true; }); if (ch.storms) st.nextEvent = 20; }
    else if (mode !== 'demo' && mode !== 'stress') for (let i = 0; i < START_COUNT; i++) cities[i].active = true;
    // a few loads are already waiting so the first route pays right away
    const on = cities.filter(c => c.active); for (const c of on) for (let i = 0; i < 7; i++) { const d = on[Math.floor(Math.random() * on.length)]; if (d !== c) c.queue.push({ k: i < 4 ? 0 : i < 6 ? 1 : 2, dest: d.id, origin: c.id, born: 0 }); }
    return st;
  }
  const lossless = () => S.gameMode === 'free' || S.gameMode === 'stress' || S.gameMode === 'demo';
  const buysCities = () => S.gameMode !== 'expansion';
  function refreshActive() {
    S.active = S.cities.filter(c => c.active);
    S.byPop = S.active.slice().sort((a, b) => a.tier - b.tier || b.pop - a.pop);
    S.cum = new Float64Array(S.active.length); let t = 0;
    S.active.forEach((c, i) => { t += c.dem; S.cum[i] = t; });
    S.ports = S.active.filter(c => c.port);
    S.countries = new Set(S.active.map(c => c.country)); S.conts = new Set(S.active.map(c => c.cont));
    S.open = buysCities() ? S.cities.filter(c => !c.active && (c.parent < 0 || S.cities[c.parent].active)) : [];
    dirtyMap = dirtyRoutes = true;
  }
  function available(c) { return c.active || (buysCities() && (c.parent < 0 || S.cities[c.parent].active)); }
  function cityPrice(c) {
    const base = 120 + S.active.length * 30 + (c.port ? 40 : 0);
    return Math.round(base * [1, 0.6, 0.45][c.tier]);
  }
  const km = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a.p, b.p)))) * KM;

  // ---------- load routing: every load knows its destination and changes vehicles on its own ----------
  // For each kind of load and destination there is one next stop table. Tables refresh a few at a time, so a big
  // network never stalls when you open a route.
  const FACTOR = { plane: [1, 1, 2.4], cargo: [0, 0.95, 1], ship: [0, 1.6, 0.42] };
  let adj = null, netGen = 0, tables = new Map(), stale = [], staleSet = new Set();
  const hd = new Float64Array(8 * N), hn = new Int32Array(8 * N), distTo = new Float64Array(N);
  function buildAdj() {
    adj = [0, 1, 2].map(() => Array.from({ length: N }, () => null));
    for (const r of S.routes) {
      if (!r.v.length) continue;
      const sp = cls(r).speed, w = r.dist / sp * (1 + 1 / r.v.length) + 5;
      for (let k = 0; k < 3; k++) { const f = FACTOR[r.mode][k]; if (!f) continue;
        (adj[k][r.a] = adj[k][r.a] || []).push(r.b, w * f); (adj[k][r.b] = adj[k][r.b] || []).push(r.a, w * f); }
    }
  }
  function solve(k, dest) {
    const next = new Int16Array(N).fill(-1), g = adj[k]; distTo.fill(Infinity); distTo[dest] = 0;
    let n = 1; hd[0] = 0; hn[0] = dest;
    while (n) {
      const d = hd[0], u = hn[0]; n--;
      if (n) { const ld = hd[n], ln = hn[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hd[c + 1] < hd[c]) c++; if (hd[c] >= ld) break; hd[i] = hd[c]; hn[i] = hn[c]; i = c; } hd[i] = ld; hn[i] = ln; }
      if (d > distTo[u]) continue;
      const e = g[u]; if (!e) continue;
      for (let i = 0; i < e.length; i += 2) { const v = e[i], nd = d + e[i + 1];
        if (nd < distTo[v] && n < hd.length - 1) { distTo[v] = nd; next[v] = u; let j = n++; while (j) { const p = (j - 1) >> 1; if (hd[p] <= nd) break; hd[j] = hd[p]; hn[j] = hn[p]; j = p; } hd[j] = nd; hn[j] = v; } }
    }
    return { next, gen: netGen };
  }
  function hop(k, from, dest) {
    const key = dest * 3 + k; let t = tables.get(key);
    if (!adj) buildAdj();
    if (!t) { t = solve(k, dest); tables.set(key, t); }
    else if (t.gen !== netGen && !staleSet.has(key)) { staleSet.add(key); stale.push(key); }
    return t.next[from];
  }
  function refreshTables(ms) {
    if (!stale.length) return;
    if (!adj) buildAdj();
    const t0 = performance.now();
    while (stale.length && performance.now() - t0 < ms) { const key = stale.pop(); staleSet.delete(key); tables.set(key, solve(key % 3, (key / 3) | 0)); }
  }
  function networkChanged() { adj = null; netGen++; dirtyRoutes = true; if (tables.size < 400) { tables.clear(); stale = []; staleSet.clear(); } }

  // ---------- actions ----------
  function spend(n) { S.money -= n; S.tot.spent += n; }
  function earn(n, k) { S.money += n; S.tot.earned += n; S.weeks[S.weeks.length - 1][k === undefined ? 3 : k] += n; S.recent.push(S.time, n); }
  function routeCost(mode, d) { return Math.round(isAir(mode) ? 60 + d / 80 : 40 + d / 140); }
  function findRoute(a, b, mode) { return S.routes.find(r => r.mode === mode && ((r.a === a && r.b === b) || (r.a === b && r.b === a))); }
  function proposeRoute(ca, cb, mode) {
    mode = mode || S.mode;
    const existing = findRoute(ca.id, cb.id, mode);
    if (existing) { selectRoute(existing); return; }
    const done = geom => { S.pending = { a: ca.id, b: cb.id, mode, geom, cost: routeCost(mode, geom.dist) }; S.selected = null; S.selectedRoute = null; S.selectedCanal = null; dirtyRoutes = true; renderSheet(); };
    if (mode === 'ship') {
      if (!ca.port || !cb.port) { toast('Ships need a port at both ends'); renderSheet(); return; }
      if (!SEA.ready) { toast('Ocean map still loading, try again in a moment'); return; }
      toast('Charting a course'); const st = S;
      setTimeout(() => { if (S !== st) return; const pts = seaPath(ca, cb);
        if (!pts) { toast(ca.port === 2 || cb.port === 2 ? 'Great Lakes ports need the St. Lawrence Seaway, and the Welland Canal past Lake Ontario' : 'No sea route between those ports yet'); renderSheet(); return; }
        hideToast(); done(geomLL(pts)); }, 30);
      return;
    }
    done(airGeom(ca, cb, mode));
  }
  function addRoute(a, b, mode, geom, level) {
    const r = { id: S.rid++, a, b, mode, geom, dist: geom.dist, level: level || 1, v: [] };
    S.routes.push(r); return r;
  }
  function confirmRoute() {
    const pr = S.pending; if (!pr) return;
    if (S.money < pr.cost) { toast('Need ' + cash(pr.cost) + ' for that route'); return; }
    spend(pr.cost); S.pending = null;
    const r = addRoute(pr.a, pr.b, pr.mode, pr.geom);
    pushVehicle(r); sfx('build'); buzz(12);
    toast(VEH[r.mode].name + ' route opened: ' + S.cities[r.a].name + ' to ' + S.cities[r.b].name);
    selectRoute(r); check('first');
  }
  function pushVehicle(r) {
    const n = r.v.length, fwd = n % 2 === 0;
    r.v.push({ r, at: fwd ? r.a : r.b, to: fwd ? r.b : r.a, d: 0, seg: 0, go: false, wait: 0.6 + n * 0.4, cargo: [], x: 0, y: 0, z: 0 });
    S.nv++; networkChanged();
  }
  function addVehicle(r) {
    const cost = vehCost(r);
    if (S.money < cost) { toast('Need ' + cash(cost)); return false; }
    spend(cost); pushVehicle(r); sfx('build'); return true;
  }
  function upgradeRoute(r) {
    if (r.level >= VEH[r.mode].classes.length) return false;
    const cost = upCost(r); if (S.money < cost) { toast('Need ' + cash(cost)); return false; }
    spend(cost); r.level++; networkChanged(); sfx('up');
    toast('Route upgraded: ' + r.v.length + ' x ' + cls(r).name); return true;
  }
  function removeRoute(r) {
    const refund = Math.round(routeCost(r.mode, r.dist) * 0.4 + r.v.length * vehCost(r) * 0.4);
    for (const v of r.v) { const home = S.cities[v.go && v.d > r.dist / 2 ? v.to : v.at]; for (const it of v.cargo) home.queue.push(it); }
    S.nv -= r.v.length; S.routes.splice(S.routes.indexOf(r), 1); S.money += refund;
    networkChanged(); toast('Route closed, refunded ' + cash(refund)); S.selectedRoute = null; renderSheet();
  }
  function activate(c) {
    const before = S.countries.size, bc = S.conts.size;
    c.active = true; c.spawnT = 2; c.pop0 = S.time; refreshActive(); pulses.push({ c, t: performance.now() });
    if (S.countries.size > before) {
      if (S.gameMode === 'race') { S.deadline = Math.min(S.time + 420, S.deadline + 75); }
      if (S.conts.size > bc) check('conts');
      return true;
    }
    return false;
  }
  function buyCity(c) {
    const price = cityPrice(c); if (S.money < price) { toast('Need ' + cash(price)); return false; }
    spend(price); const opened = S.cities.filter(x => x.parent === c.id && !x.active).length, fresh = activate(c); S.selected = c.id;
    sfx('city'); buzz(20);
    toast(c.name + ' joined your network' + (fresh ? '. New country: ' + COUNTRIES[c.country][0] : '') + (opened ? '. ' + opened + ' nearby airports now open' : ''));
    renderSheet(); return true;
  }
  function upgradeCity(c) {
    if (c.level >= MAX_LEVEL) return false;
    const cost = upgradeCost(c); if (S.money < cost) { toast('Need ' + cash(cost)); return false; }
    spend(cost); c.level++; sfx('up'); toast(c.name + ' upgraded to level ' + c.level + ', holds ' + capOf(c)); renderSheet(); return true;
  }
  const reroute = [];
  function buyCanal(cn) {
    if (S.canals.has(cn.id)) return;
    if (S.money < cn.price) { toast('Need ' + cash(cn.price)); return; }
    spend(cn.price); S.canals.add(cn.id); applyCanals(S.canals); sfx('city');
    reroute.length = 0; for (const r of S.routes) if (r.mode === 'ship') reroute.push(r);
    toast(cn.name + ' opened. Ships will take it where it is shorter'); S.selectedCanal = null; dirtyMap = true; renderSheet(); check('canal');
  }
  function rerouteOne() {
    // one shipping lane per frame, so opening a canal never freezes a big fleet
    const r = reroute.pop(); if (!r || !S.routes.includes(r)) return;
    const pts = seaPath(S.cities[r.a], S.cities[r.b]); if (!pts) return;
    const g = geomLL(pts); if (g.dist > r.dist - 50) return;
    const f = g.dist / r.dist; r.geom = g; r.dist = g.dist;
    for (const v of r.v) { v.d *= f; v.seg = 0; }
    networkChanged();
  }

  // ---------- simulation ----------
  function pick(list, cum) { const x = Math.random() * cum[cum.length - 1]; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return list[lo]; }
  function spawn(c, dt) {
    c.spawnT -= dt * c.dem * (c.surge > S.time ? 2.2 : 1);
    if (c.spawnT > 0) return;
    c.spawnT = Math.max(1.1, 4.2 - S.time / 450) * (0.6 + Math.random() * 0.8) * 1.25;
    if (S.active.length < 2 || c.queue.length > capOf(c) * 1.7) return;
    let x = Math.random(); const fr = c.port ? 0.38 : 0.14, ml = S.effects.mail > S.time ? 0.5 : 0.27;
    const k = x < fr ? 2 : x < fr + ml ? 1 : 0;
    let dest = null;
    for (let tries = 0; tries < 3; tries++) {
      dest = k === 2 && c.port && Math.random() < 0.75 && S.ports.length > 1 ? S.ports[Math.floor(Math.random() * S.ports.length)] : pick(S.active, S.cum);
      if (S.effects.show && S.effects.show.until > S.time && k === 0 && Math.random() < 0.35) dest = S.cities[S.effects.show.id];
      // most people book trips the network can fly; the rest wait for you to build the link
      if (dest !== c && (hop(k, c.id, dest.id) >= 0 || Math.random() < 0.3)) break;
      if (tries === 2 && dest === c) return;
    }
    if (dest === c) return;
    for (let i = k === 2 ? 2 : 1; i--;) c.queue.push({ k, dest: dest.id, origin: c.id, born: S.time });
  }
  function arrive(v) {
    const city = S.cities[v.at], keep = [];
    let sum = 0, kinds = [0, 0, 0];
    for (const it of v.cargo) {
      if (it.dest !== city.id) { keep.push(it); continue; }
      let pay = PAY[it.k] * (1 + km(S.cities[it.origin], city) / 2500);
      if (it.k === 1 && S.time - it.born > 90) pay *= 0.5;
      if (it.k === 0 && S.time - it.born > 120) pay *= 0.6;
      if (S.effects.fares > S.time) pay *= 1.2;
      if (S.effects.show && S.effects.show.until > S.time && S.effects.show.id === city.id) pay *= 2;
      pay = Math.round(pay); sum += pay; kinds[it.k]++; earn(pay, it.k); S.delivered++;
    }
    S.tot.pax += kinds[0]; S.tot.mail += kinds[1]; S.tot.freight += kinds[2]; if (v.r.mode === 'ship') S.tot.shipped += kinds[2];
    if (sum) { if (floaters.length < 40) floaters.push({ c: city, text: '+$' + sum, life: 1.3 }); if (visible(city.p)) sfx('coin'); }
    for (const it of keep) city.queue.push(it);
    v.cargo = [];
  }
  function board(v) {
    const city = S.cities[v.at], cap = cls(v.r).cap, room = [cap[0], cap[1], cap[2]], q = city.queue; let w = 0;
    for (let i = 0; i < q.length; i++) { const it = q[i];
      if (room[it.k] > 0 && hop(it.k, city.id, it.dest) === v.to) { v.cargo.push(it); room[it.k]--; } else q[w++] = it; }
    q.length = w;
  }
  function moveVehicles(dt) {
    const wind = S.effects.wind && S.effects.wind.until > S.time ? S.effects.wind.f : 1;
    for (const r of S.routes) {
      const sp = cls(r).speed * dt * (isAir(r.mode) ? wind : 1), len = Math.max(r.dist, 200), g = r.geom;
      for (const v of r.v) {
        if (!v.go) {
          v.wait -= dt; if (v.wait > 0) continue;
          if (S.cities[v.at].closed > S.time || S.cities[v.to].closed > S.time) { v.wait = 0.5; continue; }
          board(v); v.go = true; v.d = 0; v.seg = 0;
        }
        v.d += sp * r.dist / len;
        if (v.d >= r.dist) { const f = v.at; v.at = v.to; v.to = f; v.go = false; v.d = 0; v.seg = 0; v.wait = r.mode === 'ship' ? 1.4 : 0.7; arrive(v); }
      }
    }
  }
  function place(v) {
    // fills v.x, v.y, v.z and the point just ahead, by walking the route samples from the last known segment
    const r = v.r, g = r.geom, c = g.cum, fwd = v.at === r.a, d = fwd ? v.d : r.dist - v.d;
    let s = v.seg; if (s > g.n - 2) s = 0;
    if (c[s] > d) { while (s > 0 && c[s] > d) s--; } else while (s < g.n - 2 && c[s + 1] < d) s++;
    if (!v.seg && !fwd && s < g.n / 2) { s = g.n - 2; while (s > 0 && c[s] > d) s--; }
    v.seg = s;
    const t = (d - c[s]) / (c[s + 1] - c[s] || 1), i = s * 3, x = g.xyz;
    v.x = x[i] + (x[i + 3] - x[i]) * t; v.y = x[i + 1] + (x[i + 4] - x[i + 1]) * t; v.z = x[i + 2] + (x[i + 5] - x[i + 2]) * t;
    const e = fwd ? i + 3 : i, o = fwd ? i : i + 3; v.dx = x[e] - x[o]; v.dy = x[e + 1] - x[o + 1]; v.dz = x[e + 2] - x[o + 2];
  }
  function step(dt) {
    if (S.over || S.hold) return;
    S.time += dt;
    for (const c of S.active) {
      spawn(c, dt);
      if (c.queue.length > capOf(c)) {
        if (!lossless()) {
          if (c.overload === 0) { toast(c.name + ' is over capacity. ' + OVERLOAD_LIMIT + 's to fix it'); sfx('alarm'); buzz(60); S.overs++; }
          c.overload += dt; if (c.overload >= OVERLOAD_LIMIT) return gameOver(c.name + ' was overwhelmed.');
        }
      } else if (c.overload) c.overload = Math.max(0, c.overload - dt * 0.5);
    }
    moveVehicles(dt);
    if (S.time >= S.nextUnlock) newWeek();
    if (S.gameMode !== 'stress' && S.gameMode !== 'demo' && S.time >= S.nextEvent) fireEvent();
    if (S.gameMode === 'race' && S.time >= S.deadline) return gameOver('No new country opened in time.');
    if (S.challenge) { const g = S.challenge.goal, p = progress(g); if (p >= g.n) return win(); if (S.time >= g.time) return gameOver('Time ran out at ' + Math.floor(p).toLocaleString('en-US') + ' of ' + g.n.toLocaleString('en-US') + ' ' + GOAL_WORD[g.type] + '.'); }
    if (S.gameMode === 'race' && S.countries.size >= COUNTRIES.length) return win();
    for (let i = floaters.length; i--;) if ((floaters[i].life -= dt) <= 0) floaters.splice(i, 1);
  }
  function progress(g) { const t = S.tot; return ({ mail: t.mail, pax: t.pax, shipped: t.shipped, earned: t.earned, survive: S.time, airports: S.active.length, continents: new Set(S.routes.flatMap(r => [S.cities[r.a].cont, S.cities[r.b].cont])).size, canals: S.canals.size, countries: S.countries.size })[g.type]; }
  function newWeek() {
    S.nextUnlock += WEEK_LEN; S.week++; S.weeks.push([0, 0, 0, 0]); if (S.weeks.length > 60) S.weeks.shift();
    if (S.gameMode === 'stress' || S.gameMode === 'demo') return;
    const bonus = 120 + S.week * 20; earn(bonus); const joined = [];
    if (S.gameMode === 'expansion') for (let i = 0; i < 1 + Math.floor(S.week / 8); i++) { const c = unlockCity(); if (c) joined.push(c.name); }
    toast('Week ' + S.week + ': +' + cash(bonus) + (joined.length ? '. ' + joined.join(' and ') + ' joined' : '')); check('week');
  }
  function unlockCity() {
    const near = c => { let m = -2; for (const a of S.active) m = Math.max(m, dot(a.p, c.p)); return m; };
    const locked = S.cities.filter(c => !c.active && c.id < (S.active.length > 200 ? N : SECOND_RING)).map(c => [near(c), c]).sort((a, b) => b[0] - a[0]);
    if (!locked.length) return null;
    const c = locked[Math.floor(Math.random() * Math.min(4, locked.length))][1]; activate(c); return c;
  }

  // ---------- events ----------
  const rand = a => a[Math.floor(Math.random() * a.length)];
  function busy() { const l = S.active.filter(c => S.routes.some(r => r.a === c.id || r.b === c.id)); return l.length ? rand(l) : rand(S.active); }
  const EVENTS = [
    () => { const c = busy(), t = 22 + Math.random() * 14; c.closed = S.time + t; return { icon: 'storm', bad: 1, c, title: 'Storm over ' + c.name, text: 'The airport is closed for ' + Math.round(t) + ' seconds. Planes and ships hold until it clears.' }; },
    () => { const c = busy(); S.effects.show = { id: c.id, until: S.time + 50 }; return { icon: 'show', c, title: 'Airshow in ' + c.name, text: 'Crowds are flying in, and fares to ' + c.name + ' pay double for 50 seconds.' }; },
    () => { const n = Math.round(Math.max(200, S.tot.earned * 0.04)); earn(n); return { icon: 'coin', title: 'An investor likes your map', text: 'You receive ' + cash(n) + '.' }; },
    () => { S.effects.wind = { f: 1.3, until: S.time + 45 }; return { icon: 'wind', title: 'Strong tailwinds', text: 'Every plane flies 30 percent faster for 45 seconds.' }; },
    () => { S.effects.wind = { f: 0.75, until: S.time + 35 }; return { icon: 'wind', bad: 1, title: 'Headwinds everywhere', text: 'Planes fly 25 percent slower for 35 seconds.' }; },
    () => { S.effects.mail = S.time + 60; return { icon: 'mail', title: 'Holiday mail rush', text: 'Twice the mail for one minute.' }; },
    () => { const n = Math.round(Math.max(90, Math.min(S.money * 0.12, 4000)));
      return { icon: 'coffee', bad: 1, title: 'Coffee, meet turbulence', text: 'A passenger wants ' + cash(n) + ' for a ruined shirt.', yes: ['Pay ' + cash(n), () => { S.money -= n; toast('Paid. The shirt was polyester'); }],
        no: ['Go to court', () => { if (Math.random() < 0.55) toast('Case dismissed. The judge also spills coffee'); else { S.money -= n * 2; toast('Lost. That cost you ' + cash(n * 2)); } }] }; },
    () => { const n = Math.round(Math.max(150, Math.min(S.money * 0.15, 5000)));
      return { icon: 'heart', title: 'Relief flight request', text: 'Fly supplies for ' + cash(n) + '. The goodwill lifts all fares 20 percent for 90 seconds.', yes: ['Fly it, ' + cash(n), () => { S.money -= n; S.effects.fares = S.time + 90; toast('Fares up 20 percent for 90 seconds'); }], no: ['Not today', () => {}] }; },
    () => { const c = S.active.filter(x => x.level < MAX_LEVEL).sort((a, b) => b.queue.length / capOf(b) - a.queue.length / capOf(a))[0]; if (!c) return null; c.level++; return { icon: 'gift', c, title: c.name + ' builds you a terminal', text: 'The city paid for one free airport level.' }; },
    () => { const c = busy(); c.surge = S.time + 40; return { icon: 'crowd', bad: 1, c, title: 'Big final in ' + c.name, text: 'Everyone wants out at once. Crowds more than double for 40 seconds.' }; },
    () => { if (!S.ports.length || !S.routes.some(r => r.mode === 'ship')) return null; const c = rand(S.ports.filter(p => S.routes.some(r => r.mode === 'ship' && (r.a === p.id || r.b === p.id)))), n = 180 + S.week * 15;
      return { icon: 'strike', bad: 1, c, title: 'Dock strike in ' + c.name, text: 'Pay the bonus or the port sits closed for 40 seconds.', yes: ['Pay ' + cash(n), () => { S.money -= n; toast('Back to work'); }], no: ['Wait it out', () => { c.closed = S.time + 40; }] }; },
    () => { const n = 60 + Math.floor(Math.random() * 9) * 25; earn(n); return { icon: 'duck', title: 'Lost luggage auction', text: 'One singing duck, 40 left shoes and a tuba. You make ' + cash(n) + '.' }; }
  ];
  function fireEvent() {
    const st = S.challenge && S.challenge.storms;
    S.nextEvent = S.time + (st || 70 + Math.random() * 45);
    if (S.active.length < 2 || !S.routes.length) return;
    let e = null; for (let i = 0; i < 6 && !e; i++) e = st ? EVENTS[0]() : rand(EVENTS.filter(f => f !== S.lastEv))();
    if (e) showEvent(e);
  }
  let eventT = 0;
  function showEvent(e) {
    const el = $('event'); el.innerHTML = '<span class="ev-icon ' + (e.bad ? 'bad' : '') + '">' + ICON[e.icon] + '</span><span class="ev-body"><b>' + esc(e.title) + '</b><span>' + esc(e.text) + '</span><span class="ev-row"></span></span>';
    const row = el.querySelector('.ev-row'), close = () => { el.classList.add('hidden'); clearTimeout(eventT); };
    if (e.yes) { S.hold = true; for (const [i, b] of [e.yes, e.no].entries()) row.append(btn(b[0], () => { S.hold = false; b[1](); close(); }, false, i ? '' : 'on')); }
    else { if (e.c) row.append(btn('Show me', () => { close(); flyTo(e.c); S.selected = e.c.id; S.selectedRoute = null; renderSheet(); })); row.append(btn('Got it', close)); clearTimeout(eventT); eventT = setTimeout(close, 9000); }
    el.classList.remove('hidden'); sfx(e.bad ? 'alarm' : 'city');
  }
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const ICON = {
    storm: svg('<path d="M7 15a4 4 0 0 1 .3-8 5.5 5.5 0 0 1 10.4 1.6A3.3 3.3 0 0 1 17.500 15"/><path d="M12 12l-2.500 4h3.500l-2 4"/>'), show: svg('<path d="M3 17c5 0 5-10 10-10h5"/><path d="M15 4l3.500 3L15 10"/><path d="M5 21h14"/>'),
    coin: svg('<circle cx="12" cy="12" r="8.500"/><path d="M14.500 9.200c-.6-1-4.600-1.400-4.600.8s4.800 1.300 4.800 3.700-4.300 2-5 .7M12 6.800v10.400"/>'), wind: svg('<path d="M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7"/>'),
    mail: svg('<rect x="3.500" y="6" width="17" height="12" rx="2"/><path d="M4 7.500l8 6 8-6"/>'), coffee: svg('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h2a2 2 0 0 1 0 4h-2M8 3v2.500M12 3v2.500"/>'),
    heart: svg('<path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>'), gift: svg('<rect x="4" y="9" width="16" height="11" rx="1.500"/><path d="M4 13h16M12 9v11M12 9c-5 0-5-5-2-5 1.500 0 2 3 2 5zM12 9c5 0 5-5 2-5-1.500 0-2 3-2 5z"/>'),
    crowd: svg('<circle cx="8" cy="8" r="2.500"/><circle cx="16" cy="8" r="2.500"/><path d="M3.500 18c0-3 2-5 4.500-5s4.500 2 4.500 5M12.500 14.200c.8-.8 2-1.200 3.500-1.200 2.500 0 4.500 2 4.500 5"/>'), strike: svg('<path d="M12 5v14M5 12c0 4 3 7 7 7s7-3 7-7M9 8h6"/><circle cx="12" cy="4" r="1.500"/>'),
    duck: svg('<path d="M4 13c2 1 3 0 4-1 0-1-1-2-1-4a3.500 3.500 0 0 1 7 0c0 2-.5 2.500 1 3 2 .6 5 0 5 3 0 3.500-3.500 5-8 5s-8-1.500-8-6z"/><path d="M14 8h3"/>'), sound: svg('<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), mute: svg('<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>')
  };

  // ---------- goals ----------
  const GOALS = [
    ['first', 'Wheels up', 'Open your first route', s => s.routes.length >= 1], ['r25', 'Web of lines', 'Run 25 routes at once', s => s.routes.length >= 25], ['a25', 'Regional power', 'Own 25 airports', s => s.active.length >= 25],
    ['a100', 'Century', 'Own 100 airports', s => s.active.length >= 100], ['a300', 'Everywhere at once', 'Own 300 airports', s => s.active.length >= 300], ['a1000', 'The whole map', 'Own all ' + N.toLocaleString('en-US') + ' airports', s => s.active.length >= N],
    ['v100', 'Fleet commander', 'Run 100 vehicles', s => s.nv >= 100], ['v1000', 'Sky full of metal', 'Run 1,000 vehicles', s => s.nv >= 1000], ['c10', 'Passport', 'Serve 10 countries', s => s.countries.size >= 10],
    ['c50', 'Second passport', 'Serve 50 countries', s => s.countries.size >= 50], ['conts', 'Six for six', 'Serve all six continents', s => s.conts.size >= 6], ['canal', 'Shortcut', 'Buy a canal', s => s.canals.size >= 1],
    ['canals', 'Lock keeper', 'Own every canal', s => s.canals.size >= CANALS.length], ['p1k', 'Boarding all rows', 'Fly 1,000 passengers', s => s.tot.pax >= 1000], ['m1k', 'Neither rain nor snow', 'Deliver 1,000 mail', s => s.tot.mail >= 1000],
    ['s1k', 'Heavy tonnage', 'Ship 1,000 freight by sea', s => s.tot.shipped >= 1000], ['m100k', 'Six figures', 'Earn $100,000 in one run', s => s.tot.earned >= 1e5], ['m1m', 'Seven figures', 'Earn $1,000,000 in one run', s => s.tot.earned >= 1e6],
    ['w20', 'Old hand', 'Reach week 20', s => s.week >= 20], ['big', 'Bigger birds', 'Fly the largest plane', s => s.routes.some(r => r.mode === 'plane' && r.level === 6)]
  ];
  const got = new Set(store.get('goals', []));
  function check() {
    if (!S || S.gameMode === 'stress' || S.gameMode === 'demo') return;
    for (const g of GOALS) if (!got.has(g[0]) && g[3](S)) { got.add(g[0]); store.set('goals', [...got]); setTimeout(() => { toast('Goal reached: ' + g[1]); sfx('win'); }, 900); break; }
  }

  // ---------- sound: small synthesized chimes, nothing to download ----------
  let AC = null, muted = store.get('mute', false), lastCoin = 0, coinN = 0;
  function tone(f, t, d, v, type) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); }
  function sfx(n) {
    if (muted || !AC || !S || S.gameMode === 'demo' || S.gameMode === 'stress') return; const t = AC.currentTime;
    if (n === 'coin') { if (t - lastCoin < 0.22) return; lastCoin = t; const s = [523, 587, 659, 784, 880, 1047]; tone(s[coinN++ * 2 % 6], t, 0.35, 0.028, 'triangle'); }
    else if (n === 'build') { tone(440, t, 0.14, 0.06, 'triangle'); tone(660, t + 0.08, 0.22, 0.06, 'triangle'); }
    else if (n === 'up') { [392, 523, 659].forEach((f, i) => tone(f, t + i * 0.07, 0.22, 0.05, 'triangle')); }
    else if (n === 'city') { tone(784, t, 0.7, 0.06); tone(622, t + 0.28, 0.9, 0.06); }
    else if (n === 'alarm') { tone(330, t, 0.16, 0.06, 'square'); tone(247, t + 0.2, 0.24, 0.05, 'square'); }
    else if (n === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.5, 0.06, 'triangle')); }
  }
  const wake = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } else if (AC.state === 'suspended') AC.resume(); };
  addEventListener('pointerdown', wake); const buzz = ms => { if (!muted && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };

  // ---------- view ----------
  const cvMap = $('map'), cvRoutes = $('lanes'), cvLive = $('game');
  const gm = cvMap.getContext('2d'), gr = cvRoutes.getContext('2d'), g = cvLive.getContext('2d');
  let W = 0, H = 0, DPR = 1, baseScale = 1, zoom = 1.5, K = 1, TX = 0, TY = 0, dirtyMap = true, dirtyRoutes = true, needFine = false, moving = false, settle = 0, spinV = [0, 0], fly = null;
  const MAX_ZOOM = 14, rot = [38, -38], M = new Float64Array(9);
  const proj = d3.geoOrthographic().clipAngle(90).precision(0.4), mapPath = d3.geoPath(proj, gm);
  const floaters = [], pulses = [];
  function setView() {
    const l = rot[0] * RAD, p = rot[1] * RAD, cl = Math.cos(l), sl = Math.sin(l), cp = Math.cos(p), sp = Math.sin(p);
    M[0] = sl; M[1] = cl; M[2] = cl * sp; M[3] = -sl * sp; M[4] = cp; M[5] = cl * cp; M[6] = -sl * cp; M[7] = -sp;
    K = baseScale * zoom; proj.rotate([rot[0], rot[1], 0]).scale(K).translate([TX, TY]).clipExtent([[-30, -30], [W + 30, H + 30]]); dirtyMap = dirtyRoutes = true;
  }
  const depth = p => p[0] * M[5] + p[1] * M[6] + p[2] * M[7];
  const px = p => TX + K * (p[0] * M[0] + p[1] * M[1]), py = p => TY - K * (p[0] * M[2] + p[1] * M[3] + p[2] * M[4]);
  function visible(p) { if (depth(p) < 0.02) return false; const x = px(p), y = py(p); return x > -40 && x < W + 40 && y > -40 && y < H + 40; }
  // older phones: if the picture stays slow, trade a little sharpness for speed instead of stuttering
  let quality = 1, slow = 0, qT = 0, qN = 0;
  function softer() { if (quality <= 0.5 || DPR <= 1) return false; quality -= 0.25; for (const k in SPR) delete SPR[k]; shell.key = ''; const y = TY; resize(); TY = y; setView(); return true; }
  function watch(now) { qN++; if (now - qT < 1000) return; const f = qN * 1000 / (now - qT); qT = now; qN = 0; if (document.hidden || f < 1) return; slow = f < 34 ? slow + 1 : 0; if (slow >= 4) { slow = 0; softer(); } }
  function resize() {
    W = innerWidth; H = innerHeight; DPR = Math.max(1, Math.min(devicePixelRatio || 1, 2) * quality);
    for (const c of [cvMap, cvRoutes, cvLive]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    for (const c of [gm, gr, g]) c.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (const k in tiny) delete tiny[k]; marks.clear(); tags.clear();
    baseScale = Math.min(W, H - 230) * 0.45; TX = W / 2; TY = targetY(); setView();
  }
  function targetY() { if (S && (S.gameMode === 'demo' || S.gameMode === 'stress')) return H * (S.gameMode === 'demo' ? 0.4 : 0.4); const top = $('hud').offsetHeight || 96, sh = $('sheet').classList.contains('hidden') ? 0 : $('sheet').offsetHeight; return top + (H - top - sh) / 2; }
  function flyTo(c, z) { let dl = -c.lon - rot[0]; dl = ((dl + 540) % 360) - 180; fly = { r0: rot[0], p0: rot[1], dl, dp: -c.lat - rot[1], z0: zoom, z1: Math.max(zoom, z || 2.6), t: performance.now() }; spinV = [0, 0]; }

  // map geometry: a light set for spinning, a detailed set once the globe holds still or you zoom in
  let lite = null, fine = null, showLand = false;
  function prep(topo) {
    const polys = [], add = (ring, id) => { const c = d3.geoCentroid({ type: 'Polygon', coordinates: ring }), p = vec(...c); let r = 0; for (const q of ring[0]) r = Math.max(r, d3.geoDistance(c, q)); polys.push({ g: { type: 'Polygon', coordinates: ring }, p, r, id, small: r < 0.012 }); };
    for (const f of topojson.feature(topo, topo.objects.countries).features) { const G = f.geometry; if (!G) continue; const id = +f.id || 0; if (G.type === 'Polygon') add(G.coordinates, id); else G.coordinates.forEach(r => add(r, id)); }
    const lines = topojson.mesh(topo, topo.objects.countries, (a, b) => a !== b).coordinates.map(l => { const m = l[l.length >> 1], p = vec(...m); let r = 0; for (const q of l) r = Math.max(r, d3.geoDistance(m, q)); return { l, p, r }; });
    return { polys, lines, land: topojson.feature(topo, topo.objects.land) };
  }
  // sky, glow, ocean and edge shading only change with zoom, so spinning reuses them
  const shell = { key: '', back: document.createElement('canvas'), shade: document.createElement('canvas') };
  function paintShell(halo) {
    for (const c of [shell.back, shell.shade]) { c.width = Math.ceil(W); c.height = Math.ceil(H); }
    const q = shell.back.getContext('2d'), sky = q.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#f7fafb'); sky.addColorStop(1, '#e3edf1'); q.fillStyle = sky; q.fillRect(0, 0, W, H);
    if (halo) { const h = q.createRadialGradient(TX, TY, K * 0.97, TX, TY, K * 1.13); h.addColorStop(0, 'rgba(120,185,215,.55)'); h.addColorStop(1, 'rgba(120,185,215,0)'); q.fillStyle = h; q.beginPath(); q.arc(TX, TY, K * 1.13, 0, 7); q.fill(); }
    const oc = q.createRadialGradient(TX - K * 0.35, TY - K * 0.4, K * 0.1, TX, TY, K); oc.addColorStop(0, '#d8eff7'); oc.addColorStop(0.65, '#b9dfed'); oc.addColorStop(1, '#8fc4da'); q.fillStyle = oc; q.beginPath(); q.arc(TX, TY, K, 0, 7); q.fill();
    if (!halo) return; const e = shell.shade.getContext('2d'), sh = e.createRadialGradient(TX - K * 0.25, TY - K * 0.3, K * 0.55, TX, TY, K); sh.addColorStop(0, 'rgba(25,70,95,0)'); sh.addColorStop(0.8, 'rgba(25,70,95,.05)'); sh.addColorStop(1, 'rgba(25,70,95,.24)'); e.fillStyle = sh; e.beginPath(); e.arc(TX, TY, K, 0, 7); e.fill();
  }
  function drawMap(quick) {
    const view = Math.hypot(W, H) / 2 / K, ang = view >= 1 ? Math.PI / 2 : Math.asin(view) + 0.05, halo = view >= 0.9;
    const key = [K, TX, TY, W, H].join(); if (key !== shell.key) { paintShell(halo); shell.key = key; }
    gm.drawImage(shell.back, 0, 0, W, H);
    gm.beginPath(); mapPath(d3.geoGraticule10()); gm.lineWidth = 0.6; gm.strokeStyle = 'rgba(255,255,255,.45)'; gm.stroke();
    const set = fine && (!quick || zoom > 3.2) ? fine : lite; if (!set) return;
    const cp = [M[5], M[6], M[7]], see = o => Math.acos(Math.max(-1, Math.min(1, dot(cp, o.p)))) < ang + o.r;
    const own = {}; for (const id of S.countries) own[COUNTRIES[id][1]] = TINTS[id % TINTS.length];
    const buckets = new Map(), min = 1.1 / K;
    for (const o of set.polys) { if (o.r < min || !see(o)) continue; const t = own[o.id] || COL.land; if (!buckets.has(t)) buckets.set(t, []); buckets.get(t).push(o.g); }
    gm.lineJoin = 'round'; gm.lineWidth = zoom > 3 ? 1.1 : 0.8;
    for (const [t, l] of buckets) { gm.beginPath(); for (const p of l) mapPath(p); gm.fillStyle = t; gm.fill(); gm.strokeStyle = COL.landEdge; gm.globalAlpha = 0.75; gm.stroke(); gm.globalAlpha = 1; }
    if (!quick || zoom > 3.2) { gm.beginPath(); mapPath({ type: 'MultiLineString', coordinates: set.lines.filter(see).map(o => o.l) }); gm.lineWidth = 0.9; gm.strokeStyle = 'rgba(255,255,255,.9)'; gm.stroke(); }
    gm.beginPath(); mapPath(LAKE_FEATURE); gm.fillStyle = '#b9dfed'; gm.fill();
    gm.beginPath(); mapPath({ type: 'MultiLineString', coordinates: PASSAGES }); gm.lineWidth = Math.max(2, Math.min(7, zoom * 1.3)); gm.strokeStyle = '#b9dfed'; gm.lineCap = 'round'; gm.stroke();
    if (S.gameMode !== 'demo' && S.gameMode !== 'stress') for (const cn of CANALS) { const has = S.canals.has(cn.id); gm.beginPath(); mapPath({ type: 'LineString', coordinates: cn.line }); gm.lineWidth = has ? 3.5 : 2; gm.strokeStyle = has ? '#6fb9cf' : COL.muted; gm.setLineDash(has ? [] : [3, 4]); gm.stroke(); gm.setLineDash([]); }
    if (halo) gm.drawImage(shell.shade, 0, 0, W, H);
  }
  function trace(c, geo) {
    // is any of this route near the screen?
    const cx = TX + K * (geo.cx * M[0] + geo.cy * M[1]), cy = TY - K * (geo.cx * M[2] + geo.cy * M[3] + geo.cz * M[4]), rr = geo.r * K + 6;
    if (cx + rr < 0 || cx - rr > W || cy + rr < 0 || cy - rr > H) return;
    const x = geo.xyz; let pen = false, stepN = geo.n > 20 && zoom < 1.2 ? 2 : 1;
    for (let i = 0; i < geo.n; i += stepN) {
      if (i + stepN >= geo.n) i = geo.n - 1;
      const a = x[i * 3], b = x[i * 3 + 1], z = x[i * 3 + 2], u = a * M[0] + b * M[1], v = a * M[2] + b * M[3] + z * M[4];
      if (a * M[5] + b * M[6] + z * M[7] < 0 && u * u + v * v < 1) { pen = false; continue; }
      if (pen) c.lineTo(TX + K * u, TY - K * v); else { c.moveTo(TX + K * u, TY - K * v); pen = true; }
    }
  }
  function drawRoutes() {
    gr.clearRect(0, 0, W, H); gr.lineJoin = 'round'; gr.lineCap = 'butt';
    const many = S.routes.length, w = many > 400 ? 1.1 : many > 120 ? 1.5 : 2, ships = many < 300;
    for (const m of ['ship', 'cargo', 'plane']) for (const heavy of [0, 1]) {
      gr.beginPath(); let any = false;
      for (const r of S.routes) if (r.mode === m && (r.level > 3 ? 1 : 0) === heavy) { trace(gr, r.geom); any = true; }
      if (!any) continue;
      gr.strokeStyle = VEH[m].color; gr.globalAlpha = many > 400 ? 0.4 : 0.6; gr.lineWidth = w + heavy * 1.2; gr.setLineDash(m === 'ship' && ships ? [7, 5] : []); gr.stroke();
    }
    gr.setLineDash([]); gr.globalAlpha = 1;
    if (S.selectedRoute) { gr.beginPath(); trace(gr, S.selectedRoute.geom); gr.lineWidth = 7; gr.strokeStyle = 'rgba(255,255,255,.9)'; gr.stroke(); gr.lineWidth = 3.6; gr.strokeStyle = VEH[S.selectedRoute.mode].color; gr.stroke(); }
  }
  // vehicle shapes, drawn once and stamped
  const SPR = {};
  function sprite(m, lv) {
    const key = m + lv; if (SPR[key]) return SPR[key];
    const s = 0.8 + lv * 0.11, c = document.createElement('canvas'), R = 20; c.width = c.height = R * 4; const q = c.getContext('2d'); q.scale(2, 2); q.translate(R, R); q.scale(s, s);
    q.shadowColor = 'rgba(20,50,70,.35)'; q.shadowBlur = 5; q.shadowOffsetY = 3; q.fillStyle = VEH[m].color; q.strokeStyle = '#fff'; q.lineWidth = 1.6; q.lineJoin = 'round';
    const P = m === 'ship' ? 'M12 0C9-3.600 6-4.600 3-4.600H-9.500V4.600H3C6 4.600 9 3.600 12 0Z'
      : m === 'cargo' ? 'M12 0C11-1.700 9-2.300 7-2.300H2.500L-2.500-11H-5.500L-3-2.300H-8L-10.500-5.200H-12.300L-11 0L-12.300 5.200H-10.500L-8 2.300H-3L-5.500 11H-2.500L2.500 2.300H7C9 2.300 11 1.700 12 0Z'
      : 'M12 0C11-1.300 9.500-1.700 8-1.700H3L-4.500-10.500H-7L-3.500-1.700H-8.500L-10.800-4.300H-12.300L-11.200 0L-12.300 4.300H-10.800L-8.500 1.700H-3.500L-7 10.500H-4.500L3 1.700H8C9.500 1.700 11 1.300 12 0Z';
    const p2 = new Path2D(P); q.stroke(p2); q.fill(p2); q.shadowColor = 'transparent';
    if (m === 'ship') { q.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) q.fillRect(-6.500 + i * 3.600, -2.400, 2.600, 4.800); q.fillStyle = '#fff'; q.fillRect(-9, -3, 1.800, 6); }
    if (m === 'cargo') { q.fillStyle = 'rgba(255,255,255,.85)'; q.fillRect(-1, -0.900, 6, 1.800); }
    return SPR[key] = c;
  }
  let shown = 0;
  // small stamps: 24 headings per vehicle type, airport markers by colour and size, and finished labels.
  // Phones draw stamps far faster than they fill paths.
  const TURN = 24, tiny = {};
  function tinySheet(m) {
    if (tiny[m]) return tiny[m]; const c = document.createElement('canvas'), z = 16 * DPR; c.width = z * TURN; c.height = z; const q = c.getContext('2d');
    for (let i = 0; i < TURN; i++) { q.save(); q.translate(z * (i + 0.5), z / 2); q.scale(DPR, DPR); q.rotate(i / TURN * Math.PI * 2); q.beginPath(); q.moveTo(6.5, 0); q.lineTo(-4.5, 4.4); q.lineTo(-2, 0); q.lineTo(-4.5, -4.4); q.closePath(); q.lineWidth = 1.6; q.strokeStyle = 'rgba(255,255,255,.9)'; q.stroke(); q.fillStyle = VEH[m].color; q.fill(); q.restore(); }
    return tiny[m] = c;
  }
  const marks = new Map();
  function stamp(c, x, y, r, w, col) {
    r = Math.round(r * 2) / 2; const key = (c.port ? 'p' : 'a') + r + col; let s = marks.get(key);
    if (!s) { const z = Math.ceil(r + w) + 2; s = document.createElement('canvas'); s.width = s.height = z * 2 * DPR; s.z = z; const q = s.getContext('2d'); q.scale(DPR, DPR); q.beginPath(); const e = r * 0.92; if (c.port && q.roundRect) q.roundRect(z - e, z - e, e * 2, e * 2, e * 0.45); else if (c.port) q.rect(z - e, z - e, e * 2, e * 2); else q.arc(z, z, r, 0, 7); q.fillStyle = '#fff'; q.fill(); q.lineWidth = w; q.strokeStyle = col; q.stroke(); marks.set(key, s); }
    g.drawImage(s, x - s.z, y - s.z, s.z * 2, s.z * 2);
  }
  const tags = new Map();
  function label(t, x, y, c, f) {
    const key = f + c + t; let s = tags.get(key);
    if (!s) { if (tags.size > 900) tags.clear(); const w = Math.ceil(wide(t, f)) + 8; s = document.createElement('canvas'); s.width = w * DPR; s.height = 22 * DPR; s.w = w; const q = s.getContext('2d'); q.scale(DPR, DPR); q.font = f; q.lineWidth = 3; q.lineJoin = 'round'; q.strokeStyle = 'rgba(255,255,255,.9)'; q.strokeText(t, 4, 15); q.fillStyle = c; q.fillText(t, 4, 15); tags.set(key, s); }
    g.drawImage(s, x - 4, y - 15, s.w, 22);
  }
  function drawVehicles() {
    const dense = S.nv > 420 && zoom < 4, dust = S.nv > 6000 && zoom < 3; shown = 0;
    for (const m of ['ship', 'cargo', 'plane']) {
      g.fillStyle = VEH[m].color; const sheet = dense ? tinySheet(m) : null, sz = 16 * DPR;
      for (const r of S.routes) {
        if (r.mode !== m) continue;
        const o = r.geom, cx = TX + K * (o.cx * M[0] + o.cy * M[1]), cy = TY - K * (o.cx * M[2] + o.cy * M[3] + o.cz * M[4]), rr = o.r * K + 20;
        if (cx + rr < 0 || cx - rr > W || cy + rr < 0 || cy - rr > H) continue;
        for (const v of r.v) {
          place(v); const u = v.x * M[0] + v.y * M[1], w = v.x * M[2] + v.y * M[3] + v.z * M[4];
          if (v.x * M[5] + v.y * M[6] + v.z * M[7] < 0.01 && u * u + w * w < 1) continue;
          const x = TX + K * u, y = TY - K * w; if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
          shown++;
          if (dust) { g.fillRect((x * DPR | 0) / DPR - 1.5, (y * DPR | 0) / DPR - 1.5, 3, 3); continue; }
          const ax = v.dx * M[0] + v.dy * M[1], ay = -(v.dx * M[2] + v.dy * M[3] + v.dz * M[4]), l = Math.hypot(ax, ay) || 1, c = ax / l, s = ay / l;
          if (dense) { const a = ((Math.round(Math.atan2(s, c) / (Math.PI * 2) * TURN) % TURN) + TURN) % TURN; g.drawImage(sheet, a * sz, 0, sz, sz, x - 8, y - 8, 16, 16); continue; }
          const k = DPR * (zoom < 1.2 ? 0.62 : zoom < 2.2 ? 0.8 : 1) * (S.nv > 300 && zoom < 2.2 ? 0.75 : 1);
          g.setTransform(c * k, s * k, -s * k, c * k, x * DPR, y * DPR); g.drawImage(sprite(m, r.level), -20, -20, 40, 40);
          if (zoom > 2.6 && shown < 160 && v.go && v.cargo.length) { g.setTransform(DPR, 0, 0, DPR, 0, 0); label(String(v.cargo.length), x + 10, y + 14, COL.ink, '600 10px ' + FONT); }
        }
      }
    }
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function halo2(t, x, y, c) { g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
  const loadCol = f => f > 1 ? COL.danger : f > 0.8 ? COL.high : f > 0.5 ? COL.warn : COL.ok;
  const widths = new Map(); const wide = (t, f) => { const k = f + t; let w = widths.get(k); if (w === undefined) { g.font = f; w = g.measureText(t).width; widths.set(k, w); } return w; };
  function mark(c, x, y, r) { if (c.port) { const q = r * 0.92; g.roundRect ? g.roundRect(x - q, y - q, q * 2, q * 2, q * 0.45) : g.rect(x - q, y - q, q * 2, q * 2); } else { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } }
  function drawCities(now) {
    const n = S.active.length, crowd = n > 250 ? 0.62 : n > 90 ? 0.8 : 1, base = Math.max(2.6, Math.min(7.5, (3.4 + zoom * 1.7) * crowd)), small = n > 250 && zoom < 3 ? 0.6 : 0.85;
    // airports for sale
    if (S.open.length && S.gameMode !== 'stress') {
      g.beginPath(); const lr = Math.max(1.8, Math.min(5, 1.4 + zoom * 0.7)), codes = [];
      for (const c of S.open) { if (depth(c.p) < 0.02) continue; const x = px(c.p), y = py(c.p); if (x < -9 || x > W + 9 || y < 0 || y > H) continue; mark(c, x, y, c.tier === 0 ? lr * 1.25 : lr); codes.push(c, x, y); }
      g.globalAlpha = 0.85; g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = COL.muted; g.stroke(); g.globalAlpha = 1;
      labelQ.length = 0; if (zoom > 2.8) for (let i = 0; i < codes.length; i += 3) labelQ.push([codes[i], codes[i + 1], codes[i + 2]]);
    } else labelQ.length = 0;
    const boxes = [], hit = (x, y, w, h) => { for (const b of boxes) if (x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]) return true; return false; };
    const vis = [];
    for (const c of S.byPop) { if (depth(c.p) < 0.02) continue; const x = px(c.p), y = py(c.p); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; vis.push(c, x, y); }
    // body of every marker in three passes by load colour keeps this quick with hundreds on screen
    const byCol = new Map();
    for (let i = 0; i < vis.length; i += 3) { const c = vis[i], k = loadCol(c.queue.length / capOf(c)); if (!byCol.has(k)) byCol.set(k, []); byCol.get(k).push(c, vis[i + 1], vis[i + 2]); }
    for (const k of [COL.ok, COL.warn, COL.high, COL.danger]) { const l = byCol.get(k); if (!l) continue; for (let i = l.length - 3; i >= 0; i -= 3) stamp(l[i], l[i + 1], l[i + 2], base * (1 + l[i].level * 0.045) * (l[i].tier === 2 ? small : 1), Math.max(1.4, base * 0.42), k); }
    const few = vis.length / 3 < 60 || zoom > 2.4;
    if (few) for (let i = 0; i < vis.length; i += 3) { // fill level inside the marker
      const c = vis[i], f = Math.min(1, c.queue.length / capOf(c)), r = base * 0.62; if (f < 0.12) continue; g.beginPath(); g.moveTo(vis[i + 1], vis[i + 2]); g.arc(vis[i + 1], vis[i + 2], r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.fillStyle = loadCol(c.queue.length / capOf(c)); g.fill(); }
    const t = performance.now();
    for (let i = 0; i < vis.length; i += 3) { const c = vis[i], x = vis[i + 1], y = vis[i + 2];
      if (c.overload > 0) { const b = 4 + Math.sin(t / 130) * 2; g.beginPath(); g.arc(x, y, base + 6 + b, 0, 7); g.fillStyle = 'rgba(210,60,60,.16)'; g.fill(); g.beginPath(); g.arc(x, y, base + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (c.overload / OVERLOAD_LIMIT)); g.lineWidth = 3.5; g.strokeStyle = COL.danger; g.stroke();
        g.font = '700 13px ' + FONT; g.textAlign = 'center'; halo2(Math.ceil(OVERLOAD_LIMIT - c.overload) + 's', x, y - base - 13, COL.danger); g.textAlign = 'left'; boxes.push([x - 14, y - base - 26, 28, 16]); }
      if (c.closed > S.time) { const s = Math.min(1.3, 0.8 + zoom * 0.12), a = t / 700; g.save(); g.translate(x, y - base - 9); g.scale(s, s); g.fillStyle = 'rgba(88,108,124,.92)'; g.beginPath(); g.arc(-7, 0, 6, 0, 7); g.arc(1, -4, 7.5, 0, 7); g.arc(9, 0, 5.5, 0, 7); g.rect(-8, 0, 18, 6); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 2; if (Math.sin(a * 5) > 0) { g.beginPath(); g.moveTo(1, 6); g.lineTo(-2, 11); g.lineTo(2, 11); g.lineTo(-1, 16); g.stroke(); } g.restore(); }
    }
    if (S.gameMode === 'demo') return;
    // labels: biggest and most urgent first, never on top of each other
    const put = (c, x, y, text, font, col, force) => { const w = wide(text, font), X = x + base + 5, Y = y + 4; for (const [lx, ly] of [[X, Y], [x - base - 5 - w, Y], [x - w / 2, y - base - 6], [x - w / 2, y + base + 13]]) { if (!force && hit(lx - 1, ly - 10, w + 2, 13)) continue; boxes.push([lx - 1, ly - 10, w + 2, 13]); label(text, lx, ly, col, font); return true; } return null; };
    const F6 = '600 12px ' + FONT, F5 = '500 10.5px ' + FONT; let labels = 0; const maxL = W > 700 ? 90 : 44;
    for (let i = 0; i < vis.length; i += 3) boxes.push([vis[i + 1] - base, vis[i + 2] - base, base * 2, base * 2]);
    const sel = S.selected !== null ? S.cities[S.selected] : null, ends = S.selectedRoute ? [S.selectedRoute.a, S.selectedRoute.b] : S.pending ? [S.pending.a, S.pending.b] : [];
    for (let i = 0; i < vis.length; i += 3) { const c = vis[i]; if (c === sel || ends.includes(c.id) || c.overload > 0) put(c, vis[i + 1], vis[i + 2], c.name, F6, c.overload > 0 ? COL.danger : COL.ink, true); }
    for (let i = 0; i < vis.length && labels < maxL; i += 3) { const c = vis[i]; if (c === sel || ends.includes(c.id) || c.overload > 0) continue; if (put(c, vis[i + 1], vis[i + 2], c.name, F6, COL.ink)) labels++; }
    for (let i = 0; i < labelQ.length && labels < maxL + 20; i++) { const [c, x, y] = labelQ[i]; if (c !== sel && put(c, x, y, zoom > 5 ? c.name : c.code, F5, COL.muted)) labels++; }
    if (sel && depth(sel.p) > 0.02) { const x = px(sel.p), y = py(sel.p), r = base + 5 + Math.sin(t / 220) * 1.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 2.4; g.strokeStyle = COL.ink; g.stroke(); if (!sel.active) put(sel, x, y, sel.name + ' ' + cash(cityPrice(sel)), F6, COL.ink, true); }
    if (S.gameMode !== 'demo' && S.gameMode !== 'stress') for (const cn of CANALS) { if (!cn.p) cn.p = vec(...cn.at); if (depth(cn.p) < 0.02) continue; const x = px(cn.p), y = py(cn.p); if (x < 0 || x > W || y < 0 || y > H) continue; const has = S.canals.has(cn.id), on = S.selectedCanal === cn; if (!canalShown(cn)) continue; const q = zoom < 1.3 ? 4 : 5.5;
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = has ? COL.ship : '#fff'; g.strokeStyle = on ? COL.ink : COL.ship; g.lineWidth = on ? 2.6 : 1.8; g.fillRect(-q, -q, q * 2, q * 2); g.strokeRect(-q, -q, q * 2, q * 2); g.restore(); if (on || zoom > 2) put(cn, x, y, cn.name + (has ? '' : ' ' + cash(cn.price)), '600 11px ' + FONT, COL.ship, on); }
    // first steps: point at two airports
    if (guide()) for (const i of guide()) { const c = S.cities[i]; if (depth(c.p) < 0.02) continue; const f = (t / 1100) % 1; g.beginPath(); g.arc(px(c.p), py(c.p), base + 4 + f * 20, 0, 7); g.lineWidth = 3 * (1 - f) + 0.5; g.strokeStyle = 'rgba(47,111,219,' + (1 - f) + ')'; g.stroke(); }
    for (let i = pulses.length; i--;) { const p = pulses[i], f = (t - p.t) / 1300; if (f > 1) { pulses.splice(i, 1); continue; } if (depth(p.c.p) < 0.02) continue; g.beginPath(); g.arc(px(p.c.p), py(p.c.p), 8 + f * 46, 0, 7); g.lineWidth = 5 * (1 - f); g.strokeStyle = 'rgba(15,138,106,' + (1 - f) + ')'; g.stroke(); }
    g.font = '700 13px ' + FONT; for (const f of floaters) { if (depth(f.c.p) < 0.02) continue; g.globalAlpha = Math.min(1, f.life * 1.6); halo2(f.text, px(f.c.p) - 12, py(f.c.p) - base - 8 - (1.3 - f.life) * 26, '#157a3d'); } g.globalAlpha = 1;
  }
  const labelQ = [];
  const canalShown = cn => zoom > 2 || (S.mode === 'ship' && cn.price >= 900) || S.selectedCanal === cn;
  function guide() { return S.gameMode === 'career' && !S.routes.length && !S.pending && S.selectedCanal === null ? (S.selected === 0 ? [1] : S.selected === null ? [0, 1] : null) : null; }
  function draw(now) {
    // the light map is redrawn on every frame that moves, the detailed one once the globe holds still
    const quick = moving || now - settle < 140;
    if (dirtyMap) { drawMap(quick); dirtyMap = false; needFine = quick; } else if (needFine && !quick) { drawMap(false); needFine = false; }
    if (dirtyRoutes) { drawRoutes(); dirtyRoutes = false; }
    g.clearRect(0, 0, W, H);
    if (S.pending) { g.beginPath(); trace(g, S.pending.geom); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); g.lineWidth = 3; g.strokeStyle = VEH[S.pending.mode].color; g.setLineDash([8, 6]); g.lineDashOffset = -now / 40; g.stroke(); g.setLineDash([]); }
    drawVehicles(); drawCities(now);
  }

  // ---------- interface ----------
  let toastT = 0;
  function toast(m) { if (S && (S.gameMode === 'demo' || S.gameMode === 'stress')) return; const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(hideToast, 2600); }
  function hideToast() { $('toast').classList.remove('show'); }
  function btn(label, fn, off, cl) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; b.disabled = !!off; if (cl) b.className = cl; return b; }
  function perMin() { const r = S.recent, t0 = S.time - 60; let i = 0; while (i < r.length && r[i] < t0) i += 2; if (i > 400) { r.splice(0, i); i = 0; } let s = 0; for (; i < r.length; i += 2) s += r[i + 1]; return s; }
  const txt = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  function hud() {
    txt('money', cash(S.money)); txt('income', '+' + cash(perMin()) + ' / min'); txt('week', 'Week ' + S.week);
    txt('counts', S.active.length + ' airports, ' + S.nv.toLocaleString('en-US') + (S.nv === 1 ? ' vehicle' : ' vehicles'));
    $('weekbar').style.transform = 'scaleX(' + (1 - (S.nextUnlock - S.time) / WEEK_LEN) + ')';
    const gl = $('goal');
    if (S.challenge) { const q = S.challenge.goal, p = Math.min(q.n, progress(q)); gl.classList.remove('hidden'); txt('goalText', Math.floor(p).toLocaleString('en-US') + ' of ' + q.n.toLocaleString('en-US') + ' ' + GOAL_WORD[q.type]); txt('goalTime', clock(q.time - S.time)); $('goalFill').style.transform = 'scaleX(' + p / q.n + ')'; gl.classList.toggle('late', q.type !== 'survive' && q.time - S.time < 60); }
    else if (S.gameMode === 'race') { const left = S.deadline - S.time; gl.classList.remove('hidden'); txt('goalText', S.countries.size + ' of ' + COUNTRIES.length + ' countries. Open a new one to add time'); txt('goalTime', clock(left)); $('goalFill').style.transform = 'scaleX(' + Math.max(0, left / 420) + ')'; gl.classList.toggle('late', left < 60); }
    else gl.classList.add('hidden');
  }
  let alertCity = null;
  function alertBar() {
    let worst = null, n = 0; for (const c of S.active) if (c.overload > 0) { n++; if (!worst || c.overload > worst.overload) worst = c; }
    const el = $('alert'); alertCity = worst; if (!worst || S.over) { el.classList.add('hidden'); return; }
    txt('alert', worst.name + ' overflowing: ' + Math.ceil(OVERLOAD_LIMIT - worst.overload) + 's' + (n > 1 ? ' and ' + (n - 1) + ' more' : '') + '. Tap to go there'); el.classList.remove('hidden');
  }
  $('alert').onclick = () => { if (alertCity) { flyTo(alertCity); S.selected = alertCity.id; S.selectedRoute = null; S.pending = null; S.selectedCanal = null; renderSheet(); } };
  function setMode(m) { S.mode = m; for (const k of MODES) $('mode-' + k).classList.toggle('on', k === m); renderSheet(); }
  function selectRoute(r) { S.selectedRoute = r; S.selected = null; S.pending = null; S.selectedCanal = null; dirtyRoutes = true; renderSheet(); }
  const counts = q => { const n = [0, 0, 0]; for (const it of q) n[it.k]++; return n; };
  const chips = n => '<span class="chip pax">' + n[0] + (n[0] === 1 ? ' passenger' : ' passengers') + '</span><span class="chip mail">' + n[1] + ' mail</span><span class="chip freight">' + n[2] + ' freight</span>';
  const meter = f => '<span class="meter"><i style="transform:scaleX(' + Math.min(1, f) + ');background:' + loadCol(f) + '"></i></span>';
  function waitingOn(r) { let n = 0; for (const [x, y] of [[r.a, r.b], [r.b, r.a]]) for (const it of S.cities[x].queue) if (hop(it.k, x, it.dest) === y && cls(r).cap[it.k]) n++; return n; }
  const pressure = r => { const cap = cls(r).cap.reduce((a, b) => a + b, 0) * r.v.length; return waitingOn(r) / (cap * 2 || 1); };
  let pressing = false, sheetAt = 0;
  function renderSheet() {
    if (!S || S.gameMode === 'demo' || S.gameMode === 'stress') return;
    sheetAt = performance.now(); const T = $('sheetTitle'), X = $('sheetText'), B = $('sheetButtons'), D = $('sheetMore'); B.innerHTML = ''; D.innerHTML = ''; const done = () => { S.selected = null; S.selectedRoute = null; S.selectedCanal = null; S.pending = null; dirtyRoutes = true; renderSheet(); };
    if (S.selectedCanal) { const cn = S.selectedCanal, own = S.canals.has(cn.id); T.textContent = cn.name; X.textContent = cn.blurb + (own ? ' You own it, so your ships use it.' : ' Buy it and your ships can sail through.'); if (!own) B.append(btn('Buy canal ' + cash(cn.price), () => buyCanal(cn), S.money < cn.price, 'on')); B.append(btn('Done', done)); }
    else if (S.pending) {
      const pr = S.pending, a = S.cities[pr.a], b = S.cities[pr.b], kind = VEH[pr.mode], spec = kind.classes[0]; const w = (p, q) => { const n = [0, 0, 0]; for (const it of p.queue) if (it.dest === q.id && spec.cap[it.k]) n[it.k]++; return n[0] + n[1] + n[2]; };
      T.textContent = a.name + ' to ' + b.name; X.innerHTML = Math.round(pr.geom.dist).toLocaleString('en-US') + ' km, ' + Math.round(pr.geom.dist / spec.speed) + ' seconds each way. Waiting for this exact trip: ' + w(a, b) + ' at ' + esc(a.name) + ' and ' + w(b, a) + ' at ' + esc(b.name) + '. Comes with one ' + spec.name.toLowerCase() + '.';
      B.append(btn('Open route ' + cash(pr.cost), confirmRoute, S.money < pr.cost, 'on')); for (const m of MODES) if (m !== pr.mode && (m !== 'ship' || (a.port && b.port))) B.append(btn('Try ' + VEH[m].name.toLowerCase(), () => { setModeQuiet(m); S.pending = null; proposeRoute(a, b, m); })); B.append(btn('Cancel', done));
    } else if (S.selectedRoute) {
      const r = S.selectedRoute, a = S.cities[r.a], b = S.cities[r.b], kind = VEH[r.mode], spec = cls(r), f = pressure(r); T.textContent = a.name + ' to ' + b.name;
      X.innerHTML = r.v.length + ' x ' + spec.name + ', size ' + r.level + ' of ' + kind.classes.length + '. Each carries ' + capText(spec.cap) + '. ' + waitingOn(r) + ' waiting to board.' + meter(f);
      B.append(btn('Add one ' + cash(vehCost(r)), () => { addVehicle(r); renderSheet(); }, S.money < vehCost(r), 'on')); if (r.level < kind.classes.length) B.append(btn('Upgrade to ' + kind.classes[r.level].name + ' ' + cash(upCost(r)), () => { upgradeRoute(r); renderSheet(); }, S.money < upCost(r))); B.append(btn('Close route', () => removeRoute(r)), btn('Done', done));
    } else if (S.selected !== null && !S.cities[S.selected].active) {
      const c = S.cities[S.selected], pr = cityPrice(c); T.textContent = c.name + ', ' + COUNTRIES[c.country][0]; X.textContent = (c.parent < 0 ? 'Hub airport. ' : 'Near ' + S.cities[c.parent].name + '. ') + (c.pop >= 1000 ? (c.pop / 1000).toFixed(1) + ' million people' : c.pop + ',000 people') + (c.port ? ', with a port for ships.' : '.') + (S.countries.has(c.country) ? '' : ' This opens a new country.');
      B.append(btn('Buy access ' + cash(pr), () => buyCity(c), S.money < pr, 'on'), btn('Cancel', done));
    } else if (S.selected !== null) {
      const c = S.cities[S.selected], f = c.queue.length / capOf(c); T.textContent = c.name + ' (' + c.code + ')' + (c.port === 2 ? ', lake port' : c.port ? ', port' : '');
      X.innerHTML = 'Level ' + c.level + ', holding ' + c.queue.length + ' of ' + capOf(c) + (c.closed > S.time ? '. Closed for ' + Math.ceil(c.closed - S.time) + 's' : '') + '. Tap another city to plan a ' + VEH[S.mode].name.toLowerCase() + ' route.' + meter(f) + '<span class="chips">' + chips(counts(c.queue)) + '</span>';
      if (c.level < MAX_LEVEL) B.append(btn('Upgrade airport ' + cash(upgradeCost(c)) + ', holds ' + CAPS[c.level], () => upgradeCity(c), S.money < upgradeCost(c), 'on')); B.append(btn('Done', done));
      const by = new Map(); for (const it of c.queue) by.set(it.dest, (by.get(it.dest) || 0) + 1); const top = [...by].sort((p, q) => q[1] - p[1]).slice(0, 5);
      if (top.length) { const h = document.createElement('div'); h.className = 'lead'; h.textContent = 'Where they want to go'; D.append(h);
        for (const [id, n] of top) { const o = S.cities[id], via = hop(0, c.id, id), v2 = via < 0 ? hop(2, c.id, id) : via, row = document.createElement('button'); row.className = 'dest'; row.innerHTML = '<b>' + n + '</b><span>' + esc(o.name) + '</span><em class="' + (v2 < 0 ? 'no' : '') + '">' + (v2 < 0 ? 'no route yet' : v2 === id ? 'direct' : 'via ' + esc(S.cities[v2].name)) + '</em>'; row.onclick = () => proposeRoute(c, o); D.append(row); } }
      const mine = S.routes.filter(r => r.a === c.id || r.b === c.id);
      if (mine.length) { const h = document.createElement('div'); h.className = 'lead'; h.textContent = mine.length + (mine.length === 1 ? ' route here' : ' routes here'); D.append(h); const w = document.createElement('div'); w.className = 'row'; for (const r of mine.slice(0, 14)) w.append(btn(S.cities[r.a === c.id ? r.b : r.a].name, () => selectRoute(r), false, 'pill ' + r.mode)); D.append(w); }
    } else {
      const first = guide(); T.textContent = first ? 'Open your first route' : ({ plane: 'Plane routes', cargo: 'Cargo plane routes', ship: 'Shipping lanes' })[S.mode];
      X.textContent = first ? 'Tap New York, then Chicago. People, mail and freight are already waiting.' : ({ plane: 'Tap two cities. Planes are fast and carry passengers, mail and a little freight.', cargo: 'Tap two cities. Cargo planes skip passengers and haul mail and freight.', ship: 'Tap two square port cities. Ships are slow and haul huge freight loads.' })[S.mode];
    }
  }
  function setModeQuiet(m) { S.mode = m; for (const k of MODES) $('mode-' + k).classList.toggle('on', k === m); }
  $('sheet').addEventListener('pointerdown', () => { pressing = true; }); addEventListener('pointerup', () => { setTimeout(() => { pressing = false; }, 60); }); addEventListener('pointercancel', () => { pressing = false; });

  // ---------- picking ----------
  function cityAt(x, y) { let best = null, bd = 24; for (const l of [S.active, S.open]) for (const c of l) { if (depth(c.p) < 0.02) continue; const d = Math.hypot(px(c.p) - x, py(c.p) - y) + (c.active ? 0 : 5); if (d < bd) { bd = d; best = c; } } return best; }
  function routeAt(x, y) {
    let best = null, bd = 13;
    for (const r of S.routes) { const o = r.geom, q = o.xyz; let lx, ly, has = false;
      for (let i = 0; i < o.n; i++) { const a = q[i * 3], b = q[i * 3 + 1], z = q[i * 3 + 2], u = a * M[0] + b * M[1], w = a * M[2] + b * M[3] + z * M[4]; if (a * M[5] + b * M[6] + z * M[7] < 0 && u * u + w * w < 1) { has = false; continue; }
        const X = TX + K * u, Y = TY - K * w; if (has) { const dx = X - lx, dy = Y - ly, t = Math.max(0, Math.min(1, ((x - lx) * dx + (y - ly) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(lx + dx * t - x, ly + dy * t - y); if (d < bd) { bd = d; best = r; } } lx = X; ly = Y; has = true; } }
    return best;
  }
  function tap(x, y) {
    if (!S || S.over || S.gameMode === 'demo' || S.gameMode === 'stress') return;
    const had = S.pending; S.pending = null; S.selectedCanal = null; dirtyRoutes = true;
    const c = cityAt(x, y), cn = CANALS.find(q => q.p && canalShown(q) && depth(q.p) > 0.02 && Math.hypot(px(q.p) - x, py(q.p) - y) < 15);
    if (cn && !(c && Math.hypot(px(c.p) - x, py(c.p) - y) <= Math.hypot(px(cn.p) - x, py(cn.p) - y))) { S.selectedCanal = cn; S.selected = null; S.selectedRoute = null; renderSheet(); return; }
    if (c) {
      const from = S.selected !== null ? S.cities[S.selected] : null; S.selectedRoute = null;
      if (from === c) S.selected = null; else if (c.active && from && from.active) { proposeRoute(from, c); return; } else S.selected = c.id;
      renderSheet(); return;
    }
    const r = had ? null : routeAt(x, y); if (r) { selectRoute(r); return; }
    S.selected = null; S.selectedRoute = null; renderSheet();
  }
  const pts = new Map(); let drag = null, pinch = null, moved = 0;
  cvLive.addEventListener('pointerdown', e => { try { cvLive.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); fly = null; spinV = [0, 0];
    if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, r: rot.slice(), lx: e.clientX, ly: e.clientY, lt: performance.now() }; moved = 0; } if (pts.size === 2) { const [p, q] = [...pts.values()]; pinch = { d: Math.hypot(p.x - q.x, p.y - q.y) || 1, zoom }; drag = null; moved = 99; } });
  cvLive.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) { const [p, q] = [...pts.values()]; zoom = Math.max(0.7, Math.min(MAX_ZOOM, pinch.zoom * Math.hypot(p.x - q.x, p.y - q.y) / pinch.d)); touchView(); setView(); }
    else if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved < 6) return; const k = 57.3 / K; rot[0] = drag.r[0] + dx * k / Math.max(0.35, Math.cos(rot[1] * RAD)); rot[1] = Math.max(-85, Math.min(85, drag.r[1] - dy * k));
      const n = performance.now(), dt = Math.max(8, n - drag.lt); spinV = [spinV[0] * 0.6 + (e.clientX - drag.lx) / dt * 0.4, spinV[1] * 0.6 + (e.clientY - drag.ly) / dt * 0.4]; drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = n; touchView(); setView(); }
  });
  const touchView = () => { moving = true; settle = performance.now(); };
  function up(e) { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (!pts.size) { if (moved < 8 && drag && e.type === 'pointerup') tap(e.clientX, e.clientY); if (drag && performance.now() - drag.lt > 60) spinV = [0, 0]; drag = null; pinch = null; moving = false; settle = performance.now(); } }
  cvLive.addEventListener('pointerup', up); cvLive.addEventListener('pointercancel', up);
  const zoomBy = f => { fly = { r0: rot[0], p0: rot[1], dl: 0, dp: 0, z0: zoom, z1: Math.max(0.7, Math.min(MAX_ZOOM, zoom * f)), t: performance.now(), d: 220 }; };
  cvLive.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.7, Math.min(MAX_ZOOM, zoom * (e.deltaY < 0 ? 1.12 : 0.89))); settle = performance.now(); setView(); }, { passive: false });
  $('zoomIn').onclick = () => zoomBy(1.6); $('zoomOut').onclick = () => zoomBy(1 / 1.6);
  let lh = 0, ls = 0;
  function layout() { const h = $('hud').offsetHeight, q = $('sheet').offsetHeight; if (h !== lh) document.body.style.setProperty('--hud', (lh = h) + 'px'); if (q !== ls) document.body.style.setProperty('--sheet', (ls = q) + 'px'); }
  function camera(now, dt) {
    if (fly) { const f = Math.min(1, (now - fly.t) / (fly.d || 700)), e = f < 0.5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2; rot[0] = fly.r0 + fly.dl * e; rot[1] = Math.max(-85, Math.min(85, fly.p0 + fly.dp * e)); zoom = fly.z0 + (fly.z1 - fly.z0) * e; if (f >= 1) fly = null; settle = now; setView(); }
    else if (!drag && !pts.size && Math.hypot(...spinV) > 0.02) { const k = 57.3 / K * dt * 1000; rot[0] += spinV[0] * k; rot[1] = Math.max(-85, Math.min(85, rot[1] - spinV[1] * k)); const d = Math.exp(-dt * 4); spinV[0] *= d; spinV[1] *= d; settle = now; setView(); }
    else if (S.gameMode === 'demo' && !pts.size) { rot[0] += dt * 5; settle = now; setView(); }
    layout(); const ty = targetY(); if (Math.abs(ty - TY) > 0.5) { TY += (ty - TY) * Math.min(1, dt * 9); if (Math.abs(ty - TY) < 0.6) TY = ty; settle = now; setView(); }
  }

  for (const m of MODES) $('mode-' + m).onclick = () => setMode(m);
  const SPEEDS = [1, 2, 3, 5];
  function setSpeed(v) { S.speed = v; $('speedBtn').textContent = (v || S.lastSpeed || 1) + 'x'; $('pauseBtn').classList.toggle('on', v === 0); $('pauseBtn').setAttribute('aria-label', v ? 'Pause' : 'Play'); $('pauseBtn').innerHTML = v ? svg('<path d="M9 6v12M15 6v12"/>') : svg('<path d="M8 5.500l10 6.500-10 6.500z" fill="currentColor"/>'); }
  $('speedBtn').onclick = () => { const c = S.speed || S.lastSpeed || 1; setSpeed(SPEEDS[(SPEEDS.indexOf(c) + 1) % SPEEDS.length]); };
  $('pauseBtn').onclick = () => { if (S.speed) { S.lastSpeed = S.speed; setSpeed(0); } else setSpeed(S.lastSpeed || 1); };

  // ---------- side menu ----------
  let tab = 'routes';
  function openMenu(t) { tab = t || tab; $('sideMenu').classList.add('open'); $('shade').classList.remove('hidden'); renderMenu(); }
  function closeMenu() { $('sideMenu').classList.remove('open'); $('shade').classList.add('hidden'); }
  $('menuBtn').innerHTML = ICON.menu; $('menuBtn').onclick = () => openMenu(); $('menuClose').onclick = closeMenu; $('shade').onclick = closeMenu;
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { tab = b.dataset.tab; renderMenu(); }; });
  function item(html, fn, off, label) { const d = document.createElement('div'); d.className = 'item'; d.innerHTML = '<button class="go">' + html + '</button>'; if (label) { const b = btn(label, null, off); b.className = 'act'; d.append(b); } d.firstChild.onclick = fn; return d; }
  function renderMenu() {
    document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); const B = $('menuBody'); B.innerHTML = '';
    if (tab === 'routes') {
      const l = S.routes.map(r => [pressure(r), r]).sort((a, b) => b[0] - a[0]); B.insertAdjacentHTML('beforeend', '<p class="note">' + (l.length ? 'Busiest first. The button adds one more vehicle.' : 'No routes yet. Close this and tap two cities.') + '</p>');
      for (const [f, r] of l.slice(0, 70)) { const c = vehCost(r), d = item('<i class="tag ' + r.mode + '"></i><span><b>' + esc(S.cities[r.a].name) + ' to ' + esc(S.cities[r.b].name) + '</b><small>' + r.v.length + ' x ' + cls(r).name + '</small></span>' + meter(f), () => { closeMenu(); flyTo(S.cities[r.a], 1.6); selectRoute(r); }, S.money < c, '+1 ' + cash(c)); d.lastChild.onclick = () => { if (addVehicle(r)) renderMenu(); }; B.append(d); }
      if (l.length > 70) B.insertAdjacentHTML('beforeend', '<p class="note">' + (l.length - 70) + ' quieter routes not shown.</p>');
    } else if (tab === 'airports') {
      const l = S.active.map(c => [c.queue.length / capOf(c), c]).sort((a, b) => b[0] - a[0]); B.insertAdjacentHTML('beforeend', '<p class="note">Fullest first. The button upgrades the airport.</p>');
      for (const [f, c] of l.slice(0, 70)) { const max = c.level >= MAX_LEVEL, d = item('<i class="tag ' + (c.port ? 'ship' : 'plane') + '"></i><span><b>' + esc(c.name) + '</b><small>Level ' + c.level + ', ' + c.queue.length + ' of ' + capOf(c) + '</small></span>' + meter(f), () => { closeMenu(); flyTo(c); S.selected = c.id; S.selectedRoute = null; renderSheet(); }, max || S.money < upgradeCost(c), max ? 'Max' : 'Up ' + cash(upgradeCost(c))); d.lastChild.onclick = () => { if (upgradeCity(c)) renderMenu(); }; B.append(d); }
    } else if (tab === 'stats') {
      const w = S.weeks.slice(-16), mx = Math.max(1, ...w.map(x => x[0] + x[1] + x[2] + x[3])), rows = [['Earned', cash(S.tot.earned)], ['Spent', cash(S.tot.spent)], ['Passengers flown', S.tot.pax.toLocaleString('en-US')], ['Mail delivered', S.tot.mail.toLocaleString('en-US')], ['Freight delivered', S.tot.freight.toLocaleString('en-US')], ['Airports', S.active.length + ' of ' + N.toLocaleString('en-US')], ['Countries', S.countries.size + ' of ' + COUNTRIES.length], ['Continents', S.conts.size + ' of 6'], ['Routes', S.routes.length], ['Vehicles', S.nv.toLocaleString('en-US')], ['Time played', clock(S.time)]];
      B.innerHTML = '<h4>Income by week</h4><div class="bars" role="img" aria-label="Income for the last ' + w.length + ' weeks">' + w.map(x => '<span>' + ['pax', 'mail', 'freight', 'bonus'].map((k, i) => '<i class="' + k + '" style="height:' + (x[i] / mx * 100).toFixed(1) + '%"></i>').reverse().join('') + '</span>').join('') + '</div><p class="note">Best week ' + cash(mx) + '</p><span class="chips"><span class="chip pax">Passengers</span><span class="chip mail">Mail</span><span class="chip freight">Freight</span><span class="chip bonus">Bonuses</span></span><dl>' + rows.map(r => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>';
    } else {
      B.innerHTML = '<p class="note">' + got.size + ' of ' + GOALS.length + ' reached.</p>' + GOALS.map(q => '<div class="goalrow ' + (got.has(q[0]) ? 'got' : '') + '"><i></i><span><b>' + q[1] + '</b><small>' + q[2] + '</small></span></div>').join('');
    }
    const f = $('menuActions'); f.innerHTML = ''; f.append(btn(muted ? 'Sound is off' : 'Sound is on', () => { muted = !muted; store.set('mute', muted); renderMenu(); }), btn('Save and leave', () => { save(); closeMenu(); home(); }));
  }

  // ---------- save ----------
  const SAVE = 'save2';
  function save() {
    if (!S || S.over || ['demo', 'stress'].includes(S.gameMode)) return;
    const flat = q => { const o = []; for (const it of q) o.push(it.k, it.dest, it.origin, Math.round(it.born)); return o; };
    store.set(SAVE, { v: 2, at: Date.now(), gm: S.gameMode, ch: S.challenge, money: S.money, del: S.delivered, time: S.time, week: S.week, mode: S.mode, nu: S.nextUnlock, ne: S.nextEvent, dl: S.deadline, canals: [...S.canals], tot: S.tot, weeks: S.weeks, rot: rot.map(x => +x.toFixed(1)), zoom,
      cities: S.active.map(c => [c.code, c.level, +c.overload.toFixed(1), flat(c.queue)]), routes: S.routes.map(r => [S.cities[r.a].code, S.cities[r.b].code, r.mode, r.level, r.geom.pts ? r.geom.pts.map(p => p.map(x => +x.toFixed(3))) : 0, r.v.map(v => [v.at === r.a ? 0 : 1, Math.round(v.d), v.go ? 1 : 0, +v.wait.toFixed(1), flat(v.cargo)])]) });
  }
  function load() {
    const d = store.get(SAVE, null); if (!d || d.v !== 2) return false;
    const un = q => { const o = []; for (let i = 0; i < q.length; i += 4) o.push({ k: q[i], dest: q[i + 1], origin: q[i + 2], born: q[i + 3] }); return o; };
    S = newState(d.gm, d.ch); S.cities.forEach(c => { c.active = false; }); Object.assign(S, { money: d.money, delivered: d.del, time: d.time, week: d.week, mode: d.mode, nextUnlock: d.nu, nextEvent: d.ne, deadline: d.dl, canals: new Set(d.canals), tot: d.tot, weeks: d.weeks });
    for (const [code, lv, ov, q] of d.cities) { const c = S.cities[CODE[code]]; if (!c) continue; c.active = true; c.level = lv; c.overload = ov; c.queue = un(q); }
    resetNet(); refreshActive(); applyCanals(S.canals);
    for (const [a, b, mode, lv, p, vs] of d.routes) { const A = S.cities[CODE[a]], B = S.cities[CODE[b]]; if (!A || !B) continue; const r = addRoute(A.id, B.id, mode, p ? geomLL(p) : airGeom(A, B, mode), lv); for (const [side, dd, go, wt, q] of vs) { r.v.push({ r, at: side ? r.b : r.a, to: side ? r.a : r.b, d: Math.min(dd, r.dist), seg: 0, go: !!go, wait: wt, cargo: un(q), x: 0, y: 0, z: 0 }); S.nv++; } }
    networkChanged(); rot[0] = d.rot[0]; rot[1] = d.rot[1]; zoom = d.zoom; return true;
  }
  function resetNet() { adj = null; netGen++; tables.clear(); stale = []; staleSet.clear(); floaters.length = 0; pulses.length = 0; reroute.length = 0; }
  setInterval(() => { if (running) save(); }, 12000); document.addEventListener('visibilitychange', () => { if (document.hidden && running) save(); }); addEventListener('pagehide', () => { if (running) save(); });

  // ---------- start, end ----------
  let running = false;
  const NAMES = { career: 'Career', expansion: 'Expansion', free: 'Free play', race: 'World race' };
  function show(id) { for (const k of ['startScreen', 'endScreen', 'stressScreen']) $(k).classList.toggle('hidden', k !== id); }
  function playUI(on) { for (const k of ['hud', 'sheet', 'zoombar']) $(k).classList.toggle('hidden', !on); if (!on) for (const k of ['alert', 'event', 'goal']) $(k).classList.add('hidden'); }
  function enter() { show(null); playUI(true); $('sheet').classList.remove('hidden'); setMode(S.mode); setSpeed(1); running = true; hideToast(); setView(); }
  function begin(mode, ch) {
    S = newState(mode, ch); resetNet(); refreshActive(); applyCanals(S.canals);
    const c = S.cities[ch ? CODE[ch.start[0]] : 0]; rot[0] = ch ? -c.lon : 50; rot[1] = ch ? -c.lat : -40; zoom = ch ? 1.7 : 1.45; fly = null; spinV = [0, 0]; enter();
    toast(ch ? ch.text : ({ career: 'Career: buy airports and grow outward from the hubs', expansion: 'Expansion: new airports join on their own every week', free: 'Free play: no game over, build whatever you want', race: 'World race: open a new country before the clock runs out' })[mode]);
  }
  const best = store.get('best', {});
  function record(k, v, less) { const o = best[k], better = o === undefined || (less ? v < o : v > o); if (better) { best[k] = v; store.set('best', best); } return better; }
  function finish(title, text, won) {
    S.over = true; running = false; store.del(SAVE); const key = S.challenge ? S.challenge.id : S.gameMode; let note = '';
    if (S.challenge) { if (won) note = record(key, Math.round(S.time), true) ? 'That is your fastest finish.' : 'Your fastest finish is ' + clock(best[key]) + '.'; } else note = record(key, Math.round(S.tot.earned)) ? 'That is your best run in this mode.' : 'Your best run earned ' + cash(best[key]) + '.';
    $('endTitle').textContent = title; $('endText').textContent = text; $('endNote').textContent = note; const st = [['Week', S.week], ['Earned', cash(S.tot.earned)], ['Delivered', S.delivered.toLocaleString('en-US')], ['Airports', S.active.length], ['Countries', S.countries.size], ['Vehicles', S.nv.toLocaleString('en-US')]];
    $('endStats').innerHTML = st.map(r => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join(''); $('event').classList.add('hidden'); $('alert').classList.add('hidden'); show('endScreen'); sfx(won ? 'win' : 'alarm');
  }
  function gameOver(why) { check(); finish('Network down', why, false); }
  function win() { check(); finish(S.challenge ? S.challenge.name + ' complete' : 'Every country served', S.challenge ? 'Finished in ' + clock(S.time) + '.' : 'All ' + COUNTRIES.length + ' countries are on your map.', true); }
  let lastPlay = null; const start = (m, c) => { lastPlay = [m, c]; begin(m, c); };
  $('againBtn').onclick = () => { if (lastPlay) begin(...lastPlay); else home(); }; $('homeBtn').onclick = home;
  function home() {
    running = false; closeMenu(); playUI(false); demo(); show('startScreen'); const d = store.get(SAVE, null), cb = $('continueBtn'); cb.classList.toggle('hidden', !d);
    if (d) cb.innerHTML = '<b>Continue</b><small>' + esc(d.ch ? d.ch.name : NAMES[d.gm]) + ', week ' + d.week + ', ' + cash(d.money) + '</small>';
    for (const k of ['career', 'expansion', 'free', 'race']) { const e = $('best-' + k); if (best[k]) e.textContent = 'Best run ' + cash(best[k]); }
    if (best.stress) $('best-stress').textContent = 'This phone held ' + best.stressA + ' airports and ' + best.stress.toLocaleString('en-US') + ' vehicles';
    const dc = dailyChallenge(), L = $('challenges'); L.innerHTML = ''; for (const c of [dc, ...CHALLENGES]) { const b = document.createElement('button'); b.className = 'ch' + (c.daily ? ' daily' : ''); b.innerHTML = '<b>' + esc(c.name) + '</b><small>' + esc(c.text) + '</small>' + (best[c.id] ? '<em>Done in ' + clock(best[c.id]) + '</em>' : ''); b.onclick = () => fresh('challenge', c); L.append(b); }
  }
  let armed = null;
  function fresh(m, c) { // starting over replaces a saved run, so ask once
    if (store.get(SAVE, null) && !armed) { armed = [m, c]; $('confirmBox').classList.remove('hidden'); return; } armed = null; $('confirmBox').classList.add('hidden'); start(m, c);
  }
  $('confirmYes').onclick = () => { const a = armed; if (a) fresh(a[0], a[1]); }; $('confirmNo').onclick = () => { armed = null; $('confirmBox').classList.add('hidden'); };
  for (const k of ['career', 'expansion', 'free', 'race']) $('go-' + k).onclick = () => fresh(k);
  $('continueBtn').onclick = () => { if (load()) { lastPlay = [S.gameMode, S.challenge]; enter(); toast('Welcome back'); } }; $('go-stress').onclick = () => startStress();

  // ---------- title screen network and stress test share one builder ----------
  const order = CITY_DATA.map((c, i) => i).sort((a, b) => TIER[a] - TIER[b] || CITY_DATA[b][5] - CITY_DATA[a][5]);
  function growNet(nAir) {
    let k = 0; const hubs = S.hubList = S.hubList || [];
    while (k < nAir && S.nextIdx < N) {
      const c = S.cities[order[S.nextIdx++]]; k++; c.active = true; c.level = 8;
      const near = (S.built || []).map(o => [dot(o.p, c.p), o]).sort((a, b) => b[0] - a[0]).slice(0, 2); for (const [, o] of near) mkRoute(o, c);
      if (!c.tier && hubs.length) { const o = hubs[Math.floor(Math.random() * hubs.length)]; if (!near.some(x => x[1] === o)) mkRoute(o, c); } if (!c.tier) hubs.push(c); (S.built = S.built || []).push(c);
    }
    refreshActive();
  }
  function mkRoute(a, b) { const m = Math.random() < 0.3 ? 'cargo' : 'plane'; addRoute(a.id, b.id, m, airGeom(a, b, m), 1 + Math.floor(Math.random() * 6)); }
  function growFleet(n) { for (let i = 0; i < n; i++) { const r = S.routes[(S.fi = (S.fi || 0) + 1) % S.routes.length], f = Math.random() < 0.5; r.v.push({ r, at: f ? r.a : r.b, to: f ? r.b : r.a, d: Math.random() * r.dist, seg: 0, go: true, wait: 0, cargo: [], x: 0, y: 0, z: 0 }); S.nv++; } }
  function demo() { S = newState('demo'); S.nextIdx = 0; resetNet(); growNet(64); growFleet(110); networkChanged(); S.open = []; for (const c of S.active) c.level = 10; rot[1] = -24; zoom = W > 700 ? 1.05 : 1.08; fly = null; spinV = [0, 0]; setView(); }
  let stress = null; const TARGET = 30;
  function startStress() {
    S = newState('stress'); S.nextIdx = 0; resetNet(); growNet(40); growFleet(60); networkChanged(); show('stressScreen'); playUI(false); rot[1] = -25; zoom = 1.3; setView();
    stress = { t: performance.now(), n: 0, ft: [], fps: 60, ok: [S.active.length, S.nv], low: 0, done: false }; $('stressDone').classList.add('hidden'); $('stressLive').classList.remove('hidden'); running = false;
  }
  // the third of a second after each growth spurt is not counted
  function stressTick(now, ms) {
    const s = stress; if (s.done) return; if (now - s.t > 350) s.ft.push(ms); if (now - s.t < 1000) return; if (!s.ft.length) return;
    const avg = s.ft.reduce((x, y) => x + y, 0) / s.ft.length; s.fps = Math.min(120, 1000 / avg); s.ft = []; s.t = now;
    txt('stAir', S.active.length.toLocaleString('en-US')); txt('stVeh', S.nv.toLocaleString('en-US')); txt('stFps', String(Math.round(s.fps))); $('stFill').style.transform = 'scaleX(' + Math.min(1, s.fps / 60) + ')'; $('stFill').style.background = s.fps > 45 ? COL.ok : s.fps > TARGET ? COL.warn : COL.danger;
    if (s.fps >= TARGET) { s.low = 0; s.ok = [S.active.length, S.nv]; } else if (++s.low >= 2 && softer()) { s.low = 0; return; } else if (s.low >= 4) return stressEnd(false); else return;
    if (S.nv >= 60000) return stressEnd(true); if (S.nextIdx < N) growNet(60); growFleet(Math.max(120, Math.round(S.nv * 0.22))); networkChanged();
  }
  function stressEnd(max) {
    stress.done = true; const [a, v] = stress.ok; if (record('stress', v)) { best.stressA = a; store.set('best', best); }
    $('stressLive').classList.add('hidden'); $('stressDone').classList.remove('hidden'); $('stResult').textContent = a.toLocaleString('en-US') + ' airports and ' + v.toLocaleString('en-US') + ' vehicles'; $('stNote').textContent = (max ? 'The test ran out of vehicles before this phone ran out of breath.' : 'That is the most this phone carried at ' + TARGET + ' frames a second or better, with every load still being routed.') + ' Best here: ' + best.stress.toLocaleString('en-US') + ' vehicles.';
  }
  $('stAgain').onclick = startStress; $('stHome').onclick = () => { stress = null; home(); }; $('stStop').onclick = () => { stress = null; home(); };

  // ---------- loop ----------
  let last = performance.now(), menuAt = 0, goalAt = 0; const perf = { sim: 0, draw: 0 };
  function frame() {
    const now = performance.now(), ms = now - last, dt = Math.min(0.1, ms / 1000); last = now; const t0 = performance.now();
    if (running && S.speed > 0) for (let i = 0; i < S.speed; i++) step(dt); else if (S.gameMode === 'demo' || (S.gameMode === 'stress' && stress && !stress.done)) step(dt);
    refreshTables(3); if (reroute.length) rerouteOne(); const t1 = performance.now();
    camera(now, dt); draw(now); const t2 = performance.now(); perf.sim += (t1 - t0 - perf.sim) * 0.05; perf.draw += (t2 - t1 - perf.draw) * 0.05;
    if (running) { hud(); alertBar(); if (now - sheetAt > 900 && !pressing && (S.selected !== null || S.selectedRoute || S.pending)) renderSheet(); if ($('sideMenu').classList.contains('open') && now - menuAt > 3000) { menuAt = now; } if (now - goalAt > 1500) { goalAt = now; check(); } }
    if (S.gameMode === 'stress' && stress) stressTick(now, ms); else watch(now);
    requestAnimationFrame(frame);
  }
  // GREEN PHONE EDIT: hook used for automated testing
  window.SKYFREIGHT = { get state() { return S; }, perf, rot, seaPath, CANALS, buyCanal, applyCanals, begin, proposeRoute, confirmRoute, buyCity, upgradeCity, addVehicle, upgradeRoute, cityPrice, vehCost, upCost, upgradeCost, capOf, pressure, step, hop, save, load, EVENTS, showEvent, CHALLENGES, dailyChallenge, startStress, growNet, growFleet, refreshTables, selectRoute, removeRoute, gameOver, get stress() { return stress; }, get shown() { return shown; }, xy: c => [px(c.p), py(c.p)], flyTo, setZoom: z => { zoom = z; setView(); }, home, CODE, get running() { return running; } };
  playUI(false); demo(); resize(); addEventListener('resize', resize); home(); requestAnimationFrame(frame);
  if (document.fonts && document.fonts.load) Promise.all(['600 12px Barlow', '500 10px Barlow', '700 13px Barlow'].map(f => document.fonts.load(f))).then(() => { widths.clear(); tags.clear(); }).catch(() => {});
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  get('lib/countries-110m.json').then(t => { lite = prep(t); dirtyMap = true; return get('lib/countries-50m.json'); }).then(t => new Promise(r => setTimeout(() => { fine = prep(t); r(); }, 30))).then(() => new Promise(r => setTimeout(() => {
    // GREEN PHONE EDIT: ships chart their courses on the same coastline you see
    SEA.buildSea(fine.land); SEA.dockPorts(); if (S.gameMode === 'demo') applyCanals(new Set()); else applyCanals(S.canals);
    for (const i in PORT_FIX) { const c = S.cities[i]; [c.lon, c.lat] = PORT_FIX[i]; c.p = vec(c.lon, c.lat); }
    for (const r of S.routes) if (isAir(r.mode)) { const o = r.dist; r.geom = airGeom(S.cities[r.a], S.cities[r.b], r.mode); r.dist = r.geom.dist; for (const v of r.v) { v.d *= r.dist / o; v.seg = 0; } }
    dirtyMap = dirtyRoutes = true; document.body.classList.add('ready'); r();
  }, 30))).catch(e => { console.warn(e); toast('Map outlines did not load, but the game still works'); });
})();
