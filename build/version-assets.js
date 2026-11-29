// Adds ?v=<content hash> to the site's own CSS/JS so browsers fetch the new file after every change.
// Run before deploying:  node build/version-assets.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SITE = path.join(__dirname, '..', 'site'), A = path.join(SITE, 'assets');

const v = {};
for (const f of fs.readdirSync(A)) {
  if (/^fk[a-z-]*\.(css|js)$/.test(f)) v[f] = crypto.createHash('sha1').update(fs.readFileSync(path.join(A, f))).digest('hex').slice(0, 8);
}

const pages = [
  ...fs.readdirSync(SITE).filter(f => f.endsWith('.html')),
  ...fs.readdirSync(path.join(SITE, 'products')).filter(f => f.endsWith('.html')).map(f => 'products/' + f),
  'admin/index.html',
];

let changed = 0;
for (const rel of pages) {
  const p = path.join(SITE, rel);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  // src="…assets/fk-ui.js" / href="…assets/fk.css" (with or without an old ?v=)
  s = s.replace(/assets\/(fk[a-z-]*\.(?:css|js))(\?v=[0-9a-f]+)?/g, (m, f) => v[f] ? 'assets/' + f + '?v=' + v[f] : m);
  // scripts started by fk-live.js are listed in data-load
  s = s.replace(/data-load="([^"]*)"/g, (m, list) =>
    'data-load="' + list.split(/\s+/).filter(Boolean).map(x => { const b = x.split('?')[0]; return v[b] ? b + '?v=' + v[b] : x }).join(' ') + '"');
  if (s !== before) { fs.writeFileSync(p, s); changed++ }
}
console.log('versions', v, '| pages updated', changed);
