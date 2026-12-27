/* YouTube play buttons: rows whose app has a video on the @Mohavetech channel get a boxed play button that opens it.
   A video matches a row when its title or description names the app's address, or when its title holds the app's name.
   Also shares the list as window.MOHAVE_YOUTUBE for the Statistics page. */
(function () {
  var data = null;
  var norm = function (s) { return String(s || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/(index\.html?)?$/, "").replace(/\/[^\/]*\.html?$/, ""); };
  var words = function (s) { return String(s || "").toLowerCase().replace(/^\d{4}-\d{2}-\d{2}-(?:green|blue|orange|red|purple|yellow|pink)-/, "").replace(/[^a-z0-9]+/g, ""); };
  function rows() { return document.querySelectorAll("#category-view p, #alpha-view p"); }
  function videosFor(a) {
    var full = a.title || a.textContent.trim(), href = norm(a.getAttribute("href")), w = words(full);
    var born = (full.match(/^(\d{4}-\d{2}-\d{2})-/) || [])[1] || "";
    return data.videos.filter(function (v) {
      if (v.links.some(function (l) { var n = norm(l); return n && n !== "mohave.wtf" && (n === href || href.indexOf(n + "/") === 0 && n.indexOf("/") > 0); })) return true;
      // a name match only counts for videos posted after the app was made
      return w.length >= 5 && words(v.title).indexOf(w) >= 0 && String(v.published).slice(0, 10) >= born;
    });
  }
  function apply() {
    if (!data) return;
    Array.prototype.forEach.call(rows(), function (p) {
      var a = p.querySelector("a"); if (!a || p.querySelector(".yt-btn")) return;
      var vs = videosFor(a); if (!vs.length) return;
      var v = vs[0], b = document.createElement("a");
      b.className = "yt-btn"; b.href = "https://www.youtube.com/watch?v=" + v.id; b.target = "_blank"; b.rel = "noopener";
      b.title = "Watch " + (vs.length > 1 ? "the newest of " + vs.length + " videos" : "the video") + ": " + v.title;
      b.setAttribute("aria-label", b.title);
      b.innerHTML = '<span style="display:inline-block;width:14px;height:14px;font-size:10px;line-height:14px;text-align:center;vertical-align:middle;color:#ff2a2a">&#9654;</span>';
      b.style.cssText = "margin-left:8px;background:black;border:1px solid #888888;padding:1px 5px;line-height:1;text-decoration:none;display:inline-block";
      var vc = p.querySelector(".visit-count");
      if (vc) p.insertBefore(b, vc); else p.appendChild(b);
    });
  }
  fetch("youtube-v1.json?t=" + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
    data = j; window.MOHAVE_YOUTUBE = j; apply();
    try { document.dispatchEvent(new Event("mohave-youtube")); } catch (e) {}
    setTimeout(apply, 3000); setTimeout(apply, 8000);
  }).catch(function () {});
  document.addEventListener("click", function () { setTimeout(apply, 120); });
})();
