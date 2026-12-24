import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/lib/env';
import { SESSION_ONLY_COOKIE, sessionCookieOptions } from '@/lib/supabase/server';

/**
 * Renews the staff session cookie, and sends visitors without one to the login page.
 * This is a convenience only: pages, API routes and the database each check access again.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const sessionOnly = request.cookies.has(SESSION_ONLY_COOKIE);
  const supabase = createServerClient(env().SUPABASE_URL, env().SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items) {
          response.cookies.set(name, value, sessionCookieOptions(options, sessionOnly));
        }
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const login = NextResponse.redirect(new URL('/login', request.url));
    for (const cookie of response.cookies.getAll()) login.cookies.set(cookie);
    return login;
  }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/admin/:path*', '/manager/:path*'] };
