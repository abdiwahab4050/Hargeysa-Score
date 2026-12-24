import 'server-only';
import type { z } from 'zod';
import { localDate, toKickoffInstant, addDays } from '@/domain/dates';
import { assignSlots, planMatches, SchedulingError } from '@/domain/scheduling';
import type * as v from '@/domain/validation';
import type { ConflictCheckResult } from '@/types/league';
import type { Json } from '@/types/database';
import type { Staff } from '../auth';
import { AppError, run } from '../errors';
import { loadStaffSnapshot } from '../snapshots';

/** Day-to-day operations of a League Manager. Row-level security confines every call to assigned competitions. */

type Input<S extends z.ZodType> = z.output<S>;
const json = (value: unknown) => value as Json;
const orNull = (value: string) => value || null;

export const saveTeam = async ({ db }: Staff, id: string | null, team: Input<typeof v.teamSchema>) => ({
  // The generated type does not know that the id may be null for a new team.
  id: await run(db.rpc('save_team', { p_team_id: id as string, p_team: json(team) })),
});

export async function setTeamStatus({ db }: Staff, id: string, status: Input<typeof v.teamStatusSchema>['status']) {
  await run(db.from('teams').update({ status }).eq('id', id).select('id').single());
}

export async function saveCoach({ db }: Staff, id: string | null, coach: Input<typeof v.coachSchema>) {
  const row = {
    team_id: coach.teamId, role: coach.role, full_name: coach.fullName,
    phone: orNull(coach.phone), email: orNull(coach.email),
  };
  if (id) await run(db.from('coaches').update(row).eq('id', id).select('id').single());
  else await run(db.from('coaches').insert(row).select('id').single());
}

export async function deleteCoach({ db }: Staff, id: string) {
  const coach = await run(db.from('coaches').select('role').eq('id', id).single());
  if (coach.role === 'Head Coach') throw new AppError(422, 'Every team needs a head coach. Edit this record instead.');
  await run(db.from('coaches').delete().eq('id', id).select('id').single());
}

export async function createFixture({ db }: Staff, fixture: Input<typeof v.fixtureSchema>) {
  const { competitionId, date, kickoffTime, ...rest } = fixture;
  await run(db.rpc('create_fixtures', {
    p_competition_id: competitionId,
    p_fixtures: json([{ ...rest, kickoffAt: toKickoffInstant(date, kickoffTime) }]),
  }));
}

export async function updateFixture({ db }: Staff, id: string, f: Input<typeof v.fixtureUpdateSchema>) {
  await run(db.rpc('update_fixture_schedule', {
    p_fixture_id: id, p_kickoff_at: toKickoffInstant(f.date, f.kickoffTime), p_stadium_id: f.stadiumId,
    p_status: f.status, p_referee: f.referee, p_change_reason: f.changeReason, p_lineup: json(f.lineup),
    p_publish: f.publishAnnouncement,
  }));
}

export const checkConflicts = async ({ db }: Staff, f: Input<typeof v.conflictSchema>) =>
  (await run(db.rpc('check_fixture_conflicts', {
    p_fixture_id: f.fixtureId, p_home_team_id: f.homeTeamId, p_away_team_id: f.awayTeamId,
    p_stadium_id: f.stadiumId, p_kickoff_at: toKickoffInstant(f.date, f.kickoffTime),
  }))) as unknown as ConflictCheckResult;

/** Draws the next matches for the competition's format and saves them together, or not at all. */
export async function generateFixtures(staff: Staff, input: Input<typeof v.generateSchema>) {
  const snapshot = await loadStaffSnapshot(staff);
  const competition = snapshot.competitions.find((c) => c.id === input.competitionId);
  if (!competition) throw new AppError(403, 'This competition is not assigned to you.');
  if (input.startDate < localDate(new Date())) throw new AppError(422, 'The start date cannot be in the past.');
  const usable = new Set(snapshot.stadiums.filter((s) => s.status !== 'Maintenance').map((s) => s.id));
  if (input.stadiumIds.some((id) => !usable.has(id))) throw new AppError(422, 'One of the stadiums is not available.');

  const teams = snapshot.teams.filter(
    (t) => t.competitionId === competition.id && (input.division === 'all' || t.division === input.division)
  );
  const fixtures = snapshot.fixtures.filter((f) => f.competitionId === competition.id);
  const slotMinutes = snapshot.settings.matchDurationMinutes + snapshot.settings.minBufferMinutes;
  const maxDays = 180;
  const bookings = await run(staff.db.rpc('stadium_bookings', {
    p_from: toKickoffInstant(input.startDate, '00:00'),
    p_to: toKickoffInstant(addDays(input.startDate, maxDays + 1), '00:00'),
  }));
  try {
    const plan = planMatches(competition, teams, fixtures, input.groupCount);
    const scheduled = assignSlots(plan.matches, {
      startDate: input.startDate, kickoffTimes: input.kickoffTimes, stadiumIds: input.stadiumIds, slotMinutes, maxDays,
      bookings: bookings.map((b) => ({ stadiumId: b.stadium_id, startsAt: Date.parse(b.starts_at), endsAt: Date.parse(b.ends_at) })),
      teamDays: new Set(
        fixtures.filter((f) => f.status !== 'Postponed' && f.status !== 'Cancelled')
          .flatMap((f) => [`${f.homeTeamId}|${f.date}`, `${f.awayTeamId}|${f.date}`])
      ),
    });
    const created = await run(staff.db.rpc('create_fixtures', {
      p_competition_id: competition.id,
      p_fixtures: json(scheduled.map(({ date, kickoffTime, ...m }) => ({ ...m, kickoffAt: toKickoffInstant(date, kickoffTime) }))),
      p_groups: json(plan.groups),
    }));
    return { created };
  } catch (error) {
    if (error instanceof SchedulingError) throw new AppError(422, error.message);
    throw error;
  }
}

export async function confirmResult({ db }: Staff, id: string, result: Input<typeof v.resultSchema>) {
  await run(db.rpc('confirm_match_result', { p_fixture_id: id, p_result: json(result) }));
}

export async function recordCard({ db }: Staff, c: Input<typeof v.cardSchema>) {
  await run(db.from('disciplinary_records').insert({
    competition_id: c.competitionId, fixture_id: c.matchId, team_id: c.teamId, player_name: c.playerName,
    jersey_number: orNull(c.jerseyNumber), card_type: c.cardType, minute: c.minute, reason: orNull(c.reason),
    incident_date: c.date,
  }).select('id').single());
}

export async function deleteCard({ db }: Staff, id: string) {
  await run(db.from('disciplinary_records').delete().eq('id', id).select('id').single());
}

export async function saveSuspensionRules({ db }: Staff, competitionId: string, r: Input<typeof v.suspensionRulesSchema>) {
  await run(db.from('suspension_rules').update({
    yellow_card_threshold: r.yellowCardThreshold, yellow_ban_matches: r.yellowAccumulationBanMatches,
    red_ban_matches: r.directRedBanMatches, notes: r.notes, updated_at: new Date().toISOString(),
  }).eq('competition_id', competitionId).select('competition_id').single());
}

export async function saveAnnouncement({ db }: Staff, id: string | null, a: Input<typeof v.announcementSchema>) {
  const row = { title: a.title, category: a.category, content: a.content, status: a.status };
  if (id) await run(db.from('announcements').update(row).eq('id', id).select('id').single());
  else await run(db.from('announcements').insert({ ...row, competition_id: a.competitionId }).select('id').single());
}
