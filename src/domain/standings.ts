import type { Competition, Division, Fixture, StandingsRow, Team } from '@/types/league';

export const DIVISIONS: Division[] = ['Division 1', 'Division 2', 'Division 3'];

export const groupNames = (teams: Team[]): string[] =>
  [...new Set(teams.flatMap((t) => (t.groupName ? [t.groupName] : [])))].sort();

/** Win 3, draw 1, loss 0. Ranked by points, goal difference, then goals scored. */
export function calculateStandings(
  competition: Pick<Competition, 'id' | 'format'> | undefined,
  teams: Team[],
  fixtures: Fixture[],
  division: Division | 'all' = 'all',
  group: string = 'all'
): StandingsRow[] {
  if (!competition) return [];
  const competitionId = competition.id;
  const approvedTeams = teams.filter(
    (t) =>
      t.competitionId === competitionId &&
      t.status === 'Approved' &&
      (division === 'all' || t.division === division) &&
      (group === 'all' || t.groupName === group)
  );

  const completedFixtures = fixtures
    .filter(
      (f) =>
        f.competitionId === competitionId &&
        f.status === 'Played' &&
        // The knockout phase decides the cup, not the group tables.
        !(competition.format === 'Group + Knockout' && f.stage === 'Knockout') &&
        typeof f.homeScore === 'number' &&
        typeof f.awayScore === 'number'
    )
    .sort((a, b) => `${a.date} ${a.kickoffTime}`.localeCompare(`${b.date} ${b.kickoffTime}`));

  const statsMap = new Map<
    string,
    {
      played: number;
      won: number;
      drawn: number;
      lost: number;
      gf: number;
      ga: number;
      points: number;
      form: ('W' | 'D' | 'L')[];
    }
  >();

  approvedTeams.forEach((team) => {
    statsMap.set(team.id, {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
      form: [],
    });
  });

  completedFixtures.forEach((match) => {
    const home = statsMap.get(match.homeTeamId);
    const away = statsMap.get(match.awayTeamId);
    if (!home || !away) return;

    const hs = match.homeScore ?? 0;
    const as = match.awayScore ?? 0;

    home.played += 1;
    away.played += 1;
    home.gf += hs;
    home.ga += as;
    away.gf += as;
    away.ga += hs;

    if (hs > as) {
      home.won += 1;
      home.points += 3;
      home.form.push('W');
      away.lost += 1;
      away.form.push('L');
    } else if (hs < as) {
      away.won += 1;
      away.points += 3;
      away.form.push('W');
      home.lost += 1;
      home.form.push('L');
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
      home.form.push('D');
      away.form.push('D');
    }
  });

  const rows: StandingsRow[] = approvedTeams.map((team) => {
    const s = statsMap.get(team.id)!;
    return {
      position: 0,
      team,
      played: s.played,
      won: s.won,
      drawn: s.drawn,
      lost: s.lost,
      gf: s.gf,
      ga: s.ga,
      gd: s.gf - s.ga,
      points: s.points,
      form: s.form.slice(-5),
    };
  });

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.team.name.localeCompare(b.team.name);
  });

  return rows.map((row, index) => ({ ...row, position: index + 1 }));
}

export interface TopScorerSummary {
  playerName: string;
  teamId: string;
  teamName: string;
  shortCode: string;
  logoPrimary: string;
  logoSecondary: string;
  logoUrl?: string;
  goals: number;
  matchesScored: number;
}

export function getTopScorers(
  competitionId: string | 'all',
  fixtures: Fixture[],
  teams: Team[],
  division: Division | 'all' = 'all'
): TopScorerSummary[] {
  const allowedTeamIds =
    division === 'all'
      ? null
      : new Set(teams.filter((t) => t.division === division).map((t) => t.id));
  const map = new Map<string, { playerName: string; teamId: string; goals: number; matchIds: Set<string> }>();

  fixtures
    .filter(
      (f) =>
        (competitionId === 'all' || f.competitionId === competitionId) &&
        f.status === 'Played'
    )
    .forEach((f) => {
      f.goalScorers.forEach((g) => {
        if (allowedTeamIds && !allowedTeamIds.has(g.teamId)) return;
        const key = `${g.playerName.trim().toLowerCase()}__${g.teamId}`;
        const existing = map.get(key);
        if (existing) {
          existing.goals += 1;
          existing.matchIds.add(f.id);
        } else {
          map.set(key, {
            playerName: g.playerName,
            teamId: g.teamId,
            goals: 1,
            matchIds: new Set([f.id]),
          });
        }
      });
    });

  return Array.from(map.values())
    .map((entry) => {
      const team = teams.find((t) => t.id === entry.teamId);
      return {
        playerName: entry.playerName,
        teamId: entry.teamId,
        teamName: team?.name || 'Unknown Club',
        shortCode: team?.shortCode || 'CLB',
        logoPrimary: team?.logoPrimary || '#0B192C',
        logoSecondary: team?.logoSecondary || '#FFFFFF',
        logoUrl: team?.logoUrl,
        goals: entry.goals,
        matchesScored: entry.matchIds.size,
      };
    })
    .sort((a, b) => b.goals - a.goals || a.playerName.localeCompare(b.playerName));
}
