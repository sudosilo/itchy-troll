// Shared by both game modes. Moved out of engine.js unchanged so the food delivery mode can use the same movement badge.
// Motion. Feels still, walking or driving from the phone's own sensors, with no location involved.
const MO = { buf: [], gx: 0, gy: 0, gz: 0, gInit: false, mode: "idle", pending: "idle", n: 0, live: false, floor: 0.006 };
function onMotion(e) {
  const t = performance.now(), a = e.acceleration; let lx, ly, lz;
  if (a && a.x !== null && a.y !== null && a.z !== null) { lx = a.x; ly = a.y; lz = a.z; }
  else {
    const g = e.accelerationIncludingGravity; if (!g || g.x === null) return;
    if (!MO.gInit) { MO.gx = g.x; MO.gy = g.y; MO.gz = g.z; MO.gInit = true; }
    MO.gx = 0.94 * MO.gx + 0.06 * g.x; MO.gy = 0.94 * MO.gy + 0.06 * g.y; MO.gz = 0.94 * MO.gz + 0.06 * g.z;
    lx = g.x - MO.gx; ly = g.y - MO.gy; lz = g.z - MO.gz;
  }
  MO.live = true;
  MO.buf.push({ t, m: Math.sqrt(lx * lx + ly * ly + lz * lz) / 9.81 });
  while (MO.buf.length && t - MO.buf[0].t > 4000) MO.buf.shift();
}
function classifyMotion() {
  const b = MO.buf, n = b.length; if (n < 40) return;
  const rate = n / ((b[n - 1].t - b[0].t) / 1000);
  let mean = 0; for (const x of b) mean += x.m; mean /= n;
  let v = 0; for (const x of b) v += (x.m - mean) ** 2; const std = Math.sqrt(v / n);
  let jerk = 0; for (let i = 1; i < n; i++) jerk += Math.abs(b[i].m - b[i - 1].m); const buzz = jerk / (n - 1);
  let best = 0, bestLag = 0; const minLag = Math.round(rate * 0.28), maxLag = Math.round(rate * 0.85);
  if (v > 0) for (let lag = minLag; lag <= maxLag && lag < n - 10; lag++) {
    let c = 0; for (let i = 0; i + lag < n; i++) c += (b[i].m - mean) * (b[i + lag].m - mean);
    c = c / ((n - lag) * (v / n)); if (c > best) { best = c; bestLag = lag; }
  }
  const cad = bestLag ? rate / bestLag : 0, f = MO.floor * 1.6;
  const guess = std < f && buzz < f ? "idle" : best > 0.35 && std > 0.05 && cad >= 1.2 && cad <= 3.6 ? "walking" : best <= 0.35 ? "driving" : "walking";
  if (guess === MO.pending) MO.n++; else { MO.pending = guess; MO.n = 1; }
  if (MO.n >= 3) MO.mode = MO.pending;
}
window.addEventListener("devicemotion", onMotion, true);
document.addEventListener("click", function askMotion() {
  document.removeEventListener("click", askMotion);
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") DeviceMotionEvent.requestPermission().catch(() => {});
});

// Movement badge. Motion sensors react in seconds; location confirms driving after holding the speed long enough.
let FIXES = [], moveState = "still";
function speedOver(sec) {
  if (FIXES.length < 2) return null;
  const last = FIXES[FIXES.length - 1];
  if (Date.now() - last.t > 60000) return null;
  for (let i = FIXES.length - 2; i >= 0; i--) {
    const dt = (last.t - FIXES[i].t) / 1000;
    if (dt >= sec) return meters([FIXES[i].lat, FIXES[i].lng], [last.lat, last.lng]) / dt;
  }
  return null;
}
function updateMove() {
  const sp = speedOver(CONFIG.driveConfirmS), fast = sp !== null && sp >= CONFIG.driveMph * 0.44704;
  const m = MO.live ? MO.mode : null;
  if (fast && m !== "idle" && m !== "walking") moveState = "driving";
  else if (m === "driving") moveState = "maybe";
  else if (m === "walking" || (!MO.live && sp !== null && sp > 0.6)) moveState = "walking";
  else moveState = "still";
  S.moving = moveState === "driving";
  if (!S.moving) S.passenger = false;
}
setInterval(() => { classifyMotion(); updateMove(); }, 500);
