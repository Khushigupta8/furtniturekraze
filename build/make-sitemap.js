// Writes site/api/_sitemap-pages.json: every public page of the site, used by /sitemap.xml (site/api/sitemap.js).
// The live sitemap then drops products hidden in the admin and adds products created there.
// Run after adding or removing pages:  node build/make-sitemap.js
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site');

// slug -> product id, from the built-in catalogue
const vm = require('vm');
const data = fs.readFileSync(path.join(SITE, 'assets', 'fk-data.js'), 'utf8');
const CATALOG = vm.runInNewContext(data + '\n;CATALOG', { window: {} });
const ids = Object.fromEntries(CATALOG.map(p => [p.s, p.i]));

const SKIP = new Set(['item.html']); // template for admin-made products, listed per product by the function
const PRIORITY = { 'index.html': 1.0, 'shop.html': 0.9 };

const pages = fs.readdirSync(SITE).filter(f => f.endsWith('.html')).sort().map(f => ({
  path: f === 'index.html' ? '' : f,
  priority: PRIORITY[f] || 0.8,
}));

const products = [];
for (const f of fs.readdirSync(path.join(SITE, 'products')).filter(f => f.endsWith('.html') && !SKIP.has(f)).sort()) {
  const slug = f.replace(/\.html$/, '');
  if (!ids[slug]) console.warn('no catalogue entry for', f);
  products.push({ path: 'products/' + f, id: ids[slug] || null, priority: 0.7 });
}

fs.writeFileSync(path.join(SITE, 'api', '_sitemap-pages.json'),
  JSON.stringify({ updated: new Date().toISOString().slice(0, 10), pages, products }, null, 1) + '\n');
console.log(`sitemap: ${pages.length} pages, ${products.length} products`);
