/* Sorts new apps into hub categories on its own. Any app with no category (not in hosts-v1.js CATS and not placed in
   index.html) gets its page read, and its title, description and text pick a category by keywords.
   Saves cats-auto-v1.json, which the hub reads. A category set by hand in CATS always wins. */
const fs = require("fs");
const idx = fs.readFileSync("index.html", "utf8"), hosts = fs.readFileSync("hosts-v1.js", "utf8");
const heads = [...idx.matchAll(/<h2>([^<]+)<\/h2>/g)].map(m => m[1]);
const manual = {};
const catsBlock = hosts.slice(hosts.indexOf("var CATS = {"), hosts.indexOf("};", hosts.indexOf("var CATS = {")));
for (const m of catsBlock.matchAll(/"([^"]+)": "([^"]+)"/g)) manual[m[1]] = m[2];
const read = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return {}; } };
const old = read("cats-auto-v1.json").cats || {};

// Static rows already placed under a real category in Category View
const cat = idx.slice(idx.indexOf("<h2>")), placed = {}, unsortedRows = [];
let section = "";
for (const line of cat.split("\n")) {
  const h = line.match(/^<h2>([^<]+)<\/h2>/); if (h) { section = h[1]; continue; }
  const r = line.match(/^<p><a href="([^"]+)"[^>]*>([^<]+)<\/a>/); if (!r) continue;
  if (section === "Unsorted") unsortedRows.push({ name: r[2], url: r[1] }); else placed[r[2]] = 1;
}
const others = [];
const pages = read("pages-v1.json").sites || [];
pages.forEach(s => others.push({ name: s.name, url: "https://" + String(s.url).replace(/^https?:\/\//, "") }));
[read("railway-sites-v1.json"), read("cloudflare-sites-v1.json")].forEach(j => (j.sites || []).filter(s => s.kind === "site").forEach(s => others.push({ name: s.name, url: "https://" + s.domain })));
const todo = unsortedRows.concat(others).filter(a => !manual[a.name] && !placed[a.name] && !old[a.name]);

// Keyword rules, strongest first. Each hit adds its weight; the best category wins.
const RULES = [
  ["Tools: Pajamastan", 5, /pajamastan/],
  ["Hardware", 4, /esp32|firmware|arduino|microcontroller|\bflash(er|ing)\b|cheap yellow display|serial port|web ?usb|web ?serial/],
  ["Pedals and Instruments", 3, /\bpedal|drum machine|drum kit|\bdrums?\b|beat ?maker|beatbox|synth\b|synthesizer|piano|\bkeys\b|theremin|sampler|soundboard|\bloops?\b|instrument/],
  ["Music and Visualizers", 3, /visuali[sz]er|music|radio|\bsongs?\b|audio|spectrum|\bedm\b|prism|lyrics|playlist/],
  ["Online Games", 4, /multiplayer|room key|join (a |the )?room|online play|\bplayers? online|versus|pvp/],
  ["Point of Sale and Restaurant", 4, /\bpos\b|point of sale|restaurant|receipt|drive.?thru|menu board|kitchen display|\bqsr\b/],
  ["Field Work", 3, /field work|technician|locker|site survey|work order|flagging|traffic control/],
  ["Finance", 4, /trading|stocks?\b|portfolio|budget|finance|crypto|invest/],
  ["Business and Equipment", 3, /t-?shirt|etsy|invoice|tractor|equipment|small business|storefront|listing/],
  ["Tools: Learning", 3, /study guide|flash ?cards?|\blearn|lesson|practice test|exam|trainer|training|tutorial|quiz yourself/],
  ["Tools: Dev and Agents", 3, /\bagent\b|github|\brepos?\b|deploy|\bapi\b|backend|scanner|security|vulnerab|monitor|dashboard/],
  ["Simulators", 3, /simulat|\bsim\b|wind tunnel|flight model|physics engine/],
  ["Games: Tycoon and Builders", 3, /tycoon|factory|\bidle\b|city build|build (a|your) (city|town|empire)|manage (a|your)|\bshop\b|warehouse|economy|upgrades?/],
  ["Games: Puzzle and Party", 3, /puzzle|\bquiz\b|trivia|\bword\b|bingo|casino|cards?\b|match(ing)? game|riddle|party game/],
  ["Games: Arcade and Action", 2, /\bgame\b|arcade|shoot|dodge|\bjump|race|racing|level|high score|boss|enemies|play now|tap to/]
];
function classify(text) {
  const t = text.toLowerCase(), score = {};
  RULES.forEach(([c, w, re]) => { const n = (t.match(new RegExp(re.source, "g")) || []).length; if (n) score[c] = (score[c] || 0) + w * Math.min(n, 3); });
  const best = Object.keys(score).filter(c => heads.includes(c)).sort((a, b) => score[b] - score[a])[0];
  return best || (heads.includes("Tools: Everyday and Creative") ? "Tools: Everyday and Creative" : "Unsorted");
}
async function page(url) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, { signal: c.signal, redirect: "follow" });
    let h = await r.text();
    // a Pages repo whose index forwards to its app file: follow it once
    const fw = h.match(/http-equiv="refresh"[^>]*url=([^"'>]+)/i);
    if (fw) { try { h += await (await fetch(new URL(fw[1].trim(), r.url), { signal: c.signal })).text(); } catch (e) {} }
    const title = (h.match(/<title>([^<]*)/i) || [])[1] || "", desc = (h.match(/name="description"\s+content="([^"]*)/i) || [])[1] || "";
    const body = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 3000);
    return title + " " + title + " " + desc + " " + desc + " " + body;
  } catch (e) { return ""; } finally { clearTimeout(t); }
}
(async () => {
  const cats = Object.assign({}, old);
  for (const a of todo) {
    const text = (a.name.replace(/^\d{4}-\d{2}-\d{2}-[a-z]+-/, "").replace(/-/g, " ") + " ") + await page(a.url);
    cats[a.name] = classify(text);
    console.log(cats[a.name].padEnd(30), a.name);
  }
  // drop names that now have a category by hand
  Object.keys(cats).forEach(n => { if (manual[n] || placed[n]) delete cats[n]; });
  fs.writeFileSync("cats-auto-v1.json", JSON.stringify({ generated: new Date().toISOString(), cats }, null, 1) + "\n");
  console.log("sorted", todo.length, "new apps,", Object.keys(cats).length, "in the auto list");
})();
