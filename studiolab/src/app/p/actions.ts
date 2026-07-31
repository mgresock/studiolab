'use server';

import { revalidatePath } from 'next/cache';
import { createClient, getProfile } from '@/lib/supabase/server';
import { BLOCK_DEFAULTS, positionFor, type BlockType } from '@/lib/blocks';

/**
 * Editor mutations.
 *
 * Every action re-checks the admin role server-side. RLS already blocks a
 * non-admin write at the database, but failing here gives a clean error instead
 * of an opaque policy violation — and means the check doesn't depend on the
 * client having hidden the button.
 */

type Result = { ok: true } | { ok: false; error: string };

async function requireAdmin() {
  const profile = await getProfile();
  if (!profile || profile.role !== 'admin') return null;
  return profile;
}

/** Snapshot the whole page before a structural change, so an edit is undoable. */
async function snapshot(pageId: string, editedBy: string) {
  const supabase = await createClient();
  const { data: blocks } = await supabase
    .from('blocks')
    .select('type, content, position')
    .eq('page_id', pageId)
    .order('position');

  await supabase.from('page_revisions').insert({
    page_id: pageId,
    snapshot: { blocks: blocks ?? [] },
    edited_by: editedBy,
  });
}

export async function updateBlock(
  pageId: string, slug: string, blockId: string, content: Record<string, unknown>
): Promise<Result> {
  const profile = await requireAdmin();
  if (!profile) return { ok: false, error: 'Admin access required.' };

  const supabase = await createClient();
  const { error } = await supabase.from('blocks').update({ content }).eq('id', blockId);
  if (error) return { ok: false, error: error.message };

  await supabase.from('pages').update({ updated_at: new Date().toISOString(), updated_by: profile.id }).eq('id', pageId);
  revalidatePath(`/p/${slug}`);
  return { ok: true };
}

export async function addBlock(
  pageId: string, slug: string, type: BlockType, index: number
): Promise<Result> {
  const profile = await requireAdmin();
  if (!profile) return { ok: false, error: 'Admin access required.' };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from('blocks').select('position').eq('page_id', pageId).order('position');

  await snapshot(pageId, profile.id);

  const { error } = await supabase.from('blocks').insert({
    page_id: pageId,
    type,
    content: BLOCK_DEFAULTS[type],
    position: positionFor(existing ?? [], index),
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/p/${slug}`);
  return { ok: true };
}

export async function deleteBlock(pageId: string, slug: string, blockId: string): Promise<Result> {
  const profile = await requireAdmin();
  if (!profile) return { ok: false, error: 'Admin access required.' };

  const supabase = await createClient();
  await snapshot(pageId, profile.id);

  const { error } = await supabase.from('blocks').delete().eq('id', blockId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/p/${slug}`);
  return { ok: true };
}

/**
 * Move a block one slot up or down.
 *
 * Swapping the two positions is wrong when they're equal (possible after a
 * float collapse) — so this recomputes the moved block's position as the
 * midpoint of its new neighbours instead.
 */
export async function moveBlock(
  pageId: string, slug: string, blockId: string, direction: 'up' | 'down'
): Promise<Result> {
  const profile = await requireAdmin();
  if (!profile) return { ok: false, error: 'Admin access required.' };

  const supabase = await createClient();
  const { data: blocks } = await supabase
    .from('blocks').select('id, position').eq('page_id', pageId).order('position');
  if (!blocks) return { ok: false, error: 'Could not read page blocks.' };

  const i = blocks.findIndex((b) => b.id === blockId);
  if (i === -1) return { ok: false, error: 'Block not found.' };

  const target = direction === 'up' ? i - 1 : i + 1;
  if (target < 0 || target >= blocks.length) return { ok: true }; // already at the end

  const reordered = [...blocks];
  const [moved] = reordered.splice(i, 1);
  reordered.splice(target, 0, moved);

  // Rewrite every position with a clean 1000-step gap. O(n) on a page that has
  // at most a few dozen blocks, and it permanently clears any float collapse.
  const updates = reordered.map((b, idx) =>
    supabase.from('blocks').update({ position: (idx + 1) * 1000 }).eq('id', b.id)
  );
  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed?.error) return { ok: false, error: failed.error.message };

  revalidatePath(`/p/${slug}`);
  return { ok: true };
}

export async function setPublished(pageId: string, slug: string, published: boolean): Promise<Result> {
  const profile = await requireAdmin();
  if (!profile) return { ok: false, error: 'Admin access required.' };

  const supabase = await createClient();
  const { error } = await supabase.from('pages').update({ published }).eq('id', pageId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/p/${slug}`);
  revalidatePath('/admin/pages');
  return { ok: true };
}

export async function createPage(formData: FormData): Promise<Result> {
  const profile = await requireAdmin();
  if (!profile) return { ok: false, error: 'Admin access required.' };

  const title = String(formData.get('title') ?? '').trim();
  if (!title) return { ok: false, error: 'Title is required.' };

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  if (!slug) return { ok: false, error: 'Title must contain letters or numbers.' };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('pages')
    .insert({ slug, title, published: false, updated_by: profile.id })
    .select('id')
    .single();

  if (error) {
    return { ok: false, error: error.code === '23505' ? 'A page with that slug already exists.' : error.message };
  }

  await supabase.from('blocks').insert({
    page_id: data.id, type: 'heading', content: { text: title, level: 2 }, position: 1000,
  });

  revalidatePath('/admin/pages');
  return { ok: true };
}
