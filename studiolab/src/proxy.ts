import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Supabase session refresh.
 *
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` and the named export
 * `middleware` to `proxy`. The edge runtime is NOT supported here — `proxy` always
 * runs on nodejs and that is not configurable. The @supabase/ssr docs still show
 * the old middleware naming; this is the adapted version.
 *
 * Do not add logic between createServerClient() and getUser(). A stray await there
 * makes sessions randomly fail to refresh and users get logged out at random.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // Refreshes the auth token and writes it back onto the response.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    /*
     * Everything except static assets and image files — those never need a session
     * and running this on them wastes a nodejs invocation per request.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)',
  ],
};
