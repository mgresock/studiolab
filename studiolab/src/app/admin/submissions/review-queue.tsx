'use client';

import { useState, useTransition } from 'react';
import { Check, X, Loader2, ExternalLink, FileText } from 'lucide-react';
import { reviewSubmission } from '@/app/submit/actions';
import { Card, Badge, Avatar } from '@/components/ui';
import { formatDate, cn } from '@/lib/utils';

export type Row = {
  id: string;
  title: string;
  description: string | null;
  course: string | null;
  kind: string;
  file_name: string | null;
  link_url: string | null;
  signed_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  review_note: string | null;
  created_at: string;
  author_name: string;
  author_initials: string;
};

const TONE = { pending: 'accent', approved: 'success', rejected: 'danger' } as const;

export function ReviewQueue({ rows }: { rows: Row[] }) {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const shown = filter === 'pending' ? rows.filter((r) => r.status === 'pending') : rows;
  const pendingCount = rows.filter((r) => r.status === 'pending').length;

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {([['pending', `Pending (${pendingCount})`], ['all', `All (${rows.length})`]] as const).map(([k, label]) => (
          <button
            key={k} type="button" onClick={() => setFilter(k)}
            className={cn(
              'press rounded-full border px-3 py-1 text-[12.5px] font-bold',
              filter === k ? 'border-accent bg-accent-text text-white' : 'border-border text-fg-muted hover:border-border-strong'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong py-12 text-center text-fg-subtle">
          {filter === 'pending' ? 'Nothing awaiting review.' : 'No submissions yet.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {shown.map((r) => <Item key={r.id} row={r} />)}
        </ul>
      )}
    </>
  );
}

function Item({ row }: { row: Row }) {
  const [note, setNote] = useState('');
  const [status, setStatus] = useState(row.status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function decide(next: 'approved' | 'rejected') {
    setError(null);
    startTransition(async () => {
      const res = await reviewSubmission(row.id, next, note);
      if (res.ok) setStatus(next);
      else setError(res.error ?? 'Something went wrong.');
    });
  }

  return (
    <li>
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={TONE[status]}>{status}</Badge>
          <Badge>{row.kind}</Badge>
          <span className="ml-auto text-[11.5px] text-fg-subtle">{formatDate(row.created_at)}</span>
        </div>

        <h2 className="mt-2 font-display text-xl font-bold leading-snug">{row.title}</h2>
        {row.course && <p className="eyebrow mt-1">{row.course}</p>}
        {row.description && (
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">{row.description}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Avatar initials={row.author_initials} className="h-6 w-6 text-[9px]" />
          <span className="text-[12px] text-fg-subtle">{row.author_name}</span>

          {row.signed_url && (
            <a
              href={row.signed_url} target="_blank" rel="noopener noreferrer"
              className="press glass-thin inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold"
            >
              <FileText size={12} /> {row.file_name ?? 'file'} <ExternalLink size={10} />
            </a>
          )}
          {row.link_url && (
            <a
              href={row.link_url} target="_blank" rel="noopener noreferrer"
              className="press glass-thin inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold"
            >
              Link <ExternalLink size={10} />
            </a>
          )}
        </div>

        {status === 'pending' ? (
          <div className="mt-4 border-t border-border pt-3">
            <label htmlFor={`note-${row.id}`} className="eyebrow mb-1.5 block">Note to the student (optional)</label>
            <input
              id={`note-${row.id}`} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="Why approved, or what to change…"
              className="w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-3 py-2 text-[13.5px] outline-none focus:border-ring"
            />
            <div className="mt-2.5 flex gap-2">
              <button
                type="button" onClick={() => decide('approved')} disabled={pending}
                className="press inline-flex items-center gap-1.5 rounded-full bg-success px-3.5 py-1.5 text-[13px] font-bold text-white disabled:opacity-60"
              >
                {pending ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Approve
              </button>
              <button
                type="button" onClick={() => decide('rejected')} disabled={pending}
                className="press inline-flex items-center gap-1.5 rounded-full border border-destructive/50 px-3.5 py-1.5 text-[13px] font-bold text-destructive disabled:opacity-60"
              >
                <X size={13} /> Reject
              </button>
            </div>
            {error && <p role="alert" className="mt-2 text-[12.5px] text-destructive">{error}</p>}
          </div>
        ) : (
          row.review_note && (
            <p className="mt-3 border-t border-border pt-3 text-[13px] text-fg-muted">
              <span className="font-bold">Note:</span> {row.review_note}
            </p>
          )
        )}
      </Card>
    </li>
  );
}
