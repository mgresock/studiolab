import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import type { Block, ScheduleRow } from '@/lib/blocks';
import { Card } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * Read-only renderer for a block. The editor renders the same components with
 * editing affordances layered on top, so what an admin edits matches what a
 * visitor sees.
 *
 * Content comes from a jsonb column, so every field is validated here rather
 * than trusted — a malformed block should render as nothing, not crash the page.
 */

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

export function BlockView({ block }: { block: Block }) {
  const c = block.content;

  switch (block.type) {
    case 'heading': {
      const text = asString(c.text);
      if (!text) return null;
      const level = c.level === 3 ? 3 : 2;
      const Tag = level === 3 ? 'h3' : 'h2';
      return (
        <Tag className={cn('font-display', level === 3 ? 'mt-6 text-xl' : 'mt-8 text-2xl sm:text-3xl')}>
          {text}
        </Tag>
      );
    }

    case 'text': {
      const text = asString(c.text);
      if (!text) return null;
      // Blank lines become paragraphs. Deliberately not markdown — rendering
      // admin-authored markdown as HTML would be an injection surface.
      return (
        <div className="mt-4 space-y-3">
          {text.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="text-[15px] leading-relaxed text-fg-muted whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      );
    }

    case 'callout': {
      const text = asString(c.text);
      if (!text) return null;
      const tone = c.tone === 'warning' ? 'warning' : c.tone === 'info' ? 'info' : 'accent';
      return (
        <div
          className={cn(
            'mt-5 rounded-[var(--radius-lg)] border-l-[3px] px-4 py-3 text-[14px] leading-relaxed',
            tone === 'accent' && 'border-accent bg-accent-soft',
            tone === 'info' && 'border-viv-blue bg-viv-blue/8',
            tone === 'warning' && 'border-destructive bg-destructive/8'
          )}
        >
          {text}
        </div>
      );
    }

    case 'image': {
      const url = asString(c.url);
      if (!url) return null;
      return (
        <figure className="mt-6">
          {/* Admin-supplied arbitrary URL — next/image would need every host in
              remotePatterns, so a plain img is correct here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={asString(c.alt)}
            loading="lazy"
            className="w-full rounded-[var(--radius-lg)] border border-border"
          />
          {asString(c.caption) && (
            <figcaption className="mt-2 text-[12.5px] text-fg-subtle">{asString(c.caption)}</figcaption>
          )}
        </figure>
      );
    }

    case 'schedule': {
      const rows = Array.isArray(c.rows) ? (c.rows as ScheduleRow[]) : [];
      if (!rows.length) return null;
      return (
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-lg)] border border-border">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="bg-bg-sunken">
                {['Week', 'Date', 'Topic', 'Readings', 'Due'].map((h) => (
                  <th key={h} className="eyebrow px-3 py-2.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-border align-top">
                  <td className="px-3 py-2.5 font-mono text-[12px] text-accent-text">{asString(r?.week)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-[13px] text-fg-muted">{asString(r?.date)}</td>
                  <td className="px-3 py-2.5 text-[13.5px] font-bold">{asString(r?.topic)}</td>
                  <td className="px-3 py-2.5 text-[13px] text-fg-muted">{asString(r?.readings)}</td>
                  <td className="px-3 py-2.5 text-[13px] text-fg-muted">{asString(r?.due)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case 'link_list': {
      const items = Array.isArray(c.items) ? (c.items as { label: string; href: string }[]) : [];
      if (!items.length) return null;
      return (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {items.map((it, i) => {
            const href = asString(it?.href, '#');
            const external = /^https?:\/\//.test(href);
            const label = asString(it?.label, href);
            const inner = (
              <Card interactive className="flex items-center justify-between gap-2 p-3">
                <span className="text-[13.5px] font-bold">{label}</span>
                {external && <ExternalLink size={13} className="shrink-0 text-fg-subtle" aria-hidden="true" />}
              </Card>
            );
            return (
              <li key={i}>
                {external
                  ? <a href={href} target="_blank" rel="noopener noreferrer">{inner}</a>
                  : <Link href={href}>{inner}</Link>}
              </li>
            );
          })}
        </ul>
      );
    }

    case 'divider':
      return <hr className="mt-8 border-border" />;

    default:
      return null;
  }
}
