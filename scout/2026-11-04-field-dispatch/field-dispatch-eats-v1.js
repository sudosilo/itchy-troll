// Food delivery mode. Orders come out of real pickup spots on the map, couriers ride real road routes,
// food cools from the moment it is ready, and late or cold food costs tips, refunds and rating.

// Game rules. Every price, timer and rate lives here so tuning never touches code.
const CONFIG = {
  timeScale: 1,                 // 1 means real time. Raise it to speed up testing.
  startGrant: 1500,
  roadFactor: 1.35,             // straight line distance times this equals road distance
  pickupMaxKm: 8,               // orders only come from spots within this distance of you
  dropKm: [0.8, 6],             // customers live between these distances from the pickup
  ordersPerCourierHour: 2.5,
  baseOrders: 3,
  ordersPerCourier: 2,
  prepMin: [6, 22],             // kitchen time before the food is ready
  cancelAfterReadyMin: 12,      // an order nobody takes is cancelled this long after it is ready
  hotMin: 20,                   // food stays hot this long after it is ready
  bagHotMin: 40,                // and this long in an insulated bag
  promiseSlackMin: 8,           // extra minutes added to the time promised to the customer
  veryLateMin: 20,              // this far past the promise the customer gets a refund
  serviceShare: 0.15,           // platform cut of the food subtotal
  feeBase: 2.5, feePerKm: 1.1,  // delivery fee paid by the customer
  bagPrice: 60,
  locationEveryMs: 20000,
  fixMaxAgeMs: 30000,
  driveMph: 25,
  driveConfirmS: 120,
  fallbackCenter: [36.1716, -115.1391]
};

// Fleet. cut is the share of the delivery fee the courier keeps. Tips always go to the courier.
const FLEET = {
  bike:    { label: "Bike courier",    icon: "🚲", price: 300,  kmh: 16, bags: 1, cut: 0.7 },
  scooter: { label: "Scooter courier", icon: "🛵", price: 900,  kmh: 30, bags: 2, cut: 0.72 },
  car:     { label: "Car courier",     icon: "🚗", price: 2000, kmh: 42, bags: 3, cut: 0.75 },
  van:     { label: "Catering van",    icon: "🚐", price: 5000, kmh: 40, bags: 6, cut: 0.78 }
};
// Pickup spot looks. Picked from the map's cuisine tag, never from a business name.
const LOOKS = [
  [/pizza/, "🍕", "Pizza place"], [/burger/, "🍔", "Burger spot"], [/mexican|taco|burrito|tex-mex/, "🌮", "Taco shop"],
  [/chinese/, "🥡", "Chinese takeout"], [/sushi|japanese|ramen/, "🍣", "Sushi bar"], [/chicken|wings/, "🍗", "Chicken place"],
  [/sandwich|sub|deli/, "🥪", "Sandwich shop"], [/thai|vietnamese|asian|noodle|korean/, "🍜", "Noodle house"],
  [/italian|pasta/, "🍝", "Italian kitchen"], [/indian|curry/, "🍛", "Curry house"], [/ice_cream|frozen_yogurt/, "🍦", "Ice cream shop"],
  [/donut/, "🍩", "Donut shop"], [/breakfast|pancake|diner/, "🥞", "Breakfast diner"], [/coffee/, "☕", "Coffee shop"]
];
const DROPS = [["🏠", "House"], ["🏢", "Apartment"], ["🏬", "Office"], ["🏨", "Hotel lobby"]];
function look(spot) {
  for (const [re, icon, label] of LOOKS) if (re.test(spot.cuisine || "")) return { icon, label };
  if (spot.kind === "cafe") return { icon: "☕", label: "Coffee shop" };
  if (spot.kind === "fast_food") return { icon: "🍟", label: "Fast food counter" };
  return { icon: "🍽️", label: "Restaurant" };
}

// Storage
const KEY = "field-dispatch-eats-v1";
const Store = {
  load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
};
let S = Store.load() || {
  cash: CONFIG.startGrant, couriers: [], orders: [], player: null, lastTick: Date.now(), nextId: 1,
  moving: false, passenger: false, stars: [], done: 0, earned: 0, refunds: 0, cancels: 0
};

// Helpers
const money = n => "$" + (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function dur(ms) {
  const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return h ? h + "h " + m + "m" : m ? m + "m " + x + "s" : x + "s";
}
function meters(a, b) {
  const R = 6371000, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const q = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(q));
}
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function playerPt() { return S.player ? [S.player.lat, S.player.lng] : CONFIG.fallbackCenter; }
function randomNear(c, km) {
  const b = Math.random() * 2 * Math.PI, dLat = km / 111.32 * Math.cos(b);
  const dLng = km / (111.32 * Math.cos(c[0] * Math.PI / 180)) * Math.sin(b);
  return [c[0] + dLat, c[1] + dLng];
}
const mps = c => FLEET[c.type].kmh / 3.6;
const orderById = id => S.orders.find(o => o.id === id);
const courierById = id => S.couriers.find(c => c.id === id);
const courierName = c => FLEET[c.type].label + " " + c.num;
const rating = () => S.stars.length ? S.stars.reduce((a, b) => a + b, 0) / S.stars.length : 5;
function rate(n) { S.stars.push(n); if (S.stars.length > 20) S.stars.shift(); }

// Pickup spots. Real spots from the map, loaded per area. Made up spots fill in until they arrive.
let SPOTS = [], spotTile = "", spotsReal = false;
function loadSpots(p) {
  const t = Math.floor(p[0] / 0.05) + ":" + Math.floor(p[1] / 0.05);
  if (t === spotTile) return; spotTile = t;
  fetch("/api/eats?lat=" + p[0] + "&lng=" + p[1]).then(r => r.ok ? r.json() : []).then(d => {
    if (Array.isArray(d) && d.length) { SPOTS = d; spotsReal = true; }
  }).catch(() => { spotTile = ""; });
}
function spotPool() {
  const near = SPOTS.filter(s => meters(playerPt(), [s.lat, s.lng]) <= CONFIG.pickupMaxKm * 1000);
  if (near.length) return near;
  if (!spotsReal) {
    const kinds = ["pizza", "burger", "mexican", "chinese", "sushi", "chicken", "sandwich", "thai", "coffee_shop", ""];
    while (SPOTS.length < 25) { const p = randomNear(playerPt(), rand(0.5, CONFIG.pickupMaxKm)); SPOTS.push({ id: "x" + SPOTS.length, lat: p[0], lng: p[1], kind: "restaurant", cuisine: pick(kinds) }); }
    return SPOTS;
  }
  return [];
}

// Roads. Each leg starts as a straight line estimate, then snaps to the real road route once it arrives.
const ROUTES = {};
const routeKey = (a, b) => a[0].toFixed(4) + "," + a[1].toFixed(4) + ";" + b[0].toFixed(4) + "," + b[1].toFixed(4);
function getRoute(a, b) {
  const k = routeKey(a, b);
  if (!ROUTES[k]) ROUTES[k] = fetch("/api/route?from=" + a[0] + "," + a[1] + "&to=" + b[0] + "," + b[1])
    .then(r => r.ok ? r.json() : null).then(d => {
      if (!d || !d.path || d.path.length < 2) { delete ROUTES[k]; return null; }
      const cum = [0]; for (let i = 1; i < d.path.length; i++) cum.push(cum[i - 1] + meters(d.path[i - 1], d.path[i]));
      d.cum = cum; ROUTES[k].done = d; return d;
    }).catch(() => { delete ROUTES[k]; return null; });
  return ROUTES[k];
}
function legMs(c, a, b) { return meters(a, b) * CONFIG.roadFactor / mps(c) * 1000 / CONFIG.timeScale; }
function startLeg(c, from, to, t) {
  const leg = { from, to, start: t, end: t + legMs(c, from, to), path: null, cum: null };
  c.leg = leg;
  snapLeg(c, leg);
}
function snapLeg(c, leg) {
  getRoute(leg.from, leg.to).then(r => {
    if (!r || c.leg !== leg) return;
    leg.path = r.path; leg.cum = r.cum;
    leg.end = leg.start + (r.dist || r.cum[r.cum.length - 1]) / mps(c) * 1000 / CONFIG.timeScale;
  });
}
function courierPt(c, now) {
  const L = c.leg; if (!L) return c.pos;
  const f = Math.min(1, Math.max(0, (now - L.start) / (L.end - L.start || 1)));
  if (L.path && L.cum) {
    const d = f * L.cum[L.cum.length - 1]; let i = 1;
    while (i < L.cum.length - 1 && L.cum[i] < d) i++;
    const a = L.path[i - 1], b = L.path[i], g = (d - L.cum[i - 1]) / ((L.cum[i] - L.cum[i - 1]) || 1);
    return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g];
  }
  return [L.from[0] + (L.to[0] - L.from[0]) * f, L.from[1] + (L.to[1] - L.from[1]) * f];
}
const bagsUsed = c => S.orders.filter(o => o.courierId === c.id).reduce((a, o) => a + o.bags, 0);
function courierState(c) {
  if (c.waitUntil) return "waiting";
  if (!c.stops.length) return "idle";
  return c.stops[0].type === "pickup" ? "pickup" : "drop";
}

// Orders
function spawn(now, dtH) {
  if (!S.couriers.length) return;
  const open = S.orders.filter(o => o.status === "open").length;
  if (open >= CONFIG.baseOrders + CONFIG.ordersPerCourier * S.couriers.length) return;
  const pull = Math.max(0.2, Math.min(1, (rating() - 2) / 3));
  if (open && Math.random() > Math.min(1, S.couriers.length * CONFIG.ordersPerCourierHour * pull * dtH)) return;
  const pool = spotPool(); if (!pool.length) return;
  const spot = pick(pool), at = [spot.lat, spot.lng];
  const big = S.couriers.some(c => FLEET[c.type].bags >= 3) && Math.random() < 0.12;
  const drop = randomNear(at, rand(CONFIG.dropKm[0], CONFIG.dropKm[1]));
  const km = meters(at, drop) * CONFIG.roadFactor / 1000;
  const prep = rand(CONFIG.prepMin[0], CONFIG.prepMin[1]) * (big ? 2 : 1);
  const food = big ? rand(150, 400) : rand(12, 48);
  const readyAt = now + prep * 60000 / CONFIG.timeScale;
  const promisedAt = readyAt + (km * 1000 / (30 / 3.6) * 1.4 + CONFIG.promiseSlackMin * 60) * 1000 / CONFIG.timeScale;
  const d = pick(DROPS);
  S.orders.push({ id: S.nextId++, spot: { id: spot.id, lat: spot.lat, lng: spot.lng, kind: spot.kind, cuisine: spot.cuisine },
    drop, dropIcon: big ? "🏬" : d[0], dropLabel: big ? "Office catering" : d[1], km, bags: big ? 3 : 1,
    food, fee: CONFIG.feeBase + CONFIG.feePerKm * km, tip: big ? rand(15, 60) : rand(0, 9),
    created: now, readyAt, promisedAt, status: "open", courierId: null });
}
function settle(c, o, t) {
  const hot = (c.bag ? CONFIG.bagHotMin : CONFIG.hotMin) * 60000 / CONFIG.timeScale;
  const cold = t - o.readyAt > hot, late = t > o.promisedAt, veryLate = t > o.promisedAt + CONFIG.veryLateMin * 60000 / CONFIG.timeScale;
  const service = o.food * CONFIG.serviceShare, keep = o.fee * (1 - FLEET[c.type].cut);
  let take = service + keep, stars = 5, note = "on time";
  if (late) { stars = 4; note = "late"; }
  if (cold) { stars = 2; note = "cold"; }
  if (veryLate || cold) { const refund = o.fee + (veryLate ? service : 0); take -= refund; S.refunds += refund; stars = veryLate ? 1 : stars; note = veryLate ? "very late, refunded" : "cold, fee refunded"; }
  const tip = late || cold ? o.tip * 0.3 : o.tip;
  S.cash += take; S.earned += take; S.done++; c.tips = (c.tips || 0) + tip; c.trips = (c.trips || 0) + 1; rate(stars);
  toast(look(o.spot).label + " order delivered " + note + ". You kept " + money(take) + ", tip " + money(tip) + ".");
  S.orders = S.orders.filter(x => x.id !== o.id);
}
function stepCourier(c, now) {
  let clock = null;
  for (let i = 0; i < 8; i++) {
    if (c.waitUntil) {
      if (now < c.waitUntil) return;
      const o = orderById(c.stops[0].orderId), t = c.waitUntil;
      c.waitUntil = null; if (o) { o.status = "carrying"; o.pickedAt = t; }
      c.stops.shift(); clock = t; continue;
    }
    if (c.leg) {
      if (now < c.leg.end) return;
      const t = c.leg.end; c.pos = c.leg.to; c.leg = null; clock = t;
      const st = c.stops[0], o = st && orderById(st.orderId);
      if (!o) { c.stops.shift(); continue; }
      if (st.type === "pickup") {
        if (o.readyAt > t) { c.waitUntil = o.readyAt; continue; }
        o.status = "carrying"; o.pickedAt = t; c.stops.shift(); continue;
      }
      settle(c, o, t); c.stops.shift(); continue;
    }
    if (c.stops.length) {
      const st = c.stops[0], o = orderById(st.orderId);
      if (!o) { c.stops.shift(); continue; }
      const to = st.type === "pickup" ? [o.spot.lat, o.spot.lng] : o.drop;
      startLeg(c, c.pos, to, clock === null ? now : clock); continue;
    }
    return;
  }
}
function tick() {
  const now = Date.now(), dtH = Math.max(0, now - S.lastTick) * CONFIG.timeScale / 3600000;
  S.couriers.forEach(c => stepCourier(c, now));
  const cut = CONFIG.cancelAfterReadyMin * 60000 / CONFIG.timeScale;
  S.orders = S.orders.filter(o => {
    if (o.status !== "open" || now < o.readyAt + cut) return true;
    S.cancels++; rate(3); toast("A " + look(o.spot).label.toLowerCase() + " order sat too long and the customer cancelled."); return false;
  });
  spawn(now, dtH);
  S.lastTick = now; Store.save(S); draw(now);
}

// Location. Uses the fix the phone already has when it is fresh enough.
let locStatus = "Finding location";
function onFix(p) {
  const now = Date.now(), pt = { lat: p.coords.latitude, lng: p.coords.longitude, t: p.timestamp };
  if (!FIXES.length || pt.t > FIXES[FIXES.length - 1].t) FIXES.push(pt);
  FIXES = FIXES.filter(f => now - f.t < 360000);
  const first = !S.player; S.player = pt;
  if (first) { map.setView(playerPt(), 14); SPOTS = SPOTS.filter(s => s.id[0] !== "x"); }
  loadSpots(playerPt());
  locStatus = "Location " + dur(now - pt.t) + " old";
}
function locate() {
  if (!navigator.geolocation) { locStatus = "No location, using default"; return; }
  navigator.geolocation.getCurrentPosition(onFix, () => { locStatus = "Location off, using default"; },
    { enableHighAccuracy: false, maximumAge: CONFIG.fixMaxAgeMs, timeout: 10000 });
}

// Actions
function hire(type) {
  const F = FLEET[type];
  if (S.cash < F.price) return toast("Not enough cash for a " + F.label.toLowerCase() + ".");
  S.cash -= F.price;
  const num = S.couriers.filter(c => c.type === type).length + 1;
  S.couriers.push({ id: S.nextId++, type, num, pos: playerPt(), stops: [], leg: null, waitUntil: null, bag: false, tips: 0, trips: 0 });
  toast(F.label + " " + num + " is on the clock near you."); tick();
}
function buyBag(id) {
  const c = courierById(id); if (!c || c.bag) return;
  if (S.cash < CONFIG.bagPrice) return toast("Not enough cash for an insulated bag.");
  S.cash -= CONFIG.bagPrice; c.bag = true; toast(courierName(c) + " has an insulated bag now."); tick();
}
function assign(cid, oid) {
  if (S.moving && !S.passenger) return;
  const c = courierById(cid), o = orderById(oid);
  if (!c || !o || o.status !== "open") return;
  if (bagsUsed(c) + o.bags > FLEET[c.type].bags) return toast(courierName(c) + " has no room for this order.");
  o.status = "assigned"; o.courierId = c.id;
  c.stops.push({ type: "pickup", orderId: o.id }, { type: "drop", orderId: o.id });
  sel = null; tick();
}

// Drawing
document.title = "Field Dispatch Eats";
document.querySelector("nav").innerHTML = '<button data-tab="orders" class="on">Orders</button><button data-tab="couriers">Couriers</button><button data-tab="shop">Shop</button>';
const map = L.map("map", { zoomControl: false }).setView(CONFIG.fallbackCenter, 13);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
const me = L.marker(CONFIG.fallbackCenter, { icon: L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [22, 22] }) }).addTo(map);
const marks = {}, lines = {};
let tab = "orders", sel = null;
function pin(id, pt, icon, dim) {
  const html = '<div class="pin' + (dim ? " dim" : "") + '">' + icon + "</div>";
  if (!marks[id]) {
    marks[id] = L.marker(pt, { icon: L.divIcon({ className: "", html, iconSize: [24, 24] }) }).addTo(map); marks[id].html = html;
    if (id[0] === "o" || id[0] === "d") marks[id].on("click", () => { sel = +id.slice(1); tab = "orders"; draw(Date.now()); });
  } else {
    marks[id].setLatLng(pt);
    if (marks[id].html !== html) { marks[id].setIcon(L.divIcon({ className: "", html, iconSize: [24, 24] })); marks[id].html = html; }
  }
}
function line(id, path, color, dash, live) {
  live.add(id);
  if (lines[id] && lines[id].src === path) return;
  if (lines[id]) map.removeLayer(lines[id]);
  lines[id] = L.polyline(path, { color, weight: 4, opacity: 0.55, dashArray: dash }).addTo(map); lines[id].src = path;
}
function draw(now) {
  document.getElementById("cash").textContent = money(S.cash);
  document.getElementById("status").textContent = "★ " + rating().toFixed(1) + ". " + S.couriers.length + " couriers, " + S.orders.length + " orders. " + locStatus;
  const MV = { still: ["🧍", "Still", "b-still"], walking: ["🚶", "Walking", "b-walk"], maybe: ["🚗", "Driving?", "b-maybe"], driving: ["🚗", "Driving", "b-drive"] }[moveState];
  const mb = document.getElementById("move"); mb.textContent = MV[0] + " " + MV[1]; mb.className = "badge " + MV[2];
  const lock = document.getElementById("lock");
  lock.firstChild.textContent = "Driving. Dispatch is locked.";
  lock.style.display = S.moving && !S.passenger ? "block" : "none";
  me.setLatLng(playerPt());
  const live = new Set(), liveLines = new Set();
  const busy = new Set(S.orders.map(o => o.spot.id));
  SPOTS.forEach(s => {
    if (busy.has(s.id) || meters(playerPt(), [s.lat, s.lng]) > 3000) return;
    const id = "s" + s.id; live.add(id); pin(id, [s.lat, s.lng], look(s).icon, true);
  });
  S.orders.forEach(o => {
    if (o.status !== "carrying") { const id = "o" + o.id; live.add(id); pin(id, [o.spot.lat, o.spot.lng], look(o.spot).icon, o.status === "open" && now < o.readyAt && sel !== o.id); }
    const id = "d" + o.id; live.add(id); pin(id, o.drop, o.dropIcon, o.status === "open" && sel !== o.id);
    if (sel === o.id) line("sel", [[o.spot.lat, o.spot.lng], o.drop], "#1F6FEB", "4 8", liveLines);
  });
  S.couriers.forEach(c => {
    const id = "c" + c.id; live.add(id); pin(id, courierPt(c, now), FLEET[c.type].icon);
    if (c.leg && c.leg.path) line("l" + c.id, c.leg.path, c.stops[0] && c.stops[0].type === "drop" ? "#2E8B57" : "#1F6FEB", null, liveLines);
  });
  Object.keys(marks).forEach(id => { if (!live.has(id)) { map.removeLayer(marks[id]); delete marks[id]; } });
  Object.keys(lines).forEach(id => { if (!liveLines.has(id)) { map.removeLayer(lines[id]); delete lines[id]; } });
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  const P = document.getElementById("pane"), top = P.scrollTop;
  P.innerHTML = tab === "orders" ? ordersHtml(now) : tab === "couriers" ? couriersHtml(now) : shopHtml();
  P.scrollTop = top;
}
function ordersHtml(now) {
  if (!S.couriers.length) return '<div class="empty">Hire your first courier in the Shop to start getting orders.</div>';
  if (!S.orders.length) return '<div class="empty">No orders yet. Kitchens near you will start sending them.</div>';
  const locked = S.moving && !S.passenger;
  const words = { open: "", assigned: "Courier heading to pickup.", carrying: "Food is on the way." };
  return S.orders.slice().sort((a, b) => a.promisedAt - b.promisedAt).map(o => {
    const L = look(o.spot), ready = o.readyAt - now, left = o.promisedAt - now;
    const yours = o.food * CONFIG.serviceShare + o.fee * 0.27;
    let h = '<div class="row" data-act="select" data-id="' + o.id + '"><h3>' + L.icon + " " + L.label + " to " + o.dropIcon + " " + o.dropLabel + "</h3>" +
      '<div class="meta">' + (left < 600000 / CONFIG.timeScale ? '<span class="tag t-late">Due soon</span>' : "") +
      (o.bags > 1 ? '<span class="tag t-onsite">Catering</span>' : "") +
      "About " + money(yours) + " for you. " + o.km.toFixed(1) + " km drop. " +
      (ready > 0 ? "Ready in " + dur(ready) + ". " : "Ready now. ") + "Promised in " + dur(left) + ". " + words[o.status] + "</div>";
    if (sel === o.id && o.status === "open") {
      const ok = S.couriers.filter(c => bagsUsed(c) + o.bags <= FLEET[c.type].bags);
      h += ok.length ? ok.map(c => {
        const from = c.stops.length ? (c.stops[c.stops.length - 1].type === "drop" ? (orderById(c.stops[c.stops.length - 1].orderId) || {}).drop || courierPt(c, now) : courierPt(c, now)) : courierPt(c, now);
        const km = (meters(from, [o.spot.lat, o.spot.lng]) * CONFIG.roadFactor / 1000).toFixed(1);
        return '<button class="btn main" data-act="assign" data-c="' + c.id + '" data-o="' + o.id + '"' + (locked ? " disabled" : "") + ">Send " + FLEET[c.type].icon + " " + courierName(c) +
          ", " + km + " km to pickup" + (c.stops.length ? " after " + c.stops.length / 2 + " in queue" : "") + "</button>";
      }).join("") : '<div class="meta">No courier has room for this order.</div>';
    }
    return h + "</div>";
  }).join("");
}
function couriersHtml(now) {
  if (!S.couriers.length) return '<div class="empty">No couriers yet. Hire one in the Shop.</div>';
  const words = { idle: ["t-idle", "Waiting for an order"], pickup: ["t-enroute", "Riding to pickup"], waiting: ["t-late", "Waiting on the kitchen"], drop: ["t-onsite", "Delivering"] };
  return S.couriers.map(c => {
    const F = FLEET[c.type], st = courierState(c), w = words[st];
    const eta = c.waitUntil ? "Food ready in " + dur(c.waitUntil - now) + ". " : c.leg ? "Arrives in " + dur(c.leg.end - now) + ". " : "";
    return '<div class="row"><h3>' + F.icon + " " + courierName(c) + '</h3><div class="meta"><span class="tag ' + w[0] + '">' + w[1] + "</span>" + eta +
      "Bags " + bagsUsed(c) + " of " + F.bags + ". Trips " + (c.trips || 0) + ", tips earned " + money(c.tips || 0) + ". Keeps " + Math.round(F.cut * 100) + "% of the delivery fee.</div>" +
      (c.bag ? '<div class="meta">Insulated bag keeps food hot longer.</div>' : '<button class="btn" data-act="bag" data-c="' + c.id + '"' + (S.cash < CONFIG.bagPrice ? " disabled" : "") + ">Buy insulated bag, " + money(CONFIG.bagPrice) + "</button>") + "</div>";
  }).join("");
}
function shopHtml() {
  return '<div class="row"><div class="meta">Rating ★ ' + rating().toFixed(1) + ". Delivered " + S.done + ", cancelled " + S.cancels + ". Earned " + money(S.earned) + ", refunded " + money(S.refunds) + ".</div>" +
    '<div class="meta">Pickup spots: ' + (spotsReal ? "real kitchens from the map" : "placeholder spots until the map loads") + ".</div>" +
    '<button class="btn" data-act="restart">Restart delivery game</button></div>' +
    Object.entries(FLEET).map(([k, F]) => '<div class="row"><h3>' + F.icon + " " + F.label + "</h3>" +
      '<div class="meta">' + money(F.price) + " to hire. " + F.kmh + " km/h, carries " + F.bags + (F.bags > 1 ? " orders" : " order") + ". Keeps " + Math.round(F.cut * 100) + "% of each delivery fee plus tips.</div>" +
      '<button class="btn" data-act="hire" data-k="' + k + '"' + (S.cash < F.price ? " disabled" : "") + ">Hire</button></div>").join("");
}
let tt;
function toast(m) { const e = document.getElementById("toast"); e.textContent = m; e.style.display = "block"; clearTimeout(tt); tt = setTimeout(() => e.style.display = "none", 3500); }

document.querySelector("nav").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { tab = b.dataset.tab; draw(Date.now()); } });
document.body.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act;
  if (a === "hire") hire(b.dataset.k);
  else if (a === "assign") { e.stopPropagation(); assign(+b.dataset.c, +b.dataset.o); }
  else if (a === "bag") buyBag(+b.dataset.c);
  else if (a === "passenger") { S.passenger = true; tick(); }
  else if (a === "restart") { if (confirm("Wipe the delivery game and start over with the grant?")) { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); } }
  else if (a === "select") {
    const id = +b.dataset.id; sel = sel === id ? null : id;
    const o = orderById(id); if (o && sel) map.fitBounds([[o.spot.lat, o.spot.lng], o.drop], { padding: [40, 40], maxZoom: 15 });
    draw(Date.now());
  }
});

if (S.player) map.setView(playerPt(), 14);
loadSpots(playerPt());
S.couriers.forEach(c => { if (c.leg && !c.leg.path) snapLeg(c, c.leg); });
locate(); setInterval(locate, CONFIG.locationEveryMs);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { locate(); tick(); } });
tick(); setInterval(tick, 1000);
