/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This script builds the complete IMR database inside the Supabase
 * Postgres instance and can be re-run safely at any time. Its input is an empty
 * or partially configured "public" schema plus the built-in "auth.users" table
 * that Supabase Auth maintains. It processes that input by creating the
 * "profiles" and "movies" tables with integrity constraints, a trigger that gives
 * every new auth user a profile with the default "user" role, helper functions
 * for role checks and catalog restoration, and Row Level Security policies. The
 * output is a database where anyone may read movies but only accounts whose
 * profile role is "admin" can insert, update, or delete them.
 */

-- ===========================================================================
-- 1. Tables
-- ===========================================================================

-- One profile row per auth user. The role column drives every permission check.
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  role       text not null default 'user',
  created_at timestamptz not null default now()
);

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('admin', 'user'));

-- The movie catalog. tmdb_id lets the seed script upsert without duplicates.
create table if not exists public.movies (
  id           uuid primary key default gen_random_uuid(),
  tmdb_id      integer unique,
  title        text not null,
  actors       text[] not null default '{}',
  release_year integer not null,
  franchise    text not null default 'Marvel',
  poster_url   text,
  synopsis     text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Database-level validation mirrors the Zod schema so bad data can never land,
-- even if a request bypasses the web application entirely.
alter table public.movies drop constraint if exists movies_title_check;
alter table public.movies
  add constraint movies_title_check
  check (char_length(btrim(title)) between 1 and 150);

alter table public.movies drop constraint if exists movies_release_year_check;
alter table public.movies
  add constraint movies_release_year_check
  check (release_year between 1944 and 2030);

alter table public.movies drop constraint if exists movies_actors_check;
alter table public.movies
  add constraint movies_actors_check
  check (cardinality(actors) between 1 and 30);

alter table public.movies drop constraint if exists movies_franchise_check;
alter table public.movies
  add constraint movies_franchise_check
  check (char_length(btrim(franchise)) between 1 and 60);

alter table public.movies drop constraint if exists movies_poster_url_check;
alter table public.movies
  add constraint movies_poster_url_check
  check (poster_url is null or poster_url ~* '^https?://');

alter table public.movies drop constraint if exists movies_synopsis_check;
alter table public.movies
  add constraint movies_synopsis_check
  check (char_length(synopsis) <= 2000);

create index if not exists movies_release_year_idx on public.movies (release_year);
create index if not exists movies_franchise_idx on public.movies (franchise);

-- ===========================================================================
-- 2. Helper functions
-- ===========================================================================

-- Private schema for helpers that RLS policies need but that should never be
-- callable as an RPC endpoint through the public Data API.
create schema if not exists private;
grant usage on schema private to authenticated;

-- Returns true when the signed-in user has the admin role. SECURITY DEFINER lets
-- the check read profiles without recursing through the profiles RLS policies.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- Creates a profile for every new auth user. The role is always 'user' here so
-- nobody can self-promote by sending a role in their sign-up metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, coalesce(new.email, ''), 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Keeps updated_at accurate on every movie edit.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Replaces the whole catalog with a JSON snapshot in one transaction. It runs
-- as the caller (SECURITY INVOKER) so RLS still applies, and it also checks the
-- admin role explicitly so a non-admin call fails with a clear message.
create or replace function public.restore_movie_catalog(payload jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  inserted_count integer;
begin
  if not private.is_admin() then
    raise exception 'Only administrators can restore the catalog'
      using errcode = '42501';
  end if;

  if jsonb_typeof(payload) <> 'array' or jsonb_array_length(payload) = 0 then
    raise exception 'Restore payload must be a non-empty JSON array'
      using errcode = '22023';
  end if;

  delete from public.movies where true;

  insert into public.movies
    (tmdb_id, title, actors, release_year, franchise, poster_url, synopsis)
  select
    (item ->> 'tmdb_id')::integer,
    item ->> 'title',
    array(select jsonb_array_elements_text(item -> 'actors')),
    (item ->> 'release_year')::integer,
    item ->> 'franchise',
    nullif(item ->> 'poster_url', ''),
    coalesce(item ->> 'synopsis', '')
  from jsonb_array_elements(payload) as item;

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

-- ===========================================================================
-- 3. Triggers
-- ===========================================================================

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists movies_touch_updated_at on public.movies;
create trigger movies_touch_updated_at
  before update on public.movies
  for each row execute function public.touch_updated_at();

-- ===========================================================================
-- 4. Row Level Security
-- ===========================================================================

alter table public.profiles enable row level security;
alter table public.movies enable row level security;

-- Profiles: a user may read only their own row. There are deliberately no
-- insert, update, or delete policies, so roles can only change server-side.
drop policy if exists "Profiles are readable by their owner" on public.profiles;
create policy "Profiles are readable by their owner"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Movies: the catalog is public to guests and signed-in users alike.
drop policy if exists "Movies are publicly readable" on public.movies;
create policy "Movies are publicly readable"
  on public.movies for select
  to anon, authenticated
  using (true);

-- Movies: only admins can write.
drop policy if exists "Admins can insert movies" on public.movies;
create policy "Admins can insert movies"
  on public.movies for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins can update movies" on public.movies;
create policy "Admins can update movies"
  on public.movies for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins can delete movies" on public.movies;
create policy "Admins can delete movies"
  on public.movies for delete
  to authenticated
  using ((select private.is_admin()));

-- ===========================================================================
-- 5. Grants for the Supabase Data API roles
-- ===========================================================================

grant usage on schema public to anon, authenticated;
grant select on public.movies to anon, authenticated;
grant insert, update, delete on public.movies to authenticated;
grant select on public.profiles to authenticated;
revoke insert, update, delete on public.profiles from anon, authenticated;

-- The service role (used only by scripts/seed-marvel.ts) bypasses RLS but still
-- needs table privileges on projects that do not grant them automatically.
grant all on public.profiles to service_role;
grant all on public.movies to service_role;

revoke execute on function public.restore_movie_catalog(jsonb) from public, anon;
grant execute on function public.restore_movie_catalog(jsonb) to authenticated;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Remove the older public helper if an earlier version of this script created it.
drop function if exists public.is_admin();

-- ===========================================================================
-- 6. Backfill profiles for any auth users created before this script ran
-- ===========================================================================

insert into public.profiles (id, email, role)
select u.id, coalesce(u.email, ''), 'user'
from auth.users as u
on conflict (id) do nothing;
