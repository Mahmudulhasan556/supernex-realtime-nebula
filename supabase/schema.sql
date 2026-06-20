-- SUPERNEX realtime production database
-- Run this complete file once in Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Customer',
  email text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  discord_username text not null default '',
  discord_server_name text not null default '',
  discord_server_id text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  email text not null,
  discord_username text not null default '',
  discord_server_name text not null default '',
  discord_server_id text not null default '',
  product_id text not null,
  product_name text not null,
  plan_id text not null,
  plan_label text not null,
  months integer not null default 1 check (months > 0),
  license_price numeric(12,2) not null default 0,
  custom_branding boolean not null default false,
  branding_price numeric(12,2) not null default 0,
  brand_name text not null default '',
  total numeric(12,2) not null check (total >= 0),
  payment_method text not null,
  payment_account text not null default '',
  sender_account text not null,
  transaction_id text not null,
  status text not null default 'Pending' check (status in ('Pending','Payment Review','Processing','Active','Rejected','Expired')),
  activated_at timestamptz,
  expiry_at timestamptz,
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_transaction_id_idx on public.orders(transaction_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(coalesce(new.email,''), '@', 1), 'Customer'),
    coalesce(new.email,'')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of email on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, name, email)
select id, coalesce(nullif(raw_user_meta_data->>'name',''), split_part(coalesce(email,''),'@',1),'Customer'), coalesce(email,'')
from auth.users
on conflict (id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.orders enable row level security;

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_self_or_admin" on public.profiles;
create policy "profiles_update_self_or_admin" on public.profiles
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "orders_insert_own" on public.orders;
create policy "orders_insert_own" on public.orders
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin" on public.orders
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "orders_delete_admin" on public.orders;
create policy "orders_delete_admin" on public.orders
for delete to authenticated
using (public.is_admin());

-- Customers may edit only profile fields, never the role column.
revoke update on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (name, discord_username, discord_server_name, discord_server_id, updated_at) on public.profiles to authenticated;
grant select, insert, update, delete on public.orders to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;

-- AFTER registering your own account, promote it once by replacing the email:
-- update public.profiles p
-- set role = 'admin', updated_at = now()
-- from auth.users u
-- where p.id = u.id and lower(u.email) = lower('YOUR_ADMIN_EMAIL@gmail.com');
