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

## Supabase

Tables (all with row level security):

- `products` – public read. Mirror of the catalogue; the site still reads `fk-data.js`.
- `newsletter_subscribers` – public insert only (footer form).
- `orders` – public insert only (checkout "order request" form). Payment is taken by phone for now.

Browse sign-ups and orders in the dashboard Table Editor:
https://supabase.com/dashboard/project/ctjyzqxsdtmnydxbfqqr/editor

Schema changes: add a file to `supabase/migrations/`, then
`supabase db push --remote` (needs `SUPABASE_DB_PASSWORD` from `.env.local`).
