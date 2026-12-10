"""Builds the legal pages (delivery & returns, terms, privacy, cookies) from site/help.html's header and footer,
and gives every page the footer with the legal links.

Run from the repo root:  python build/make_legal.py   (then node build/make-sitemap.js and node build/version-assets.js)

Business details (legal name, company number, address, email, phone) are not written here: they are saved in the
admin (Settings > Business details) and filled in by assets/fk-live.js through the data-biz attributes.
"""
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
UPDATED = '10 December 2026'

# ---------------------------------------------------------------- shared bits
def biz(key, fallback=''):
    return f'<span data-biz="{key}">{fallback}</span>'

WHO = (f'<p>This website is run by FurnitureKraze'
       f'<span data-biz-if="legal_name" hidden>, the trading name of {biz("legal_name")}</span>'
       f'<span data-biz-if="company_no" hidden>, a company registered in England and Wales (company number {biz("company_no")})</span>'
       f'<span data-biz-if="address" hidden>, of {biz("address")}</span>.'
       f'<span data-biz-if="vat_no" hidden> VAT number {biz("vat_no")}.</span></p>')

CONTACT = ('<ul class="legal-contact">'
           f'<li data-biz-if="email" hidden>Email: {biz("email")}</li>'
           f'<li data-biz-if="phone" hidden>Phone: {biz("phone")}</li>'
           f'<li data-biz-if="address" hidden>Post: {biz("address")}</li>'
           '<li data-biz-none="email phone">Send an order request from your bag and we’ll call you back.</li>'
           '</ul>')

# ---------------------------------------------------------------- pages
PAGES = {}

PAGES['delivery-returns.html'] = dict(
    title='Delivery &amp; returns', h1='Delivery &amp; <em>returns</em>',
    desc='Free UK delivery, delivery times, made-to-order beds, cancellations, returns and the 3-year frame warranty at FurnitureKraze.',
    lede='How your bed gets to you, and what happens if something isn’t right.',
    body=f'''
<h2>Delivery</h2>
<ul>
<li><b>Free doorstep delivery</b> to UK mainland addresses. If your address is outside the UK mainland (for example the Highlands and Islands, Northern Ireland or offshore islands), we’ll tell you about any charge before you pay.</li>
<li><b>Delivery time:</b> most beds are made to order and delivered in <b>7 to 8 working days</b> after we confirm your order, a few take up to 10. We’ll phone or email you with your delivery date.</li>
<li><b>Later delivery:</b> if you need it later, tell us when we confirm your order and we’ll hold it. We can’t promise a specific day, but we’ll do our best to fit around you.</li>
<li><b>Doorstep delivery</b> means the bed is brought to your front door. Please check doorways, stairs and turns before you order; the sizes are on each product page.</li>
<li>Mattresses are delivered flat.</li>
<li>Ask us about <b>old bed recycling</b> when we confirm your order.</li>
</ul>
<p>Please check your delivery as soon as it arrives. If anything is damaged or missing, let us know as soon as you can, ideally within 48 hours, with photos. This helps us put it right quickly and doesn’t affect your legal rights.</p>

<h2>Made to order</h2>
<p>Most of our beds, headboards and storage boxes are made to your choice of size, fabric, headboard and storage. Because they’re made for you, they can’t be returned just because you’ve changed your mind. UK consumer law allows this for goods made to the customer’s specification. If you need to change or cancel an order, contact us as soon as possible. If your bed hasn’t gone into production yet, we’ll always try to help.</p>

<h2>Changing your mind on other items</h2>
<p>Items that aren’t made to order (such as mattress and pillow protectors, pillows and standard mattresses) can be cancelled within 14 days of delivery. Tell us within that time, then return the item within a further 14 days, unused and in its original packaging. We’ll refund the price of the item within 14 days of getting it back. Unless the item is faulty, you pay the cost of sending it back. For hygiene reasons, protectors, pillows and mattresses that have been unwrapped or used can’t be returned unless faulty.</p>

<h2>Faulty or damaged items</h2>
<p>Your legal rights apply to everything you buy from us, made to order or not. If an item is faulty, damaged or not as described, you can reject it for a full refund within 30 days of delivery. After that, you can ask for a repair or replacement, and if that doesn’t work, a refund or price reduction.</p>

<h2>3-year frame warranty</h2>
<p>Bed frames come with a 3-year warranty against manufacturing faults in the frame, from the date of delivery. It doesn’t cover normal wear and tear, damage from misuse or moving the bed, or fabric fading or marking. The warranty is in addition to your legal rights, not instead of them.</p>

<h2>Contact us</h2>
{CONTACT}
''')

PAGES['terms.html'] = dict(
    title='Terms &amp; conditions', h1='Terms &amp; <em>conditions</em>',
    desc='The terms that apply when you order from FurnitureKraze.',
    lede='The terms that apply when you order from us. Please read them before you order.',
    body=f'''
<h2>1. About us</h2>
{WHO}
<p>You can contact us using the details at the end of these terms.</p>

<h2>2. How ordering works</h2>
<ul>
<li>When you place an order request on our website, you’re asking to buy the items in your bag. It isn’t a contract yet.</li>
<li>We’ll contact you, usually within one working day, to confirm the items, price, delivery and payment.</li>
<li>The contract between us starts when we confirm your order and take payment.</li>
<li>If we can’t accept your order (for example a fabric is no longer available or there’s a pricing mistake), we’ll tell you and won’t take payment.</li>
</ul>

<h2>3. Prices and payment</h2>
<p>Prices are in pounds sterling and are the full price you pay for each item. Delivery to UK mainland addresses is free unless we tell you otherwise before you pay. Promo codes apply as shown in your bag and can’t be used after an order is confirmed. If a price on our website is clearly wrong, we’ll tell you the correct price before you pay and you can decide whether to go ahead.</p>

<h2>4. Your bed</h2>
<p>Most of our products are made to order to the size, fabric and options you choose. Photos, 3D views and AR previews are as accurate as we can make them, but colours vary between screens and natural materials vary slightly from piece to piece. Order free fabric swatches if colour matters to you. Sizes are approximate and can vary by a few centimetres.</p>

<h2>5. Delivery</h2>
<p>Delivery times, delivery areas and what to check before delivery are on our <a href="delivery-returns.html">delivery &amp; returns</a> page. If we’re going to be late, we’ll tell you as soon as we can. If we’re very late, you can cancel and get a full refund. The items are your responsibility once they’ve been delivered to you.</p>

<h2>6. Cancelling and returns</h2>
<p>Items made to your specification can’t be cancelled once they’ve gone into production, except where they’re faulty. Other items can be cancelled within 14 days of delivery. The details are on our <a href="delivery-returns.html">delivery &amp; returns</a> page.</p>

<h2>7. If something is wrong</h2>
<p>We’re required by law to supply goods that are as described, fit for purpose and of satisfactory quality. Nothing in these terms affects your legal rights. For more, see Citizens Advice (<a href="https://www.citizensadvice.org.uk" rel="noopener">citizensadvice.org.uk</a>). Our 3-year frame warranty is in addition to these rights.</p>

<h2>8. Our responsibility to you</h2>
<p>If we break these terms, we’re responsible for loss or damage you suffer that is a foreseeable result of that. We don’t exclude or limit our liability where it would be unlawful to do so, including for death or personal injury caused by our negligence, or for fraud. We supply our products for domestic and private use only. We’re not responsible for loss of profit or business losses.</p>

<h2>9. Your information</h2>
<p>We use your personal information as set out in our <a href="privacy.html">privacy notice</a>.</p>

<h2>10. Other terms</h2>
<p>We may update these terms from time to time; the terms on the website when you place your order apply to that order. These terms are governed by the law of England and Wales. You can bring proceedings in the courts of England and Wales, or, if you live in Scotland or Northern Ireland, in the courts there.</p>

<h2>Contact us</h2>
{CONTACT}
''')

PAGES['privacy.html'] = dict(
    title='Privacy notice', h1='Privacy <em>notice</em>',
    desc='How FurnitureKraze collects, uses and protects your personal information.',
    lede='What we collect when you use our website, why, and the choices you have.',
    body=f'''
<h2>Who we are</h2>
{WHO}
<p>We are the controller of the personal information described here. If you have any questions, contact us using the details at the end of this notice.</p>

<h2>What we collect and why</h2>
<table class="legal-table">
<thead><tr><th>When</th><th>What we collect</th><th>Why</th></tr></thead>
<tbody>
<tr><td>You send an order request</td><td>Name, email, phone number, delivery address and postcode, the items and options in your bag</td><td>To contact you about your order, take payment, make and deliver your bed, and keep records we need by law. Legal basis: entering into and carrying out a contract with you; legal obligation (tax and accounting records).</td></tr>
<tr><td>You order free fabric swatches</td><td>Name, email, postal address and postcode, the fabrics you chose</td><td>To post your swatches and answer questions about them. Legal basis: our legitimate interest in helping you choose a bed, and taking steps at your request before a contract.</td></tr>
<tr><td>You join our mailing list</td><td>Email address and the page you signed up on</td><td>To send you news and offers. Legal basis: your consent, which you can withdraw at any time.</td></tr>
<tr><td>You contact us</td><td>What you tell us</td><td>To reply and help. Legal basis: our legitimate interests.</td></tr>
</tbody></table>
<p>We don’t take card details on this website. We don’t sell your information, and we don’t use it for automated decision-making or profiling.</p>

<h2>Who we share it with</h2>
<ul>
<li><b>Our service providers</b>, who host the website and our database and send our emails, under contracts that only let them use it on our instructions. Our database is hosted in London.</li>
<li><b>Delivery partners</b>, who get your name, address, postcode and phone number so they can deliver your order.</li>
<li><b>Payment providers</b>, when you pay, to process the payment.</li>
<li><b>Authorities</b>, where the law requires it.</li>
</ul>
<p>Some of our providers may process information outside the UK. Where they do, the transfer is protected by safeguards approved under UK law, such as the UK International Data Transfer Agreement.</p>

<h2>How long we keep it</h2>
<ul>
<li>Orders: 6 years after the order, as required for tax and accounting.</li>
<li>Swatch requests: up to 12 months.</li>
<li>Mailing list: until you unsubscribe.</li>
</ul>

<h2>Your rights</h2>
<p>You have the right to ask for a copy of your information, and to ask us to correct it, delete it, restrict or object to how we use it, or send it to you or another organisation. Where we rely on your consent, you can withdraw it at any time. To use any of these rights, contact us. We’ll reply within one month.</p>
<p>If you’re unhappy with how we’ve handled your information, please tell us first. You can also complain to the Information Commissioner’s Office (<a href="https://ico.org.uk/make-a-complaint/" rel="noopener">ico.org.uk</a>, 0303 123 1113).</p>

<h2>Cookies and storage</h2>
<p>See our <a href="cookies.html">cookie notice</a>.</p>

<h2>Contact us</h2>
{CONTACT}
''')

PAGES['cookies.html'] = dict(
    title='Cookie notice', h1='Cookie <em>notice</em>',
    desc='FurnitureKraze uses no advertising or analytics cookies. What we store on your device and why.',
    lede='No advertising or tracking cookies. Here’s the little we do store, and why.',
    body=f'''
<h2>What we store</h2>
<p>We don’t use advertising, tracking or analytics cookies. Our website stores a few things in your browser so it works properly:</p>
<table class="legal-table">
<thead><tr><th>What</th><th>Why</th><th>How long</th></tr></thead>
<tbody>
<tr><td>Your bag</td><td>Remembers the items in your bag and any promo code as you move between pages</td><td>Until you empty your bag or clear your browser data</td></tr>
<tr><td>Product information</td><td>Keeps a copy of current prices and products so pages load quickly</td><td>Refreshed on each visit</td></tr>
<tr><td>Staff sign-in</td><td>Keeps our staff signed in to the admin area (only for people who sign in there)</td><td>Until they sign out</td></tr>
</tbody></table>
<p>These are strictly necessary for the services you ask for, so the law doesn’t require us to ask your permission for them. If we ever add analytics or advertising cookies, we’ll ask for your consent first.</p>

<h2>Other websites’ content</h2>
<p>Our pages load fonts and 3D viewing software from other providers (Google Fonts and jsDelivr). When they do, your browser connects to them and they receive your IP address, as with any website. They don’t set cookies through our site.</p>

<h2>Managing storage</h2>
<p>You can clear what’s stored at any time in your browser’s settings. If you do, your bag will be emptied.</p>

<h2>Contact us</h2>
{CONTACT}
''')

# ---------------------------------------------------------------- footer for every page
def footer_bot(prefix):
    return (f'<div class="fbot"><span>© 2026 {biz("legal_name", "FurnitureKraze")}'
            f'<span data-biz-if="company_no" hidden> · Company no. {biz("company_no")}</span>'
            f'<span data-biz-if="vat_no" hidden> · VAT {biz("vat_no")}</span></span>'
            f'<span class="flegal"><a href="{prefix}delivery-returns.html">Delivery &amp; returns</a><a href="{prefix}terms.html">Terms</a>'
            f'<a href="{prefix}privacy.html">Privacy</a><a href="{prefix}cookies.html">Cookies</a></span></div>')

FBOT = re.compile(r'<div class="fbot">.*?</div>(?=\s*</div>\s*</footer>)', re.S)

def all_pages():
    for f in sorted(SITE.glob('*.html')):
        yield f, ''
    for f in sorted((SITE / 'products').glob('*.html')):
        yield f, '../'


def main():
    tpl = (SITE / 'help.html').read_text(encoding='utf8')
    head, rest = tpl.split('<main id="top">', 1)
    tail = rest.split('</main>', 1)[1]
    for name, P in PAGES.items():
        html = head.replace('<title>Help &amp; Delivery | FurnitureKraze</title>', f'<title>{P["title"]} | FurnitureKraze</title>')
        html = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{P["desc"]}">', html)
        html = html.replace('<body data-page="help">', '<body data-page="legal">')
        html = html.replace('<a href="help.html" aria-current="page">Help</a>', '<a href="help.html">Help</a>')
        crumb = (f'<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span class="sep">/</span>'
                 f'<a href="help.html">Help</a><span class="sep">/</span><span aria-current="page">{P["title"]}</span></nav>')
        main_html = (f'<main id="top">\n<section class="page-head"><div class="wrap">{crumb}\n'
                     f'  <h1 class="split" data-split>{P["h1"]}</h1><p class="ph-lede" data-reveal>{P["lede"]}</p></div></section>\n'
                     f'<section class="sec legal-sec"><div class="wrap legal">\n{P["body"].strip()}\n'
                     f'<p class="legal-upd">Last updated {UPDATED}.</p>\n</div></section>\n</main>')
        (SITE / name).write_text(html + main_html + tail, encoding='utf8')
        print('wrote', name)

    n = 0
    for f, prefix in all_pages():
        s = f.read_text(encoding='utf8')
        t = FBOT.sub(lambda m: footer_bot(prefix), s, count=1)
        if t != s:
            f.write_text(t, encoding='utf8'); n += 1
    print('footers updated:', n)


if __name__ == '__main__':
    main()
