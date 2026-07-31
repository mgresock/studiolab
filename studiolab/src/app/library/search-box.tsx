'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const EXAMPLES = ['spiritual design exercise', 'transmedia knowledge', 'doom scrolling', 'Turing test'];

export function SearchBox({
  initialQuery, collections, activeCollection,
}: { initialQuery: string; collections: string[]; activeCollection?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const first = useRef(true);

  // Keep the field in sync when the URL changes from outside (back button).
  // Adjusted during render rather than in an effect — React's documented pattern for
  // deriving state from a changed prop, and it avoids a cascading re-render.
  const [prevQuery, setPrevQuery] = useState(initialQuery);
  if (initialQuery !== prevQuery) {
    setPrevQuery(initialQuery);
    setValue(initialQuery);
  }

  // Debounced push. Skips the first run so landing on ?q=… doesn't re-navigate.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (value === initialQuery) return;

    const id = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (value.trim()) next.set('q', value.trim());
      else next.delete('q');
      startTransition(() => router.replace(`/library?${next.toString()}`, { scroll: false }));
    }, 250);

    return () => clearTimeout(id);
  }, [value, initialQuery, params, router]);

  function setCollection(c?: string) {
    const next = new URLSearchParams(params.toString());
    if (c) next.set('collection', c);
    else next.delete('collection');
    startTransition(() => router.replace(`/library?${next.toString()}`, { scroll: false }));
  }

  return (
    <div>
      <div className="relative">
        <Search
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle"
        />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search the full text of every document…"
          aria-label="Search the research library"
          autoComplete="off"
          className={cn(
            'w-full rounded-[var(--radius-lg)] border border-border bg-bg-elevated',
            'py-3 pl-11 pr-20 text-[15px] outline-none',
            'placeholder:text-fg-subtle',
            'focus:border-ring transition-colors duration-[var(--dur)]'
          )}
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
          {pending && <Loader2 size={15} className="animate-spin text-fg-subtle" aria-label="Searching" />}
          {value && (
            <button
              type="button"
              onClick={() => { setValue(''); inputRef.current?.focus(); }}
              aria-label="Clear search"
              className="rounded p-1 text-fg-subtle hover:bg-bg-sunken hover:text-fg cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCollection(undefined)}
          className={cn(
            'rounded-full border px-2.5 py-1 text-[12px] font-bold cursor-pointer transition-colors duration-[var(--dur)]',
            !activeCollection ? 'border-primary bg-primary text-on-primary' : 'border-border text-fg-muted hover:border-border-strong'
          )}
        >
          All
        </button>
        {collections.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCollection(c)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[12px] font-bold cursor-pointer transition-colors duration-[var(--dur)]',
              activeCollection === c ? 'border-primary bg-primary text-on-primary' : 'border-border text-fg-muted hover:border-border-strong'
            )}
          >
            {c}
          </button>
        ))}

        {!value && (
          <>
            <span className="ml-1 text-[12px] text-fg-subtle">Try:</span>
            {EXAMPLES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setValue(e)}
                className="rounded-full border border-dashed border-border-strong px-2.5 py-1 text-[12px] text-fg-muted hover:text-fg cursor-pointer transition-colors duration-[var(--dur)]"
              >
                {e}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
