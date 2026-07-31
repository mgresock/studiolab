import Link from 'next/link';
import { PageHeader, Card, Badge } from '@/components/ui';
import { getProfile } from '@/lib/supabase/server';
import { LoginForm } from './login-form';
import { signOut } from './actions';

export const metadata = { title: 'Sign in' };

const ROLES = [
  { role: 'Admin', who: 'Jon McKenzie', can: 'Everything below, plus: enter editor mode, edit any page, publish drafts, and approve or reject student submissions.' },
  { role: 'Member', who: 'Students and lab researchers', can: 'Submit work to the student portal, post questions and replies, add citations and case studies, RSVP.' },
  { role: 'Guest', who: 'Outside collaborators and partners', can: 'Read public material and post on threads marked open to outside collaborators.' },
];

export default async function LoginPage() {
  const profile = await getProfile();

  if (profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <PageHeader eyebrow="Account" title={`Signed in as ${profile.name}`} />
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={profile.role === 'admin' ? 'accent' : 'primary'}>{profile.role}</Badge>
            {profile.affiliation && <span className="text-[13px] text-fg-subtle">{profile.affiliation}</span>}
          </div>
          <p className="mt-3 text-[14px] leading-relaxed text-fg-muted">
            {profile.role === 'admin'
              ? 'You can enter editor mode on any editable page and review student submissions.'
              : 'You can submit work to the student portal. An admin reviews it before it appears on the site.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {profile.role === 'admin' && (
              <>
                <Link href="/admin/pages" className="press rounded-full bg-accent-text px-3.5 py-1.5 text-[13px] font-bold text-white hover:bg-accent">
                  Manage pages
                </Link>
                <Link href="/admin/submissions" className="press glass-thin rounded-full px-3.5 py-1.5 text-[13px] font-bold">
                  Review submissions
                </Link>
              </>
            )}
            <Link href="/submit" className="press glass-thin rounded-full px-3.5 py-1.5 text-[13px] font-bold">
              Submit work
            </Link>
          </div>
        </Card>

        <form action={signOut} className="mt-6">
          <button
            type="submit"
            className="press rounded-full border border-border-strong px-4 py-2 text-[13px] font-bold text-fg-muted hover:text-fg"
          >
            Sign out
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <PageHeader
        eyebrow="Account"
        title="Sign in"
        description="Email and password accounts with three permission tiers."
      />

      <LoginForm />

      <section className="mt-12">
        <h2 className="font-display text-xl">Permission tiers</h2>
        <ul className="mt-3 space-y-2.5">
          {ROLES.map((r) => (
            <li key={r.role}>
              <Card className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={r.role === 'Admin' ? 'accent' : 'primary'}>{r.role}</Badge>
                  <span className="text-[12.5px] text-fg-subtle">{r.who}</span>
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-fg-muted">{r.can}</p>
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[13px] text-fg-muted">
          New accounts are created as <strong>guest</strong>. Promotion to member or admin is a
          deliberate act — enforced by Postgres row-level security, not by the interface.
        </p>
      </section>
    </div>
  );
}
