import { ExternalLink } from 'lucide-react';
import { getCitations, type CitationRow } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { Card, Badge, PageHeader, EmptyState } from '@/components/ui';
import { FilterChips } from '@/components/filter-chips';
import { AddPanel, Field, field } from '@/components/add-panel';
import { addCitation } from '@/app/actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Citations & Links Hub' };

const KIND_LABEL: Record<CitationRow['kind'], string> = {
  book: 'Book', article: 'Article', chapter: 'Chapter', talk: 'Talk', web: 'Web', report: 'Report',
};
const KINDS = Object.keys(KIND_LABEL) as CitationRow['kind'][];

/** Chicago-ish author-date. Enough to be useful; not a full CSL implementation. */
function formatCitation(c: CitationRow) {
  const year = c.year ? ` (${c.year})` : '';
  const venue = c.venue ? ` ${c.venue}.` : '';
  return `${c.authors}${year}. ${c.title}.${venue}`;
}

export default async function CitationsPage(props: PageProps<'/citations'>) {
  const sp = await props.searchParams;
  const tag = typeof sp.tag === 'string' ? sp.tag : undefined;

  const [citations, profile] = await Promise.all([getCitations(), getProfile()]);

  const allTags = [...new Set(citations.flatMap((c) => c.tags))].sort();
  const shown = tag ? citations.filter((c) => c.tags.includes(tag)) : citations;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Knowledge"
        title="Citations & Links Hub"
        description="References, citations, and vetted external resources. Each entry carries a note explaining why it matters to the lab, not just what it is."
      />

      <AddPanel label="Add a reference" title="New reference" action={addCitation} signedIn={!!profile}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title *" name="title" required maxLength={300} placeholder="Perform or Else" />
          <Field label="Authors *" name="authors" required maxLength={300} placeholder="McKenzie, J." />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Year" name="year" type="number" min={1000} max={2100} placeholder="2001" />
          <Field label="Venue" name="venue" placeholder="Routledge" />
          <Field label="Kind" name="kind">
            <select id="kind" name="kind" defaultValue="article" className={field}>
              {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </Field>
        </div>
        <Field label="URL" name="url" type="url" placeholder="https://…" />
        <Field label="Tags" name="tags" hint="Comma separated, up to 8." placeholder="performance, foundational" />
        <Field label="Why it matters" name="note">
          <textarea id="note" name="note" rows={2} maxLength={600} className={field}
            placeholder="What this gives the lab that nothing else does." />
        </Field>
      </AddPanel>

      <FilterChips param="tag" options={allTags} active={tag} basePath="/citations" allLabel="All references" />

      <p className="mt-4 mb-3 text-sm text-fg-muted">{shown.length} reference{shown.length === 1 ? '' : 's'}</p>

      {shown.length === 0 ? (
        <EmptyState title="No references with that tag" />
      ) : (
        <ul className="space-y-3">
          {shown.map((c) => (
            /* id anchors the deep links the timeline and activity feed point at. */
            <li key={c.id} id={c.id} className="scroll-mt-24">
              <Card className="p-4 hover:border-border-strong">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <Badge>{KIND_LABEL[c.kind]}</Badge>
                      {c.year && <span className="font-mono text-[11px] text-fg-subtle">{c.year}</span>}
                    </div>
                    <h2 className="font-display text-lg font-bold leading-snug">{c.title}</h2>
                    <p className="mt-1 text-[13px] text-fg-muted">{c.authors}{c.venue && <> · <em>{c.venue}</em></>}</p>
                    {c.note && (
                      <p className="mt-2 border-l-2 border-accent pl-3 text-[13px] leading-relaxed text-fg-muted">
                        {c.note}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {c.tags.map((t) => (
                        <span key={t} className="rounded-full bg-bg-sunken px-2 py-0.5 text-[11px] text-fg-muted">
                          {t}
                        </span>
                      ))}
                      <span className="ml-auto text-[11px] text-fg-subtle">added by {c.author.name}</span>
                    </div>
                  </div>
                  {c.url && (
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded p-1.5 text-fg-subtle hover:bg-bg-sunken hover:text-fg"
                      aria-label={`Open ${c.title} in a new tab`}
                    >
                      <ExternalLink size={15} />
                    </a>
                  )}
                </div>
                <details className="mt-3 border-t border-border pt-2.5">
                  <summary className="cursor-pointer text-[12px] font-bold text-fg-subtle hover:text-fg">
                    Copyable citation
                  </summary>
                  <p className="mt-2 select-all font-mono text-[12px] leading-relaxed text-fg-muted">
                    {formatCitation(c)}
                  </p>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
