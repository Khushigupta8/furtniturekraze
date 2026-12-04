# FurnitureKraze

Static storefront for FurnitureKraze (beds, mattresses, storage), with 3D/AR product views.

| | |
|---|---|
| Live site | https://furniturekraze.vercel.app |
| Hosting | Vercel project `furniturekraze`, root directory `site/`, auto-deploys on every push to `main` |
| Database | Supabase project `furniturekraze` (ref `ctjyzqxsdtmnydxbfqqr`, London) |

## Layout

- `site/` is what gets deployed: plain HTML/CSS/JS, no build step on Vercel. Treat it as the source of truth.
- `site/assets/fk-ui.js` holds shared UI, including the Supabase calls (newsletter + checkout).
- `supabase/` has the schema migrations and `seed.sql` (117 products from `fk-data.js`).
- `build/` has the original generator scripts (`build_site.py` and the patch scripts). They expect the
  downloaded image/model caches, which are not in git. Newer edits were made directly in `site/`, so a
  full regenerate would need those changes carried over.
- `mockup.html` is the older single-file version, kept for reference.

## Run locally

Double-click `site/START-SITE.bat` (3D models will not load over `file://`).

## Admin panel

https://furniturekraze.vercel.app/admin/ (login details are in the git-ignored `.env.local`).

| Tab | What it controls |
|---|---|
| Orders | Order requests from the bag: status, notes, CSV export |
| Products | Add, edit, hide or archive products; bulk CSV import and export; photos (uploaded to Supabase Storage), sizes, prices, sale prices, 3D models (.glb) |
| Swatches | Free fabric swatch requests from product pages |
| Promo codes | Codes customers type in the bag (checked privately by `check_promo()`) |
| Reviews | Home page reviews; the section hides when none are live |
| Subscribers | Newsletter sign-ups, CSV export |
| Settings | Announcement bar messages, admin password |

## How live data reaches the shop

1. Every page loads `assets/fk-data.js` (the built-in catalogue the pages were generated from), then `assets/fk-live.js`.
2. `fk-live.js` fetches `/api/storefront` (a Vercel function, edge-cached 15s) which calls the Supabase `storefront()` function,
   merges it into the catalogue (prices, names, photos, hidden items, new products), updates the product page,
   then starts `fk-engine.js` and `fk-ui.js`. If the API is unreachable it uses the last saved copy, then the built-in catalogue.
3. Products added in the admin have no generated page; they use `products/item.html?s=<slug>`.
4. In `products`, the `images`, `attributes`, `model_url` and `price_max` columns are null when the built-in value is used.

## Supabase

Project `furniturekraze` (ref `ctjyzqxsdtmnydxbfqqr`, London). Tables: products, orders, newsletter_subscribers,
swatch_requests, promo_codes, reviews, site_settings, admins. Row level security: the public can only submit forms and read
live content; everything else needs a user listed in `admins`. Storage bucket `media` holds uploaded photos and models.

Schema changes: add a file to `supabase/migrations/`, then `supabase db push --remote` (needs `SUPABASE_DB_PASSWORD`).

## Sitemap

`/sitemap.xml` is served by `site/api/sitemap.js` from the page list in `site/api/_sitemap-pages.json`. It leaves out
products hidden or archived in the admin and adds products created there. `site/robots.txt` points to it and blocks
`/admin/` and `/api/`. After adding or removing a page, run `node build/make-sitemap.js`. When the custom domain is
live, change the `Sitemap:` line in `robots.txt` (the sitemap itself uses whatever domain it is requested on).

## Before every deploy

Run `node build/version-assets.js`. It stamps each page's CSS/JS links with a content hash (`fk.css?v=…`) so visitors' browsers
load the new files straight away instead of a cached copy (assets are cached for an hour).
