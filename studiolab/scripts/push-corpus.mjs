/**
 * Push the ingested corpus into Supabase.
 *
 *   node scripts/push-corpus.mjs
 *
 * Requires SUPABASE_SECRET_KEY in .env.local — bulk-inserting documents bypasses
 * the member-only RLS write policy, which is exactly what the secret key is for.
 * Run supabase/schema.sql first, or this fails with "table not found".
 *
 * Idempotent: upserts on primary key, so re-running updates rather than duplicates.
 */
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

async function loadEnv() {
  const raw = await readFile(join(ROOT, '.env.local'), 'utf-8');
  const env = {};
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const CHUNK_BATCH = 400;

async function main() {
  const env = await loadEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = env.SUPABASE_SECRET_KEY;

  if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL missing from .env.local');
  if (!secret) {
    console.error('\nSUPABASE_SECRET_KEY is empty in .env.local.');
    console.error('Get it from: Supabase Dashboard -> Project Settings -> API -> service_role / secret key');
    console.error('Paste it into .env.local (never commit it, never prefix with NEXT_PUBLIC_).\n');
    process.exit(1);
  }

  const supabase = createClient(url, secret, { auth: { persistSession: false } });

  const { docs, chunks } = JSON.parse(
    await readFile(join(ROOT, 'src', 'data', 'corpus.json'), 'utf-8')
  );

  console.log(`pushing ${docs.length} documents and ${chunks.length} chunks...`);

  const { error: docErr } = await supabase.from('documents').upsert(
    docs.map((d) => ({
      id: d.id, title: d.title, collection: d.collection, series: d.series,
      number: d.number, vol: d.vol, year: d.year, source_url: d.sourceUrl,
      filename: d.filename, pages: d.pages, words: d.words,
      chunk_count: d.chunkCount, excerpt: d.excerpt,
    })),
    { onConflict: 'id' }
  );
  if (docErr) throw new Error(`documents: ${docErr.message}`);
  console.log(`  documents ok (${docs.length})`);

  for (let i = 0; i < chunks.length; i += CHUNK_BATCH) {
    const batch = chunks.slice(i, i + CHUNK_BATCH);
    const { error } = await supabase.from('doc_chunks').upsert(
      batch.map((c) => ({
        id: c.id, doc_id: c.docId, idx: c.idx, text: c.text, word_count: c.wordCount,
      })),
      { onConflict: 'id' }
    );
    if (error) throw new Error(`doc_chunks @${i}: ${error.message}`);
    process.stdout.write(`\r  chunks ${Math.min(i + CHUNK_BATCH, chunks.length)}/${chunks.length}`);
  }

  console.log('\n\ndone. Verify with:');
  console.log("  select count(*) from doc_chunks;   -- expect " + chunks.length);
  console.log('\nKeyword search works immediately (tsvector is a generated column).');
  console.log('Embeddings are still null — vector search stays inactive until they are populated.');
}

main().catch((e) => { console.error('\n' + e.message); process.exit(1); });
