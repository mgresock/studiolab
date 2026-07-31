/**
 * Post-migration check: confirms every expected table exists, reports row counts,
 * and exercises the hybrid_search RPC in keyword-only mode.
 *
 *   node scripts/verify-db.mjs
 */
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const TABLES = [
  'profiles', 'documents', 'doc_chunks', 'citations', 'case_studies',
  'glossary_terms', 'glossary_revisions', 'board_notes', 'concept_nodes',
  'concept_edges', 'timeline_entries', 'questions', 'question_replies',
  'question_votes', 'announcements', 'events', 'event_rsvps', 'opportunities',
  'archive_projects', 'activity',
];

async function loadEnv() {
  const raw = await readFile(join(ROOT, '.env.local'), 'utf-8');
  const env = {};
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const main = async () => {
  const env = await loadEnv();
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });

  let missing = 0;
  console.log('table                 rows');
  console.log('─────────────────────────────');

  for (const t of TABLES) {
    // NOT head:true — a bodyless 404 yields no error object, so a missing table
    // reports as a healthy count of 0. A real GET surfaces PGRST205 properly.
    const { data, count, error } = await supabase
      .from(t)
      .select('*', { count: 'exact' })
      .limit(1);

    if (error) {
      console.log(`${t.padEnd(21)} MISSING  (${error.code})`);
      missing++;
    } else if (data === null) {
      console.log(`${t.padEnd(21)} MISSING  (null response)`);
      missing++;
    } else {
      console.log(`${t.padEnd(21)} ${count ?? 0}`);
    }
  }

  console.log('─────────────────────────────');
  if (missing) {
    console.log(`\n${missing} table(s) missing — run supabase/schema.sql in the SQL editor.`);
    process.exit(1);
  }
  console.log('all tables present.\n');

  // Keyword-only mode: null embedding, so this works before embeddings exist.
  const { data, error } = await supabase.rpc('hybrid_search', {
    query_text: 'transmedia knowledge',
    query_embedding: null,
    match_count: 3,
  });

  if (error) {
    console.log(`hybrid_search FAILED: ${error.message}`);
    process.exit(1);
  }
  if (!data?.length) {
    console.log('hybrid_search returned 0 rows — expected if push-corpus.mjs has not run yet.');
  } else {
    console.log(`hybrid_search ok — ${data.length} hits for "transmedia knowledge":`);
    for (const r of data) console.log(`  ${r.title} [${Number(r.score).toFixed(5)}]`);
  }
};

main().catch((e) => { console.error(e.message); process.exit(1); });
