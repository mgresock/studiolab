-- ============================================================================
-- StudioLab — visual editor + student submissions
--
-- Run AFTER supabase/schema.sql (depends on profiles, is_admin(), is_member()).
-- Idempotent: safe to re-run.
-- ============================================================================

-- ── Editable pages ──────────────────────────────────────────────────────────

create table if not exists public.pages (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null,
  description text,
  published   boolean not null default false,
  updated_by  uuid references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

/**
 * A block is one editable unit on a page. `content` is jsonb rather than typed
 * columns because each block type has a different shape, and a visual editor
 * needs to add new types without a migration.
 *
 * `position` is a float, not an int: inserting between two blocks becomes
 * (a+b)/2 with no renumbering of every row after it.
 */
create table if not exists public.blocks (
  id        uuid primary key default gen_random_uuid(),
  page_id   uuid not null references public.pages(id) on delete cascade,
  type      text not null check (type in (
              'heading', 'text', 'callout', 'image', 'schedule', 'link_list', 'divider'
            )),
  content   jsonb not null default '{}',
  position  double precision not null default 1000,
  created_at timestamptz not null default now()
);

create index if not exists blocks_page_idx on public.blocks (page_id, position);

-- Revision history. An editor without undo is a liability; every save snapshots
-- the whole page so an admin can roll back a bad edit.
create table if not exists public.page_revisions (
  id         uuid primary key default gen_random_uuid(),
  page_id    uuid not null references public.pages(id) on delete cascade,
  snapshot   jsonb not null,
  edited_by  uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists page_revisions_page_idx on public.page_revisions (page_id, created_at desc);

-- ── Student submissions ─────────────────────────────────────────────────────

do $$ begin
  create type public.submission_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

create table if not exists public.submissions (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 200),
  description  text check (char_length(description) <= 2000),
  course       text,
  kind         text not null default 'other'
                 check (kind in ('essay','zine','poster','comic','video','data','other')),
  storage_path text,                    -- path in the `submissions` storage bucket
  file_name    text,
  file_size    int,
  link_url     text,                    -- alternative to a file upload
  author       uuid not null references public.profiles(id) on delete cascade,
  status       public.submission_status not null default 'pending',
  review_note  text,
  reviewed_by  uuid references public.profiles(id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists submissions_status_idx on public.submissions (status, created_at desc);

-- Stamp the reviewer automatically so the client can't spoof who approved what.
create or replace function public.stamp_submission_review()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end $$;

drop trigger if exists on_submission_reviewed on public.submissions;
create trigger on_submission_reviewed
  before update on public.submissions
  for each row execute function public.stamp_submission_review();

-- ============================================================================
-- Row-level security
-- ============================================================================

alter table public.pages          enable row level security;
alter table public.blocks         enable row level security;
alter table public.page_revisions enable row level security;
alter table public.submissions    enable row level security;

-- Pages: the public sees published pages only. Admins see drafts too.
drop policy if exists pages_read on public.pages;
create policy pages_read on public.pages
  for select using (published or public.is_admin());

drop policy if exists pages_admin_write on public.pages;
create policy pages_admin_write on public.pages
  for all using (public.is_admin()) with check (public.is_admin());

-- Blocks inherit their page's visibility.
drop policy if exists blocks_read on public.blocks;
create policy blocks_read on public.blocks
  for select using (exists (
    select 1 from public.pages p
    where p.id = page_id and (p.published or public.is_admin())
  ));

drop policy if exists blocks_admin_write on public.blocks;
create policy blocks_admin_write on public.blocks
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists revisions_admin on public.page_revisions;
create policy revisions_admin on public.page_revisions
  for all using (public.is_admin()) with check (public.is_admin());

/*
  Submissions — the core moderation rule.

  Read: anyone may read APPROVED submissions. Authors may read their own at any
  status. Admins may read everything. This is what keeps unapproved student work
  off the public site, and it is enforced in Postgres — not by the UI hiding it.
*/
drop policy if exists submissions_read on public.submissions;
create policy submissions_read on public.submissions
  for select using (
    status = 'approved' or author = auth.uid() or public.is_admin()
  );

-- Members submit as themselves, always as `pending`.
drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions
  for insert with check (
    auth.uid() = author and status = 'pending' and public.is_member()
  );

-- An author may edit their own work only while it is still pending.
drop policy if exists submissions_update_own on public.submissions;
create policy submissions_update_own on public.submissions
  for update using (author = auth.uid() and status = 'pending')
  with check (author = auth.uid() and status = 'pending');

-- Only admins change status. Separate policy so the two paths can't be confused.
drop policy if exists submissions_admin_update on public.submissions;
create policy submissions_admin_update on public.submissions
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists submissions_delete on public.submissions;
create policy submissions_delete on public.submissions
  for delete using (author = auth.uid() or public.is_admin());

-- ── Storage bucket for student uploads ──────────────────────────────────────
-- Private: unapproved work must not be reachable by guessing a URL. Files are
-- served through short-lived signed URLs generated server-side.

insert into storage.buckets (id, name, public)
values ('submissions', 'submissions', false)
on conflict (id) do nothing;

drop policy if exists submissions_bucket_insert on storage.objects;
create policy submissions_bucket_insert on storage.objects
  for insert with check (bucket_id = 'submissions' and public.is_member());

-- Read is admin/owner only; the public reaches approved files via signed URLs.
drop policy if exists submissions_bucket_read on storage.objects;
create policy submissions_bucket_read on storage.objects
  for select using (
    bucket_id = 'submissions' and (public.is_admin() or owner = auth.uid())
  );

drop policy if exists submissions_bucket_delete on storage.objects;
create policy submissions_bucket_delete on storage.objects
  for delete using (
    bucket_id = 'submissions' and (public.is_admin() or owner = auth.uid())
  );

-- ── Seed: a starter editable page so the editor has something to open ───────

insert into public.pages (slug, title, description, published)
values (
  'course-schedule',
  'Course Schedule',
  'Weekly schedule, readings, and due dates. Editable by admins.',
  true
)
on conflict (slug) do nothing;

do $$
declare pid uuid;
begin
  select id into pid from public.pages where slug = 'course-schedule';
  if not exists (select 1 from public.blocks where page_id = pid) then
    insert into public.blocks (page_id, type, content, position) values
      (pid, 'heading', '{"text":"Writing Seminar S26","level":2}', 1000),
      (pid, 'text', '{"text":"Meetings Tuesdays and Thursdays, 10:10–11:25, Goldwin Smith 132. Readings are posted the week before."}', 2000),
      (pid, 'schedule', '{"rows":[
         {"week":"1","date":"Jan 21","topic":"What is transmedia knowledge?","readings":"McKenzie, Manifesto ch. 1","due":""},
         {"week":"2","date":"Jan 28","topic":"Participatory-action research","readings":"Kemmis & McTaggart","due":"Reading response 1"},
         {"week":"3","date":"Feb 4","topic":"Critical design","readings":"Brown & Wyatt (read against)","due":""}
       ]}', 3000),
      (pid, 'callout', '{"text":"Submit work through the student portal. An admin reviews every submission before it appears on the site.","tone":"accent"}', 4000);
  end if;
end $$;
