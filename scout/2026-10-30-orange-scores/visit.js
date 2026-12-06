/* Visitor counter for every sudosilo app. Add <script src="https://2026-10-30-orange-scores.vercel.app/visit.js" defer></script>.
   Reports one visit per person per day. Sends only the site name. */
(function () {
  try {
    var h = location.hostname.toLowerCase(), site = h;
    if (/\.github\.io$/.test(h)) { var seg = location.pathname.split("/")[1]; if (seg) site = h + "/" + seg.toLowerCase(); }
    if (!h || h === "localhost" || /^[0-9.]+$/.test(h)) return;
    var k = "mtg-visit-" + new Date().toISOString().slice(0, 10);
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) {}
    fetch("https://2026-10-30-orange-scores.vercel.app/api/hit?site=" + encodeURIComponent(site), { mode: "cors", keepalive: true }).catch(function () {});
  } catch (e) {}
})();
