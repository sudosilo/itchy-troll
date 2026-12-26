// Jobs and the tutorial. Everything here is plain data and pure checks, so the
// engine, the screen and the headless tests all read the same rules.

const crate = (x, y, z) => ({ kind: 'crate', x, y, z, ext: [1, 1, 1], tol: 1.05 });
const long = (x, y, z, lie) => ({ kind: 'container', x, y, z, lie, ext: lie === 'up' ? [1, 3, 1] : (lie === 'z' ? [1, 1, 3] : [3, 1, 1]), tol: 1.15 });
const joint = (x, y, z) => ({ kind: 'joint', x, y, z, ext: [1, 1, 1], tol: 1.05 });

// Every job has one goal. slots: outlines to fill. zones: painted areas that
// need pieces. level: bring everything standing down. height: build that high.
// mast: one welded shape that tall.
// par is in seconds. extra is the third star.
export const JOBS = [
  {
    id: 'delivery', name: 'First delivery', trucks: ['crate'], wind: 3, par: 60,
    brief: 'Set one crate inside the outline.',
    slots: [crate(13, 1, 6)], extra: { type: 'clean' }
  },
  {
    id: 'pillar', name: 'Pillar', trucks: ['crate'], wind: 5, par: 135,
    brief: 'Stack three crates in the outline.',
    slots: [crate(14, 1, 2), crate(14, 3, 2), crate(14, 5, 2)], extra: { type: 'pieces', max: 3 }
  },
  {
    id: 'crosswise', name: 'Crosswise', trucks: ['container'], wind: 5, par: 110,
    brief: 'Turn two containers so they lie across the yard, side by side.',
    slots: [long(13, 1, 2, 'z'), long(16.5, 1, 2, 'z')], extra: { type: 'clean' }
  },
  {
    id: 'footbridge', name: 'Footbridge', trucks: ['container', 'crate'], wind: 6, par: 120,
    brief: 'Lay a container across the two posts, then set a crate on the middle of it.',
    setup: [crate(10, 1, 6), crate(14, 1, 6)],
    slots: [long(12, 3, 6, 'x'), crate(12, 5, 6)], extra: { type: 'clean' }
  },
  {
    id: 'wrecker', name: 'Wrecker', trucks: ['crate'], wind: 6, par: 90,
    brief: 'Knock everything flat. Swing the hook or a load into it. Nothing may stand taller than one crate.',
    setup: [long(12, 3, 2, 'up'), long(12, 3, -6, 'up'), long(5, 3, -14, 'up'), long(-6, 3, -13, 'up')],
    level: 2.1, extra: { type: 'pieces', max: 0 }
  },
  {
    id: 'gateway', name: 'Gateway', trucks: ['container'], wind: 6, par: 180,
    brief: 'Stand two containers on end with Flip, then lay a third across the top.',
    slots: [long(10, 3, 5, 'up'), long(14, 3, 5, 'up'), long(12, 7, 5, 'x')], extra: { type: 'clean' }
  },
  {
    id: 'yard', name: 'Sort the yard', trucks: [], wind: 7, par: 210,
    brief: 'Crates go on the blue paint. Containers go on the red paint.',
    setup: [crate(-14, 1, -2), crate(-9, 1, -8), long(-15, 1, 6, 'x'), long(-4, 1, -15, 'z')],
    zones: [{ kind: 'crate', count: 2, x: 12, z: -10, hx: 4, hz: 4 }, { kind: 'container', count: 2, x: 15, z: 4, hx: 5, hz: 5 }],
    extra: { type: 'clean' }
  },
  {
    id: 'crosspiece', name: 'Weld and move', trucks: ['container', 'crate', 'joint'], wind: 6, par: 210,
    brief: 'Weld at least three pieces into one shape. Then lift the whole shape onto the yellow paint.',
    zones: [{ kind: null, weld: 3, count: 1, x: -13, z: -6, hx: 7.5, hz: 7.5 }], lift: 3, extra: { type: 'clean' }
  },
  {
    id: 'gale', name: 'Gale', trucks: ['crate'], wind: 18, par: 170,
    brief: 'Stack three crates in the outline while the wind is up. Wait for a lull before you lower.',
    slots: [crate(15, 1, -4), crate(15, 3, -4), crate(15, 5, -4)], extra: { type: 'clean' }
  },
  {
    id: 'tall', name: 'Twenty feet', trucks: ['container', 'crate', 'joint'], wind: 7, par: 240,
    brief: 'Build anything that stands twenty feet tall.',
    height: 20, extra: { type: 'pieces', max: 4 }
  },
  {
    id: 'mast', name: 'Radio mast', trucks: ['container', 'joint'], wind: 7, par: 200,
    brief: 'Make one welded shape that stands fourteen feet tall.',
    mast: 14, extra: { type: 'clean' }
  },
  {
    id: 'terminal', name: 'Terminal', trucks: ['container', 'crate', 'joint'], wind: 9, par: 420,
    brief: 'Fill the whole outline. Four posts, two beams, and a roof across them.',
    slots: [
      long(10, 3, 1, 'up'), long(14, 3, 1, 'up'), long(10, 3, 5, 'up'), long(14, 3, 5, 'up'),
      long(12, 7, 1, 'x'), long(12, 7, 5, 'x'), long(12, 9, 3, 'z')
    ],
    extra: { type: 'clean' }
  }
];
export const jobById = (id) => JOBS.find((j) => j.id === id) || null;

const settled = (u) => !(u.attached || u.falling || u.smashing || u.onTruck);
const near = (a, b, t) => Math.abs(a - b) <= t;

export function slotFilled(slot, boxes) {
  for (let i = 0; i < boxes.length; i++) {
    const u = boxes[i].userData, p = boxes[i].position;
    if (u.kind !== slot.kind || !settled(u)) continue;
    if (!near(u.hx, slot.ext[0], 0.05) || !near(u.hy, slot.ext[1], 0.05) || !near(u.hz, slot.ext[2], 0.05)) continue;
    if (near(p.x, slot.x, slot.tol) && near(p.z, slot.z, slot.tol) && near(p.y, slot.y, 0.2)) return true;
  }
  return false;
}

function insideZone(c, z) {
  const u = c.userData, p = c.position;
  return Math.abs(p.x - z.x) + u.hx <= z.hx + 0.3 && Math.abs(p.z - z.z) + u.hz <= z.hz + 0.3;
}
export function zoneCount(z, boxes, bodyOf) {
  let n = 0;
  for (let i = 0; i < boxes.length; i++) {
    const c = boxes[i], u = c.userData;
    if (!settled(u)) continue;
    if (z.weld) {
      const body = bodyOf(c);
      if (body[0] === c && body.length >= z.weld && body.every((m) => insideZone(m, z))) n++;
    } else if ((!z.kind || u.kind === z.kind) && insideZone(c, z)) n++;
  }
  return Math.min(n, z.count);
}

// How far along a job is. ok means the goal is met right now.
export function jobProgress(job, boxes, bodyOf, maxLift) {
  if (job.slots) {
    const have = job.slots.filter((s) => slotFilled(s, boxes)).length;
    return { ok: have === job.slots.length, text: have + ' of ' + job.slots.length + ' placed' };
  }
  if (job.zones) {
    let have = 0, need = 0;
    job.zones.forEach((z) => { have += zoneCount(z, boxes, bodyOf); need += z.count; });
    if (job.lift) {
      let big = 1;
      for (let i = 0; i < boxes.length; i++) big = Math.max(big, bodyOf(boxes[i]).length);
      const lifted = maxLift >= job.lift;
      return {
        ok: have === need && lifted,
        text: big < job.lift ? (big > 1 ? big : 0) + ' of ' + job.lift + ' welded' : (lifted ? 'Set it on the paint' : 'Now lift the shape')
      };
    }
    return { ok: have === need, text: have + ' of ' + need + ' in place' };
  }
  let top = 0;
  if (job.mast) {
    for (let i = 0; i < boxes.length; i++) {
      const c = boxes[i];
      if (!settled(c.userData)) continue;
      const body = bodyOf(c);
      if (body.length < 2 || body[0] !== c) continue;
      let lo = Infinity, hi = 0;
      body.forEach((m) => { lo = Math.min(lo, m.position.y - m.userData.hy); hi = Math.max(hi, m.position.y + m.userData.hy); });
      top = Math.max(top, hi - lo);
    }
    return { ok: top >= job.mast - 0.1, text: top.toFixed(0) + ' of ' + job.mast + ' ft' };
  }
  for (let i = 0; i < boxes.length; i++) {
    const c = boxes[i];
    if (settled(c.userData)) top = Math.max(top, c.position.y + c.userData.hy);
  }
  if (job.level) {
    let up = 0;
    for (let i = 0; i < boxes.length; i++) if (settled(boxes[i].userData) && boxes[i].position.y + boxes[i].userData.hy > job.level) up++;
    return { ok: up === 0, text: up ? up + ' still standing' : 'All down' };
  }
  return { ok: top >= job.height - 0.1, text: top.toFixed(0) + ' of ' + job.height + ' ft' };
}

export function extraText(job) {
  const e = job.extra;
  if (e.type === 'clean') return 'Nothing smashed or dropped over';
  if (e.max === 0) return 'Hook only, nothing taken off the truck';
  return e.max + ' pieces or fewer';
}
export function jobStars(job, stats) {
  const e = job.extra;
  return [true, stats.time <= job.par, e.type === 'clean' ? stats.accidents === 0 : stats.used <= e.max];
}

// ---------- tutorial ----------
// c is what the coach sees: the engine's hook and pieces plus running totals
// since the step began. back names an earlier step to return to when the
// piece the step needs has been let go.
export const LESSON_SPOT = { kind: 'crate', count: 1, x: 13, z: 6, hx: 2.5, hz: 2.5 };
const truckLoad = (c, kind) => c.boxes.find((b) => b.userData.onTruck && b.userData.kind === kind);
const loose = (c, kind) => c.boxes.filter((b) => b.userData.kind === kind && settled(b.userData));
const holds = (c, kind) => !!c.carrying && c.carrying.userData.kind === kind;
const inSpot = (c, y) => loose(c, 'crate').some((b) => insideZone(b, LESSON_SPOT) && near(b.position.y, y, 0.2));
const overTruck = (kind) => (c) => { const t = truckLoad(c, kind); return t ? { x: t.position.x, y: t.position.y + 1, z: t.position.z } : null; };

export const LESSONS = [
  { id: 'slew', light: ['slewL', 'slewR'], text: 'Hold the curved arrows. They swing the crane around.', done: (c) => c.slewed > 0.35 },
  { id: 'trolley', light: ['trolleyIn', 'trolleyOut'], text: 'Hold In or Out. The hook runs along the arm.', done: (c) => c.trolleyed > 3 },
  { id: 'hoist', light: ['hoistUp', 'hoistDn'], text: 'Hold Up or Dn. The hook rises and drops.', done: (c) => c.hoisted > 4 },
  {
    id: 'over', light: ['slewL', 'slewR', 'trolleyIn', 'trolleyOut'], beacon: overTruck('crate'),
    text: 'Bring the red ring over the crate on the blue truck. The yellow arrow marks it.',
    done: (c) => { const t = truckLoad(c, 'crate'); return holds(c, 'crate') || (!!t && Math.hypot(c.hookX - t.position.x, c.hookZ - t.position.z) < 1.4); }
  },
  {
    id: 'grab', light: ['hoistDn', 'grab'], beacon: overTruck('crate'),
    text: 'Hold Dn until the Grab button turns green, then press Grab.', done: (c) => holds(c, 'crate')
  },
  {
    id: 'lift', light: ['hoistUp'], text: 'Hold Up until the crate is well clear of the truck.',
    done: (c) => c.carrying && c.carrying.position.y > 7, back: { to: 'over', when: (c) => !holds(c, 'crate') }
  },
  {
    id: 'set', light: ['slewL', 'slewR', 'trolleyIn', 'trolleyOut', 'hoistDn', 'grab'], beacon: () => ({ x: LESSON_SPOT.x, y: 2, z: LESSON_SPOT.z }), spot: true,
    text: 'Carry it to the blue paint. Let the swing settle, lower it to the ground, then press Drop.', done: (c) => inSpot(c, 1)
  },
  {
    id: 'stack', light: [], beacon: (c) => (c.carrying ? { x: LESSON_SPOT.x, y: 4, z: LESSON_SPOT.z } : overTruck('crate')(c)), spot: true,
    text: 'Fetch a second crate and set it on top of the first. The outline under it turns green when it is lined up.',
    done: (c) => inSpot(c, 3)
  },
  {
    id: 'container', light: ['grab'], beacon: overTruck('container'),
    text: 'Now the long one. Grab the container off the red truck.', done: (c) => holds(c, 'container')
  },
  {
    id: 'turn', light: ['hoistUp', 'turn'], text: 'Lift it clear, then press Turn. It swings a quarter turn.',
    done: (c) => c.turns > 0, back: { to: 'container', when: (c) => !holds(c, 'container') }
  },
  {
    id: 'flip', light: ['flip'], text: 'Press Flip to stand it on end. Press Flip again to lay it down.',
    done: (c) => c.flips >= 2 && c.carrying && c.carrying.userData.hy < 1.1, back: { to: 'container', when: (c) => !holds(c, 'container') }
  },
  {
    id: 'park', light: ['hoistDn', 'grab'], text: 'Set the container down on open ground and press Drop.',
    done: (c) => loose(c, 'container').length > 0
  },
  {
    id: 'weld', light: ['grab'], beacon: (c) => { const k = loose(c, 'container')[0]; return holds(c, 'joint') && k ? { x: k.position.x, y: k.position.y + k.userData.hy, z: k.position.z } : overTruck('joint')(c); },
    text: 'Grab the joint off the green truck. Set it on top of the container or against its side. It welds on contact.',
    done: (c) => c.welds > 0
  },
  {
    id: 'whole', light: ['grab', 'hoistUp'], text: 'Grab the welded shape and lift it. It moves as one piece.',
    done: (c) => c.carryCount > 1 && c.carrying.position.y > 3.5
  }
];

export function createCoach() {
  let i = 0, tally = null, last = null;
  const fresh = () => { tally = { slewed: 0, trolleyed: 0, hoisted: 0, turns: 0, flips: 0, welds: 0 }; };
  fresh();
  return {
    get step() { return LESSONS[i] || null; },
    get index() { return i; },
    get count() { return LESSONS.length; },
    get finished() { return i >= LESSONS.length; },
    note(e) {
      if (e.type === 'turn') tally.turns++;
      else if (e.type === 'flip') tally.flips++;
      else if (e.type === 'weld') tally.welds++;
    },
    // returns true when the step changed
    look(state) {
      if (i >= LESSONS.length) return false;
      if (last) {
        tally.slewed += Math.abs(state.slew - last.slew);
        tally.trolleyed += Math.abs(state.trolley - last.trolley);
        tally.hoisted += Math.abs(state.cable - last.cable);
      }
      last = { slew: state.slew, trolley: state.trolley, cable: state.cable };
      const c = Object.assign({}, state, tally);
      const L = LESSONS[i];
      if (L.done(c)) { i++; fresh(); return true; }
      if (L.back && L.back.when(c)) { i = LESSONS.findIndex((x) => x.id === L.back.to); fresh(); return true; }
      return false;
    },
    beacon(state) { const L = LESSONS[i]; return L && L.beacon ? L.beacon(state) : null; }
  };
}
