// BLUE PHONE EDIT: one shared copy of the launch schedule, so every visitor does not spend the free hourly limit
module.exports = async (req, res) => {
  try {
    const r = await fetch('https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=16&mode=normal', { signal: AbortSignal.timeout(12000), headers: { accept: 'application/json', 'user-agent': 'pajamastan-space-administration' } });
    if (!r.ok) throw new Error('upstream ' + r.status);
    const d = await r.json();
    const out = (d.results || []).map(l => ({ name: l.name, net: l.net, status: l.status && l.status.abbrev, pad: l.pad && l.pad.name, place: l.pad && l.pad.location && l.pad.location.name, lat: l.pad && +l.pad.latitude, lon: l.pad && +l.pad.longitude, who: l.launch_service_provider && l.launch_service_provider.name, orbit: l.mission && l.mission.orbit && l.mission.orbit.name }));
    if (!out.length) throw new Error('empty');
    res.setHeader('Cache-Control', 's-maxage=1200, stale-while-revalidate=86400');
    res.status(200).json(out);
  } catch (e) { res.status(502).json({ error: 'upstream unavailable' }); }
};
