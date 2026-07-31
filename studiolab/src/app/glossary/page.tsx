import Link from 'next/link';
import { getGlossary } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { corpusVocabulary } from '@/lib/search';
import { Card, Badge, PageHeader, EmptyState } from '@/components/ui';
import { FilterChips } from '@/components/filter-chips';
import { AddPanel, Field, field } from '@/components/add-panel';
import { addGlossaryTerm } from '@/app/actions';
import { EditableDefinition } from './editable-definition';
import { relativeTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Glossary' };

export default async function GlossaryPage(props: PageProps<'/glossary'>) {
  const sp = await props.searchParams;
  const lab = typeof sp.lab === 'string' ? sp.lab : undefined;
  // Set by the "define this" links under the undefined-terms queue below.
  const define = typeof sp.define === 'string' ? sp.define : undefined;

  const [terms, profile] = await Promise.all([getGlossary(), getProfile()]);
  const canEdit = profile?.role === 'admin' || profile?.role === 'member';

  const shown = lab ? terms.filter((g) => g.lab === lab) : terms;

  // Terms that recur across the real corpus but aren't defined yet — the growth edge
  // of a "living" dictionary rather than a static list.
  const defined = new Set(terms.flatMap((g) => g.term.toLowerCase().split(/[^a-z]+/)));
  const undefinedTerms = corpusVocabulary(60)
    .filter((v) => !defined.has(v.term))
    .slice(0, 18);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Knowledge"
        title="Glossary"
        description="A living dictionary of StudioLab and Beyng.Lab terms. Definitions are authored by lab members and revised as the concepts move."
      />

      <AddPanel
        label="Define a term"
        title="New glossary entry"
        action={addGlossaryTerm}
        signedIn={!!profile}
        defaultOpen={!!define}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Term *" name="term" required maxLength={120} defaultValue={define} placeholder="Transmedia knowledge" />
          <Field label="Lab" name="lab">
            <select id="lab" name="lab" defaultValue="StudioLab" className={field}>
              <option value="StudioLab">StudioLab</option>
              <option value="Beyng.Lab">Beyng.Lab</option>
            </select>
          </Field>
        </div>
        <Field label="One-line gloss" name="short" maxLength={200} placeholder="Knowledge shared across different media forms." />
        <Field label="Definition" name="body">
          <textarea id="body" name="body" rows={5} maxLength={3000} className={field}
            placeholder="The full entry. Say what the term claims, not just what it names." />
        </Field>
        <Field label="See also" name="related" hint="Comma separated. Existing terms become links." placeholder="PAR&D, Strategic storytelling" />
      </AddPanel>

      <FilterChips param="lab" options={['StudioLab', 'Beyng.Lab']} active={lab} basePath="/glossary" allLabel="All terms" />

      {shown.length === 0 ? (
        <EmptyState title="No terms yet" hint="Define the first one above." />
      ) : (
        <dl className="mt-6 space-y-3">
          {shown.map((g) => (
            <Card key={g.id} className="p-5 hover:border-border-strong" id={g.id}>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <dt className="font-display text-2xl font-bold">{g.term}</dt>
                <Badge tone={g.lab === 'Beyng.Lab' ? 'accent' : 'primary'}>{g.lab}</Badge>
              </div>
              <dd>
                {g.short && <p className="mt-1.5 font-display text-lg italic text-fg-muted">{g.short}</p>}

                <EditableDefinition id={g.id} body={g.body ?? ''} canEdit={canEdit} />

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  {g.related.length > 0 && <span className="eyebrow">See also</span>}
                  {g.related.map((r) => {
                    const target = terms.find((t) => t.term === r);
                    return target ? (
                      <a key={r} href={`#${target.id}`} className="text-[12px] font-bold text-secondary hover:underline">
                        {r}
                      </a>
                    ) : (
                      <span key={r} className="text-[12px] text-fg-subtle">{r}</span>
                    );
                  })}
                  <span className="ml-auto text-[11px] text-fg-subtle">
                    {g.author.name} · updated {relativeTime(g.updated_at)}
                  </span>
                </div>
              </dd>
            </Card>
          ))}
        </dl>
      )}

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="font-display text-xl">Undefined terms from the corpus</h2>
        <p className="mt-1.5 max-w-2xl text-sm text-fg-muted">
          Extracted automatically from the {' '}
          <Link href="/library" className="text-secondary hover:underline">Research Library</Link>: words that
          recur across multiple documents but have no glossary entry yet. This is the queue for a living
          dictionary — {canEdit ? 'pick one to define it.' : 'sign in as a member to work through it.'}
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {undefinedTerms.map((v) => (
            <li key={v.term}>
              {canEdit ? (
                <Link
                  href={`/glossary?define=${encodeURIComponent(v.term)}`}
                  className="press inline-flex items-center gap-1.5 rounded-full border border-dashed border-border-strong px-2.5 py-1 text-[12.5px] hover:border-accent hover:text-accent-text"
                >
                  {v.term}
                  <span className="font-mono text-[10px] text-fg-subtle">{v.docFreq} docs</span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border-strong px-2.5 py-1 text-[12.5px]">
                  {v.term}
                  <span className="font-mono text-[10px] text-fg-subtle">{v.docFreq} docs</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
