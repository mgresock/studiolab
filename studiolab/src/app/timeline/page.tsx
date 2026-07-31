import Link from 'next/link';
import { Paperclip, GitBranch, Flag, Repeat, AlertTriangle, BookOpen } from 'lucide-react';
import { getTimeline, type TimelineRow } from '@/lib/queries';
import { Card, Badge, PageHeader, Avatar, EmptyState } from '@/components/ui';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Development Timeline' };

const KIND: Record<TimelineRow['kind'], { icon: typeof Flag; label: string; tone: 'neutral' | 'accent' | 'primary' | 'danger' | 'success' }> = {
  milestone: { icon: Flag,          label: 'Milestone', tone: 'success' },
  decision:  { icon: GitBranch,     label: 'Decision',  tone: 'primary' },
  iteration: { icon: Repeat,        label: 'Iteration', tone: 'accent' },
  blocker:   { icon: AlertTriangle, label: 'Blocker',   tone: 'danger' },
  resource:  { icon: BookOpen,      label: 'Resource',  tone: 'neutral' },
};

export default async function TimelinePage() {
  const entries = await getTimeline();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Mapping"
        title="Development Timeline"
        description="Progress, iterations, key decisions, and attached resources — the reasoning behind a project, not just its deadlines."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {Object.entries(KIND).map(([k, v]) => (
          <span key={k} className="inline-flex items-center gap-1.5 text-[12px] text-fg-muted">
            <v.icon size={13} aria-hidden="true" /> {v.label}
          </span>
        ))}
      </div>

      {entries.length === 0 && <EmptyState title="No timeline entries yet" />}

      <ol className="relative border-l border-border pl-6">
        {entries.map((e) => {
          const k = KIND[e.kind];
          const Icon = k.icon;
          return (
            <li key={e.id} className="relative mb-5">
              <span
                className="absolute -left-[31px] top-3 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-bg-elevated"
                aria-hidden="true"
              >
                <Icon size={11} className="text-fg-muted" />
              </span>

              <Card className="p-4 hover:border-border-strong">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <time dateTime={e.date} className="font-mono text-[11.5px] text-fg-subtle">
                    {formatDate(e.date)}
                  </time>
                  <Badge tone={k.tone}>{k.label}</Badge>
                </div>

                <h2 className="font-display text-lg font-bold leading-snug">{e.title}</h2>
                {e.body && <p className="mt-1.5 text-[13.5px] leading-relaxed text-fg-muted">{e.body}</p>}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                  <Avatar initials={e.author.initials} className="h-5 w-5 text-[9px]" />
                  <span className="text-[11px] text-fg-subtle">{e.author.name}</span>
                  {e.attachments.length > 0 && (
                    <span className="ml-auto flex flex-wrap items-center gap-2">
                      {e.attachments.map((a) => (
                        <Link
                          key={a.label}
                          href={a.href}
                          className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11.5px] text-fg-muted hover:border-border-strong hover:text-fg"
                        >
                          <Paperclip size={10} aria-hidden="true" /> {a.label}
                        </Link>
                      ))}
                    </span>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
