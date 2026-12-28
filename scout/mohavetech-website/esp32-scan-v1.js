/* Lists the games that have a version for the Waveshare ESP32-C6 Touch LCD 1.47 (Dick Deck games plus apps with their
   own C6 firmware) and saves esp32-v1.json, so the hub can put a C6 mark on those rows. */
const fs = require("fs");
const H = { "User-Agent": "mohave-sync-bot", Authorization: process.env.GH_TOKEN ? "Bearer " + process.env.GH_TOKEN : undefined };
const DECK = "sudosilo/2026-12-17-orange-dickdeck";
// apps that carry their own C6 build outside the Dick Deck games folder: repo, folder to check
const OWN = [["sudosilo/ascend", "firmware", "ascend"]];
const list = async (repo, path) => { const r = await fetch("https://api.github.com/repos/" + repo + "/contents/" + path, { headers: H }); return r.ok ? r.json() : []; };
(async () => {
  const games = (await list(DECK, "games")).filter(x => x.type === "dir").map(x => ({ name: x.name, from: "Dick Deck" }));
  for (const [repo, path, name] of OWN) if ((await list(repo, path)).length) games.push({ name, from: repo.split("/")[1] });
  fs.writeFileSync("esp32-v1.json", JSON.stringify({ generated: new Date().toISOString(), board: "Waveshare ESP32-C6 Touch LCD 1.47", deck: "https://sudosilo.github.io/2026-12-17-orange-dickdeck/", games }, null, 1) + "\n");
  console.log("saved", games.length, "C6 games:", games.map(g => g.name).join(", "));
})();
