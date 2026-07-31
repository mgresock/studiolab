'use client';

import { useState, useTransition } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { toggleRsvp } from '@/app/actions';
import { cn } from '@/lib/utils';

/**
 * RSVP toggle. The count updates locally on click and reverts if the write
 * fails, so the button responds immediately without lying about the outcome.
 */
export function RsvpButton({
  eventId, going, count, signedIn,
}: { eventId: string; going: boolean; count: number; signedIn: boolean }) {
  const [on, setOn] = useState(going);
  const [n, setN] = useState(count);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function click() {
    if (!signedIn) { setError('Sign in to RSVP.'); return; }
    setError(null);
    setOn((v) => !v);
    setN((v) => v + (on ? -1 : 1));
    startTransition(async () => {
      const res = await toggleRsvp(eventId);
      if (res.error) { setOn(going); setN(count); setError(res.error); }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-[11.5px] text-fg-subtle">{n > 0 ? `${n} attending` : 'Be the first'}</span>
      <button
        type="button"
        onClick={click}
        aria-pressed={on}
        disabled={pending}
        className={cn(
          'press ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold transition-colors duration-[var(--dur)]',
          on
            ? 'border-success bg-success/10 text-success'
            : 'border-border-strong hover:bg-bg-sunken'
        )}
      >
        {pending ? <Loader2 size={11} className="animate-spin" /> : on ? <Check size={11} /> : null}
        {on ? 'Going' : 'RSVP'}
      </button>
      {error && <span role="alert" className="text-[11px] text-destructive">{error}</span>}
    </div>
  );
}
