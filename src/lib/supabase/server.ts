import 'server-only';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { env } from '@/lib/env';
import type { Database } from '@/types/database';

/** Present when the person did not tick "Keep me logged in". */
export const SESSION_ONLY_COOKIE = 'hs-session-only';

/** Session cookies are unreadable by scripts, and expire with the browser when asked to. */
export function sessionCookieOptions(options: CookieOptions, sessionOnly: boolean): CookieOptions {
  const secured: CookieOptions = {
    ...options,
    httpOnly: true,
    sameSite: 'lax',
    secure: env().APP_URL.startsWith('https://'),
    path: '/',
  };
  if (sessionOnly && options.maxAge !== 0) {
    delete secured.maxAge;
    delete secured.expires;
  }
  return secured;
}

/** Acts as the signed-in staff member: every query is subject to row-level security. */
export async function createStaffClient(sessionOnly?: boolean) {
  const store = await cookies();
  const isSessionOnly = sessionOnly ?? store.has(SESSION_ONLY_COOKIE);
  return createServerClient<Database>(env().SUPABASE_URL, env().SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items) => {
        try {
          for (const { name, value, options } of items) {
            store.set(name, value, sessionCookieOptions(options, isSessionOnly));
          }
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}

const stateless = { auth: { persistSession: false, autoRefreshToken: false } } as const;

/** Acts as an anonymous visitor. */
export const createPublicClient = () =>
  createClient<Database>(env().SUPABASE_URL, env().SUPABASE_PUBLISHABLE_KEY, stateless);

/** Bypasses row-level security. Use only after checking the caller's role. */
export const createServiceClient = () =>
  createClient<Database>(env().SUPABASE_URL, env().SUPABASE_SECRET_KEY, stateless);

export type Db = Awaited<ReturnType<typeof createStaffClient>>;
