'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

/**
 * Write actions for the workspace features.
 *
 * RLS is the authorization boundary, not these functions. Every policy is
 * written in supabase/schema.sql and enforced by Postgres, so a forged request
 * that skips the UI still fails. What happens here is the friendlier half:
 * catch the missing session early and return a message a person can act on,
 * instead of surfacing a raw policy violation.
 */

export type FormState = { error?: string; notice?: string };

const OK = (notice: string): FormState => ({ notice });
const NO = (error: string): FormState => ({ error });

/** Current user id, or null. Actions that write authored rows need this. */
async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

const str = (fd: FormData, key: string) => (fd.get(key) ?? '').toString().trim();

/** "a, b ,c" → ['a','b','c']; empty string → []. */
const tags = (raw: string) =>
  raw.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8);

// ── 8. Question wall ─────────────────────────────────────────────────────────

export async function postQuestion(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to post a question.');

  const body = str(fd, 'body');
  if (body.length < 5) return NO('Write a little more first.');
  if (body.length > 600) return NO('Questions are capped at 600 characters.');

  const { error } = await supabase.from('questions').insert({
    author: user.id,
    body,
    tags: tags(str(fd, 'tags')),
    // Default to open. A guest cannot read members-only threads, so letting a
    // guest create one would hide their own question from them.
    open_to_public: fd.get('open_to_public') !== 'off',
  });
  if (error) return NO(error.message);

  revalidatePath('/questions');
  revalidatePath('/community');
  return OK('Posted.');
}

export async function replyToQuestion(questionId: string, body: string): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to reply.');
  if (body.trim().length < 2) return NO('Reply is empty.');

  const { error } = await supabase.from('question_replies').insert({
    question_id: questionId, author: user.id, body: body.trim(),
  });
  if (error) return NO(error.message);

  revalidatePath('/questions');
  return OK('Replied.');
}

/** Idempotent per user: the (question_id, voter) primary key does the enforcing. */
export async function toggleVote(questionId: string): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to vote.');

  const { data: existing } = await supabase
    .from('question_votes')
    .select('question_id')
    .eq('question_id', questionId)
    .eq('voter', user.id)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from('question_votes').delete()
        .eq('question_id', questionId).eq('voter', user.id)
    : await supabase.from('question_votes').insert({ question_id: questionId, voter: user.id });

  if (error) return NO(error.message);
  revalidatePath('/questions');
  return OK(existing ? 'Vote removed.' : 'Voted.');
}

/** Marking a thread answered is the author's call, or an admin's. RLS decides. */
export async function setAnswered(questionId: string, answered: boolean): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in first.');

  const { error } = await supabase.from('questions').update({ answered }).eq('id', questionId);
  if (error) return NO(error.message);

  revalidatePath('/questions');
  return OK(answered ? 'Marked answered.' : 'Reopened.');
}

// ── 2. Citations ─────────────────────────────────────────────────────────────

export async function addCitation(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to add a reference.');

  const title = str(fd, 'title');
  const authors = str(fd, 'authors');
  if (!title || !authors) return NO('Title and authors are both required.');

  const yearRaw = str(fd, 'year');
  const year = yearRaw ? Number(yearRaw) : null;
  if (year !== null && (!Number.isInteger(year) || year < 1000 || year > 2100)) {
    return NO('Year looks wrong.');
  }

  const { error } = await supabase.from('citations').insert({
    title, authors, year,
    venue: str(fd, 'venue') || null,
    kind: str(fd, 'kind') || 'article',
    url: str(fd, 'url') || null,
    note: str(fd, 'note') || null,
    tags: tags(str(fd, 'tags')),
    added_by: user.id,
  });
  if (error) {
    return NO(error.message.includes('row-level security')
      ? 'Members and admins can add references. Your account is a guest.'
      : error.message);
  }

  revalidatePath('/citations');
  return OK(`Added "${title}".`);
}

// ── 4. Glossary ──────────────────────────────────────────────────────────────

export async function addGlossaryTerm(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to add a term.');

  const term = str(fd, 'term');
  const body = str(fd, 'body');
  if (!term) return NO('The term itself is required.');

  const { error } = await supabase.from('glossary_terms').insert({
    term, body: body || null,
    short: str(fd, 'short') || null,
    lab: str(fd, 'lab') === 'Beyng.Lab' ? 'Beyng.Lab' : 'StudioLab',
    related: tags(str(fd, 'related')),
    author: user.id,
  });
  if (error) {
    if (error.code === '23505') return NO(`"${term}" is already defined.`);
    return NO(error.message.includes('row-level security')
      ? 'Members and admins can edit the glossary. Your account is a guest.'
      : error.message);
  }

  revalidatePath('/glossary');
  return OK(`Defined "${term}".`);
}

/**
 * Editing keeps the old body in glossary_revisions first — a living dictionary
 * that loses its past isn't living, it's just mutable.
 */
export async function editGlossaryTerm(id: string, body: string): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to edit.');

  const { data: before } = await supabase
    .from('glossary_terms').select('body').eq('id', id).single();

  if (before) {
    await supabase.from('glossary_revisions')
      .insert({ term_id: id, body: before.body, edited_by: user.id });
  }

  const { error } = await supabase
    .from('glossary_terms')
    .update({ body, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    return NO(error.message.includes('row-level security')
      ? 'Members and admins can edit the glossary.'
      : error.message);
  }

  revalidatePath('/glossary');
  return OK('Updated.');
}

// ── 9. Announcements (admin only, per RLS) ───────────────────────────────────

export async function postAnnouncement(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in first.');

  const title = str(fd, 'title');
  if (!title) return NO('Give it a title.');

  const { error } = await supabase.from('announcements').insert({
    title,
    body: str(fd, 'body') || null,
    category: str(fd, 'category') || 'admin',
    pinned: fd.get('pinned') === 'on',
    author: user.id,
  });
  if (error) {
    return NO(error.message.includes('row-level security')
      ? 'Only an admin can post announcements.'
      : error.message);
  }

  revalidatePath('/announcements');
  revalidatePath('/');
  return OK('Posted.');
}

// ── 10. Events ───────────────────────────────────────────────────────────────

export async function toggleRsvp(eventId: string): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to RSVP.');

  const { data: existing } = await supabase
    .from('event_rsvps').select('event_id')
    .eq('event_id', eventId).eq('profile', user.id).maybeSingle();

  const { error } = existing
    ? await supabase.from('event_rsvps').delete()
        .eq('event_id', eventId).eq('profile', user.id)
    : await supabase.from('event_rsvps').insert({ event_id: eventId, profile: user.id });

  if (error) return NO(error.message);
  revalidatePath('/community');
  return OK(existing ? 'RSVP withdrawn.' : "You're going.");
}

// ── 11. Opportunities ────────────────────────────────────────────────────────

export async function addOpportunity(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await currentUser();
  if (!user) return NO('Sign in to post an opportunity.');

  const title = str(fd, 'title');
  if (!title) return NO('Give it a title.');

  const deadline = str(fd, 'deadline');
  const { error } = await supabase.from('opportunities').insert({
    title,
    org: str(fd, 'org') || null,
    kind: str(fd, 'kind') || 'grant',
    amount: str(fd, 'amount') || null,
    // <input type="date"> gives YYYY-MM-DD; the column is timestamptz and casts it.
    deadline: deadline || null,
    eligibility: str(fd, 'eligibility') || null,
    url: str(fd, 'url') || null,
    description: str(fd, 'description') || null,
  });
  if (error) {
    return NO(error.message.includes('row-level security')
      ? 'Members and admins can post opportunities. Your account is a guest.'
      : error.message);
  }

  revalidatePath('/opportunities');
  return OK(`Posted "${title}".`);
}
