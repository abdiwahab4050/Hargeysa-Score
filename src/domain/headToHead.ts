import type { Fixture, Team } from '@/types/league';

type Club = Pick<Team, 'id' | 'name' | 'districtId'>;

/** A club registers again for every competition, so the same name and district means the same club. */
export const isSameClub = (a: Club, b: Club) =>
  a.id === b.id || (a.districtId === b.districtId && a.name.trim().toLowerCase() === b.name.trim().toLowerCase());

const newestFirst = (a: Fixture, b: Fixture) =>
  `${b.date} ${b.kickoffTime}`.localeCompare(`${a.date} ${a.kickoffTime}`);

export interface HeadToHeadRecord {
  /** Confirmed results between the two clubs, newest first. */
  meetings: Fixture[];
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
}

/** Every confirmed result between two clubs, in all competitions, seen from the first club. */
export function headToHead(club: Club, opponent: Club, teams: Club[], fixtures: Fixture[]): HeadToHeadRecord {
  const own = new Set(teams.filter((t) => isSameClub(t, club)).map((t) => t.id));
  const other = new Set(teams.filter((t) => isSameClub(t, opponent)).map((t) => t.id));
  const record: HeadToHeadRecord = { meetings: [], wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };

  for (const match of fixtures) {
    if (match.status !== 'Played' || match.homeScore === undefined || match.awayScore === undefined) continue;
    const atHome = own.has(match.homeTeamId) && other.has(match.awayTeamId);
    const away = own.has(match.awayTeamId) && other.has(match.homeTeamId);
    if (!atHome && !away) continue;
    const [scored, conceded] = atHome ? [match.homeScore, match.awayScore] : [match.awayScore, match.homeScore];
    record.meetings.push(match);
    record.goalsFor += scored;
    record.goalsAgainst += conceded;
    // As in the tables, a match decided on penalties is a draw.
    if (scored > conceded) record.wins += 1;
    else if (scored < conceded) record.losses += 1;
    else record.draws += 1;
  }
  record.meetings.sort(newestFirst);
  return record;
}
