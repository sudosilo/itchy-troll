/* ORANGE PHONE EDIT: free shirt design with each game.
   Reads free-with-game.json from the shirts site and puts a small "free shirt" link beside each game row that has a shirt design.
   The link opens that shirt's page on the shirts site, where the print-ready files download free.
   The link sits inside a span so the host marks and other row scripts, which look at p > a, leave it alone. */
(function () {
  var SITE = "https://sudosilo.github.io/2026-12-13-orange-shirts/";
  var css = document.createElement("style");
  css.id = "free-shirt-v1";
  /* ORANGE PHONE EDIT: shrunk to a tiny triangle like the host marks */
  css.textContent = ".free-shirt { margin-left: 6px; font-size: .72em; white-space: nowrap; vertical-align: .12em; }"
    + ".free-shirt a { color: #ff66cc; -webkit-text-fill-color: #ff66cc; text-decoration: none; opacity: .75; }"
    + ".free-shirt a:hover, .free-shirt a:focus-visible { opacity: 1; outline: none; }";
  document.head.appendChild(css);
  function key(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  var BY = null;
  function place() {
    if (!BY) return;
    ["category-view", "alpha-view"].forEach(function (id) {
      var box = document.getElementById(id);
      if (!box) return;
      Array.prototype.forEach.call(box.querySelectorAll("p > a:first-child"), function (a) {
        var p = a.parentNode, e = BY[key(a.textContent)];
        if (!e || p.querySelector(".free-shirt")) return;
        var s = document.createElement("span");
        s.className = "free-shirt";
        var l = document.createElement("a");
        l.className = "nostumble";
        l.href = SITE + "#" + encodeURIComponent(e.shirt);
        l.target = "_blank";
        l.rel = "noopener";
        l.textContent = String.fromCharCode(0x25b2);
        l.title = "Free shirt design that comes with " + e.game;
        l.setAttribute("aria-label", "Free shirt design that comes with " + e.game);
        s.appendChild(l);
        a.insertAdjacentElement("afterend", s);
      });
    });
  }
  function start() {
    fetch(SITE + "free-with-game.json?t=" + Math.floor(Date.now() / 600000), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { games: [] }; })
      .then(function (j) {
        BY = {};
        (j.games || []).forEach(function (e) { (e.rows || []).forEach(function (r) { BY[key(r)] = e; }); });
        place();
        // rows from the host lists arrive a little later, so look again for a while
        var n = 0, t = setInterval(function () { place(); if (++n > 20) clearInterval(t); }, 1500);
      })
      .catch(function () {});
  }
  if (document.readyState === "complete") setTimeout(start, 1500);
  else window.addEventListener("load", function () { setTimeout(start, 1500); });
})();
