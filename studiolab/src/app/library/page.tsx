import Link from 'next/link';
import { ExternalLink, FileText } from 'lucide-react';
import { search, DOCS, CORPUS_STATS, highlight } from '@/lib/search';
import { Card, Badge, PageHeader, EmptyState } from '@/components/ui';
import { SearchBox } from './search-box';

export const metadata = { title: 'Research & Methods Library' };

export default async function LibraryPage(props: PageProps<'/library'>) {
  const sp = await props.searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const collection = typeof sp.collection === 'string' ? sp.collection : undefined;

  const hits = q ? search(q, { limit: 25, collection }) : [];
  const docs = collection ? DOCS.filter((d) => d.collection === collection) : DOCS;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Knowledge"
        title="Research & Methods Library"
        description={`${CORPUS_STATS.docs} documents, ${CORPUS_STATS.words.toLocaleString()} words of full text, indexed and searchable. Papers, methodologies, and project resources.`}
      />

      <SearchBox initialQuery={q} collections={CORPUS_STATS.collections} activeCollection={collection} />

      {q ? (
        <section className="mt-8" aria-live="polite">
          <p className="mb-4 text-sm text-fg-muted">
            {hits.length === 0
              ? <>No passages match <strong className="text-fg">{q}</strong>.</>
              : <><strong className="text-fg">{hits.length}</strong> passage{hits.length === 1 ? '' : 's'} matching <strong className="text-fg">{q}</strong></>}
          </p>

          {hits.length === 0 ? (
            <EmptyState title="Nothing found" hint="Try fewer or broader terms — the index covers document text only, not titles alone." />
          ) : (
            <ul className="space-y-3">
              {hits.map((h) => (
                <li key={h.chunk.id}>
                  <Card className="p-4 hover:border-border-strong">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Link href={`/library/${h.doc.id}`} className="font-display text-lg font-bold hover:underline">
                        {h.doc.title}
                      </Link>
                      <Badge tone="accent">{h.doc.collection}</Badge>
                      <span className="text-[11px] text-fg-subtle">
                        passage {h.chunk.idx + 1} of {h.doc.chunkCount} · {h.doc.pages}pp · {h.doc.year}
                      </span>
                    </div>
                    <p
                      className="prose-reader text-[14px] leading-relaxed text-fg-muted"
                      dangerouslySetInnerHTML={{ __html: highlight(h.snippet, h.terms) }}
                    />
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="mt-8">
          <h2 className="eyebrow mb-3">
            {collection ? collection : 'All documents'} · {docs.length}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {docs.map((d) => (
              <li key={d.id}>
                <Card className="flex h-full flex-col p-4 hover:border-border-strong">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <Badge tone="accent">{d.collection}</Badge>
                    {d.number !== null && (
                      <span className="font-mono text-[11px] text-fg-subtle">#{d.number}</span>
                    )}
                  </div>
                  <Link href={`/library/${d.id}`} className="font-display text-lg font-bold leading-tight hover:underline">
                    {d.title}
                  </Link>
                  <p className="mt-2 line-clamp-3 flex-1 text-[13px] leading-snug text-fg-muted">
                    {d.excerpt}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px] text-fg-subtle">
                    <span>{d.pages}pp · {d.words.toLocaleString()} words · {d.year}</span>
                    <a
                      href={d.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-fg"
                      aria-label={`Open original PDF of ${d.title} in a new tab`}
                    >
                      <FileText size={12} /> PDF <ExternalLink size={10} />
                    </a>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
