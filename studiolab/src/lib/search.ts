import 'server-only';
import corpusJson from '@/data/corpus.json';

/**
 * Hybrid-ready retrieval over the ingested StudioLab PDF corpus.
 *
 * Current implementation: BM25 keyword ranking, computed in-process. At 1,859
 * chunks this is sub-millisecond and needs no external service.
 *
 * Migration path to Supabase (unchanged API surface):
 *   - BM25 here  -> Postgres `ts_rank_cd` over a generated `tsvector` column
 *   - add        -> `pgvector` cosine similarity over embeddings
 *   - combine    -> Reciprocal Rank Fusion in a single SQL RPC
 * `fuseRRF` below is already the fusion step, so adding a vector arm is additive.
 */

export type Doc = {
  id: string; title: string; collection: string; series: string;
  number: number | null; vol: string | null; year: number;
  sourceUrl: string; filename: string; pages: number;
  chars: number; words: number; chunkCount: number; excerpt: string;
};
export type Chunk = { id: string; docId: string; idx: number; text: string; wordCount: number };

const corpus = corpusJson as unknown as { docs: Doc[]; chunks: Chunk[] };
export const DOCS = corpus.docs;
export const CHUNKS = corpus.chunks;

export const CORPUS_STATS = {
  docs: DOCS.length,
  chunks: CHUNKS.length,
  words: DOCS.reduce((a, d) => a + d.words, 0),
  collections: [...new Set(DOCS.map((d) => d.collection))],
};

// ── tokenisation ──────────────────────────────────────────────────────────────

const STOP = new Set(`a an and are as at be been but by for from has have he her his i if in
is it its of on or she that the their then there these they this to was were what when which
who will with you your we our us not no so than too very can just`.split(/\s+/));

/** Crude but adequate suffix stripper — avoids a stemmer dependency. */
function stem(w: string): string {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('sses')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  return w;
}

function tokenize(s: string): string[] {
  return s.toLowerCase().match(/[a-z][a-z0-9'+_-]*/g)?.filter((t) => t.length > 1 && !STOP.has(t)).map(stem) ?? [];
}

// ── index (built once per server process, lazily) ─────────────────────────────

type Index = {
  postings: Map<string, Map<number, number>>; // term -> chunkIdx -> tf
  lengths: Float64Array;
  avgLen: number;
  N: number;
};

let _index: Index | null = null;

function buildIndex(): Index {
  const postings = new Map<string, Map<number, number>>();
  const lengths = new Float64Array(CHUNKS.length);

  CHUNKS.forEach((c, i) => {
    const toks = tokenize(c.text);
    lengths[i] = toks.length;
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const [t, n] of tf) {
      let p = postings.get(t);
      if (!p) { p = new Map(); postings.set(t, p); }
      p.set(i, n);
    }
  });

  let total = 0;
  for (let i = 0; i < lengths.length; i++) total += lengths[i];

  return { postings, lengths, avgLen: total / (CHUNKS.length || 1), N: CHUNKS.length };
}

function getIndex(): Index {
  if (!_index) _index = buildIndex();
  return _index;
}

// ── BM25 ──────────────────────────────────────────────────────────────────────

const K1 = 1.5;
const B = 0.75;

export type Hit = {
  chunk: Chunk;
  doc: Doc;
  score: number;
  snippet: string;
  terms: string[];
};

function bm25(queryTerms: string[]): Map<number, number> {
  const { postings, lengths, avgLen, N } = getIndex();
  const scores = new Map<number, number>();

  for (const term of queryTerms) {
    const p = postings.get(term);
    if (!p) continue;
    const df = p.size;
    // +1 inside the log keeps idf strictly positive, so terms in >half the corpus
    // don't subtract from the score.
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));

    for (const [i, tf] of p) {
      const norm = tf * (K1 + 1) / (tf + K1 * (1 - B + B * (lengths[i] / avgLen)));
      scores.set(i, (scores.get(i) ?? 0) + idf * norm);
    }
  }
  return scores;
}

/**
 * Reciprocal Rank Fusion. Combines ranked lists without needing their scores to
 * be on comparable scales. Currently fed one list; a pgvector arm slots in here.
 */
export function fuseRRF(lists: number[][], k = 60): Map<number, number> {
  const fused = new Map<number, number>();
  for (const list of lists) {
    list.forEach((id, rank) => {
      fused.set(id, (fused.get(id) ?? 0) + 1 / (k + rank + 1));
    });
  }
  return fused;
}

// ── snippets ──────────────────────────────────────────────────────────────────

function buildSnippet(text: string, terms: string[], window = 260): string {
  const lower = text.toLowerCase();
  let best = 0, bestCount = -1;

  // Slide a window and keep the position covering the most distinct query terms.
  for (let i = 0; i < Math.max(1, text.length - window); i += 40) {
    const seg = lower.slice(i, i + window);
    let count = 0;
    for (const t of terms) if (seg.includes(t.slice(0, Math.max(4, t.length - 1)))) count++;
    if (count > bestCount) { bestCount = count; best = i; }
  }

  let start = best;
  if (start > 0) {
    const sp = text.indexOf(' ', start);
    start = sp === -1 ? start : sp + 1;
  }
  const raw = text.slice(start, start + window).trim();
  return (start > 0 ? '…' : '') + raw + (start + window < text.length ? '…' : '');
}

/** Wrap query-term matches in <mark>. Escapes HTML first — snippets are PDF text. */
export function highlight(snippet: string, terms: string[]): string {
  const esc = snippet.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (!terms.length) return esc;
  const stems = [...new Set(terms.map((t) => t.slice(0, Math.max(4, t.length - 1))))]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!stems.length) return esc;
  return esc.replace(new RegExp(`\\b(${stems.join('|')})\\w*`, 'gi'), '<mark>$&</mark>');
}

// ── public API ────────────────────────────────────────────────────────────────

export type SearchOptions = {
  limit?: number;
  collection?: string;
  /** Collapse to the single best chunk per document. */
  groupByDoc?: boolean;
};

export function search(query: string, opts: SearchOptions = {}): Hit[] {
  const { limit = 20, collection, groupByDoc = false } = opts;
  const terms = tokenize(query);
  if (!terms.length) return [];

  const scored = bm25(terms);
  if (!scored.size) return [];

  const ranked = [...scored.entries()].sort((a, b) => b[1] - a[1]).slice(0, 400).map(([i]) => i);
  const fused = fuseRRF([ranked]);

  const docsById = new Map(DOCS.map((d) => [d.id, d]));
  let hits: Hit[] = [];

  for (const i of ranked) {
    const chunk = CHUNKS[i];
    const doc = docsById.get(chunk.docId);
    if (!doc) continue;
    if (collection && doc.collection !== collection) continue;
    hits.push({
      chunk,
      doc,
      score: fused.get(i) ?? 0,
      snippet: buildSnippet(chunk.text, terms),
      terms,
    });
  }

  if (groupByDoc) {
    const seen = new Map<string, Hit>();
    for (const h of hits) if (!seen.has(h.doc.id)) seen.set(h.doc.id, h);
    hits = [...seen.values()];
  }

  return hits.slice(0, limit);
}

export function getDoc(id: string): Doc | undefined {
  return DOCS.find((d) => d.id === id);
}

export function getDocChunks(docId: string): Chunk[] {
  return CHUNKS.filter((c) => c.docId === docId).sort((a, b) => a.idx - b.idx);
}

/**
 * Terms that are distinctive to this corpus: frequent enough to matter, rare
 * enough not to be generic English. Feeds the Glossary and Concept Map.
 */
export function corpusVocabulary(limit = 80): { term: string; docFreq: number; chunkFreq: number }[] {
  const { postings } = getIndex();
  const chunkToDoc = CHUNKS.map((c) => c.docId);
  const out: { term: string; docFreq: number; chunkFreq: number }[] = [];

  for (const [term, p] of postings) {
    if (p.size < 6 || term.length < 5) continue;
    const docs = new Set<string>();
    for (const i of p.keys()) docs.add(chunkToDoc[i]);
    // Present in several documents but not ubiquitous -> likely a lab-specific concept.
    if (docs.size < 2 || docs.size > DOCS.length * 0.7) continue;
    out.push({ term, docFreq: docs.size, chunkFreq: p.size });
  }

  return out.sort((a, b) => b.chunkFreq - a.chunkFreq).slice(0, limit);
}
