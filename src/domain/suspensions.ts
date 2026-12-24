import type { DisciplinaryRecord, Fixture, SuspensionRules } from '@/types/league';

export interface Suspension {
  playerName: string;
  teamId: string;
  reason: string;
  matchesRemaining: number;
}

/**
 * Applies a competition's suspension rules to its recorded cards.
 * A ban starts with the team's first played match after the offence. Bans that overlap add up.
 */
export function activeSuspensions(
  cards: DisciplinaryRecord[],
  fixtures: Fixture[],
  rules: SuspensionRules
): Suspension[] {
  const order = (f: Fixture) => `${f.date} ${f.kickoffTime} ${f.id}`;
  const played = fixtures
    .filter((f) => f.status === 'Played')
    .sort((a, b) => order(a).localeCompare(order(b)));
  const byId = new Map(fixtures.map((f) => [f.id, f]));

  const players = new Map<string, DisciplinaryRecord[]>();
  for (const card of cards) {
    if (!byId.has(card.matchId)) continue;
    const key = `${card.teamId}|${card.playerName.trim().toLowerCase()}`;
    players.set(key, [...(players.get(key) ?? []), card]);
  }

  const result: Suspension[] = [];
  for (const records of players.values()) {
    const { teamId, playerName } = records[0];
    const offenceOrder = (c: DisciplinaryRecord) => order(byId.get(c.matchId)!);
    records.sort((a, b) => offenceOrder(a).localeCompare(offenceOrder(b)) || a.minute - b.minute);

    let yellows = 0;
    const bans: { after: string; matches: number; reason: string }[] = [];
    for (const card of records) {
      if (card.cardType === 'Red') {
        bans.push({ after: offenceOrder(card), matches: rules.directRedBanMatches, reason: 'Red card' });
      } else if (++yellows % rules.yellowCardThreshold === 0) {
        bans.push({
          after: offenceOrder(card),
          matches: rules.yellowAccumulationBanMatches,
          reason: `${rules.yellowCardThreshold} yellow cards`,
        });
      }
    }

    let remaining = 0;
    let reason = '';
    let servedUntil = '';
    for (const ban of bans) {
      const from = ban.after > servedUntil ? ban.after : servedUntil;
      const available = played.filter(
        (f) => (f.homeTeamId === teamId || f.awayTeamId === teamId) && order(f) > from
      );
      const served = Math.min(available.length, ban.matches);
      if (served > 0) servedUntil = order(available[served - 1]);
      if (served < ban.matches) {
        remaining += ban.matches - served;
        reason = reason && reason !== ban.reason ? `${reason}, ${ban.reason.toLowerCase()}` : ban.reason;
      }
    }
    if (remaining > 0) result.push({ playerName, teamId, reason, matchesRemaining: remaining });
  }
  return result.sort((a, b) => b.matchesRemaining - a.matchesRemaining || a.playerName.localeCompare(b.playerName));
}
