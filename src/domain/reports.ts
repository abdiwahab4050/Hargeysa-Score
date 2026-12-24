import type { Competition, District, DisciplinaryRecord, Fixture, Stadium, Team, CoachRecord, StandingsRow, ActivityLog } from '@/types/league';
import { formatScore } from './matches';
import type { TopScorerSummary } from './standings';

/** A table that looks the same on screen, in Excel and in PDF. */
export interface Report {
  title: string;
  columns: { label: string; numeric?: boolean }[];
  rows: (string | number)[][];
}

const text = (...labels: string[]) => labels.map((label) => ({ label }));
const numeric = (...labels: string[]) => labels.map((label) => ({ label, numeric: true }));
const nameIn = (list: { id: string; name: string }[]) => {
  const names = new Map(list.map((item) => [item.id, item.name]));
  return (id: string) => names.get(id) ?? '';
};

export const teamsReport = (teams: Team[], districts: District[]): Report => ({
  title: 'Team registrations',
  columns: [...text('Team', 'Division', 'District', 'Head Coach', 'Coach Phone', 'Registered', 'Status')],
  rows: teams.map((t) => [
    t.name, t.division, nameIn(districts)(t.districtId), t.headCoachName, t.headCoachPhone, t.registrationDate, t.status,
  ]),
});

export const playersReport = (teams: Team[]): Report => ({
  title: 'Total players per team',
  columns: [...text('Team', 'Division', 'Status'), ...numeric('Total Players')],
  rows: [
    ...teams.map((t) => [t.name, t.division, t.status, t.totalPlayers]),
    ['All teams', '', '', teams.reduce((sum, t) => sum + t.totalPlayers, 0)],
  ],
});

export const coachesReport = (coaches: CoachRecord[], teams: Team[]): Report => ({
  title: 'Coach information',
  columns: text('Coach', 'Role', 'Team', 'Phone', 'Email'),
  rows: coaches.map((c) => [c.fullName, c.role, nameIn(teams)(c.teamId), c.phone ?? '', c.email ?? '']),
});

export function fixturesReport(
  title: string,
  fixtures: Fixture[],
  { teams, stadiums, competitions }: { teams: Team[]; stadiums: Pick<Stadium, 'id' | 'name'>[]; competitions?: Competition[] }
): Report {
  const team = nameIn(teams);
  const stadium = nameIn(stadiums);
  const competition = nameIn(competitions ?? []);
  return {
    title,
    columns: text(...(competitions ? ['Competition'] : []), 'Round', 'Home', 'Away', 'Stadium', 'Date', 'Kickoff', 'Status', 'Score'),
    rows: fixtures.map((f) => [
      ...(competitions ? [competition(f.competitionId)] : []),
      f.round, team(f.homeTeamId), team(f.awayTeamId), stadium(f.stadiumId), f.date, f.kickoffTime, f.status,
      f.status === 'Played' ? formatScore(f) : '',
    ]),
  };
}

export const standingsReport = (rows: StandingsRow[]): Report => ({
  title: 'League standings',
  columns: [...numeric('Pos'), ...text('Team'), ...numeric('P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts')],
  rows: rows.map((r) => [r.position, r.team.name, r.played, r.won, r.drawn, r.lost, r.gf, r.ga, r.gd, r.points]),
});

export const scorersReport = (scorers: TopScorerSummary[]): Report => ({
  title: 'Top scorers',
  columns: [...numeric('Rank'), ...text('Player', 'Team'), ...numeric('Matches Scored', 'Goals')],
  rows: scorers.map((s, i) => [i + 1, s.playerName, s.teamName, s.matchesScored, s.goals]),
});

export const cardsReport = (type: 'Yellow' | 'Red', cards: DisciplinaryRecord[], teams: Team[]): Report => ({
  title: `${type} cards`,
  columns: [...text('Player', 'Jersey', 'Team'), ...numeric('Minute'), ...text('Date', 'Reason')],
  rows: cards
    .filter((c) => c.cardType === type)
    .map((c) => [c.playerName, c.jerseyNumber ?? '', nameIn(teams)(c.teamId), c.minute, c.date, c.reason ?? '']),
});

export function statisticsReport(teams: Team[], fixtures: Fixture[], cards: DisciplinaryRecord[]): Report {
  const played = fixtures.filter((f) => f.status === 'Played');
  const goals = played.reduce((sum, f) => sum + (f.homeScore ?? 0) + (f.awayScore ?? 0), 0);
  const count = (status: string) => fixtures.filter((f) => f.status === status).length;
  return {
    title: 'Competition statistics',
    columns: [...text('Measure'), ...numeric('Value')],
    rows: [
      ['Registered teams', teams.length],
      ['Approved teams', teams.filter((t) => t.status === 'Approved').length],
      ['Registered players', teams.reduce((sum, t) => sum + t.totalPlayers, 0)],
      ['Matches on the schedule', fixtures.length - count('Cancelled')],
      ['Played matches', played.length],
      ['Postponed matches', count('Postponed')],
      ['Goals', goals],
      ['Goals per match', played.length ? Number((goals / played.length).toFixed(2)) : 0],
      ['Yellow cards', cards.filter((c) => c.cardType === 'Yellow').length],
      ['Red cards', cards.filter((c) => c.cardType === 'Red').length],
    ],
  };
}

export const stadiumsReport = (stadiums: Stadium[], districts: District[], fixtures: Fixture[]): Report => ({
  title: 'Stadium utilisation',
  columns: [...text('Stadium', 'District', 'Status'), ...numeric('Capacity', 'Played', 'Still to Play', 'Postponed or Cancelled')],
  rows: stadiums.map((s) => {
    const hosted = fixtures.filter((f) => f.stadiumId === s.id);
    const played = hosted.filter((f) => f.status === 'Played').length;
    const off = hosted.filter((f) => f.status === 'Postponed' || f.status === 'Cancelled').length;
    return [s.name, nameIn(districts)(s.districtId), s.status, s.capacity, played, hosted.length - played - off, off];
  }),
});

export const competitionsReport = (competitions: Competition[], teams: Team[], fixtures: Fixture[]): Report => ({
  title: 'Competition summary',
  columns: [...text('Competition', 'Season', 'Format', 'Status'), ...numeric('Teams', 'Matches', 'Played', 'Goals')],
  rows: competitions.map((c) => {
    const matches = fixtures.filter((f) => f.competitionId === c.id && f.status !== 'Cancelled');
    const played = matches.filter((f) => f.status === 'Played');
    return [
      c.name, c.season, c.format, c.status, teams.filter((t) => t.competitionId === c.id).length, matches.length, played.length,
      played.reduce((sum, f) => sum + (f.homeScore ?? 0) + (f.awayScore ?? 0), 0),
    ];
  }),
});

export const activityReport = (logs: ActivityLog[]): Report => ({
  title: 'Activity log',
  columns: text('Time', 'Person', 'Role', 'Action', 'Record', 'Category'),
  rows: logs.map((l) => [l.timestamp, l.actor, l.actorRole, l.action, l.affectedRecord, l.category]),
});
