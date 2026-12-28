/* C6 mark: rows whose app has a version for the Waveshare ESP32-C6 Touch LCD 1.47 get a small boxed "C6" button
   that opens the Dick Deck page. Game folders match rows by name; ALIAS covers names that differ. */
(function () {
  var ALIAS = { apartments: "2026-12-19-green-apartment-complex-simulator", madness: "welcome-to-the-madness", nineteen43: "1943" };
  var w = function (s) { return String(s || "").toLowerCase().replace(/^\d{4}-\d{2}-\d{2}-(?:green|blue|orange|red|purple|yellow|pink)-/, "").replace(/[^a-z0-9]+/g, ""); };
  var data = null;
  function apply() {
    if (!data) return;
    var keys = data.games.map(function (g) { return { g: g, k: w(ALIAS[g.name] || g.name) }; });
    Array.prototype.forEach.call(document.querySelectorAll("#category-view p, #alpha-view p"), function (p) {
      var a = p.querySelector("a"); if (!a || p.querySelector(".c6-btn")) return;
      var n = w(a.title || a.textContent.trim()); if (n.length < 4) return;
      var hit = keys.filter(function (x) { return x.k === n || (x.k.length >= 5 && n.indexOf(x.k) >= 0) || (n.length >= 5 && x.k.indexOf(n) >= 0); })[0];
      if (!hit) return;
      var b = document.createElement("a");
      b.className = "c6-btn"; b.href = data.deck; b.target = "_blank"; b.rel = "noopener";
      b.title = "Has a version for the " + data.board + " (" + hit.g.from + ")";
      b.setAttribute("aria-label", b.title);
      b.innerHTML = '<span style="display:inline-block;height:14px;font:bold 9px/14px monospace;color:#3ddc84;vertical-align:middle">C6</span>';
      b.style.cssText = "margin-left:8px;background:black;border:1px solid #888888;padding:1px 4px;line-height:1;text-decoration:none;display:inline-block";
      var vc = p.querySelector(".visit-count");
      if (vc) p.insertBefore(b, vc); else p.appendChild(b);
    });
  }
  fetch("esp32-v1.json?t=" + Date.now()).then(function (r) { return r.json(); }).then(function (j) { data = j; apply(); setTimeout(apply, 3000); setTimeout(apply, 8000); }).catch(function () {});
  document.addEventListener("click", function () { setTimeout(apply, 120); });
})();
