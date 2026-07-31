import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/ui';
import { ReviewQueue, type Row } from './review-queue';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Review submissions' };

export default async function AdminSubmissionsPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from('submissions')
    .select('id, title, description, course, kind, storage_path, file_name, link_url, status, review_note, created_at, profiles:author (name, initials)')
    .order('created_at', { ascending: false });

  /*
    The `submissions` bucket is private, so an admin can't just link to the file
    path. Mint a short-lived signed URL per row instead — the URL expires in an
    hour and is generated per request, so it can't be shared onward for long.
  */
  const rows: Row[] = await Promise.all(
    (data ?? []).map(async (s) => {
      let signed: string | null = null;
      if (s.storage_path) {
        const { data: sig } = await supabase.storage
          .from('submissions')
          .createSignedUrl(s.storage_path, 60 * 60);
        signed = sig?.signedUrl ?? null;
      }
      const p = s.profiles as unknown as { name?: string; initials?: string } | null;
      return {
        id: s.id,
        title: s.title,
        description: s.description,
        course: s.course,
        kind: s.kind,
        file_name: s.file_name,
        link_url: s.link_url,
        signed_url: signed,
        status: s.status,
        review_note: s.review_note,
        created_at: s.created_at,
        author_name: p?.name ?? 'Unknown',
        author_initials: p?.initials ?? '??',
      };
    })
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Student submissions"
        description="Nothing appears on the public site until you approve it. Rejection is reversible — the work stays in the queue."
      />
      <ReviewQueue rows={rows} />
    </div>
  );
}
