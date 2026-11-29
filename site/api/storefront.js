// Edge-cached copy of the storefront data (products, hidden items, settings, reviews) saved in the admin panel.
// Cached for 15s at Vercel's edge so pages load fast; admin changes show up within about a minute.
const SB_URL = 'https://ctjyzqxsdtmnydxbfqqr.supabase.co';
const SB_KEY = 'sb_publishable_Xi_trCmBrzPx1Y8F7T47KQ_m2wIupjH';

module.exports = async (req, res) => {
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/storefront', {
      method: 'POST',
      headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
      body: '{}',
    });
    const body = await r.text();
    if (!r.ok) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).send(body);
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=300');
    return res.status(200).send(body);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'upstream' });
  }
};
