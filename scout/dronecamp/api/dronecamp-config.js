module.exports = function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    url: process.env.DRONECAMP_SUPABASE_URL || '',
    key: process.env.DRONECAMP_SUPABASE_ANON_KEY || ''
  }));
};
