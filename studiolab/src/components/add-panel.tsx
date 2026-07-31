'use client';

import { useActionState, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Plus, X, Loader2 } from 'lucide-react';
import type { FormState } from '@/app/actions';
import { cn } from '@/lib/utils';

/** Shared field styling, exported so each page's inputs match without a wrapper each. */
export const field =
  'w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-3 py-2 text-[14px] outline-none transition-colors duration-[var(--dur)] focus:border-ring';

export function Field({
  label, name, hint, children, ...input
}: {
  label: string; name: string; hint?: string; children?: ReactNode;
} & React.ComponentProps<'input'>) {
  return (
    <div>
      <label htmlFor={name} className="eyebrow mb-1.5 block">{label}</label>
      {children ?? <input id={name} name={name} className={field} {...input} />}
      {hint && <p className="mt-1 text-[11.5px] text-fg-subtle">{hint}</p>}
    </div>
  );
}

/**
 * Collapsed "add" affordance that expands into a form posting to a server action.
 *
 * Signed-out visitors get a sign-in link rather than a form that would fail at
 * the RLS layer — the check here is a courtesy, not the boundary.
 *
 * On success the form is remounted via `key`, which clears every field without
 * touching a ref during render.
 */
export function AddPanel({
  label, title, action, signedIn, defaultOpen = false, children,
}: {
  label: string;
  title: string;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  signedIn: boolean;
  /** Start expanded — used when the page was reached by a "define this" link. */
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});

  if (!signedIn) {
    return (
      <p className="mb-5 rounded-[var(--radius-lg)] border border-dashed border-border-strong px-4 py-3 text-[13.5px] text-fg-muted">
        <Link href="/login" className="font-bold text-accent-text hover:underline">Sign in</Link>
        {' '}to {label.toLowerCase()}.
      </p>
    );
  }

  if (!open) {
    return (
      <div className="mb-5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="press lift inline-flex items-center gap-1.5 rounded-full bg-accent-text px-3.5 py-2 text-[13px] font-bold text-white shadow-[var(--shadow-md)] hover:bg-accent"
        >
          <Plus size={14} /> {label}
        </button>
        {state.notice && (
          <p role="status" className="mt-2 text-[13px] font-bold text-success">{state.notice}</p>
        )}
      </div>
    );
  }

  return (
    <form
      key={state.notice ?? 'new'}
      action={formAction}
      className="glass-thin mb-5 rounded-[var(--radius-lg)] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="press rounded-full p-1.5 text-fg-subtle hover:bg-bg-sunken hover:text-fg"
        >
          <X size={15} />
        </button>
      </div>

      <div className="space-y-3">{children}</div>

      {state.error && (
        <p role="alert" className="mt-3 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 px-3 py-2 text-[13px] text-destructive">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={cn(
          'press sheen mt-3 inline-flex items-center gap-2 rounded-full bg-accent-text px-4 py-2 text-[13px] font-bold text-white',
          'shadow-[var(--shadow-md)] hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60'
        )}
      >
        {pending ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : <>{label}</>}
      </button>
    </form>
  );
}
