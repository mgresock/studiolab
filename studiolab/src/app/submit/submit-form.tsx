'use client';

import { useActionState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { submitWork, type SubmitState } from './actions';
import { cn } from '@/lib/utils';

const field =
  'w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-3 py-2.5 text-[14.5px] outline-none transition-colors duration-[var(--dur)] focus:border-ring';

const KINDS = ['essay', 'zine', 'poster', 'comic', 'video', 'data', 'other'] as const;

export function SubmitForm() {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitWork, {});

  // A successful submit changes the key, which remounts the form with empty
  // fields — clearing it without touching a ref during render. Also prevents a
  // second click from re-submitting the same work.
  return (
    <form key={state.notice ?? 'new'} action={action} className="space-y-4">
      <div>
        <label htmlFor="title" className="eyebrow mb-1.5 block">Title *</label>
        <input id="title" name="title" required maxLength={200} className={field} placeholder="Zine: Attention and the Interface" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="course" className="eyebrow mb-1.5 block">Course</label>
          <input id="course" name="course" className={field} placeholder="Writing Seminar S26" />
        </div>
        <div>
          <label htmlFor="kind" className="eyebrow mb-1.5 block">Kind</label>
          <select id="kind" name="kind" defaultValue="other" className={cn(field, 'cursor-pointer')}>
            {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="eyebrow mb-1.5 block">Description</label>
        <textarea id="description" name="description" rows={3} maxLength={2000}
          className={cn(field, 'resize-y')} placeholder="What is it, and what were you exploring?" />
      </div>

      <div>
        <label htmlFor="file" className="eyebrow mb-1.5 block">File</label>
        <input
          id="file" name="file" type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.md,.txt"
          className={cn(field, 'cursor-pointer file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-accent-soft file:px-3 file:py-1 file:text-[12.5px] file:font-bold file:text-accent-text')}
        />
        <p className="mt-1.5 text-[12px] text-fg-subtle">PDF, PNG, JPEG, WebP, Markdown, or text. Max 25 MB.</p>
      </div>

      <div>
        <label htmlFor="link_url" className="eyebrow mb-1.5 block">…or a link</label>
        <input id="link_url" name="link_url" type="url" className={field} placeholder="https://…" />
      </div>

      {state.error && (
        <p role="alert" className="rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 px-3 py-2 text-[13px] text-destructive">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p role="status" className="rounded-[var(--radius)] border border-success/40 bg-success/10 px-3 py-2 text-[13px] text-success">
          {state.notice}
        </p>
      )}

      <button
        type="submit" disabled={pending}
        className="press sheen inline-flex items-center gap-2 rounded-full bg-accent-text px-4 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-md)] hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? <><Loader2 size={15} className="animate-spin" /> Uploading…</> : <><Upload size={15} /> Submit for review</>}
      </button>
    </form>
  );
}
