-- Patch 01 — close an RLS bypass in questions_with_votes.
--
-- Run this in Dashboard → SQL Editor if you already ran schema.sql before
-- 2026-07-30. If you re-run the (now corrected) schema.sql instead, skip this.
--
-- A Postgres view executes with the privileges of its OWNER unless
-- `security_invoker` is set. This view is owned by postgres, so it bypassed the
-- `questions_read` policy entirely: any caller holding only the publishable key
-- could read members-only threads by querying the view instead of the table.
--
-- Verified before the fix: anon got 4 rows from public.questions and 5 rows
-- (including the private one) from public.questions_with_votes.

create or replace view public.questions_with_votes
  with (security_invoker = true) as
  select q.*, (select count(*) from public.question_votes v where v.question_id = q.id) as votes
  from public.questions q;
