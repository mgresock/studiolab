import { NextResponse } from 'next/server';
import { search } from '@/lib/search';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) return NextResponse.json({ hits: [] });

  const hits = search(q, { limit: 7, groupByDoc: true }).map((h) => ({
    id: h.doc.id,
    title: h.doc.title,
    collection: h.doc.collection,
    snippet: h.snippet.slice(0, 150),
  }));

  return NextResponse.json({ hits });
}
