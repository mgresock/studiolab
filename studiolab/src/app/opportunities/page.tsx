import { ExternalLink, Clock } from 'lucide-react';
import { getOpportunities, type OpportunityRow } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { Card, Badge, PageHeader, EmptyState } from '@/components/ui';
import { FilterChips } from '@/components/filter-chips';
import { AddPanel, Field, field } from '@/components/add-panel';
import { addOpportunity } from '@/app/actions';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Funding & Opportunities' };

const KINDS: OpportunityRow['kind'][] = ['grant', 'fellowship', 'internship', 'competition', 'residency'];

export default async function OpportunitiesPage(props: PageProps<'/opportunities'>) {
  const sp = await props.searchParams;
  const kind = typeof sp.kind === 'string' ? sp.kind : undefined;

  const [all, profile] = await Promise.all([getOpportunities(), getProfile()]);

  const shown = kind ? all.filter((o) => o.kind === kind) : all;
  /*
    A closed deadline is still useful information — it tells you the cycle exists
    and roughly when it opens again — so past ones drop to the bottom rather than
    disappearing.
  */
  const open = shown.filter((o) => o.daysLeft === null || o.daysLeft >= 0);
  const closed = shown.filter((o) => o.daysLeft !== null && o.daysLeft < 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Community"
        title="Funding & Opportunities"
        description="Grants, fellowships, internships, competitions, and residencies relevant to StudioLab work. Sorted by closing date."
      />

      <AddPanel label="Post an opportunity" title="New opportunity" action={addOpportunity} signedIn={!!profile}>
        <Field label="Title *" name="title" required maxLength={200} placeholder="Engaged Cornell Community Research Grant" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Organisation" name="org" placeholder="Cornell Office of Engagement" />
          <Field label="Kind" name="kind">
            <select id="kind" name="kind" defaultValue="grant" className={field}>
              {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </Field>
          <Field label="Deadline" name="deadline" type="date" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount" name="amount" placeholder="Up to $10,000" />
          <Field label="Link" name="url" type="url" placeholder="https://…" />
        </div>
        <Field label="Eligibility" name="eligibility" placeholder="Undergraduate and graduate students" />
        <Field label="Description" name="description">
          <textarea id="description" name="description" rows={2} maxLength={800} className={field}
            placeholder="What it funds and who it suits." />
        </Field>
      </AddPanel>

      <FilterChips param="kind" options={KINDS} active={kind} basePath="/opportunities" allLabel="All kinds" />

      <p className="mt-4 mb-3 text-sm text-fg-muted">{open.length} open</p>

      {open.length === 0 && closed.length === 0 ? (
        <EmptyState title="Nothing open in that category" />
      ) : (
        <>
          <ul className="space-y-3">{open.map((o) => <Item key={o.id} o={o} />)}</ul>

          {closed.length > 0 && (
            <section className="mt-8">
              <h2 className="eyebrow mb-3">Closed</h2>
              <ul className="space-y-3 opacity-60">{closed.map((o) => <Item key={o.id} o={o} />)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Item({ o }: { o: OpportunityRow }) {
  const days = o.daysLeft;
  const urgent = days !== null && days >= 0 && days <= 14;

  return (
    <li>
      <Card className="p-5 hover:border-border-strong">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <Badge tone="primary">{o.kind}</Badge>
              {o.amount && <span className="font-mono text-[12px] font-bold text-accent-text">{o.amount}</span>}
            </div>
            <h2 className="font-display text-xl font-bold leading-snug">{o.title}</h2>
            {o.org && <p className="eyebrow mt-1">{o.org}</p>}
            {o.description && <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">{o.description}</p>}
            {o.eligibility && (
              <p className="mt-2.5 text-[12.5px] text-fg-subtle">
                <span className="font-bold">Eligibility:</span> {o.eligibility}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right">
            {days !== null && (
              <>
                <p className={`inline-flex items-center gap-1 text-[12px] font-bold ${
                  days < 0 ? 'text-fg-subtle' : urgent ? 'text-destructive' : 'text-fg-muted'
                }`}>
                  <Clock size={12} aria-hidden="true" />
                  {days < 0 ? 'Closed' : `${days} day${days === 1 ? '' : 's'} left`}
                </p>
                <p className="mt-0.5 text-[11.5px] text-fg-subtle">
                  {days < 0 ? 'closed' : 'closes'} {formatDate(o.deadline!)}
                </p>
              </>
            )}
            {o.url && (
              <a
                href={o.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-secondary hover:underline"
              >
                Details <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>
      </Card>
    </li>
  );
}
