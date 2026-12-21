(function () {
  function ref(site) { return site.replace(/\.vercel\.app$/, "").replace(/[^a-z0-9_-]/g, "-"); }
  fetch("/api/hit?onemoney=1").then(function (r) { return r.json(); }).then(function (d) {
    var rows = {}, taps = d.taps || {}, paid = d.paid || {}, cents = d.cents || {};
    Object.keys(taps).forEach(function (s) { var k = ref(s); rows[k] = rows[k] || { site: s, t: 0, p: 0, c: 0 }; rows[k].t += taps[s]; });
    Object.keys(paid).forEach(function (k) { rows[k] = rows[k] || { site: k, t: 0, p: 0, c: 0 }; rows[k].p += paid[k]; rows[k].c += cents[k] || 0; });
    var list = Object.keys(rows).map(function (k) { return rows[k]; }).sort(function (a, b) { return b.c - a.c || b.t - a.t; });
    var tb = document.getElementById("rows"), T = 0, P = 0, C = 0;
    list.forEach(function (r) {
      T += r.t; P += r.p; C += r.c;
      var tr = document.createElement("tr");
      [r.site, r.t, r.p, "$" + (r.c / 100).toFixed(2)].forEach(function (v, i) { var td = document.createElement("td"); td.textContent = v; if (i) td.className = "n"; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    document.getElementById("tot").textContent = list.length ? (T + " taps, " + P + " paid, $" + (C / 100).toFixed(2) + " total") : "No one money taps yet";
  }).catch(function () { document.getElementById("tot").textContent = "The count is not reachable right now"; });
})();
