/* Who hosts each app. Adds a small host mark at the front of every app row, worked out from the app's own address,
   and a Railway section listing every Railway service that serves a web page (railway-sites-v1.json, every three hours). */
(function () {
  var HOSTS = [
    { test: /\.vercel\.app$|(^|\.)mohave\.wtf$/, name: "Vercel", mark: String.fromCharCode(0x25b2), color: "#222222" },
    { test: /\.up\.railway\.app$|\.railway\.app$/, name: "Railway", mark: "R", color: "#7a3cff" },
    { test: /\.github\.io$/, name: "GitHub Pages", mark: "G", color: "#2da44e" },
    { test: /\.pages\.dev$|\.workers\.dev$/, name: "Cloudflare", mark: "C", color: "#f38020" },
    { test: /\.netlify\.app$/, name: "Netlify", mark: "N", color: "#00a7b5" }
  ];
  function hostOf(href) {
    var h = "";
    try { h = new URL(href, location.href).hostname; } catch (e) { return null; }
    for (var i = 0; i < HOSTS.length; i++) if (HOSTS[i].test.test(h)) return HOSTS[i];
    return { name: "Other host (" + h + ")", mark: "?", color: "#888888" };
  }
  function css() {
    var s = document.createElement("style");
    s.textContent = ".host-mark{display:inline-block;min-width:1.1em;height:1.1em;line-height:1.1em;margin-left:10px;font-size:.72em;font-weight:700;text-align:center;border-radius:3px;color:#fff;-webkit-text-fill-color:#fff;vertical-align:.12em;font-family:system-ui,sans-serif}"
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
      var have = p.querySelector(".host-mark:not(.host-extra)");
      if (have) { place(p, have); return; }
      var h = hostOf(a.getAttribute("href") || "");
      if (!h) return;
      var m = document.createElement("span");
      m.className = "host-mark" + (h.name === "Vercel" ? " vercel" : "");
      m.textContent = h.mark;
      m.title = "Hosted on " + h.name;
      m.setAttribute("aria-label", m.title);
      if (h.name !== "Vercel") m.style.background = h.color;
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
  var CATS = {};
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
  function extraMark(p, h) {
    if (p.querySelector('.host-extra[data-h="' + h.name + '"]')) return;
    var m = document.createElement("span");
    m.className = "host-mark host-extra";
    m.setAttribute("data-h", h.name);
    m.textContent = h.mark;
    m.title = "Also on " + h.name;
    m.setAttribute("aria-label", m.title);
    m.style.background = h.color;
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
        if (old) { if (!old.getAttribute("data-xhost")) { if (hostOf(old.querySelector("a").getAttribute("href") || "").name !== h.name) extraMark(old, h); } return; }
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
  function start() {
    css();
    var load = function (f) { return fetch(f + "?t=" + Math.floor(Date.now() / 600000), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { sites: [] }; }).catch(function () { return { sites: [] }; }); };
    Promise.all([load("railway-sites-v1.json"), load("cloudflare-sites-v1.json"), load("pages-v1.json")]).then(function (j) {
      var pages = ((j[2] && j[2].sites) || []).map(function (g) { return { name: g.name, domain: String(g.url).replace(/^https?:\/\//, "").replace(/\/$/, ""), kind: "site", lastDeploy: g.built || g.pushed }; });
      addSites(((j[0] && j[0].sites) || []).concat((j[1] && j[1].sites) || [], pages));
      mark();
    });
    var n = 0, t = setInterval(function () { mark(); if (++n > 16) clearInterval(t); }, 1500);
  }
  if (document.readyState === "complete") setTimeout(start, 900);
  else window.addEventListener("load", function () { setTimeout(start, 900); });
})();
