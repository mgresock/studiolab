import Link from 'next/link';
import { createClient, getProfile } from '@/lib/supabase/server';
import { PageHeader, Card, Badge } from '@/components/ui';
import { SubmitForm } from './submit-form';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Submit work' };

const TONE = { pending: 'accent', approved: 'success', rejected: 'danger' } as const;

export default async function SubmitPage() {
  const profile = await getProfile();

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <PageHeader eyebrow="Student portal" title="Submit work" />
        <Card className="p-5">
          <p className="text-[14.5px] leading-relaxed">
            You need an account to submit work.{' '}
            <Link href="/login" className="font-bold text-accent-text hover:underline">Sign in or create one</Link>.
          </p>
        </Card>
      </div>
    );
  }

  const supabase = await createClient();
  // RLS returns only this user's rows (plus approved ones) — no author filter
  // needed here, but being explicit keeps the query honest.
  const { data: mine } = await supabase
    .from('submissions')
    .select('id, title, kind, status, review_note, created_at')
    .eq('author', profile.id)
    .order('created_at', { ascending: false });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Student portal"
        title="Submit work"
        description="Upload a file or link to your work. An admin reviews every submission before it appears anywhere on the site."
      />

      {profile.role === 'guest' ? (
        <Card className="border-accent/40 bg-accent-soft p-4">
          <p className="text-[13.5px] leading-relaxed">
            Your account is a <strong>guest</strong> account. Submissions are open to lab members —
            ask Prof. McKenzie to upgrade your access.
          </p>
        </Card>
      ) : (
        <SubmitForm />
      )}

      <section className="mt-12">
        <h2 className="font-display text-xl">Your submissions</h2>
        {!mine?.length ? (
          <p className="mt-3 text-[14px] text-fg-subtle">Nothing submitted yet.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {mine.map((s) => (
              <li key={s.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TONE[s.status as keyof typeof TONE]}>{s.status}</Badge>
                    <span className="text-[13.5px] font-bold">{s.title}</span>
                    <span className="ml-auto text-[11.5px] text-fg-subtle">{formatDate(s.created_at)}</span>
                  </div>
                  {s.review_note && (
                    <p className="mt-2 border-l-2 border-border pl-3 text-[13px] text-fg-muted">
                      <span className="font-bold">Reviewer note:</span> {s.review_note}
                    </p>
                  )}
                  {s.status === 'pending' && (
                    <p className="mt-2 text-[12.5px] text-fg-subtle">Awaiting admin review — not visible on the site yet.</p>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
