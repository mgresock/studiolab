import { getCaseStudies } from '@/lib/queries';
import { Card, Badge, PageHeader, Avatar, EmptyState } from '@/components/ui';
import { FilterChips } from '@/components/filter-chips';
import { FilterSearch } from '@/components/filter-search';
import { matchesQuery } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Case Study Archive' };

export default async function CaseStudiesPage(props: PageProps<'/case-studies'>) {
  const sp = await props.searchParams;
  const method = typeof sp.method === 'string' ? sp.method : undefined;
  const q = typeof sp.q === 'string' ? sp.q : '';

  const all = await getCaseStudies();
  const allMethods = [...new Set(all.flatMap((c) => c.methods))].sort();

  const shown = all
    .filter((c) => !method || c.methods.includes(method))
    // The brief calls this a *searchable* collection, so search covers every
    // field a reader would plausibly recall — partner and outcome included, not
    // just the title.
    .filter((c) => matchesQuery(q, [
      c.title, c.partner, c.summary, c.course, c.methods, c.outcomes,
      c.team.map((t) => t.name),
    ]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Knowledge"
        title="Case Study Archive"
        description="Past projects, experiments, and worked examples — searchable, and filterable by the method used, so a new team can find precedent for the approach they are considering."
      />

      <FilterSearch
        initialQuery={q}
        basePath="/case-studies"
        placeholder="Search partners, methods, outcomes…"
        count={shown.length}
        noun="case study"
      />

      <div className="mt-4">
        <FilterChips param="method" options={allMethods} active={method} basePath="/case-studies" allLabel="All methods" />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={q ? `Nothing matches “${q}”` : 'No case studies use that method yet'}
          hint={q ? 'Try a partner name, a method, or an outcome.' : undefined}
        />
      ) : (
        <ul className="mt-5 grid gap-4 lg:grid-cols-2">
          {shown.map((c) => (
            /* id anchors deep links from the activity feed. */
            <li key={c.id} id={c.id} className="scroll-mt-24">
              <Card className="flex h-full flex-col p-5 hover:border-border-strong">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge tone={c.status === 'ongoing' ? 'accent' : 'neutral'}>
                    {c.status === 'ongoing' ? 'Ongoing' : 'Complete'}
                  </Badge>
                  {c.year && <span className="font-mono text-[11px] text-fg-subtle">{c.year}</span>}
                </div>

                <h2 className="font-display text-xl font-bold leading-snug">{c.title}</h2>
                {c.partner && <p className="eyebrow mt-1">{c.partner}</p>}
                {c.summary && <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-fg-muted">{c.summary}</p>}

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <h3 className="eyebrow mb-1.5">Methods</h3>
                    <ul className="space-y-0.5">
                      {c.methods.map((m) => (
                        <li key={m} className="text-[12.5px] text-fg-muted">· {m}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="eyebrow mb-1.5">Outcomes</h3>
                    <ul className="space-y-0.5">
                      {c.outcomes.map((o) => (
                        <li key={o} className="text-[12.5px] text-fg-muted">· {o}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-1.5">
                    {c.team.map((t, i) => (
                      <Avatar key={i} initials={t.initials} className="h-6 w-6 text-[9px]" />
                    ))}
                    <span className="ml-1 text-[11px] text-fg-subtle">
                      {c.team.map((t) => t.name).join(', ')}
                    </span>
                  </div>
                  {c.course && <span className="text-[11px] text-fg-subtle">{c.course}</span>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
