'use client';

import React from 'react';
import { formatScore, hasLineup } from '@/domain/matches';
import { headToHead } from '@/domain/headToHead';
import { formatSquadEntry } from '@/domain/squad';
import type { Fixture, PublicSnapshot, Team } from '@/types/league';
import { TeamCrest } from '@/components/shared/ui';

/** The logo and name of a team in a match. Opens the team's page; a new tab works too, because it is a real link. */
export const TeamLink: React.FC<{
  team: Team | undefined;
  fallback: string;
  href: (team: Team) => string;
  onOpen: (team: Team) => void;
  side: 'home' | 'away';
  size?: 'sm' | 'md';
}> = ({ team, fallback, href, onOpen, side, size = 'sm' }) => {
  const away = side === 'away';
  const layout = `flex items-center gap-2.5 min-w-0 ${away ? 'flex-row-reverse justify-self-end text-right' : 'justify-self-start text-left'}`;
  const name = 'text-sm font-display font-semibold text-[#0B192C] min-w-0 break-words';
  // A team that is no longer approved has no public page.
  if (!team) return <span className={`${layout} ${name}`}>{fallback}</span>;
  return (
    <a
      href={href(team)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onOpen(team);
      }}
      className={`group/team relative z-10 min-h-[44px] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] ${layout}`}
    >
      <TeamCrest team={team} size={size} />
      <span className={`${name} group-hover/team:text-[#0F5132] group-hover/team:underline`}>{team.name}</span>
    </a>
  );
};

/** Both teams' line-ups, or a line that says why there are none. */
export const MatchLineups: React.FC<{ match: Fixture; getTeam: (id: string) => Team | undefined }> = ({ match, getTeam }) => {
  const { lineup } = match;
  if (!lineup || !hasLineup(match)) {
    return (
      <p className="text-xs text-[#475569]">
        {match.status === 'Played'
          ? 'No line-ups were recorded for this match.'
          : 'The line-ups for this match have not been announced yet.'}
      </p>
    );
  }
  const sides = [
    {
      id: match.homeTeamId, name: getTeam(match.homeTeamId)?.name || 'Home',
      formation: lineup.homeFormation, starters: lineup.homeStarters, subs: lineup.homeSubstitutes ?? [],
    },
    {
      id: match.awayTeamId, name: getTeam(match.awayTeamId)?.name || 'Away',
      formation: lineup.awayFormation, starters: lineup.awayStarters, subs: lineup.awaySubstitutes ?? [],
    },
  ];
  return (
    <div className="grid sm:grid-cols-2 gap-3 text-xs">
      {sides.map((side) => (
        <div key={side.id} className="rounded-lg border border-[#DCE3EB] bg-[#F8FAFC] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#DCE3EB]">
            <span className="font-semibold text-[#0B192C] truncate">{side.name}</span>
            {side.formation && (
              <span className="px-1.5 py-0.5 rounded bg-[#0B192C] text-white font-mono-num text-[10px] font-bold shrink-0">
                {side.formation}
              </span>
            )}
          </div>
          {side.starters.length > 0 ? (
            <ul className="space-y-1">
              {side.starters.map((player, idx) => (
                <li key={idx} className="text-[#334155] font-medium">{formatSquadEntry(player)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-[#5B6B80]">Not announced yet</p>
          )}
          {side.subs.length > 0 && (
            <div className="pt-2 border-t border-[#EDF2F7] space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B6B80]">Substitutes</p>
              <div className="flex flex-wrap gap-1">
                {side.subs.map((sub, idx) => (
                  <span key={idx} className="px-1.5 py-0.5 rounded bg-white border border-[#DCE3EB] text-[10px] text-[#475569]">
                    {formatSquadEntry(sub)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const RECENT_MEETINGS = 5;

/** Wins, draws and goals between two clubs, and their latest meetings. */
export const HeadToHead: React.FC<{
  club: Team;
  opponent: Team;
  data: Pick<PublicSnapshot, 'teams' | 'fixtures' | 'competitions'>;
  onOpenMatch: (match: Fixture) => void;
}> = ({ club, opponent, data, onOpenMatch }) => {
  const { teams, fixtures, competitions } = data;
  const record = headToHead(club, opponent, teams, fixtures);
  const total = record.meetings.length;
  if (total === 0) {
    return (
      <p className="text-xs text-[#475569]">
        {club.name} and {opponent.name} have not played each other yet.
      </p>
    );
  }
  const name = (id: string) => teams.find((t) => t.id === id)?.name ?? 'Former club';
  const columns = [
    { label: `${club.name} wins`, value: record.wins, bar: 'bg-[#0F5132]', text: 'text-[#0F5132]' },
    { label: 'Draws', value: record.draws, bar: 'bg-[#94A3B8]', text: 'text-[#334155]' },
    { label: `${opponent.name} wins`, value: record.losses, bar: 'bg-[#1E3A8A]', text: 'text-[#1E3A8A]' },
  ];
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-3 gap-2 text-center">
        {columns.map((c, idx) => (
          <div key={idx} className="flex flex-col-reverse justify-end min-w-0">
            <dt className="text-[11px] text-[#475569] leading-snug break-words">{c.label}</dt>
            <dd className={`font-mono-num text-2xl font-bold ${c.text}`}>{c.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex h-1.5 gap-0.5 rounded-full overflow-hidden" aria-hidden="true">
        {columns.map((c, idx) => c.value > 0 && <span key={idx} className={c.bar} style={{ flexGrow: c.value }} />)}
      </div>
      <p className="text-xs text-[#475569] text-center">
        {total} {total === 1 ? 'meeting' : 'meetings'} · Goals{' '}
        <span className="font-mono-num">{record.goalsFor} - {record.goalsAgainst}</span>
      </p>
      <ul className="space-y-1.5" aria-label="Latest meetings">
        {record.meetings.slice(0, RECENT_MEETINGS).map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onOpenMatch(m)}
              className="w-full text-left px-3 py-2 min-h-[44px] rounded-md bg-[#F6F8FA] border border-transparent hover:border-[#0F5132] focus-visible:outline-2 focus-visible:outline-[#0F5132]"
            >
              <span className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[#0B192C] min-w-0">{name(m.homeTeamId)} vs {name(m.awayTeamId)}</span>
                <span className="font-mono-num font-bold text-[#0B192C] shrink-0">{formatScore(m)}</span>
              </span>
              <span className="block mt-0.5 text-[11px] text-[#5B6B80]">
                {m.date} · {competitions.find((c) => c.id === m.competitionId)?.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
