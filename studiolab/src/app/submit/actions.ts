'use server';

import { revalidatePath } from 'next/cache';
import { createClient, getProfile } from '@/lib/supabase/server';

export type SubmitState = { error?: string; notice?: string };

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

// Allowlist, not a blocklist. Anything not named here is rejected.
const ALLOWED: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'text/markdown': 'md',
  'text/plain': 'txt',
};

export async function submitWork(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  const profile = await getProfile();
  if (!profile) return { error: 'You must be signed in to submit work.' };
  if (profile.role === 'guest') {
    return { error: 'Submissions are open to lab members. Ask an admin to upgrade your account.' };
  }

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const course = String(formData.get('course') ?? '').trim();
  const kind = String(formData.get('kind') ?? 'other');
  const linkUrl = String(formData.get('link_url') ?? '').trim();
  const file = formData.get('file');

  if (!title) return { error: 'Give your submission a title.' };

  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && !linkUrl) return { error: 'Attach a file or provide a link.' };

  if (linkUrl && !/^https?:\/\//i.test(linkUrl)) {
    return { error: 'Links must start with http:// or https://' };
  }

  const supabase = await createClient();
  let storagePath: string | null = null;
  let fileName: string | null = null;
  let fileSize: number | null = null;

  if (hasFile) {
    const f = file as File;
    if (f.size > MAX_BYTES) return { error: 'Files must be 25 MB or smaller.' };

    const ext = ALLOWED[f.type];
    if (!ext) return { error: 'Allowed formats: PDF, PNG, JPEG, WebP, Markdown, or plain text.' };

    // Server-generated path. Never interpolate the user's filename into the
    // storage key — that's a path-traversal and collision surface.
    const key = `${profile.id}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('submissions')
      .upload(key, f, { contentType: f.type, upsert: false });

    if (upErr) return { error: `Upload failed: ${upErr.message}` };

    storagePath = key;
    fileName = f.name.slice(0, 120);
    fileSize = f.size;
  }

  const { error } = await supabase.from('submissions').insert({
    title,
    description: description || null,
    course: course || null,
    kind,
    storage_path: storagePath,
    file_name: fileName,
    file_size: fileSize,
    link_url: linkUrl || null,
    author: profile.id,
    status: 'pending',
  });

  if (error) {
    // Don't orphan the uploaded object if the row insert fails.
    if (storagePath) await supabase.storage.from('submissions').remove([storagePath]);
    return { error: error.message };
  }

  revalidatePath('/submit');
  revalidatePath('/admin/submissions');
  return { notice: 'Submitted. An admin will review it before it appears on the site.' };
}

export async function reviewSubmission(
  id: string, status: 'approved' | 'rejected', note: string
): Promise<{ ok: boolean; error?: string }> {
  const profile = await getProfile();
  if (!profile || profile.role !== 'admin') return { ok: false, error: 'Admin access required.' };

  const supabase = await createClient();
  // reviewed_by / reviewed_at are stamped by a database trigger, not here — the
  // client cannot claim someone else approved it.
  const { error } = await supabase
    .from('submissions')
    .update({ status, review_note: note || null })
    .eq('id', id);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/admin/submissions');
  revalidatePath('/showcase');
  return { ok: true };
}
