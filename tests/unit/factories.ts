import type { DisciplinaryRecord, Fixture, Team } from '@/types/league';

export const team = (id: string, extra: Partial<Team> = {}): Team => ({
  id, name: `Team ${id}`, shortCode: id.slice(0, 3).toUpperCase(), logoPrimary: '#000000', logoSecondary: '#ffffff',
  districtId: 'd', competitionId: 'c', division: 'Division 1', headCoachName: 'Coach', headCoachPhone: '1',
  totalPlayers: 20, registrationDate: '2027-01-01', status: 'Approved', ...extra,
});

let next = 0;
export const fixture = (home: string, away: string, extra: Partial<Fixture> = {}): Fixture => ({
  id: `f${++next}`, competitionId: 'c', round: 'Matchday 1', stage: 'Round-Robin', homeTeamId: home, awayTeamId: away,
  stadiumId: 's', date: '2027-02-01', kickoffTime: '20:30', status: 'Scheduled', goalScorers: [], updatedAt: '', ...extra,
});
export const played = (home: string, away: string, homeScore: number, awayScore: number, extra: Partial<Fixture> = {}) =>
  fixture(home, away, { status: 'Played', homeScore, awayScore, ...extra });

export const card = (matchId: string, cardType: 'Yellow' | 'Red', extra: Partial<DisciplinaryRecord> = {}): DisciplinaryRecord => ({
  id: `k${++next}`, competitionId: 'c', playerName: 'Ali', teamId: 'a', matchId, cardType, minute: 10, date: '', ...extra,
});
