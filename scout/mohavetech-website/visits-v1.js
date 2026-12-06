/* Visitor counts at the end of each app row. Each app reports one visit per person per day
   to the shared score service; this reads the totals. */
(function () {
  var URL = "https://2026-10-30-orange-scores.vercel.app/api/hit";
  var counts = null;
  function key(a) {
    try {
      var u = new window.URL(a.href), h = u.hostname.toLowerCase();
      if (/\.github\.io$/.test(h)) { var seg = u.pathname.split("/")[1]; if (seg) return h + "/" + seg.toLowerCase(); }
      return h;
    } catch (e) { return ""; }
  }
  function paint() {
    if (!counts) return;
    Array.prototype.forEach.call(document.querySelectorAll("#category-view p > a:first-child, #alpha-view p > a:first-child"), function (a) {
      var p = a.parentNode, n = counts[key(a)];
      var s = p.querySelector(".visit-count");
      if (n == null) { if (s) s.remove(); return; }
      if (!s) {
        s = document.createElement("span");
        s.className = "visit-count";
        s.style.cssText = "margin-left:10px;font-size:12px;opacity:.75;white-space:nowrap;font-variant-numeric:tabular-nums";
        s.title = "Visitors, one per person per day";
      }
      s.textContent = String.fromCodePoint(0x1f441) + " " + n.toLocaleString("en-US");
      if (p.lastElementChild !== s) p.appendChild(s);
    });
  }
  fetch(URL).then(function (r) { return r.json(); }).then(function (j) {
    counts = j.visits || {};
    paint();
    setTimeout(paint, 2500); setTimeout(paint, 6000); setInterval(paint, 15000);
  }).catch(function () {});
})();
