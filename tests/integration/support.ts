import { existsSync } from 'node:fs';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url) && process.env.ALLOW_REMOTE_TESTS !== 'yes') {
  throw new Error('These tests create and change records. They only run against a local Supabase.');
}
export const APP = process.env.APP_URL!;
const stateless = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, stateless);
export const visitor = () => createClient(url, process.env.SUPABASE_PUBLISHABLE_KEY!, stateless);

export const unique = () => crypto.randomUUID().slice(0, 8);
export const PASSWORD = 'Test-pass-2027';

export async function must<R extends { data: unknown; error: { message: string } | null }>(
  query: PromiseLike<R>
): Promise<NonNullable<R['data']>> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as NonNullable<R['data']>;
}

export interface Account { id: string; email: string; db: SupabaseClient; api: Api }
export type Api = (method: string, path: string, body?: unknown, headers?: Record<string, string>) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- answers differ per route; tests check them.
  Promise<{ status: number; body: any; headers: Headers }>;

/** Calls the website the way a browser would, with a cookie jar. A new address per caller keeps rate limits apart. */
export function browser(): Api {
  const jar = new Map<string, string>();
  const ip = `10.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
  return async (method, path, body, headers = {}) => {
    const form = body instanceof FormData;
    const response = await fetch(APP + path, {
      method, redirect: 'manual',
      headers: {
        origin: APP, 'x-forwarded-for': ip, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
        ...(body && !form ? { 'content-type': 'application/json' } : {}), ...headers,
      },
      body: form ? body : body ? JSON.stringify(body) : undefined,
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const name = pair.slice(0, pair.indexOf('='));
      const value = pair.slice(name.length + 1);
      if (!value || /max-age=0/i.test(cookie)) jar.delete(name);
      else jar.set(name, value);
    }
    const text = await response.text();
    let parsed: unknown = text;
    try { parsed = JSON.parse(text); } catch { /* A page, not JSON. */ }
    return { status: response.status, body: parsed, headers: response.headers };
  };
}

export async function account(role: 'system_admin' | 'league_manager', signInToSite = true): Promise<Account> {
  const email = `${role}-${unique()}@test.local`;
  const { user } = await must(service.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true }));
  await must(service.from('profiles').insert({ id: user!.id, role, email, full_name: `Test ${role}` }).select());
  const db = visitor();
  await must(db.auth.signInWithPassword({ email, password: PASSWORD }));
  const api = browser();
  if (signInToSite) {
    const login = await api('POST', '/api/auth/login', { email, password: PASSWORD, keepLoggedIn: true });
    if (login.status !== 200) throw new Error(`Login failed: ${JSON.stringify(login.body)}`);
  }
  return { id: user!.id, email, db, api };
}

/** Hargeisa date and time, offset from now. */
export const at = (days: number, time = '20:30') => ({
  date: new Date(Date.now() + 3 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10), kickoffTime: time,
});

export async function league(admin: Account, managers: Account[], format = 'Round-Robin') {
  const tag = unique();
  const district = await must(service.from('districts').insert({ name: `District ${tag}`, code: tag.slice(0, 5).toUpperCase() }).select('id').single());
  const stadium = async (n: number): Promise<string> => (await must(service.from('stadiums').insert({ name: `Stadium ${n} ${tag}`, district_id: district.id }).select('id').single())).id;
  const stadiums = [await stadium(1), await stadium(2)];
  const saved = await admin.api('POST', '/api/admin/competitions', {
    name: `Cup ${tag}`, season: '2027', format, status: 'Active', startDate: '2026-12-01', endDate: '2027-06-30',
    description: '', districtIds: [district.id], managerIds: managers.map((m) => m.id),
  });
  if (saved.status !== 200) throw new Error(JSON.stringify(saved.body));
  return { tag, competitionId: saved.body.id as string, districtId: district.id as string, stadiums };
}

export const teamInput = (l: { competitionId: string; districtId: string; tag: string }, name: string, extra = {}) => ({
  competitionId: l.competitionId, districtId: l.districtId, name: `${name} ${l.tag}`, shortCode: 'TST',
  logoPrimary: '#0f5132', logoSecondary: '#ffffff', division: 'Division 1', headCoachName: 'Coach Test',
  headCoachPhone: '+252 63 000 0000', assistantCoachName: '', totalPlayers: 20, squad: null,
  registrationDate: '2026-12-01', status: 'Approved', ...extra,
});
