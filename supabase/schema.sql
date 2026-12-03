-- FieldOps: execute in a NEW, isolated Supabase project (SQL Editor).
-- No production data or other Westforge projects should be affected.
-- Supabase Auth handles user credentials; never store passwords in application tables.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Team member' check (char_length(display_name) between 1 and 100),
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 10 and 2000),
  city text not null check (char_length(city) between 2 and 80),
  category text not null default 'General' check (category in ('General', 'HVAC', 'Electrical', 'Plumbing', 'Exterior', 'Safety')),
  priority text not null default 'Normal' check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  status text not null default 'Open' check (status in ('Open', 'In progress', 'Resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists requests_owner_created on public.requests(owner_id, created_at desc);
create index if not exists requests_created on public.requests(created_at desc);

-- Internal authorization helpers are NOT in the public Data API schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function private.create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 100), ''), 'Team member'), 'user');
  return new;
end;
$$;
revoke all on function private.create_profile() from public, anon, authenticated;

drop trigger if exists auth_user_created_fieldops on auth.users;
create trigger auth_user_created_fieldops after insert on auth.users
for each row execute function private.create_profile();

-- Backfill existing accounts (use a NEW project to avoid unrelated users).
insert into public.profiles (id, display_name, role)
select id, coalesce(nullif(left(raw_user_meta_data ->> 'display_name', 100), ''), 'Team member'), 'user'
from auth.users on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.requests enable row level security;

-- Explicit Data API grants plus restrictive RLS: authenticated users only.
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.requests from anon, authenticated;
grant select on table public.profiles to authenticated;
grant select, insert, update on table public.requests to authenticated;

drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "requests_read_own_or_admin" on public.requests;
create policy "requests_read_own_or_admin" on public.requests
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "requests_insert_own_open" on public.requests;
create policy "requests_insert_own_open" on public.requests
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'Open');

-- Only admins may edit requests, and cannot change ownership.
-- A separate immutable-ownership trigger protects owner_id for every UPDATE.
create or replace function private.preserve_request_owner()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Request owner cannot be changed';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function private.preserve_request_owner() from public, anon, authenticated;
drop trigger if exists protect_request_owner on public.requests;
create trigger protect_request_owner before update on public.requests
  for each row execute function private.preserve_request_owner();

drop policy if exists "requests_admin_update" on public.requests;
create policy "requests_admin_update" on public.requests
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Do not implement any self-service admin role upgrades.
-- To promote a dedicated demo admin, find their UUID in Authentication > Users
-- and run the exact statement below manually in SQL Editor after signup:
-- update public.profiles set role='admin' where id='ADMIN_AUTH_USER_UUID';
