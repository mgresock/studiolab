'use client';

import { useState } from 'react';
import type { ConceptNodeRow, ConceptEdgeRow } from '@/lib/queries';
import { cn } from '@/lib/utils';

/**
 * Concept evolution map. Laid out by stage (columns) rather than force-directed —
 * the point is to read development left-to-right, and a force layout would make
 * that ordering arbitrary.
 */

const W = 940;
const H = 460;
const COL_W = 220;
const STAGE_LABELS = ['Origin', 'First branching', 'Elaboration', 'Current work'];

function layout(nodes: ConceptNodeRow[]) {
  const byStage = [0, 1, 2, 3].map((s) => nodes.filter((n) => n.stage === s));
  const pos = new Map<string, { x: number; y: number }>();

  byStage.forEach((nodes, stage) => {
    const gap = H / (nodes.length + 1);
    nodes.forEach((n, i) => {
      pos.set(n.id, { x: 70 + stage * COL_W, y: gap * (i + 1) });
    });
  });

  return pos;
}

const KIND_FILL: Record<ConceptNodeRow['kind'], string> = {
  root:   'var(--primary)',
  branch: 'var(--secondary)',
  leaf:   'var(--accent)',
  dead:   'var(--fg-subtle)',
};

export function ConceptGraph({
  nodes, edges,
}: { nodes: ConceptNodeRow[]; edges: ConceptEdgeRow[] }) {
  const [active, setActive] = useState<string | null>(null);
  const pos = layout(nodes);
  const activeNode = nodes.find((n) => n.id === active);

  const connected = new Set<string>();
  if (active) {
    for (const e of edges) {
      if (e.from_node === active) connected.add(e.to_node);
      if (e.to_node === active) connected.add(e.from_node);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border bg-bg-elevated">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[760px]"
          role="img"
          aria-label="Concept evolution map showing how StudioLab concepts branch from the performance paradigm"
        >
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--border-strong)" />
            </marker>
          </defs>

          {STAGE_LABELS.map((l, i) => (
            <text key={l} x={70 + i * COL_W} y={22} textAnchor="middle"
              className="fill-[var(--fg-subtle)] text-[10px] font-bold uppercase tracking-wider">
              {l}
            </text>
          ))}

          {edges.map((e, i) => {
            const a = pos.get(e.from_node), b = pos.get(e.to_node);
            if (!a || !b) return null;
            const dim = active !== null && e.from_node !== active && e.to_node !== active;
            const mx = (a.x + b.x) / 2;
            return (
              <g key={i} opacity={dim ? 0.18 : 1} style={{ transition: 'opacity 180ms' }}>
                <path
                  d={`M ${a.x + 8} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x - 12} ${b.y}`}
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth={1.5}
                  strokeDasharray={e.label === 'departs from' ? '4 3' : undefined}
                  markerEnd="url(#arrow)"
                />
                {e.label && (
                  <text x={mx} y={(a.y + b.y) / 2 - 5} textAnchor="middle"
                    className="fill-[var(--fg-subtle)] text-[9px] italic">
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}

          {nodes.map((n) => {
            const p = pos.get(n.id)!;
            const dim = active !== null && n.id !== active && !connected.has(n.id);
            return (
              <g
                key={n.id}
                transform={`translate(${p.x},${p.y})`}
                opacity={dim ? 0.25 : 1}
                className="cursor-pointer"
                style={{ transition: 'opacity 180ms' }}
                onClick={() => setActive(active === n.id ? null : n.id)}
                onMouseEnter={() => setActive(n.id)}
                tabIndex={0}
                role="button"
                aria-label={`${n.label}. ${n.note ?? ''}`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === n.id ? null : n.id); } }}
              >
                <circle
                  r={n.kind === 'root' ? 9 : 6.5}
                  fill={KIND_FILL[n.kind]}
                  stroke="var(--bg-elevated)"
                  strokeWidth={2.5}
                />
                {active === n.id && (
                  <circle r={14} fill="none" stroke={KIND_FILL[n.kind]} strokeWidth={1.5} opacity={0.5} />
                )}
                <text
                  x={0} y={n.kind === 'root' ? 26 : 23}
                  textAnchor="middle"
                  className={cn(
                    'text-[11px]',
                    n.kind === 'dead' ? 'fill-[var(--fg-subtle)] italic' : 'fill-[var(--fg)] font-bold'
                  )}
                >
                  {n.label.length > 24 ? n.label.slice(0, 22) + '…' : n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <aside className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-4">
        {activeNode ? (
          <>
            <p className="eyebrow mb-1.5">{STAGE_LABELS[activeNode.stage]}</p>
            <h2 className="font-display text-xl leading-snug">{activeNode.label}</h2>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">{activeNode.note}</p>
            {activeNode.kind === 'dead' && (
              <p className="mt-3 rounded border border-border bg-bg-sunken px-2.5 py-2 text-[12px] text-fg-subtle">
                Marked as a departed-from position — retained because the lab defines itself partly against it.
              </p>
            )}
          </>
        ) : (
          <p className="text-[13.5px] leading-relaxed text-fg-muted">
            Hover or select a concept to read how it developed. Dashed edges mark departures rather
            than descent.
          </p>
        )}

        <dl className="mt-5 space-y-1.5 border-t border-border pt-3">
          {(
            [['root', 'Origin concept'], ['branch', 'Branch'], ['leaf', 'Current work'], ['dead', 'Departed from']] as const
          ).map(([k, label]) => (
            <div key={k} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: KIND_FILL[k] }} aria-hidden="true" />
              <dt className="text-[12px] text-fg-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
