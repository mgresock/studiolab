'use client';

import { useState, useRef, useCallback, useTransition } from 'react';
import { Plus, Trash2, Spline, X, Loader2, Check } from 'lucide-react';
import { addNote, moveNote, updateNote, deleteNote, connectNotes, disconnectNotes } from './actions';
import type { BoardNoteRow, BoardEdgeRow } from '@/lib/queries';
import { cn } from '@/lib/utils';

const COLORS: Record<string, string> = {
  yellow: 'bg-[#fef3c7] border-[#f5d97a] text-[#3f2d05]',
  blue:   'bg-[#dbeafe] border-[#93c5fd] text-[#0c1f3f]',
  green:  'bg-[#dcfce7] border-[#86efac] text-[#052e16]',
  pink:   'bg-[#fce7f3] border-[#f9a8d4] text-[#3f0723]',
};
const CYCLE = ['yellow', 'blue', 'green', 'pink'];

const NOTE_W = 180;
const NOTE_H = 74;

/**
 * Brainstorming board / mind map.
 *
 * Notes and the connections between them both live in Postgres, so the board is
 * the same for everyone who opens it. Local state mirrors the server during a
 * drag — a note has to track the pointer at 60fps, and a round-trip per frame
 * would make it lag — and the position is written once on pointer-up.
 *
 * Connect mode is the "visually connecting ideas" half of the brief: pick a
 * source note, pick a target, and an edge is drawn and persisted.
 */
export function BoardCanvas({
  initialNotes, initialEdges, canEdit, edgesUnavailable,
}: {
  initialNotes: BoardNoteRow[];
  initialEdges: BoardEdgeRow[];
  canEdit: boolean;
  edgesUnavailable: boolean;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [edges, setEdges] = useState(initialEdges);
  const [dragId, setDragId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const offset = useRef({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  // Adopt fresh server data on revalidation without an effect.
  const [prevNotes, setPrevNotes] = useState(initialNotes);
  if (initialNotes !== prevNotes) {
    setPrevNotes(initialNotes);
    if (!dragId) setNotes(initialNotes);
  }
  const [prevEdges, setPrevEdges] = useState(initialEdges);
  if (initialEdges !== prevEdges) {
    setPrevEdges(initialEdges);
    setEdges(initialEdges);
  }

  const run = useCallback((fn: () => Promise<{ error?: string }>) => {
    startTransition(async () => {
      const res = await fn();
      if (res.error) setError(res.error);
    });
  }, []);

  // ── Dragging ───────────────────────────────────────────────────────────────

  const onPointerDown = useCallback((e: React.PointerEvent, note: BoardNoteRow) => {
    if ((e.target as HTMLElement).closest('button, textarea')) return;
    setSelected(note.id);
    if (connectMode || !canEdit) return;

    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const rect = canvasRef.current!.getBoundingClientRect();
    offset.current = { x: e.clientX - rect.left - note.x, y: e.clientY - rect.top - note.y };
    setDragId(note.id);
  }, [connectMode, canEdit]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragId) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left - offset.current.x, rect.width - NOTE_W));
    const y = Math.max(0, Math.min(e.clientY - rect.top - offset.current.y, rect.height - 90));
    setNotes((ns) => ns.map((n) => (n.id === dragId ? { ...n, x, y } : n)));
  }, [dragId]);

  /** One write per drag, on release — not one per pointermove. */
  const stop = useCallback(() => {
    if (!dragId) return;
    const note = notes.find((n) => n.id === dragId);
    setDragId(null);
    if (note) run(() => moveNote(note.id, note.x, note.y));
  }, [dragId, notes, run]);

  // ── Mutations ──────────────────────────────────────────────────────────────

  function add() {
    const x = 40 + (notes.length % 5) * 40;
    const y = 40 + (notes.length % 4) * 40;
    const color = CYCLE[notes.length % CYCLE.length];
    setError(null);
    startTransition(async () => {
      const res = await addNote(x, y, color);
      if (res.error) setError(res.error);
      else if (res.id) {
        setNotes((ns) => [...ns, {
          id: res.id!, text: 'New idea', color: color as BoardNoteRow['color'],
          x, y, cluster: null, author: { name: 'You', initials: 'YOU', affiliation: null },
        }]);
        setEditingId(res.id);
      }
    });
  }

  function commitText(id: string, text: string) {
    setEditingId(null);
    const before = prevNotes.find((n) => n.id === id)?.text;
    if (text.trim() === before) return;
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, text } : n)));
    run(() => updateNote(id, text));
  }

  function remove(id: string) {
    setNotes((ns) => ns.filter((n) => n.id !== id));
    setEdges((es) => es.filter((e) => e.from_note !== id && e.to_note !== id));
    setSelected(null);
    run(() => deleteNote(id));
  }

  /** Click a note in connect mode: first pick is the source, second links them. */
  function pick(id: string) {
    if (!connectMode || !canEdit) return;
    if (!linking) { setLinking(id); return; }
    if (linking === id) { setLinking(null); return; }

    const from = linking;
    setLinking(null);
    if (edges.some((e) => e.from_note === from && e.to_note === id)) return;

    setEdges((es) => [...es, { id: `tmp-${from}-${id}`, from_note: from, to_note: id, label: null }]);
    run(() => connectNotes(from, id));
  }

  function unlink(edgeId: string) {
    setEdges((es) => es.filter((e) => e.id !== edgeId));
    run(() => disconnectNotes(edgeId));
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const pos = new Map(notes.map((n) => [n.id, n]));
  const clusters = [...new Set(notes.map((n) => n.cluster).filter(Boolean))] as string[];
  const selectedNote = notes.find((n) => n.id === selected);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {canEdit && (
          <>
            <button
              type="button" onClick={add} disabled={pending}
              className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent-text px-3 py-1.5 text-[13px] font-bold text-white hover:bg-accent disabled:opacity-60"
            >
              {pending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add note
            </button>

            <button
              type="button"
              onClick={() => { setConnectMode((v) => !v); setLinking(null); }}
              aria-pressed={connectMode}
              className={cn(
                'press inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-bold',
                connectMode ? 'border-accent bg-accent/10 text-accent-text' : 'border-border-strong hover:bg-bg-sunken'
              )}
            >
              <Spline size={14} /> {connectMode ? 'Connecting…' : 'Connect'}
            </button>

            {selected && !connectMode && (
              <button
                type="button" onClick={() => remove(selected)}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-destructive/40 px-3 py-1.5 text-[13px] font-bold text-destructive hover:bg-destructive/10"
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
          </>
        )}

        <span className="ml-auto text-[12px] text-fg-subtle">
          {connectMode
            ? (linking ? 'Now click the note to connect it to.' : 'Click the note to connect from.')
            : canEdit
              ? `Drag to move · double-click to edit · ${notes.length} notes, ${edges.length} connections`
              : `${notes.length} notes, ${edges.length} connections · sign in as a member to edit`}
        </span>
      </div>

      {edgesUnavailable && (
        <p className="mb-3 rounded-[var(--radius)] border border-accent/40 bg-accent-soft px-3 py-2 text-[12.5px]">
          Connections are unavailable: run <code className="font-mono">supabase/patch-02-board-edges.sql</code> to
          create the <code className="font-mono">board_edges</code> table.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-3 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 px-3 py-2 text-[12.5px] text-destructive">
          {error}
        </p>
      )}

      <div
        ref={canvasRef}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerCancel={stop}
        className={cn(
          'relative h-[560px] w-full touch-none overflow-hidden rounded-[var(--radius-lg)] border border-border bg-bg-sunken',
          connectMode && 'cursor-crosshair'
        )}
        style={{
          backgroundImage: 'radial-gradient(circle, var(--border) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      >
        {/*
          Edges render underneath the notes. The SVG is pointer-transparent so a
          drag over a line still reaches the note; only the lines themselves opt
          back in, so a connection can be clicked to remove it.
        */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
              markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent-text)" opacity="0.55" />
            </marker>
          </defs>

          {edges.map((e) => {
            const a = pos.get(e.from_note);
            const b = pos.get(e.to_note);
            if (!a || !b) return null;

            const x1 = a.x + NOTE_W / 2, y1 = a.y + NOTE_H / 2;
            const x2 = b.x + NOTE_W / 2, y2 = b.y + NOTE_H / 2;
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;

            return (
              <g key={e.id}>
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke="var(--accent-text)" strokeWidth={1.75} opacity={0.5}
                  markerEnd="url(#arrow)"
                />
                {canEdit && (
                  <circle
                    cx={mx} cy={my} r={9}
                    className="pointer-events-auto cursor-pointer"
                    fill="var(--bg-elevated)" stroke="var(--border-strong)"
                    onClick={() => unlink(e.id)}
                  >
                    <title>Remove this connection</title>
                  </circle>
                )}
                {canEdit && (
                  <text
                    x={mx} y={my + 3.5} textAnchor="middle"
                    className="pointer-events-none select-none"
                    fontSize="10" fill="var(--fg-subtle)"
                  >×</text>
                )}
                {e.label && (
                  <text
                    x={mx} y={my - 14} textAnchor="middle"
                    fontSize="10.5" fill="var(--fg-muted)" className="select-none"
                  >{e.label}</text>
                )}
              </g>
            );
          })}
        </svg>

        {notes.map((n) => (
          <div
            key={n.id}
            role="button"
            tabIndex={0}
            aria-label={`Note: ${n.text}${connectMode ? '. Click to connect.' : '. Use arrow keys to move.'}`}
            onPointerDown={(e) => onPointerDown(e, n)}
            onClick={() => pick(n.id)}
            onDoubleClick={() => canEdit && !connectMode && setEditingId(n.id)}
            onKeyDown={(e) => {
              if (!canEdit || connectMode) return;
              if (e.key === 'Enter') { e.preventDefault(); setEditingId(n.id); return; }
              const step = e.shiftKey ? 20 : 5;
              const d: Record<string, [number, number]> = {
                ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0],
              };
              const delta = d[e.key];
              if (!delta) return;
              e.preventDefault();
              const next = { x: Math.max(0, n.x + delta[0]), y: Math.max(0, n.y + delta[1]) };
              setNotes((ns) => ns.map((m) => (m.id === n.id ? { ...m, ...next } : m)));
              run(() => moveNote(n.id, next.x, next.y));
            }}
            onFocus={() => setSelected(n.id)}
            className={cn(
              'absolute w-[180px] rounded-[3px] border p-2.5 shadow-sm select-none',
              COLORS[n.color] ?? COLORS.yellow,
              canEdit && !connectMode ? 'cursor-grab' : 'cursor-pointer',
              dragId === n.id && 'z-20 scale-[1.03] cursor-grabbing shadow-lg',
              linking === n.id && 'z-20 ring-2 ring-accent ring-offset-2',
              selected === n.id && dragId !== n.id && linking !== n.id && 'ring-2 ring-ring ring-offset-1'
            )}
            style={{ left: n.x, top: n.y, transition: dragId === n.id ? 'none' : 'transform 140ms var(--ease-out)' }}
          >
            {editingId === n.id ? (
              <textarea
                autoFocus
                defaultValue={n.text}
                rows={3}
                maxLength={300}
                onBlur={(e) => commitText(n.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); }
                  if (e.key === 'Escape') { e.preventDefault(); setEditingId(null); }
                }}
                className="w-full resize-none rounded-[2px] border border-black/20 bg-white/70 p-1 text-[12.5px] font-bold leading-snug outline-none"
              />
            ) : (
              <p className="text-[12.5px] font-bold leading-snug">{n.text}</p>
            )}
            <p className="mt-1.5 text-[10px] opacity-70">{n.author.initials}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {clusters.length > 0 && (
          <>
            <span className="eyebrow">Clusters</span>
            {clusters.map((c) => (
              <span key={c} className="rounded-full bg-bg-sunken px-2.5 py-1 text-[12px] text-fg-muted">
                {c} · {notes.filter((n) => n.cluster === c).length}
              </span>
            ))}
          </>
        )}
        {connectMode && (
          <button
            type="button"
            onClick={() => { setConnectMode(false); setLinking(null); }}
            className="press ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[12px] font-bold text-fg-muted hover:border-border-strong"
          >
            <X size={12} /> Done connecting
          </button>
        )}
        {selectedNote && !connectMode && canEdit && (
          <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-fg-subtle">
            <Check size={12} /> {edges.filter((e) => e.from_note === selected || e.to_note === selected).length} connection(s)
          </span>
        )}
      </div>
    </div>
  );
}
