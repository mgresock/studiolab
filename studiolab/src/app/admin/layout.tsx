import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProfile } from '@/lib/supabase/server';

/**
 * Admin gate.
 *
 * notFound() rather than redirect(): a non-admin shouldn't be able to learn that
 * /admin exists. This is defence in depth — RLS already blocks every admin write
 * regardless of what the UI renders.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile || profile.role !== 'admin') notFound();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <nav aria-label="Admin" className="glass-thin mb-8 inline-flex gap-1 rounded-full p-1">
        {[
          { href: '/admin/pages', label: 'Pages' },
          { href: '/admin/submissions', label: 'Submissions' },
        ].map((i) => (
          <Link key={i.href} href={i.href} className="press rounded-full px-3.5 py-1.5 text-[13px] font-bold text-fg-muted hover:text-fg">
            {i.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
