async function authenticate(req) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const token = (req.headers.authorization || '').replace(/^Bearer /i, '');
  if (!url || !key || !token) return null;
  const res = await fetch(url + '/auth/v1/user', {
    headers: {apikey:key, Authorization:'Bearer ' + token}
  });
  if (!res.ok) return null;
  const user = await res.json();
  return user.id ? {user, token, url, key} : null;
}
module.exports = {authenticate};
