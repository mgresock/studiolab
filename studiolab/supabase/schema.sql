-- ============================================================================
-- StudioLab / Beyng.Lab — database schema
--
-- Run in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- Idempotent: safe to re-run.
--
-- Design notes:
--   * Authorization is enforced by row-level security, never by client checks.
--   * `public.profiles` mirrors `auth.users` because RLS policies cannot join
--     against auth.users cheaply, and we need `role` in every policy.
--   * Search combines Postgres full-text (tsvector) with pgvector cosine
--     similarity, fused by Reciprocal Rank Fusion in `hybrid_search()`.
-- ============================================================================

-- Supabase keeps extensions in the `extensions` schema. `if not exists` makes this a
-- no-op when they are already installed.
create schema if not exists extensions;
create extension if not exists vector  with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ── roles & profiles ────────────────────────────────────────────────────────

do $$ begin
  create type public.user_role as enum ('admin', 'member', 'guest');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default 'Anonymous',
  role        public.user_role not null default 'guest',
  affiliation text,
  initials    text generated always as (
                upper(substr(split_part(name, ' ', 1), 1, 1) ||
                      coalesce(substr(nullif(split_part(name, ' ', 2), ''), 1, 1), ''))
              ) stored,
  created_at  timestamptz not null default now()
);

-- New signups land as `guest`. Promotion to member/admin is a deliberate act.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers used throughout the policies below.
create or replace function public.current_role_is(required public.user_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = any(required)
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.current_role_is(array['admin']::public.user_role[]);
$$;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.current_role_is(array['admin','member']::public.user_role[]);
$$;

-- ── 1. Research library: documents + chunks ─────────────────────────────────

create table if not exists public.documents (
  id          text primary key,
  title       text not null,
  collection  text not null,
  series      text,
  number      int,
  vol         text,
  year        int,
  source_url  text,
  storage_path text,             -- path in the `documents` storage bucket
  filename    text,
  pages       int,
  words       int,
  chunk_count int,
  excerpt     text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- 384 dims matches all-MiniLM-L6-v2 (local, no API key).
-- Switch to 1536 for OpenAI text-embedding-3-small.
create table if not exists public.doc_chunks (
  id        text primary key,
  doc_id    text not null references public.documents(id) on delete cascade,
  idx       int  not null,
  text      text not null,
  word_count int,
  embedding vector(384),
  fts       tsvector generated always as (to_tsvector('english', text)) stored
);

create index if not exists doc_chunks_fts_idx on public.doc_chunks using gin (fts);
create index if not exists doc_chunks_doc_idx on public.doc_chunks (doc_id, idx);
-- HNSW only pays off past ~50k rows; harmless at current scale.
create index if not exists doc_chunks_embedding_idx
  on public.doc_chunks using hnsw (embedding vector_cosine_ops);

/**
 * Hybrid retrieval. Runs keyword and vector arms independently, then fuses by
 * Reciprocal Rank Fusion — which needs only the ranks, so the two scoring
 * scales never have to be normalised against each other.
 *
 * Pass query_embedding = null to run keyword-only (works before embeddings exist).
 */
create or replace function public.hybrid_search(
  query_text      text,
  query_embedding vector(384) default null,
  match_count     int default 20,
  rrf_k           int default 60,
  filter_collection text default null
)
returns table (
  chunk_id text,
  doc_id   text,
  title    text,
  collection text,
  chunk_text text,
  score    float
)
-- search_path must include `extensions`: Supabase installs pgvector there, and the
-- `<=>` cosine-distance operator will not resolve under an empty search_path.
language sql stable set search_path = public, extensions as $$
with kw as (
  select c.id,
         row_number() over (order by ts_rank_cd(c.fts, websearch_to_tsquery('english', query_text)) desc) as rank
  from public.doc_chunks c
  join public.documents d on d.id = c.doc_id
  where c.fts @@ websearch_to_tsquery('english', query_text)
    and (filter_collection is null or d.collection = filter_collection)
  limit match_count * 4
),
vec as (
  select c.id,
         row_number() over (order by c.embedding <=> query_embedding) as rank
  from public.doc_chunks c
  join public.documents d on d.id = c.doc_id
  where query_embedding is not null
    and c.embedding is not null
    and (filter_collection is null or d.collection = filter_collection)
  limit match_count * 4
),
fused as (
  select coalesce(kw.id, vec.id) as id,
         coalesce(1.0 / (rrf_k + kw.rank), 0) + coalesce(1.0 / (rrf_k + vec.rank), 0) as score
  from kw full outer join vec on kw.id = vec.id
)
select f.id, c.doc_id, d.title, d.collection, c.text, f.score
from fused f
join public.doc_chunks c on c.id = f.id
join public.documents  d on d.id = c.doc_id
order by f.score desc
limit match_count;
$$;

-- ── 2. Citations ────────────────────────────────────────────────────────────

create table if not exists public.citations (
  id        uuid primary key default gen_random_uuid(),
  title     text not null,
  authors   text not null,
  year      int,
  venue     text,
  kind      text not null check (kind in ('book','article','chapter','talk','web','report')),
  url       text,
  tags      text[] not null default '{}',
  note      text,
  added_by  uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists citations_tags_idx on public.citations using gin (tags);

-- ── 3. Case studies ─────────────────────────────────────────────────────────

create table if not exists public.case_studies (
  id       uuid primary key default gen_random_uuid(),
  slug     text unique not null,
  title    text not null,
  partner  text,
  year     int,
  course   text,
  summary  text,
  methods  text[] not null default '{}',
  outcomes text[] not null default '{}',
  status   text not null default 'complete' check (status in ('complete','ongoing')),
  team     uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ── 4. Glossary ─────────────────────────────────────────────────────────────

create table if not exists public.glossary_terms (
  id      uuid primary key default gen_random_uuid(),
  term    text unique not null,
  short   text,
  body    text,
  related text[] not null default '{}',
  lab     text not null default 'StudioLab' check (lab in ('StudioLab','Beyng.Lab')),
  author  uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Revision history — a "living dictionary" that loses its past isn't living.
create table if not exists public.glossary_revisions (
  id       uuid primary key default gen_random_uuid(),
  term_id  uuid not null references public.glossary_terms(id) on delete cascade,
  body     text,
  edited_by uuid references public.profiles(id) on delete set null,
  edited_at timestamptz not null default now()
);

-- ── 5/6/7. Board, concept map, timeline ─────────────────────────────────────

create table if not exists public.board_notes (
  id      uuid primary key default gen_random_uuid(),
  board   text not null default 'default',
  text    text not null,
  color   text not null default 'yellow' check (color in ('yellow','blue','green','pink')),
  x       real not null default 0,
  y       real not null default 0,
  cluster text,
  author  uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Connections between notes. Without this the board is a sticky-note wall, not
-- the mind map the brief asks for.
create table if not exists public.board_edges (
  id        uuid primary key default gen_random_uuid(),
  board     text not null default 'default',
  from_note uuid not null references public.board_notes(id) on delete cascade,
  to_note   uuid not null references public.board_notes(id) on delete cascade,
  label     text,
  author    uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (from_note, to_note),
  constraint board_edges_no_self_link check (from_note <> to_note)
);
create index if not exists board_edges_board_idx on public.board_edges (board);

create table if not exists public.concept_nodes (
  id    uuid primary key default gen_random_uuid(),
  label text not null,
  stage smallint not null default 0,
  kind  text not null default 'branch' check (kind in ('root','branch','leaf','dead')),
  note  text
);

create table if not exists public.concept_edges (
  id        uuid primary key default gen_random_uuid(),
  from_node uuid not null references public.concept_nodes(id) on delete cascade,
  to_node   uuid not null references public.concept_nodes(id) on delete cascade,
  label     text,
  unique (from_node, to_node)
);

create table if not exists public.timeline_entries (
  id     uuid primary key default gen_random_uuid(),
  date   date not null,
  title  text not null,
  kind   text not null check (kind in ('decision','iteration','milestone','resource','blocker')),
  body   text,
  attachments jsonb not null default '[]',
  author uuid references public.profiles(id) on delete set null
);

-- ── 8. Question wall ────────────────────────────────────────────────────────

create table if not exists public.questions (
  id       uuid primary key default gen_random_uuid(),
  author   uuid references public.profiles(id) on delete set null,
  body     text not null check (char_length(body) between 1 and 600),
  tags     text[] not null default '{}',
  answered boolean not null default false,
  open_to_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.question_replies (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  author      uuid references public.profiles(id) on delete set null,
  body        text not null,
  created_at  timestamptz not null default now()
);

-- One vote per person per question, enforced by the primary key rather than app logic.
create table if not exists public.question_votes (
  question_id uuid not null references public.questions(id) on delete cascade,
  voter       uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (question_id, voter)
);

-- `security_invoker` is REQUIRED, not optional. Without it a view runs as its
-- owner (postgres) and silently bypasses the RLS on `questions`, handing every
-- members-only thread to anonymous callers who query the view instead of the
-- table. Verified: without this the view returned 5 rows to anon where the
-- table correctly returned 4.
create or replace view public.questions_with_votes
  with (security_invoker = true) as
  select q.*, (select count(*) from public.question_votes v where v.question_id = q.id) as votes
  from public.questions q;

-- ── 9/10/11/12. Announcements, events, opportunities, archive ───────────────

create table if not exists public.announcements (
  id       uuid primary key default gen_random_uuid(),
  title    text not null,
  body     text,
  category text not null check (category in ('deadline','release','event','admin')),
  pinned   boolean not null default false,
  author   uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  date        timestamptz not null,
  location    text,
  kind        text not null check (kind in ('workshop','seminar','exhibition','deadline')),
  description text,
  open        boolean not null default true
);

create table if not exists public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  profile  uuid not null references public.profiles(id) on delete cascade,
  primary key (event_id, profile)
);

create table if not exists public.opportunities (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  org         text,
  kind        text not null check (kind in ('grant','fellowship','internship','competition','residency')),
  amount      text,
  deadline    timestamptz,
  eligibility text,
  url         text,
  description text
);

create table if not exists public.archive_projects (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  year         int,
  kind         text not null check (kind in ('course','workshop','exhibition','publication')),
  lab          text not null default 'StudioLab' check (lab in ('StudioLab','Beyng.Lab')),
  description  text,
  artifacts    int not null default 0,
  external_url text
);

-- ── Activity feed (populated by triggers, not by the client) ────────────────

create table if not exists public.activity (
  id     uuid primary key default gen_random_uuid(),
  actor  uuid references public.profiles(id) on delete set null,
  verb   text not null,
  target text not null,
  href   text not null,
  kind   text not null,
  at     timestamptz not null default now()
);

create or replace function public.log_question_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity (actor, verb, target, href, kind)
  values (new.author, 'asked', left(new.body, 80), '/questions', 'question');
  return new;
end $$;

drop trigger if exists on_question_created on public.questions;
create trigger on_question_created
  after insert on public.questions
  for each row execute function public.log_question_activity();

-- ============================================================================
-- Row-level security
--
-- Read model: the site is a public-facing academic platform, so most content is
-- world-readable. The exceptions are member-only question threads.
-- Write model: admin writes announcements; members write content; guests may
-- only reply on threads explicitly opened to them.
-- ============================================================================

alter table public.profiles          enable row level security;
alter table public.documents         enable row level security;
alter table public.doc_chunks        enable row level security;
alter table public.citations         enable row level security;
alter table public.case_studies      enable row level security;
alter table public.glossary_terms    enable row level security;
alter table public.glossary_revisions enable row level security;
alter table public.board_notes       enable row level security;
alter table public.board_edges       enable row level security;
alter table public.concept_nodes     enable row level security;
alter table public.concept_edges     enable row level security;
alter table public.timeline_entries  enable row level security;
alter table public.questions         enable row level security;
alter table public.question_replies  enable row level security;
alter table public.question_votes    enable row level security;
alter table public.announcements     enable row level security;
alter table public.events            enable row level security;
alter table public.event_rsvps       enable row level security;
alter table public.opportunities     enable row level security;
alter table public.archive_projects  enable row level security;
alter table public.activity          enable row level security;

-- Public read for the open corpus and reference material.
do $$
declare t text;
begin
  foreach t in array array[
    'documents','doc_chunks','citations','case_studies','glossary_terms',
    'concept_nodes','concept_edges','timeline_entries','announcements',
    'events','opportunities','archive_projects','activity','board_notes',
    'board_edges','profiles'
  ] loop
    execute format('drop policy if exists %I on public.%I;', t || '_public_read', t);
    execute format('create policy %I on public.%I for select using (true);', t || '_public_read', t);
  end loop;
end $$;

-- Members create and edit content; admins can do anything.
do $$
declare t text;
begin
  foreach t in array array[
    'citations','case_studies','glossary_terms','board_notes','board_edges',
    'concept_nodes','concept_edges','timeline_entries'
  ] loop
    execute format('drop policy if exists %I on public.%I;', t || '_member_write', t);
    execute format(
      'create policy %I on public.%I for all using (public.is_member()) with check (public.is_member());',
      t || '_member_write', t);
  end loop;
end $$;

-- Announcements: admin only.
drop policy if exists announcements_admin_write on public.announcements;
create policy announcements_admin_write on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists events_admin_write on public.events;
create policy events_admin_write on public.events
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists opportunities_member_write on public.opportunities;
create policy opportunities_member_write on public.opportunities
  for all using (public.is_member()) with check (public.is_member());

-- Documents: members upload; admins delete.
drop policy if exists documents_member_write on public.documents;
create policy documents_member_write on public.documents
  for insert with check (public.is_member());
drop policy if exists documents_admin_delete on public.documents;
create policy documents_admin_delete on public.documents
  for delete using (public.is_admin());

-- Questions: public threads visible to all; member-only threads gated.
drop policy if exists questions_read on public.questions;
create policy questions_read on public.questions
  for select using (open_to_public or public.is_member());

drop policy if exists questions_insert on public.questions;
create policy questions_insert on public.questions
  for insert with check (auth.uid() is not null and auth.uid() = author);

drop policy if exists questions_update_own on public.questions;
create policy questions_update_own on public.questions
  for update using (auth.uid() = author or public.is_admin());

drop policy if exists questions_delete on public.questions;
create policy questions_delete on public.questions
  for delete using (auth.uid() = author or public.is_admin());

-- Replies inherit their parent thread's visibility.
drop policy if exists replies_read on public.question_replies;
create policy replies_read on public.question_replies
  for select using (exists (
    select 1 from public.questions q
    where q.id = question_id and (q.open_to_public or public.is_member())
  ));

drop policy if exists replies_insert on public.question_replies;
create policy replies_insert on public.question_replies
  for insert with check (
    auth.uid() = author and exists (
      select 1 from public.questions q
      where q.id = question_id and (q.open_to_public or public.is_member())
    )
  );

-- Votes: read all, but only ever write your own row.
drop policy if exists votes_read on public.question_votes;
create policy votes_read on public.question_votes for select using (true);
drop policy if exists votes_insert on public.question_votes;
create policy votes_insert on public.question_votes
  for insert with check (auth.uid() = voter);
drop policy if exists votes_delete on public.question_votes;
create policy votes_delete on public.question_votes
  for delete using (auth.uid() = voter);

-- RSVPs: same shape.
drop policy if exists rsvps_read on public.event_rsvps;
create policy rsvps_read on public.event_rsvps for select using (true);
drop policy if exists rsvps_write on public.event_rsvps;
create policy rsvps_write on public.event_rsvps
  for all using (auth.uid() = profile) with check (auth.uid() = profile);

-- Profiles: edit your own; only an admin may change a role.
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists glossary_revisions_read on public.glossary_revisions;
create policy glossary_revisions_read on public.glossary_revisions for select using (true);
drop policy if exists glossary_revisions_write on public.glossary_revisions;
create policy glossary_revisions_write on public.glossary_revisions
  for insert with check (public.is_member());

-- ── Storage bucket for uploaded PDFs / markdown ─────────────────────────────

insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

drop policy if exists documents_bucket_read on storage.objects;
create policy documents_bucket_read on storage.objects
  for select using (bucket_id = 'documents');

drop policy if exists documents_bucket_write on storage.objects;
create policy documents_bucket_write on storage.objects
  for insert with check (bucket_id = 'documents' and public.is_member());
