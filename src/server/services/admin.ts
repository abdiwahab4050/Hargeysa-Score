import 'server-only';
import type { AuthError } from '@supabase/supabase-js';
import type { z } from 'zod';
import type * as v from '@/domain/validation';
import { createServiceClient } from '@/lib/supabase/server';
import type { AccountStatus } from '@/types/league';
import type { Json } from '@/types/database';
import type { Staff } from '../auth';
import { AppError, run } from '../errors';
import { sendPasswordReset } from './accounts';

/** Platform-wide operations of the System Admin. */

type Input<S extends z.ZodType> = z.output<S>;
const json = (value: unknown) => value as Json;

function authProblem(error: AuthError): Error {
  if (error.code === 'email_exists') return new AppError(409, 'An account with this email already exists.');
  if (error.code === 'weak_password') return new AppError(422, 'Choose a stronger password.');
  return error;
}

/** A blocked account cannot sign in or renew its session. */
const banFor = (status: AccountStatus) => (status === 'Active' ? 'none' : '876000h');

export async function registerManager({ db }: Staff, input: Input<typeof v.newManagerSchema>) {
  const { password, ...profile } = input;
  const auth = createServiceClient().auth.admin;
  const { data, error } = await auth.createUser({
    email: profile.email, password, email_confirm: true, ban_duration: banFor(profile.status),
  });
  if (error) throw authProblem(error);
  try {
    await run(db.rpc('save_manager', { p_id: data.user.id, p_data: json(profile), p_is_new: true }));
  } catch (cause) {
    // Never leave a login without a staff profile behind.
    await auth.deleteUser(data.user.id);
    throw cause;
  }
}

const findManager = ({ db }: Staff, id: string) =>
  run(db.from('profiles').select('id, email, status').eq('id', id).eq('role', 'league_manager').single());

export async function updateManager(staff: Staff, id: string, input: Input<typeof v.managerSchema>) {
  const { password, ...profile } = input;
  const before = await findManager(staff, id);
  const auth = createServiceClient().auth.admin;
  const { error } = await auth.updateUserById(id, {
    ...(profile.email !== before.email && { email: profile.email, email_confirm: true }),
    ban_duration: banFor(profile.status),
  });
  if (error) throw authProblem(error);
  try {
    await run(staff.db.rpc('save_manager', { p_id: id, p_data: json(profile), p_is_new: false }));
  } catch (cause) {
    await auth.updateUserById(id, { email: before.email, email_confirm: true, ban_duration: banFor(before.status) });
    throw cause;
  }
  if (password) {
    const { error: passwordError } = await auth.updateUserById(id, { password });
    if (passwordError) throw authProblem(passwordError);
    await run(staff.db.from('profiles').update({ last_password_reset: new Date().toISOString() }).eq('id', id).select('id').single());
  }
}

export async function setManagerStatus(staff: Staff, id: string, status: AccountStatus) {
  await findManager(staff, id);
  await run(staff.db.from('profiles').update({ status }).eq('id', id).select('id').single());
  const { error } = await createServiceClient().auth.admin.updateUserById(id, { ban_duration: banFor(status) });
  if (error) throw authProblem(error);
}

export async function resetManagerPassword(staff: Staff, id: string) {
  const manager = await findManager(staff, id);
  if (manager.status !== 'Active') throw new AppError(422, 'Activate the account before resetting its password.');
  if (!(await sendPasswordReset(manager.email))) {
    throw new AppError(502, 'The reset email could not be sent. Check the email settings, or set a new password under Edit.');
  }
  await run(staff.db.from('profiles').update({ last_password_reset: new Date().toISOString() }).eq('id', id).select('id').single());
}

export const saveCompetition = async ({ db }: Staff, id: string | null, input: Input<typeof v.competitionSchema>) => ({
  id: await run(db.rpc('save_competition', { p_id: id as string, p_data: json(input) })),
});

export async function saveDistrict({ db }: Staff, id: string | null, input: Input<typeof v.districtSchema>) {
  if (id) await run(db.from('districts').update(input).eq('id', id).select('id').single());
  else await run(db.from('districts').insert(input).select('id').single());
}

export const saveStadium = async ({ db }: Staff, id: string | null, input: Input<typeof v.stadiumSchema>) => ({
  id: await run(db.rpc('save_stadium', { p_id: id as string, p_stadium: json(input.stadium), p_contact: json(input.contact) })),
});

export async function saveSettings({ db }: Staff, s: Input<typeof v.settingsSchema>) {
  await run(db.from('system_settings').update({
    current_season: s.currentSeason, match_duration_minutes: s.matchDurationMinutes, min_buffer_minutes: s.minBufferMinutes,
    min_players_per_team: s.minPlayersPerTeam, max_players_per_team: s.maxPlayersPerTeam,
    public_portal_enabled: s.publicPortalEnabled, auto_publish_fixture_changes: s.autoPublishFixtureChanges,
    updated_at: new Date().toISOString(),
  }).eq('id', true).select('id').single());
}
