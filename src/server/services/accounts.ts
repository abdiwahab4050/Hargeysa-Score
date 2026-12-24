import 'server-only';
import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { createPublicClient, createServiceClient, createStaffClient, SESSION_ONLY_COOKIE } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import { homeFor } from '../auth';
import { AppError, run } from '../errors';

const MINUTES = 60;

/** Counts attempts in the database, so the limit holds across every server instance. */
async function throttle(scope: string, subject: string, max: number, seconds: number) {
  const key = `${scope}:${createHash('sha256').update(subject).digest('hex')}`;
  const allowed = await run(
    createServiceClient().rpc('hit_rate_limit', { p_key: key, p_max: max, p_window_seconds: seconds })
  );
  if (!allowed) throw new AppError(429, 'Too many attempts. Wait 15 minutes and try again.');
}

export async function signIn(input: { email: string; password: string; keepLoggedIn: boolean }, ip: string) {
  await throttle('login-ip', ip, 50, 15 * MINUTES);
  await throttle('login', `${ip}|${input.email}`, 8, 15 * MINUTES);

  const store = await cookies();
  const db = await createStaffClient(!input.keepLoggedIn);
  const { data, error } = await db.auth.signInWithPassword({ email: input.email, password: input.password });
  if (error?.code === 'user_banned') {
    // Supabase checks the password first, so this reveals nothing to a stranger.
    throw new AppError(403, 'This account is not active. Contact the System Admin.');
  }
  // The same answer for an unknown email and a wrong password.
  if (error?.code === 'invalid_credentials') throw new AppError(401, 'The email or password is not correct.');
  if (error) throw error;

  const { data: profile } = await db.from('profiles').select('role, status').eq('id', data.user.id).maybeSingle();
  if (!profile || profile.status !== 'Active') {
    await db.auth.signOut({ scope: 'local' });
    throw new AppError(403, 'This account is not active. Contact the System Admin.');
  }
  if (input.keepLoggedIn) store.delete(SESSION_ONLY_COOKIE);
  else {
    store.set(SESSION_ONLY_COOKIE, '1', {
      httpOnly: true, sameSite: 'lax', path: '/', secure: env().APP_URL.startsWith('https://'),
    });
  }
  return { redirectTo: homeFor(profile.role) };
}

export async function signOut() {
  await (await createStaffClient()).auth.signOut({ scope: 'local' });
  (await cookies()).delete(SESSION_ONLY_COOKIE);
}

/** Sends the reset email. Returns false when it could not be handed to the mail service. */
export async function sendPasswordReset(email: string): Promise<boolean> {
  const { error } = await createPublicClient().auth.resetPasswordForEmail(email);
  if (error) console.error('Password reset email failed:', error.code, error.message);
  return !error;
}

export async function requestPasswordReset(email: string, ip: string) {
  await throttle('forgot-ip', ip, 10, 15 * MINUTES);
  await throttle('forgot', email, 3, 15 * MINUTES);
  // The answer never says whether the account exists.
  await sendPasswordReset(email);
}

export async function resetPassword(input: { tokenHash: string; password: string }, ip: string) {
  await throttle('reset-ip', ip, 20, 15 * MINUTES);
  const db = createPublicClient();
  const { data, error } = await db.auth.verifyOtp({ type: 'recovery', token_hash: input.tokenHash });
  if (error || !data.user) throw new AppError(400, 'This link has expired or was already used. Request a new one.');
  const { error: updateError } = await db.auth.updateUser({ password: input.password });
  if (updateError?.code === 'same_password') throw new AppError(422, 'Choose a password you have not used before. Request a new link to try again.');
  if (updateError) throw updateError;
  // Whoever had access before must sign in again with the new password.
  await db.auth.signOut({ scope: 'global' });
}
