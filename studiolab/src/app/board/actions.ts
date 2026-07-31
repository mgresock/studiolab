'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { FormState } from '@/app/actions';

/**
 * Board writes.
 *
 * All of these are member-only through the board_notes_member_write and
 * board_edges_member_write policies. Nothing here re-implements that check —
 * it reports the refusal in a readable way and lets Postgres do the refusing.
 */

const denied = (e: { message: string }) =>
  e.message.includes('row-level security')
    ? { error: 'Lab members can edit the board. Your account is a guest.' }
    : { error: e.message };

async function client() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/**
 * Position updates fire on pointer-up, not during the drag, so a note that is
 * dragged across the canvas costs one write instead of one per frame.
 */
export async function moveNote(id: string, x: number, y: number): Promise<FormState> {
  const { supabase, user } = await client();
  if (!user) return { error: 'Sign in to move notes.' };

  const { error } = await supabase
    .from('board_notes')
    .update({ x: Math.round(x), y: Math.round(y), updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return denied(error);
  revalidatePath('/board');
  return {};
}

export async function addNote(x: number, y: number, color: string): Promise<FormState & { id?: string }> {
  const { supabase, user } = await client();
  if (!user) return { error: 'Sign in to add notes.' };

  const { data, error } = await supabase
    .from('board_notes')
    .insert({ board: 'default', text: 'New idea', color, x: Math.round(x), y: Math.round(y), author: user.id })
    .select('id')
    .single();

  if (error) return denied(error);
  revalidatePath('/board');
  return { id: data.id };
}

export async function updateNote(id: string, text: string): Promise<FormState> {
  const { supabase, user } = await client();
  if (!user) return { error: 'Sign in to edit notes.' };

  const { error } = await supabase
    .from('board_notes')
    .update({ text: text.slice(0, 300), updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return denied(error);
  revalidatePath('/board');
  return {};
}

/** Edges referencing the note go with it, via `on delete cascade`. */
export async function deleteNote(id: string): Promise<FormState> {
  const { supabase, user } = await client();
  if (!user) return { error: 'Sign in to delete notes.' };

  const { error } = await supabase.from('board_notes').delete().eq('id', id);
  if (error) return denied(error);
  revalidatePath('/board');
  return {};
}

// ── Connections ──────────────────────────────────────────────────────────────

export async function connectNotes(from: string, to: string, label?: string): Promise<FormState> {
  const { supabase, user } = await client();
  if (!user) return { error: 'Sign in to connect notes.' };
  if (from === to) return { error: 'A note cannot connect to itself.' };

  const { error } = await supabase.from('board_edges').insert({
    board: 'default', from_note: from, to_note: to,
    label: label?.trim() || null, author: user.id,
  });

  if (error) {
    // 23505 = the (from_note, to_note) unique constraint. Already linked is not
    // a failure worth showing.
    if (error.code === '23505') return {};
    if (error.code === 'PGRST205') {
      return { error: 'Connections need supabase/patch-02-board-edges.sql to be run first.' };
    }
    return denied(error);
  }

  revalidatePath('/board');
  return {};
}

export async function disconnectNotes(edgeId: string): Promise<FormState> {
  const { supabase, user } = await client();
  if (!user) return { error: 'Sign in to remove connections.' };

  const { error } = await supabase.from('board_edges').delete().eq('id', edgeId);
  if (error) return denied(error);
  revalidatePath('/board');
  return {};
}
