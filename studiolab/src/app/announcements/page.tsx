import { Pin, Calendar, Megaphone, Settings, FileCheck } from 'lucide-react';
import { getAnnouncements, type AnnouncementRow } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { Card, Badge, PageHeader, Avatar, EmptyState } from '@/components/ui';
import { AddPanel, Field, field } from '@/components/add-panel';
import { postAnnouncement } from '@/app/actions';
import { relativeTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Announcement Board' };

const CATEGORY: Record<AnnouncementRow['category'], { icon: typeof Pin; label: string; tone: 'accent' | 'primary' | 'neutral' | 'danger' }> = {
  deadline: { icon: Calendar,  label: 'Deadline', tone: 'danger' },
  release:  { icon: FileCheck, label: 'Release',  tone: 'accent' },
  event:    { icon: Megaphone, label: 'Event',    tone: 'primary' },
  admin:    { icon: Settings,  label: 'Admin',    tone: 'neutral' },
};
const CATEGORIES = Object.keys(CATEGORY) as AnnouncementRow['category'][];

export default async function AnnouncementsPage() {
  const [announcements, profile] = await Promise.all([getAnnouncements(), getProfile()]);

  const pinned = announcements.filter((a) => a.pinned);
  const rest = announcements.filter((a) => !a.pinned);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Community"
        title="Announcement Board"
        description="Important updates and news from the lab. Pinned items stay at the top until an admin unpins them."
      />

      {/*
        Only admins can insert, per the announcements_admin_write policy. Showing
        the form to a member would produce a guaranteed failure, so the panel is
        gated on the role here as well — the policy is still what enforces it.
      */}
      {profile?.role === 'admin' ? (
        <AddPanel label="Post an announcement" title="New announcement" action={postAnnouncement} signedIn>
          <Field label="Title *" name="title" required maxLength={200} placeholder="Writing Seminar S26 enrolment opens Monday" />
          <Field label="Body" name="body">
            <textarea id="body" name="body" rows={4} maxLength={2000} className={field}
              placeholder="What people need to know, and by when." />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category" name="category">
              <select id="category" name="category" defaultValue="admin" className={field}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}
              </select>
            </Field>
            <label htmlFor="pinned" className="flex items-end gap-2 pb-2 text-[13.5px]">
              <input id="pinned" name="pinned" type="checkbox" className="h-4 w-4 accent-[var(--accent-text)]" />
              Pin to the top
            </label>
          </div>
        </AddPanel>
      ) : (
        <p className="mb-5 rounded-[var(--radius-lg)] border border-dashed border-border-strong px-4 py-3 text-[13.5px] text-fg-muted">
          Posting here is limited to lab admins.
        </p>
      )}

      {announcements.length === 0 && <EmptyState title="No announcements yet" />}

      {pinned.length > 0 && (
        <section className="mb-6">
          <h2 className="eyebrow mb-3">Pinned</h2>
          <ul className="space-y-3">{pinned.map((a) => <Item key={a.id} a={a} />)}</ul>
        </section>
      )}

      {rest.length > 0 && (
        <section>
          <h2 className="eyebrow mb-3">Earlier</h2>
          <ul className="space-y-3">{rest.map((a) => <Item key={a.id} a={a} />)}</ul>
        </section>
      )}
    </div>
  );
}

function Item({ a }: { a: AnnouncementRow }) {
  const c = CATEGORY[a.category];
  const Icon = c.icon;
  return (
    <li id={a.id} className="scroll-mt-24">
      <Card className={a.pinned ? 'border-accent/40 p-5' : 'p-5'}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone={c.tone}><Icon size={10} aria-hidden="true" /> {c.label}</Badge>
          {a.pinned && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-text">
              <Pin size={11} aria-hidden="true" /> Pinned
            </span>
          )}
          <span className="ml-auto text-[11px] text-fg-subtle">{relativeTime(a.created_at)}</span>
        </div>
        <h2 className="font-display text-xl font-bold leading-snug">{a.title}</h2>
        {a.body && <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-fg-muted">{a.body}</p>}
        <div className="mt-3 flex items-center gap-2 border-t border-border pt-2.5">
          <Avatar initials={a.author.initials} className="h-5 w-5 text-[9px]" />
          <span className="text-[11.5px] text-fg-subtle">
            {a.author.name}{a.author.affiliation && ` · ${a.author.affiliation}`}
          </span>
        </div>
      </Card>
    </li>
  );
}
