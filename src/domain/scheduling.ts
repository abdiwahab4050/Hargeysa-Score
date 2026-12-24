import type { Competition, Fixture, MatchStage, Team } from '@/types/league';
import { addDays, toKickoffInstant } from './dates';
import { calculateStandings, groupNames } from './standings';

export interface PlannedMatch {
  homeTeamId: string;
  awayTeamId: string;
  round: string;
  stage: MatchStage;
}

export interface Booking {
  stadiumId: string;
  startsAt: number;
  endsAt: number;
}

export interface ScheduledMatch extends PlannedMatch {
  stadiumId: string;
  date: string;
  kickoffTime: string;
}

/** A problem the League Manager can fix, with a message that says how. */
export class SchedulingError extends Error {}

const pairKey = (a: string, b: string) => [a, b].sort().join('|');

/** Circle method: every team meets every other once, and plays at most once per round. */
export function roundRobin(teamIds: string[]): [string, string][][] {
  const ring: (string | null)[] = teamIds.length % 2 ? [...teamIds, null] : [...teamIds];
  const rounds: [string, string][][] = [];
  for (let r = 0; r < ring.length - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < ring.length / 2; i++) {
      const a = ring[i];
      const b = ring[ring.length - 1 - i];
      // Alternate the fixed team so home matches are shared fairly.
      if (a && b) pairs.push(r % 2 && i === 0 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    ring.splice(1, 0, ring.pop()!);
  }
  return rounds;
}

export function knockoutRoundName(teamCount: number): string {
  if (teamCount <= 2) return 'Final';
  if (teamCount <= 4) return 'Semi-finals';
  if (teamCount <= 8) return 'Quarter-finals';
  return `Round of ${2 ** Math.ceil(Math.log2(teamCount))}`;
}

/** Pairs best seed against lowest. The best seeds get byes when the count is not a power of two. */
export function pairKnockoutRound(seeds: string[]): PlannedMatch[] {
  const byes = 2 ** Math.ceil(Math.log2(seeds.length)) - seeds.length;
  const playing = seeds.slice(byes);
  return playing.slice(0, playing.length / 2).map((home, i) => ({
    homeTeamId: home,
    awayTeamId: playing[playing.length - 1 - i],
    round: knockoutRoundName(seeds.length),
    stage: 'Knockout' as const,
  }));
}

export function knockoutLoser(match: Fixture): string {
  const home = (match.homeScore ?? 0) + (match.homePenalties ?? 0) / 100;
  const away = (match.awayScore ?? 0) + (match.awayPenalties ?? 0) / 100;
  return home > away ? match.awayTeamId : match.homeTeamId;
}

function planLeague(teams: Team[], existing: Fixture[], stage: MatchStage): PlannedMatch[] {
  const done = new Set(existing.map((f) => pairKey(f.homeTeamId, f.awayTeamId)));
  return roundRobin(teams.map((t) => t.id)).flatMap((pairs, index) =>
    pairs
      .filter(([home, away]) => !done.has(pairKey(home, away)))
      .map(([homeTeamId, awayTeamId]) => ({ homeTeamId, awayTeamId, round: `Matchday ${index + 1}`, stage }))
  );
}

function planNextKnockoutRound(seeds: string[], knockout: Fixture[]): PlannedMatch[] {
  if (knockout.some((f) => f.status !== 'Played')) {
    throw new SchedulingError('Confirm the results of the current knockout round before drawing the next one.');
  }
  const eliminated = new Set(knockout.map(knockoutLoser));
  const remaining = seeds.filter((id) => !eliminated.has(id));
  if (remaining.length < 2) {
    throw new SchedulingError(knockout.length ? 'The final has been played. There are no more rounds to draw.' : 'At least two approved teams are needed.');
  }
  return pairKnockoutRound(remaining);
}

export interface Plan {
  matches: PlannedMatch[];
  /** New group for each team, only when groups are being drawn. */
  groups: Record<string, string>;
}

/** Decides which matches come next for a competition format. */
export function planMatches(
  competition: Pick<Competition, 'id' | 'format'>,
  allTeams: Team[],
  allFixtures: Fixture[],
  groupCount: number
): Plan {
  const teams = allTeams
    .filter((t) => t.status === 'Approved')
    .sort((a, b) => a.registrationDate.localeCompare(b.registrationDate) || a.name.localeCompare(b.name));
  const ids = new Set(teams.map((t) => t.id));
  const fixtures = allFixtures.filter((f) => f.status !== 'Cancelled' && ids.has(f.homeTeamId) && ids.has(f.awayTeamId));
  if (teams.length < 2) throw new SchedulingError('At least two approved teams are needed.');
  const nothingLeft = () => new SchedulingError('Every match is already on the schedule.');

  if (competition.format === 'Round-Robin') {
    const matches = planLeague(teams, fixtures, 'Round-Robin');
    if (!matches.length) throw nothingLeft();
    return { matches, groups: {} };
  }

  const knockout = fixtures.filter((f) => f.stage === 'Knockout');
  if (competition.format === 'Knockout') {
    return { matches: planNextKnockoutRound(teams.map((t) => t.id), knockout), groups: {} };
  }

  // Group + Knockout
  const groupFixtures = fixtures.filter((f) => f.stage === 'Group Stage');
  const groups: Record<string, string> = {};
  if (groupNames(teams).length === 0) {
    if (teams.length < groupCount * 2) {
      throw new SchedulingError(`${groupCount} groups need at least ${groupCount * 2} approved teams.`);
    }
    teams.forEach((t, i) => (groups[t.id] = `Group ${String.fromCharCode(65 + (i % groupCount))}`));
  } else if (knockout.length === 0) {
    // Teams approved after the draw join the smallest group.
    for (const team of teams.filter((t) => !t.groupName)) {
      const size = (name: string) =>
        teams.filter((t) => (groups[t.id] ?? t.groupName) === name).length;
      groups[team.id] = groupNames(teams).sort((a, b) => size(a) - size(b))[0];
    }
  }
  const grouped = teams.map((t) => ({ ...t, groupName: groups[t.id] ?? t.groupName }));
  const names = groupNames(grouped);

  if (knockout.length === 0) {
    const byRound = names
      .flatMap((name) =>
        planLeague(grouped.filter((t) => t.groupName === name), groupFixtures, 'Group Stage')
      )
      .sort((a, b) => a.round.localeCompare(b.round, 'en', { numeric: true }));
    if (byRound.length) return { matches: byRound, groups };
  }
  if (groupFixtures.some((f) => f.status !== 'Played')) {
    throw new SchedulingError('Confirm every group-stage result before drawing the knockout round.');
  }
  // Group winners are seeded first, then runners-up, so winners meet runners-up.
  const tables = names.map((name) => calculateStandings(competition, grouped, fixtures, 'all', name));
  const seeds = [0, 1].flatMap((place) => tables.flatMap((table) => (table[place] ? [table[place].team.id] : [])));
  return { matches: planNextKnockoutRound(seeds, knockout), groups };
}

/**
 * Gives every match the earliest free day, kickoff time and stadium.
 * Rounds stay in order and no team plays twice on one day.
 */
export function assignSlots(
  matches: PlannedMatch[],
  options: {
    startDate: string;
    kickoffTimes: string[];
    stadiumIds: string[];
    slotMinutes: number;
    bookings: Booking[];
    /** Days on which a team already plays, as `teamId|YYYY-MM-DD`. */
    teamDays: Set<string>;
    maxDays?: number;
  }
): ScheduledMatch[] {
  const { kickoffTimes, stadiumIds, slotMinutes, maxDays = 180 } = options;
  const bookings = [...options.bookings];
  const teamDays = new Set(options.teamDays);
  const times = [...kickoffTimes].sort();
  const scheduled: ScheduledMatch[] = [];
  let roundStart = 0;
  let lastDay = 0;
  let currentRound = matches[0]?.round;

  for (const match of matches) {
    if (match.round !== currentRound) {
      currentRound = match.round;
      roundStart = lastDay + 1;
    }
    let placed = false;
    for (let day = roundStart; day < maxDays && !placed; day++) {
      const date = addDays(options.startDate, day);
      if (teamDays.has(`${match.homeTeamId}|${date}`) || teamDays.has(`${match.awayTeamId}|${date}`)) continue;
      for (const kickoffTime of times) {
        const startsAt = Date.parse(toKickoffInstant(date, kickoffTime));
        const endsAt = startsAt + slotMinutes * 60_000;
        const stadiumId = stadiumIds.find(
          (id) => !bookings.some((b) => b.stadiumId === id && b.startsAt < endsAt && startsAt < b.endsAt)
        );
        if (!stadiumId) continue;
        bookings.push({ stadiumId, startsAt, endsAt });
        teamDays.add(`${match.homeTeamId}|${date}`).add(`${match.awayTeamId}|${date}`);
        scheduled.push({ ...match, stadiumId, date, kickoffTime });
        lastDay = Math.max(lastDay, day);
        placed = true;
        break;
      }
    }
    if (!placed) {
      throw new SchedulingError(
        `Not enough free slots within ${maxDays} days. Add kickoff times or stadiums and try again.`
      );
    }
  }
  return scheduled;
}
