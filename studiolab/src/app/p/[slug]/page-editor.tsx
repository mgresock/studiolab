'use client';

import { useState, useTransition, useRef, useEffect } from 'react';
import {
  Pencil, Eye, Plus, Trash2, ChevronUp, ChevronDown, Check, Loader2, X, Globe, EyeOff,
} from 'lucide-react';
import type { Block, BlockType, Page, ScheduleRow } from '@/lib/blocks';
import { BLOCK_LABELS, BLOCK_ORDER } from '@/lib/blocks';
import { BlockView } from '@/components/block-render';
import { addBlock, deleteBlock, moveBlock, updateBlock, setPublished } from '../actions';
import { cn } from '@/lib/utils';

/**
 * Visual page editor.
 *
 * Only mounted when the server has already confirmed the viewer is an admin —
 * this component is never sent to a non-admin. That is a payload decision, not
 * the security boundary: every action re-checks the role server-side and RLS
 * blocks the write regardless.
 */
export function PageEditor({ page, blocks: initial }: { page: Page; blocks: Block[] }) {
  const [editing, setEditing] = useState(false);
  const [blocks, setBlocks] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [published, setPub] = useState(page.published);

  // Server components re-render with fresh blocks after revalidatePath; adopt
  // them during render rather than in an effect (avoids a cascading re-render).
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial !== prevInitial) {
    setPrevInitial(initial);
    setBlocks(initial);
  }

  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error);
      else setSavedAt(Date.now());
    });
  }

  function patch(blockId: string, content: Record<string, unknown>) {
    setBlocks((bs) => bs.map((b) => (b.id === blockId ? { ...b, content } : b)));
    run(() => updateBlock(page.id, page.slug, blockId, content));
  }

  return (
    <div>
      {/* Editor bar. Sticky under the header so controls stay reachable on a
          long page — glass so page content reads through it. */}
      <div className="glass sticky top-14 z-30 mb-6 flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] px-3 py-2">
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-pressed={editing}
          className={cn(
            'press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold',
            editing ? 'bg-accent-text text-white' : 'glass-thin hover:border-border-strong'
          )}
        >
          {editing ? <><Eye size={14} /> Preview</> : <><Pencil size={14} /> Edit page</>}
        </button>

        <button
          type="button"
          onClick={() => { setPub(!published); run(() => setPublished(page.id, page.slug, !published)); }}
          className="press glass-thin inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold"
        >
          {published ? <><Globe size={14} className="text-success" /> Published</> : <><EyeOff size={14} /> Draft</>}
        </button>

        <span className="ml-auto flex items-center gap-2 text-[12px] text-fg-subtle">
          {pending && <><Loader2 size={13} className="animate-spin" /> Saving…</>}
          {!pending && savedAt && <><Check size={13} className="text-success" /> Saved</>}
        </span>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 px-3 py-2 text-[13px] text-destructive">
          {error}
        </p>
      )}

      {!published && (
        <p className="mb-4 rounded-[var(--radius)] border border-accent/30 bg-accent-soft px-3 py-2 text-[13px]">
          <strong className="text-accent-text">Draft.</strong> Only admins can see this page until you publish it.
        </p>
      )}

      {editing && <AddBar onAdd={(t) => run(() => addBlock(page.id, page.slug, t, 0))} />}

      {blocks.map((block, i) => (
        <div key={block.id}>
          <div
            className={cn(
              'group relative',
              editing && 'rounded-[var(--radius-lg)] border border-dashed border-transparent px-3 -mx-3 transition-colors duration-[var(--dur)] hover:border-border-strong'
            )}
          >
            {editing && (
              <div className="absolute right-1 top-1 z-10 flex gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                <IconBtn label="Move up" disabled={i === 0}
                  onClick={() => run(() => moveBlock(page.id, page.slug, block.id, 'up'))}>
                  <ChevronUp size={14} />
                </IconBtn>
                <IconBtn label="Move down" disabled={i === blocks.length - 1}
                  onClick={() => run(() => moveBlock(page.id, page.slug, block.id, 'down'))}>
                  <ChevronDown size={14} />
                </IconBtn>
                <IconBtn label="Delete block" destructive
                  onClick={() => {
                    setBlocks((bs) => bs.filter((b) => b.id !== block.id));
                    run(() => deleteBlock(page.id, page.slug, block.id));
                  }}>
                  <Trash2 size={14} />
                </IconBtn>
              </div>
            )}

            {editing
              ? <BlockEditor block={block} onChange={(c) => patch(block.id, c)} />
              : <BlockView block={block} />}
          </div>

          {editing && <AddBar onAdd={(t) => run(() => addBlock(page.id, page.slug, t, i + 1))} />}
        </div>
      ))}

      {blocks.length === 0 && !editing && (
        <p className="py-12 text-center text-fg-subtle">This page has no content yet.</p>
      )}
    </div>
  );
}

function IconBtn({
  children, label, onClick, disabled, destructive,
}: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; destructive?: boolean }) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={cn(
        'press glass-thin rounded-[var(--radius)] p-1.5 disabled:cursor-not-allowed disabled:opacity-35',
        destructive ? 'text-destructive hover:border-destructive/50' : 'text-fg-muted hover:text-fg'
      )}
    >
      {children}
    </button>
  );
}

/** Collapsed "+" that expands into a block-type picker. */
function AddBar({ onAdd }: { onAdd: (t: BlockType) => void }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <div className="group/add relative flex h-6 items-center justify-center">
        <span className="absolute inset-x-0 top-1/2 h-px bg-border opacity-0 transition-opacity duration-150 group-hover/add:opacity-100" aria-hidden="true" />
        <button
          type="button" onClick={() => setOpen(true)} aria-label="Add a block here"
          className="press glass-thin relative z-10 rounded-full p-1 text-fg-subtle opacity-0 transition-opacity duration-150 hover:text-accent-text group-hover/add:opacity-100 focus-visible:opacity-100"
        >
          <Plus size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="glass animate-materialize my-2 flex flex-wrap items-center gap-1.5 rounded-[var(--radius-lg)] p-2">
      {BLOCK_ORDER.map((t) => (
        <button
          key={t} type="button"
          onClick={() => { onAdd(t); setOpen(false); }}
          className="press rounded-full border border-border px-2.5 py-1 text-[12.5px] font-bold hover:border-accent hover:text-accent-text"
        >
          {BLOCK_LABELS[t]}
        </button>
      ))}
      <button
        type="button" onClick={() => setOpen(false)} aria-label="Cancel"
        className="press ml-auto rounded-full p-1 text-fg-subtle hover:text-fg"
      >
        <X size={14} />
      </button>
    </div>
  );
}

// ── Per-type editors ─────────────────────────────────────────────────────────

const field =
  'w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-2.5 py-1.5 text-[13.5px] outline-none transition-colors duration-[var(--dur)] focus:border-ring';

function BlockEditor({ block, onChange }: { block: Block; onChange: (c: Record<string, unknown>) => void }) {
  const c = block.content;
  const s = (k: string, fb = '') => (typeof c[k] === 'string' ? (c[k] as string) : fb);

  switch (block.type) {
    case 'heading':
      return (
        <Row label="Heading">
          <div className="flex gap-2">
            <AutoInput value={s('text')} onCommit={(v) => onChange({ ...c, text: v })} className={cn(field, 'font-display text-lg')} />
            <select
              value={c.level === 3 ? 3 : 2}
              onChange={(e) => onChange({ ...c, level: Number(e.target.value) })}
              aria-label="Heading level"
              className={cn(field, 'w-20 shrink-0 cursor-pointer')}
            >
              <option value={2}>H2</option>
              <option value={3}>H3</option>
            </select>
          </div>
        </Row>
      );

    case 'text':
      return (
        <Row label="Text">
          <AutoTextarea value={s('text')} rows={4} onCommit={(v) => onChange({ ...c, text: v })} />
        </Row>
      );

    case 'callout':
      return (
        <Row label="Callout">
          <div className="flex gap-2">
            <AutoTextarea value={s('text')} rows={2} onCommit={(v) => onChange({ ...c, text: v })} />
            <select
              value={s('tone', 'accent')}
              onChange={(e) => onChange({ ...c, tone: e.target.value })}
              aria-label="Callout tone"
              className={cn(field, 'w-28 shrink-0 cursor-pointer self-start')}
            >
              <option value="accent">Accent</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
            </select>
          </div>
        </Row>
      );

    case 'image':
      return (
        <Row label="Image">
          <div className="space-y-2">
            <AutoInput value={s('url')} placeholder="https://…" onCommit={(v) => onChange({ ...c, url: v })} className={field} />
            <AutoInput value={s('alt')} placeholder="Alt text (describe the image)" onCommit={(v) => onChange({ ...c, alt: v })} className={field} />
            <AutoInput value={s('caption')} placeholder="Caption (optional)" onCommit={(v) => onChange({ ...c, caption: v })} className={field} />
            {s('url') && <BlockView block={block} />}
            {!s('alt') && s('url') && (
              <p className="text-[12px] text-destructive">Alt text is required for screen readers.</p>
            )}
          </div>
        </Row>
      );

    case 'schedule': {
      const rows: ScheduleRow[] = Array.isArray(c.rows) ? (c.rows as ScheduleRow[]) : [];
      const setRows = (next: ScheduleRow[]) => onChange({ ...c, rows: next });
      return (
        <Row label="Schedule table">
          <div className="space-y-1.5">
            {rows.map((r, i) => (
              <div key={i} className="flex flex-wrap items-start gap-1.5">
                {(['week', 'date', 'topic', 'readings', 'due'] as const).map((k) => (
                  <AutoInput
                    key={k}
                    value={typeof r?.[k] === 'string' ? r[k] : ''}
                    placeholder={k}
                    onCommit={(v) => setRows(rows.map((row, j) => (j === i ? { ...row, [k]: v } : row)))}
                    className={cn(field, k === 'week' ? 'w-16' : k === 'date' ? 'w-24' : 'min-w-[9rem] flex-1')}
                  />
                ))}
                <IconBtn label={`Delete row ${i + 1}`} destructive onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                  <Trash2 size={13} />
                </IconBtn>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setRows([...rows, { week: String(rows.length + 1), date: '', topic: '', readings: '', due: '' }])}
              className="press glass-thin inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold"
            >
              <Plus size={13} /> Add week
            </button>
          </div>
        </Row>
      );
    }

    case 'link_list': {
      const items = Array.isArray(c.items) ? (c.items as { label: string; href: string }[]) : [];
      const setItems = (next: typeof items) => onChange({ ...c, items: next });
      return (
        <Row label="Link list">
          <div className="space-y-1.5">
            {items.map((it, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <AutoInput value={it?.label ?? ''} placeholder="Label"
                  onCommit={(v) => setItems(items.map((x, j) => (j === i ? { ...x, label: v } : x)))} className={cn(field, 'flex-1')} />
                <AutoInput value={it?.href ?? ''} placeholder="https://… or /route"
                  onCommit={(v) => setItems(items.map((x, j) => (j === i ? { ...x, href: v } : x)))} className={cn(field, 'flex-1')} />
                <IconBtn label={`Delete link ${i + 1}`} destructive onClick={() => setItems(items.filter((_, j) => j !== i))}>
                  <Trash2 size={13} />
                </IconBtn>
              </div>
            ))}
            <button
              type="button" onClick={() => setItems([...items, { label: '', href: '' }])}
              className="press glass-thin inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold"
            >
              <Plus size={13} /> Add link
            </button>
          </div>
        </Row>
      );
    }

    case 'divider':
      return <Row label="Divider"><hr className="border-border" /></Row>;

    default:
      return null;
  }
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3">
      <p className="eyebrow mb-1.5">{label}</p>
      {children}
    </div>
  );
}

/**
 * Uncontrolled-until-blur input.
 *
 * Committing on every keystroke would fire a server action per character. This
 * keeps typing local and commits on blur or Enter — so a save is one request per
 * edit, not one per letter.
 */
function AutoInput({
  value, onCommit, className, placeholder,
}: { value: string; onCommit: (v: string) => void; className?: string; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current && document.activeElement !== ref.current) ref.current.value = value; }, [value]);

  return (
    <input
      ref={ref} defaultValue={value} placeholder={placeholder} className={className}
      onBlur={(e) => { if (e.target.value !== value) onCommit(e.target.value); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
    />
  );
}

function AutoTextarea({
  value, onCommit, rows = 3,
}: { value: string; onCommit: (v: string) => void; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (ref.current && document.activeElement !== ref.current) ref.current.value = value; }, [value]);

  return (
    <textarea
      ref={ref} defaultValue={value} rows={rows}
      className={cn(field, 'resize-y leading-relaxed')}
      onBlur={(e) => { if (e.target.value !== value) onCommit(e.target.value); }}
    />
  );
}
