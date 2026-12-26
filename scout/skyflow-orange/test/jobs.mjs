// Plays every job and the whole tutorial with the same buttons a player has.
// Run from the build folder: node ../test/jobs.mjs
import { createGame } from '../src/game.js';
import { JOBS, LESSONS, LESSON_SPOT } from '../src/jobs.js';

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!ok) failed++; };

function player(opts, seed) {
  let s = seed;
  const ev = [];
  const g = createGame(Object.assign({ random: () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, onEvent: (e) => ev.push(e) }, opts));
  const S = g._sim;
  const tick = (n) => { for (let i = 0; i < n; i++) { g._step(); g._flush(); } };
  const over = () => g._round.phase === 'done';
  // steer the hook toward a spot with the six hold buttons
  function aim(x, z, y, tol) {
    let da = Math.atan2(-z, x) - S.slew;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const r = Math.hypot(x, z), dr = r - S.trolley, dc = 62.8 - y - S.cable;
    const ta = tol / r;
    g.setInput('slewL', da > ta); g.setInput('slewR', da < -ta);
    g.setInput('trolleyOut', dr > tol); g.setInput('trolleyIn', dr < -tol);
    g.setInput('hoistDn', dc > 0.15); g.setInput('hoistUp', dc < -0.15);
    return Math.abs(da) <= ta && Math.abs(dr) <= tol && Math.abs(dc) <= 0.3;
  }
  let aimed = null;
  function go(x, z, y, tol = 0.1, calm = 0.5, limit = 60) {
    // wait until the load hangs still over the spot, not just until it swings past
    let still = 0, ox = 0, oz = 0;
    for (let t = 0; t < limit * 60 && !over(); t++) {
      // lead into the wind by however far it is holding the load off
      if (tol < 1 && Math.hypot(S.hookX - x, S.hookZ - z) < 4 && Math.abs(S.slewV) < 0.05) {
        ox += (Math.max(-2, Math.min(2, S.hookX - Math.cos(S.slew) * S.trolley)) - ox) * 0.01;
        oz += (Math.max(-2, Math.min(2, S.hookZ + Math.sin(S.slew) * S.trolley)) - oz) * 0.01;
      }
      aimed = { x: x - ox, z: z - oz };
      still = aim(aimed.x, aimed.z, y, tol) && Math.hypot(S.hookVX, S.hookVZ) < 0.6 && Math.hypot(S.hookX - x, S.hookZ - z) < calm ? still + 1 : 0;
      if (still > (tol < 1 ? 45 : 0)) { g.clearInput(); return true; }
      tick(1);
    }
    g.clearInput();
    return over();
  }
  const top = () => g._boxes.reduce((m, b) => (b === S.carrying ? m : Math.max(m, b.position.y + b.userData.hy)), 4);
  const press = (f) => { g[f](); tick(25); };
  // lower until the cable goes slack, keeping station over the spot
  function lower(x, z, limit = 40) {
    if (aimed) { x = aimed.x; z = aimed.z; }
    for (let t = 0; t < limit * 60 && S.slack <= 0.2; t++) { aim(x, z, 0, 0.05); tick(1); }
    g.clearInput(); tick(10);
  }
  function take(b) {
    go(b.position.x, b.position.z, Math.max(7, b.position.y + b.userData.hy + 3), 0.12, 0.7);
    lower(b.position.x, b.position.z);
    press('grab');
    if (process.env.TRACE) console.log('   took', S.carrying ? S.carrying.userData.kind : 'NOTHING', 'wanted', b.userData.kind, 'hook', S.hookX.toFixed(2), S.hookZ.toFixed(2), S.hookY.toFixed(2), 't', S.time.toFixed(1), ev.slice(-3).map((e) => e.type).join());
    return S.carrying === b || (S.carrying && g._bodyOf(S.carrying).indexOf(b) !== -1);
  }
  function fetchPiece(kind) {
    for (let t = 0; t < 400 && !g._boxes.some((b) => b.userData.onTruck && b.userData.kind === kind); t++) tick(2);
    return take(g._boxes.find((b) => b.userData.onTruck && b.userData.kind === kind));
  }
  function put(x, z, lie, calm = 0.45) {
    const u = S.carrying.userData;
    const here = [S.hookX, S.hookZ];
    go(here[0], here[1], top() + 9, 3, 6);
    if (lie === 'z' && u.hx > u.hz) press('turn');
    if (lie === 'x' && u.hz > u.hx) press('turn');
    if (lie === 'up' && u.hy < 2) press('flip');
    go(x, z, top() + u.hy * 2 + 2.5, 0.06, calm);
    lower(x, z);
    if (process.env.TRACE) console.log('   put', S.carrying ? S.carrying.userData.kind + ' ' + S.carrying.position.toArray().map((v) => v.toFixed(2)) : 'nothing', 'want', x, z, 'slack', S.slack.toFixed(2), 't', S.time.toFixed(1));
    press('grab');
    tick(50);
    if (!over()) go(S.hookX, S.hookZ, S.hookY + 4, 3, 6);
  }
  return { g, S, ev, tick, go, take, fetchPiece, put, press, lower, over, top };
}

const plans = {
  slots(P, job) { job.slots.forEach((s) => { P.fetchPiece(s.kind); P.put(s.x, s.z, s.lie, 0.45); }); },
  wrecker(P) {
    // swing the bare hook into each standing container
    P.g._boxes.filter((b) => !b.userData.onTruck).forEach((b) => {
      const r = Math.hypot(b.position.x, b.position.z), a = Math.atan2(-b.position.z, b.position.x);
      for (let n = 0; n < 5 && b.userData.hy > 1.5; n++) {
        const back = a + (n % 2 ? -1 : 1) * 0.9;
        P.go(Math.cos(back) * r, -Math.sin(back) * r, 12, 0.3, 2);
        P.go(Math.cos(back) * r, -Math.sin(back) * r, 4, 0.3, 2);
        P.g.setInput(n % 2 ? 'slewL' : 'slewR', true); P.tick(200); P.g.clearInput(); P.tick(60);
        P.go(P.S.hookX, P.S.hookZ, 12, 3, 8);
      }
    });
  },
  yard(P, job) {
    const yard = P.g._boxes.slice();
    yard.filter((b) => b.userData.kind === 'crate').forEach((b, i) => { P.take(b); P.put(job.zones[0].x - 2 + i * 4, job.zones[0].z); });
    yard.filter((b) => b.userData.kind === 'container').forEach((b, i) => { P.take(b); P.put(job.zones[1].x, job.zones[1].z - 2.3 + i * 4.6, 'x'); });
  },
  crosspiece(P, job) {
    P.fetchPiece('container'); P.put(12, 4);
    P.fetchPiece('joint'); P.put(12, 4);
    P.fetchPiece('crate'); P.put(12, 4);
    const c = P.g._boxes.find((b) => b.userData.kind === 'container' && b.userData.asm);
    P.take(c); P.put(job.zones[0].x, job.zones[0].z);
  },
  tall(P) { for (let i = 0; i < 3; i++) { P.fetchPiece('container'); P.put(13, 3, 'up'); } P.fetchPiece('crate'); P.put(13, 3); },
  mast(P) { P.fetchPiece('container'); P.put(13, 3, 'up'); P.fetchPiece('joint'); P.put(13, 3); P.fetchPiece('container'); P.put(13, 3, 'up'); }
};

const only = process.argv[2];
for (const job of JOBS) {
  if (only && only !== job.id) continue;
  const out = [];
  for (const seed of [11, 222, 3333]) {
    const P = player({ mode: 'job', job }, seed);
    const start = P.g.snapshot(); P.tick(60);
    const idle = !P.over();
    (plans[job.id] || plans.slots)(P, job);
    P.tick(150);
    const end = P.ev.find((e) => e.type === 'jobEnd');
    out.push({ idle, end: end && end.result, text: P.g.snapshot().job.text, start });
  }
  const done = out.filter((o) => o.end);
  check(job.name, done.length === out.length && out.every((o) => o.idle),
    out.map((o) => (o.end ? o.end.time.toFixed(0) + 's ' + o.end.stars.map((x) => (x ? '*' : '.')).join('') : 'stopped at ' + o.text)).join('  ') + '  par ' + job.par);
}

if (!only || only === 'tutorial') {
  const P = player({ mode: 'tutorial' }, 77);
  const C = P.g._coach;
  const at = (id) => { P.tick(3); return C.finished ? id === 'end' : C.step.id === id; };
  const g = P.g;
  check('tutorial opens on slewing', at('slew'));
  g.setInput('slewL', true); P.tick(90); g.clearInput(); check('slew noticed', at('trolley'));
  g.setInput('trolleyOut', true); P.tick(80); g.clearInput(); check('trolley noticed', at('hoist'));
  g.setInput('hoistDn', true); P.tick(80); g.clearInput(); check('hoist noticed', at('over'));
  P.go(-1, 20, 8, 0.1, 0.5); check('over the crate noticed', at('grab'));
  P.fetchPiece('crate'); check('grab noticed', at('lift'));
  P.press('grab'); P.tick(60); check('dropping the crate early goes back a step', at('over') || at('grab'));
  P.fetchPiece('crate'); P.tick(5); P.go(P.S.hookX, P.S.hookZ, 14, 3, 6); check('lift noticed', at('set'));
  P.put(LESSON_SPOT.x, LESSON_SPOT.z); P.tick(60); check('crate on the paint noticed', at('stack'));
  P.fetchPiece('crate'); P.put(LESSON_SPOT.x, LESSON_SPOT.z); P.tick(60); check('second crate noticed', at('container'));
  P.fetchPiece('container'); check('container noticed', at('turn'));
  P.go(P.S.hookX, P.S.hookZ, 14, 3, 6); P.press('turn'); check('turn noticed', at('flip'));
  P.press('flip'); check('one flip is not enough', at('flip')); P.press('flip'); check('second flip noticed', at('park'));
  P.put(6, 8); P.tick(60); check('container set down noticed', at('weld'));
  const k = g._boxes.find((b) => b.userData.kind === 'container' && !b.userData.onTruck);
  P.fetchPiece('joint'); P.put(k.position.x, k.position.z); P.tick(60); check('weld noticed', at('whole'));
  P.take(k); P.go(P.S.hookX, P.S.hookZ, 12, 3, 6); check('tutorial finishes', at('end') && P.ev.some((e) => e.type === 'lessonsDone'));
  check('every step has words', LESSONS.every((L) => L.text.length > 20));
}
console.log(failed ? failed + ' FAILED' : 'ALL PASSED');
process.exit(failed ? 1 : 0);
