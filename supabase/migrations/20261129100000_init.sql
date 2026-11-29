-- FurnitureKraze core schema

-- Products (mirror of the storefront catalogue; site still reads fk-data.js for now)
create table public.products (
  id            bigint primary key,            -- WooCommerce product id on bargainbedstore.com
  slug          text unique not null,
  name          text not null,
  type          text,
  category      text,
  price         numeric(10,2),
  regular_price numeric(10,2),
  description   text,
  images        text[] default '{}',
  has_3d_model  boolean default false,
  active        boolean default true,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- Newsletter sign-ups from the footer form
create table public.newsletter_subscribers (
  id         bigint generated always as identity primary key,
  email      text not null,
  source     text,                              -- page path the form was on
  created_at timestamptz default now(),
  constraint newsletter_email_format check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254)
);
create unique index newsletter_email_unique on public.newsletter_subscribers (lower(email));

-- Order requests (checkout, until a payment provider is connected)
create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  customer_name  text not null check (length(customer_name) <= 200),
  email          text not null check (length(email) <= 254),
  phone          text check (length(phone) <= 40),
  address        text check (length(address) <= 1000),
  postcode       text check (length(postcode) <= 12),
  items          jsonb not null,                -- bag lines: product id, name, options, qty, price
  promo_code     text,
  subtotal       numeric(10,2),
  discount       numeric(10,2) default 0,
  total          numeric(10,2),
  status         text not null default 'new' check (status in ('new','contacted','confirmed','paid','dispatched','delivered','cancelled')),
  notes          text,
  created_at     timestamptz default now()
);

-- Row level security: public can read products and submit forms, nothing else
alter table public.products enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.orders enable row level security;

create policy "Public can read active products" on public.products
  for select to anon, authenticated using (active);

create policy "Anyone can subscribe" on public.newsletter_subscribers
  for insert to anon, authenticated with check (true);

create policy "Anyone can place an order request" on public.orders
  for insert to anon, authenticated with check (status = 'new');

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
