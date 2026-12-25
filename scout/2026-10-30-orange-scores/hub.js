(function () {
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function ago(ts) {
    var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return s + 's ago';
    if (s < 3600) return Math.round(s / 60) + 'm ago';
    if (s < 86400) return Math.round(s / 3600) + 'h ago';
    return Math.round(s / 86400) + 'd ago';
  }
  // flagsTime scores pack checkpoints and time: flags*100000 + (99999 - tenths of a second)
  function show(score, fmt) {
    if (fmt === 'jobsTime') {
      var jf = Math.floor(score / 100000), jt = 99999 - (score % 100000), jm = Math.floor(jt / 600), js = ((jt % 600) / 10).toFixed(1);
      return jf + (jf === 1 ? ' job ' : ' jobs ') + jm + ':' + (js < 10 ? '0' : '') + js;
    }
    if (fmt === 'rescueTime') {
      var rf = Math.floor(score / 100000), rt = 99999 - (score % 100000), rm = Math.floor(rt / 600), rs = ((rt % 600) / 10).toFixed(1);
      return rf + ' rescued ' + rm + ':' + (rs < 10 ? '0' : '') + rs;
    }
    if (fmt === 'flagsTime') {
      var f = Math.floor(score / 100000), t = 99999 - (score % 100000), m = Math.floor(t / 600), sec = ((t % 600) / 10).toFixed(1);
      return f + (f === 1 ? ' flag ' : ' flags ') + m + ':' + (sec < 10 ? '0' : '') + sec;
    }
    if (fmt === 'meters') return (score / 10).toFixed(1) + ' m';
    if (fmt === 'oreTime') {
      var of = Math.floor(score / 100000), ot = 99999 - (score % 100000), om = Math.floor(ot / 600), os = ((ot % 600) / 10).toFixed(1);
      return of + ' ore ' + om + ':' + (os < 10 ? '0' : '') + os;
    }
    if (fmt === 'timeOnly') {
      var tt = 99999 - (score % 100000), tm = Math.floor(tt / 600), ts = ((tt % 600) / 10).toFixed(1);
      return tm + ':' + (ts < 10 ? '0' : '') + ts;
    }
    if (fmt === 'depth') return Math.floor(score / 10).toLocaleString() + ' m';
    if (fmt === 'ore') return score.toLocaleString() + ' ore';
    return score.toLocaleString();
  }
  function fill(box, nodes, emptyText) {
    box.replaceChildren();
    if (!nodes.length) { box.appendChild(el('p', 'empty', emptyText)); return; }
    nodes.forEach(function (n) { box.appendChild(n); });
  }

  function loadGames() {
    Scores.games().then(function (r) {
      var box = document.getElementById('games');
      if (!r.ok) return fill(box, [], 'Service unreachable');
      fill(box, r.games.map(function (g) {
        var row = el('div', 'row');
        row.appendChild(el('span', 'game', g.name));
        if (g.top) {
          row.appendChild(el('span', 'tag', g.top.tag));
          row.appendChild(el('span', 'score', show(g.top.score, g.fmt)));
        } else {
          row.appendChild(el('span', 'score dim', 'no scores yet'));
        }
        return row;
      }), 'No games registered');
    });
  }

  function loadFeed() {
    Scores.activity(null, 25).then(function (r) {
      var box = document.getElementById('feed');
      if (!r.ok) return fill(box, [], 'Service unreachable');
      fill(box, r.activity.map(function (a) {
        var row = el('div', 'row');
        row.appendChild(el('span', 'tag', a.tag));
        row.appendChild(el('span', 'game', a.name));
        if (a.domain) row.appendChild(Scores.linkEl(a));
        row.appendChild(el('span', 'score', show(a.score, a.fmt)));
        row.appendChild(el('span', 'dim', ago(a.ts)));
        return row;
      }), 'No plays yet');
    });
  }

  loadGames();
  loadFeed();
  setInterval(loadFeed, 15000);
  setInterval(loadGames, 60000);
})();
