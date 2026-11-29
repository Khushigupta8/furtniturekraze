-- Admin access: only users listed in public.admins can read/manage customer data

create table public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table public.admins enable row level security;
-- no policies on admins: invisible to the API, managed via SQL only

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy "Admins read orders"   on public.orders for select to authenticated using ((select public.is_admin()));
create policy "Admins update orders" on public.orders for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete orders" on public.orders for delete to authenticated using ((select public.is_admin()));

create policy "Admins read subscribers"   on public.newsletter_subscribers for select to authenticated using ((select public.is_admin()));
create policy "Admins delete subscribers" on public.newsletter_subscribers for delete to authenticated using ((select public.is_admin()));

create policy "Admins read all products"  on public.products for select to authenticated using ((select public.is_admin()));
create policy "Admins update products"    on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
