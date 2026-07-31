import 'server-only';
import { createClient } from '@/lib/supabase/server';

/**
 * Read queries for the workspace features.
 *
 * Authors are embedded through the FK rather than joined by hand, so a row
 * always arrives with the name and initials the UI needs. PostgREST returns an
 * embedded to-one relation as an object, but its generated types widen it to
 * `object | object[]`, which is why every author is normalised through
 * `one()` below instead of being cast at each call site.
 *
 * None of these use `questions_with_votes`. That view exists but a view runs as
 * its owner unless `security_invoker` is set — see supabase/patch-01-view-rls.sql.
 * Counting votes through an embedded relation keeps the RLS on both tables in
 * play no matter which schema version the database is on.
 */

export type Author = { name: string; initials: string; affiliation: string | null };

const UNKNOWN: Author = { name: 'StudioLab', initials: 'SL', affiliation: null };

/** Normalise PostgREST's to-one embed, which types as object | object[] | null. */
function one(rel: unknown): Author {
  const v = Array.isArray(rel) ? rel[0] : rel;
  if (!v || typeof v !== 'object') return UNKNOWN;
  const r = v as Partial<Author>;
  return {
    name: r.name ?? UNKNOWN.name,
    initials: r.initials ?? UNKNOWN.initials,
    affiliation: r.affiliation ?? null,
  };
}

// ── 2. Citations ─────────────────────────────────────────────────────────────

export type CitationRow = {
  id: string; title: string; authors: string; year: number | null; venue: string | null;
  kind: 'book' | 'article' | 'chapter' | 'talk' | 'web' | 'report';
  url: string | null; tags: string[]; note: string | null; author: Author;
};

export async function getCitations(): Promise<CitationRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('citations')
    .select('id, title, authors, year, venue, kind, url, tags, note, profiles:added_by (name, initials, affiliation)')
    .order('year', { ascending: false, nullsFirst: false });

  return (data ?? []).map((c) => ({ ...c, author: one(c.profiles) })) as CitationRow[];
}

// ── 4. Glossary ──────────────────────────────────────────────────────────────

export type GlossaryRow = {
  id: string; term: string; short: string | null; body: string | null;
  related: string[]; lab: 'StudioLab' | 'Beyng.Lab'; updated_at: string; author: Author;
};

export async function getGlossary(): Promise<GlossaryRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('glossary_terms')
    .select('id, term, short, body, related, lab, updated_at, profiles:author (name, initials, affiliation)')
    .order('term');

  return (data ?? []).map((g) => ({ ...g, author: one(g.profiles) })) as GlossaryRow[];
}

// ── 3. Case studies ──────────────────────────────────────────────────────────

export type CaseStudyRow = {
  id: string; slug: string; title: string; partner: string | null; year: number | null;
  course: string | null; summary: string | null; methods: string[]; outcomes: string[];
  status: 'complete' | 'ongoing'; team: Author[];
};

export async function getCaseStudies(): Promise<CaseStudyRow[]> {
  const supabase = await createClient();

  /*
    `team` is a uuid[] column, not a FK, so PostgREST cannot embed it. One extra
    query for every profile is cheaper and simpler than six correlated lookups,
    and the profile table is tiny.
  */
  const [{ data }, { data: people }] = await Promise.all([
    supabase
      .from('case_studies')
      .select('id, slug, title, partner, year, course, summary, methods, outcomes, status, team')
      .order('year', { ascending: false, nullsFirst: false }),
    supabase.from('profiles').select('id, name, initials, affiliation'),
  ]);

  const byId = new Map((people ?? []).map((p) => [p.id, one(p)]));
  return (data ?? []).map((c) => ({
    ...c,
    team: (c.team ?? []).map((id: string) => byId.get(id) ?? UNKNOWN),
  })) as CaseStudyRow[];
}

// ── 7. Timeline ──────────────────────────────────────────────────────────────

export type TimelineRow = {
  id: string; date: string; title: string;
  kind: 'decision' | 'iteration' | 'milestone' | 'resource' | 'blocker';
  body: string | null; attachments: { label: string; href: string }[]; author: Author;
};

export async function getTimeline(): Promise<TimelineRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('timeline_entries')
    .select('id, date, title, kind, body, attachments, profiles:author (name, initials, affiliation)')
    .order('date', { ascending: false });

  return (data ?? []).map((e) => ({
    ...e,
    attachments: Array.isArray(e.attachments) ? e.attachments : [],
    author: one(e.profiles),
  })) as TimelineRow[];
}

// ── 8. Question wall ─────────────────────────────────────────────────────────

export type ReplyRow = { id: string; body: string; created_at: string; author: Author };
export type QuestionRow = {
  id: string; body: string; tags: string[]; answered: boolean;
  open_to_public: boolean; created_at: string; votes: number; voted: boolean;
  author: Author; replies: ReplyRow[];
};

export async function getQuestions(): Promise<QuestionRow[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('questions')
    .select(`
      id, body, tags, answered, open_to_public, created_at,
      profiles:author (name, initials, affiliation),
      question_votes (voter),
      question_replies (id, body, created_at, profiles:author (name, initials, affiliation))
    `)
    .order('created_at', { ascending: false });

  return (data ?? []).map((q) => {
    const votes = (q.question_votes ?? []) as { voter: string }[];
    return {
      id: q.id, body: q.body, tags: q.tags, answered: q.answered,
      open_to_public: q.open_to_public, created_at: q.created_at,
      votes: votes.length,
      voted: !!user && votes.some((v) => v.voter === user.id),
      author: one(q.profiles),
      replies: ((q.question_replies ?? []) as unknown[])
        .map((r) => {
          const row = r as { id: string; body: string; created_at: string; profiles: unknown };
          return { id: row.id, body: row.body, created_at: row.created_at, author: one(row.profiles) };
        })
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    };
  });
}

// ── 9. Announcements ─────────────────────────────────────────────────────────

export type AnnouncementRow = {
  id: string; title: string; body: string | null;
  category: 'deadline' | 'release' | 'event' | 'admin';
  pinned: boolean; created_at: string; author: Author;
};

export async function getAnnouncements(): Promise<AnnouncementRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('announcements')
    .select('id, title, body, category, pinned, created_at, profiles:author (name, initials, affiliation)')
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false });

  return (data ?? []).map((a) => ({ ...a, author: one(a.profiles) })) as AnnouncementRow[];
}

// ── 10. Community: activity + events ─────────────────────────────────────────

export type ActivityRow = {
  id: string; verb: string; target: string; href: string; kind: string;
  at: string; actor: Author;
};

export type EventRow = {
  id: string; title: string; date: string; location: string | null;
  kind: 'workshop' | 'seminar' | 'exhibition' | 'deadline';
  description: string | null; open: boolean; rsvps: number; going: boolean;
  /** Computed here rather than in the page: reading the clock during a
   *  component's render is impure, and React's lint rules reject it. */
  upcoming: boolean;
};

export async function getActivity(limit = 12): Promise<ActivityRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('activity')
    .select('id, verb, target, href, kind, at, profiles:actor (name, initials, affiliation)')
    .order('at', { ascending: false })
    .limit(limit);

  return (data ?? []).map((a) => ({ ...a, actor: one(a.profiles) })) as ActivityRow[];
}

export async function getEvents(): Promise<EventRow[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data } = await supabase
    .from('events')
    .select('id, title, date, location, kind, description, open, event_rsvps (profile)')
    .order('date');

  const now = Date.now();
  return (data ?? []).map((e) => {
    const rsvps = (e.event_rsvps ?? []) as { profile: string }[];
    return {
      id: e.id, title: e.title, date: e.date, location: e.location, kind: e.kind,
      description: e.description, open: e.open,
      rsvps: rsvps.length,
      going: !!user && rsvps.some((r) => r.profile === user.id),
      upcoming: new Date(e.date).getTime() >= now,
    };
  });
}

export type PersonRow = {
  id: string; name: string; initials: string;
  affiliation: string | null; role: 'admin' | 'member' | 'guest';
};

export async function getPeople(): Promise<PersonRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('profiles')
    .select('id, name, initials, affiliation, role')
    .order('role')
    .order('name');

  return (data ?? []) as PersonRow[];
}

// ── 11. Opportunities ────────────────────────────────────────────────────────

export type OpportunityRow = {
  id: string; title: string; org: string | null;
  kind: 'grant' | 'fellowship' | 'internship' | 'competition' | 'residency';
  amount: string | null; deadline: string | null; eligibility: string | null;
  url: string | null; description: string | null;
  /** Days until the deadline; null when undated, negative once closed.
   *  Computed here so no component reads the clock during render. */
  daysLeft: number | null;
};

export async function getOpportunities(): Promise<OpportunityRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('opportunities')
    .select('id, title, org, kind, amount, deadline, eligibility, url, description')
    .order('deadline', { nullsFirst: false });

  const now = Date.now();
  return (data ?? []).map((o) => ({
    ...o,
    daysLeft: o.deadline
      ? Math.ceil((new Date(o.deadline).getTime() - now) / 86_400_000)
      : null,
  })) as OpportunityRow[];
}

// ── 12. Archive ──────────────────────────────────────────────────────────────

export type ArchiveRow = {
  id: string; title: string; year: number | null;
  kind: 'course' | 'workshop' | 'exhibition' | 'publication';
  lab: 'StudioLab' | 'Beyng.Lab'; description: string | null;
  artifacts: number; external_url: string | null;
};

export async function getArchive(): Promise<ArchiveRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('archive_projects')
    .select('id, title, year, kind, lab, description, artifacts, external_url')
    .order('year', { ascending: false, nullsFirst: false });

  return (data ?? []) as ArchiveRow[];
}

// ── 5. Board ─────────────────────────────────────────────────────────────────

export type BoardNoteRow = {
  id: string; text: string; color: 'yellow' | 'blue' | 'green' | 'pink';
  x: number; y: number; cluster: string | null; author: Author;
};

export type BoardEdgeRow = { id: string; from_note: string; to_note: string; label: string | null };

export async function getBoardNotes(): Promise<BoardNoteRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('board_notes')
    .select('id, text, color, x, y, cluster, profiles:author (name, initials, affiliation)')
    .eq('board', 'default');

  return (data ?? []).map((n) => ({ ...n, author: one(n.profiles) })) as BoardNoteRow[];
}

/**
 * Connections between notes.
 *
 * `board_edges` ships in supabase/patch-02-board-edges.sql, which is a separate
 * run from the original schema. On a database that has not had the patch applied
 * PostgREST answers PGRST205 ("table not found"); treat that as "no connections
 * yet" so the board still renders its notes instead of erroring out.
 */
export async function getBoardEdges(): Promise<{ edges: BoardEdgeRow[]; missingTable: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('board_edges')
    .select('id, from_note, to_note, label')
    .eq('board', 'default');

  if (error) return { edges: [], missingTable: error.code === 'PGRST205' };
  return { edges: (data ?? []) as BoardEdgeRow[], missingTable: false };
}

// ── 6. Concept map ───────────────────────────────────────────────────────────

export type ConceptNodeRow = {
  id: string; label: string; stage: number;
  kind: 'root' | 'branch' | 'leaf' | 'dead'; note: string | null;
};
export type ConceptEdgeRow = { from_node: string; to_node: string; label: string | null };

export async function getConceptMap(): Promise<{ nodes: ConceptNodeRow[]; edges: ConceptEdgeRow[] }> {
  const supabase = await createClient();
  const [{ data: nodes }, { data: edges }] = await Promise.all([
    supabase.from('concept_nodes').select('id, label, stage, kind, note').order('stage'),
    supabase.from('concept_edges').select('from_node, to_node, label'),
  ]);
  return { nodes: (nodes ?? []) as ConceptNodeRow[], edges: (edges ?? []) as ConceptEdgeRow[] };
}
