-- Email alerts for new order and swatch requests (sent by site/api/notify.js)
-- notified_at: set once the alert went out, so each request is emailed at most once
alter table public.orders          add column if not exists notified_at timestamptz;
alter table public.swatch_requests add column if not exists notified_at timestamptz;

-- Settings only admins (and the server) may read, e.g. the address order alerts go to.
-- Public settings (announcement bar, business details) stay in site_settings.
create table if not exists public.admin_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz default now()
);
alter table public.admin_settings enable row level security;
drop policy if exists "Admins manage admin settings" on public.admin_settings;
create policy "Admins manage admin settings" on public.admin_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
