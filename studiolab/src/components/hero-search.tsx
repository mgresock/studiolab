'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Search, ArrowRight, Loader2, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

type Hit = { id: string; title: string; collection: string; snippet: string };

const SUGGESTIONS = ['transmedia knowledge', 'spiritual design exercise', 'worlding', 'doom scrolling'];

/**
 * Centred search over the corpus, styled as a glass surface sitting on the
 * blackboard hero. Suggestions appear inline as you type; Enter goes to the full
 * library results.
 */
export function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);

  const trimmed = q.trim();
  const searchable = trimmed.length >= 2;

  useEffect(() => {
    if (!searchable) return;
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: ctrl.signal });
        const data = await res.json();
        setHits(data.hits ?? []);
        setOpen(true);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setHits([]);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => { clearTimeout(id); ctrl.abort(); };
  }, [trimmed, searchable]);

  // Dismiss the suggestion sheet on an outside click.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, []);

  const shown = searchable ? hits : [];

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (active >= 0 && shown[active]) { router.push(`/library/${shown[active].id}`); return; }
    if (trimmed) router.push(`/library?q=${encodeURIComponent(trimmed)}`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, shown.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setActive((i) => Math.max(i - 1, -1)); }
    if (e.key === 'Escape')    { setOpen(false); setActive(-1); }
  }

  return (
    <div ref={boxRef} className="relative mx-auto w-full max-w-2xl">
      <form onSubmit={submit}>
        <div
          className={cn(
            'flex items-center gap-3 rounded-full px-5 py-3.5',
            'border border-white/30 bg-white/12 backdrop-blur-xl backdrop-saturate-150',
            'shadow-[0_8px_32px_-8px_rgba(0,0,0,0.45)]',
            'transition-[background-color,border-color] duration-[var(--dur)] ease-[var(--ease-out)]',
            'focus-within:border-white/55 focus-within:bg-white/20'
          )}
        >
          <Search size={19} className="shrink-0 text-white/75" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(-1); }}
            onKeyDown={onKeyDown}
            onFocus={() => searchable && setOpen(true)}
            type="search"
            placeholder="Search 30 documents, 325,000 words…"
            aria-label="Search the research library"
            autoComplete="off"
            className="w-full bg-transparent text-[16px] text-white outline-none placeholder:text-white/55"
          />
          {loading && <Loader2 size={16} className="shrink-0 animate-spin text-white/70" aria-label="Searching" />}
          <button
            type="submit"
            aria-label="Search"
            className="shrink-0 rounded-full bg-white/20 p-2 text-white transition-colors duration-[var(--dur)] hover:bg-white/30 active:scale-95 cursor-pointer"
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </form>

      {open && shown.length > 0 && (
        <ul
          className="glass-thick animate-materialize absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-[var(--radius-xl)] p-1.5 text-left"
          role="listbox"
          aria-label="Search suggestions"
        >
          {shown.map((h, i) => (
            <li key={h.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => router.push(`/library/${h.id}`)}
                className={cn(
                  'flex w-full items-start gap-2.5 rounded-[var(--radius)] px-3 py-2 text-left cursor-pointer',
                  i === active ? 'bg-fg/8' : 'hover:bg-fg/8'
                )}
              >
                <FileText size={14} className="mt-0.5 shrink-0 text-accent-text" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="on-glass block truncate text-[13.5px]">{h.title}</span>
                  <span className="block truncate text-[11.5px] text-fg-muted">{h.snippet}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!q && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQ(s)}
              className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12.5px] text-white/85 backdrop-blur-md transition-colors duration-[var(--dur)] hover:bg-white/20 cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
