// GREEN PHONE EDIT: tiny static server for Railway, serves the game at /
const http = require("http");
const fs = require("fs");
const path = require("path");
const GAME = "2026-11-28-green-buffet-v3.html";
http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  if (url === "/health") { res.writeHead(200, {"Content-Type": "text/plain"}); return res.end("ok"); }
  const file = url === "/" ? GAME : path.basename(url);
  if (!file.endsWith(".html")) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(path.join(__dirname, file), (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache"});
    res.end(data);
  });
}).listen(process.env.PORT || 3000, () => console.log("buffet tycoon up"));
