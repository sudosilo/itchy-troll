// BLUE PHONE EDIT 2026-12-28
// A Canticle for Pajamastan, the dungeon game, models, version one. Everything is built from code.
(function (root) {
  var T = root.THREE, INK = '#1b2333';
  function hash(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

  // a Kit collects simple solids and bakes them into one mesh plus one ink outline
  function Kit() { this.p = []; }
  Kit.prototype.add = function (make, x, y, z, c, r) { this.p.push({ make: make, x: x, y: y, z: z, c: c, r: r || [0, 0, 0] }); return this; };
  Kit.prototype.box = function (w, h, d, x, y, z, c, r) { return this.add(function (o) { return new T.BoxGeometry(w + o, h + o, d + o); }, x, y, z, c, r); };
  Kit.prototype.cyl = function (a, b, h, n, x, y, z, c, r) { return this.add(function (o) { return new T.CylinderGeometry(a + o / 2, b + o / 2, h + o, n); }, x, y, z, c, r); };
  Kit.prototype.cone = function (a, h, n, x, y, z, c, r) { return this.add(function (o) { return new T.ConeGeometry(a + o * 0.7, h + o * 1.4, n); }, x, y, z, c, r); };
  Kit.prototype.ball = function (r0, x, y, z, c, s, d) { return this.add(function (o) { var g = new T.IcosahedronGeometry(1, d === undefined ? 1 : d); s = s || [1, 1, 1]; g.scale(r0 * s[0] + o / 2, r0 * s[1] + o / 2, r0 * s[2] + o / 2); return g; }, x, y, z, c); };
  Kit.prototype.ring = function (R, r0, x, y, z, c, r) { return this.add(function (o) { return new T.TorusGeometry(R, r0 + o / 2, 5, 14); }, x, y, z, c, r); };
  Kit.prototype.bake = function (outline) {
    var pos = [], nor = [], col = [], m = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), cc = new T.Color();
    this.p.forEach(function (p) {
      var g = p.make(outline || 0); if (g.index) g = g.toNonIndexed();
      m.compose(new T.Vector3(p.x, p.y, p.z), q.setFromEuler(new T.Euler(p.r[0], p.r[1], p.r[2])), one); g.applyMatrix4(m); g.computeVertexNormals();
      var a = g.attributes.position.array, b = g.attributes.normal.array; cc.set(outline ? INK : p.c);
      for (var i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(b[i]); } for (i = 0; i < a.length / 3; i++) col.push(cc.r, cc.g, cc.b); g.dispose();
    });
    var out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return out;
  };
  var mats = { main: new T.MeshLambertMaterial({ vertexColors: true }), ink: new T.MeshBasicMaterial({ color: INK, side: T.BackSide }), hit: new T.MeshBasicMaterial({ color: '#ffffff' }), ice: new T.MeshLambertMaterial({ color: '#8fc8ff', emissive: '#2a5fae' }), sick: new T.MeshLambertMaterial({ color: '#b5dc7a', emissive: '#3c5a10' }), ghost: new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false }), shade: new T.MeshBasicMaterial({ color: '#1b2333', transparent: true, opacity: 0.2, depthWrite: false }) };
  var shadowGeo = new T.CircleGeometry(1, 20); shadowGeo.rotateX(-Math.PI / 2);
  Kit.prototype.mesh = function (line) { var g = new T.Group(), a = new T.Mesh(this.bake(0), mats.main); a.userData.skin = true; g.add(a); if (line !== 0) g.add(new T.Mesh(this.bake(line || 1.8), mats.ink)); return g; };
  function shadow(r) { var s = new T.Mesh(shadowGeo, mats.shade); s.scale.set(r, 1, r); s.position.y = 0.6; return s; }
  function skin(rig, m) { if (rig.userData.mat === m) return; rig.userData.mat = m; rig.traverse(function (o) { if (o.userData.skin) o.material = m; }); }
  function at(o, x, y, z) { o.position.set(x, y, z); return o; }
  var cache = {}; function cached(key, f) { if (!cache[key]) cache[key] = f(); return cache[key].clone(); }

  // ---------- people ----------
  var FAM = {
    blade: function (k, c, g) { k.box(26, 2.6, 4.4, 17, 0, 0, c).cone(2.6, 6, 4, 32, 0, 0, c, [0, 0, -1.57]).box(2.6, 4, 10, 4, 0, 0, g).box(7, 2.6, 2.6, 0, 0, 0, '#7a4a28'); },
    pike: function (k, c, g) { k.cyl(1.2, 1.2, 46, 6, 10, 0, 0, '#9a6236', [0, 0, 1.57]).cone(3.6, 13, 4, 38, 0, 0, c, [0, 0, -1.57]).box(3, 4, 8, 31, 0, 0, g); },
    twinKnives: function (k, c, g) { k.box(15, 2, 3.6, 10, 0, 0, c).box(2, 3, 7, 3, 0, 0, g).box(6, 2.4, 2.4, 0, 0, 0, '#7a4a28'); },
    rifle: function (k, c, g) { k.cyl(1.4, 1.4, 27, 6, 17, 1.4, 0, c, [0, 0, 1.57]).box(15, 4.4, 3.4, 4, 0, 0, '#9a6236').box(6, 3, 2, 7, 4.4, 0, g); },
    scattergun: function (k, c, g) { k.cone(5, 14, 8, 20, 1, 0, c, [0, 0, 1.57]).cyl(2.6, 2.6, 14, 7, 10, 1, 0, g, [0, 0, 1.57]).box(12, 5, 4, 1, 0, 0, '#9a6236'); },
    staff: function (k, c, g) { k.cyl(1.3, 1.5, 38, 6, 6, 0, 0, '#9a6236', [0, 0, 1.57]).ring(5, 1.2, 28, 0, 0, g, [1.57, 0, 0]).ball(3.2, 28, 0, 0, c, null, 0); }
  };
  var TIERC = ['#b9c0cc', '#9fb3c8', '#c9a26a', '#7fb4a8', '#8fc8ff', '#f0b93a', '#ff8a5c'];
  function weapon(it) { var k = new Kit(); FAM[it.family](k, TIERC[it.tier] || '#b9c0cc', it.rare ? '#e4572e' : '#1f6feb'); return k.mesh(1.5); }
  function person(look, it, shield) {
    var g = new T.Group(), c = look.cloth || '#1f6feb', c2 = look.trim || '#ffffff', s = look.skin || '#c98d5f', body = new T.Group(); g.add(shadow(12)); g.add(body);
    var torso = new Kit().cyl(5.6, 8.6, 15, 8, 0, 17, 0, c).cyl(6.3, 6.9, 2, 8, 0, 20.4, 0, c2).cyl(7.6, 8.1, 2, 8, 0, 14.6, 0, c2).box(2, 13, 2, 7, 17.4, 0, c2, [0, 0, 0.16]).mesh(); body.add(torso);
    var hk = new Kit().ball(7.6, 0, 0, 0, s).box(1.4, 2.6, 1.6, 7, 1, 2.8, INK).box(1.4, 2.6, 1.6, 7, 1, -2.8, INK).ball(1.5, 7.6, -1.4, 0, s, null, 0);
    if (look.hat === 'hood') hk.ball(8.6, -1.8, 1.4, 0, c, [1, 1.06, 1.02]).cone(4, 9, 6, -8, 6, 0, c, [0, 0, 0.9]);
    else if (look.hat === 'straw') hk.cyl(14, 14, 1.4, 12, 0, 5, 0, '#eec665').cyl(6, 7.6, 6, 10, 0, 8, 0, '#eec665').cyl(7.4, 7.8, 1.8, 10, 0, 6.4, 0, c);
    else if (look.hat === 'bald') hk.cyl(7.9, 7.9, 1.8, 10, 0, 3.4, 0, c);
    else hk.cyl(7.4, 8.4, 3, 10, 0, 4.6, 0, c2).cone(7.4, 14, 8, -2.4, 12, 0, c, [0, 0, 0.32]).ball(2.8, -7, 18, 0, c2, null, 0);
    var head = at(hk.mesh(), 0, 31, 0); body.add(head);
    function limb(z, col) { var h = new T.Group(); at(h, 0, 23, z); h.add(new Kit().cyl(2.4, 3, 11, 6, 0, -5, 0, col).ball(2.7, 0, -11, 0, s, null, 0).mesh(1.5)); body.add(h); return h; }
    var armR = limb(8, c), armL = limb(-8, c);
    function leg(z) { var h = new T.Group(); at(h, 0, 10, z); h.add(new Kit().cyl(2.8, 3, 8, 6, 0, -4, 0, c2).box(7.4, 3, 4.6, 1.4, -8.6, 0, '#7a4a28').mesh(1.4)); body.add(h); return h; }
    var legR = leg(3.8), legL = leg(-3.8);
    if (it) { var w = weapon(it); at(w, 1, -11, 0); armR.add(w); if (it.family === 'twinKnives') { var w2 = weapon(it); at(w2, 1, -11, 0); armL.add(w2); } g.userData.weapon = w; }
    if (shield) { var sh = new Kit().cyl(8, 8, 2, 10, 0, 0, 0, TIERC[shield.tier], [1.57, 0, 0]).cyl(3.4, 3.4, 3, 8, 0, 0, 0, '#1f6feb', [1.57, 0, 0]).mesh(1.5); at(sh, 2, -8, -4.4); armL.add(sh); }
    g.userData.r = { body: body, torso: torso, head: head, armR: armR, armL: armL, legR: legR, legL: legL }; return g;
  }
  function companion(form) {
    var c = { 'Ember Mote': ['#ff8a3c', '#ffd25c'], 'Dust Imp': ['#d9a35f', '#e4572e'], 'Lantern Owl': ['#8a6a4c', '#ffd25c'], 'Cactus Wisp': ['#5aa469', '#ff8fb0'], 'Mesa Warden': ['#c9623b', '#f2dcae'], 'Star Heron': ['#e6edff', '#1f6feb'], 'Ash Coyote': ['#8b93a5', '#e4572e'], 'Moon Tortoise': ['#5b86b8', '#eef4ff'] }[form] || ['#ff8a3c', '#ffd25c'];
    var k = new Kit().ball(5, 0, 0, 0, c[0]).box(1.2, 2, 1.4, 4.6, 1, 1.9, INK).box(1.2, 2, 1.4, 4.6, 1, -1.9, INK).cone(1.8, 6, 5, -1, 6, 2.6, c[1], [0.3, 0, 0]).cone(1.8, 6, 5, -1, 6, -2.6, c[1], [-0.3, 0, 0]);
    if (form !== 'Ember Mote') k.box(6, 1.4, 9, -2, 0, 7, c[1], [0.4, 0.3, 0]).box(6, 1.4, 9, -2, 0, -7, c[1], [-0.4, -0.3, 0]); return k.mesh(1.4);
  }

  // ---------- monsters, all facing plus x ----------
  var MON = {
    pack: function (lead) { var c = lead ? '#a8452c' : '#c98a4b', d = lead ? '#6d2517' : '#8a5a2c'; var g = new T.Group(); g.add(shadow(13));
      var b = new T.Group(); b.add(new Kit().ball(7.4, -3, 13, 0, c, [1.5, 0.95, 0.9]).box(17, 3, 3, -3, 20, 0, d).cone(2.6, 14, 5, -17, 17, 0, d, [0, 0, 1.0]).mesh()); var h = at(new Kit().ball(5.6, 0, 0, 0, c).box(9, 4, 5, 7, -1.6, 0, d).cone(2.2, 8, 4, -1, 7, 3, d).cone(2.2, 8, 4, -1, 7, -3, d).box(1.4, 1.8, 1.6, 4.4, 2.2, 3, '#ffe14d').box(1.4, 1.8, 1.6, 4.4, 2.2, -3, '#ffe14d').mesh(), 11, 18, 0); b.add(h); g.add(b);
      var L = []; [[6, 4], [6, -4], [-11, 4], [-11, -4]].forEach(function (p) { var q = new T.Group(); at(q, p[0], 10, p[1]); q.add(new Kit().cyl(1.6, 1.3, 10, 5, 0, -5, 0, d).mesh(1.3)); b.add(q); L.push(q); }); g.userData.r = { body: b, head: h, legs: L }; if (lead) g.scale.setScalar(1.18); return g; },
    flyer: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(9)); b.add(new Kit().ball(4.6, 0, 0, 0, '#9ad0e8', [1.8, 0.9, 0.9]).ball(4, 8, 1, 0, '#e8f6ff').box(1, 2, 2, 11.4, 2, 1.8, '#e4572e').box(1, 2, 2, 11.4, 2, -1.8, '#e4572e').cone(0.8, 7, 4, 10, 7, 2, '#4e8fb0', [0.3, 0, -0.6]).cone(0.8, 7, 4, 10, 7, -2, '#4e8fb0', [-0.3, 0, -0.6]).mesh(1.5));
      function wing(s) { var w = new T.Group(); w.add(new Kit().box(13, 0.8, 17, 1, 0, s * 9, '#cfefff').box(9, 0.9, 11, -8, 0, s * 7, '#8fc3ee').mesh(1.3)); b.add(w); return w; } g.userData.r = { body: b, wl: wing(1), wr: wing(-1) }; g.add(b); return g; },
    gunner: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(12)); b.add(new Kit().box(16, 15, 14, 0, 18, 0, '#c96f3b').box(17, 3, 15, 0, 22, 0, '#f0b93a').box(2, 4, 9, 8.4, 19, 0, INK).box(1.4, 2, 3, 9.2, 19, 0, '#4de1ff').cyl(1, 1, 9, 5, -4, 29, 4, '#7f8896').ball(1.8, -4, 34, 4, '#e4572e', null, 0).mesh()); var gun = at(new Kit().cyl(2.4, 2.4, 18, 7, 7, 0, 0, '#7f8896', [0, 0, 1.57]).cyl(3.4, 3.4, 4, 7, 15, 0, 0, '#5b6782', [0, 0, 1.57]).mesh(1.5), 2, 13, 10); b.add(gun); g.add(b);
      var L = []; [6, -6].forEach(function (z) { var q = new T.Group(); at(q, 0, 11, z); q.add(new Kit().box(4, 9, 4, 0, -4, 0, '#7f8896').box(10, 3, 6, 1, -9.4, 0, '#5b6782').mesh(1.3)); b.add(q); L.push(q); }); g.userData.r = { body: b, gun: gun, legs: L }; return g; },
    phantom: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(11)); b.add(new Kit().cone(11, 32, 8, 0, 17, 0, '#7b5fb0').ball(7, 0, 32, 0, '#5d4591').ball(5, 2.6, 31.6, 0, '#2b2050').box(1.2, 2.2, 1.8, 7.4, 32, 2, '#ffe14d').box(1.2, 2.2, 1.8, 7.4, 32, -2, '#ffe14d').cone(3, 9, 5, -6, 39, 0, '#5d4591', [0, 0, 0.9]).mesh()); var a = at(new Kit().cyl(1.2, 1.2, 38, 5, 0, 4, 0, '#7a4a28').box(17, 2, 2.6, 8, 23, 0, '#dfe6f2', [0, 0, -0.3]).mesh(1.4), 8, 17, 9); b.add(a); g.add(b); g.userData.r = { body: b, arm: a }; return g; },
    splitter: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(12)); b.add(new Kit().ball(11, 0, 9, 0, '#6fbf73', [1.1, 0.95, 1.1]).ball(4, -4, 17, 4, '#a5e0a0').box(1.4, 3.6, 2.6, 10.6, 12, 4, INK).box(1.4, 3.6, 2.6, 10.6, 12, -4, INK).box(1.4, 1.6, 7, 11, 6.5, 0, '#2b6b3a').mesh()); g.add(b); g.userData.r = { body: b }; return g; },
    nest: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(18)); b.add(new Kit().ball(15, 0, 9, 0, '#a86f3c', [1.1, 0.95, 1.1]).ball(7, 9, 7, 7, '#c98a4b').ball(6, -9, 8, -8, '#c98a4b').cyl(5, 6, 5, 8, 0, 23, 0, '#6b4120').cyl(3.6, 3.6, 5.4, 8, 0, 23.2, 0, INK).cyl(3, 3.6, 4, 7, 12, 12, -6, INK, [0, 0, -1.1]).mesh()); g.add(b); g.userData.r = { body: b }; return g; },
    swarm: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(6)); b.add(new Kit().ball(5, 0, 4.4, 0, '#2f7fd6', [1.2, 0.8, 1]).ball(2.8, 5.6, 4, 0, INK, null, 0).box(8, 0.8, 13, 0, 2, 0, INK).mesh(1.2)); g.add(b); g.userData.r = { body: b }; return g; },
    digger: function () { var g = new T.Group(), b = new T.Group(), c = '#b8482e', d = '#7a2a1c'; g.add(shadow(46)); var k = new Kit().ball(24, 0, 24, 0, c, [1.35, 0.75, 1]).box(40, 4, 34, -4, 40, 0, d).ball(13, 28, 24, 0, c); for (var i = 0; i < 3; i++) [1, -1].forEach(function (s) { k.box(5, 5, 34, 12 - i * 15, 14, s * 32, d, [s * 0.5, 0, 0]); }); b.add(k.box(2, 5, 5, 40, 30, 6, '#ffe14d').box(2, 5, 5, 40, 30, -6, '#ffe14d').mesh(2.6));
      var tail = new T.Group(); at(tail, -30, 26, 0); tail.add(new Kit().ball(10, -6, 10, 0, c).ball(9, -12, 28, 0, d).ball(8, -8, 46, 0, c).ball(7, 4, 58, 0, d).cone(6, 20, 6, 18, 56, 0, '#f0b93a', [0, 0, -1.9]).mesh(2.4)); b.add(tail); function claw(s) { var a = new T.Group(); at(a, 26, 20, s * 22); a.add(new Kit().box(24, 8, 8, 10, 0, s * 6, d).ball(11, 26, 0, s * 8, c).cone(6, 24, 5, 42, 0, s * 13, c, [0, 0, -1.57]).cone(5, 20, 5, 40, 0, s * 2, c, [0, 0, -1.57]).mesh(2.4)); b.add(a); return a; }
      var jaw = at(new Kit().cone(4, 12, 5, 0, 0, 5, '#f2dcae', [0, 0, -1.9]).cone(4, 12, 5, 0, 0, -5, '#f2dcae', [0, 0, -1.9]).mesh(1.8), 42, 17, 0); b.add(jaw); g.add(b); g.userData.r = { body: b, tail: tail, cl: claw(-1), cr: claw(1), jaw: jaw }; return g; },
    baler: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(46)); var k = new Kit().box(56, 34, 54, 0, 30, 0, '#5f9a93').box(60, 6, 58, 0, 48, 0, '#f0b93a').box(60, 5, 58, 0, 14, 0, '#5b6782').cyl(5, 6, 24, 8, -18, 62, 14, '#7f8896').cyl(4, 5, 18, 8, -18, 59, -10, '#7f8896').cyl(9, 9, 60, 8, 14, 8, 0, INK, [1.57, 0, 0]).cyl(9, 9, 60, 8, -16, 8, 0, INK, [1.57, 0, 0]).box(3, 9, 9, 29, 38, 14, '#4de1ff').box(3, 9, 9, 29, 38, -14, '#4de1ff'); b.add(k.mesh(2.6)); var lid = at(new Kit().box(20, 8, 40, 8, 0, 0, '#e4572e').box(4, 8, 36, 17, -6, 0, '#dfe6f2').mesh(2.4), 24, 26, 0); b.add(lid);
      function claw(s) { var a = new T.Group(); at(a, 18, 32, s * 30); a.add(new Kit().cyl(5, 5, 30, 7, 12, 0, s * 6, '#7f8896', [0, 0, 1.57]).box(12, 18, 16, 32, 0, s * 6, '#e4572e').box(16, 5, 5, 44, 0, s * 12, '#5b6782').box(16, 5, 5, 44, 0, s * 1, '#5b6782').mesh(2.4)); b.add(a); return a; } g.add(b); g.userData.r = { body: b, cl: claw(-1), cr: claw(1), jaw: lid }; return g; },
    moth: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(42)); b.add(new Kit().ball(15, -10, 38, 0, '#e9dcc2', [1.7, 0.9, 0.9]).ball(13, 16, 44, 0, '#b79adb').ball(5.4, 26, 48, 7, '#e4572e').ball(5.4, 26, 48, -7, '#e4572e').cone(2, 24, 5, 24, 62, 8, '#7b3fa0', [0.4, 0, -0.5]).cone(2, 24, 5, 24, 62, -8, '#7b3fa0', [-0.4, 0, -0.5]).ring(6.4, 1, 28, 48, 7, '#f0b93a', [0, 1.57, 0]).ring(6.4, 1, 28, 48, -7, '#f0b93a', [0, 1.57, 0]).mesh(2.4));
      function wing(s) { var w = new T.Group(); at(w, 0, 44, s * 9); w.add(new Kit().box(44, 1.6, 44, 6, 0, s * 23, '#b79adb', [0, s * 0.3, 0]).box(30, 1.8, 32, -20, 0, s * 18, '#e9dcc2').cyl(8, 8, 2.6, 10, 10, 0, s * 26, '#1f6feb').cyl(4, 4, 3.4, 8, 10, 0, s * 26, '#fffaf0').mesh(2.2)); b.add(w); return w; } var jaw = at(new Kit().cyl(1.4, 2.4, 14, 6, 6, -4, 0, '#7b3fa0', [0, 0, 1.0]).mesh(1.6), 26, 38, 0); b.add(jaw); g.add(b); g.userData.r = { body: b, cl: wing(-1), cr: wing(1), jaw: jaw, wings: true }; return g; },
    abbot: function () { var g = new T.Group(), b = new T.Group(); g.add(shadow(42)); b.add(new Kit().cone(38, 74, 10, 0, 37, 0, '#1f6feb').cyl(30, 34, 5, 10, 0, 14, 0, '#f0b93a').ball(14, 0, 76, 0, '#f2dcae').cone(16, 34, 8, -4, 96, 0, '#fffaf0', [0, 0, 0.14]).cyl(15, 16, 5, 10, 0, 84, 0, '#f0b93a').box(2, 5, 4, 13, 78, 5, INK).box(2, 5, 4, 13, 78, -5, INK).cone(9, 26, 6, 9, 60, 0, '#fffaf0', [3.14, 0, -0.1]).mesh(2.8)); function arm(s) { var a = new T.Group(); at(a, 6, 54, s * 26); a.add(new Kit().cyl(6, 9, 30, 7, 12, -4, s * 4, '#2a6fd6', [0, 0, 1.2]).ball(7, 28, -9, s * 4, '#f2dcae').cyl(1.6, 1.6, s > 0 ? 74 : 12, 6, 30, s > 0 ? 6 : -18, s * 4, '#9a6236').box(12, 16, 12, 30, s > 0 ? 46 : -30, s * 4, '#ffd25c').box(14, 3, 14, 30, s > 0 ? 55 : -21, s * 4, '#a87722').mesh(2.4)); b.add(a); return a; } var halo = at(new Kit().ring(24, 2, 0, 0, 0, '#f0b93a', [0, 1.57, 0]).mesh(1.6), -10, 84, 0); b.add(halo); g.add(b); g.userData.r = { body: b, cl: arm(-1), cr: arm(1), jaw: halo, float: true }; return g; }
  };

  // ---------- rooms ----------
  function clothTile(k, A, x, z, s, i, j, w, d) { var h = hash(x + i * 3.1, z + j * 7.7), c = new T.Color((i + j) % 2 ? A.floor : A.floor2); c.offsetHSL(0, 0, (h - 0.5) * 0.035); k.box(w, 4, d, x, -2, z, '#' + c.getHexString()); }
  function room(r, halls, A) {
    var k = new Kit(), hard = new Kit(), W = r.hw, H = r.hh, i, j, nx = Math.round(W * 2 / 44), ny = Math.round(H * 2 / 44), sx = W * 2 / nx, sy = H * 2 / ny;
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) clothTile(k, A, -W + sx * (i + 0.5), -H + sy * (j + 0.5), sx, i, j, sx - 1.2, sy - 1.2);
    k.box(W * 2 + 20, 46, H * 2 + 20, 0, -27.6, 0, A.wall);
    var gap = { n: 0, s: 0, e: 0, w: 0 }; halls.forEach(function (h) { var p = h.a === r.id ? h.b : h.a, o = r.others[p]; if (h.horiz) gap[o.x > r.x ? 'e' : 'w'] = 1; else gap[o.y > r.y ? 's' : 'n'] = 1; });
    function wall(x0, x1, z0, z1, h) { var w = x1 - x0, d = z1 - z0; if (w < 1 || d < 1) return; hard.box(w, h, d, (x0 + x1) / 2, h / 2 - 4, (z0 + z1) / 2, A.wall); hard.box(w + 1, 4, d + 1, (x0 + x1) / 2, h - 3, (z0 + z1) / 2, A.wallTop); }
    var t = 11, G = 40, tall = r.kind === 'boss' ? 62 : 46;
    function run(side, h) { var horiz = side === 'n' || side === 's', L = horiz ? W : H, a = side === 'n' ? -H - t : side === 's' ? H : side === 'w' ? -W - t : W; [[-L - (horiz ? t : 0), gap[side] ? -G : L + (horiz ? t : 0)], gap[side] ? [G, L + (horiz ? t : 0)] : null].forEach(function (q) { if (!q) return; if (horiz) wall(q[0], q[1], a, a + t, h); else wall(a, a + t, q[0], q[1], h); }); }
    run('n', tall); run('w', 26); run('e', 26); run('s', 8);
    ['n'].forEach(function () { if (gap.n) { hard.box(9, tall + 14, 15, -G - 4, tall / 2 + 3, -H - 5, A.accent); hard.box(9, tall + 14, 15, G + 4, tall / 2 + 3, -H - 5, A.accent); hard.box(98, 9, 15, 0, tall + 14, -H - 5, A.wallTop); } });
    r.pillars.forEach(function (p) { var x = p.x - r.x, z = p.y - r.y, q = p.r; if (A.id === 'well') hard.cyl(q * 0.8, q, 46, 7, x, 21, z, A.wall).cyl(q * 1.1, q * 0.9, 8, 7, x, 46, z, A.wallTop); else if (A.id === 'scrap') { for (var n = 0; n < 3; n++) hard.box(q * 1.7, 13, q * 1.7, x, 6 + n * 14, z, ['#c96f3b', '#5f9a93', '#f0b93a'][n], [0, n * 0.35, 0]); } else if (A.id === 'archive') { hard.box(q * 1.6, 50, q * 1.6, x, 23, z, '#4e6f97'); for (n = 0; n < 4; n++) hard.box(q * 1.75, 6, q * 1.4, x, 8 + n * 12, z, ['#e4572e', '#f0b93a', '#fffaf0', '#7b3fa0'][n]); } else hard.cyl(q * 0.8, q * 0.8, 58, 10, x, 27, z, '#fffaf0').cyl(q * 1.1, q * 1.1, 6, 10, x, 57, z, A.wall).cyl(q * 1.15, q * 1.15, 5, 10, x, 1, z, A.wall); });
    // furniture along the tall wall
    for (i = 0; i < 6; i++) { var px = -W + 24 + i * (W * 2 - 48) / 5, hh = hash(r.x + i * 11, r.y + 3); if (Math.abs(px) < 58 && gap.n || hh < 0.4) continue; var pz = -H + 4;
      if (A.id === 'well') { if (hh < 0.7) hard.cyl(5, 7, 13, 8, px, 6, pz, A.prop).cyl(5.6, 5, 3, 8, px, 13.6, pz, '#f2dcae'); else hard.cone(6, 26, 5, px, 12, pz, '#5aa469').ball(3, px + 5, 14, pz, '#5aa469', null, 0).ball(2.2, px, 26, pz, '#ff8fb0', null, 0); }
      else if (A.id === 'scrap') { if (hh < 0.7) hard.ring(7, 3.4, px, 3, pz, INK, [1.57, 0, 0]).ring(6.4, 3.2, px, 9, pz, '#3c4862', [1.57, 0, 0]); else hard.box(15, 15, 11, px, 7, pz, A.prop).box(16, 3, 12, px, 11, pz, '#1f6feb'); }
      else if (A.id === 'archive') { hard.box(30, 40, 9, px, 18, pz - 2, '#7a5a3c'); for (j = 0; j < 9; j++) hard.box(5.6, 9 + hash(i, j) * 3, 6, px - 10 + (j % 4) * 6.6, 8 + Math.floor(j / 4) * 13, pz + 2, ['#e4572e', '#1f6feb', '#f0b93a', '#5aa469', '#fffaf0'][Math.floor(hash(j, i + r.x) * 5)]); }
      else hard.box(3, 24, 3, px, 11, pz, '#a87722').box(10, 13, 10, px, 28, pz, '#ffe08a').box(12, 3, 12, px, 36, pz, '#a87722'); }
    if (r.kind === 'wave') k.ring(62, 1.6, 0, 0.2, 0, A.accent, [1.57, 0, 0]);
    if (r.kind === 'boss') k.ring(120, 2.4, 0, 0.2, 0, '#e4572e', [1.57, 0, 0]).ring(108, 1.2, 0, 0.2, 0, '#f0b93a', [1.57, 0, 0]);
    if (r.kind === 'entry') k.cyl(34, 36, 1.6, 20, 0, 0.6, 0, '#cfe0ff').ring(30, 1.4, 0, 1.6, 0, '#1f6feb', [1.57, 0, 0]);
    if (r.kind === 'rest') { hard.cyl(30, 34, 9, 14, 0, 2, 0, A.wallTop); k.cyl(26, 26, 2, 14, 0, 6.6, 0, '#4da3ff'); hard.cyl(4, 6, 20, 8, 0, 12, 0, A.wall).ball(5, 0, 25, 0, '#8fd0ff', null, 0); }
    var g = new T.Group(), a = k.mesh(0), b = hard.mesh(2.2); g.add(a); g.add(b); at(g, r.x, 0, r.y); return g;
  }
  function hall(h, A) {
    var k = new Kit(), hd = new Kit(), w = h.x1 - h.x0, d = h.y1 - h.y0, n = Math.round((h.horiz ? w : d) / 40), i, L = h.horiz ? w : d;
    for (i = 0; i < n; i++) { var p = -L / 2 + L / n * (i + 0.5); if (h.horiz) k.box(L / n - 1.4, 4, d, p, -2.5, 0, i % 2 ? A.floor : A.floor2); else k.box(w, 4, L / n - 1.4, 0, -2.5, p, i % 2 ? A.floor : A.floor2); }
    k.box(w - 30 * (h.horiz ? 1 : 0), 26, d - 30 * (h.horiz ? 0 : 1), 0, -18, 0, A.wall); var I = 22;
    if (h.horiz) { hd.box(w - I * 2, 28, 8, 0, 10, -d / 2 - 4, A.wall).box(w - I * 2, 4, 9, 0, 25, -d / 2 - 4, A.wallTop).box(w - I * 2, 8, 8, 0, 1, d / 2 + 4, A.wallTop); } else [-1, 1].forEach(function (s) { hd.box(8, 14, d - I * 2, s * (w / 2 + 4), 4, 0, A.wall).box(9, 4, d - I * 2 + 1, s * (w / 2 + 4), 12, 0, A.wallTop); });
    var g = new T.Group(); g.add(k.mesh(0)); g.add(hd.mesh(2)); at(g, (h.x0 + h.x1) / 2, 0, (h.y0 + h.y1) / 2); return g;
  }
  function gate(kind) { return cached('gate' + kind, function () { var c = { key: '#f0b93a', 'switch': '#1f6feb', sealed: '#e4572e' }[kind], k = new Kit(); for (var i = -3; i <= 3; i++) k.cyl(2.2, 2.2, 32, 6, 0, 14, i * 11, c).cone(3.2, 8, 6, 0, 33, i * 11, c); k.box(4, 5, 78, 0, 9, 0, c).box(4, 5, 78, 0, 22, 0, c); if (kind === 'key') k.box(8, 16, 14, 0, 15, 0, '#a87722').box(9, 6, 3, 0, 14, 0, INK); return k.mesh(1.8); }); }
  function thing(kind, sub) { return cached('t' + kind + (sub || ''), function () {
    var k = new Kit();
    if (kind === 'box') k.box(20, 18, 20, 0, 9, 0, '#c98d55').box(21, 3, 21, 0, 5, 0, '#8a5a2c').box(21, 3, 21, 0, 14, 0, '#8a5a2c').box(5, 6, 22, 0, 10, 0, '#1f6feb');
    if (kind === 'barrel') k.cyl(9, 9, 22, 10, 0, 11, 0, '#e4572e').cyl(9.6, 9.6, 2.4, 10, 0, 5, 0, '#fffaf0').cyl(9.6, 9.6, 2.4, 10, 0, 17, 0, '#fffaf0').cyl(1, 1, 7, 5, 0, 25, 0, INK);
    if (kind === 'plate') k.cyl(17, 19, 4, 8, 0, 1.4, 0, '#dfe6f2').cyl(12, 12, 3, 8, 0, 3.6, 0, '#1f6feb');
    if (kind === 'plateOn') k.cyl(17, 19, 4, 8, 0, 1, 0, '#dfe6f2').cyl(12, 12, 2, 8, 0, 2.2, 0, '#5aa469');
    if (kind === 'lever') k.box(16, 7, 12, 0, 3, 0, '#5b6782').cyl(1.6, 1.6, 22, 6, 4, 14, 0, '#dfe6f2', [0, 0, -0.4]).ball(4, 8, 25, 0, '#e4572e', null, 0);
    if (kind === 'key') k.ring(6, 2, 0, 24, 0, '#f0b93a').box(3, 16, 3, 0, 11, 0, '#f0b93a').box(6, 3, 3, 4, 5, 0, '#f0b93a').box(5, 3, 3, 4, 10, 0, '#f0b93a');
    if (kind === 'page') k.box(15, 1.4, 19, 0, 14, 0, '#fffaf0', [0.9, 0, 0]).box(10, 1.8, 2, 0, 18, -3, '#1f6feb', [0.9, 0, 0]).box(10, 1.8, 1.2, 0, 14.6, 1, INK, [0.9, 0, 0]).box(10, 1.8, 1.2, 0, 11.6, 4, INK, [0.9, 0, 0]);
    if (kind === 'coin') k.cyl(5, 5, 2, 10, 0, 5, 0, '#f0b93a', [1.2, 0, 0]).cyl(4, 4, 2, 10, 4, 2, 3, '#ffd25c');
    if (kind === 'tool') k.cyl(4, 5, 9, 8, 0, 5, 0, sub || '#5aa469').cyl(2, 2, 4, 7, 0, 11, 0, '#fffaf0');
    if (kind === 'gear') k.box(14, 10, 10, 0, 5, 0, sub || '#1f6feb').box(15, 3, 11, 0, 7, 0, '#fffaf0');
    if (kind === 'spool') k.cyl(6, 6, 10, 10, 0, 7, 0, '#d9772f', [1.57, 0, 0]).cyl(8, 8, 2, 10, 0, 7, 6, '#7a4a28', [1.57, 0, 0]).cyl(8, 8, 2, 10, 0, 7, -6, '#7a4a28', [1.57, 0, 0]);
    if (kind === 'trap') { var c = { blast: '#e4572e', freeze: '#4da3ff', shock: '#f0b93a', daze: '#7b3fa0', snare: '#5aa469' }[sub]; k.cyl(13, 15, 3, 8, 0, 1, 0, '#5b6782').cyl(6, 7, 5, 8, 0, 3, 0, c); for (var i = 0; i < 4; i++) k.cone(2.4, 8, 4, Math.cos(i * 1.57) * 11, 5, Math.sin(i * 1.57) * 11, c); }
    if (kind === 'mine') k.cyl(7, 8, 7, 8, 0, 3, 0, sub === 'frost' ? '#4da3ff' : '#e4572e').ball(3, 0, 8, 0, '#fffaf0', null, 0);
    if (kind === 'exit') k.cyl(34, 38, 5, 16, 0, 1, 0, '#1f6feb').cyl(28, 28, 5, 16, 0, 2, 0, '#cfe0ff').cyl(20, 20, 5, 16, 0, 3, 0, '#1f6feb').cyl(11, 11, 5, 16, 0, 4, 0, '#fffaf0').box(5, 46, 5, -26, 22, -20, '#f0b93a').box(5, 46, 5, 26, 22, -20, '#f0b93a').box(66, 7, 7, 0, 47, -20, '#1f6feb');
    if (kind === 'saw') { k.cyl(17, 17, 2, 16, 0, 5, 0, '#dfe6f2').cyl(5, 5, 4, 8, 0, 5, 0, '#e4572e'); for (i = 0; i < 10; i++) k.cone(3, 7, 3, Math.cos(i * 0.628) * 19, 5, Math.sin(i * 0.628) * 19, '#b9c0cc', [1.57, 0, -i * 0.628 + 1.57]); }
    return k.mesh(1.8); }); }

  // ---------- camp ----------
  function camp() {
    var k = new Kit(), g = new T.Group(), i, a; k.cyl(1100, 1100, 4, 40, 0, -44, 0, '#efcf97').cyl(330, 350, 40, 40, 0, -20.4, 0, '#e2bd7f').cyl(326, 326, 2, 40, 0, 0, 0, '#f0d6a2'); k.cyl(74, 74, 1, 24, 0, 1.2, 10, '#e6c68c').box(60, 1, 220, 0, 1, -110, '#e6c68c');
    for (i = 0; i < 46; i++) { a = hash(i, 1) * 6.28; var d = 90 + hash(i, 2) * 220; k.ball(2 + hash(i, 3) * 3, Math.cos(a) * d, 1, Math.sin(a) * d, '#d3a868', [1.4, 0.5, 1], 0); } g.add(k.mesh(0));
    var h = new Kit(); function tent(x, z, c, r) { h.cone(44, 62, 4, x, 30, z, c, [0, 0.785 + r, 0]).cone(20, 30, 4, x, 52, z, '#fffaf0', [0, 0.785 + r, 0]).box(20, 32, 4, x, 14, z + 27, INK).box(3, 3, 3, x, 68, z, '#1f6feb'); }
    tent(-128, -96, '#1f6feb', 0); tent(128, -96, '#e4572e', 0); tent(-182, 40, '#5aa469', 0.1); tent(186, 40, '#f0b93a', -0.1);
    h.box(16, 96, 18, -46, 46, -196, '#c98d55').box(16, 96, 18, 46, 46, -196, '#c98d55').box(124, 16, 22, 0, 98, -196, '#f2dcae').box(76, 84, 6, 0, 40, -204, '#1b2333').box(70, 5, 26, 0, 1, -182, '#c98d55').box(44, 14, 4, 0, 116, -194, '#1f6feb').cyl(2, 2, 34, 6, 0, 124, -200, '#9a6236');
    h.cyl(17, 19, 7, 10, 0, 3, 10, '#8b93a5'); for (i = 0; i < 5; i++) h.cyl(2.4, 2.4, 24, 6, Math.cos(i * 1.256) * 5, 9, 10 + Math.sin(i * 1.256) * 5, '#7a4a28', [Math.sin(i * 1.256) * 0.6, 0, -Math.cos(i * 1.256) * 0.6]);
    h.box(54, 16, 16, -112, 8, -42, '#9a6236').box(58, 3, 20, -112, 17, -42, '#fffaf0').box(9, 9, 9, -128, 23, -42, '#e4572e').cyl(4, 4, 11, 8, -110, 24, -42, '#5aa469').box(48, 16, 16, 112, 8, -42, '#9a6236').box(52, 3, 20, 112, 17, -42, '#1f6feb').ball(6, 112, 25, -42, '#8fd0ff');
    h.box(4, 40, 4, 128, 18, 88, '#9a6236').box(4, 40, 4, 168, 18, 88, '#9a6236').box(52, 32, 4, 148, 32, 88, '#c98d55').box(15, 12, 5, 138, 36, 90, '#fffaf0').box(15, 12, 5, 157, 30, 90, '#cfe0ff'); h.box(42, 24, 12, -150, 12, 84, '#7a5a3c'); for (i = 0; i < 6; i++) h.box(5, 13, 8, -166 + i * 6.4, 14, 87, ['#e4572e', '#1f6feb', '#f0b93a', '#5aa469', '#fffaf0', '#7b3fa0'][i]);
    [[-230, -130], [236, -120], [-250, 110], [240, 130], [-90, 210], [110, 220], [-60, -262], [84, -262]].forEach(function (p, n) { var s = 0.8 + hash(n, 9) * 0.6; h.cyl(8 * s, 9 * s, 46 * s, 7, p[0], 22 * s, p[1], '#5aa469').ball(8 * s, p[0], 45 * s, p[1], '#5aa469').cyl(5 * s, 5 * s, 18 * s, 6, p[0] + 15 * s, 30 * s, p[1], '#4c9259').ball(3 * s, p[0], 54 * s, p[1], '#ff8fb0', null, 0); });
    for (i = 0; i < 9; i++) { a = -2.75 + i * 0.29; h.cone(70 + hash(i, 5) * 40, 110 + hash(i, 6) * 120, 5, Math.cos(a) * 560, 20, Math.sin(a) * 560, i % 2 ? '#e39a63' : '#d67f4d'); }
    g.add(h.mesh(2)); var fire = at(new Kit().cone(9, 24, 6, 0, 10, 0, '#ff8a3c').cone(5, 15, 6, 2, 8, 2, '#ffd25c').mesh(1.4), 0, 8, 10); g.add(fire); g.userData.fire = fire; return g;
  }
  root.CanticleArt = { Kit: Kit, mats: mats, skin: skin, person: person, weapon: weapon, companion: companion, monster: function (k, lead) { return cachedRig(k, lead); }, room: room, hall: hall, gate: gate, thing: thing, camp: camp, shadow: shadow, at: at };
  // monsters share baked shapes: a clone keeps geometry, and the part links are found again by position in the tree
  var protos = {};
  function cachedRig(k, lead) {
    var id = k + (lead ? '!' : ''); if (!protos[id]) protos[id] = MON[k](lead); var p = protos[id], src = p.userData.r; p.userData.r = null; var c = p.clone(true); p.userData.r = src;
    var A = [], B = []; p.traverse(function (o) { A.push(o); }); c.traverse(function (o) { B.push(o); }); function f(o) { return Array.isArray(o) ? o.map(f) : o && o.isObject3D ? B[A.indexOf(o)] : o; }
    c.userData = { r: {} }; Object.keys(src).forEach(function (n) { c.userData.r[n] = f(src[n]); }); return c;
  }
})(window);
