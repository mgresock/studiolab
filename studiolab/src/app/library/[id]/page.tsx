import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { getDoc, getDocChunks, DOCS } from '@/lib/search';
import { Badge, LinkButton } from '@/components/ui';

export function generateStaticParams() {
  return DOCS.map((d) => ({ id: d.id }));
}

export async function generateMetadata(props: PageProps<'/library/[id]'>) {
  const { id } = await props.params;
  const doc = getDoc(id);
  return { title: doc ? doc.title : 'Document not found' };
}

export default async function DocPage(props: PageProps<'/library/[id]'>) {
  const { id } = await props.params;
  const doc = getDoc(id);
  if (!doc) notFound();

  const chunks = getDocChunks(id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/library" className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-bold text-fg-muted hover:text-fg">
        <ArrowLeft size={14} /> Research Library
      </Link>

      <header className="border-b border-border pb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{doc.collection}</Badge>
          {doc.vol && <Badge>Vol. {doc.vol}</Badge>}
          {doc.number !== null && <Badge>#{doc.number}</Badge>}
        </div>
        <h1 className="text-3xl sm:text-4xl">{doc.title}</h1>
        <p className="mt-3 text-sm text-fg-muted">
          {doc.pages} pages · {doc.words.toLocaleString()} words · {doc.chunkCount} indexed passages · {doc.year}
        </p>
        <div className="mt-5">
          <LinkButton href={doc.sourceUrl} variant="secondary" size="sm" external>
            Original PDF <ExternalLink size={13} />
          </LinkButton>
        </div>
      </header>

      <article className="prose-reader mt-8">
        <p className="mb-6 text-[13px] text-fg-subtle">
          Text extracted from the source PDF at ingest. Layout, figures, and pagination are not
          preserved — this is the searchable reading copy.
        </p>
        {chunks.map((c) => (
          <p key={c.id} id={`p${c.idx}`} className="mb-4 text-[15px] leading-[1.75] text-fg">
            {c.text}
          </p>
        ))}
      </article>
    </div>
  );
}
