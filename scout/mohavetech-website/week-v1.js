/* New this week: one line per day for the last 7 days, listing the apps created that day (from the date at the
   front of each app's name). Empty days stay visible so gaps show. Sits above the app lists. */
(function () {
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var css = document.createElement("style");
  css.textContent = "#week-view{margin:6px 0 10px;font-size:13px;line-height:1.55}"
    + "#week-view .wk-title{font-family:Arial,sans-serif;font-weight:bold;color:#00ffff;margin-bottom:2px}"
    + "#week-view .wk-day{display:flex;gap:10px;white-space:nowrap;overflow:hidden}"
    + "#week-view .wk-date{flex:0 0 76px;opacity:.7}"
    + "#week-view .wk-apps{overflow:hidden;text-overflow:ellipsis}"
    + "#week-view .wk-apps a{color:#00ff00;margin-right:12px}"
    + "#week-view .wk-none{opacity:.45}"
    + "@media (max-width:700px){#week-view .wk-day{white-space:normal}#week-view .wk-apps{white-space:normal}}";
  document.head.appendChild(css);

  function build() {
    var box = document.getElementById("category-view");
    if (!box) return;
    var byDay = {}, seen = {};
    Array.prototype.forEach.call(box.querySelectorAll("p > a:first-child"), function (a) {
      var t = a.textContent.trim(), m = t.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
      if (!m || seen[t]) return;
      seen[t] = 1;
      (byDay[m[1]] = byDay[m[1]] || []).push({ name: m[2], href: a.getAttribute("href") });
    });
    var html = '<div class="wk-title">New this week</div>', made = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var list = byDay[ymd(d)] || [];
      made += list.length;
      html += '<div class="wk-day"><span class="wk-date">' + DOW[d.getDay()] + " " + MON[d.getMonth()] + " " + d.getDate() + '</span><span class="wk-apps">'
        + (list.length ? list.map(function (x) { return '<a href="' + esc(x.href) + '">' + esc(x.name) + "</a>"; }).join("") : '<span class="wk-none">nothing new</span>')
        + "</span></div>";
    }
    html += '<div class="wk-day"><span class="wk-date"></span><span class="wk-none">' + made + " new apps in 7 days</span></div>";
    var w = document.getElementById("week-view");
    if (!w) {
      w = document.createElement("div");
      w.id = "week-view";
      var al = document.getElementById("alpha-view");
      var first = al && (al.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING) ? al : box;
      first.parentNode.insertBefore(w, first);
    }
    if (w.innerHTML !== html) w.innerHTML = html;
    if (window.mohaveFitRows) window.mohaveFitRows();
  }

  /* Running total beside the page title: every app row in Category View, counted once. */
  function total() {
    var box = document.getElementById("category-view"), h = document.querySelector("h1");
    if (!box || !h) return;
    var names = {};
    Array.prototype.forEach.call(box.querySelectorAll("p > a:first-child"), function (a) { names[a.textContent.trim()] = 1; });
    var n = Object.keys(names).length, t = document.getElementById("app-total");
    if (!t) { t = document.createElement("span"); t.id = "app-total"; t.style.cssText = "font-size:.45em;margin-left:.6em;opacity:.75;font-weight:normal;white-space:nowrap"; h.appendChild(t); }
    t.textContent = n + " apps";
  }
  // Only shown with the app lists, not on the statistics or other tabs.
  function sync() {
    var w = document.getElementById("week-view"); if (!w) return;
    var on = ["category-view", "alpha-view"].some(function (id) { var v = document.getElementById(id); return v && !v.classList.contains("hidden") && v.style.display !== "none"; });
    w.style.display = on ? "" : "none";
  }
  window.addEventListener("load", function () { build(); total(); sync(); setTimeout(function () { build(); total(); }, 3000); setTimeout(function () { build(); total(); }, 7000); });
  document.addEventListener("click", function () { setTimeout(sync, 50); });
})();
