/* Statistics page skins. Classic keeps the original look. Report turns the page into a light,
   printed-report style sheet: a headline strip of key numbers, each section in its own card,
   and calmer bar colors. The choice is remembered on this device. */
(function () {
  var KEY = "hub-stats-skin";
  var css = ""
    + "html.stats-report body #stats-view#stats-view{--ink:#1d2330;--muted:#5d6675;--line:#dcd8cf;--paper:#f7f5f0;--card:#ffffff;--accent:#2f5d8a;--accent2:#c2410c;"
    + "background:var(--paper)!important;color:var(--ink)!important;max-width:1000px;margin:12px auto 40px;padding:28px 28px 36px;border-radius:14px;"
    + "box-shadow:0 10px 40px rgba(0,0,0,.35);font-family:system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;column-count:auto!important}"
    + "html.stats-report body #stats-view#stats-view *{color:inherit!important;-webkit-text-fill-color:currentColor!important;text-shadow:none!important}"
    + "html.stats-report body #stats-view#stats-view h2{font-size:13px;font-weight:650;letter-spacing:.02em;color:var(--accent)!important;margin:0 0 10px;padding:0;border:0;background:none!important;font-family:inherit;text-transform:none}"
    + "html.stats-report body #stats-view#stats-view .sr-title{font-size:30px;font-weight:700;letter-spacing:-.01em;margin:0 0 4px;color:var(--ink)!important}"
    + "html.stats-report body #stats-view#stats-view .sr-sub{color:var(--muted)!important;margin:0 0 20px;max-width:64ch}"
    + "html.stats-report body #stats-view#stats-view .sr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 22px}"
    + "html.stats-report body #stats-view#stats-view .sr-kpi{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}"
    + "html.stats-report body #stats-view#stats-view .sr-kpi b{display:block;font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--ink)!important;line-height:1.1}"
    + "html.stats-report body #stats-view#stats-view .sr-kpi span{display:block;color:var(--muted)!important;font-size:13px;margin-top:4px}"
    + "html.stats-report body #stats-view#stats-view .sr-card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 18px;margin:0 0 14px;break-inside:avoid}"
    + "html.stats-report body #stats-view#stats-view p{margin:0 0 6px;max-width:72ch}"
    + "html.stats-report body #stats-view#stats-view p[style*='font-size:13px'],html.stats-report body #stats-view#stats-view p[style*='font-size: 13px']{color:var(--muted)!important}"
    + "html.stats-report body #stats-view#stats-view div[style*='margin-bottom']{font-variant-numeric:tabular-nums}"
    + "html.stats-report body #stats-view#stats-view span[style*='height:10px']{height:8px!important;border-radius:4px!important}"
    + "html.stats-report body #stats-view#stats-view span[style*='#00ff00'],html.stats-report body #stats-view#stats-view span[style*='#2447f5']{background:var(--accent)!important}"
    + "html.stats-report body #stats-view#stats-view span[style*='#c9ccd4']{background:#e5e2da!important}"
    + "html.stats-report body #stats-view#stats-view #monthly-tabs button{background:var(--card)!important;color:var(--ink)!important;border:1px solid var(--line)!important;border-radius:999px;font-family:inherit!important;padding:6px 14px!important}"
    + "html.stats-report body #stats-view#stats-view #monthly-tabs button[style*='rgb(0, 255, 0)'],html.stats-report body #stats-view#stats-view #monthly-tabs button[style*='#00ff00;color:black']{background:var(--accent)!important;color:#fff!important;border-color:var(--accent)!important}"
    + "html.stats-report body #stats-view#stats-view #monthly-frame{border:1px solid var(--line)!important;border-radius:10px}"
    + "html.stats-report body #stats-view#stats-view a{color:var(--accent)!important}"
    + "html.stats-report body #stats-view#stats-view > *:not(#stats-skin):not(.sr-head){display:none!important}"
    + "html.stats-report body #stats-view#stats-view .sr-sec{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 18px;margin:0 0 14px}"
    + "html.stats-report body #stats-view#stats-view .sr-sec > h3{font-size:16px;font-weight:700;color:var(--ink)!important;margin:0 0 2px}"
    + "html.stats-report body #stats-view#stats-view .sr-sec > .sr-lede{color:var(--muted)!important;font-size:13px;margin:0 0 12px}"
    + "html.stats-report body #stats-view#stats-view .sr-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:0 0 12px}"
    + "html.stats-report body #stats-view#stats-view .sr-tile{border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:#fbfaf7}"
    + "html.stats-report body #stats-view#stats-view .sr-tile b{display:block;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}"
    + "html.stats-report body #stats-view#stats-view .sr-tile span{display:block;font-size:12px;color:var(--muted)!important}"
    + "html.stats-report body #stats-view#stats-view .sr-hbar{display:grid;grid-template-columns:minmax(90px,34%) 1fr auto;gap:8px;align-items:center;font-size:13px;margin:0 0 6px}"
    + "html.stats-report body #stats-view#stats-view .sr-hbar .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + "html.stats-report body #stats-view#stats-view .sr-hbar .t{height:10px;background:#ece9e2;border-radius:5px;overflow:hidden}"
    + "html.stats-report body #stats-view#stats-view .sr-hbar .t i{display:block;height:100%;border-radius:5px}"
    + "html.stats-report body #stats-view#stats-view .sr-hbar em{font-style:normal;font-variant-numeric:tabular-nums;color:var(--muted)!important;font-size:12px}"
    + "html.stats-report body #stats-view#stats-view .sr-pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:600}"
    + "html.stats-report body #stats-view#stats-view .sr-row{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid #efece6;font-size:14px}"
    + "html.stats-report body #stats-view#stats-view .sr-row:first-of-type{border-top:0}"
    + "html.stats-report body #stats-view#stats-view details{margin-top:6px}html.stats-report body #stats-view#stats-view summary{cursor:pointer;color:var(--accent)!important;font-size:13px;font-weight:600}"
    + "html.stats-report body #stats-view#stats-view details p{font-size:13px;color:var(--muted)!important;margin-top:6px}"
    + "html.stats-report body #stats-view#stats-view .sr-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:0 0 22px}"
    + "html.stats-report body #stats-view#stats-view .sr-chart{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}"
    + "html.stats-report body #stats-view#stats-view .sr-chart h3{font-size:13px;font-weight:650;color:var(--accent)!important;margin:0 0 8px}"
    + "html.stats-report body #stats-view#stats-view .sr-chart svg{display:block;width:100%;height:auto}"
    + "html.stats-report body #stats-view#stats-view .sr-legend{display:grid;grid-template-columns:auto 1fr auto;gap:2px 8px;font-size:13px;margin-top:8px;align-items:center}"
    + "html.stats-report body #stats-view#stats-view .sr-legend i{display:inline-block;width:10px;height:10px;border-radius:2px}"
    + "html.stats-report body #stats-view#stats-view .sr-legend em{font-style:normal;font-variant-numeric:tabular-nums;color:var(--muted)!important;text-align:right}"
    + "html.stats-report body #stats-view#stats-view .sr-note{font-size:12px;color:var(--muted)!important;margin-top:6px}"
    + "#stats-skin{display:flex;gap:6px;justify-content:flex-end;margin:0 0 8px}"
    + "html body #stats-view #stats-skin button{-webkit-text-fill-color:#1d2330!important;font:13px system-ui,sans-serif!important;padding:4px 12px!important;border-radius:999px!important;border:1px solid #9aa0aa!important;background:#fff!important;color:#1d2330!important;cursor:pointer}"
    + "html.stats-report body #stats-view#stats-view #stats-skin button.on,html body #stats-view #stats-skin button.on{background:#2f5d8a!important;border-color:#2f5d8a!important;color:#fff!important;-webkit-text-fill-color:#fff!important}"
    + "@media (max-width:600px){html.stats-report #stats-view{padding:18px 16px 28px;margin:8px 0 30px;border-radius:0}html.stats-report #stats-view .sr-title{font-size:24px}html.stats-report #stats-view .sr-kpi b{font-size:22px}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  function get() { try { return localStorage.getItem(KEY) || "report"; } catch (e) { return "report"; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} apply(); }
  function apply() { document.documentElement.classList.toggle("stats-report", get() === "report"); dress(); }

  var vel = null;
  fetch("velocity-v1.json?t=" + Math.floor(Date.now() / 600000)).then(function (r) { return r.json(); }).then(function (d) { vel = d; redo(); }).catch(function () {});
  var extra = {};
  ["pages-v1.json", "railway-sites-v1.json", "cloudflare-sites-v1.json", "stores-v1.json"].forEach(function (f) {
    fetch(f + "?t=" + Math.floor(Date.now() / 600000)).then(function (r) { return r.json(); }).then(function (d) { extra[f] = d; redo(); }).catch(function () {});
  });
  function redo() { var el = document.getElementById("stats-view"), h = el && el.querySelector(".sr-head"); if (h) { var t = document.getElementById("monthly-tabs"), f = document.getElementById("monthly-frame"); if (t && h.contains(t)) { el.appendChild(t); if (f) el.appendChild(f); } h.remove(); } dress(); }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function list(d) { return !d ? [] : Array.isArray(d) ? d : (d.sites || d.pages || []); }

  // donut chart with a legend
  function donut(title, parts, center, note) {
    var total = parts.reduce(function (a, p) { return a + p[1]; }, 0) || 1, r = 52, c = 2 * Math.PI * r, off = 0, arcs = "";
    parts.forEach(function (p) {
      var len = p[1] / total * c;
      if (len > 0) arcs += '<circle r="' + r + '" cx="70" cy="70" fill="none" stroke="' + p[2] + '" stroke-width="22" stroke-dasharray="' + Math.max(0, len - 1.5) + ' ' + (c - len + 1.5) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)"/>';
      off += len;
    });
    var h = '<div class="sr-chart"><h3>' + esc(title) + '</h3><svg viewBox="0 0 140 140" style="max-width:170px;margin:0 auto">' + arcs
      + '<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="700" fill="#1d2330">' + esc(center[0]) + '</text>'
      + '<text x="70" y="86" text-anchor="middle" font-size="10" fill="#5d6675">' + esc(center[1]) + '</text></svg><div class="sr-legend">';
    parts.forEach(function (p) { h += '<i style="background:' + p[2] + '"></i><span>' + esc(p[0]) + '</span><em>' + fmt(p[1]) + '</em>'; });
    return h + '</div>' + (note ? '<div class="sr-note">' + esc(note) + '</div>' : '') + '</div>';
  }
  // vertical column chart
  function columns(title, rows, color, unit, note) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1])), n = rows.length, w = 300, hgt = 150, bw = w / n;
    var g = "";
    rows.forEach(function (r, i) {
      var bh = r[1] / max * 110, x = i * bw + bw * 0.18, cw = bw * 0.64;
      g += '<rect x="' + x + '" y="' + (125 - bh) + '" width="' + cw + '" height="' + bh + '" rx="3" fill="' + color + '"/>';
      g += '<text x="' + (x + cw / 2) + '" y="' + (120 - bh) + '" text-anchor="middle" font-size="10" font-weight="600" fill="#1d2330">' + fmt(r[1]) + '</text>';
      g += '<text x="' + (x + cw / 2) + '" y="140" text-anchor="middle" font-size="9" fill="#5d6675">' + esc(r[0]) + '</text>';
    });
    return '<div class="sr-chart"><h3>' + esc(title) + '</h3><svg viewBox="0 0 ' + w + ' ' + hgt + '"><line x1="0" y1="125.5" x2="' + w + '" y2="125.5" stroke="#dcd8cf"/>' + g + '</svg>' + (note ? '<div class="sr-note">' + esc(note) + '</div>' : '') + '</div>';
  }
  // 24 hour clock of when the coding happens
  function clock(title, hours, note) {
    var max = Math.max.apply(null, hours.concat([0.1])), g = "";
    for (var i = 0; i < 24; i++) {
      var a = (i / 24) * 2 * Math.PI - Math.PI / 2, a2 = ((i + 0.85) / 24) * 2 * Math.PI - Math.PI / 2, r0 = 30, r1 = 30 + hours[i] / max * 52;
      var p = function (ang, rr) { return (80 + rr * Math.cos(ang)).toFixed(1) + " " + (80 + rr * Math.sin(ang)).toFixed(1); };
      g += '<path d="M' + p(a, r0) + ' L' + p(a, r1) + ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(a2, r1) + ' L' + p(a2, r0) + ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + p(a, r0) + 'Z" fill="' + (i >= 6 && i < 18 ? "#c2410c" : "#2f5d8a") + '" opacity="' + (0.35 + 0.65 * hours[i] / max).toFixed(2) + '"/>';
    }
    [["12a", 0], ["6a", 6], ["12p", 12], ["6p", 18]].forEach(function (l) {
      var a = (l[1] / 24) * 2 * Math.PI - Math.PI / 2;
      g += '<text x="' + (80 + 22 * Math.cos(a)).toFixed(1) + '" y="' + (83 + 22 * Math.sin(a)).toFixed(1) + '" text-anchor="middle" font-size="8" fill="#5d6675">' + l[0] + '</text>';
    });
    return '<div class="sr-chart"><h3>' + esc(title) + '</h3><svg viewBox="0 0 160 160" style="max-width:200px;margin:0 auto">' + g + '</svg>' + (note ? '<div class="sr-note">' + esc(note) + '</div>' : '') + '</div>';
  }

  function charts() {
    var h = '<div class="sr-charts">';
    try {
      if (typeof baseDates !== "undefined") {
        var b = [0, 0, 0, 0, 0], now = Date.now();
        Object.keys(baseDates).forEach(function (k) { var d = (now - new Date(baseDates[k]).getTime()) / 864e5; b[d < 7 ? 0 : d < 30 ? 1 : d < 60 ? 2 : d < 90 ? 3 : 4]++; });
        h += donut("Portfolio health", [["Under 7 days", b[0], "#2e9d4f"], ["7 to 30 days", b[1], "#d6b400"], ["30 to 60 days", b[2], "#e07b1a"], ["60 to 90 days", b[3], "#cc3333"], ["Over 90 days", b[4], "#8a8a8a"]], [Math.round(b[0] / Math.max(1, b.reduce(function (x, y) { return x + y; }, 0)) * 100) + "%", "fresh this week"], "Time since each app was last updated.");
      }
    } catch (e) {}
    var pages = list(extra["pages-v1.json"]).length, rail = list(extra["railway-sites-v1.json"]).filter(function (x) { return x.kind === "site"; }).length, cf = list(extra["cloudflare-sites-v1.json"]).length;
    var vercel = Array.prototype.filter.call(document.querySelectorAll("#alpha-view p > a"), function (x) { return /vercel\.app|mohave\.wtf/.test(x.href); }).length;
    h += donut("Where the apps live", [["Vercel", vercel, "#1d2330"], ["GitHub Pages", pages, "#2e9d4f"], ["Railway", rail, "#7a3cff"], ["Cloudflare", cf, "#f38020"]], [fmt(vercel + pages + rail + cf), "live sites"]);
    var stores = {}, products = {};
    list(extra["stores-v1.json"]).forEach(function (x) { stores[x.store] = (stores[x.store] || 0) + 1; products[String(x.name).toLowerCase().slice(0, 12)] = 1; });
    var sc = { "itch.io": "#fa5c5c", "Etsy": "#f1641e", "Shopify": "#5e8e3e", "Gumroad": "#ff5ec8", "Newgrounds": "#ff7f00", "CrazyGames": "#6842ff" };
    var sp = Object.keys(stores).map(function (k) { return [k, stores[k], sc[k] || "#888"]; });
    if (sp.length) h += donut("Store listings", sp, [fmt(sp.reduce(function (a, p) { return a + p[1]; }, 0)), "listings"]);
    if (vel && vel.months) {
      var ms = Object.keys(vel.months).sort().slice(-6);
      var mn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      h += columns("Real coding hours by month", ms.map(function (m) { return [mn[+m.slice(5) - 1], vel.months[m].realHours]; }), "#2f5d8a", "h", "Commits less than 45 minutes apart count as one session.");
      h += columns("Commits by month", ms.map(function (m) { return [mn[+m.slice(5) - 1], vel.months[m].commits]; }), "#c2410c");
      h += columns("New repositories by month", ms.map(function (m) { return [mn[+m.slice(5) - 1], (vel.months[m].created || []).length]; }), "#2e9d4f");
    }
    if (vel && vel.fieldTwin && vel.fieldTwin.byHour) h += clock("When the coding happens", vel.fieldTwin.byHour, "Each wedge is an hour of the day, longer means more coding. Orange is daytime.");
    if (vel && vel.fieldTwin && vel.fieldTwin.offTicketHours != null) h += donut("Coding and the day job", [["Off the clock", vel.fieldTwin.offTicketHours, "#2f5d8a"], ["During a work ticket", vel.fieldTwin.onTicketHours, "#c2410c"]], [Math.round(vel.fieldTwin.offTicketHours / Math.max(1, vel.fieldTwin.offTicketHours + vel.fieldTwin.onTicketHours) * 100) + "%", "off the clock"], "Coding hours matched against Field Twin tickets.");
    return h + '</div>';
  }

  function short(n) { return String(n).replace(/^\d{4}-\d{2}-\d{2}-(orange|blue|green|red|purple|yellow)-/, ""); }
  function sec(title, lede, inner) { return '<section class="sr-sec"><h3>' + esc(title) + '</h3>' + (lede ? '<p class="sr-lede">' + esc(lede) + '</p>' : '') + inner + '</section>'; }
  function tiles(arr) { return '<div class="sr-tiles">' + arr.map(function (t) { return '<div class="sr-tile"><b>' + t[0] + '</b><span>' + esc(t[1]) + '</span></div>'; }).join("") + '</div>'; }
  function hbars(rows, color, unit) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    return rows.map(function (r) { return '<div class="sr-hbar"><span class="n" title="' + esc(r[0]) + '">' + esc(short(r[0])) + '</span><span class="t"><i style="width:' + Math.max(2, r[1] / max * 100).toFixed(1) + '%;background:' + (r[3] || color) + '"></i></span><em>' + (r[2] || fmt(r[1]) + (unit || "")) + '</em></div>'; }).join("");
  }
  // half circle gauge, value against a full scale
  function gauge(v, scale, label) {
    var f = Math.min(1, v / scale), a = Math.PI * (1 - f), x = 100 + 80 * Math.cos(a), y = 100 - 80 * Math.sin(a);
    return '<svg viewBox="0 0 200 132" style="max-width:240px;margin:0 auto;display:block"><path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#ece9e2" stroke-width="16" stroke-linecap="round"/>'
      + '<path d="M20 100 A80 80 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" fill="none" stroke="#2f5d8a" stroke-width="16" stroke-linecap="round"/>'
      + '<text x="100" y="92" text-anchor="middle" font-size="30" font-weight="700" fill="#1d2330">' + esc(label) + '</text>'
      + '<text x="100" y="126" text-anchor="middle" font-size="10" fill="#5d6675">2016 workdays per calendar day</text></svg>';
  }


  function ytBacklog() {
    var out = document.getElementById("yt-backlog"), Y = window.MOHAVE_YOUTUBE; if (!out) return;
    if (!Y) { out.innerHTML = '<p class="sr-lede">Loading the video list.</p>'; return; }
    var vids = Y.videos || [], secs = 0, h16 = 0, recent = 0, cut = Date.now() - 28 * 864e5;
    // 2016 estimate per video: 1.5 hours to script, capture, make a thumbnail and upload, plus 1 hour of editing per finished minute
    vids.forEach(function (v) { secs += v.seconds; h16 += 1.5 + v.seconds / 60; if (new Date(v.published).getTime() >= cut) recent++; });
    out.innerHTML = tiles([[fmt(vids.length), "videos produced and posted"], [Math.round(secs / 60) + " min", "of finished video"], [fmt(Math.round(h16)), "hours a 2016 editor would need"]])
      + '<div class="sr-row"><span>Posted in the last 4 weeks</span><em style="font-style:normal;color:#5d6675">' + recent + ' videos, about ' + Math.round(recent * 1.8) + ' hours of 2016 work</em></div>'
      + vids.slice(0, 6).map(function (v) { return '<div class="sr-row"><span>' + esc(v.title) + '</span><em style="font-style:normal;color:#5d6675;white-space:nowrap">' + v.seconds + ' s, ' + esc(String(v.published).slice(0, 10)) + '</em></div>'; }).join("")
      + '<p class="sr-lede" style="margin-top:8px">A 2016 editor working by hand: about an hour and a half per video to script, screen record, make a thumbnail and upload, plus about an hour of editing for each finished minute. Scheduled videos that are not public yet are not counted.</p>';
  }


  function sections() {
    var h = "", now = Date.now();
    // activity
    if (typeof baseDates !== "undefined") {
      var tw = 0, lw = 0, wk = {}, mondays = [];
      for (var i = 11; i >= 0; i--) { var d = new Date(now - i * 7 * 864e5); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); mondays.push(d.getTime()); }
      Object.keys(baseDates).forEach(function (k) {
        var t = new Date(baseDates[k]).getTime(), days = (now - t) / 864e5;
        if (days < 7) tw++; else if (days < 14) lw++;
        for (var j = mondays.length - 1; j >= 0; j--) if (t >= mondays[j]) { wk[j] = (wk[j] || 0) + 1; break; }
      });
      var diff = tw - lw, pill = '<span class="sr-pill" style="background:' + (diff >= 0 ? "#e3f1e7;color:#1e6b36" : "#f7e3e1;color:#9b2c22") + '">' + (diff >= 0 ? "Up " : "Down ") + Math.abs(diff) + ' week over week</span>';
      var rows = mondays.map(function (m, j) { var d = new Date(m); return [(d.getMonth() + 1) + "/" + d.getDate(), wk[j] || 0]; });
      h += sec("Update activity", "Apps by the week of their latest update.", tiles([[fmt(tw), "updated in the last 7 days"], [fmt(lw), "the 7 days before"]]) + '<p style="margin:0 0 10px">' + pill + '</p>' + columns("Last update, by week", rows, "#2f5d8a").replace('class="sr-chart"', 'class="sr-chart" style="border:0;padding:0"'));
    }
    if (vel) {
      var repos = (vel.repos || []), lines = 0, hours = 0, cocomo = 0;
      repos.forEach(function (r) { lines += r.lines; hours += r.hours; cocomo += r.cocomo; });
      var days = Math.max(1, Math.floor((now - new Date(vel.start + "T00:00:00").getTime()) / 864e5)), score = hours / days / 8;
      h += sec("Personal velocity", "How much 2016-style work gets claimed each calendar day since " + vel.start + ".",
        gauge(score, Math.max(10, Math.ceil(score / 5) * 5), score.toFixed(1) + "x")
        + tiles([[fmt(vel.realHours || 0), "real hours, " + fmt(vel.sessions || 0) + " sessions"], [fmt(lines / Math.max(1, vel.realHours || 1)), "lines per real hour"], [fmt(hours), "hours the 2016 way, solo"], [fmt(cocomo), "hours for a 2016 shop"], [fmt(days), "calendar days"]]));
      var top = repos.slice().sort(function (a, b) { return (b.realHours || 0) - (a.realHours || 0); }).slice(0, 12);
      h += sec("Where the hours went", "The twelve projects with the most real coding hours.", hbars(top.map(function (r) { return [r.name, r.realHours || 0, (r.realHours || 0) + " h, " + fmt(r.lines) + " lines"]; }), "#2f5d8a"));
      var big = repos.slice().sort(function (a, b) { return b.lines - a.lines; }).slice(0, 12);
      h += sec("Largest code bases", "Hand written lines, each line counted once across the account.", hbars(big.map(function (r) { return [r.name, r.lines, fmt(r.lines) + " lines"]; }), "#c2410c"));
      if (window.mohaveCostModel && window.MOHAVE_SPEND) {
        var m = window.mohaveCostModel(vel), sp = window.MOHAVE_SPEND;
        var usd = function (n) { return n >= 100 ? "$" + fmt(n) : n >= 1 ? "$" + n.toFixed(2) : (n * 100).toFixed(1) + "&cent;"; };
        var parts = [];
        (sp.items || []).forEach(function (x) {
          var from = Math.max(new Date(vel.start + "T00:00:00").getTime(), x[2] ? new Date(x[2] + "T00:00:00").getTime() : 0), to = x[3] ? Math.min(now, new Date(x[3] + "T00:00:00").getTime()) : now;
          parts.push([x[0], Math.max(0, x[1] * (to - from) / 864e5 / 30.44)]);
        });
        (sp.bills || []).forEach(function (b) { parts.push([b[0] + " bill", b[2]]); });
        // ORANGE PHONE EDIT: assumed 2016 agency rate, figures grow with the page's own numbers
        // ORANGE PHONE EDIT: true cost counts his own real coding hours at the same assumed rate, plus spend
        // ORANGE PHONE EDIT: my hourly rate from current job pay, 40 hours at $30 plus 15 overtime at $45 a week, plus $800 a month fuel over those hours
        var MYRATE = (40 * 30 + 15 * 45) / 55 + 800 * 12 / (55 * 52);
        var RATE16 = 100, shop16 = cocomo * RATE16, myTime = (vel.realHours || 0) * MYRATE, trueCost = m.spent + myTime, off16 = (Math.floor((1 - trueCost / Math.max(1, shop16)) * 10000) / 100).toFixed(2);
        var pal = ["#2f5d8a", "#5b84b1", "#c2410c", "#e07b1a", "#7a3cff", "#2e9d4f", "#8a8a8a"];
        h += sec("Cost of code", "Every subscription from its start date plus every usage bill, set against the code it produced.",
          tiles([[usd(m.spent), "spent since " + vel.start], [usd(m.perLine), "per line of code"], [usd(m.perHour), "per 2016 build hour"]].concat(m.earned ? [[usd(m.earned), "earned"], [usd(m.net), "net cost"]] : []))
          // ORANGE PHONE EDIT: 2016 shop cost at an assumed agency rate, and the discount against the amount spent
          + tiles([[usd(myTime), "my own time, " + fmt(vel.realHours || 0) + " real hours"], [usd(trueCost), "true cost, time plus spend"], [usd(shop16), "a 2016 shop would charge"], [off16 + "%", "off the 2016 price"], ["1 to " + fmt(shop16 / Math.max(1, trueCost)), "true cost to 2016 dollars"]])
          + '<p class="sr-lede" style="margin:0 0 10px">My time is the ' + fmt(vel.realHours || 0) + ' real coding hours at $' + MYRATE.toFixed(2) + ' an hour, based on my current job pay with overtime and fuel coverage. The 2016 shop price is the ' + fmt(cocomo) + ' hours for a 2016 shop at an assumed blended agency rate of $' + RATE16 + ' an hour. The discount compares the 2016 price with the true cost, my time plus what has been spent.</p>'
          + hbars(parts.filter(function (p) { return p[1] >= 0.5; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (p, i) { return [p[0], p[1], usd(p[1]), pal[i % pal.length]]; })));
      }
    }
    var S = window.MOHAVE_SECURITY;
    if (S) {
      var rs = Object.keys(S.byRepo).sort(function (a, b) { return S.byRepo[b] - S.byRepo[a]; });
      var ms = Object.keys(S.byMonth).sort().slice(-6), mn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      h += sec("Security", "Fixes shipped, as logged by patchwatch from Aikido scans.",
        tiles([[fmt(S.fixes.length), "security fixes shipped"], [fmt(rs.length), rs.length === 1 ? "app patched" : "apps patched"]])
        + (ms.length > 1 ? columns("Fixes by month", ms.map(function (k) { return [mn[+k.slice(5) - 1], S.byMonth[k]]; }), "#2e9d4f").replace('class="sr-chart"', 'class="sr-chart" style="border:0;padding:0"') : "")
        + hbars(rs.slice(0, 10).map(function (r) { return [r, S.byRepo[r], S.byRepo[r] + (S.byRepo[r] === 1 ? " fix" : " fixes")]; }), "#2e9d4f")
        + (S.fixes.length ? '<div style="margin-top:10px">' + S.fixes.slice(0, 6).map(function (e) { return '<div class="sr-row"><span>' + esc(e.text) + '</span><em style="font-style:normal;color:#5d6675">' + esc(e.date) + '</em></div>'; }).join("") + '</div>' : ""));
    }
    if (typeof baseDates !== "undefined") {
      var old = Object.keys(baseDates).map(function (k) { return [k, Math.floor((now - new Date(baseDates[k]).getTime()) / 864e5)]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
      h += sec("Could use some love", "The apps that have gone longest without an update.", old.map(function (o) {
        var c = o[1] >= 90 ? ["#eeeeee", "#555"] : o[1] >= 60 ? ["#f7e3e1", "#9b2c22"] : o[1] >= 30 ? ["#fbeadb", "#9a4a0c"] : ["#f8f1d2", "#7a6400"];
        return '<div class="sr-row"><span>' + esc(o[0]) + '</span><span class="sr-pill" style="background:' + c[0] + ';color:' + c[1] + '">' + o[1] + ' days</span></div>';
      }).join(""));
    }
    // YouTube video backlog: hours to give every app a video at three effort levels, plus weekly hours to keep up with new apps.
    // It fills in after the page loads, because Pages, Railway and Cloudflare apps join the list a few seconds later.
    h += sec("YouTube videos", "Videos produced and posted on the @Mohavetech channel, and what they would have taken in 2016.", '<div id="yt-backlog"></div>');
    setTimeout(ytBacklog, 50); setTimeout(ytBacklog, 4000); setTimeout(ytBacklog, 9000); document.addEventListener("mohave-youtube", ytBacklog);
    h += '<section class="sr-sec" id="sr-monthly"><h3>Monthly reviews</h3><p class="sr-lede">A slide deck for each month.</p></section>';
    h += sec("How this is figured", "", '<details><summary>Show the method</summary><p>Real hours come from commit times. Commits less than 45 minutes apart count as one work session, timed from the first commit to the last plus 15 minutes of lead in. Bot commits and messages pushed to five or more repos at once are left out.</p><p>Every sudosilo repo is cloned each morning and its hand written lines are counted once across the account, leaving out blank lines, copies, libraries, minified and data files.</p><p>The 2016 build time assumes ' + (vel ? vel.linesPerHour : 15) + ' working lines per hour for a solo developer without AI help. The shop estimate uses the basic COCOMO organic model. The velocity score is 2016 hours claimed per calendar day divided by an eight hour workday.</p></details>');
    return h;
  }

  // group each heading and what follows it into a card
  function cards(root) {
    var kids = Array.prototype.slice.call(root.children), card = null;
    kids.forEach(function (k) {
      if (k.classList.contains("sr-card") || k.id === "stats-skin" || k.classList.contains("sr-head") || k.id === "velocity-box" || k.id === "security-box") { card = null; return; }
      if (k.tagName === "H2") { card = document.createElement("section"); card.className = "sr-card"; root.insertBefore(card, k); }
      if (card) card.appendChild(k);
    });
  }

  var busy = false;
  function dress() {
    var el = document.getElementById("stats-view");
    if (!el || busy) return;
    busy = true;
    try {
      if (!document.getElementById("stats-skin")) {
        var bar = document.createElement("div");
        bar.id = "stats-skin";
        bar.innerHTML = '<button type="button" data-v="classic">Classic</button><button type="button" data-v="report">Report</button>';
        bar.addEventListener("click", function (e) { var v = e.target.getAttribute("data-v"); if (v) set(v); });
        el.insertBefore(bar, el.firstChild);
      }
      Array.prototype.forEach.call(document.querySelectorAll("#stats-skin button"), function (b) { b.classList.toggle("on", b.getAttribute("data-v") === get()); });
      if (get() !== "report") {
        var hd = el.querySelector(".sr-head");
        if (hd) { var t2 = document.getElementById("monthly-tabs"), f2 = document.getElementById("monthly-frame"); if (t2 && hd.contains(t2)) { el.appendChild(t2); if (f2) el.appendChild(f2); } hd.remove(); }
        Array.prototype.forEach.call(el.querySelectorAll(".sr-card"), function (c) { while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c); c.remove(); });
        var f = el.querySelector(":scope > h2"); if (f) f.style.display = "";
        busy = false; return;
      }
      if (!el.querySelector(".sr-head")) {
        var head = document.createElement("div");
        head.className = "sr-head";
        var apps = document.querySelectorAll("#alpha-view p > a").length;
        var h = '<div class="sr-title">Mohave Technology Group</div><p class="sr-sub">Portfolio statistics for every app on the index, refreshed from GitHub, the hosts and the stores.</p><div class="sr-kpis">';
        h += '<div class="sr-kpi"><b>' + fmt(apps) + '</b><span>apps on the index</span></div>';
        if (vel) {
          var lines = 0; (vel.repos || []).forEach(function (r) { lines += r.lines; });
          h += '<div class="sr-kpi"><b>' + fmt(vel.realHours || 0) + '</b><span>real hours of coding</span></div>';
          h += '<div class="sr-kpi"><b>' + fmt(lines) + '</b><span>lines of code</span></div>';
          h += '<div class="sr-kpi"><b>' + fmt((vel.repos || []).length) + '</b><span>repositories</span></div>';
        }
        h += '</div>' + charts() + sections();
        head.innerHTML = h;
        var sk = document.getElementById("stats-skin");
        el.insertBefore(head, sk.nextSibling);
      }
      var mc = document.getElementById("sr-monthly"), tabs = document.getElementById("monthly-tabs"), fr = document.getElementById("monthly-frame");
      if (mc && tabs && tabs.parentNode !== mc) { mc.appendChild(tabs); if (fr) mc.appendChild(fr); }
      if (mc && !tabs) mc.style.display = "none";
    } finally { busy = false; }
  }

  window.addEventListener("mohave-security", redo);
  apply();
  var el = document.getElementById("stats-view");
  if (el && window.MutationObserver) {
    var t = null;
    new MutationObserver(function () { if (busy) return; clearTimeout(t); t = setTimeout(dress, 60); }).observe(el, { childList: true, subtree: true });
  }
})();
