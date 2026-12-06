/* Security section on the Statistics tab and a security line in each app's drop-down.
   Reads the public fix log from patchwatch, the agent that watches Aikido. Shows fixes only; open issues are never shown. */
(function () {
  var RED = "#cc3333", GREEN = "#2e9d4f", GRAY = "#888888";
  var SEV = [["critical", "#8b0000"], ["high", RED], ["medium", "#e07b1a"], ["low", "#d6b400"]];
  var ALIAS = { "kvs": "kvs-roulette", "offset-listener": "song-offset-listener", "tanksandzombies": "tanks-and-zombies", "equivalence-engine": "cross-venue-equivalence-engine", "ebutuoy": "ebutuoy-frontend", "shitty-ass-trading": "shitty-ass-trading-app", "threat-atlas": "threat-atlas-v3", "tile-spinner": "tilespinneratlas", "dronesim-blue": "dronesim", "coffeekit1": "coffeekit", "rat-site": "rat", "skwiggle": "skwiggle-v105", "ming-globe": "mind-globe" };
  var PW = "https://2026-12-05-blue-patchwatch-backend-production.up.railway.app";
  var data = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function bar(px, color) { return '<span style="display:inline-block;height:10px;width:' + Math.max(2, px) + 'px;background:' + color + ';vertical-align:middle;border-radius:2px"></span>'; }

  /* Builds counts from the patchwatch fix log, plus open counts if patchwatch shares /stats. */
  function build(log, stats) {
    var d = { generated: log.updated || "", fixes: log.entries || [], byMonth: {}, byRepo: {}, stats: stats };
    d.fixes.forEach(function (e) {
      var m = String(e.date).slice(0, 7);
      d.byMonth[m] = (d.byMonth[m] || 0) + 1;
      d.byRepo[e.where] = (d.byRepo[e.where] || 0) + 1;
    });
    return d;
  }

  function section() {
    var el = document.getElementById("stats-view");
    if (!el || !data) return;
    var box = document.getElementById("security-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "security-box";
      var v = document.getElementById("velocity-box");
      if (v && v.nextSibling) el.insertBefore(box, v.nextSibling); else el.appendChild(box);
    }
    var d = data, h = '<h2>Security</h2>';
    var repos = Object.keys(d.byRepo).sort(function (x, y) { return d.byRepo[y] - d.byRepo[x]; });
    h += '<p>' + d.fixes.length + ' security fixes shipped across ' + repos.length + (repos.length === 1 ? ' app' : ' apps') + '.</p>';
    var st = d.stats;
    if (st && st.openBySeverity) {
      h += '<p style="font-size:13px">Open by severity</p>';
      var maxS = Math.max(1, Math.max.apply(null, SEV.map(function (s) { return st.openBySeverity[s[0]] || 0; })));
      SEV.forEach(function (s) {
        var n = st.openBySeverity[s[0]] || 0;
        h += '<div style="margin-bottom:4px;font-size:13px"><span style="display:inline-block;min-width:70px">' + s[0] + '</span> ' + bar(Math.round(n / maxS * 160), s[1]) + ' ' + n + ' open</div>';
      });
    }
    var months = Object.keys(d.byMonth).sort().slice(-6);
    if (months.length) {
      h += '<p style="font-size:13px">Fixes by month</p>';
      var maxM = Math.max.apply(null, months.map(function (m) { return d.byMonth[m]; }));
      months.forEach(function (m) {
        h += '<div style="margin-bottom:4px;font-size:13px"><span style="display:inline-block;min-width:70px">' + m + '</span> ' + bar(Math.round(d.byMonth[m] / maxM * 160), GREEN) + ' ' + d.byMonth[m] + '</div>';
      });
    }
    if (repos.length) {
      h += '<p style="font-size:13px">Most fixed</p>';
      repos.slice(0, 15).forEach(function (r) {
        h += '<div style="margin-bottom:3px;font-size:13px"><span style="display:inline-block;min-width:150px;word-break:break-all">' + esc(r) + '</span> ' + d.byRepo[r] + (d.byRepo[r] === 1 ? ' fix' : ' fixes') + '</div>';
      });
    }
    if (d.fixes.length) {
      h += '<p style="font-size:13px">Latest</p>';
      d.fixes.slice(0, 8).forEach(function (e) { h += '<div style="margin-bottom:3px;font-size:13px">' + esc(e.date) + ' ' + esc(e.text) + '</div>'; });
    }
    h += '<p style="font-size:13px">From patchwatch, which reads Aikido. ' + (d.generated ? 'Last run ' + esc(String(d.generated).slice(0, 10)) + '.' : '') + '</p>';
    box.innerHTML = h;
  }

  function lines() {
    if (!data) return;
    var fx = {}, op = {};
    Object.keys(data.byRepo).forEach(function (r) { fx[r.toLowerCase()] = data.byRepo[r]; });
    var sr = data.stats && data.stats.repos || {};
    Object.keys(sr).forEach(function (r) { op[r.toLowerCase()] = sr[r]; });
    Array.prototype.forEach.call(document.querySelectorAll(".appstats-panel"), function (box) {
      if (box.getAttribute("data-sec")) return;
      var p = box.previousElementSibling, a = p && p.querySelector("a");
      if (!a) return;
      box.setAttribute("data-sec", "1");
      var n = a.textContent.trim().toLowerCase(), k = fx[n] != null || op[n] ? n : ALIAS[n];
      var f = fx[k] || 0, o = op[k];
      var t = document.createElement("p");
      t.style.margin = "3px 0";
      var txt = "Security: " + f + (f === 1 ? " fix" : " fixes");
      if (o) txt += ", " + o.open + " open" + (o.critical ? " (" + o.critical + " critical)" : o.high ? " (" + o.high + " high)" : "");
      t.textContent = txt;
      t.style.color = o && (o.critical || o.high) ? RED : o && o.open ? "#e07b1a" : f ? GREEN : GRAY;
      box.insertBefore(t, box.lastElementChild);
    });
  }

  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  json(PW + "/log").then(function (log) {
    data = build(log, null); window.MOHAVE_SECURITY = data; try { window.dispatchEvent(new Event("mohave-security")); } catch (e) {}
    section(); lines();
    setInterval(function () { section(); lines(); }, 3000);
  }).catch(function () {});
})();
