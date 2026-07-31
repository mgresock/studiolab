'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Search, X, Loader2 } from 'lucide-react';

/**
 * URL-driven search box for the small in-page collections.
 *
 * Deliberately not the BM25 engine from `src/lib/search.ts`. That indexes 1,859
 * chunks of PDF text and earns its ranking machinery; a page of a few dozen rows
 * does not. Matching happens server-side in the page — see `matchesQuery`.
 */
export function FilterSearch({
  initialQuery, basePath, placeholder, count, noun,
}: {
  initialQuery: string;
  basePath: string;
  placeholder: string;
  count: number;
  noun: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  const first = useRef(true);

  // Render-phase sync so the field follows the URL (back button, cleared filter)
  // without an effect that would cascade an extra render.
  const [prevQuery, setPrevQuery] = useState(initialQuery);
  if (initialQuery !== prevQuery) {
    setPrevQuery(initialQuery);
    setValue(initialQuery);
  }

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (value === initialQuery) return;

    const id = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (value.trim()) next.set('q', value.trim());
      else next.delete('q');
      const qs = next.toString();
      startTransition(() => router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false }));
    }, 220);

    return () => clearTimeout(id);
  }, [value, initialQuery, params, router, basePath]);

  return (
    <div>
      <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
        <label htmlFor="filter-q" className="sr-only">{placeholder}</label>
        <input
          id="filter-q"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="glass-thin w-full rounded-full py-2.5 pl-11 pr-11 text-[14.5px] outline-none placeholder:text-fg-subtle focus:border-ring"
        />
        {pending ? (
          <Loader2 size={15} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-fg-subtle" aria-hidden="true" />
        ) : value ? (
          <button
            type="button"
            onClick={() => setValue('')}
            aria-label="Clear search"
            className="press absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-fg-subtle hover:bg-bg-sunken hover:text-fg"
          >
            <X size={15} />
          </button>
        ) : null}
      </div>

      <p className="mt-3 text-sm text-fg-muted" aria-live="polite">
        {count} {noun}{count === 1 ? '' : 's'}{initialQuery && <> matching “{initialQuery}”</>}
      </p>
    </div>
  );
}
