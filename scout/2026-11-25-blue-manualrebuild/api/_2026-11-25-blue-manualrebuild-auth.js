// Checks the Supabase sign in token sent with each request. Same Supabase project and login as Web Path 3D.
const SB_URL = 'https://zasyjjoypkpvyqdueums.supabase.co';
const SB_KEY = 'sb_publishable_iFsIWHo1XN6bO6S5z5vJEg_k6IRq94z';
module.exports = async function signedIn(req) {
  const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!t) return false;
  try { const r = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + t } }); return r.ok; } catch (e) { return false; }
};
