-- Full admin control: products (incl. new ones), promo codes, announcements, reviews, swatch requests, media storage

-- ---------- products ----------
-- null in images / attributes / model_url / price_max means "use the built-in catalogue value"
alter table public.products
  add column if not exists price_max  numeric(10,2),
  add column if not exists attributes jsonb,
  add column if not exists model_url  text,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists sort_order integer not null default 0;
alter table public.products alter column images drop default;
update public.products set images = null;          -- seeded copies were only for reference
alter table public.products add constraint products_type_check
  check (type in ('divan','ottoman','upholstered','ambassador','wingback','sleigh','mattress','box','pet','headboard','protector','pillow'));
alter table public.products add constraint products_slug_format check (slug ~ '^[a-z0-9_]+(-[a-z0-9_]+)*$');
create sequence if not exists public.products_custom_id_seq start 900001;
alter table public.products alter column id set default nextval('public.products_custom_id_seq');

drop policy if exists "Admins read all products" on public.products;
drop policy if exists "Admins update products" on public.products;
create policy "Admins read all products" on public.products for select to authenticated using ((select public.is_admin()));
create policy "Admins insert products"   on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "Admins update products"   on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete products"   on public.products for delete to authenticated using ((select public.is_admin()));
grant usage on sequence public.products_custom_id_seq to authenticated;

-- ---------- site settings ----------
create table public.site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz default now()
);
alter table public.site_settings enable row level security;
create policy "Public reads settings"   on public.site_settings for select to anon, authenticated using (true);
create policy "Admins write settings"   on public.site_settings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.site_settings (key, value) values
  ('announcements', '["Black Friday, up to 15% off beds","Free UK doorstep delivery","Handmade in the UK, made to order","3-year warranty on every frame","Up to 6 free fabric swatches","Pay later with Klarna","Old bed recycling available"]');

-- ---------- promo codes ----------
create table public.promo_codes (
  code       text primary key check (code ~ '^[A-Z0-9_-]{3,30}$'),
  percent    integer not null check (percent between 1 and 90),
  active     boolean not null default true,
  expires_at timestamptz,
  note       text,
  created_at timestamptz default now()
);
alter table public.promo_codes enable row level security;
create policy "Admins manage promo codes" on public.promo_codes for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.promo_codes (code, percent, note) values ('SUMMER15', 15, 'Original site code'), ('BLACKFRIDAY', 15, 'Black Friday');

-- customers check one code at a time; the list itself stays private
create or replace function public.check_promo(p_code text) returns integer
language sql stable security definer set search_path = '' as $$
  select percent from public.promo_codes
  where code = upper(trim(p_code)) and active and (expires_at is null or expires_at > now())
$$;
grant execute on function public.check_promo(text) to anon, authenticated;

-- ---------- reviews ----------
create table public.reviews (
  id         bigint generated always as identity primary key,
  quote      text not null check (length(quote) <= 600),
  name       text not null check (length(name) <= 80),
  detail     text check (length(detail) <= 120),       -- product / fabric line
  active     boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz default now()
);
alter table public.reviews enable row level security;
create policy "Public reads live reviews" on public.reviews for select to anon, authenticated using (active);
create policy "Admins manage reviews"     on public.reviews for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
-- the mockup's sample quotes, kept switched off so nothing fake shows publicly
insert into public.reviews (quote, name, detail, active, sort_order) values
  ('The ottoman has swallowed every spare duvet we own and the velvet looks even better than the photos.','Sarah T.','Athens Ottoman Bed · Plush Steel',false,1),
  ('Being able to spin the bed and see it in our room on my phone made the decision so easy.','James R.','Wingback Bed · Teddy Cream',false,2),
  ('Arrived on the day promised, assembled in minutes, and the mattress is the best sleep I have had in years.','Priya K.','Luma 3000 Pocket Mattress',false,3);

-- ---------- swatch requests ----------
create table public.swatch_requests (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(name) <= 200),
  email        text not null check (length(email) <= 254),
  address      text not null check (length(address) <= 1000),
  postcode     text not null check (length(postcode) <= 12),
  product_slug text check (length(product_slug) <= 200),
  product_name text check (length(product_name) <= 200),
  fabrics      text[] not null check (cardinality(fabrics) between 1 and 6),
  status       text not null default 'new' check (status in ('new','sent','cancelled')),
  created_at   timestamptz default now()
);
alter table public.swatch_requests enable row level security;
create policy "Anyone can request swatches" on public.swatch_requests for insert to anon, authenticated with check (status = 'new');
create policy "Admins manage swatch requests" on public.swatch_requests for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- one call for the storefront ----------
create or replace function public.storefront() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'products', coalesce((select jsonb_agg(jsonb_build_object(
        'i', id, 's', slug, 'n', name, 't', type, 'c', category, 'p', price, 'r', regular_price, 'hi', price_max,
        'd', description, 'im', images, 'a', attributes, 'g', model_url, 'o', sort_order, 'new', id >= 900000)
        order by sort_order desc, id desc)
      from public.products where active and not is_deleted), '[]'::jsonb),
    'hidden', coalesce((select jsonb_agg(id) from public.products where not active or is_deleted), '[]'::jsonb),
    'settings', coalesce((select jsonb_object_agg(key, value) from public.site_settings), '{}'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_array(quote, name, coalesce(detail,'')) order by sort_order, id)
      from public.reviews where active), '[]'::jsonb)
  )
$$;
grant execute on function public.storefront() to anon, authenticated;

-- ---------- media storage (product photos + 3D models) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
        array['image/jpeg','image/png','image/webp','image/avif','model/gltf-binary','application/octet-stream'])
on conflict (id) do nothing;
create policy "Admins upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "Admins update media" on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "Admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
