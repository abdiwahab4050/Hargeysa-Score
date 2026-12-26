import { describe, expect, it } from 'vitest';
import { headToHead } from '@/domain/headToHead';
import { fixture, played, team } from './factories';

const a = team('a');
const b = team('b');
const teams = [a, b, team('c')];

describe('head to head', () => {
  it('counts only confirmed results between the two clubs, from either side', () => {
    const list = [
      played('a', 'b', 2, 1, { date: '2027-02-01' }),
      played('b', 'a', 3, 0, { date: '2027-02-08' }),
      played('a', 'b', 1, 1, { date: '2027-02-15', homePenalties: 4, awayPenalties: 2 }),
      played('a', 'c', 5, 0),
      fixture('a', 'b'),
    ];
    const record = headToHead(a, b, teams, list);
    expect(record).toMatchObject({ wins: 1, draws: 1, losses: 1, goalsFor: 3, goalsAgainst: 5 });
    expect(record.meetings.map((m) => m.date)).toEqual(['2027-02-15', '2027-02-08', '2027-02-01']);
    expect(headToHead(b, a, teams, list)).toMatchObject({ wins: 1, draws: 1, losses: 1, goalsFor: 5, goalsAgainst: 3 });
  });

  it('follows a club into other competitions, but not a namesake from another district', () => {
    const lastYear = [team('a2', { name: 'TEAM A ', competitionId: 'old' }), team('b2', { name: 'Team b', competitionId: 'old' })];
    const namesake = team('b3', { name: 'Team b', competitionId: 'old', districtId: 'elsewhere' });
    const list = [played('b2', 'a2', 0, 1), played('a2', 'b3', 0, 4)];
    expect(headToHead(a, b, [...teams, ...lastYear, namesake], list)).toMatchObject({ wins: 1, losses: 0, goalsFor: 1 });
  });

  it('is empty when the clubs have never met', () => {
    expect(headToHead(a, b, teams, [])).toMatchObject({ meetings: [], wins: 0, draws: 0, losses: 0 });
  });
});
