// /sitemap.xml (rewritten here in vercel.json). Lists every public page from _sitemap-pages.json
// (written by build/make-sitemap.js), minus products hidden or archived in the admin, plus products created there.
// The site address comes from the request, so it keeps working when the custom domain is added.
const LIST = require('./_sitemap-pages.json');
const SB_URL = 'https://ctjyzqxsdtmnydxbfqqr.supabase.co';
const SB_KEY = 'sb_publishable_Xi_trCmBrzPx1Y8F7T47KQ_m2wIupjH';

const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'furniturekraze.vercel.app';
  const base = 'https://' + host + '/';

  let hidden = new Set(), extra = [];
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/storefront', {
      method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}',
    });
    if (r.ok) {
      const d = await r.json();
      hidden = new Set(d.hidden || []);
      extra = (d.products || []).filter(p => p.new && p.s)
        .map(p => ({ path: 'products/item.html?s=' + encodeURIComponent(p.s), priority: 0.7 }));
    }
  } catch (e) { /* database unreachable: fall back to the built-in page list */ }

  const urls = [...LIST.pages, ...LIST.products.filter(p => !hidden.has(p.id)), ...extra];
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => `<url><loc>${xmlEsc(base + u.path)}</loc><lastmod>${LIST.updated}</lastmod><priority>${u.priority.toFixed(1)}</priority></url>`).join('\n') +
    '\n</urlset>\n';

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(body);
};
