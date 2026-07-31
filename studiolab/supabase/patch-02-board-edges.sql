-- Patch 02 — connections between board notes.
--
-- Run in Dashboard → SQL Editor after schema.sql. Idempotent.
--
-- The brief asks for "a collaborative space for generating and visually
-- CONNECTING ideas". board_notes only ever stored x/y, so the board was a
-- sticky-note wall and the "Mind Map" half of the feature did not exist.
-- This is the missing half.

create table if not exists public.board_edges (
  id        uuid primary key default gen_random_uuid(),
  board     text not null default 'default',
  from_note uuid not null references public.board_notes(id) on delete cascade,
  to_note   uuid not null references public.board_notes(id) on delete cascade,
  label     text,
  author    uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  -- One connection per ordered pair, and no note joined to itself.
  unique (from_note, to_note),
  constraint board_edges_no_self_link check (from_note <> to_note)
);

create index if not exists board_edges_board_idx on public.board_edges (board);

alter table public.board_edges enable row level security;

-- Same read/write split as board_notes: the board is public to read, members edit.
drop policy if exists board_edges_public_read on public.board_edges;
create policy board_edges_public_read on public.board_edges
  for select using (true);

drop policy if exists board_edges_member_write on public.board_edges;
create policy board_edges_member_write on public.board_edges
  for all using (public.is_member()) with check (public.is_member());

-- Seed a few connections across the existing notes so the board opens on a
-- graph rather than an empty one. Matched on note text because the uuids are
-- generated at seed time. No-ops on a board whose notes were renamed.
insert into public.board_edges (from_note, to_note, label)
select f.id, t.id, e.label
from (values
  ('Scrolling is a rhythm before it is a behaviour', 'Doom scroll as inverted spiritual exercise', 'inverts'),
  ('Scrolling is a rhythm before it is a behaviour', 'Friction ≠ bad UX when the goal is attention', null),
  ('What would an interface that refuses you feel like?', 'Friction ≠ bad UX when the goal is attention', 'tests'),
  ('Hadot: exercises, not arguments', 'Doom scroll as inverted spiritual exercise', 'frames'),
  ('Hadot: exercises, not arguments', 'Konsult format = dialogue, not paper', 'implies'),
  ('Konsult format = dialogue, not paper', 'Test: can a reader stop mid-konsult and return?', null),
  ('Who is the "you" the model addresses?', 'Konsult format = dialogue, not paper', 'complicates')
) as e(from_text, to_text, label)
join public.board_notes f on f.text = e.from_text and f.board = 'default'
join public.board_notes t on t.text = e.to_text   and t.board = 'default'
on conflict (from_note, to_note) do nothing;
