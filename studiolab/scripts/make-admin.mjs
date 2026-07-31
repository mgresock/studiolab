/**
 * Promote an existing account to admin.
 *
 *   node scripts/make-admin.mjs someone@cornell.edu
 *
 * The account must already exist — sign up through /login first. This script
 * never sets or reads a password; it only changes profiles.role, which is the
 * one thing RLS will not let the app itself do.
 */
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

async function loadEnv() {
  const raw = await readFile(join(ROOT, '.env.local'), 'utf-8');
  const env = {};
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const email = process.argv[2];
const role = process.argv[3] ?? 'admin';

if (!email) {
  console.error('Usage: node scripts/make-admin.mjs <email> [admin|member|guest]');
  process.exit(1);
}
if (!['admin', 'member', 'guest'].includes(role)) {
  console.error(`Invalid role "${role}". Use admin, member, or guest.`);
  process.exit(1);
}

const env = await loadEnv();
if (!env.SUPABASE_SECRET_KEY) {
  console.error('SUPABASE_SECRET_KEY is empty in .env.local.');
  process.exit(1);
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

// Find the auth user by email (admin API — paginated, so scan pages).
let userId = null;
for (let page = 1; page <= 20 && !userId; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
  if (error) { console.error(error.message); process.exit(1); }
  const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (hit) userId = hit.id;
  if (data.users.length < 200) break;
}

if (!userId) {
  console.error(`No account found for ${email}. Sign up at /login first, then re-run this.`);
  process.exit(1);
}

const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
if (error) { console.error(error.message); process.exit(1); }

const { data: check } = await supabase
  .from('profiles').select('name, role, initials').eq('id', userId).single();

console.log(`${email} -> role="${check?.role}" (${check?.name})`);
