/**
 * Push src/data/seed.ts into Supabase.
 *
 *   node scripts/seed-db.ts           # seed empty tables, skip populated ones
 *   node scripts/seed-db.ts --reset   # delete existing rows first
 *
 * Run AFTER supabase/schema.sql. Uses the secret key, so it bypasses RLS —
 * this is the one place that is allowed to.
 *
 * `profiles.id` is a FK to `auth.users`, so the six demo people have to be real
 * auth accounts. They are created with random passwords that are never printed
 * and never stored; nobody signs in as them. Sign-in is not the point — the
 * point is that authorship, roles, and RLS all have something real to resolve.
 *
 * Node 24 strips TypeScript natively, which is why this is a .ts file importing
 * the same seed module the app uses. One source of truth for the demo content.
 */
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import {
  PEOPLE, CITATIONS, CASE_STUDIES, GLOSSARY, QUESTIONS, ANNOUNCEMENTS,
  ACTIVITY, EVENTS, OPPORTUNITIES, ARCHIVE, BOARD_NOTES, TIMELINE,
  CONCEPT_NODES, CONCEPT_EDGES,
} from '../src/data/seed.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RESET = process.argv.includes('--reset');

async function loadEnv() {
  const raw = await readFile(join(ROOT, '.env.local'), 'utf-8');
  const env: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const env = await loadEnv();
if (!env.SUPABASE_SECRET_KEY) {
  console.error('SUPABASE_SECRET_KEY is empty in .env.local.');
  process.exit(1);
}

const db: SupabaseClient = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } }
);

function die(where: string, error: { message: string } | null) {
  if (error) { console.error(`  ✗ ${where}: ${error.message}`); process.exit(1); }
}

/** Insert only into an empty table, so a re-run never duplicates content. */
async function fill<T>(table: string, rows: T[]): Promise<unknown[]> {
  if (RESET) {
    const { error } = await db.from(table).delete().not('id', 'is', null);
    die(`${table} reset`, error);
  }
  const { count, error: countErr } = await db
    .from(table).select('id', { count: 'exact', head: true });
  die(`${table} count`, countErr);

  if ((count ?? 0) > 0) {
    console.log(`  · ${table.padEnd(18)} skipped (${count} rows already)`);
    return [];
  }
  const { data, error } = await db.from(table).insert(rows).select('id');
  die(`${table} insert`, error);
  console.log(`  ✓ ${table.padEnd(18)} ${data!.length}`);
  return data!;
}

// ── People ───────────────────────────────────────────────────────────────────
// Maps the seed's 'u1'…'u6' onto real profile uuids.

const email = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.studiolab.world`;

console.log('\nprofiles');
const uid: Record<string, string> = {};

const { data: existing, error: listErr } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
die('list users', listErr);
const byEmail = new Map(existing!.users.map((u) => [u.email?.toLowerCase(), u.id]));

for (const p of PEOPLE) {
  const addr = email(p.name);
  let id = byEmail.get(addr);

  if (!id) {
    const { data, error } = await db.auth.admin.createUser({
      email: addr,
      // Never printed, never reused. These accounts exist to own rows, not to log in.
      password: crypto.randomUUID() + crypto.randomUUID(),
      email_confirm: true,
      user_metadata: { name: p.name },
    });
    die(`create ${addr}`, error);
    id = data!.user.id;
  }

  // The signup trigger creates the profile with a default role of `guest`;
  // set the demo role and affiliation explicitly.
  const { error: upErr } = await db.from('profiles')
    .update({ name: p.name, role: p.role, affiliation: p.affiliation })
    .eq('id', id);
  die(`profile ${addr}`, upErr);

  uid[p.id] = id;
  console.log(`  ✓ ${p.name.padEnd(16)} ${p.role}`);
}

// ── Content ──────────────────────────────────────────────────────────────────

console.log('\ncontent');

const citationIds = await fill('citations', CITATIONS.map((c) => ({
  title: c.title, authors: c.authors, year: c.year, venue: c.venue,
  kind: c.kind, url: c.url ?? null, tags: c.tags, note: c.note ?? null,
  added_by: uid[c.addedBy],
})));

const caseIds = await fill('case_studies', CASE_STUDIES.map((c) => ({
  slug: c.slug, title: c.title, partner: c.partner, year: c.year, course: c.course,
  summary: c.summary, methods: c.methods, outcomes: c.outcomes, status: c.status,
  team: c.team.map((t) => uid[t]),
})));

const glossaryIds = await fill('glossary_terms', GLOSSARY.map((g) => ({
  term: g.term, short: g.short, body: g.body, related: g.related,
  lab: g.lab, author: uid[g.author], updated_at: g.updatedAt,
})));

await fill('announcements', ANNOUNCEMENTS.map((a) => ({
  title: a.title, body: a.body, category: a.category, pinned: a.pinned,
  author: uid[a.author], created_at: a.createdAt,
})));

await fill('events', EVENTS.map((e) => ({
  title: e.title, date: e.date, location: e.location, kind: e.kind,
  description: e.description, open: e.open,
})));

await fill('opportunities', OPPORTUNITIES.map((o) => ({
  title: o.title, org: o.org, kind: o.kind, amount: o.amount,
  deadline: o.deadline, eligibility: o.eligibility, url: o.url ?? null,
  description: o.description,
})));

await fill('archive_projects', ARCHIVE.map((p) => ({
  title: p.title, year: p.year, kind: p.kind, lab: p.lab,
  description: p.description, artifacts: p.artifacts, external_url: p.externalUrl ?? null,
})));

await fill('board_notes', BOARD_NOTES.map((n) => ({
  board: 'default', text: n.text, color: n.color, x: n.x, y: n.y,
  cluster: n.cluster ?? null, author: uid[n.author],
})));

// ── Questions: parent rows first, then replies and votes keyed off real ids ──

const questionIds = await fill('questions', QUESTIONS.map((q) => ({
  author: uid[q.author], body: q.body, tags: q.tags,
  answered: q.answered, open_to_public: q.openToPublic, created_at: q.createdAt,
})));

if (questionIds.length > 0) {
  const qid = new Map(QUESTIONS.map((q, i) => [q.id, (questionIds[i] as { id: string }).id]));

  const replies = QUESTIONS.flatMap((q) =>
    q.replies.map((r) => ({
      question_id: qid.get(q.id)!, author: uid[r.author],
      body: r.body, created_at: r.createdAt,
    }))
  );
  const { error: repErr } = await db.from('question_replies').insert(replies);
  die('question_replies', repErr);
  console.log(`  ✓ ${'question_replies'.padEnd(18)} ${replies.length}`);

  /*
    Seeded vote counts have to become real rows, because the count is a view over
    question_votes — there is no denormalised `votes` column to fake. Six demo
    people cap any question at six votes; the seed asks for up to twelve, so the
    displayed count is min(seeded, 6). Honest under-count beats a fake number.
  */
  const votes = QUESTIONS.flatMap((q) =>
    PEOPLE.slice(0, Math.min(q.votes, PEOPLE.length)).map((p) => ({
      question_id: qid.get(q.id)!, voter: uid[p.id],
    }))
  );
  const { error: voteErr } = await db.from('question_votes').insert(votes);
  die('question_votes', voteErr);
  console.log(`  ✓ ${'question_votes'.padEnd(18)} ${votes.length}`);
}

// ── Concept map: nodes then edges, remapping the k-ids onto uuids ────────────

const conceptIds = await fill('concept_nodes', CONCEPT_NODES.map((n) => ({
  label: n.label, stage: n.stage, kind: n.kind, note: n.note,
})));

if (conceptIds.length > 0) {
  const kid = new Map(CONCEPT_NODES.map((n, i) => [n.id, (conceptIds[i] as { id: string }).id]));
  const edges = CONCEPT_EDGES.map((e) => ({
    from_node: kid.get(e.from)!, to_node: kid.get(e.to)!, label: e.label ?? null,
  }));
  const { error } = await db.from('concept_edges').insert(edges);
  die('concept_edges', error);
  console.log(`  ✓ ${'concept_edges'.padEnd(18)} ${edges.length}`);
}

// ── Timeline + activity: rewrite `#seedId` anchors onto real uuids ───────────

/*
  Seed hrefs carry anchors like `/citations#c9` that point at seed ids. Those ids
  do not survive into Postgres, so rewrite each anchor onto the uuid the row
  actually got. Without this the links are dead on arrival — which is exactly the
  defect this seed is meant to remove.
*/
const anchor = new Map<string, string>();
CITATIONS.forEach((c, i) => {
  const row = citationIds[i] as { id: string } | undefined;
  if (row) anchor.set(c.id, row.id);
});
GLOSSARY.forEach((g, i) => {
  const row = glossaryIds[i] as { id: string } | undefined;
  if (row) anchor.set(g.id, row.id);
});
CASE_STUDIES.forEach((c, i) => {
  const row = caseIds[i] as { id: string } | undefined;
  if (row) anchor.set(c.id, row.id);
});
QUESTIONS.forEach((q, i) => {
  const row = questionIds[i] as { id: string } | undefined;
  if (row) anchor.set(q.id, row.id);
});

const resolveHref = (href: string) =>
  href.replace(/#(\w+)$/, (whole, id: string) => {
    const real = anchor.get(id);
    return real ? `#${real}` : whole;
  });

await fill('timeline_entries', TIMELINE.map((e) => ({
  date: e.date, title: e.title, kind: e.kind, body: e.body,
  attachments: e.attachments.map((a) => ({ label: a.label, href: resolveHref(a.href) })),
  author: uid[e.author],
})));

/*
  The questions table has an AFTER INSERT trigger that writes an `activity` row,
  so seeding questions already produced feed entries. Only add the seeded
  activity that no trigger would have created, and skip the 'question' kind to
  avoid doubling up.
*/
const { count: activityCount } = await db
  .from('activity').select('id', { count: 'exact', head: true });

if (RESET || (activityCount ?? 0) <= QUESTIONS.length) {
  const rows = ACTIVITY.filter((a) => a.kind !== 'question').map((a) => ({
    actor: uid[a.actor], verb: a.verb, target: a.target,
    href: resolveHref(a.href), kind: a.kind, at: a.at,
  }));
  const { error } = await db.from('activity').insert(rows);
  die('activity', error);
  console.log(`  ✓ ${'activity'.padEnd(18)} ${rows.length} (+${activityCount ?? 0} from triggers)`);
} else {
  console.log(`  · ${'activity'.padEnd(18)} skipped (${activityCount} rows already)`);
}

console.log('\nDone. Re-run with --reset to wipe and reseed.\n');
