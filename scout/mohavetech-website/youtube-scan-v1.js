/* Lists every video on the @Mohavetech YouTube channel and saves youtube-v1.json for the hub,
   so app rows can carry a play button and Statistics can count produced videos. Needs a YT_KEY secret. */
const fs = require("fs");
const KEY = process.env.YT_KEY, HANDLE = process.env.YT_HANDLE || "Mohavetech";
const api = async (path) => {
  const r = await fetch("https://www.googleapis.com/youtube/v3/" + path + "&key=" + KEY);
  const j = await r.json();
  if (!r.ok) throw new Error(path.split("?")[0] + ": " + JSON.stringify(j.error && j.error.message || r.status));
  return j;
};
// ISO 8601 duration like PT4M13S to seconds
const secs = d => { const m = String(d || "").match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
(async () => {
  if (!KEY) { console.log("YT_KEY secret is missing"); process.exit(1); }
  const ch = await api("channels?part=contentDetails,snippet,statistics&forHandle=" + encodeURIComponent(HANDLE));
  const c = ch.items && ch.items[0];
  if (!c) { console.log("channel not found for @" + HANDLE); process.exit(1); }
  const uploads = c.contentDetails.relatedPlaylists.uploads, ids = [];
  let page = "";
  for (let n = 0; n < 40; n++) {
    const p = await api("playlistItems?part=contentDetails&maxResults=50&playlistId=" + uploads + (page ? "&pageToken=" + page : ""));
    (p.items || []).forEach(i => ids.push(i.contentDetails.videoId));
    page = p.nextPageToken; if (!page) break;
  }
  const videos = [];
  for (let i = 0; i < ids.length; i += 50) {
    const v = await api("videos?part=snippet,contentDetails,status,statistics&id=" + ids.slice(i, i + 50).join(","));
    (v.items || []).forEach(x => {
      const text = (x.snippet.title + "\n" + x.snippet.description);
      // addresses of apps named in the title or description, used to match a video to its row on the hub
      const links = [...new Set((text.match(/[a-z0-9.-]+\.(?:vercel\.app|github\.io(?:\/[A-Za-z0-9._-]+)?|workers\.dev|up\.railway\.app|itch\.io(?:\/[A-Za-z0-9._-]+)?)|mohave\.wtf/gi) || []).map(s => s.toLowerCase()))];
      videos.push({ id: x.id, title: x.snippet.title, published: x.snippet.publishedAt, scheduled: x.status.publishAt || null,
        privacy: x.status.privacyStatus, seconds: secs(x.contentDetails.duration), views: +(x.statistics && x.statistics.viewCount || 0), links });
    });
  }
  videos.sort((a, b) => String(b.published).localeCompare(String(a.published)));
  fs.writeFileSync("youtube-v1.json", JSON.stringify({ generated: new Date().toISOString(), channel: { id: c.id, title: c.snippet.title, subscribers: +(c.statistics.subscriberCount || 0) }, videos }, null, 1) + "\n");
  console.log("saved", videos.length, "videos,", videos.filter(v => v.links.length).length, "name an app address");
})().catch(e => { console.log(e.message); process.exit(1); });
