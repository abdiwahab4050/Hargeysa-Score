import type { Fixture } from '@/types/league';

/** "2 - 1", or "1 - 1 (4-3 pen)" when a knockout match went to penalties. */
export function formatScore(match: Fixture): string {
  const score = `${match.homeScore ?? 0} - ${match.awayScore ?? 0}`;
  return match.homePenalties === undefined ? score : `${score} (${match.homePenalties}-${match.awayPenalties} pen)`;
}

/** Matches still to be played, without those that are off. */
export const isAhead = (match: Fixture) => ['Scheduled', 'Upcoming', 'Live'].includes(match.status);

export const involves = (match: Fixture, teamId: string) => match.homeTeamId === teamId || match.awayTeamId === teamId;

export const opponentId = (match: Fixture, teamId: string) =>
  match.homeTeamId === teamId ? match.awayTeamId : match.homeTeamId;

export const hasLineup = (match: Fixture) =>
  Boolean(match.lineup && (match.lineup.homeStarters.length > 0 || match.lineup.awayStarters.length > 0));
