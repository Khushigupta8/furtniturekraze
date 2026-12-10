// Emails the shop when a customer sends an order request or a swatch request.
// The bag/swatch form calls POST /api/notify {kind:"order"|"swatch", id} right after saving the request.
// Nothing here trusts the browser: the request is read back from the database with the server key, only
// requests from the last 30 minutes that were never notified are emailed, and each one is claimed first,
// so the endpoint can't be used to send arbitrary or repeated mail.
//
// Vercel environment variables (Project > Settings > Environment Variables):
//   SUPABASE_SERVICE_ROLE_KEY  required: Supabase > Project Settings > API keys > service_role / secret key
//   RESEND_API_KEY             required: resend.com > API Keys
//   EMAIL_FROM                 optional: e.g. "FurnitureKraze <orders@furniturekraze.co.uk>" once the domain is
//                              verified in Resend. Default is Resend's test sender, which can only email the
//                              address the Resend account was made with.
//   CUSTOMER_EMAILS            optional: "on" also sends the customer a confirmation (needs a verified domain)
//   NOTIFY_EMAIL               optional fallback if no alert address is saved in the admin (Settings tab)
// Until the two required keys are set the function does nothing and the shop works as before.
const SB_URL = 'https://ctjyzqxsdtmnydxbfqqr.supabase.co';
const TABLE = { order: 'orders', swatch: 'swatch_requests' };
const MAX_AGE_MS = 30 * 60 * 1000;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gbp = n => '£' + (+n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ref = id => String(id).slice(0, 8).toUpperCase();

async function sb(path, key, init = {}) {
  const r = await fetch(SB_URL + '/rest/v1/' + path, {
    ...init,
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error('supabase ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.status === 204 ? null : r.json();
}

async function send(to, subject, html, replyTo) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'FurnitureKraze <onboarding@resend.dev>',
      to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

const wrap = body => `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#2f2c2d;max-width:560px">${body}</div>`;
const row = (k, v) => `<tr><td style="padding:4px 14px 4px 0;color:#777;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${v}</td></tr>`;

function opts(it) {
  const s = it.options || {};
  return (s.extra && s.extra.length ? s.extra : [s.size, s.color, s.headboard, s.storage]).filter(Boolean).join(' · ');
}

function orderMails(o, site) {
  const items = (o.items || []).map(it => `<tr><td style="padding:6px 14px 6px 0">${esc(it.name || 'Product ' + it.id)} × ${esc(it.qty)}<div style="color:#777;font-size:13px">${esc(opts(it))}</div></td><td style="padding:6px 0;text-align:right">${gbp((+it.price || 0) * (+it.qty || 0))}</td></tr>`).join('');
  const totals = `<tr><td style="padding:6px 14px 0 0;color:#777">Subtotal</td><td style="text-align:right">${gbp(o.subtotal)}</td></tr>` +
    (+o.discount ? `<tr><td style="padding:2px 14px 0 0;color:#777">Promo ${esc(o.promo_code || '')}</td><td style="text-align:right">−${gbp(o.discount)}</td></tr>` : '') +
    `<tr><td style="padding:6px 14px 0 0"><b>Total</b></td><td style="text-align:right"><b>${gbp(o.total)}</b></td></tr>`;
  const shop = wrap(`<h2 style="font-weight:400">New order request #${ref(o.id)}</h2>
    <table>${row('Name', esc(o.customer_name))}${row('Email', `<a href="mailto:${esc(o.email)}">${esc(o.email)}</a>`)}${row('Phone', `<a href="tel:${esc(o.phone)}">${esc(o.phone)}</a>`)}${row('Address', esc(o.address).replace(/\n/g, '<br>'))}${row('Postcode', esc(o.postcode))}</table>
    <table style="width:100%;margin-top:16px;border-top:1px solid #ddd">${items}${totals}</table>
    <p style="margin-top:20px">Call the customer to confirm the price, delivery and payment. Prices are put together in the customer's browser, so check them before confirming.</p>
    <p><a href="${site}/admin/">Open the admin</a></p>`);
  const customer = wrap(`<h2 style="font-weight:400">Thank you, ${esc(String(o.customer_name).split(' ')[0])}</h2>
    <p>We've received your order request (ref ${ref(o.id)}). We'll call you within one working day to confirm your order, delivery and payment. Nothing has been charged yet.</p>
    <table style="width:100%;margin-top:16px;border-top:1px solid #ddd">${items}${totals}</table>
    <p style="margin-top:20px;color:#777">FurnitureKraze · <a href="${site}/delivery-returns.html">Delivery &amp; returns</a></p>`);
  return {
    shop: [`New order request #${ref(o.id)} · ${gbp(o.total)} · ${o.customer_name}`, shop],
    customer: [`Your FurnitureKraze order request (ref ${ref(o.id)})`, customer],
  };
}

function swatchMails(s, site) {
  const shop = wrap(`<h2 style="font-weight:400">New swatch request</h2>
    <table>${row('Name', esc(s.name))}${row('Email', `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`)}${row('Address', esc(s.address).replace(/\n/g, '<br>'))}${row('Postcode', esc(s.postcode))}${row('Product', esc(s.product_name || ''))}${row('Fabrics', (s.fabrics || []).map(esc).join('<br>'))}</table>
    <p><a href="${site}/admin/">Open the admin</a> to mark it sent once it's in the post.</p>`);
  const customer = wrap(`<h2 style="font-weight:400">We've got your swatch request</h2>
    <p>Thanks, ${esc(String(s.name).split(' ')[0])}. We'll post these fabric samples to you:</p><p>${(s.fabrics || []).map(esc).join('<br>')}</p>`);
  return {
    shop: [`Swatch request · ${s.name} · ${(s.fabrics || []).length} fabric(s)`, shop],
    customer: ['Your FurnitureKraze fabric swatches', customer],
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // GET: lets the admin show whether email alerts are switched on (no details given away)
  if (req.method === 'GET') return res.status(200).json({ ready: !!(KEY && process.env.RESEND_API_KEY) });
  if (req.method !== 'POST') return res.status(405).end();
  if (!KEY || !process.env.RESEND_API_KEY) return res.status(204).end(); // alerts not set up yet

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch (e) { body = {} } }
  const table = TABLE[body && body.kind], id = body && String(body.id || '');
  if (!table || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).end();

  try {
    // claim the row: only succeeds once, and only for a request that hasn't been emailed
    const since = new Date(Date.now() - MAX_AGE_MS).toISOString();
    const rows = await sb(`${table}?id=eq.${id}&notified_at=is.null&created_at=gte.${encodeURIComponent(since)}`, KEY, {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ notified_at: new Date().toISOString() }),
    });
    const r = rows && rows[0];
    if (!r) return res.status(204).end();

    const site = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'furniturekraze.vercel.app');
    let to = process.env.NOTIFY_EMAIL || '';
    try {
      const s = await sb('admin_settings?key=eq.notify_email&select=value', KEY);
      if (s && s[0] && typeof s[0].value === 'string' && s[0].value.includes('@')) to = s[0].value;
    } catch (e) { /* fall back to NOTIFY_EMAIL */ }

    const mails = body.kind === 'order' ? orderMails(r, site) : swatchMails(r, site);
    const jobs = [];
    if (to) jobs.push(send(to, mails.shop[0], mails.shop[1], r.email));
    if (process.env.CUSTOMER_EMAILS === 'on' && r.email) jobs.push(send(r.email, mails.customer[0], mails.customer[1], to || undefined));
    const out = await Promise.allSettled(jobs);
    const failed = out.filter(x => x.status === 'rejected');
    if (failed.length) {
      console.error('[notify]', failed.map(f => String(f.reason)).join(' | '));
      // let a later retry try again if nothing went out
      if (failed.length === jobs.length) await sb(`${table}?id=eq.${id}`, KEY, { method: 'PATCH', body: JSON.stringify({ notified_at: null }) }).catch(() => {});
      return res.status(502).json({ sent: jobs.length - failed.length });
    }
    return res.status(200).json({ sent: jobs.length });
  } catch (e) {
    console.error('[notify]', String(e));
    return res.status(500).end();
  }
};
