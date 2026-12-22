/* PAJAMASTAN AVIONICS // lab.js  ORANGE PHONE EDIT v2
   The original 2D lattice Boltzmann tunnel and the RC plane check, all controls kept. */
(() => {
  // ---------- Lattice Boltzmann D2Q9 ----------
  const NX = 240, NY = 100, N = NX * NY;
  let u0 = 0.09, nu = 0.02, omega = 1 / (3 * nu + 0.5);
  const f = {};
  const names = ['n0','nE','nW','nN','nS','nNE','nNW','nSE','nSW'];
  names.forEach(k => f[k] = new Float32Array(N));
  const rho = new Float32Array(N), ux = new Float32Array(N), uy = new Float32Array(N), curl = new Float32Array(N);
  const solid = new Uint8Array(N);      // shape cells (force measured)
  const drawn = new Uint8Array(N);      // user drawing
  const four9 = 4/9, one9 = 1/9, one36 = 1/36;
  const idx = (x, y) => x + y * NX;

  function setEq(i, vx, vy, r) {
    const ux3 = 3*vx, uy3 = 3*vy, ux2 = vx*vx, uy2 = vy*vy, uxuy2 = 2*vx*vy, u2 = ux2+uy2, u215 = 1.5*u2;
    f.n0[i]  = four9*r*(1 - u215);
    f.nE[i]  = one9*r*(1 + ux3 + 4.5*ux2 - u215);
    f.nW[i]  = one9*r*(1 - ux3 + 4.5*ux2 - u215);
    f.nN[i]  = one9*r*(1 + uy3 + 4.5*uy2 - u215);
    f.nS[i]  = one9*r*(1 - uy3 + 4.5*uy2 - u215);
    f.nNE[i] = one36*r*(1 + ux3 + uy3 + 4.5*(u2+uxuy2) - u215);
    f.nSE[i] = one36*r*(1 + ux3 - uy3 + 4.5*(u2-uxuy2) - u215);
    f.nNW[i] = one36*r*(1 - ux3 + uy3 + 4.5*(u2-uxuy2) - u215);
    f.nSW[i] = one36*r*(1 - ux3 - uy3 + 4.5*(u2+uxuy2) - u215);
    rho[i] = r; ux[i] = vx; uy[i] = vy;
  }
  function initFluid() { for (let i = 0; i < N; i++) setEq(i, u0, 0, 1); }

  function collide() {
    const {n0,nE,nW,nN,nS,nNE,nNW,nSE,nSW} = f;
    for (let y = 1; y < NY-1; y++) for (let x = 1; x < NX-1; x++) {
      const i = x + y*NX;
      const r = n0[i]+nE[i]+nW[i]+nN[i]+nS[i]+nNE[i]+nNW[i]+nSE[i]+nSW[i];
      rho[i] = r;
      const vx = (nE[i]+nNE[i]+nSE[i]-nW[i]-nNW[i]-nSW[i]) / r;
      const vy = (nN[i]+nNE[i]+nNW[i]-nS[i]-nSE[i]-nSW[i]) / r;
      ux[i] = vx; uy[i] = vy;
      const r9 = one9*r, r36 = one36*r;
      const ux3 = 3*vx, uy3 = 3*vy, ux2 = vx*vx, uy2 = vy*vy, uxuy2 = 2*vx*vy, u2 = ux2+uy2, u215 = 1.5*u2;
      n0[i]  += omega*(four9*r*(1-u215) - n0[i]);
      nE[i]  += omega*(r9*(1+ux3+4.5*ux2-u215) - nE[i]);
      nW[i]  += omega*(r9*(1-ux3+4.5*ux2-u215) - nW[i]);
      nN[i]  += omega*(r9*(1+uy3+4.5*uy2-u215) - nN[i]);
      nS[i]  += omega*(r9*(1-uy3+4.5*uy2-u215) - nS[i]);
      nNE[i] += omega*(r36*(1+ux3+uy3+4.5*(u2+uxuy2)-u215) - nNE[i]);
      nSE[i] += omega*(r36*(1+ux3-uy3+4.5*(u2-uxuy2)-u215) - nSE[i]);
      nNW[i] += omega*(r36*(1-ux3+uy3+4.5*(u2-uxuy2)-u215) - nNW[i]);
      nSW[i] += omega*(r36*(1-ux3-uy3+4.5*(u2+uxuy2)-u215) - nSW[i]);
    }
    // inlet and far field: fixed free stream; outlet: copy neighbor
    for (let y = 0; y < NY; y++) {
      setEq(idx(0,y), u0, 0, 1);
      const o = idx(NX-1,y), p = idx(NX-2,y);
      for (const k of names) f[k][o] = f[k][p];
    }
    for (let x = 0; x < NX; x++) { setEq(idx(x,0), u0, 0, 1); setEq(idx(x,NY-1), u0, 0, 1); }
  }

  let Fx = 0, Fy = 0;
  function stream() {
    const {nE,nW,nN,nS,nNE,nNW,nSE,nSW} = f;
    for (let y = NY-2; y > 0; y--) for (let x = 1; x < NX-1; x++) {        // north-moving
      nN[x+y*NX] = nN[x+(y-1)*NX];
      nNW[x+y*NX] = nNW[x+1+(y-1)*NX];
    }
    for (let y = NY-2; y > 0; y--) for (let x = NX-2; x > 0; x--) {
      nE[x+y*NX] = nE[x-1+y*NX];
      nNE[x+y*NX] = nNE[x-1+(y-1)*NX];
    }
    for (let y = 1; y < NY-1; y++) for (let x = NX-2; x > 0; x--) {
      nS[x+y*NX] = nS[x+(y+1)*NX];
      nSE[x+y*NX] = nSE[x-1+(y+1)*NX];
    }
    for (let y = 1; y < NY-1; y++) for (let x = 1; x < NX-1; x++) {
      nW[x+y*NX] = nW[x+1+y*NX];
      nSW[x+y*NX] = nSW[x+1+(y+1)*NX];
    }
    // bounce back off solids, and measure momentum handed to the solid
    let fx = 0, fy = 0;
    for (let y = 1; y < NY-1; y++) for (let x = 1; x < NX-1; x++) {
      const i = x + y*NX;
      if (!solid[i]) continue;
      // count only links that came from open air
      const e  = solid[i-1] ? 0 : nE[i],  w  = solid[i+1] ? 0 : nW[i];
      const nn = solid[i-NX] ? 0 : nN[i], ss = solid[i+NX] ? 0 : nS[i];
      const ne = solid[i-NX-1] ? 0 : nNE[i], nw = solid[i-NX+1] ? 0 : nNW[i];
      const se = solid[i+NX-1] ? 0 : nSE[i], sw = solid[i+NX+1] ? 0 : nSW[i];
      fx += 2*(e - w + ne + se - nw - sw);
      fy += 2*(nn - ss + ne + nw - se - sw);
      nE[i+1] = nW[i];  nW[i-1] = nE[i];
      nN[i+NX] = nS[i]; nS[i-NX] = nN[i];
      nNE[i+NX+1] = nSW[i]; nNW[i+NX-1] = nSE[i];
      nSE[i-NX+1] = nNW[i]; nSW[i-NX-1] = nNE[i];
    }
    Fx = fx; Fy = fy;
  }

  function computeCurl() {
    for (let y = 1; y < NY-1; y++) for (let x = 1; x < NX-1; x++) {
      const i = x + y*NX;
      curl[i] = uy[i+1] - uy[i-1] - ux[i+NX] + ux[i-NX];
    }
  }

  // ---------- Geometry ----------
  const el = id => document.getElementById(id);
  let shape = 'naca', refLen = 60;

  function nacaPoly(m, p, t, chord) {
    const pts = [], up = [], lo = [], K = 80;
    for (let k = 0; k <= K; k++) {
      const b = Math.PI * k / K, xc = (1 - Math.cos(b)) / 2;
      const yt = 5*t*(0.2969*Math.sqrt(xc) - 0.126*xc - 0.3516*xc*xc + 0.2843*xc*xc*xc - 0.1036*xc*xc*xc*xc);
      let yc = 0, dy = 0;
      if (m > 0 && p > 0) {
        if (xc < p) { yc = m/(p*p)*(2*p*xc - xc*xc); dy = 2*m/(p*p)*(p - xc); }
        else { yc = m/((1-p)*(1-p))*((1-2*p) + 2*p*xc - xc*xc); dy = 2*m/((1-p)*(1-p))*(p - xc); }
      }
      const th = Math.atan(dy);
      up.push([(xc - yt*Math.sin(th))*chord, (yc + yt*Math.cos(th))*chord]);
      lo.push([(xc + yt*Math.sin(th))*chord, (yc - yt*Math.cos(th))*chord]);
    }
    for (const q of up) pts.push(q);
    for (let k = lo.length-1; k >= 0; k--) pts.push(lo[k]);
    return pts;
  }
  function inPoly(px, py, poly) {
    let c = false;
    for (let a = 0, b = poly.length-1; a < poly.length; b = a++) {
      const [xa, ya] = poly[a], [xb, yb] = poly[b];
      if (((ya > py) !== (yb > py)) && (px < (xb-xa)*(py-ya)/(yb-ya) + xa)) c = !c;
    }
    return c;
  }

  function buildShape() {
    solid.fill(0);
    const chord = +el('chord').value, aoa = +el('aoa').value * Math.PI / 180;
    const cx = Math.round(NX * 0.28), cy = Math.round(NY / 2);
    let poly = null;
    refLen = chord;
    if (shape === 'naca') {
      const m = +el('camber').value/100, p = +el('campos').value/10, t = +el('thick').value/100;
      poly = nacaPoly(m, p, t, chord).map(([x, y]) => [x - chord/4, y]);
    } else if (shape === 'plate') {
      const h = 1.6;
      poly = [[-chord/4, -h], [chord*0.75, -h], [chord*0.75, h], [-chord/4, h]];
    } else if (shape === 'box') {
      const s = chord * 0.4; refLen = s*2;
      poly = [[-s, -s*0.6], [s, -s*0.6], [s, s*0.6], [-s, s*0.6]];
    } else if (shape === 'cyl') {
      const r = chord * 0.25; refLen = 2*r;
      for (let y = 1; y < NY-1; y++) for (let x = 1; x < NX-1; x++)
        if ((x-cx)*(x-cx) + (y-cy)*(y-cy) <= r*r) solid[idx(x,y)] = 1;
    } else if (shape === 'draw') {
      solid.set(drawn);
      let minY = NY, maxY = 0;
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (drawn[idx(x,y)]) { minY = Math.min(minY,y); maxY = Math.max(maxY,y); }
      refLen = maxY >= minY ? Math.max(4, maxY - minY + 1) : 40;
    }
    if (poly) {
      // rotate nose up for positive angle of attack (y points up in sim)
      const ca = Math.cos(-aoa), sa = Math.sin(-aoa);
      const rp = poly.map(([x, y]) => [x*ca - y*sa + cx, x*sa + y*ca + cy]);
      for (let y = 1; y < NY-1; y++) for (let x = 1; x < NX-1; x++)
        if (inPoly(x, y, rp)) solid[idx(x,y)] = 1;
    }
    for (let i = 0; i < N; i++) if (solid[i]) { ux[i] = 0; uy[i] = 0; }
    resetStats();
  }

  // ---------- Stats ----------
  let clAvg = 0, cdAvg = 0, peak = 0, steps = 0;
  const hist = [];
  function resetStats() { clAvg = 0; cdAvg = 0; peak = 0; steps = 0; hist.length = 0; }

  // ---------- Rendering ----------
  const cv = el('tunnel'), ctx = cv.getContext('2d');
  const off = document.createElement('canvas'); off.width = NX; off.height = NY;
  const octx = off.getContext('2d'); const img = octx.createImageData(NX, NY);
  let view = 'speed', smoke = true, paused = false;

  function color(v) { // v from -1..1 diverging, or 0..1 sequential mapped through
    // light palette: white center, blue negative, red positive
    v = Math.max(-1, Math.min(1, v));
    if (v >= 0) return [255, Math.round(255 - 170*v), Math.round(255 - 215*v)];
    v = -v; return [Math.round(255 - 205*v), Math.round(255 - 120*v), 255];
  }
  function seqColor(v) {
    v = Math.max(0, Math.min(1, v));
    // white -> sky -> deep blue -> orange at the top end
    if (v < 0.6) { const t = v/0.6; return [Math.round(255-160*t), Math.round(255-90*t), 255 - Math.round(30*t)]; }
    const t = (v-0.6)/0.4; return [Math.round(95+150*t), Math.round(165-40*t), Math.round(225-185*t)];
  }

  const P = 900, px = new Float32Array(P), py = new Float32Array(P), page = new Float32Array(P);
  function seed(k, anywhere) {
    px[k] = anywhere ? Math.random()*(NX-2)+1 : 1 + Math.random()*2;
    py[k] = 1 + Math.random()*(NY-3);
    page[k] = 0;
  }
  for (let k = 0; k < P; k++) seed(k, true);

  function render() {
    if (view === 'curl') computeCurl();
    const d = img.data;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = x + y*NX, o = (x + (NY-1-y)*NX) * 4;
      let c;
      if (solid[i]) c = [40, 46, 58];
      else if (view === 'speed') c = seqColor(Math.hypot(ux[i], uy[i]) / (u0*1.8));
      else if (view === 'curl') c = color(curl[i] * 12 / (u0*1.5+0.01));
      else c = color((rho[i] - 1) * 18 / (u0*u0*20+0.02));
      d[o] = c[0]; d[o+1] = c[1]; d[o+2] = c[2]; d[o+3] = 255;
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, cv.width, cv.height);
    const sx = cv.width / NX, sy = cv.height / NY;
    if (smoke) {
      ctx.fillStyle = 'rgba(29,36,48,0.55)';
      for (let k = 0; k < P; k++) ctx.fillRect(px[k]*sx - 1, (NY-1-py[k])*sy - 1, 2, 2);
    }
    // wind arrow label
    ctx.fillStyle = 'rgba(29,36,48,0.8)'; ctx.font = '12px system-ui';
    ctx.fillText('wind →', 8, 16);
  }

  function moveSmoke(n) {
    for (let k = 0; k < P; k++) {
      const xi = px[k] | 0, yi = py[k] | 0;
      if (xi < 1 || xi >= NX-1 || yi < 1 || yi >= NY-1) { seed(k, false); continue; }
      const i = xi + yi*NX;
      if (solid[i]) { seed(k, false); continue; }
      px[k] += ux[i] * n; py[k] += uy[i] * n; page[k]++;
    }
  }

  const gcv = el('graph'), g = gcv.getContext('2d');
  function drawGraph() {
    const W = gcv.width, H = gcv.height;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#e2ded5'; g.beginPath(); g.moveTo(0, H/2); g.lineTo(W, H/2); g.stroke();
    if (hist.length < 2) return;
    let mx = 0.5; for (const [a, b] of hist) mx = Math.max(mx, Math.abs(a), Math.abs(b));
    const plot = (j, col) => {
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
      hist.forEach((h, n) => { const X = n / (300-1) * W, Y = H/2 - h[j] / mx * (H/2 - 4); n ? g.lineTo(X, Y) : g.moveTo(X, Y); });
      g.stroke();
    };
    plot(0, '#3a6ea5'); plot(1, '#c0492b');
    g.fillStyle = '#6b717c'; g.font = '11px system-ui'; g.fillText('±' + mx.toFixed(2), 4, 12);
  }

  // ---------- Loop ----------
  let frame = 0;
  function tick() {
    if (!window.__lab) { setTimeout(tick, 250); return; }   // ORANGE PHONE EDIT v2: rest while another tab is open
    if (!paused) {
      const spf = +el('spf').value;
      let sfx = 0, sfy = 0;
      for (let s = 0; s < spf; s++) { collide(); stream(); sfx += Fx; sfy += Fy; }
      moveSmoke(spf * 1.0);
      steps += spf;
      const q = 0.5 * u0 * u0 * refLen;
      const cl = (sfy / spf) / q, cd = (sfx / spf) / q;
      if (!isFinite(cl) || !isFinite(cd) || !isFinite(rho[idx(NX>>1, NY>>1)])) {
        el('status').textContent = 'Tantrum. Reset.';
        nu = Math.min(0.08, nu + 0.004); el('visc').value = nu; syncLabels(); setOmega();
        initFluid(); resetStats();
      } else {
        const a = steps < 600 ? 0.2 : 0.04;
        clAvg += a * (cl - clAvg); cdAvg += a * (cd - cdAvg);
        if (steps > 2500) peak = Math.max(peak, clAvg);
        el('status').textContent = steps < 2500 ? 'Settling' : 'Steady-ish';
        hist.push([clAvg, cdAvg]); if (hist.length > 300) hist.shift();
      }
      if (frame++ % 4 === 0) {
        el('cl').textContent = clAvg.toFixed(2);
        el('cd').textContent = cdAvg.toFixed(3);
        el('ld').textContent = Math.abs(cdAvg) > 1e-4 ? (clAvg / cdAvg).toFixed(1) : '0.0';
        el('re').textContent = Math.round(u0 * refLen / nu);
        el('peak').textContent = peak.toFixed(2);
        drawGraph();
      }
    }
    render();
    requestAnimationFrame(tick);
  }

  // ---------- Controls ----------
  function setOmega() { omega = 1 / (3 * nu + 0.5); }
  function syncLabels() {
    el('camberV').textContent = el('camber').value;
    el('camposV').textContent = el('campos').value * 10 + '%';
    el('thickV').textContent = el('thick').value;
    el('aoaV').textContent = el('aoa').value + '°';
    el('chordV').textContent = el('chord').value;
    el('speedV').textContent = (+el('speed').value).toFixed(3);
    el('viscV').textContent = (+el('visc').value).toFixed(3);
    el('spfV').textContent = el('spf').value;
    const t = String(el('thick').value).padStart(2, '0');
    el('nacaName').textContent = 'NACA ' + el('camber').value + (el('camber').value === '0' ? '0' : el('campos').value) + t;
  }
  ['camber','campos','thick','aoa','chord'].forEach(id => el(id).addEventListener('input', () => { syncLabels(); buildShape(); }));
  el('speed').addEventListener('input', () => { u0 = +el('speed').value; syncLabels(); resetStats(); });
  el('visc').addEventListener('input', () => { nu = +el('visc').value; setOmega(); syncLabels(); resetStats(); });
  el('spf').addEventListener('input', syncLabels);
  el('shape').addEventListener('change', () => {
    shape = el('shape').value;
    el('nacaRow').classList.toggle('hidden', shape !== 'naca');
    el('drawRow').classList.toggle('hidden', shape !== 'draw');
    buildShape();
  });
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-view]').forEach(x => x.classList.remove('on'));
    b.classList.add('on'); view = b.dataset.view;
  }));
  el('smokeBtn').addEventListener('click', () => { smoke = !smoke; el('smokeBtn').classList.toggle('on', smoke); });
  el('pauseBtn').addEventListener('click', () => { paused = !paused; el('pauseBtn').classList.toggle('on', paused); el('pauseBtn').textContent = paused ? 'Resume' : 'Pause'; });
  el('resetBtn').addEventListener('click', () => { initFluid(); resetStats(); });

  // drawing
  let erasing = false, down = false;
  el('penBtn').addEventListener('click', () => { erasing = false; el('penBtn').classList.add('on'); el('eraseBtn').classList.remove('on'); });
  el('eraseBtn').addEventListener('click', () => { erasing = true; el('eraseBtn').classList.add('on'); el('penBtn').classList.remove('on'); });
  el('clearBtn').addEventListener('click', () => { drawn.fill(0); buildShape(); });
  function paint(e) {
    if (shape !== 'draw') return;
    const r = cv.getBoundingClientRect();
    const gx = Math.floor((e.clientX - r.left) / r.width * NX);
    const gy = NY - 1 - Math.floor((e.clientY - r.top) / r.height * NY);
    const rad = 2;
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      const x = gx + dx, y = gy + dy;
      if (x > 2 && x < NX-3 && y > 2 && y < NY-3 && dx*dx + dy*dy <= rad*rad) {
        const i = idx(x, y); drawn[i] = erasing ? 0 : 1; solid[i] = drawn[i];
        if (!erasing) { ux[i] = 0; uy[i] = 0; }
      }
    }
  }
  cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); paint(e); });
  cv.addEventListener('pointermove', e => { if (down) paint(e); });
  cv.addEventListener('pointerup', () => { if (down && shape === 'draw') buildShape(); down = false; });

  // ---------- RC calculator ----------
  function rc() {
    const W = +el('w').value / 16;               // lbf
    const S = +el('area').value / 144;           // sq ft
    const CL = +el('clmax').value;
    const h = +el('alt').value, T = +el('temp').value + 459.67;
    const p = 2116.22 * Math.pow(1 - 6.8756e-6 * h, 5.2559);
    const r = p / (1716.5 * T);                  // slug per cubic ft
    const ok = W > 0 && S > 0 && CL > 0 && r > 0;
    const vs = ok ? Math.sqrt(2 * W / (r * S * CL)) * 0.681818 : 0;
    const wl = S > 0 ? (+el('w').value) / S : 0;
    el('wl').textContent = ok ? wl.toFixed(1) + ' oz per sq ft' : 'x';
    el('vs').textContent = ok ? vs.toFixed(1) + ' mph' : 'x';
    el('vto').textContent = ok ? (vs * 1.2).toFixed(1) + ' mph' : 'x';
    el('rho').textContent = ok ? (r / 0.0023769 * 100).toFixed(0) + '% of sea level' : 'x';
    let v = '';
    if (ok) {
      if (wl < 10) v = 'Floaty trainer territory. It will drift home on a sneeze.';
      else if (wl < 18) v = 'Sport plane loading. Fun, forgiving, still lands without prayer.';
      else if (wl < 28) v = 'Warbird loading. Land hot or land in pieces.';
      else v = 'That is a brick with ambition. Bring glue.';
      if (r / 0.0023769 < 0.85) v += ' Desert air is thin, so your stall speed just went up. The sun charges rent.';
    }
    el('verdict').textContent = v;
  }
  ['w','area','clmax','alt','temp'].forEach(id => el(id).addEventListener('input', rc));
  el('useTunnel').addEventListener('click', () => { if (peak > 0) { el('clmax').value = peak.toFixed(2); rc(); } });

  // ORANGE PHONE EDIT v2: pull numbers in from the hangar
  window.__labLoad = (p) => { for (const k in p) if (el(k)) el(k).value = p[k]; shape = 'naca'; el('shape').value = 'naca'; el('nacaRow').classList.remove('hidden'); el('drawRow').classList.add('hidden'); syncLabels(); initFluid(); buildShape(); rc(); };
  syncLabels(); initFluid(); buildShape(); rc();
  requestAnimationFrame(tick);
})();
