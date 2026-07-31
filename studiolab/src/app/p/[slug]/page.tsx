import { notFound } from 'next/navigation';
import { createClient, getProfile } from '@/lib/supabase/server';
import { BlockView } from '@/components/block-render';
import { PageEditor } from './page-editor';
import type { Block, Page } from '@/lib/blocks';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: PageProps<'/p/[slug]'>) {
  const { slug } = await props.params;
  const supabase = await createClient();
  const { data } = await supabase.from('pages').select('title, description').eq('slug', slug).maybeSingle();
  return data ? { title: data.title, description: data.description ?? undefined } : { title: 'Page not found' };
}

export default async function EditablePage(props: PageProps<'/p/[slug]'>) {
  const { slug } = await props.params;
  const supabase = await createClient();

  // RLS decides visibility: a draft simply isn't returned to a non-admin, so an
  // unpublished page 404s for the public without any check written here.
  const { data: page } = await supabase
    .from('pages')
    .select('id, slug, title, description, published, updated_at')
    .eq('slug', slug)
    .maybeSingle<Page>();

  if (!page) notFound();

  const { data: blocks } = await supabase
    .from('blocks')
    .select('id, page_id, type, content, position')
    .eq('page_id', page.id)
    .order('position');

  const profile = await getProfile();
  const isAdmin = profile?.role === 'admin';
  const list = (blocks ?? []) as Block[];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-6">
        <p className="eyebrow mb-2">StudioLab</p>
        <h1 className="text-3xl sm:text-4xl">{page.title}</h1>
        {page.description && <p className="mt-3 text-fg-muted">{page.description}</p>}
      </header>

      {/* The editor is only sent to admins. Non-admins get the plain renderer —
          there is no hidden editing UI in their page payload. */}
      {isAdmin
        ? <PageEditor page={page} blocks={list} />
        : list.map((b) => <BlockView key={b.id} block={b} />)}
    </div>
  );
}
