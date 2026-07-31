'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, CornerDownLeft, FileText, Loader2 } from 'lucide-react';
import { WORKSPACE, SITE_NAV } from '@/lib/nav';
import { cn } from '@/lib/utils';

type DocHit = { id: string; title: string; collection: string; snippet: string };
type Row =
  | { kind: 'page'; label: string; sub: string; href: string; snippet?: undefined }
  | { kind: 'doc'; label: string; sub: string; href: string; snippet: string };

const PAGES: Row[] = [
  ...SITE_NAV.map((n) => ({ kind: 'page' as const, label: n.label, sub: 'Site', href: n.href })),
  ...WORKSPACE.map((n) => ({ kind: 'page' as const, label: n.label, sub: n.blurb, href: n.href })),
];

/**
 * Outer shell owns only the open flag. The panel is a separate component so closing
 * unmounts it and its state resets for free — no reset-on-close effect, which would
 * mean setState inside an effect.
 *
 * No open/close animation by design: this is keyboard-triggered many times a session,
 * and animating a shortcut makes it feel laggy.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;
  return <Panel onClose={() => setOpen(false)} />;
}

function Panel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [docs, setDocs] = useState<DocHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const trimmed = q.trim();
  const searchable = trimmed.length >= 2;

  useEffect(() => { inputRef.current?.focus(); }, []);

  // Debounced corpus search. Aborts in-flight requests so a fast typist never gets
  // an older response landing after a newer one.
  useEffect(() => {
    if (!searchable) return;
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: ctrl.signal });
        const data = await res.json();
        setDocs(data.hits ?? []);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setDocs([]);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => { clearTimeout(id); ctrl.abort(); };
  }, [trimmed, searchable]);

  const needle = trimmed.toLowerCase();
  const pageRows = needle
    ? PAGES.filter((p) => p.label.toLowerCase().includes(needle) || p.sub.toLowerCase().includes(needle))
    : PAGES.slice(0, 6);

  // Derived, not stored — stale results can't leak through when the query shrinks.
  const docRows: Row[] = searchable
    ? docs.map((d) => ({ kind: 'doc', label: d.title, sub: d.collection, href: `/library/${d.id}`, snippet: d.snippet }))
    : [];
  const rows = [...pageRows, ...docRows];

  const go = useCallback((href: string) => { onClose(); router.push(href); }, [router, onClose]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, rows.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && rows[active]) { e.preventDefault(); go(rows[active].href); }
  }

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-[2px]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Search"
    >
      {/* Largest floating surface in the app -> thickest material. It
          materializes (blur + scale together) rather than fading like paint. */}
      <div className="glass-thick animate-materialize w-full max-w-xl overflow-hidden rounded-[var(--radius-xl)]">
        <div className="flex items-center gap-2.5 border-b border-border px-3.5">
          <Search size={16} className="shrink-0 text-fg-subtle" aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            placeholder="Search pages and 30 documents…"
            aria-label="Search pages and documents"
            className="w-full bg-transparent py-3.5 text-[15px] outline-none placeholder:text-fg-subtle"
          />
          {loading && <Loader2 size={14} className="shrink-0 animate-spin text-fg-subtle" />}
          <kbd className="shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle">esc</kbd>
        </div>

        <ul ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5" role="listbox" aria-label="Results">
          {rows.length === 0 && (
            <li className="px-3 py-8 text-center text-[13px] text-fg-subtle">
              {loading ? 'Searching…' : `No matches for “${trimmed}”`}
            </li>
          )}
          {rows.map((r, i) => (
            <li key={`${r.kind}-${r.href}-${i}`} role="option" aria-selected={i === active} data-active={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.href)}
                className={cn(
                  'flex w-full items-start gap-2.5 rounded-[var(--radius)] px-2.5 py-2 text-left cursor-pointer',
                  i === active ? 'bg-bg-sunken' : 'hover:bg-bg-sunken'
                )}
              >
                {r.kind === 'doc'
                  ? <FileText size={14} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  : <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-bold">{r.label}</span>
                  <span className="block truncate text-[11.5px] text-fg-subtle">
                    {r.kind === 'doc' ? r.snippet : r.sub}
                  </span>
                </span>
                {i === active && <CornerDownLeft size={12} className="mt-1 shrink-0 text-fg-subtle" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3 border-t border-border px-3.5 py-2 text-[11px] text-fg-subtle">
          <span><kbd className="font-mono">↑↓</kbd> navigate</span>
          <span><kbd className="font-mono">↵</kbd> open</span>
          {docRows.length > 0 && <span className="ml-auto">{docRows.length} document matches</span>}
        </div>
      </div>
    </div>
  );
}
