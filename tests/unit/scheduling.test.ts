import { describe, expect, it } from 'vitest';
import { assignSlots, pairKnockoutRound, planMatches, roundRobin } from '@/domain/scheduling';
import { fixture, played, team } from './factories';

const key = (m: { homeTeamId: string; awayTeamId: string }) => [m.homeTeamId, m.awayTeamId].sort().join('-');
const teams = (n: number, extra = {}) => Array.from({ length: n }, (_, i) => team(String.fromCharCode(97 + i), extra));

describe('round robin', () => {
  it.each([2, 3, 4, 5, 8, 11])('pairs %i teams once each, at most once per round', (n) => {
    const rounds = roundRobin(teams(n).map((t) => t.id));
    const pairs = rounds.flat().map((p) => [...p].sort().join('-'));
    expect(pairs).toHaveLength((n * (n - 1)) / 2);
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const round of rounds) expect(new Set(round.flat()).size).toBe(round.length * 2);
  });
  it('adds only the missing pairings', () => {
    const { matches } = planMatches({ id: 'c', format: 'Round-Robin' }, teams(3), [fixture('b', 'a')], 2);
    expect(matches.map(key).sort()).toEqual(['a-c', 'b-c']);
  });
});

describe('knockout', () => {
  it('gives the best seeds a bye', () => {
    expect(pairKnockoutRound(['a', 'b', 'c', 'd', 'e', 'f']).map(key)).toEqual(['c-f', 'd-e']);
  });
  it('draws the final from winners, including a penalty winner', () => {
    const cup = { id: 'c', format: 'Knockout' as const };
    const semi = [
      played('a', 'd', 1, 1, { stage: 'Knockout', homePenalties: 2, awayPenalties: 4 }),
      played('b', 'c', 0, 1, { stage: 'Knockout' }),
    ];
    expect(planMatches(cup, teams(4), semi, 2).matches).toMatchObject([{ round: 'Final', homeTeamId: 'c', awayTeamId: 'd' }]);
    expect(() => planMatches(cup, teams(4), [fixture('a', 'd', { stage: 'Knockout' })], 2)).toThrow(/Confirm the results/);
    expect(() => planMatches(cup, teams(4), [...semi, played('c', 'd', 2, 0, { stage: 'Knockout' })], 2)).toThrow(/final has been played/);
  });
});

describe('groups then knockout', () => {
  const cup = { id: 'c', format: 'Group + Knockout' as const };
  it('draws even groups, then sends winners against the other runners-up', () => {
    const first = planMatches(cup, teams(6), [], 2);
    expect(first.matches).toHaveLength(6);
    const grouped = teams(6).map((t) => ({ ...t, groupName: first.groups[t.id] }));
    expect(grouped.filter((t) => t.groupName === 'Group A')).toHaveLength(3);
    // The earlier letter always wins: A = a, c, e and B = b, d, f.
    const results = first.matches.map((m) =>
      played(m.homeTeamId, m.awayTeamId, m.homeTeamId < m.awayTeamId ? 1 : 0, m.homeTeamId < m.awayTeamId ? 0 : 1, { stage: 'Group Stage' })
    );
    expect(() => planMatches(cup, grouped, [{ ...results[0], status: 'Live' }, ...results.slice(1)], 2)).toThrow(/every group-stage result/);
    expect(planMatches(cup, grouped, results, 2).matches.map(key).sort()).toEqual(['a-d', 'b-c']);
  });
  it('needs enough teams for the groups', () => {
    expect(() => planMatches(cup, teams(3), [], 2)).toThrow(/at least 4/);
  });
});

describe('slots', () => {
  const matches = planMatches({ id: 'c', format: 'Round-Robin' }, teams(6), [], 2).matches;
  const options = { startDate: '2027-02-01', kickoffTimes: ['20:30', '18:00', '19:00'], stadiumIds: ['s1', 's2'], slotMinutes: 120, bookings: [], teamDays: new Set<string>() };
  it('never double-books a stadium or a team, and keeps rounds in order', () => {
    const plan = assignSlots(matches, options);
    expect(plan).toHaveLength(15);
    const start = (m: (typeof plan)[number]) => Date.parse(`${m.date}T${m.kickoffTime}Z`);
    for (const a of plan) for (const b of plan) {
      if (a === b) continue;
      if (a.stadiumId === b.stadiumId) expect(Math.abs(start(a) - start(b))).toBeGreaterThanOrEqual(120 * 60_000);
      if (key(a).split('-').some((t) => key(b).includes(t))) expect(a.date).not.toBe(b.date);
      if (Number(a.round.slice(9)) < Number(b.round.slice(9))) expect(a.date < b.date).toBe(true);
    }
  });
  it('works around existing bookings, and says when there is no room', () => {
    const busy = Date.parse('2027-02-01T18:00:00+03:00');
    const one = { ...options, kickoffTimes: ['18:00'], stadiumIds: ['s1'], bookings: [{ stadiumId: 's1', startsAt: busy, endsAt: busy + 1 }] };
    expect(assignSlots(matches.slice(0, 1), one)[0].date).toBe('2027-02-02');
    expect(() => assignSlots(matches, { ...one, maxDays: 3 })).toThrow(/Not enough free slots/);
  });
});
