/* Compact app rows for the desktop index. Each app is one line: the full name first, then as many small icons as the column has room for.
   Hovering a row lifts it above its neighbours with the full size boxed buttons, so every link stays easy to click.
   Replaces the old fit, which shrank all text to make room for full size buttons. */
(function () {
  var Q = "(min-width: 900px) and (hover: hover) and (pointer: fine)";
  var mq = window.matchMedia(Q);
  var V = "#category-view p, #alpha-view p";
  var P = "#category-view p > :not(a:first-child), #alpha-view p > :not(a:first-child)";
  var css = document.createElement("style");
  css.id = "rows-v1";
  css.textContent = "@media " + Q + " {"
    + V.split(", ").map(function (s) { return "html body " + s; }).join(", ") + " { display: flex; align-items: center; gap: 3px; white-space: nowrap; margin: 0 !important; padding: 1px 4px; border-radius: 4px; position: relative; line-height: 1.35; overflow: hidden; }"
    + V.split(", ").map(function (s) { return "html body " + s + " > a:first-child"; }).join(", ") + " { flex: 0 0 auto; max-width: 100%; overflow: hidden; text-overflow: ellipsis; margin-right: 4px; }"
    + P.split(", ").map(function (s) { return "html body " + s; }).join(", ") + " { flex: 0 0 auto; margin: 0 !important; padding: 0 !important; border: 0 !important; background: transparent !important; box-shadow: none !important; line-height: 1 !important; font-size: .8em !important; }"
    + P.split(", ").map(function (s) { return "html body " + s + " svg, html body " + s + " img"; }).join(", ") + " { width: .95em !important; height: .95em !important; }"
    + V.split(", ").map(function (s) { return "html body " + s + ":hover, html body " + s + ":focus-within"; }).join(", ") + " { z-index: 20; overflow: visible; background: var(--rows-bg, #000); box-shadow: 0 0 0 1px currentColor, 0 4px 14px rgba(0,0,0,.35); width: max-content; min-width: 100%; box-sizing: border-box; }"
    + P.split(", ").map(function (s) { return "html body " + s.replace(" > ", ":hover > ") + ", html body " + s.replace(" > ", ":focus-within > "); }).join(", ") + " { font-size: 1em !important; padding: 2px 5px !important; border: 1px solid #888 !important; border-radius: 3px; margin-left: 4px !important; }"
    + V.split(", ").map(function (s) { return "html body " + s + ":hover > a:first-child"; }).join(", ") + " { overflow: visible; }"
    + "#category-view h2, #alpha-view h2 { margin: 10px 0 3px !important; font-size: 1.05em; }"
    + "}";
  document.head.appendChild(css);

  function bg() { return document.documentElement.classList.contains("dark") ? "#05070c" : "#ffffff"; }


  /* Names that start with a date drop the date once the app is more than a week old, so the list reads by what each app is.
     The date stays in the page text (hidden), so search and the other hub scripts still match the full name. */
  var dcss = document.createElement("style");
  dcss.textContent = ".row-date{display:none}";
  document.head.appendChild(dcss);
  function trimDates() {
    var week = Date.now() - 7 * 864e5;
    Array.prototype.forEach.call(document.querySelectorAll("#category-view p > a:first-child, #alpha-view p > a:first-child"), function (a) {
      if (a.getAttribute("data-dated")) return;
      var t = a.textContent, m = t.match(/^(\d{4})-(\d{2})-(\d{2})-(.+)$/);
      if (!m || a.children.length) return;
      a.setAttribute("data-dated", "1");
      if (new Date(m[1] + "-" + m[2] + "-" + m[3] + "T12:00:00").getTime() > week) return;
      a.title = t;
      a.innerHTML = '<span class="row-date">' + m[1] + "-" + m[2] + "-" + m[3] + "-</span>" + m[4].replace(/&/g, "&amp;").replace(/</g, "&lt;");
    });
  }

  /* An empty Unsorted heading is hidden; the hub's own row moves up under Backends. */
  function tidyUnsorted() {
    var box = document.getElementById("category-view"); if (!box) return;
    var hs = box.querySelectorAll("h2"), un = null, be = null;
    Array.prototype.forEach.call(hs, function (h) { var t = h.textContent.trim(); if (t === "Unsorted") un = h; if (t === "Backends, not for visitors") be = h; });
    if (!un) return;
    var rows = [], n = un.nextElementSibling;
    while (n && n.tagName !== "H2") { if (n.tagName === "P") rows.push(n); n = n.nextElementSibling; }
    var linked = rows.some(function (r) { return r.querySelector("a"); });
    un.style.display = linked ? "" : "none";
    if (!linked && be) rows.forEach(function (r) { box.insertBefore(r, un); });
  }

  /* The hover panel takes a dark or light background by how bright the row's name is, so yellow names sit on dark. */
  function lum(c) { var m = String(c).match(/[\d.]+/g); if (!m) return 0; return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; }
  function paint(e) {
    var p = e.target.closest && e.target.closest("#category-view p, #alpha-view p");
    if (!p || p.getAttribute("data-bg")) return;
    var a = p.querySelector("a") || p;
    p.style.setProperty("--rows-bg", lum(getComputedStyle(a).color) > 0.55 ? "#0b0f18" : "#ffffff");
    p.setAttribute("data-bg", "1");
  }
  document.addEventListener("mouseover", paint);
  document.addEventListener("focusin", paint);
  var busy = false;
  function fit() {
    if (busy) return;
    busy = true;
    trimDates();
    tidyUnsorted();
    document.documentElement.style.setProperty("--rows-bg", bg());
    ["category-view", "alpha-view"].forEach(function (id) {
      var v = document.getElementById(id);
      if (!v) return;
      if (!mq.matches) { v.style.height = ""; v.style.overflow = ""; v.style.columnFill = ""; v.style.columnCount = ""; v.style.fontSize = ""; v.style.columnGap = ""; return; }
      if (v.offsetParent === null) return;
      var top = v.getBoundingClientRect().top + window.scrollY;
      v.style.height = Math.max(300, window.innerHeight - top - 10) + "px";
      v.style.overflow = "hidden";
      v.style.columnFill = "auto";
      v.style.columnGap = "18px";
      // Biggest text that fits on one screen; columns stay wide enough for a name plus its icons.
      var sizes = [16, 15, 14, 13, 12.5, 12, 11.5, 11];
      for (var i = 0; i < sizes.length; i++) {
        v.style.fontSize = sizes[i] + "px";
        var n = Math.max(1, Math.floor((v.clientWidth + 18) / (sizes[i] * 16 + 18)));
        v.style.columnCount = n;
        if (v.scrollWidth <= v.clientWidth + 1) break;
      }
    });
    busy = false;
  }
  window.mohaveFitRows = fit;
  function later() { setTimeout(fit, 80); }
  window.addEventListener("load", function () { fit(); setTimeout(fit, 1500); setTimeout(fit, 4000); setTimeout(fit, 8000); });
  window.addEventListener("resize", later);
  document.addEventListener("click", later);
  document.addEventListener("input", later);
})();
