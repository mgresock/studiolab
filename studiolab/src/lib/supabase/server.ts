import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Server Supabase client for Server Components, Route Handlers, and Server Actions.
 *
 * Next.js 16: `cookies()` is async — synchronous access was removed entirely.
 */
/**
 * Fail loudly on a misconfigured deployment.
 *
 * These are NEXT_PUBLIC_ and therefore inlined at BUILD time, not read at
 * runtime — a build that runs without them bakes in `undefined` permanently,
 * and adding the variables afterwards does nothing until you rebuild.
 *
 * Without this guard the failure is silent: every query returns no rows, each
 * page renders its empty state, and the site answers 200 while showing nothing.
 * That cost a long debugging session on the first Vercel deploy. A missing
 * config should break the build, not quietly produce an empty site.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} is not set. Add it in Vercel → Settings → Environment Variables ` +
      `with the Production scope ticked, then redeploy WITHOUT the build cache ` +
      `(NEXT_PUBLIC_* is inlined at build time).`
    );
  }
  return value;
}

export const SUPABASE_URL = required(
  'NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_KEY = required(
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // Safe to ignore: proxy.ts refreshes the session on every request.
          }
        },
      },
    }
  );
}

/** Current user's profile (including role), or null when signed out. */
export async function getProfile() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('profiles')
    .select('id, name, role, affiliation, initials')
    .eq('id', user.id)
    .single();

  return data;
}
