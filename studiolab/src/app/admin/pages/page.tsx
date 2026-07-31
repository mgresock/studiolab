import Link from 'next/link';
import { ArrowRight, Globe, EyeOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { PageHeader, Card, Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { NewPageForm } from './new-page-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Manage pages' };

export default async function AdminPagesPage() {
  const supabase = await createClient();
  const { data: pages } = await supabase
    .from('pages')
    .select('id, slug, title, published, updated_at')
    .order('updated_at', { ascending: false });

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Pages"
        description="Editable pages. Open one and switch on Edit page to change its content in place."
      />

      <NewPageForm />

      <ul className="mt-6 space-y-2.5">
        {(pages ?? []).map((p) => (
          <li key={p.id}>
            <Link href={`/p/${p.slug}`}>
              <Card interactive className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold">{p.title}</span>
                    {p.published
                      ? <Badge tone="success"><Globe size={10} /> published</Badge>
                      : <Badge tone="accent"><EyeOff size={10} /> draft</Badge>}
                  </div>
                  <p className="mt-0.5 font-mono text-[11.5px] text-fg-subtle">/p/{p.slug}</p>
                </div>
                <span className="text-[11.5px] text-fg-subtle">edited {formatDate(p.updated_at)}</span>
                <ArrowRight size={15} className="text-fg-subtle" aria-hidden="true" />
              </Card>
            </Link>
          </li>
        ))}
      </ul>

      {!pages?.length && (
        <p className="mt-6 text-[14px] text-fg-subtle">No pages yet. Create one above.</p>
      )}
    </div>
  );
}
