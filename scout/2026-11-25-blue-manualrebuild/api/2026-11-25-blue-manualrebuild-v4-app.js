// Sends the Manual Rebuild app only to a signed in user.
const signedIn = require('./_2026-11-25-blue-manualrebuild-auth.js');
const html = require('./_2026-11-25-blue-manualrebuild-app.js');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await signedIn(req))) return res.status(401).json({ error: 'Sign in first' });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
};
