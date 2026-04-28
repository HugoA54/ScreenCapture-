-- Row Level Security: every user only sees their own data.
-- Public access is granted exclusively via signed share_links (token-based).

-- ─── Grants ───────────────────────────────────────────────────────────────
-- The Supabase Dashboard auto-grants tables to anon/authenticated, but tables
-- created via the SQL Editor (or via raw migrations) don't get these grants.
-- RLS still gates the rows; these GRANTs only allow the role to *try*.
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.folders,
  public.tags,
  public.screenshots,
  public.screenshot_tags,
  public.share_links
to authenticated;

-- service_role bypasses RLS but still needs explicit table grants when tables
-- are created via raw SQL (e.g. the SQL Editor) instead of the Dashboard UI.
grant all on
  public.profiles,
  public.folders,
  public.tags,
  public.screenshots,
  public.screenshot_tags,
  public.share_links
to service_role;

-- anon needs SELECT on share_links so /share/[token] (public page) can resolve.
grant select on public.share_links to anon;

-- ─── Enable RLS ───────────────────────────────────────────────────────────
alter table public.profiles         enable row level security;
alter table public.folders          enable row level security;
alter table public.tags             enable row level security;
alter table public.screenshots      enable row level security;
alter table public.screenshot_tags  enable row level security;
alter table public.share_links      enable row level security;

-- ─── profiles ─────────────────────────────────────────────────────────────
drop policy if exists "profiles: read self" on public.profiles;
create policy "profiles: read self"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: update self" on public.profiles;
create policy "profiles: update self"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- inserts go through the handle_new_user trigger (security definer); no policy needed.

-- ─── folders ──────────────────────────────────────────────────────────────
drop policy if exists "folders: owner all" on public.folders;
create policy "folders: owner all"
  on public.folders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── tags ─────────────────────────────────────────────────────────────────
drop policy if exists "tags: owner all" on public.tags;
create policy "tags: owner all"
  on public.tags for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── screenshots ──────────────────────────────────────────────────────────
drop policy if exists "screenshots: owner all" on public.screenshots;
create policy "screenshots: owner all"
  on public.screenshots for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── screenshot_tags ──────────────────────────────────────────────────────
drop policy if exists "screenshot_tags: owner all" on public.screenshot_tags;
create policy "screenshot_tags: owner all"
  on public.screenshot_tags for all
  using (
    exists (
      select 1 from public.screenshots s
      where s.id = screenshot_id and s.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.screenshots s
      where s.id = screenshot_id and s.user_id = auth.uid()
    )
  );

-- ─── share_links ──────────────────────────────────────────────────────────
drop policy if exists "share_links: owner all" on public.share_links;
create policy "share_links: owner all"
  on public.share_links for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Anyone can read a share link by token (used by /share/[token] public page).
drop policy if exists "share_links: public by token" on public.share_links;
create policy "share_links: public by token"
  on public.share_links for select
  using (true);

-- ─── Storage policies ─────────────────────────────────────────────────────
-- Path convention: <bucket>/<user_id>/<screenshot_id>.<ext>

drop policy if exists "screenshots: owner read"   on storage.objects;
drop policy if exists "screenshots: owner write"  on storage.objects;
drop policy if exists "screenshots: owner update" on storage.objects;
drop policy if exists "screenshots: owner delete" on storage.objects;

create policy "screenshots: owner read"
  on storage.objects for select
  using (
    bucket_id in ('screenshots', 'thumbnails')
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "screenshots: owner write"
  on storage.objects for insert
  with check (
    bucket_id in ('screenshots', 'thumbnails')
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "screenshots: owner update"
  on storage.objects for update
  using (
    bucket_id in ('screenshots', 'thumbnails')
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "screenshots: owner delete"
  on storage.objects for delete
  using (
    bucket_id in ('screenshots', 'thumbnails')
    and auth.uid()::text = (storage.foldername(name))[1]
  );
