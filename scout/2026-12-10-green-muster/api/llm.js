// GREEN PHONE EDIT: relay so the game can reach AI engines that block calls straight from a browser
module.exports = async function (req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  var b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  var base = String(b.baseUrl || "").replace(/\/$/, "");
  if (!b.key || !b.model || base.indexOf("https://") !== 0) { res.status(400).json({ error: "Need an https base URL, a model and an API key" }); return; }
  try {
    var text = "";
    if (b.provider === "anthropic") {
      var r = await fetch(base + "/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": b.key, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: b.model, max_tokens: 4000, system: b.system, messages: [{ role: "user", content: b.user }] })
      });
      var j = await r.json();
      if (!r.ok) throw new Error((j.error && j.error.message) || ("Engine HTTP " + r.status));
      text = (j.content || []).filter(function (c) { return c.type === "text"; }).map(function (c) { return c.text; }).join("");
    } else {
      var r2 = await fetch(base + "/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", "authorization": "Bearer " + b.key },
        body: JSON.stringify({ model: b.model, messages: [{ role: "system", content: b.system }, { role: "user", content: b.user }] })
      });
      var j2 = await r2.json();
      if (!r2.ok) throw new Error((j2.error && (j2.error.message || j2.error)) || ("Engine HTTP " + r2.status));
      text = j2.choices[0].message.content;
    }
    res.status(200).json({ text: text });
  } catch (e) {
    res.status(502).json({ error: String(e && e.message || e) });
  }
};
