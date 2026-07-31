'use client';

import { useState, useTransition } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { createPage } from '@/app/p/actions';

export function NewPageForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(fd) => {
        setError(null);
        startTransition(async () => {
          const res = await createPage(fd);
          if (!res.ok) setError(res.error);
        });
      }}
      className="flex flex-wrap items-start gap-2"
    >
      <div className="min-w-[16rem] flex-1">
        <label htmlFor="title" className="sr-only">New page title</label>
        <input
          id="title" name="title" required placeholder="New page title…"
          className="w-full rounded-full border border-border bg-bg-elevated px-4 py-2 text-[14px] outline-none transition-colors duration-[var(--dur)] focus:border-ring"
        />
        {error && <p role="alert" className="mt-1.5 text-[12.5px] text-destructive">{error}</p>}
      </div>
      <button
        type="submit" disabled={pending}
        className="press sheen inline-flex items-center gap-1.5 rounded-full bg-accent-text px-4 py-2 text-[13px] font-bold text-white hover:bg-accent disabled:opacity-60"
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Create page
      </button>
    </form>
  );
}
