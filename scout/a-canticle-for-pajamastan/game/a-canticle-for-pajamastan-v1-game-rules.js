// BLUE PHONE EDIT 2026-12-28
// A Canticle for Pajamastan, the dungeon game, rules layer, version one.
// Runs the whole dungeon with no graphics, on top of the shared engine modules.
// The page draws what this layer holds, and a test player can run it in Node.
(function (root) {
  function make(K, T0, D) {
    var T = JSON.parse(JSON.stringify(T0));
    var CELL = 470, HALL = 38, TAU = Math.PI * 2;
    var rnd = Math.random;
    // Game balance on top of the shared tuning. The shared files stay as they are.
    T.spells.classCeilings.sightline = { 'default': 12, 'Hush': 0, 'Rekindle': 0 };
    Object.keys(T.loot.enemies).forEach(function (k) { T.loot.enemies[k].rare.chance *= 14; });
    T.loot.containerRares[0].chance *= 14;
    T.economy.appraiseFee = 80; T.economy.sellShare = 0.1; T.economy.rarePrice = 4000;
    T.floor.wavesMax = 3; T.floor.wavesDepthBonus = 0.5; T.floor.branchChance = 0.5;
    T.guild = { repeatRewardShare: 0.5, quests: D.quests };
    T.brain.leashDistance = 900; T.bestiary.shared.leashDistance = 900;
    T.combat.superMeterPerDamage = 0;

    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function at(list, i) { return list[Math.max(0, Math.min(list.length - 1, i))]; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    var TOTAL = D.areas.length * D.floorsPerArea;
    function expected(depth, tier) { return Math.min(100, 1 + depth * 2.6 + tier * 30); }

    // ---------- what a well equipped hero of this class looks like at a level, used to size the monsters ----------
    function yard(cls, L) {
      L = Math.max(1, Math.round(L));
      var s = K.growth.statsAt(T.growth, cls, L), p = K.growth.poolsAt(T.growth, cls, L, s), g = T.gear;
      var tier = 0; for (var i = 0; i < g.armorLevelPerTier.length; i++) if (L >= g.armorLevelPerTier[i]) tier = i;
      var melee = T.combat.powerFactor * (s.power + g.weaponPowerPerTier[tier] + g.weaponSpreadPerTier[tier] * 0.5) * 1.12;
      var sl = Math.min(K.spells.ceilingFor(T.spells, cls, 'Ember Bolt'), 1 + Math.floor(L / 3));
      var magic = sl > 0 ? (K.spells.power(T.spells, 'Ember Bolt', sl, 1) + s.mind * T.spells.mindFactor) * 0.62 : 0;
      return { hit: Math.max(melee, magic), hp: p.maxHp, def: s.defense + g.armorDefensePerTier[tier], eva: s.evasion + g.armorEvasionPerTier[tier], acc: s.accuracy };
    }
    function monsterStats(kind, y, tier) {
      var m = D.monsters[kind], hard = 1 + tier * 0.18, bite = 1.15;
      var def = y.hit * 0.12 / T.combat.defenseFactor;
      return {
        maxHp: Math.max(3, Math.round(m.hits * y.hit * 0.88 * hard)),
        stats: { power: (m.share * y.hp * hard * bite + T.combat.defenseFactor * y.def) / T.combat.powerFactor, defense: def,
          accuracy: Math.max(5, (72 - T.combat.hitChanceBase + T.combat.evasionFactor * y.eva) / T.combat.accuracyFactor),
          evasion: Math.max(0, 2 * (T.combat.hitChanceBase + T.combat.accuracyFactor * y.acc - 92)), luck: 10, mind: 0, vitality: 0 }
      };
    }

    // ---------- items ----------
    function dress(it, L) {
      if (!it) return it;
      if (it.tier !== undefined) it.tier = clamp(it.tier, 0, 6);
      if (it.category === 'armor' && it.sockets === undefined) it.sockets = K.gear.rollSockets(T.gear, G.ch);
      if (it.category === 'charm' && !it.grants) { it.stars = clamp(it.stars || 1, 1, 4); it.grants = K.gear.charmFor(T.gear, G.ch, it.stars).grants; }
      if (it.name === 'Spell Scroll' && !it.spell) { var pool = Object.keys(T.spells.spells).filter(function (s) { return s !== 'Rekindle'; }); it.spell = pick(pool); it.level = clamp(1 + Math.floor(rnd() * (L / 3 + 2)), 1, 30); }
      if (it.category === 'rare') {
        var r = D.rares[it.name], base = clamp(Math.floor(L / 9), 0, 5);
        var out = { category: r.category, name: it.name, rare: true };
        if (r.category === 'charm') { out.stars = 4; out.grants = K.gear.charmFor(T.gear, G.ch, 4).grants; }
        else {
          out.tier = clamp(base + r.plus, 0, 6);
          if (r.category === 'weapon') { out.family = r.family || D.classes[G.hero ? G.hero.className : 'dustwalker'].weapon; out.refine = 3; out.bonuses = [{ family: 'shade', amount: 25 }, { family: 'beast', amount: 25 }]; out.special = { name: r.special, strength: 3 }; }
          else { out.defenseBonus = 6; out.evasionBonus = 8; if (r.sockets) out.sockets = r.sockets; }
        }
        return out;
      }
      return it;
    }
    function itemName(it) {
      if (!it) return 'nothing';
      if (it.unidentified) return 'Strange ' + (it.family === 'twinKnives' ? 'knives' : it.family || it.category);
      var n;
      if (it.category === 'currency') return it.amount + ' coin';
      if (it.category === 'tool') return it.name === 'Spell Scroll' ? 'Scroll of ' + it.spell + ' ' + it.level : it.name;
      if (it.category === 'charm') return (it.rare ? it.name : ['', 'Pebble', 'Bead', 'Medal', 'Relic'][it.stars] + ' Charm');
      if (it.rare) n = it.name;
      else if (it.category === 'weapon') n = (it.special ? it.special.name + ' ' : '') + D.weaponNames[it.family][it.tier];
      else n = (it.category === 'armor' ? D.armorNames : D.shieldNames)[it.tier];
      return n + (it.refine ? ' +' + it.refine : '');
    }
    function statName(k) { return k; }
    function itemLines(it) {
      if (!it) return [];
      if (it.unidentified) return ['Old Inez can tell you what this is.'];
      var o = [];
      if (it.category === 'weapon') {
        var w = K.gear.weaponStats(T.gear, it); var rq = at(T.gear.requirementPerTier, it.tier); o.push('Power ' + w.power + (rq ? ', needs ' + rq + ' ' + T.gear.familyRequirement[it.family] : ''));
        (it.bonuses || []).forEach(function (b) { o.push('Extra against ' + b.family + ' ' + b.amount + '%'); });
        if (it.special) o.push(it.special.name + ' ' + it.special.strength + ' on special attacks');
      } else if (it.category === 'armor' || it.category === 'shield') {
        var h = it.category === 'shield' ? 0.5 : 1;
        o.push('Defense ' + Math.round(at(T.gear.armorDefensePerTier, it.tier) * h + it.defenseBonus) + ', evasion ' + Math.round(at(T.gear.armorEvasionPerTier, it.tier) * h + it.evasionBonus) + ', needs level ' + at(T.gear.armorLevelPerTier, it.tier));
        if (it.sockets) o.push('Holds ' + it.sockets + ' charm' + (it.sockets > 1 ? 's' : ''));
      } else if (it.category === 'charm') {
        var g = it.grants;
        if (g.effect === 'regenHp') o.push('Slowly restores health'); else if (g.effect === 'regenSp') o.push('Slowly restores spell points');
        else if (g.effect === 'resist') o.push('Resists ' + g.status); else if (g.effect === 'allStats') o.push('Every stat +' + g.amount);
        else o.push(Object.keys(g).map(function (k) { return statName(k) + ' +' + g[k]; }).join(', '));
      } else if (it.category === 'tool') o.push(toolNote(it));
      return o;
    }
    function toolNote(it) {
      return { 'Cactus Salve': 'Heals a third of your health', 'Big Cactus Salve': 'Heals most of your health', 'Canteen Tonic': 'Restores half your spell points', 'Moonlight Revive': 'Gets you back up on the spot', 'Antidote Tea': 'Cures every ailment', 'Refining Grit': 'Sal uses this to sharpen a weapon', 'Copper Spool': 'Clerk Rue wants these', 'Spell Scroll': it.spell ? D.spellNotes[it.spell] : '' }[it.name] || '';
    }

    // ---------- hero ----------
    var G = { T: T, K: K, D: D, CELL: CELL, TOTAL: TOTAL, ch: K.rng.channels('game' + Date.now()), ev: [] };
    G.itemName = itemName; G.itemLines = itemLines; G.toolNote = toolNote; G.dress = dress; G.expected = expected;
    G.newHero = function (cls, name, look) {
      var c = D.classes[cls], h = { v: 1, className: cls, name: name, look: look, level: 1, exp: 0, boosts: {}, coin: 100, tools: { 'Cactus Salve': 4, 'Canteen Tonic': 2, 'Moonlight Revive': 1 }, bag: [], known: {}, slots: [null, null], pages: [], flags: {}, cleared: {}, active: null, activeState: null, progress: 0, deepest: [0, 0, 0, 0], tier: 0, tierMax: 0, storage: [], move: 'Sandstorm', kills: 0, falls: 0, played: 0, seenIntro: false };
      h.loadout = { weapon: { category: 'weapon', family: c.weapon, tier: 0, refine: 0, bonuses: [], special: null }, armor: { category: 'armor', tier: 0, sockets: 1, defenseBonus: 0, evasionBonus: 0 }, shield: null, charms: [] };
      h.companion = K.companion.create(T.companion, { archetype: T.growth.classes[cls].archetype });
      c.spells.forEach(function (s, i) { K.spells.learn(T.spells, h.known, cls, s, 1); h.slots[i] = s; });
      if (cls === 'ironback') h.slots = ['Blast Charge', 'Frost Charge'];
      return h;
    };
    G.setHero = function (h) {
      G.hero = h; h.companion.lastFed = -1e9; h.companion.unlocked = h.companion.unlocked || [];
      G.fighter = { stats: {}, hp: 1, maxHp: 1, isPlayer: true, status: null, resist: {} };
      G.body = K.actions.create({ id: 'p', maxHp: 100 }); G.meter = G.meter || 0;
      G.recalc(true);
    };
    G.recalc = function (fill) {
      var h = G.hero, base = K.growth.statsAt(T.growth, h.className, h.level, h.boosts), pools = K.growth.poolsAt(T.growth, h.className, h.level, base);
      var fin = K.gear.finalStats(T.gear, { base: base, companion: K.companion.statBonus(T.companion, h.companion), loadout: h.loadout, fighterForStatus: G.fighter });
      G.stats = fin.stats; G.weapon = fin.weapon; G.effects = fin.effects; G.baseStats = base;
      G.fighter.resist = {}; fin.effects.forEach(function (e) { if (e.effect === 'resist') G.fighter.resist[e.status] = e.amount; });
      var old = G.body.maxHp; G.body.maxHp = pools.maxHp; G.maxSp = pools.maxSp;
      if (fill) { G.body.hp = pools.maxHp; G.sp = pools.maxSp; if (G.body.state === 'down') G.body.state = 'idle'; }
      else { G.body.hp = clamp(G.body.hp + Math.max(0, pools.maxHp - old), 0, pools.maxHp); G.sp = Math.min(G.sp, G.maxSp); }
      G.fighter.stats = G.stats; G.fighter.maxHp = G.body.maxHp;
      G.yard = yard(h.className, h.level);
    };
    G.charOf = function () { var h = G.hero; return { className: h.className, archetype: T.growth.classes[h.className].archetype, level: h.level, stats: G.baseStats }; };
    G.canEquip = function (it) { return K.gear.canEquip(T.gear, G.charOf(), it); };
    G.equip = function (index) {
      var h = G.hero, it = h.bag[index]; if (!it) return { ok: false, reason: 'nothing' };
      var slot = it.category, r;
      if (slot === 'charm') { r = K.gear.equip(T.gear, G.charOf(), h.loadout, 'charm', it); if (r.ok) h.bag.splice(index, 1); }
      else {
        r = G.canEquip(it); if (!r.ok) return r;
        var old = h.loadout[slot], loose = slot === 'armor' ? (h.loadout.charms || []).slice() : [];
        h.bag.splice(index, 1); h.loadout[slot] = it; if (old) h.bag.push(old);
        if (slot === 'armor') { h.loadout.charms = loose.splice(0, it.sockets || 0); loose.forEach(function (c) { h.bag.push(c); }); }
      }
      G.recalc(false); return r;
    };
    G.unequip = function (slot, i) { var h = G.hero, it; if (slot === 'charm') it = h.loadout.charms.splice(i, 1)[0]; else { it = h.loadout[slot]; if (slot === 'weapon') return false; h.loadout[slot] = null; if (slot === 'armor') { h.loadout.charms.forEach(function (c) { h.bag.push(c); }); h.loadout.charms = []; } } if (it) h.bag.push(it); G.recalc(false); return true; };
    G.better = function (it) { // rough upgrade check
      var lo = G.hero.loadout; if (it.unidentified || !G.canEquip(it).ok) return false;
      if (it.category === 'weapon') { var a = K.gear.weaponStats(T.gear, it), b = K.gear.weaponStats(T.gear, lo.weapon); return a.power + a.spread / 2 > b.power + b.spread / 2; }
      if (it.category === 'armor' || it.category === 'shield') { var c = lo[it.category]; return !c || it.tier * 20 + it.defenseBonus > c.tier * 20 + c.defenseBonus; }
      if (it.category === 'charm') return (lo.charms || []).length < ((lo.armor || {}).sockets || 0);
      return false;
    };
    G.learnScroll = function (spell, level) {
      var h = G.hero, got = K.spells.learn(T.spells, h.known, h.className, spell, level);
      if (got && h.slots.indexOf(spell) < 0) { var e = h.slots.indexOf(null); if (e >= 0) h.slots[e] = spell; }
      return got;
    };
    G.canLearn = function (spell, level) { var c = K.spells.ceilingFor(T.spells, G.hero.className, spell); return Math.min(c, level) > (G.hero.known[spell] || 0); };
    G.useTool = function (name) {
      var h = G.hero, b = G.body; if (!(h.tools[name] > 0)) return 'You have no ' + name;
      if (name === 'Moonlight Revive') { if (b.state !== 'down') return 'Only for when you are down'; h.tools[name]--; K.actions.revive(T.actions, b, 0.6); G.fighter.status = null; emit('revive'); return null; }
      if (b.state === 'down') return 'You are down';
      if (name === 'Cactus Salve' || name === 'Big Cactus Salve') { if (b.hp >= b.maxHp) return 'Already at full health'; h.tools[name]--; heal(b.maxHp * (name === 'Cactus Salve' ? 0.38 : 0.8)); return null; }
      if (name === 'Canteen Tonic') { if (!G.maxSp) return 'You do not use spell points'; if (G.sp >= G.maxSp) return 'Spell points are full'; h.tools[name]--; G.sp = Math.min(G.maxSp, G.sp + G.maxSp * 0.5); emit('heal', { x: b.x, y: b.y, n: 0, sp: true }); return null; }
      if (name === 'Antidote Tea') { h.tools[name]--; K.status.cure(G.fighter); G.recalc(false); emit('heal', { x: b.x, y: b.y, n: 0 }); return null; }
      return 'That is not for using here';
    };
    G.addTool = function (name, n) { G.hero.tools[name] = (G.hero.tools[name] || 0) + (n || 1); };
    G.moves = function () { var u = ['Sandstorm', 'Mesa Lance']; G.hero.companion.unlocked.forEach(function (m) { if (u.indexOf(m) < 0) u.push(m); }); return u; };

    function emit(type, o) { o = o || {}; o.type = type; G.ev.push(o); }
    function heal(n) { n = Math.round(n * K.status.healMult(T.status, G.fighter)); G.body.hp = Math.min(G.body.maxHp, G.body.hp + n); emit('heal', { x: G.body.x, y: G.body.y, n: n }); }
    G.emit = emit;

    // ---------- floors ----------
    G.startFloor = function (depth, tier) {
      var h = G.hero, area = Math.floor(depth / D.floorsPerArea), A = D.areas[area], last = depth % D.floorsPerArea === D.floorsPerArea - 1;
      var F = { depth: depth, tier: tier, area: area, A: A, last: last, L: expected(depth, tier), time: 0 };
      F.lootDepth = Math.round(F.L / 9);
      F.gen = K.floor.generate(T.floor, 'run' + Math.floor(rnd() * 1e9), { depth: area, lastFloor: last });
      F.yard = yard(h.className, F.L);
      F.bt = JSON.parse(JSON.stringify(T.bestiary));
      F.bt.nest.swarmHealth = monsterStats('swarm', F.yard, tier).maxHp; F.bt.nest.liveCap = 4 + area;
      Object.keys(F.bt.boss.parts).forEach(function (k) { F.bt.boss.parts[k].armor = Math.round(F.yard.hit * 0.08); });
      G.F = F;
      F.rooms = F.gen.rooms.map(function (r) {
        var big = r.kind === 'boss' ? 185 : 0, hw = big || 120 + Math.floor(rnd() * 5) * 14, hh = big || 120 + Math.floor(rnd() * 5) * 14;
        if (r.kind === 'entry' || r.kind === 'rest' || r.kind === 'cache') { hw = 116; hh = 116; }
        return { id: r.id, kind: r.kind, main: r.main, gen: r, x: r.gx * CELL, y: r.gy * CELL, hw: hw, hh: hh, pillars: [], sealed: false, wavesLeft: r.waves, visited: false, seen: false, solved: r.kind !== 'switch', cleared: false };
      });
      F.halls = F.gen.edges.map(function (e, i) {
        var a = F.rooms[e.a], b = F.rooms[e.b], hz = Math.abs(a.y - b.y) < 1, p = hz ? (a.x < b.x ? a : b) : (a.y < b.y ? a : b), q = p === a ? b : a;
        var o = { id: i, a: e.a, b: e.b, horiz: hz, lockedBy: e.lockedBy, switchRoom: null };
        if (hz) { o.x0 = p.x + p.hw - 22; o.x1 = q.x - q.hw + 22; o.y0 = p.y - HALL; o.y1 = p.y + HALL; } else { o.x0 = p.x - HALL; o.x1 = p.x + HALL; o.y0 = p.y + p.hh - 22; o.y1 = q.y - q.hh + 22; }
        return o;
      });
      F.keys = {}; F.items = []; F.boxes = []; F.plates = []; F.traps = []; F.mines = []; F.hazards = []; F.keyItems = []; F.shotsSeen = 0; F.nextFlag = 1;
      F.wobj = K.world.create();
      G.body.x = F.rooms[F.gen.path[0]].x; G.body.y = F.rooms[F.gen.path[0]].y; G.body.state = 'idle'; G.body.invuln = 1.5; G.body.queued = null; G.body.heading = Math.PI / 2;
      G.me = { id: 'p', x: G.body.x, y: G.body.y, alive: true };
      F.players = [G.me];
      F.pack = { players: F.players, enemies: [] }; F.wild = { players: F.players, enemies: [], shots: [] };
      G.buffer = null; G.dodge = 0; G.dodgeCd = 0; G.casting = null; G.held = 0; G.low = false; F.bossSeen = false; F.done = false;
      G.charges = h.className === 'ironback' ? 4 + Math.floor(h.level / 8) : 0; G.chargesMax = G.charges;
      var perKill = 0;
      F.rooms.forEach(function (r) {
        layoutRoom(r);
        if (r.kind === 'switch' && r.main) { for (var s = 0; s < r.gen.switches; s++) { var q = spot(r, 34, 60); F.plates.push({ room: r.id, x: q.x, y: q.y, on: false }); }
          var idx = F.gen.path.indexOf(r.id), nx = F.gen.path[idx + 1]; F.halls.forEach(function (hl) { if (hl.a === r.id && hl.b === nx) hl.switchRoom = r.id; }); } else r.solved = true;
        r.gen.containers.forEach(function (c) { var q = spot(r, 24, 0, true); F.boxes.push({ id: 'b' + F.boxes.length, room: r.id, x: q.x, y: q.y, trapped: c.trapped, hp: 1 }); });
        if (r.kind === 'plain' || r.kind === 'switch') { spawnGroup(r); if (rnd() < 0.35 + area * 0.15) spawnGroup(r, true); }
        if (r.kind === 'plain' && rnd() < 0.35 + area * 0.1) { var kinds = ['blast', 'freeze', 'shock', 'daze', 'snare'], q2 = spot(r, 36, 60); F.traps.push(K.traps.create(T.traps, pick(kinds), { x: q2.x, y: q2.y, hidden: rnd() < 0.35 })); }
        if (r.kind === 'plain' && area >= 1 && rnd() < 0.22) F.traps.push(K.traps.create(T.traps, 'saw', { x: r.x, y: r.y + (rnd() < 0.5 ? -1 : 1) * r.hh * 0.45, angle: 0 }));
        if ((r.kind === 'plain' || r.kind === 'wave') && rnd() < 0.35) { var c0 = spot(r, 40, 40); for (var bt = 0; bt < 30 && (Math.abs(c0.x - r.x) < 82 || Math.abs(c0.y - r.y) < 58); bt++) c0 = spot(r, 40, 40); for (var bi = 0; bi < 3; bi++) { var bx = c0.x + bi * 30 - 30, by = c0.y + (bi % 2) * 22; if (free(r, bx, by, 16) && Math.abs(bx - r.x) > 48 && Math.abs(by - r.y) > 44) K.world.add(F.wobj, 'barrel', { x: bx, y: by, damage: 1, radius: 85 }); } }
        if (r.kind === 'plain' && rnd() < 0.18) { var f = F.nextFlag++, sw = spot(r, 26, 60, true); K.world.add(F.wobj, 'fog', { x: r.x, y: r.y, radius: 95, flag: f, poison: true }); K.world.add(F.wobj, 'attackSwitch', { x: sw.x, y: sw.y, flag: f }); }
        if (r.kind === 'boss') spawnBoss(r);
        if (r.gen.keyFor !== null) F.keyItems.push({ key: r.gen.keyFor, room: r.id, x: r.x, y: r.y });
      });
      // the lost page of this floor, off the main path when there is a side room
      if (h.pages.indexOf(depth) < 0) { var side = F.rooms.filter(function (r) { return !r.main && r.gen.keyFor === null; }); if (!side.length) side = F.rooms.filter(function (r) { return !r.main; }); if (!side.length) side = F.rooms.filter(function (r) { return r.kind === 'plain' || r.kind === 'rest'; }); if (side.length) { var pr = pick(side), pq = spot(pr, 40, 34); F.items.push({ x: pq.x, y: pq.y, item: { category: 'page', page: depth }, t: 0 }); } }
      var q = activeQuest();
      if (q && q.objective.type === 'collect' && q.objective.area === area && h.activeState === 'accepted') for (var i = 0; i < 2; i++) { var cr = pick(F.rooms.filter(function (r) { return r.kind !== 'entry' && r.kind !== 'boss' && r.kind !== 'exit'; })), cq = spot(cr, 30, 30); F.items.push({ x: cq.x, y: cq.y, item: { category: 'quest', name: q.objective.item }, t: 0 }); }
      if (q && q.objective.type === 'escort' && q.objective.area === area && h.activeState === 'accepted') { F.monk = { id: 'monk', x: G.body.x - 30, y: G.body.y + 20, alive: true, hp: G.body.maxHp * 1.6, maxHp: G.body.maxHp * 1.6, heading: 0 }; F.players.push(F.monk); }
      // experience is sized so clearing floors carries a hero to the level the next floor expects
      F.rooms.forEach(function (r) { perKill += r.kind === 'wave' ? r.gen.waves * 3 : 0; });
      allEnemies(true).forEach(function (e) { perKill += D.monsters[e.ck].xp * (e.ck === 'splitter' ? 5 : 1); });
      var L0 = Math.floor(F.L), need = K.growth.expForLevel(T.growth, Math.min(100, Math.ceil(F.L + 2.9))) - K.growth.expForLevel(T.growth, L0);
      F.xpUnit = Math.max(4, need / Math.max(12, perKill));
      h.tier = tier;
      if (F.monk) emit('log', { text: 'The Quiet Monk is walking with you' });
      emit('floor', { depth: depth });
      return F;
    };
    function layoutRoom(r) {
      if (r.kind === 'entry' || r.kind === 'cache' || r.kind === 'rest' || r.kind === 'exit') return;
      var style = Math.floor(rnd() * 5), w = r.hw * 0.52, h = r.hh * 0.52;
      if (r.kind === 'boss') { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { r.pillars.push({ x: r.x + p[0] * 118, y: r.y + p[1] * 118, r: 17 }); }); return; }
      if (style === 0) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { r.pillars.push({ x: r.x + p[0] * w, y: r.y + p[1] * h, r: 15 }); });
      if (style === 1) [-1, 1].forEach(function (p) { r.pillars.push({ x: r.x + p * w, y: r.y + p * h * 0.6, r: 21 }); });
      if (style === 2) r.pillars.push({ x: r.x + w * 0.9 * (rnd() < 0.5 ? -1 : 1), y: r.y + h * 0.9 * (rnd() < 0.5 ? -1 : 1), r: 27 });
      if (style === 3) [[-1, -1], [1, 1], [1, -1]].forEach(function (p) { r.pillars.push({ x: r.x + p[0] * w * 1.05, y: r.y + p[1] * h * 1.05, r: 14 }); });
    }
    function free(r, x, y, rad) {
      if (Math.abs(x - r.x) > r.hw - rad - 4 || Math.abs(y - r.y) > r.hh - rad - 4) return false;
      return !r.pillars.some(function (p) { return Math.hypot(p.x - x, p.y - y) < p.r + rad + 3; });
    }
    // a clear place in a room. away keeps things off the player, edge prefers the walls.
    function spot(r, rad, away, edge) {
      var best = null;
      for (var i = 0; i < 40; i++) {
        var x = r.x + (rnd() * 2 - 1) * (r.hw - rad - 6), y = r.y + (rnd() * 2 - 1) * (r.hh - rad - 6);
        if (!free(r, x, y, rad)) continue;
        if (Math.abs(x - r.x) < 48 && Math.abs(y - r.y) > r.hh - 60 || Math.abs(y - r.y) < 48 && Math.abs(x - r.x) > r.hw - 60) continue; // doorways stay clear
        if (away && G.body && Math.hypot(G.body.x - x, G.body.y - y) < away) continue;
        if (F().keyItems.some(function (k) { return Math.hypot(k.x - x, k.y - y) < 36; })) continue;
        if (edge && Math.abs(x - r.x) < r.hw * 0.55 && Math.abs(y - r.y) < r.hh * 0.55) { best = best || { x: x, y: y }; continue; }
        return { x: x, y: y };
      }
      return best || { x: r.x + 30, y: r.y + 30 };
    }
    function F() { return G.F; }
    function tag(e, kind, room) { var m = monsterStats(kind, G.F.yard, G.F.tier); e.ck = kind; e.room = room; e.cs = m.stats; var w = D.monsters[kind].weak; e.resist = {}; e.resist[w] = -35; if (kind === 'boss') { e.resist.freeze = 75; e.resist.paralysis = 90; e.resist.shock = 75; e.resist.confusion = 100; e.resist.death = 100; e.resist.poison = 40; } return e; }
    function spawnGroup(r, small) {
      var Fl = G.F, sp = Fl.A.spawn, tot = 0, k; for (k in sp) tot += sp[k];
      var roll = rnd() * tot; for (k in sp) { roll -= sp[k]; if (roll < 0) break; }
      var c = spot(r, 34, 95), hp = monsterStats(k, Fl.yard, Fl.tier).maxHp, a = Fl.area, list;
      if (k === 'pack') { K.brain.createPack({ x: c.x, y: c.y, count: small ? 2 : 3 + (rnd() < a * 0.25 ? 1 : 0), maxHp: hp }).forEach(function (e) { inRoom(e, r); e.anchor = { x: e.x, y: e.y }; Fl.pack.enemies.push(tag(e, 'pack', r.id)); }); return; }
      if (k === 'phantom') list = K.bestiary.createPhantom(Fl.bt, { x: c.x, y: c.y, maxHp: hp, decoys: small ? 1 : 2 });
      else if (k === 'splitter') { list = [K.bestiary.createSplitter(Fl.bt, { x: c.x, y: c.y, maxHp: hp })]; }
      else if (k === 'nest') list = [K.bestiary.create('nest', { x: c.x, y: c.y, maxHp: hp })];
      else { list = []; var n = small ? 1 : 2 + (rnd() < a * 0.2 ? 1 : 0); for (var i = 0; i < n; i++) list.push(K.bestiary.create(k, { x: c.x + (i - 1) * 34, y: c.y + (i % 2) * 24, maxHp: hp })); }
      list.forEach(function (e) { inRoom(e, r); Fl.wild.enemies.push(tag(e, k, r.id)); });
    }
    function spawnBoss(r) {
      var Fl = G.F, m = monsterStats('boss', Fl.yard, Fl.tier), b = K.bestiary.createBoss(Fl.bt, { x: r.x, y: r.y - 40 });
      var per = m.maxHp; b.coreMax = b.core = Math.round(per * 0.58); var s = b.coreMax;
      Object.keys(b.parts).forEach(function (k) { b.parts[k].maxHp = b.parts[k].hp = Math.round(per * 0.14); s += b.parts[k].maxHp; });
      b.maxHp = b.hp = s; b.big = 40; Fl.wild.enemies.push(tag(b, 'boss', r.id)); Fl.boss = b;
    }
    function inRoom(e, r) { var m = e.ck === 'boss' ? 52 : 16; e.x = clamp(e.x, r.x - r.hw + m, r.x + r.hw - m); e.y = clamp(e.y, r.y - r.hh + m, r.y + r.hh - m); r.pillars.forEach(function (p) { pushOut(e, p, e.ck === 'boss' ? 20 : 12); }); }
    function pushOut(e, p, rad) { var dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy), m = p.r + rad; if (d < m) { if (d < 0.01) { dx = 1; d = 1; dy = 0; } e.x = p.x + dx / d * m; e.y = p.y + dy / d * m; } }

    function hallBlocked(h) { var Fl = G.F; if (h.lockedBy !== null && !Fl.keys[h.lockedBy]) return 'key'; if (h.switchRoom !== null && !Fl.rooms[h.switchRoom].solved) return 'switch'; if (Fl.rooms[h.a].sealed || Fl.rooms[h.b].sealed) return 'sealed'; return null; }
    G.hallBlocked = hallBlocked;
    function roomAt(p, m) { var R = G.F.rooms; for (var i = 0; i < R.length; i++) { var r = R[i]; if (Math.abs(p.x - r.x) <= r.hw - (m || 0) && Math.abs(p.y - r.y) <= r.hh - (m || 0)) return r; } return null; }
    G.roomAt = roomAt;
    function walkable(p, m) {
      if (m === undefined) m = 13;
      var R = G.F.rooms, H = G.F.halls, i;
      for (i = 0; i < R.length; i++) { var r = R[i]; if (Math.abs(p.x - r.x) <= r.hw - m && Math.abs(p.y - r.y) <= r.hh - m) return true; }
      for (i = 0; i < H.length; i++) { var h = H[i], mx = h.horiz ? 0 : m, my = h.horiz ? m : 0; if (p.x >= h.x0 + mx && p.x <= h.x1 - mx && p.y >= h.y0 + my && p.y <= h.y1 - my && !hallBlocked(h)) return true; }
      return false;
    }
    G.walkable = walkable;
    function clear(a, b) { var d = dist(a, b), n = Math.ceil(d / 14); for (var i = 1; i < n; i++) if (!walkable({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }, 2)) return false; return true; }
    function allEnemies(all) { return G.F.pack.enemies.concat(G.F.wild.enemies).filter(function (e) { return e.hp > 0 && e.state !== 'gone' && e.state !== 'dying' && (all || true); }); }
    G.enemies = allEnemies;
    function foesNear(range) { return allEnemies().filter(function (e) { return dist(e, G.body) <= range && clear(G.body, e); }); }
    function sizeOf(e) { return e.ck === 'boss' ? 44 : e.ck === 'nest' ? 16 : e.ck === 'splitter' ? 5 + (e.size || 1) * 5 : 10; }
    G.sizeOf = sizeOf;

    // ---------- hurting things ----------
    function hurtEnemy(e, amt, o) {
      o = o || {}; amt = Math.round(amt); if (amt <= 0 || e.hp <= 0 || e.state === 'gone' || e.state === 'dying') return;
      var Fl = G.F, evs, before = e.hp;
      if (e.state === 'dormant') wake(e);
      if (e.ck === 'pack') evs = K.brain.hurt(Fl.pack, T.brain, e, amt, G.body.x, G.body.y);
      else evs = K.bestiary.hurt(Fl.wild, Fl.bt, e, amt, o);
      evs.forEach(function (v) {
        if (v.type === 'whiff') emit('word', { x: e.x, y: e.y, text: 'miss', tone: 'dim' });
        if (v.type === 'decoyPop') { emit('burst', { x: e.x, y: e.y, kind: 'puff' }); emit('word', { x: e.x, y: e.y, text: 'a trick!', tone: 'dim' }); }
        if (v.type === 'partBroken') { emit('log', { text: 'Broke the ' + { leftClaw: 'left arm', rightClaw: 'right arm', jaw: 'jaw' }[v.part] }); emit('burst', { x: e.x, y: e.y, kind: 'blast' }); emit('shake', { n: 0.5 }); emit('sfx', { n: 'break' }); }
      });
      if (e.decoyOf) return;
      Fl.wild.enemies.forEach(function (n) { if (!n.ck) { tag(n, n.kind, e.room); inRoom(n, Fl.rooms[e.room]); } });
      var lost = Math.max(0, before - Math.max(0, e.hp));
      if (lost > 0 || e.ck === 'boss') { emit('dmg', { x: e.x, y: e.y, n: lost, id: e.id, crit: o.crit, tall: e.ck === 'boss' }); if (!o.comeback) G.meter = K.comeback.chargeDealt(T.comeback, { meter: G.meter }, Math.min(3, lost / G.F.yard.hit) * 85, false); }
      if (e.hp <= 0) killed(e);
    }
    function wake(e) { if (e.ck === 'pack') { e.state = 'idle'; } else { e.target = 'p'; e.state = { flyer: 'drift', gunner: 'approach', phantom: 'stalk', splitter: 'ooze', nest: 'spawning', boss: 'fight' }[e.kind] || e.state; if (e.kind === 'flyer') e.z = G.F.bt.flyer.hoverHeight; } }
    function killed(e) {
      if (e.counted) return; e.counted = true;
      var Fl = G.F, h = G.hero, m = D.monsters[e.ck], gain = Math.max(1, Math.round(m.xp * Fl.xpUnit * clamp(1.15 - (h.level - Fl.L) * 0.13, 0.08, 1.7)));
      h.kills++; h.exp += gain; emit('kill', { x: e.x, y: e.y, ck: e.ck, id: e.id });
      progress('kill', e.ck);
      levelCheck();
      if (m.loot) {
        for (var i = 0; i < Math.max(1, Math.floor(m.drop)); i++) if (m.drop >= 1 || rnd() < m.drop) { var it = K.loot.rollEnemy(T.loot, G.ch, m.loot, { depth: Fl.lootDepth, specialVariant: e.ck === 'boss' }); if (it) dropItem(K.economy.maybeUnidentified(T.economy, it.category === 'weapon' ? it : null, G.ch) || it, e.ck === 'boss' ? Fl.rooms[e.room].x : e.x, e.ck === 'boss' ? Fl.rooms[e.room].y : e.y, e.ck === 'boss'); }
      }
      if (e.ck === 'boss') {
        for (var c = 0; c < 5; c++) dropItem({ category: 'currency', amount: Math.round(40 + Fl.L * 6) }, Fl.rooms[e.room].x, Fl.rooms[e.room].y, true);
        dropItem({ category: 'weapon', family: D.classes[h.className].weapon, tier: clamp(Fl.lootDepth + 1, 0, 6), refine: 2, bonuses: [], special: { name: pick(T.loot.specials), strength: 2 } }, Fl.rooms[e.room].x, Fl.rooms[e.room].y, true);
        allEnemies().forEach(function (o) { if (o.room === e.room) hurtEnemy(o, 1e6, { area: true }); });
        Fl.hazards = []; Fl.wild.shots = []; Fl.exitShut = true; h.flags['boss' + Fl.area] = true; progress('boss', Fl.area);
        emit('bossDown', { area: Fl.area, x: e.x, y: e.y });
      }
    }
    function levelCheck() {
      var h = G.hero, lv = K.growth.levelForExp(T.growth, h.exp);
      if (lv > h.level) { h.level = lv; G.recalc(false); if (G.body.state !== 'down') { G.body.hp = G.body.maxHp; G.sp = G.maxSp; } emit('level', { level: lv, x: G.body.x, y: G.body.y }); }
    }
    function dropItem(it, x, y, far) { it = dress(it, G.F.L); if (!it) return; var a = rnd() * TAU, r = (far ? 62 : 14) + rnd() * 30, p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }; if (!walkable(p)) p = { x: x, y: y }; var rm = roomAt(p); if (rm) rm.pillars.forEach(function (q) { pushOut(p, q, 14); }); G.F.items.push({ x: p.x, y: p.y, fx: x, fy: y, item: it, t: 0 }); if (it.rare) emit('sfx', { n: 'rare' }); }
    function activeQuest() { var id = G.hero.active; return id ? D.quests.filter(function (q) { return q.id === id; })[0] : null; }
    G.activeQuest = activeQuest;
    function progress(type, what) {
      var h = G.hero, q = activeQuest(); if (!q || h.activeState !== 'accepted') return; var o = q.objective;
      if (o.type !== type) return;
      if (type === 'kill' && o.kind !== what) return; if (type === 'boss' && o.area !== what) return; if (type === 'collect' && o.item !== what) return;
      h.progress++; if (h.progress >= o.count) { K.guild.finish(h, true, h.played - (h.activeSince || 0)); emit('banner', { text: 'Quest done. See Clerk Rue.', tone: 'gold' }); emit('sfx', { n: 'quest' }); }
    }

    function hurtPlayer(who, amt, fx, fy, down) {
      amt = Math.max(1, Math.round(amt));
      if (who === 'monk') { var m = G.F.monk; if (!m || !m.alive) return; m.hp -= amt; emit('dmg', { x: m.x, y: m.y, n: amt, id: 'monk', bad: true }); if (m.hp <= 0) { m.alive = false; emit('log', { text: 'The monk has fallen. Try again on another floor.' }); emit('banner', { text: 'The monk has fallen' }); } return; }
      var b = G.body; if (b.state === 'down' || G.scene) return;
      var r = K.actions.hit(T.actions, b, amt, fx, fy, down); if (r === 'ignored') return;
      emit('dmg', { x: b.x, y: b.y, n: amt, id: 'p', bad: true }); emit('sfx', { n: 'hurt' }); emit('shake', { n: Math.min(0.6, amt / b.maxHp * 2) });
      G.meter = K.comeback.chargeTaken(T.comeback, { meter: G.meter }, amt / b.maxHp * 950);
      if (r !== 'flinch' && G.casting) { G.casting = null; emit('word', { x: b.x, y: b.y, text: 'interrupted', tone: 'dim' }); }
      if (r === 'down') {
        G.casting = null; var act = K.companion.trigger(T.companion, G.hero.companion, 'death');
        if (act && act.fired) { K.actions.revive(T.actions, b, 0.4); emit('log', { text: G.hero.companion.form + ' got you back up' }); emit('revive'); }
        else { G.me.alive = false; G.hero.falls++; K.companion.onPlayerDeath(T.companion, G.hero.companion); emit('down'); }
      } else if (b.hp < b.maxHp * T.companion.lowHealthShare && !G.low) { G.low = true; companionAct('lowHealth'); }
      if (b.hp > b.maxHp * 0.5) G.low = false;
    }
    function companionAct(evn) {
      var c = K.companion.trigger(T.companion, G.hero.companion, evn); if (!c || !c.fired) return; var n = G.hero.companion.form;
      if (c.action === 'heal') { heal(G.body.maxHp * 0.15 * c.strength); emit('log', { text: n + ' healed you' }); }
      else if (c.action === 'invulnerable') { G.body.invuln = 2.5; emit('log', { text: n + ' shielded you' }); }
      else { K.status.apply(T.status, G.fighter, c.action, Math.round(12 * c.strength), { duration: 40 }); G.recalc(false); emit('log', { text: n + (c.action === 'powerUp' ? ' raised your power' : ' raised your guard') }); }
      emit('companion', { action: c.action });
    }
    function strikeBy(e, targetId, o) {
      o = o || {}; if (!e) return; var Fl = G.F;
      if (e.status && e.status.harm.confusion) { var v = allEnemies().filter(function (x) { return x !== e && dist(x, e) < 70; })[0]; if (v) hurtEnemy(v, D.monsters[e.ck].share * 12 * Fl.yard.hit, { area: true }); return; }
      var c = JSON.parse(JSON.stringify(e.cs)); if (e.status) { var f = { stats: c, status: e.status }; c.power = K.status.statWith(f, 'power'); }
      var foe = { stats: c, isPlayer: false, x: e.x, y: e.y }, tgt = targetId === 'monk' ? Fl.monk : G.body;
      if (targetId !== 'monk' && (G.body.invuln > 0 || G.body.state === 'down')) { if (G.dodge > 0) emit('word', { x: G.body.x, y: G.body.y, text: 'dodged', tone: 'blue' }); return; }
      var me = { stats: { evasion: G.stats.evasion, defense: G.stats.defense }, family: 'wild' };
      if (!o.sure) { var h = K.combat.rollHit(T.combat, foe, me, { kind: 'quick' }, rnd); if (!h.hit) { emit('word', { x: tgt.x, y: tgt.y, text: 'miss', tone: 'dim' }); return; } }
      var d = K.combat.rollDamage(T.combat, foe, me, { kind: 'quick', scale: (o.scale || 1) * (e.powerMult || 1) }, rnd);
      hurtPlayer(targetId, d.total, e.x, e.y, o.down);
    }

    // ---------- the hero's own actions ----------
    function face(list, range) { var b = G.body, best = null, bd = range; list.forEach(function (e) { var d = dist(e, b) - sizeOf(e); if (d < bd) { bd = d; best = e; } }); if (best) b.heading = Math.atan2(best.y - b.y, best.x - b.x); return best; }
    function swing(kind, step) {
      var b = G.body, w = G.weapon || { family: 'blade', spread: 0, bonuses: [] }, targets, ranged = w.ranged;
      var me = { stats: G.stats, isPlayer: true, weapon: w, x: b.x, y: b.y };
      if (ranged) {
        var vis = foesNear(T.actions.lockRange), t = K.actions.lockOn(T.actions, b, vis);
        targets = t ? [t] : [];
        if (t && w.family === 'scattergun') targets = vis.filter(function (e) { return dist(e, t) < 60 || (dist(e, b) < 150 && Math.abs(wrap(Math.atan2(e.y - b.y, e.x - b.x) - b.heading)) < 0.5); }).slice(0, 4);
        emit('tracer', { x: b.x, y: b.y, x2: t ? t.x : b.x + Math.cos(b.heading) * 220, y2: t ? t.y : b.y + Math.sin(b.heading) * 220, kind: w.family });
      } else {
        var reach = w.family === 'pike' ? 20 : w.family === 'staff' ? 8 : 0;
        targets = allEnemies().filter(function (e) { return K.actions.inArc(T.actions, b, e, reach + sizeOf(e)); });
      }
      emit('sfx', { n: ranged ? 'shot' : 'swing' });
      targets.forEach(function (e) {
        var foe = { stats: e.cs, family: D.monsters[e.ck].family, x: e.x, y: e.y };
        if (e.status) { var f = { stats: e.cs, status: e.status }; foe.stats = Object.assign({}, e.cs, { defense: K.status.statWith(f, 'defense') }); }
        if (e.ck === 'flyer' && e.z > 34 && !ranged && w.family !== 'pike') { emit('word', { x: e.x, y: e.y, text: 'too high', tone: 'dim' }); return; }
        var h = K.combat.rollHit(T.combat, me, foe, { kind: kind, comboStep: step, ranged: ranged }, rnd);
        if (!h.hit) { emit('word', { x: e.x, y: e.y, text: 'miss', tone: 'dim' }); return; }
        var scale = w.family === 'twinKnives' ? 1.05 : w.family === 'scattergun' ? 0.75 : ranged ? 0.82 : w.family === 'pike' ? 0.95 : 1;
        var d = K.combat.rollDamage(T.combat, me, foe, { kind: kind, weapon: w, scale: scale }, rnd), part = bossPart(e);
        if (e.status) d.total += K.status.onHit(T.status, e, d.total);
        emit('hit', { x: e.x, y: e.y, heading: b.heading, kind: kind });
        hurtEnemy(e, d.total, { part: part, crit: d.parts[0].crit });
        if (kind === 'special' && w.special && e.hp > 0 && e.state !== 'gone') special(e, w);
      });
      var hx = b.x + Math.cos(b.heading) * 34, hy = b.y + Math.sin(b.heading) * 34, Fl = G.F;
      Fl.boxes.forEach(function (x) { if (x.hp > 0 && (K.actions.inArc(T.actions, b, x, 12))) smash(x); });
      Fl.traps.forEach(function (tr) { if (tr.state !== 'spent' && tr.state !== 'broken' && !tr.hidden && tr.kind !== 'saw' && K.actions.inArc(T.actions, b, tr, 6)) { K.traps.strike(tr); emit('burst', { x: tr.x, y: tr.y, kind: 'spark' }); emit('sfx', { n: 'break' }); progress('trap'); } });
      worldEvents(K.world.hitAt(T.world, Fl.wobj, hx, hy, G.yard.hit, 38));
      if (ranged && targets[0] === undefined) Fl.wobj.objects.forEach(function (o) { if (o.kind === 'barrel' && o.state === 'whole' && dist(o, b) < 220 && Math.abs(wrap(Math.atan2(o.y - b.y, o.x - b.x) - b.heading)) < 0.2 && clear(b, o)) K.world.hitAt(T.world, Fl.wobj, o.x, o.y, 1, 4); });
    }
    function bossPart(e) { if (e.ck !== 'boss') return null; var o = Object.keys(e.parts).filter(function (k) { return !e.parts[k].broken; }); return o.length && rnd() < 0.62 ? pick(o) : null; }
    function wrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
    function special(e, w) {
      var me = { hp: G.body.hp, maxHp: G.body.maxHp, sp: G.sp, maxSp: G.maxSp, exp: G.hero.exp }, before = e.hp;
      var px = { hp: e.hp, maxHp: e.maxHp, sp: 60, level: G.F.L, boss: e.ck === 'boss', resist: e.resist, status: e.status };
      var r = K.specials.fire(T.specials, w, me, px, { tier: G.F.tier + Math.floor(G.F.L / 12), statusTuning: T.status }, rnd);
      e.status = px.status; if (!r.fired) return;
      G.body.hp = me.hp; G.sp = Math.min(G.maxSp, me.sp); G.hero.exp = me.exp; levelCheck();
      emit('word', { x: e.x, y: e.y, text: w.special.name, tone: 'blue' });
      if (px.hp < before) hurtEnemy(e, before - px.hp, {});
    }
    function smash(x) {
      x.hp = 0; emit('burst', { x: x.x, y: x.y, kind: 'wood' }); emit('sfx', { n: 'break' }); emit('boxGone', { id: x.id });
      if (x.trapped) { emit('burst', { x: x.x, y: x.y, kind: 'blast' }); if (dist(x, G.body) < 80) hurtPlayer('p', G.body.maxHp * 0.1, x.x, x.y); return; }
      var it = K.loot.rollContainer(T.loot, G.ch, { depth: G.F.lootDepth }); if (it) dropItem(it, x.x, x.y);
    }
    function worldEvents(list) {
      list.forEach(function (v) {
        if (v.type === 'hurt') { if (v.target === 'monk') hurtPlayer('monk', G.F.monk.maxHp * 0.15, G.body.x, G.body.y); else hurtPlayer('p', G.body.maxHp * 0.2, G.body.x + 1, G.body.y, false); }
        if (v.type === 'hurtEnemy') { var e = allEnemies().filter(function (x) { return x.id === v.target; })[0]; if (e) hurtEnemy(e, G.F.yard.hit * 2.6, { area: true }); }
        if (v.type === 'explode') { emit('burst', { x: v.x, y: v.y, kind: 'blast', r: v.radius }); emit('shake', { n: 0.6 }); emit('sfx', { n: 'boom' }); G.F.boxes.forEach(function (b) { if (b.hp > 0 && dist(b, v) < v.radius) smash(b); }); }
        if (v.type === 'poison' && v.target === 'p' && G.body.state !== 'down') G.body.hp = Math.max(1, G.body.hp - G.body.maxHp * v.share);
        if (v.type === 'switchHit') { emit('sfx', { n: 'switch' }); emit('log', { text: 'The fumes clear' }); }
      });
    }
    function startCast(name) {
      var b = G.body, h = G.hero; if (!name || b.state === 'down' || G.casting) return;
      if (name === 'Blast Charge' || name === 'Frost Charge') { if (G.charges <= 0) { emit('toast', { text: 'Out of charges. More on the next floor.' }); return; } G.charges--; G.F.mines.push({ x: b.x, y: b.y, t: 0.9, kind: name === 'Blast Charge' ? 'blast' : 'frost' }); emit('sfx', { n: 'switch' }); return; }
      var sp = T.spells.spells[name]; if (G.sp < sp.cost) { emit('toast', { text: 'Not enough spell points' }); emit('sfx', { n: 'no' }); return; }
      if (sp.school !== 'support') face(foesNear(T.spells.boltRange * 0.8), 400);
      G.casting = { name: name, left: K.spells.castTime(T.spells, name, T.growth.classes[h.className].archetype), total: 1 }; G.casting.total = G.casting.left; emit('cast', { name: name }); emit('sfx', { n: 'cast' });
    }
    function finishCast(name) {
      var b = G.body, sp = T.spells.spells[name], lv = G.hero.known[name] || 1, h = G.hero, boost = G.weapon && G.weapon.family === 'staff' ? 1.15 + 0.05 * h.loadout.weapon.tier : 1;
      var me = { id: 'p', x: b.x, y: b.y, sp: G.sp, stats: G.stats, boost: boost, hp: b.hp, maxHp: b.maxHp, status: G.fighter.status }, pool, aim;
      if (sp.school === 'support') pool = [me].concat(G.F.monk && G.F.monk.alive ? [G.F.monk] : []);
      else { var vis = foesNear(T.spells.boltRange); pool = vis.map(function (e) { return { id: e.id, x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp, resist: e.resist, status: e.status, boss: e.ck === 'boss', stats: e.cs, ref: e, before: e.hp }; });
        var t = null, bd = 1e9; vis.forEach(function (e) { var d = dist(e, b) + Math.abs(wrap(Math.atan2(e.y - b.y, e.x - b.x) - b.heading)) * 90; if (d < bd) { bd = d; t = e; } });
        aim = t ? { x: t.x, y: t.y } : { x: b.x + Math.cos(b.heading) * 150, y: b.y + Math.sin(b.heading) * 150 }; }
      var res = K.spells.cast(T.spells, T.status, name, lv, me, aim || me, pool, rnd); if (!res.ok) return;
      G.sp = me.sp; G.fighter.status = me.status;
      emit('spell', { name: name, sp: sp, x: b.x, y: b.y, aim: aim, r: K.spells.radius(T.spells, name, lv), element: sp.element }); emit('sfx', { n: sp.school === 'support' ? 'heal' : sp.element === 'frost' ? 'ice' : sp.element === 'spark' ? 'zap' : 'fire' });
      if (sp.school === 'support') { if (sp.kind === 'heal') { G.body.hp = me.hp; var r0 = res.results[0]; emit('heal', { x: b.x, y: b.y, n: r0 ? r0.healed : 0 }); } G.recalc(false); return; }
      pool.forEach(function (p) { p.ref.status = p.status; });
      res.results.forEach(function (r) { var p = pool.filter(function (q) { return q.id === r.id; })[0]; if (!p) return; var d = r.damage || (p.hp <= 0 ? p.before : 0); if (p.boss) { if (d) hurtEnemy(p.ref, d, { part: bossPart(p.ref), area: true }); } else if (d) hurtEnemy(p.ref, d, { area: true }); if (r.status && r.status.applied) emit('word', { x: p.x, y: p.y, text: sp.status || sp.kind === 'powerDown' && 'weaker' || 'brittle', tone: 'blue' }); });
    }
    function comeback() {
      if (G.meter < T.comeback.meterMax || G.body.state === 'down') { emit('toast', { text: 'The bell is not full yet' }); return; }
      var h = G.hero, mv = T.comeback.moves[h.move] ? h.move : 'Sandstorm', m = T.comeback.moves[mv], b = G.body; G.meter = 0;
      var pw = Math.max(K.comeback.movePower(T.comeback, mv, h.level) * 0.6, G.yard.hit * 5.5);
      emit('comeback', { move: mv, x: b.x, y: b.y, heading: b.heading, r: m.radius || m.length }); emit('sfx', { n: 'boom' }); emit('shake', { n: 0.9 }); b.invuln = Math.max(b.invuln, 1);
      if (m.type === 'strikeArea') foesNear(m.radius + 40).forEach(function (e) { hurtEnemy(e, pw, { area: true, comeback: true, part: bossPart(e) }); });
      if (m.type === 'strikeLine') { face(foesNear(m.length), m.length); foesNear(m.length + 40).forEach(function (e) { var dx = e.x - b.x, dy = e.y - b.y, al = dx * Math.cos(b.heading) + dy * Math.sin(b.heading), sd = Math.abs(dx * Math.sin(b.heading) - dy * Math.cos(b.heading)); if (al > -10 && sd < m.width + sizeOf(e)) hurtEnemy(e, pw * 1.3, { area: true, comeback: true, part: bossPart(e) }); }); }
      if (m.type === 'healParty') { heal(b.maxHp); K.status.cure(G.fighter); }
      if (m.type === 'guardParty') b.invuln = 6;
    }

    // ---------- one frame of the dungeon ----------
    // input: { x, y, press, dodge, cast, comeback }
    G.step = function (dt, input) {
      var Fl = G.F, b = G.body, h = G.hero; h.played += dt; Fl.time += dt;
      if (G.scene) return;
      if (input.press) G.buffer = { k: input.press, t: 0.32 };
      if (G.buffer) { G.buffer.t -= dt; if (G.buffer.t <= 0) G.buffer = null; }
      K.status.tick(T.status, G.fighter, dt).forEach(function (v) { if (v.type === 'poisonTick') { b.hp = Math.max(1, b.hp - v.damage); emit('dmg', { x: b.x, y: b.y, n: v.damage, id: 'p', bad: true }); } if (v.type === 'end') G.recalc(false); });
      G.fighter.hp = b.hp;
      var act = K.status.canAct(T.status, G.fighter), ox = b.x, oy = b.y, stick = K.status.steerInput(G.fighter, input.x || 0, input.y || 0);
      if (G.held > 0) { G.held -= dt; stick = { x: 0, y: 0 }; }
      b.speedMult = K.status.speedMult(T.status, G.fighter);
      G.dodgeCd -= dt;
      if (input.dodge && act && G.dodgeCd <= 0 && b.state !== 'down' && b.state !== 'knockdown' && G.held <= 0) {
        var m = Math.hypot(stick.x, stick.y), a = m > 0.1 ? Math.atan2(stick.y, stick.x) : b.heading; b.heading = a; G.dodge = 0.24; G.dodgeCd = 0.75; b.invuln = Math.max(b.invuln, 0.34); b.state = 'idle'; b.chain = 0; b.queued = null; b.phase = null; G.casting = null; G.buffer = null; emit('dodge', { x: b.x, y: b.y }); emit('sfx', { n: 'dodge' });
      }
      if (input.cast && act) startCast(input.cast); if (input.comeback) comeback();
      if (G.casting) { G.casting.left -= dt; stick = { x: 0, y: 0 }; if (!act || b.state === 'down') G.casting = null; else if (G.casting.left <= 0) { var nm = G.casting.name; G.casting = null; finishCast(nm); } }
      if (G.dodge > 0) { G.dodge -= dt; b.x += Math.cos(b.heading) * 400 * dt; b.y += Math.sin(b.heading) * 400 * dt; b.invuln -= dt; }
      else if (b.state !== 'down') {
        var press = G.buffer && !G.casting ? G.buffer.k : null, was = b.queued, st = b.state;
        if (press && b.state !== 'attack' && act) { var rg = G.weapon && G.weapon.ranged; face(foesNear(rg ? T.actions.lockRange : 95), rg ? T.actions.lockRange : 60) || (Math.hypot(stick.x, stick.y) > 0.2 && (b.heading = Math.atan2(stick.y, stick.x))); }
        K.actions.tick(T.actions, b, G.casting || (b.state === 'attack' && (b.queued || G.buffer)) ? { x: 0, y: 0 } : stick, press, dt, act).forEach(function (v) {
          if (v.type === 'swingStart') { G.buffer = null; emit('swing', { kind: v.kind, step: v.step }); if (v.step > 0) { var r2 = G.weapon && G.weapon.ranged; face(foesNear(r2 ? T.actions.lockRange : 95), r2 ? T.actions.lockRange : 60); } }
          if (v.type === 'active') swing(v.kind, v.step);
        });
        if (b.queued && !was) G.buffer = null;
      }
      // walls and pillars
      if (!walkable(b)) { var nx = b.x, ny = b.y; if (walkable({ x: nx, y: oy })) b.y = oy; else if (walkable({ x: ox, y: ny })) b.x = ox; else { b.x = ox; b.y = oy; } if (!walkable(b)) { var hr = roomAt(b, 0) || nearestRoom(b); b.x += (hr.x - b.x) * Math.min(1, dt * 3); b.y += (hr.y - b.y) * Math.min(1, dt * 3); } }
      var here = roomAt(b); if (here) here.pillars.forEach(function (p) { pushOut(b, p, 12); });
      Fl.wobj.objects.forEach(function (o) { if (o.kind === 'barrel' && o.state === 'whole') pushOut(b, { x: o.x, y: o.y, r: 10 }, 11); });
      G.vx = (b.x - ox) / dt; G.vy = (b.y - oy) / dt; G.me.x = b.x; G.me.y = b.y; G.me.alive = b.state !== 'down';
      G.effects.forEach(function (f) { if (b.state === 'down') return; if (f.effect === 'regenHp') b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.005 * f.perSecond * dt); if (f.effect === 'regenSp') G.sp = Math.min(G.maxSp, G.sp + G.maxSp * 0.01 * f.perSecond * dt); });
      if (b.state !== 'down') { G.sp = Math.min(G.maxSp, G.sp + G.maxSp * 0.014 * dt); if (h.className === 'ironback') b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.008 * dt); }
      monkStep(dt); enemyStep(dt); hazardStep(dt); trapStep(dt); pickups(dt); roomsStep(dt);
      K.companion.tickMeter(T.companion, h.companion, dt);
    };
    function nearestRoom(p) { var R = G.F.rooms, best = R[0]; R.forEach(function (r) { if (dist(r, p) < dist(best, p)) best = r; }); return best; }
    function monkStep(dt) { var m = G.F.monk; if (!m || !m.alive) return; var d = dist(m, G.body); if (d > 46) { var a = Math.atan2(G.body.y - m.y, G.body.x - m.x), s = Math.min(d > 130 ? 190 : 125, (d - 40) * 5), ox = m.x, oy = m.y; m.heading = a; m.x += Math.cos(a) * s * dt; m.y += Math.sin(a) * s * dt; if (!walkable(m, 10)) { if (walkable({ x: ox, y: m.y }, 10)) m.x = ox; else if (walkable({ x: m.x, y: oy }, 10)) m.y = oy; else { m.x = ox; m.y = oy; } } if (d > 330) { m.x = G.body.x; m.y = G.body.y; } m.moving = true; var r = roomAt(m); if (r) r.pillars.forEach(function (p) { pushOut(m, p, 11); }); } else m.moving = false; }
    function enemyStep(dt) {
      var Fl = G.F, b = G.body, parked = [], lockP = [], lockW = [];
      function gate(world, lock) {
        world.enemies = world.enemies.filter(function (e) {
          if (e.state === 'gone') return false; var r = Fl.rooms[e.room];
          if (r && Math.abs(r.x - b.x) + Math.abs(r.y - b.y) > CELL * 1.25) { lock.push(e); return false; }
          e.px = e.x; e.py = e.y; if (e.ck === 'flyer') { if (e.state === 'dive' && e.diveTo) { var dv = { x: e.diveTo.x, y: e.diveTo.y, ck: 'flyer' }; inRoom(dv, r); e.diveT = (e.diveT || 0) + dt; e.diveTo = e.diveT > 1.6 ? { x: e.x, y: e.y } : { x: dv.x, y: dv.y }; } else e.diveT = 0; }
          if (e.status) { K.status.tick(T.status, e, dt).forEach(function (v) { if (v.type === 'poisonTick') emit('dmg', { x: e.x, y: e.y, n: v.damage, id: e.id }); }); if (e.hp > 0 && (!K.status.canAct(T.status, e) || (e.status.harm.slow && rnd() < 0.4))) { lock.push(e); return false; } }
          return true;
        });
      }
      gate(Fl.pack, lockP); gate(Fl.wild, lockW);
      var pe = K.brain.tick(Fl.pack, T.brain, dt, rnd), we = K.bestiary.tick(Fl.wild, Fl.bt, dt, rnd);
      Fl.pack.enemies = Fl.pack.enemies.concat(lockP); Fl.wild.enemies = Fl.wild.enemies.concat(lockW);
      Fl.wild.enemies.forEach(function (e) { if (!e.ck) { var n = Fl.wild.enemies.filter(function (x) { return x.id === e.nestId; })[0]; tag(e, 'swarm', n ? n.room : 0); } });
      var by = {}; Fl.pack.enemies.concat(Fl.wild.enemies).forEach(function (e) { by[e.id] = e; });
      pe.concat(we).forEach(function (v) {
        var e = by[v.enemy];
        if (v.type === 'strike' && e) strikeBy(e, v.target);
        if (v.type === 'shotHit' && e) strikeBy(e, v.target, {});
        if (v.type === 'shot') emit('sfx', { n: 'pew' });
        if (v.type === 'howl') { emit('sfx', { n: 'howl' }); emit('ring', { x: e.x, y: e.y, r: 60, tone: 'red' }); }
        if (v.type === 'curse' && v.target === 'p') { var r = K.status.apply(T.status, G.fighter, v.kind, v.value, { duration: 16 }); if (r.applied && r.reason === 'new') { emit('log', { text: 'The grieving pack cursed your ' + (v.kind === 'guardDown' ? 'guard' : 'power') }); G.recalc(false); } }
        if (v.type === 'phase' && e) { emit('banner', { text: v.phase === 1 ? 'It is angry' : 'It is desperate', tone: 'red' }); emit('sfx', { n: 'roar' }); emit('shake', { n: 0.7 }); }
        if (v.type === 'attack' && e) bossAttack(e, v.attack);
        if (v.type === 'reveal') emit('sfx', { n: 'reveal' });
      });
      // keep the crowd in its room and off each other
      var list = allEnemies();
      list.forEach(function (e) {
        if (e.ck === 'splitter' || e.ck === 'pack') list.forEach(function (o) { if (o !== e && o.room === e.room) { var dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy); if (d < 20 && d > 0.01) { e.x += dx / d * 30 * dt; e.y += dy / d * 30 * dt; } } });
        inRoom(e, Fl.rooms[e.room]);
        if (e.ck === 'boss') { var dd = dist(e, b); if (dd < 46 && dd > 0.1) { var ux = (b.x - e.x) / dd, uy = (b.y - e.y) / dd, np = { x: e.x + ux * 46, y: e.y + uy * 46 }; if (walkable(np)) { b.x = np.x; b.y = np.y; } } }
      });
      Fl.wild.shots = Fl.wild.shots.filter(function (s) { if (!walkable(s, 3)) return false; var r = roomAt(s); return !(r && r.pillars.some(function (p) { return Math.hypot(p.x - s.x, p.y - s.y) < p.r; })); });
    }
    function bossAttack(e, kind) {
      var b = G.body, Fl = G.F, a = Math.atan2(b.y - e.y, b.x - e.x), rage = 1 - e.phase * 0.13;
      emit('bossMove', { kind: kind });
      if (kind === 'swipe') Fl.hazards.push({ shape: 'cone', x: e.x, y: e.y, r: 135, a: a, arc: 0.95, t: 0.75 * rage, d: 0.75 * rage, src: e, scale: 1 });
      if (kind === 'slam') Fl.hazards.push({ shape: 'circle', x: b.x, y: b.y, r: 62, t: 0.85 * rage, d: 0.85 * rage, src: e, scale: 1.25, down: true });
      if (kind === 'spit') for (var i = -2; i <= 2; i++) Fl.wild.shots.push({ from: e.id, x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 40, vx: Math.cos(a + i * 0.26) * 175, vy: Math.sin(a + i * 0.26) * 175, left: 2.2, big: true });
      if (kind === 'frenzy') for (var j = 0; j < 4; j++) { var q = j === 0 ? { x: b.x, y: b.y } : { x: b.x + Math.cos(rnd() * TAU) * 85, y: b.y + Math.sin(rnd() * TAU) * 85 }; Fl.hazards.push({ shape: 'circle', x: q.x, y: q.y, r: 50, t: 0.7 + j * 0.28, d: 0.7 + j * 0.28, src: e, scale: 0.9 }); }
    }
    function hazardStep(dt) {
      var Fl = G.F, b = G.body;
      Fl.hazards = Fl.hazards.filter(function (h) {
        h.t -= dt; if (h.t > 0) return true;
        emit('burst', { x: h.x, y: h.y, kind: h.shape === 'cone' ? 'slash' : 'slam', r: h.r, a: h.a }); emit('sfx', { n: 'slam' }); emit('shake', { n: 0.35 });
        Fl.players.forEach(function (p) { if (!p.alive) return; var d = dist(h, p); if (d > h.r + 6) return; if (h.shape === 'cone' && Math.abs(wrap(Math.atan2(p.y - h.y, p.x - h.x) - h.a)) > h.arc) return; if (h.src.hp > 0) strikeBy(h.src, p.id, { sure: true, scale: h.scale, down: h.down }); });
        return false;
      });
      Fl.mines = Fl.mines.filter(function (m) {
        m.t -= dt; if (m.t > 0) return true; emit('burst', { x: m.x, y: m.y, kind: m.kind === 'blast' ? 'blast' : 'ice', r: 95 }); emit('sfx', { n: m.kind === 'blast' ? 'boom' : 'ice' }); emit('shake', { n: 0.4 });
        allEnemies().forEach(function (e) { if (dist(e, m) > 95 + sizeOf(e)) return; if (m.kind === 'frost') { var px = { hp: e.hp, maxHp: e.maxHp, resist: e.resist, status: e.status }; K.status.apply(T.status, px, 'freeze', 0, { chance: 90 }, rnd); e.status = px.status; hurtEnemy(e, G.yard.hit * 0.8, { area: true, part: bossPart(e) }); } else hurtEnemy(e, G.yard.hit * 3.4, { area: true, part: bossPart(e) }); });
        K.world.hitAt(T.world, Fl.wobj, m.x, m.y, 1, 80); return false;
      });
    }
    function trapStep(dt) {
      var Fl = G.F;
      K.traps.tick(T.traps, Fl.traps, Fl.players, dt, 0).forEach(function (v) {
        var tr = Fl.traps.filter(function (x) { return x.id === v.trap; })[0];
        if (v.type === 'warn') emit('sfx', { n: 'warn' });
        if (v.type === 'hit') hurtPlayer(v.target, (v.target === 'monk' ? Fl.monk : G.body).maxHp * 0.09, tr.x, tr.y);
        if (v.type === 'fire') { emit('burst', { x: tr.x, y: tr.y, kind: { blast: 'blast', freeze: 'ice', shock: 'zap', daze: 'puff', snare: 'puff' }[tr.kind], r: 70 }); emit('sfx', { n: tr.kind === 'blast' ? 'boom' : 'zap' });
          v.hits.forEach(function (h) { if (h.target !== 'p') return; if (h.damage) hurtPlayer('p', G.body.maxHp * 0.13, tr.x, tr.y); if (h.hold) { if (G.dodge <= 0) { G.held = 1.6; emit('word', { x: G.body.x, y: G.body.y, text: 'snared', tone: 'red' }); } } if (h.status && G.body.invuln <= 0) { var r = K.status.apply(T.status, G.fighter, h.status, 0, { chance: h.chance, duration: 2.2 }, rnd); if (r.applied) emit('word', { x: G.body.x, y: G.body.y, text: { freeze: 'frozen', shock: 'shocked', confusion: 'dazed' }[h.status], tone: 'red' }); } }); }
      });
      worldEvents(K.world.tick(T.world, Fl.wobj, Fl.players, allEnemies(), dt));
    }
    G.give = function (it) { // put an item in the hero's hands
      var h = G.hero;
      if (it.category === 'currency') { h.coin += it.amount; return '+' + it.amount + ' coin'; }
      if (it.category === 'tool' && it.name === 'Spell Scroll') { var got = G.learnScroll(it.spell, it.level); if (got) return 'Learned ' + it.spell + ' ' + got; h.coin += 25 + it.level * 8; return 'Traded a spare scroll for ' + (25 + it.level * 8) + ' coin'; }
      if (it.category === 'tool') { G.addTool(it.name); return it.name; }
      if (h.bag.length >= 40) return null; h.bag.push(it); return itemName(it);
    };
    function pickups(dt) {
      var Fl = G.F, b = G.body, h = G.hero; if (b.state === 'down') return;
      Fl.items = Fl.items.filter(function (g) {
        g.t += dt; if (g.t < 0.35) return true; var d = dist(g, b), it = g.item;
        if (it.category === 'currency' && d < 75) { var k = Math.min(1, dt * 9); g.x += (b.x - g.x) * k; g.y += (b.y - g.y) * k; }
        if (d > 24) return true;
        if (it.category === 'page') { h.pages.push(it.page); h.pages.sort(function (x, y) { return x - y; }); ['vitality', 'power', 'mind', 'defense', 'accuracy'].forEach(function (s) { h.boosts[s] = (h.boosts[s] || 0) + 3; }); G.recalc(false); emit('page', { page: it.page }); emit('sfx', { n: 'page' }); return false; }
        if (it.category === 'quest') { emit('log', { text: it.name }); emit('sfx', { n: 'coin' }); progress('collect', it.name); return false; }
        var up = it.category !== 'currency' && it.category !== 'tool' && G.better(it), said = G.give(it);
        if (said === null) { if (!g.told) { g.told = true; emit('toast', { text: 'Your bag is full' }); } return true; }
        emit('log', { text: said + (up ? ' (better than yours)' : ''), good: up || it.rare }); emit('sfx', { n: it.category === 'currency' ? 'coin' : it.rare ? 'rare' : 'item' });
        if (it.rare) emit('banner', { text: itemName(it), tone: 'gold' });
        return false;
      });
      Fl.keyItems = Fl.keyItems.filter(function (k) { if (dist(k, b) > 26) return true; Fl.keys[k.key] = true; emit('banner', { text: 'A door unlocks', tone: 'gold' }); emit('sfx', { n: 'key' }); return false; });
    }
    function roomsStep(dt) {
      var Fl = G.F, b = G.body, r = roomAt(b, 0), inner = roomAt(b, 34);
      if (r && !r.seen) { r.seen = true; }
      Fl.halls.forEach(function (h) { if (b.x >= h.x0 && b.x <= h.x1 && b.y >= h.y0 && b.y <= h.y1 && !hallBlocked(h)) { Fl.rooms[h.a].seen = true; Fl.rooms[h.b].seen = true; h.seen = true; } if (r && (h.a === r.id || h.b === r.id)) h.seen = true; });
      if (inner && !inner.visited) {
        inner.visited = true;
        if (inner.kind === 'wave' && inner.wavesLeft > 0) { inner.sealed = true; spawnGroup(inner); if (Fl.area) spawnGroup(inner, true); inner.wavesLeft--; emit('banner', { text: 'The doors drop', tone: 'red' }); emit('sfx', { n: 'seal' }); if (Fl.monk && Fl.monk.alive && roomAt(Fl.monk) !== inner) { Fl.monk.x = b.x; Fl.monk.y = b.y; } }
        if (inner.kind === 'boss') { companionAct('bossRoom'); inner.sealed = true; Fl.bossSeen = true; if (Fl.boss) wake(Fl.boss); emit('bossMeet', { area: Fl.area }); emit('sfx', { n: 'seal' }); }
        if (inner.kind === 'rest') emit('log', { text: 'A spring. Stand in it to rest.' });
      }
      Fl.rooms.forEach(function (q) {
        if (!q.sealed) return; if (allEnemies().some(function (e) { return e.room === q.id && !e.decoyOf; })) return;
        if (q.wavesLeft > 0) { q.waveT = (q.waveT || 0) + dt; if (q.waveT > 0.9) { q.waveT = 0; spawnGroup(q); if (Fl.area) spawnGroup(q, true); q.wavesLeft--; emit('banner', { text: q.wavesLeft ? 'More of them' : 'Last wave', tone: 'red' }); emit('sfx', { n: 'warn' }); } }
        else { q.sealed = false; q.cleared = true; emit('banner', { text: 'The doors open', tone: 'blue' }); emit('sfx', { n: 'open' }); if (q.kind === 'wave') dropItem(K.loot.build(T.loot, G.ch, pick(['weapon', 'armor', 'charm', 'shield']), Fl.lootDepth), q.x, q.y); }
      });
      Fl.plates.forEach(function (p) { if (!p.on && Math.hypot(p.x - b.x, p.y - b.y) < 24) { p.on = true; emit('sfx', { n: 'switch' }); var left = Fl.plates.filter(function (q) { return q.room === p.room && !q.on; }).length; if (!left) { Fl.rooms[p.room].solved = true; emit('banner', { text: 'The gate drops', tone: 'blue' }); emit('sfx', { n: 'open' }); } else emit('log', { text: left + ' more to press' }); } });
      if (r && r.kind === 'rest' && Math.hypot(r.x - b.x, r.y - b.y) < 44 && b.state !== 'down') { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.4 * dt); G.sp = Math.min(G.maxSp, G.sp + G.maxSp * 0.4 * dt); }
      var onExit = r && (r.kind === 'exit' || (r.kind === 'boss' && !allEnemies().some(function (e) { return e.ck === 'boss'; }))) && !r.sealed && Math.hypot(r.x - b.x, r.y - b.y) < 28 && b.state !== 'down';
      if (!onExit) { Fl.onExit = 0; if (!r || Math.hypot(r.x - b.x, r.y - b.y) > 60 || !(r.kind === 'exit' || r.kind === 'boss')) Fl.exitShut = false; }
      else if (!Fl.exitShut && !Fl.done) { Fl.onExit = (Fl.onExit || 0) + dt; if (Fl.onExit > 0.45) finishFloor(); }
    }
    function finishFloor() {
      var Fl = G.F, h = G.hero; Fl.done = true; if (Fl.doneTime === undefined) Fl.doneTime = Fl.time; else return emit('floorDone', { depth: Fl.depth, time: Fl.doneTime, next: Fl.depth + 1 < TOTAL ? Fl.depth + 1 : null, tier: Fl.tier });
      if (Fl.monk && Fl.monk.alive && dist(Fl.monk, G.body) < 260) progress('escort');
      if (Fl.time <= 180) progress('sprint');
      var nx = Fl.depth + 1; if (nx < TOTAL) h.deepest[Fl.tier] = Math.max(h.deepest[Fl.tier], nx);
      if (nx >= TOTAL) { h.flags['won' + Fl.tier] = true; h.tierMax = Math.max(h.tierMax, Math.min(3, Fl.tier + 1)); }
      emit('floorDone', { depth: Fl.depth, time: Fl.time, next: nx < TOTAL ? nx : null, tier: Fl.tier });
    }
    G.stayOnFloor = function () { G.F.done = false; G.F.exitShut = true; };
    G.townReturn = function () { var h = G.hero, lost = Math.floor(h.coin * T.actions.townReturnCurrencyShare); h.coin -= lost; G.fighter.status = null; G.body.state = 'idle'; G.recalc(true); return lost; };

    // ---------- camp services ----------
    G.restock = function () { var L = G.hero.level, s = K.economy.rollShop(T.economy, T.loot, G.ch, L); ['weapon', 'armor', 'tool'].forEach(function (k) { s[k] = s[k].map(function (x) { var it = dress(x.item, L); if (it.name === 'Spell Scroll') { for (var i = 0; i < 12 && !G.canLearn(it.spell, it.level); i++) { it = dress({ category: 'tool', name: 'Spell Scroll' }, L); } } return { item: it, price: K.economy.price(T.economy, it) }; }); }); s.tool = s.tool.filter(function (x) { return x.item.name !== 'Spell Scroll' || G.canLearn(x.item.spell, x.item.level); }); s.tool.push({ item: { category: 'tool', name: 'Moonlight Revive' }, price: 600 }); G.shop = s; return s; };
    G.buy = function (kind, i) { var x = G.shop[kind][i], h = G.hero; if (!x) return 'Gone'; if (h.coin < x.price) return 'Not enough coin'; if (x.item.category !== 'tool' && h.bag.length >= 40) return 'Your bag is full'; h.coin -= x.price; G.give(JSON.parse(JSON.stringify(x.item))); if (x.item.category !== 'tool' || x.item.name === 'Spell Scroll') G.shop[kind].splice(i, 1); return null; };
    G.sellPrice = function (it) { return Math.max(5, K.economy.sellPrice(T.economy, it)); };
    G.sell = function (i) { var it = G.hero.bag[i]; if (!it) return 0; var p = G.sellPrice(it); G.hero.bag.splice(i, 1); G.hero.coin += p; return p; };
    G.appraise = function (i) { var it = G.hero.bag[i], r = K.economy.appraise(T.economy, it, G.hero, G.ch); return r; };
    G.refine = function () { var w = G.hero.loadout.weapon, r = K.economy.refine(T.economy, w, G.hero.tools); if (r.ok) G.recalc(false); return r; };
    G.quests = function () { return K.guild.board(T.guild, G.hero, G.hero.tier || 0); };
    G.accept = function (id) { var r = K.guild.accept(T.guild, G.hero, id, G.hero.tier || 0); if (r.ok) { G.hero.progress = 0; G.hero.activeSince = G.hero.played; var q = activeQuest(); if (q.objective.type === 'boss' && G.hero.flags['boss' + q.objective.area]) { G.hero.progress = 1; K.guild.finish(G.hero, true, 0); } } return r; };
    G.report = function () { var r = K.guild.report(T.guild, G.hero); if (r.ok) { G.hero.coin += r.coin; r.items.forEach(function (n) { G.addTool(n); }); G.hero.progress = 0; } return r; };
    G.abandon = function () { K.guild.abandon(G.hero); G.hero.progress = 0; };
    G.feed = function (name) { var h = G.hero; if (!(h.tools[name] > 0)) return { ok: false, reason: 'You have none' }; var r = K.companion.feed(T.companion, h.companion, name, Date.now() / 1000); if (r.ok) { h.tools[name]--; G.recalc(false); } return r; };
    G.monsterStats = monsterStats; G.yardFor = yard; G.setRandom = function (f) { rnd = f; };
    return G;
  }
  root.CanticleRules = { make: make };
  if (typeof module === 'object' && module.exports) module.exports = root.CanticleRules;
})(typeof globalThis !== 'undefined' ? globalThis : this);
