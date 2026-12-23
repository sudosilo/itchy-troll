/* ORANGE PHONE EDIT: YouTube square on every app row. Gray until the app has a video, red once it does; tapping a red one opens the video.
   Links live in youtube-v1.json as "videos": { "app-name-as-listed": "https://www.youtube.com/watch?v=xxxxxxxxxxx" } */
(function () {
  var videos = {};
  function key(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function icon(on) {
    return '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="vertical-align:middle"><rect x="0.5" y="0.5" width="15" height="15" rx="2.5" fill="' + (on ? "#ff0000" : "#8a8a8a") + '"/><path d="M5.5 4l6.5 4-6.5 4z" fill="#ffffff"/></svg>';
  }
  /* sits after the other link squares and before the dropdown ticks */
  function seat(p, b) {
    var next = null, n = p.firstElementChild;
    for (; n; n = n.nextElementSibling) if (n !== b && (n.classList.contains("troll-toggle") || n.classList.contains("host-mark") || n.classList.contains("visit-count") || /^[\u25b2-\u25bf]$/.test(n.textContent.trim()))) { next = n; break; }
    if (next) { if (next.previousElementSibling !== b) p.insertBefore(b, next); }
    else if (b.parentNode !== p) p.appendChild(b);
  }
  function paint() {
    Array.prototype.forEach.call(document.querySelectorAll("#category-view p > a:first-child, #alpha-view p > a:first-child"), function (a) {
      var p = a.parentNode;
      var have = p.querySelector(".yt-btn");
      if (have) { seat(p, have); return; }
      var name = a.textContent.trim(), url = videos[key(name)];
      var b = document.createElement(url ? "button" : "span");
      b.className = "yt-btn";
      b.innerHTML = icon(!!url);
      b.title = url ? "Watch " + name + " on YouTube" : "Not on YouTube yet";
      b.setAttribute("aria-label", b.title);
      b.style.cssText = "display:inline-block;margin-left:8px;background:transparent;border:1px solid #888888;padding:1px 5px;line-height:1;" + (url ? "cursor:pointer;" : "");
      if (url) { b.type = "button"; b.onclick = function () { window.open(url, "_blank", "noopener"); }; }
      else b.setAttribute("role", "img");
      seat(p, b);
    });
  }
  function start() {
    fetch("youtube-v1.json?t=" + Math.floor(Date.now() / 600000), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      var v = (j && j.videos) || {};
      Object.keys(v).forEach(function (k) { if (/^https:\/\//.test(v[k])) videos[key(k)] = v[k]; });
    }).catch(function () {}).then(function () {
      paint();
      var n = 0, t = setInterval(function () { paint(); if (++n > 16) clearInterval(t); }, 1500);
    });
  }
  if (document.readyState === "complete") setTimeout(start, 1200);
  else window.addEventListener("load", function () { setTimeout(start, 1200); });
})();
