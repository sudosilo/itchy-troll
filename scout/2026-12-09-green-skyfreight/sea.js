// GREEN PHONE EDIT: sea routing, canals and lakes, split out of the page so the game code stays readable
window.SEA = (function () {
  // ---------- sea routing ----------
  // GREEN PHONE EDIT: v3 sea routing. A fine 0.25 degree raster with a land safety margin decides what is water,
  // ships path on a 0.5 degree grid that only uses cells with no land in them, and every straight leg is checked
  // against the fine raster, so no leg can cross land. Canals and straits are carved open on purpose.
  const FW = 1440, FH = 720;          // fine raster, 0.25 degree pixels
  const GW = FW, GH = FH;             // ships route on the fine raster itself
  let fine = null, sea = null, raw = null;
  const COS = new Float64Array(GH), SINH2 = new Float64Array(GW + 1);
  for (let j = 0; j < GH; j++) COS[j] = Math.cos((90 - (j + 0.5) / 4) * Math.PI / 180);
  for (let i = 0; i <= GW; i++) SINH2[i] = Math.sin(i / 4 * Math.PI / 360) ** 2;
  // free straits and rivers, always open
  const PASSAGES = [
    [[-9, 35.9], [-5.6, 35.95], [-2, 36.3]],                                  // Gibraltar
    [[33.4, 28.2], [34.5, 27], [39, 20], [43.3, 12.6], [44.5, 12], [46, 12]], // Red Sea and Bab el Mandeb
    [[24.2, 39.0], [25.5, 39.7], [26.1, 40.02], [26.4, 40.15], [26.7, 40.4], [27.5, 40.7], [28.9, 41], [29.1, 41.2], [29.3, 41.6], [29.7, 42], [30.6, 42.6]], // Dardanelles and Bosphorus
    [[96, 7], [98.5, 5.5], [100.5, 3.2], [102.5, 1.6], [103.6, 1.15], [104.4, 1.25], [105.5, 1.6]], // Malacca and Singapore
    [[-6, 49.8], [-1, 50.3], [1.4, 50.9], [2.4, 51.4], [3.5, 52.3]],         // English Channel
    [[-125, 48.4], [-123.5, 48.25], [-123.1, 48.6], [-123.4, 49.1]],        // Juan de Fuca to Vancouver
    [[-58.3, -34.55], [-57.5, -34.9], [-56.5, -35.1], [-55, -35.3], [-54, -35.6]], // Rio de la Plata
    [[-150.1, 61.1], [-151, 60.6], [-151.7, 60.1], [-152.2, 59.4], [-152, 58.6], [-151.5, 58]], // Cook Inlet
    [[8.0, 54.0], [8.9, 53.9], [9.5, 53.7], [9.99, 53.55]],                // Elbe to Hamburg
    [[3.4, 51.6], [4.0, 51.3], [4.4, 51.22]],                                // Scheldt to Antwerp
    [[10.5, 57.7], [11.5, 57.0], [12.3, 56.2], [12.7, 55.7], [12.9, 55.3], [13.5, 55.0], [14.5, 55.2]], // Kattegat and Oresund to the Baltic
    [[-73.55, 45.5], [-72.5, 46.2], [-71.2, 46.8], [-70.2, 47.4], [-69, 48.3], [-67.5, 49.0], [-66, 49.3], [-64.5, 49.2], [-63, 48.7], [-61.5, 48.0]], // St. Lawrence River to Montreal
    [[-84.9, 46.7], [-84.4, 46.3], [-84.0, 46.0], [-83.7, 45.9]],           // St. Marys River, Superior to Huron
    [[-84.0, 45.85], [-84.7, 45.85], [-85.3, 45.6]],                         // Straits of Mackinac, Huron to Michigan
    [[-82.3, 43.4], [-82.45, 42.9], [-82.6, 42.6], [-83.05, 42.33], [-83.15, 42.0], [-82.6, 41.8]], // St. Clair and Detroit Rivers
    [[-122.4, 37.8], [-122.0, 38.05], [-121.5, 38.58]],                      // Bay to Sacramento area
    [[-75.8, 36.95], [-76.1, 37.4], [-76.3, 38.0], [-76.4, 38.6], [-76.45, 39.2]], // Chesapeake Bay to Baltimore
    [[57.5, 25.0], [56.6, 26.3], [55.5, 26.6], [53, 27.2], [50.8, 28.3], [49.3, 29.2], [48.2, 29.45]], // Hormuz and the Persian Gulf
    [[-134.5, 58.25], [-134.9, 58.1], [-134.8, 57.4], [-134.6, 56.6], [-134.4, 55.9], [-134.6, 55.2]], // Chatham Strait to Juneau
    [[123.95, 10.25], [124.0, 9.95], [123.7, 9.45], [123.4, 8.95], [122.4, 8.75], [120.5, 8.5]], // Cebu to the Sulu Sea
    [[131.9, 43.05], [131.9, 42.6], [132.3, 41.9]], // Peter the Great Gulf to Vladivostok
    [[126.5, 32.8], [128.2, 33.9], [129.4, 34.9], [130.6, 36.0]], // Korea Strait
    [[144.9, -38.0], [144.7, -38.3], [144.5, -38.9]], // Port Phillip to Melbourne
    [[-90.0, 29.9], [-89.5, 29.5], [-89.2, 29.1], [-88.8, 28.5]], // Mississippi mouth to New Orleans
    [[135.35, 34.5], [135.0, 34.2], [134.9, 33.7], [135.0, 32.9]], // Kii Channel to Osaka
    [[10.2, 38.1], [11.2, 37.5], [12.2, 36.6], [13.5, 35.8]], // Strait of Sicily
    [[22.3, 35.9], [23.2, 36.1], [24.0, 36.8], [24.6, 37.3], [25.0, 38.0], [24.7, 38.6], [24.2, 39.0]] // Aegean
  ];
  // GREEN PHONE EDIT: canals you buy. Each one opens a shortcut between seas.
  const CANALS = [
    { id: 'panama', name: 'Panama Canal', price: 1200, at: [-79.7, 9.15],
      line: [[-80.2, 9.6], [-79.9, 9.2], [-79.6, 8.9], [-79.5, 8.3], [-79.4, 7.5]],
      blurb: 'Links the Atlantic and the Pacific. Skips the long trip around South America.' },
    { id: 'suez', name: 'Suez Canal', price: 1200, at: [32.45, 30.6],
      line: [[32.3, 31.6], [32.55, 30.2], [32.6, 29.8], [33.4, 28.2]],
      blurb: 'Links the Mediterranean and the Red Sea. Skips the long trip around Africa.' },
    { id: 'kiel', name: 'Kiel Canal', price: 600, at: [9.6, 54.15],
      line: [[8.9, 53.9], [9.15, 53.9], [9.7, 54.2], [10.15, 54.35], [10.6, 54.6]],
      blurb: 'Cuts across Denmark\'s neck between the North Sea and the Baltic.' },
    { id: 'seaway', name: 'St. Lawrence Seaway', price: 900, at: [-75.2, 44.85],
      line: [[-77.0, 43.7], [-76.3, 44.15], [-75.5, 44.7], [-74.7, 45.0], [-73.55, 45.5]],
      blurb: 'Locks from Montreal up to Lake Ontario. Opens the Great Lakes to the ocean.' },
    { id: 'welland', name: 'Welland Canal', price: 500, at: [-79.2, 43.05],
      line: [[-79.3, 42.85], [-79.22, 43.0], [-79.25, 43.35]],
      blurb: 'Climbs around Niagara Falls between Lake Erie and Lake Ontario.' }
  ];
  const LAKES = [
    [[-92.1, 46.7], [-91.0, 47.0], [-89.6, 47.6], [-89.0, 48.0], [-88.2, 48.9], [-87.0, 48.8], [-86.0, 48.7], [-85.0, 47.9],
     [-84.8, 47.0], [-84.5, 46.5], [-85.5, 46.7], [-86.6, 46.45], [-87.6, 46.5], [-88.4, 47.3], [-89.6, 46.8], [-90.8, 46.6]], // Superior
    [[-87.6, 41.7], [-86.8, 41.8], [-86.3, 42.4], [-86.2, 43.3], [-86.5, 44.0], [-86.0, 44.8], [-85.4, 45.2], [-84.8, 45.8],
     [-85.6, 45.9], [-86.5, 45.8], [-87.3, 45.2], [-87.7, 44.6], [-87.6, 43.6], [-87.9, 43.0], [-87.8, 42.4]], // Michigan
    [[-84.6, 45.9], [-84.0, 46.0], [-83.0, 45.9], [-81.7, 45.9], [-80.6, 45.9], [-80.0, 45.3], [-80.3, 44.6], [-81.3, 44.9],
     [-81.7, 44.2], [-81.7, 43.6], [-82.4, 43.0], [-82.6, 43.6], [-83.4, 43.9], [-83.3, 44.3], [-83.4, 45.1], [-84.4, 45.6]], // Huron
    [[-83.4, 41.7], [-82.7, 41.45], [-81.7, 41.45], [-80.5, 41.95], [-79.8, 42.25], [-79.0, 42.7], [-78.85, 42.95], [-79.3, 42.95],
     [-80.4, 42.6], [-81.3, 42.65], [-82.0, 42.25], [-83.1, 42.05]], // Erie
    [[-79.8, 43.3], [-79.4, 43.65], [-78.7, 43.9], [-77.5, 44.0], [-76.4, 44.2], [-76.2, 43.6], [-77.2, 43.3], [-78.5, 43.35], [-79.2, 43.2]] // Ontario
  ];
  // d3 wants small polygons wound one way; flip any ring that would cover the whole globe
  const LAKE_FEATURE = { type: 'MultiPolygon', coordinates: LAKES.map(ring => {
    const r = [...ring, ring[0]];
    return d3.geoArea({ type: 'Polygon', coordinates: [r] }) > 2 * Math.PI ? [r.slice().reverse()] : [r];
  }) };
  let baseFine = null, baseRaw = null;
  const fIdx = (lon, lat) => {
    const i = ((Math.floor((lon + 180) * 4) % FW) + FW) % FW;
    const j = Math.max(0, Math.min(FH - 1, Math.floor((90 - lat) * 4)));
    return j * FW + i;
  };
  function cellOf(lon, lat) {
    return fIdx(lon, lat);
  }
  function cellCenter(c) { return [(c % GW) / 4 - 180 + 0.125, 90 - Math.floor(c / GW) / 4 - 0.125]; }
  function eachLinePoint(lines, fn) {
    for (const line of lines) for (let k = 0; k < line.length - 1; k++) {
      const f = d3.geoInterpolate(line[k], line[k + 1]);
      const n = Math.max(4, Math.ceil(d3.geoDistance(line[k], line[k + 1]) * 6371 / 5));
      for (let t = 0; t <= n; t++) fn(f(t / n));
    }
  }
  function carve(lines, fa, ra) {
    eachLinePoint(lines, q => { for (const [dx, dy] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) { const k = fIdx(q[0] + dx, q[1] + dy); fa[k] = 1; ra[k] = 1; } });
  }
  function buildSea(landShape) {
    const off = document.createElement('canvas'); off.width = FW; off.height = FH;
    const o = off.getContext('2d');
    const eq = d3.geoEquirectangular().scale(FW / (2 * Math.PI)).translate([FW / 2, FH / 2]);
    o.fillStyle = '#000'; o.beginPath(); d3.geoPath(eq, o)(landShape); o.fill();
    const px = o.getImageData(0, 0, FW, FH).data;
    // the Great Lakes, drawn separately so the coastline safety margin does not shrink them away
    o.clearRect(0, 0, FW, FH); o.beginPath(); d3.geoPath(eq, o)(LAKE_FEATURE); o.fill();
    const lk = o.getImageData(0, 0, FW, FH).data;
    const rw = new Uint8Array(FW * FH);
    for (let k = 0; k < FW * FH; k++) rw[k] = px[k * 4 + 3] > 0 ? 0 : 1; // any land coverage counts as land
    // grow land by one pixel as a safety margin
    const fn = new Uint8Array(FW * FH);
    for (let j = 0; j < FH; j++) {
      const lat = 90 - (j + 0.5) / 4;
      for (let i = 0; i < FW; i++) {
        let w = rw[j * FW + i] && lat < 72 && lat > -62;
        for (let dj = -1; dj <= 1 && w; dj++) for (let di = -1; di <= 1 && w; di++) {
          const nj = j + dj; if (nj < 0 || nj >= FH) continue;
          if (!rw[nj * FW + ((i + di + FW) % FW)]) w = false;
        }
        fn[j * FW + i] = w ? 1 : 0;
      }
    }
    for (let k = 0; k < FW * FH; k++) if (lk[k * 4 + 3] >= 250) { fn[k] = 1; rw[k] = 1; } // only pixels fully inside a lake
    carve(PASSAGES, fn, rw);
    baseFine = fn; baseRaw = rw;
    applyCanals(new Set());
  }
  // rebuild the sailable water with whichever canals are owned
  function applyCanals(owned) {
    if (!baseFine) return;
    fine = baseFine.slice(); raw = baseRaw.slice();
    carve(CANALS.filter(c => owned.has(c.id)).map(c => c.line), fine, raw);
    sea = fine;
    // keep only water connected to the ocean or to the Great Lakes
    const seen = new Uint8Array(GW * GH);
    const stack = [cellOf(-20, -40), cellOf(-88, 47.6), cellOf(-87, 43.5), cellOf(-77.5, 43.7)].filter(c => sea[c]);
    for (const c of stack) seen[c] = 1;
    while (stack.length) {
      const c = stack.pop(), i = c % GW, j = Math.floor(c / GW);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nj = j + dj; if (nj < 0 || nj >= GH) continue;
        const n = nj * GW + ((i + di + GW) % GW);
        if (sea[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
      }
    }
    for (let c = 0; c < sea.length; c++) if (!seen[c]) sea[c] = 0;
  }
  // GREEN PHONE EDIT: each port docks on the water's edge of the map, so the harbor hop never crosses land
  const PORT_FIX = {};
  function dockPorts() {
    CITY_DATA.forEach((c, i) => {
      if (!c[3]) return;
      // prefer a dock with the coastline safety margin if one is close, otherwise the nearest real water
      const wf = nearestWater(c[2], c[1], k => fine[k] === 1);
      const near = wf >= 0 && d3.geoDistance(cellCenter(wf), [c[2], c[1]]) < 0.006;
      const w = near ? wf : nearestWater(c[2], c[1], k => raw[k] === 1);
      if (w >= 0 && !raw[fIdx(c[2], c[1])]) PORT_FIX[i] = cellCenter(w);
    });
  }
  function nearestWater(lon, lat, ok) {
    ok = ok || (c => sea[c]);
    const c0 = cellOf(lon, lat);
    if (ok(c0)) return c0;
    const i0 = c0 % GW, j0 = Math.floor(c0 / GW);
    let best = -1, bd = 1e9;
    for (let dj = -32; dj <= 32; dj++) for (let di = -32; di <= 32; di++) {
      const j = j0 + dj; if (j < 0 || j >= GH) continue;
      const c = j * GW + ((i0 + di + GW) % GW);
      if (ok(c) && di * di + dj * dj < bd) { bd = di * di + dj * dj; best = c; }
    }
    return best;
  }
  // a leg is clear only if every point along it sits on fine water
  function losClear(p, q, ok) {
    ok = ok || (c => fine[c]);
    const d = d3.geoDistance(p, q) * 6371;
    const n = Math.max(2, Math.ceil(d / 3));
    const f = d3.geoInterpolate(p, q);
    for (let k = 1; k < n; k++) { const m = f(k / n); if (!ok(fIdx(m[0], m[1]))) return false; }
    return true;
  }
  function seaPath(a, b) {
    if (!sea) return null;
    // near each port, ships may use any real water (no safety margin) so they can leave the harbor without crossing land
    const nearPort = c => { const q = cellCenter(c);
      return d3.geoDistance(q, [a.lon, a.lat]) < 0.06 || d3.geoDistance(q, [b.lon, b.lat]) < 0.06; };
    const ok = c => sea[c] === 1 || (raw[c] === 1 && nearPort(c));
    const s0 = nearestWater(a.lon, a.lat, ok), g = nearestWater(b.lon, b.lat, ok);
    if (s0 < 0 || g < 0) return null;
    const goal = cellCenter(g);
    const N = GW * GH;
    const gScore = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const hf = [], hc = [];
    const push = (c, f) => { hf.push(f); hc.push(c); let i = hf.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break;
        [hf[p], hf[i]] = [hf[i], hf[p]]; [hc[p], hc[i]] = [hc[i], hc[p]]; i = p; } };
    const pop = () => { const top = hc[0]; const lf = hf.pop(), lc = hc.pop();
      if (hf.length) { hf[0] = lf; hc[0] = lc; let i = 0;
        for (;;) { const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < hf.length && hf[l] < hf[m]) m = l;
          if (r < hf.length && hf[r] < hf[m]) m = r;
          if (m === i) break;
          [hf[m], hf[i]] = [hf[i], hf[m]]; [hc[m], hc[i]] = [hc[i], hc[m]]; i = m; } }
      return top; };
    // GREEN PHONE EDIT: straight line estimate from lookup tables, much faster than full trig per cell
    const gi = g % GW, gj = Math.floor(g / GW), cg = COS[gj];
    const h = c => { const dl = SINH2[Math.abs(c % GW - gi)], j = Math.floor(c / GW), dp = SINH2[Math.abs(j - gj)];
      return 12742 * Math.asin(Math.min(1, Math.sqrt(dp + COS[j] * cg * dl))); };
    gScore[s0] = 0; push(s0, h(s0));
    let found = false;
    while (hf.length) {
      const c = pop();
      if (closed[c]) continue; closed[c] = 1;
      if (c === g) { found = true; break; }
      const i = c % GW, j = Math.floor(c / GW);
      const coslat = Math.max(0.15, Math.cos((90 - (j + 0.5) / 4) * Math.PI / 180));
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const nj = j + dj; if (nj < 0 || nj >= GH) continue;
        const ni = (i + di + GW) % GW, n = nj * GW + ni;
        if (!ok(n) || closed[n]) continue;
        if (di && dj && (!ok(j * GW + ni) || !ok(nj * GW + i))) continue; // no corner cutting
        const ng = gScore[c] + 27.8 * Math.hypot(di * coslat, dj);
        if (ng < gScore[n]) { gScore[n] = ng; came[n] = c; push(n, ng + h(n)); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let c = g; c !== -1; c = came[c]) cells.push(cellCenter(c));
    cells.reverse();
    // GREEN PHONE EDIT: string pull with doubling then halving steps, every kept leg is still checked against land
    const smooth = [cells[0]];
    let k = 0;
    while (k < cells.length - 1) {
      let good = k + 1, stepN = 2;
      while (k + stepN < cells.length && losClear(cells[k], cells[k + stepN], ok)) { good = k + stepN; stepN *= 2; }
      let hi = Math.min(cells.length - 1, k + stepN);
      while (hi - good > 1) { const m = (hi + good) >> 1; if (losClear(cells[k], cells[m], ok)) good = m; else hi = m; }
      if (hi === cells.length - 1 && hi !== good && losClear(cells[k], cells[hi], ok)) good = hi;
      smooth.push(cells[good]); k = good;
    }
    return [[a.lon, a.lat], ...smooth, [b.lon, b.lat]];
  }

  return { PASSAGES, CANALS, LAKE_FEATURE, PORT_FIX, buildSea, applyCanals, dockPorts, seaPath, get ready() { return !!sea; }, get raw() { return raw; }, get sea() { return sea; } };
})();
