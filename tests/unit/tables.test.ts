import { describe, expect, it } from 'vitest';
import { localDate, localTime, toKickoffInstant } from '@/domain/dates';
import { parseSquadEntries } from '@/domain/squad';
import { calculateStandings, getTopScorers } from '@/domain/standings';
import { activeSuspensions } from '@/domain/suspensions';
import { card, fixture, played, team } from './factories';

const league = { id: 'c', format: 'Round-Robin' as const };

describe('standings', () => {
  it('ranks by points, then goal difference, then goals scored', () => {
    const teams = ['a', 'b', 'c', 'd'].map((id) => team(id));
    const rows = calculateStandings(league, teams, [played('a', 'b', 3, 3), played('c', 'd', 1, 1), played('a', 'd', 1, 0), played('b', 'c', 0, 2), fixture('b', 'd')]);
    expect(rows.map((r) => [r.team.id, r.played, r.points, r.gd])).toEqual([['c', 2, 4, 2], ['a', 2, 4, 1], ['d', 2, 1, -1], ['b', 2, 1, -2]]);
    expect(rows[0].form).toEqual(['D', 'W']);
    const level = calculateStandings(league, [team('a'), team('b'), team('c')], [played('a', 'c', 1, 0), played('b', 'c', 3, 2)]);
    expect(level.map((r) => r.team.id)).toEqual(['b', 'a', 'c']);
  });
  it('leaves out unapproved teams, and knockout matches of a group competition', () => {
    const teams = [team('a'), team('b'), team('x', { status: 'Pending' })];
    expect(calculateStandings({ id: 'c', format: 'Group + Knockout' }, teams, [played('a', 'b', 1, 0, { stage: 'Knockout' })]).map((r) => r.points)).toEqual([0, 0]);
  });
});

it('counts goals per player across matches', () => {
  const goal = (playerName: string) => ({ id: '', playerName, teamId: 'a', minute: 1 });
  const list = getTopScorers('c', [played('a', 'b', 2, 0, { goalScorers: [goal('Ali'), goal('ali ')] }), played('a', 'b', 1, 0, { goalScorers: [goal('Ali')] })], [team('a')]);
  expect(list).toMatchObject([{ goals: 3, matchesScored: 2 }]);
});

describe('suspensions', () => {
  const rules = { competitionId: 'c', yellowCardThreshold: 2, yellowAccumulationBanMatches: 1, directRedBanMatches: 2, notes: '' };
  const m = [1, 2, 3, 4].map((day) => played('a', 'b', 0, 0, { id: `m${day}`, date: `2027-02-0${day}` }));
  it('counts down as the team plays', () => {
    const red = [card('m1', 'Red')];
    expect(activeSuspensions(red, m.slice(0, 1), rules)).toMatchObject([{ matchesRemaining: 2 }]);
    expect(activeSuspensions(red, m.slice(0, 2), rules)).toMatchObject([{ matchesRemaining: 1 }]);
    expect(activeSuspensions(red, m.slice(0, 3), rules)).toEqual([]);
  });
  it('bans after enough yellow cards, whichever order they were entered in', () => {
    expect(activeSuspensions([card('m1', 'Yellow')], m.slice(0, 2), rules)).toEqual([]);
    expect(activeSuspensions([card('m2', 'Yellow'), card('m1', 'Yellow')], m.slice(0, 2), rules)).toMatchObject([{ matchesRemaining: 1, reason: '2 yellow cards' }]);
  });
  it('adds up bans that overlap', () => {
    expect(activeSuspensions([card('m1', 'Red'), card('m2', 'Red', { minute: 5 })], m.slice(0, 2), rules)).toMatchObject([{ matchesRemaining: 3 }]);
  });
});

it('reads squad lists of names or numbers', () => {
  expect(parseSquadEntries('#1 13 25')).toEqual(['1', '13', '25']);
  expect(parseSquadEntries('Ali Jama, Omar; ali jama\nHodan')).toEqual(['Ali Jama', 'Omar', 'Hodan']);
});

it('keeps kickoff times in Hargeisa time', () => {
  const instant = new Date(toKickoffInstant('2027-02-01', '01:30'));
  expect(instant.toISOString()).toBe('2027-01-31T22:30:00.000Z');
  expect([localDate(instant), localTime(instant)]).toEqual(['2027-02-01', '01:30']);
});
