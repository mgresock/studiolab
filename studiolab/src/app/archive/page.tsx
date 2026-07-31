import { ExternalLink, Archive as ArchiveIcon } from 'lucide-react';
import { getArchive, type ArchiveRow } from '@/lib/queries';
import { Card, Badge, PageHeader, PrototypeNote, EmptyState } from '@/components/ui';
import { FilterChips } from '@/components/filter-chips';
import { FilterSearch } from '@/components/filter-search';
import { matchesQuery } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Project Archive' };

const KINDS: ArchiveRow['kind'][] = ['course', 'workshop', 'exhibition', 'publication'];

export default async function ArchivePage(props: PageProps<'/archive'>) {
  const sp = await props.searchParams;
  const kind = typeof sp.kind === 'string' ? sp.kind : undefined;
  const lab = typeof sp.lab === 'string' ? sp.lab : undefined;
  const q = typeof sp.q === 'string' ? sp.q : '';

  const all = await getArchive();

  const shown = all
    .filter((p) => !kind || p.kind === kind)
    .filter((p) => !lab || p.lab === lab)
    .filter((p) => matchesQuery(q, [p.title, p.description, p.kind, p.lab, String(p.year ?? '')]));

  const byYear = shown.reduce<Record<number, ArchiveRow[]>>((acc, p) => {
    (acc[p.year ?? 0] ??= []).push(p);
    return acc;
  }, {});
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);
  const externalCount = all.filter((p) => p.external_url).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Community"
        title="Beyng.Lab Project Archive"
        description="Completed projects and historical work across StudioLab and Beyng.Lab, for reference and reuse."
      />
      <PrototypeNote>
        {externalCount} of {all.length} entries still point at material hosted outside the site
        (blogs.cornell.edu, 14bcgallery.org). Consolidating that content is a migration task, not a
        code task.
      </PrototypeNote>

      <FilterSearch
        initialQuery={q}
        basePath="/archive"
        placeholder="Search the archive…"
        count={shown.length}
        noun="project"
      />

      <div className="mt-4 space-y-2">
        <FilterChips param="kind" options={KINDS} active={kind} basePath="/archive" allLabel="All kinds" />
        <FilterChips param="lab" options={['StudioLab', 'Beyng.Lab']} active={lab} basePath="/archive" allLabel="Both labs" />
      </div>

      <p className="mt-4 mb-3 text-sm text-fg-muted">
        {shown.reduce((a, p) => a + p.artifacts, 0)} artifacts
      </p>

      {shown.length === 0 ? (
        <EmptyState title={q ? `Nothing matches “${q}”` : 'No projects match those filters'} />
      ) : (
        <div className="space-y-8">
          {years.map((y) => (
            <section key={y}>
              <h2 className="mb-3 flex items-center gap-3 font-display text-2xl">
                {y}
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {byYear[y].map((p) => (
                  <li key={p.id}>
                    <Card className="flex h-full flex-col p-4 hover:border-border-strong">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge tone={p.lab === 'Beyng.Lab' ? 'accent' : 'primary'}>{p.lab}</Badge>
                        <Badge>{p.kind}</Badge>
                      </div>
                      <h3 className="font-display text-lg font-bold leading-snug">{p.title}</h3>
                      <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-fg-muted">
                        {p.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-fg-subtle">
                          <ArchiveIcon size={11} aria-hidden="true" /> {p.artifacts} artifacts
                        </span>
                        {p.external_url && (
                          <a
                            href={p.external_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11.5px] font-bold text-secondary hover:underline"
                            aria-label={`Open ${p.title} on its external host, in a new tab`}
                          >
                            Hosted externally <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
