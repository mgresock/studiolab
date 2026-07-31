/**
 * Ingest pipeline: fetch published PDFs -> extract text -> chunk -> corpus.json
 *
 * Read-only against studiolab.world. Downloads are cached in .cache/pdfs so the
 * script is safe to re-run without re-hitting the origin.
 *
 *   node scripts/ingest.mjs            # incremental, uses cache
 *   node scripts/ingest.mjs --refetch  # ignore cache
 */
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractText, getDocumentProxy } from 'unpdf';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CACHE = join(ROOT, '.cache', 'pdfs');
const OUT = join(ROOT, 'src', 'data');

const REFETCH = process.argv.includes('--refetch');

// Chunking. Words, not tokens — close enough at this scale and dependency-free.
const CHUNK_WORDS = 220;
const OVERLAP_WORDS = 45;

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Collapse the whitespace damage that PDF text extraction always produces. */
function normalize(raw) {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/-\n(\w)/g, '$1')      // de-hyphenate across line breaks
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[\u0000-\b\u000b\f\u000e-\u001f\u00ad\u200b-\u200d\ufeff]/g, '')
    .trim();
}

function chunkText(text, docId) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  const step = CHUNK_WORDS - OVERLAP_WORDS;
  if (words.length === 0) return chunks;

  for (let i = 0, idx = 0; i < words.length; i += step, idx++) {
    const slice = words.slice(i, i + CHUNK_WORDS);
    // Drop a trailing fragment that's mostly overlap of the previous chunk.
    if (idx > 0 && slice.length < OVERLAP_WORDS + 20) break;
    chunks.push({
      id: `${docId}::${idx}`,
      docId,
      idx,
      text: slice.join(' '),
      wordCount: slice.length,
    });
    if (i + CHUNK_WORDS >= words.length) break;
  }
  return chunks;
}

async function fetchPdf(url, cachePath) {
  if (!REFETCH && existsSync(cachePath)) {
    const s = await stat(cachePath);
    if (s.size > 1000) return { buf: await readFile(cachePath), cached: true };
  }
  const res = await fetch(url, {
    headers: { 'user-agent': 'StudioLab-prototype-ingest/0.1 (local dev)' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.subarray(0, 5).toString('latin1');
  if (head !== '%PDF-') throw new Error(`not a PDF (starts with ${JSON.stringify(head)})`);
  await mkdir(dirname(cachePath), { recursive: true });
  await writeFile(cachePath, buf);
  return { buf, cached: false };
}

async function main() {
  const { documents, baseUploads } = JSON.parse(
    await readFile(join(__dirname, 'sources.json'), 'utf-8')
  );

  await mkdir(CACHE, { recursive: true });
  await mkdir(OUT, { recursive: true });

  const docs = [];
  const allChunks = [];
  const failures = [];

  for (const [i, d] of documents.entries()) {
    const url = `${baseUploads}/${d.path}`;
    const file = d.path.split('/').pop();
    const docId = slugify(d.title);
    const label = `[${String(i + 1).padStart(2, '0')}/${documents.length}] ${d.title}`;

    try {
      const { buf, cached } = await fetchPdf(url, join(CACHE, file));
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      const { text, totalPages } = await extractText(pdf, { mergePages: true });
      const clean = normalize(text);

      if (clean.length < 200) {
        failures.push({ title: d.title, url, reason: `only ${clean.length} chars extracted — likely image-only scan` });
        console.log(`${label} — SKIPPED (${clean.length} chars, needs OCR)`);
        continue;
      }

      const chunks = chunkText(clean, docId);
      allChunks.push(...chunks);
      docs.push({
        id: docId,
        title: d.title,
        collection: d.collection,
        series: d.series,
        number: d.n,
        vol: d.vol ?? null,
        year: d.year,
        sourceUrl: url,
        filename: file,
        pages: totalPages,
        chars: clean.length,
        words: clean.split(/\s+/).length,
        chunkCount: chunks.length,
        excerpt: clean.slice(0, 400),
      });

      console.log(`${label} — ${totalPages}p, ${clean.length} chars, ${chunks.length} chunks${cached ? ' (cached)' : ''}`);
    } catch (err) {
      failures.push({ title: d.title, url, reason: err.message });
      console.log(`${label} — FAILED: ${err.message}`);
    }
  }

  await writeFile(join(OUT, 'corpus.json'), JSON.stringify({ docs, chunks: allChunks }, null, 0));

  console.log('\n─────────────────────────────');
  console.log(`docs ingested : ${docs.length}/${documents.length}`);
  console.log(`chunks        : ${allChunks.length}`);
  console.log(`total words   : ${docs.reduce((a, d) => a + d.words, 0).toLocaleString()}`);
  if (failures.length) {
    console.log(`\nfailures (${failures.length}):`);
    for (const f of failures) console.log(`  - ${f.title}: ${f.reason}`);
  }
  console.log(`\nwrote ${join(OUT, 'corpus.json')}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
