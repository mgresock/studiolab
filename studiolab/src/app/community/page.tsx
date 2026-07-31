import Link from 'next/link';
import { MapPin, Users, CalendarDays } from 'lucide-react';
import { getActivity, getEvents, getPeople, type EventRow } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { Card, Badge, PageHeader, Avatar, EmptyState } from '@/components/ui';
import { RsvpButton } from './rsvp-button';
import { relativeTime, formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Community & Events' };

const EVENT_TONE: Record<EventRow['kind'], 'accent' | 'primary' | 'success' | 'danger'> = {
  workshop: 'accent', seminar: 'primary', exhibition: 'success', deadline: 'danger',
};

export default async function CommunityPage() {
  const [activity, events, people, profile] = await Promise.all([
    getActivity(14), getEvents(), getPeople(), getProfile(),
  ]);

  // Past events stay listed but move below; a hub that silently empties out
  // looks broken rather than quiet. `upcoming` is computed in getEvents —
  // reading the clock during render is impure.
  const upcoming = events.filter((e) => e.upcoming);
  const past = events.filter((e) => !e.upcoming).reverse();

  const members = people.filter((p) => p.role !== 'guest');
  const guests = people.filter((p) => p.role === 'guest');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Community"
        title="Community & Events Hub"
        description="Recent activity across the workspace, upcoming workshops and seminars, and who is in the lab."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          <section>
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays size={17} className="text-accent" aria-hidden="true" />
              <h2 className="font-display text-2xl">Upcoming events</h2>
            </div>

            {upcoming.length === 0 ? (
              <EmptyState title="Nothing scheduled" hint="Admins can add events from the dashboard." />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {upcoming.map((e) => (
                  <EventCard key={e.id} e={e} signedIn={!!profile} />
                ))}
              </ul>
            )}

            {past.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-[12.5px] font-bold text-fg-subtle hover:text-fg">
                  {past.length} past event{past.length === 1 ? '' : 's'}
                </summary>
                <ul className="mt-3 grid gap-3 opacity-60 sm:grid-cols-2">
                  {past.map((e) => <EventCard key={e.id} e={e} signedIn={!!profile} />)}
                </ul>
              </details>
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center gap-2">
              <Users size={17} className="text-accent" aria-hidden="true" />
              <h2 className="font-display text-2xl">People</h2>
            </div>

            <h3 className="eyebrow mb-2">Lab members</h3>
            <ul className="mb-5 grid gap-2 sm:grid-cols-2">
              {members.map((p) => (
                <li key={p.id}>
                  <Card className="flex items-center gap-3 p-3">
                    <Avatar initials={p.initials} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{p.name}</p>
                      <p className="truncate text-[11.5px] text-fg-subtle">{p.affiliation}</p>
                    </div>
                    {p.role === 'admin' && <Badge tone="primary" className="ml-auto">admin</Badge>}
                  </Card>
                </li>
              ))}
            </ul>

            {guests.length > 0 && (
              <>
                <h3 className="eyebrow mb-2">Outside collaborators</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {guests.map((p) => (
                    <li key={p.id}>
                      <Card className="flex items-center gap-3 p-3">
                        <Avatar initials={p.initials} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{p.name}</p>
                          <p className="truncate text-[11.5px] text-fg-subtle">{p.affiliation}</p>
                        </div>
                        <Badge className="ml-auto">guest</Badge>
                      </Card>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <aside>
          <h2 className="eyebrow mb-3">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="text-[13px] text-fg-subtle">Nothing yet. Post a question to start the feed.</p>
          ) : (
            <ul className="space-y-3">
              {activity.map((a) => (
                <li key={a.id}>
                  {/* href resolves to the specific row — see resolveHref in scripts/seed-db.ts */}
                  <Link href={a.href} className="group flex gap-2.5">
                    <Avatar initials={a.actor.initials} className="h-7 w-7 text-[10px]" />
                    <div className="min-w-0 text-[13px] leading-snug">
                      <p className="text-fg-muted">
                        <span className="font-bold text-fg">{a.actor.name}</span> {a.verb}{' '}
                        <span className="text-fg group-hover:underline">{a.target}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-fg-subtle">{relativeTime(a.at)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}

function EventCard({ e, signedIn }: { e: EventRow; signedIn: boolean }) {
  return (
    <li>
      <Card className="flex h-full flex-col p-4 hover:border-border-strong">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone={EVENT_TONE[e.kind]}>{e.kind}</Badge>
          <time dateTime={e.date} className="font-mono text-[11.5px] text-fg-subtle">
            {formatDate(e.date)}
          </time>
        </div>
        <h3 className="font-display text-lg font-bold leading-snug">{e.title}</h3>
        {e.location && (
          <p className="mt-1.5 flex items-center gap-1 text-[12px] text-fg-subtle">
            <MapPin size={11} aria-hidden="true" /> {e.location}
          </p>
        )}
        {e.description && <p className="mt-2 flex-1 text-[13px] leading-relaxed text-fg-muted">{e.description}</p>}
        <div className="mt-3 border-t border-border pt-2.5">
          {e.open ? (
            <RsvpButton eventId={e.id} going={e.going} count={e.rsvps} signedIn={signedIn} />
          ) : (
            <span className="text-[11.5px] text-fg-subtle">No RSVP required</span>
          )}
        </div>
      </Card>
    </li>
  );
}
