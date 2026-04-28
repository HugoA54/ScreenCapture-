-- ScreenCapture Pro — initial schema
-- Tables: profiles, folders, screenshots, tags, screenshot_tags, share_links
-- Enums:  plan_type
-- Triggers: handle_new_user, set_updated_at

-- ─── Schema, search path & extensions ────────────────────────────────────
-- Self-sufficient: works on a fresh Supabase project AND after a partial wipe.
create schema if not exists public;
create schema if not exists extensions;

grant usage on schema public to anon, authenticated, service_role;
grant all   on schema public to postgres, service_role;

set search_path = public, extensions;

create extension if not exists "pgcrypto" with schema extensions;
create extension if not exists "citext"   with schema extensions;
create extension if not exists "pg_trgm"  with schema extensions;

-- ─── Enums ────────────────────────────────────────────────────────────────
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'plan_type' and n.nspname = 'public'
  ) then
    create type public.plan_type as enum ('free', 'pro');
  end if;
end$$;

-- ─── profiles ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email extensions.citext not null unique,
  display_name text,
  avatar_url text,
  plan public.plan_type not null default 'free',
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  capture_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public user profile, mirrors auth.users with billing + plan state.';

-- ─── folders ──────────────────────────────────────────────────────────────
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text not null default '#A3E635',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists folders_user_idx on public.folders (user_id, created_at desc);

-- ─── tags ─────────────────────────────────────────────────────────────────
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name extensions.citext not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists tags_user_idx on public.tags (user_id, name);

-- ─── screenshots ──────────────────────────────────────────────────────────
create table if not exists public.screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  folder_id uuid references public.folders (id) on delete set null,
  title text not null default 'Untitled' check (char_length(title) <= 200),
  note text,
  storage_path text not null,
  thumbnail_path text,
  source_url text,
  source_title text,
  width int,
  height int,
  size_bytes int,
  mime_type text not null default 'image/jpeg',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists screenshots_user_created_idx
  on public.screenshots (user_id, created_at desc);
create index if not exists screenshots_user_folder_idx
  on public.screenshots (user_id, folder_id);
create index if not exists screenshots_title_trgm_idx
  on public.screenshots using gin (title extensions.gin_trgm_ops);

-- ─── screenshot_tags (join) ───────────────────────────────────────────────
create table if not exists public.screenshot_tags (
  screenshot_id uuid not null references public.screenshots (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (screenshot_id, tag_id)
);

create index if not exists screenshot_tags_tag_idx
  on public.screenshot_tags (tag_id);

-- ─── share_links ──────────────────────────────────────────────────────────
create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  screenshot_id uuid not null references public.screenshots (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(18), 'base64'),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists share_links_token_idx on public.share_links (token);

-- ─── Trigger: handle_new_user ─────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, '')::extensions.citext,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Trigger: set_updated_at ──────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t record;
begin
  for t in
    select unnest(array['profiles', 'folders', 'screenshots']) as tbl
  loop
    execute format(
      'drop trigger if exists trg_%1$s_updated_at on public.%1$s;
       create trigger trg_%1$s_updated_at before update on public.%1$s
       for each row execute function public.set_updated_at();',
      t.tbl
    );
  end loop;
end$$;

-- ─── Helper: increment_capture_count (used by web/edge) ───────────────────
create or replace function public.increment_capture_count(p_user_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
     set capture_count = capture_count + 1
   where id = p_user_id;
$$;

revoke all on function public.increment_capture_count(uuid) from public;
grant execute on function public.increment_capture_count(uuid) to authenticated;
