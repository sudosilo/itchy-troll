/* Per-app numbers under each project on the main page: lines of code, 2016 build hours, and an AI cost estimate.
   Lines and hours come from velocity-v1.json (counted each morning). Cost assumes every subscription below is
   used up each month and all of it went into code, so idle or wasted tokens raise the cost per line. */
(function () {
  var BLUE = "#4d8dff", GRAY = "#888888";
  /* Monthly plans: name, dollars a month, start date, end date (blank start means since the stats start, blank end means still paying).
     April 5 to July 5 was Claude alone at $60. Grok canceled for December. Shopify is $1 a month on the trial through February, then Basic. */
  var SPEND = [["Claude, three $20 plans", 60, ""], ["Claude Team", 50, "2026-09-29"], ["Grok", 30, "2026-07-05", "2026-12-01"], ["ElevenLabs", 11, "2026-07-05"], ["Shopify trial", 1, "2026-12-01", "2027-03-01"], ["Shopify Basic", 39, "2027-03-01"]];
  /* Paid usage bills and one time costs: name, date, dollars. */
  var BILLS = [["Etsy setup", "2026-11-30", 29], ["Railway", "2026-11-29", 26.91]];
  /* Income: name, date, dollars. */
  var INCOME = [["Claude Team seat share", "2026-10-29", 25], ["Donate button", "2026-11-19", 2], ["Claude Team seat share", "2026-11-29", 25]];
  var MONTHLY = SPEND.reduce(function (s, x) { var t = Date.now(); return (x[2] && new Date(x[2] + "T00:00:00").getTime() > t) || (x[3] && new Date(x[3] + "T00:00:00").getTime() <= t) ? s : s + x[1]; }, 0);
  window.MOHAVE_SPEND = { items: SPEND, bills: BILLS, income: INCOME, monthly: MONTHLY };

  function money(n) { return n >= 100 ? "$" + Math.round(n).toLocaleString("en-US") : n >= 1 ? "$" + n.toFixed(2) : (n * 100).toFixed(1) + " cents"; }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }

  function costModel(d) {
    var repos = d.repos || [], lines = 0, hours = 0;
    repos.forEach(function (r) { lines += r.lines; hours += r.hours; });
    var day = 86400000, now = Date.now(), start = new Date(d.start + "T00:00:00").getTime();
    var days = Math.max(1, (now - start) / day);
    var spent = 0;
    SPEND.forEach(function (x) {
      var from = Math.max(start, x[2] ? new Date(x[2] + "T00:00:00").getTime() : start);
      var to = x[3] ? Math.min(now, new Date(x[3] + "T00:00:00").getTime()) : now;
      spent += x[1] * Math.max(0, (to - from) / day) / 30.44;
    });
    BILLS.forEach(function (b) { spent += b[2]; });
    var earned = 0;
    INCOME.forEach(function (i) { earned += i[2]; });
    var net = Math.max(0, spent - earned);
    return { lines: lines, hours: hours, spent: spent, earned: earned, net: net, perLine: lines ? net / lines : 0, perHour: hours ? net / hours : 0, days: days };
  }
  window.mohaveCostModel = costModel;

  function line(box, text, color) {
    var p = document.createElement("p");
    p.textContent = text;
    p.style.margin = "3px 0";
    if (color) p.style.color = color;
    box.appendChild(p);
  }

  function run(d) {
    var m = costModel(d), byName = {};
    (d.repos || []).forEach(function (r) { byName[r.name.toLowerCase()] = r; });
    var alias = { "kvs": "kvs-roulette", "offset-listener": "song-offset-listener", "tanksandzombies": "tanks-and-zombies", "equivalence-engine": "cross-venue-equivalence-engine", "ebutuoy": "ebutuoy-frontend", "shitty-ass-trading": "shitty-ass-trading-app", "threat-atlas": "threat-atlas-v3", "tile-spinner": "tilespinneratlas", "dronesim-blue": "dronesim", "coffeekit1": "coffeekit", "rat-site": "rat", "skwiggle": "skwiggle-v105", "ming-globe": "mind-globe" };
    var links = document.querySelectorAll("#category-view p > a, #alpha-view p > a");
    Array.prototype.forEach.call(links, function (a) {
      var p = a.parentNode;
      if (!p) return;
      if (p.getAttribute("data-appstats")) { var old = p.querySelector(".appstats-toggle"); if (old) p.appendChild(old); return; }
      p.setAttribute("data-appstats", "1");
      var name = a.textContent.trim().toLowerCase();
      var r = byName[name] || byName[alias[name]];
      var box = document.createElement("div");
      box.className = "troll-panel appstats-panel";
      box.style.cssText = "display:none;width:90%;box-sizing:border-box;background:black;color:" + BLUE + ";border:1px solid " + BLUE + ";font-family:monospace;font-size:12px;padding:6px 8px;margin:4px 0";
      if (r) {
        line(box, fmt(r.lines) + " lines of code in " + r.files + " files");
        if (r.realHours != null) {
          line(box, r.realHours + " real hours in " + r.sessions + (r.sessions === 1 ? " session" : " sessions") + ", from " + r.commits + " commits");
          if (r.realHours > 0) line(box, fmt(r.lines / r.realHours) + " lines per real hour");
          var ft = d.fieldTwin && d.fieldTwin.perRepo && d.fieldTwin.perRepo[r.name];
          if (ft) line(box, ft + " of those hours while a work ticket was open");
        }
        line(box, fmt(r.hours) + " hours to build the 2016 way, by hand");
        line(box, "About " + money(r.lines * m.perLine) + " of AI subscriptions at " + money(m.perLine).replace(/^\$0/, "$0") + " per line");
        line(box, "Started " + r.created + ", last push " + r.pushed, GRAY);
      } else {
        line(box, "No repo with this name in the code count.", GRAY);
      }
      var t = document.createElement("span");
      t.textContent = " " + String.fromCharCode(0x25be);
      t.style.cssText = "cursor:pointer;color:" + BLUE + ";margin-left:10px";
      t.className = "troll-toggle appstats-toggle";
      t.title = "Project statistics";
      t.addEventListener("click", function () { box.style.display = box.style.display === "none" ? "block" : "none"; });
      p.appendChild(t);
      p.parentNode.insertBefore(box, p.nextSibling);
    });
  }

  function start() {
    fetch("velocity-v1.json?t=" + Math.floor(Date.now() / 600000)).then(function (r) { return r.json(); }).then(function (d) {
      run(d);
      setTimeout(function () { run(d); }, 2500);
      setTimeout(function () { run(d); }, 6000);
    }).catch(function () {});
  }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
