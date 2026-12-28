/* Who hosts each app. Adds a small host mark at the front of every app row, worked out from the app's own address,
   and a Railway section listing every Railway service that serves a web page (railway-sites-v1.json, every three hours). */
(function () {
  var HOSTS = [
    { test: /\.vercel\.app$|(^|\.)mohave\.wtf$/, name: "Vercel", mark: String.fromCharCode(0x25b2), color: "#222222" },
    { test: /\.up\.railway\.app$|\.railway\.app$/, name: "Railway", mark: String.fromCodePoint(0x1f682), color: "#7a3cff", emoji: true },
    { test: /\.github\.io$/, name: "GitHub Pages", mark: String.fromCodePoint(0x1f4c3), color: "#2da44e", emoji: true },
    { test: /\.pages\.dev$|\.workers\.dev$/, name: "Cloudflare", mark: String.fromCodePoint(0x2601, 0xfe0f), color: "#f38020", emoji: true },
    { test: /\.netlify\.app$/, name: "Netlify", mark: String.fromCodePoint(0x1f310), color: "#00a7b5", emoji: true },
    { test: /\.itch\.io$/, name: "itch.io", mark: "i", color: "#fa5c5c" },
    { test: /(^|\.)etsy\.com$/, name: "Etsy", mark: String.fromCodePoint(0x1f9f6), color: "#f1641e", emoji: true },
    { test: /\.myshopify\.com$|(^|\.)shop\.app$/, name: "Shopify", mark: String.fromCodePoint(0x1f6d2), color: "#5e8e3e", emoji: true },
    { test: /(^|\.)gumroad\.com$/, name: "Gumroad", mark: String.fromCodePoint(0x1f36c), color: "#ff5ec8", emoji: true },
    { test: /(^|\.)newgrounds\.com$/, name: "Newgrounds", mark: String.fromCodePoint(0x1f4a5), color: "#ff7f00", emoji: true },
    { test: /(^|\.)crazygames\.com$/, name: "CrazyGames", mark: String.fromCodePoint(0x1f92a), color: "#6842ff", emoji: true }
  ];
  var PAD = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="vertical-align:middle;fill:currentColor"><path d="M4.6 3.5h6.8c1.6 0 2.7 1 3.1 2.6l1.1 4.6c.4 1.7-.6 2.8-1.9 2.8-.9 0-1.5-.5-2-1.2l-.8-1.1H5.1l-.8 1.1c-.5.7-1.1 1.2-2 1.2-1.3 0-2.3-1.1-1.9-2.8l1.1-4.6c.4-1.6 1.5-2.6 3.1-2.6z"/><path d="M4.1 6.2h1v1.1h1.1v1h-1.1v1.1h-1V8.3H3V7.3h1.1z" fill="#000"/><circle cx="11.2" cy="6.9" r=".8" fill="#000"/><circle cx="12.6" cy="8.4" r=".8" fill="#000"/></svg><span style="display:none">itch</span>';
  /* itch.io always shows as the game controller button, the same one the Itchy Troll ledger adds */
  function itchPad(p, page) {
    if (p.getAttribute("data-itch")) return;
    var a = p.querySelector("a");
    if (!a) return;
    var name = a.textContent.trim();
    p.setAttribute("data-itch", "1");
    var b = document.createElement("button");
    b.type = "button";
    b.innerHTML = PAD;
    b.title = "Play " + name + " on itch.io";
    b.setAttribute("aria-label", b.title);
    b.style.cssText = "margin-left:8px;background:black;color:#b48cf0;border:1px solid #888888;padding:1px 5px;cursor:pointer;line-height:1;";
    b.onclick = function () { window.open(page, "_blank", "noopener"); };
    var gh = p.querySelector(".gh-btn");
    (gh || a).insertAdjacentElement("afterend", b);
  }
  /* store links sit with the GitHub and game controller buttons, boxed the same way */
  /* hosts that already have their own boxed button from another script */
  var OWN = { "GitHub Pages": ".gp-btn", "Railway": ".rw-btn", "Cloudflare": ".cf-btn" };
  function storeBtn(p, h, href) {
    if (OWN[h.name] && p.querySelector(OWN[h.name])) return;
    if (p.querySelector('.store-btn[data-h="' + h.name + '"]')) return;
    var a = p.querySelector("a");
    if (!a) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "store-btn";
    b.setAttribute("data-h", h.name);
    b.innerHTML = '<span style="display:inline-block;width:14px;height:14px;font-size:12px;line-height:14px;text-align:center;vertical-align:middle">' + h.mark + '</span>';
    b.title = "Open " + a.textContent.trim() + " on " + h.name;
    b.setAttribute("aria-label", b.title);
    b.style.cssText = "margin-left:8px;background:black;color:#ffffff;border:1px solid #888888;padding:1px 5px;cursor:pointer;line-height:1;";
    b.onclick = function () { window.open(href, "_blank", "noopener"); };
    storeSpot(p).insertAdjacentElement("afterend", b);
  }
  /* right after the GitHub, link and game controller buttons */
  function storeSpot(p) {
    var a = p.querySelector("a"), last = a, n = a.nextElementSibling;
    while (n && (n.classList.contains("gh-btn") || n.classList.contains("store-btn") || (n.tagName === "BUTTON" && !n.classList.contains("troll-toggle") && /itch|link|open|visit/i.test(n.title || n.getAttribute("aria-label") || "")) || (n.tagName === "A" && n !== a && !n.classList.contains("host-mark")))) { last = n; n = n.nextElementSibling; }
    return last;
  }
  function hostOf(href) {
    var h = "";
    try { h = new URL(href, location.href).hostname; } catch (e) { return null; }
    for (var i = 0; i < HOSTS.length; i++) if (HOSTS[i].test.test(h)) return HOSTS[i];
    return { name: "Other host (" + h + ")", mark: "?", color: "#888888" };
  }
  function css() {
    var s = document.createElement("style");
    s.textContent = ".host-mark{display:inline-block;min-width:1.1em;height:1.1em;line-height:1.1em;margin-left:10px;font-size:.72em;font-weight:700;text-align:center;border-radius:3px;color:#fff;-webkit-text-fill-color:#fff;vertical-align:.12em;font-family:system-ui,sans-serif}"
      + "a.host-mark{text-decoration:none;cursor:pointer}a.host-mark:hover{filter:brightness(1.15)}"
      + ".host-mark.emoji{background:transparent!important;font-size:.95em;font-weight:400;min-width:auto;-webkit-text-fill-color:initial}"
      + ".host-mark.vercel{background:transparent!important;color:inherit;-webkit-text-fill-color:currentColor;opacity:.75}";
    document.head.appendChild(s);
  }
  /* the host mark goes at the end of the row, after the colored dropdown ticks */
  function place(p, m) {
    var ticks = p.querySelectorAll(".troll-toggle");
    var last = ticks.length ? ticks[ticks.length - 1] : null;
    if (last) { if (last.nextSibling !== m) last.insertAdjacentElement("afterend", m); }
    else if (p.lastElementChild !== m) p.appendChild(m);
    var x = p.querySelectorAll(".host-extra"), at = m;
    for (var i = 0; i < x.length; i++) { if (at.nextSibling !== x[i]) at.insertAdjacentElement("afterend", x[i]); at = x[i]; }
  }
  function mark() {
    var links = document.querySelectorAll("#category-view p > a, #alpha-view p > a");
    Array.prototype.forEach.call(links, function (a) {
      var p = a.parentNode;
      if (!p) return;
      Array.prototype.forEach.call(p.querySelectorAll(".store-btn"), function (x) { var o = OWN[x.getAttribute("data-h")]; if (o && p.querySelector(o)) x.remove(); });
      var sb = p.querySelectorAll(".store-btn");
      for (var j = 0; j < sb.length; j++) { var spot = storeSpot(p); if (spot !== sb[j] && spot.nextElementSibling !== sb[j]) spot.insertAdjacentElement("afterend", sb[j]); }
      var have = p.querySelector(".host-mark:not(.host-extra)");
      if (have) { place(p, have); return; }
      var h = hostOf(a.getAttribute("href") || "");
      if (!h) return;
      if (h.name === "itch.io") { itchPad(p, a.href); return; }
      if (h.emoji) { storeBtn(p, h, a.href); return; }
      var m = document.createElement("span");
      m.className = "host-mark" + (h.name === "Vercel" ? " vercel" : "");
      m.textContent = h.mark;
      m.title = "Hosted on " + h.name;
      m.setAttribute("aria-label", m.title);
      if (h.emoji) m.className += " emoji"; else if (h.name !== "Vercel") m.style.background = h.color;
      place(p, m);
    });
  }
  function ageColor(d) {
    if (!d) return "#888888";
    var days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
    return days < 7 ? "#00ff00" : days < 30 ? "#ffff00" : days < 60 ? "#ffa500" : days < 90 ? "#ff4444" : "#888888";
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* Sites on other hosts join the normal lists: Unsorted in Category View (or the category named in CATS),
     and their sorted spot in Alphabetical View. A site that already has a row gets an extra host mark instead. */
  var CATS = {
    "radio": "Music and Visualizers",
    "2026-04-20-blue-dustdevil": "Pedals and Instruments",
    "2026-11-25-green-starfighter": "Games: Arcade and Action",
    "2026-12-06-blue-trailscope": "Tools: Everyday and Creative",
    "2026-12-11-orange-highway": "Games: Arcade and Action",
    "2026-12-11-orange-rack-rot": "Games: Puzzle and Party",
    "2026-12-12-green-mathsynth": "Music and Visualizers",
    "2026-12-13-blue-snowball": "Games: Arcade and Action",
    "2026-12-13-orange-pressrun": "Games: Tycoon and Builders",
    "2026-12-15-orange-plc3d": "Simulators",
    "2026-12-15-orange-zionstats": "Tools: Dev and Agents",
    "2026-12-16-blue-aislekitchen": "Tools: Everyday and Creative",
    "2026-12-16-blue-voicelineage": "Tools: Everyday and Creative",
    "2026-12-16-orange-hmisim": "Simulators",
    "2026-12-17-blue-broadside": "Games: Arcade and Action",
    "2026-12-17-green-fight-sound-beat-maker": "Pedals and Instruments",
    "2026-12-17-orange-battleship": "Online Games",
    "2026-12-17-orange-dickdeck": "Hardware",
    "2026-12-17-orange-warp-speed": "Games: Arcade and Action",
    "2026-12-18-blue-bluebelt": "Games: Arcade and Action",
    "2026-12-18-green-human-beatbox": "Pedals and Instruments",
    "2026-12-18-orange-boarding": "Games: Tycoon and Builders",
    "2026-12-18-orange-hamstudy": "Tools: Learning",
    "2026-12-18-orange-lifecells": "Games: Puzzle and Party",
    "2026-12-19-blue-dogvanish": "Games: Arcade and Action",
    "2026-12-19-green-apartment-complex-simulator": "Simulators",
    "2026-12-19-orange-bandtees": "Games: Tycoon and Builders",
    "2026-12-19-orange-catmosaic": "Games: Puzzle and Party",
    "2026-12-19-orange-clutchcable": "Simulators",
    "2026-12-19-orange-tvwall": "Music and Visualizers",
    "2026-12-19-purple-notebrain": "Tools: Everyday and Creative",
    "2026-12-20-blue-crowdprotest": "Games: Arcade and Action",
    "2026-12-20-blue-keyloop": "Pedals and Instruments",
    "2026-12-20-blue-roadsketch": "Tools: Everyday and Creative",
    "2026-12-20-orange-pajamastan-avionics": "Simulators",
    "2026-12-21-blue-lawnmower": "Simulators",
    "2026-12-21-blue-pressurewasher": "Simulators",
    "2026-12-21-green-elisha-gray": "Pedals and Instruments",
    "2026-12-21-green-noodles": "Games: Tycoon and Builders",
    "2026-12-21-orange-floorscrubber": "Simulators",
    "2026-12-21-orange-monolith": "Tools: Dev and Agents",
    "2026-12-21-orange-prismwall": "Music and Visualizers",
    "2026-12-21-purple-dt-flagging": "Field Work",
    "2026-12-21-purple-legs-last": "Games: Tycoon and Builders",
    "2026-12-22-green-orange-sports-ball": "Games: Arcade and Action",
    "2026-12-22-purple-simon-says": "Games: Puzzle and Party",
    "2026-12-23-orange-foldwall": "Hardware",
    "2026-12-23-purple-pajamastanradio": "Music and Visualizers",
    "2026-12-24-blue-coldsoup": "Games: Arcade and Action",
    "2026-12-24-orange-fencebuilder": "Simulators",
    "2026-12-24-orange-irrigation": "Simulators",
    "2026-12-26-orange-rivertown": "Games: Tycoon and Builders",
    "2026-12-26-purple-solenoid-symmetry": "Games: Puzzle and Party",
    "chromahum-zq": "Music and Visualizers",
    "welcome-2-Mohavetech": "Business and Equipment",
    "Floor Scrubber Simulator": "Simulators",
    "2026-12-13-orange-shirts": "Business and Equipment",
    "2026-11-25-ten-turn-machine": "Games: Puzzle and Party",
    "2026-11-27-blue-familytree": "Simulators",
    "2026-11-27-orange-whatareyou": "Games: Puzzle and Party",
    "2026-12-04-blue-cydgame": "Hardware",
    "2026-12-06-orange-fairing": "Games: Arcade and Action",
    "2026-12-07-blue-bayduel": "Games: Arcade and Action",
    "2026-12-07-orange-voltmeter": "Tools: Learning",
    "2026-12-08-blue-phonemirror": "Hardware",
    "2026-12-09-blue-fartman": "Online Games",
    "2026-12-09-green-skyfreight": "Games: Tycoon and Builders",
    "2026-12-11-blue-beanblast": "Games: Arcade and Action",
    "2026-12-11-blue-glittermixer": "Games: Tycoon and Builders",
    "2026-12-11-orange-fingerlift": "Games: Puzzle and Party",
    "2026-12-11-orange-ghost-wall": "Hardware",
    "2026-12-11-orange-junglepedal": "Pedals and Instruments",
    "2026-12-11-orange-orehauler": "Games: Arcade and Action",
    "2026-12-11-orange-retailtherapy": "Games: Tycoon and Builders",
    "2026-12-12-orange-botwarehouse": "Games: Tycoon and Builders",
    "2026-12-12-orange-roboshipper": "Games: Tycoon and Builders",
    "anthropic-percentage-pop-up-game": "Games: Arcade and Action",
    "beewars": "Games: Arcade and Action",
    "bpm-finder": "Music and Visualizers",
    "cockpit-racer": "Games: Arcade and Action",
    "dronecamp": "Business and Equipment",
    "stackloom-meta": "Games: Tycoon and Builders", // BLUE PHONE EDIT
    "South Mountain, Phoenix, Arizona": "Business and Equipment",
    "2026-11-28-green-buffet-tycoon": "Games: Tycoon and Builders", "welcome-to-the-madness": "Games: Arcade and Action", "skwiglemint": "Games: Puzzle and Party",
    "termbeat": "Music and Visualizers", "bitfield-synth": "Music and Visualizers",
    "pipeline-builder": "Tools: Dev and Agents", "dollar-stumbler": "Tools: Learning",
    "Matop-railway": "Business and Equipment",
    "buffet-tycoon": "Games: Tycoon and Builders", "2026-11-26-green-ghostwing": "Games: Arcade and Action", "2026-11-27-purple-sodashelf": "Games: Tycoon and Builders",
    "2026-11-28-blue-supplydrop": "Games: Arcade and Action", "2026-11-28-blue-trebuchet": "Games: Arcade and Action", "2026-11-28-orange-balloondrop": "Games: Arcade and Action",
    "skwiggle-mint-pin": "Backends, not for visitors", "sudosilo.github.io": "Backends, not for visitors"
  };
  /* store listing title to hub row, when the names differ */
  var ALIAS = { packetbaron: "2026-11-19-orange-packets", skyflow: "skyflow-orange" };
  function key(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function rowName(p) { var a = p.querySelector("a"); return a ? a.textContent.trim() : ""; }
  function section(box, title) {
    var hs = box.querySelectorAll("h2");
    for (var i = 0; i < hs.length; i++) if (hs[i].textContent.trim() === title) return hs[i];
    return null;
  }
  function insertSorted(box, head, row, name) {
    var n = head ? head.nextElementSibling : box.firstElementChild;
    while (n && n.tagName === "P" && rowName(n).toLowerCase() < name.toLowerCase()) n = n.nextElementSibling;
    while (n && n.tagName === "DIV" && n.className.indexOf("troll-panel") >= 0) n = n.nextElementSibling;
    box.insertBefore(row, n || null);
  }
  function extraMark(p, h, href) {
    if (h.emoji) { if (href) storeBtn(p, h, href); return; }
    if (h.name === "itch.io") { if (href) itchPad(p, href); return; }
    if (p.querySelector('.host-extra[data-h="' + h.name + '"]')) return;
    var m = document.createElement(href ? "a" : "span");
    if (href) { m.href = href; m.target = "_blank"; m.rel = "noopener"; }
    m.className = "host-mark host-extra";
    m.setAttribute("data-h", h.name);
    m.textContent = h.mark;
    m.title = href ? "Open on " + h.name : "Also on " + h.name;
    m.setAttribute("aria-label", m.title);
    if (h.emoji) m.className += " emoji"; else m.style.background = h.color;
    p.appendChild(m);
  }
  function addSites(list) {
    var web = list.filter(function (s) { return s.kind === "site"; });
    ["category-view", "alpha-view"].forEach(function (id) {
      var box = document.getElementById(id);
      if (!box) return;
      var have = {};
      Array.prototype.forEach.call(box.querySelectorAll("p > a"), function (a) { have[key(a.textContent)] = a.parentNode; });
      web.forEach(function (s) {
        var h = hostOf("https://" + s.domain);
        var old = have[key(s.name)];
        if (!old && s.store) { var sk = key(s.name); for (var al in ALIAS) if (sk.indexOf(al) === 0) old = have[key(ALIAS[al])]; }
        if (!old && s.store) { var k = key(s.name); for (var n in have) if (n.length >= 5 && (k.indexOf(n) >= 0 || n.indexOf(k) >= 0) && (!old || n.length > key(rowName(old)).length)) old = have[n]; }
        if (old) { if (s.store || !old.getAttribute("data-xhost")) { if (hostOf(old.querySelector("a").getAttribute("href") || "").name !== h.name) extraMark(old, h, "https://" + s.domain); } return; }
        var p = document.createElement("p");
        p.setAttribute("data-xhost", h.name);
        p.innerHTML = '<a href="https://' + esc(s.domain) + '" style="color:' + ageColor(s.lastDeploy) + '">' + esc(s.name) + '</a>';
        if (id === "alpha-view") insertSorted(box, null, p, s.name);
        else {
          var head = section(box, CATS[s.name] || "Unsorted");
          if (!head) { head = document.createElement("h2"); head.textContent = "Unsorted"; box.appendChild(head); }
          var n = head.nextElementSibling;
          while (n && n.tagName !== "H2") n = n.nextElementSibling;
          box.insertBefore(p, n || null);
        }
        have[key(s.name)] = p;
      });
    });
  }

  /* Rows still under Unsorted in Category View move to the category CATS or the auto-sort scan gives them. */
  function sortUnsorted() {
    var box = document.getElementById("category-view"); if (!box) return;
    var un = section(box, "Unsorted"); if (!un) return;
    var rows = [], n = un.nextElementSibling;
    while (n && n.tagName !== "H2") { if (n.tagName === "P") rows.push(n); n = n.nextElementSibling; }
    rows.forEach(function (p) {
      var a = p.querySelector("a"); if (!a) return;
      var c = CATS[(a.title || a.textContent).trim()]; if (!c) return;
      var head = section(box, c); if (!head) return;
      var m = head.nextElementSibling;
      while (m && m.tagName !== "H2") m = m.nextElementSibling;
      box.insertBefore(p, m || null);
    });
  }
  /* Rows whose address failed the weekly check get a small warning mark. */
  function flagBroken(list, when) {
    if (!list.length) return;
    var bad = {};
    list.forEach(function (b) { bad[String(b.url).replace(/^https?:\/\//, "").replace(/\/$/, "")] = b.code; });
    Array.prototype.forEach.call(document.querySelectorAll("#category-view p > a:first-child, #alpha-view p > a:first-child"), function (a) {
      var k = String(a.getAttribute("href") || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
      if (!(k in bad) || a.parentNode.querySelector(".broken-mark")) return;
      var w = document.createElement("span");
      w.className = "broken-mark"; w.textContent = "\u26A0";
      w.title = "This address did not load in the weekly check" + (when ? " on " + String(when).slice(0, 10) : "") + (bad[k] ? " (answered " + bad[k] + ")" : "");
      w.style.cssText = "margin-left:6px;color:#e0a000;font-size:.9em;cursor:help";
      a.parentNode.insertBefore(w, a.nextSibling);
    });
  }
  function start() {
    css();
    var load = function (f) { return fetch(f + "?t=" + Math.floor(Date.now() / 600000), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { sites: [] }; }).catch(function () { return { sites: [] }; }); };
    Promise.all([load("railway-sites-v1.json"), load("cloudflare-sites-v1.json"), load("pages-v1.json"), load("stores-v1.json"), load("cats-auto-v1.json"), load("broken-v1.json")]).then(function (j) {
      // categories picked by the auto-sort scan fill in wherever CATS has none
      var auto = (j[4] && j[4].cats) || {};
      for (var an in auto) if (!CATS[an] && auto[an] !== "Unsorted") CATS[an] = auto[an];
      var pages = ((j[2] && j[2].sites) || []).map(function (g) { return { name: g.name, domain: String(g.url).replace(/^https?:\/\//, "").replace(/\/$/, ""), kind: "site", lastDeploy: g.built || g.pushed }; });
      addSites(((j[0] && j[0].sites) || []).concat((j[1] && j[1].sites) || [], pages, (j[3] && j[3].sites) || []));
      sortUnsorted();
      flagBroken((j[5] && j[5].broken) || [], j[5] && j[5].checked);
      mark();
    });
    var n = 0, t = setInterval(function () { mark(); if (++n > 16) clearInterval(t); }, 1500);
  }
  if (document.readyState === "complete") setTimeout(start, 900);
  else window.addEventListener("load", function () { setTimeout(start, 900); });
})();
