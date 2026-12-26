'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { hasLineup, involves, isAhead, opponentId } from '@/domain/matches';
import { formatSquadEntry } from '@/domain/squad';
import { calculateStandings } from '@/domain/standings';
import type { Fixture, PublicSnapshot, Team } from '@/types/league';
import { TeamCrest } from '@/components/shared/ui';
import { HeadToHead, MatchLineups } from './MatchParts';

const SHOWN_AT_FIRST = 6;
const FORM_STYLE = { W: 'bg-[#0F5132]', D: 'bg-[#64748B]', L: 'bg-[#B91C1C]' };
const FORM_WORD = { W: 'Won', D: 'Drawn', L: 'Lost' };
const byKickoff = (a: Fixture, b: Fixture) => `${a.date} ${a.kickoffTime}`.localeCompare(`${b.date} ${b.kickoffTime}`);

const Section: React.FC<{ title: string; aside?: React.ReactNode; children: React.ReactNode }> = ({ title, aside, children }) => (
  <section className="min-w-0 bg-white border border-[#DCE3EB] rounded-lg p-4 sm:p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-display font-bold text-[#0B192C]">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

const MatchList: React.FC<{
  title: string;
  empty: string;
  matches: Fixture[];
  renderMatch: (match: Fixture) => React.ReactNode;
}> = ({ title, empty, matches, renderMatch }) => {
  const [showAll, setShowAll] = useState(false);
  return (
    <section className="space-y-3 min-w-0">
      <h2 className="text-base font-display font-bold text-[#0B192C]">
        {title} <span className="font-mono-num text-xs font-medium text-[#5B6B80]">({matches.length})</span>
      </h2>
      {matches.length === 0 && (
        <p className="bg-white border border-[#DCE3EB] rounded-lg p-5 text-xs text-[#475569]">{empty}</p>
      )}
      {(showAll ? matches : matches.slice(0, SHOWN_AT_FIRST)).map(renderMatch)}
      {!showAll && matches.length > SHOWN_AT_FIRST && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="w-full min-h-[44px] text-xs font-semibold text-[#0F5132] bg-white border border-[#DCE3EB] rounded-lg hover:border-[#0F5132]"
        >
          Show all {matches.length}
        </button>
      )}
    </section>
  );
};

/** One club: its details, table position, fixtures, results, head-to-head and line-ups. */
export const TeamPage: React.FC<{
  team: Team;
  /** The match the visitor came from, if any. Its opponent and line-ups are shown first. */
  match: Fixture | undefined;
  data: PublicSnapshot;
  renderMatch: (match: Fixture) => React.ReactNode;
  onOpenMatch: (match: Fixture) => void;
  onAllTeams: () => void;
}> = ({ team, match, data, renderMatch, onOpenMatch, onAllTeams }) => {
  const { teams, fixtures, competitions, districts } = data;
  const competition = competitions.find((c) => c.id === team.competitionId);
  const getTeam = (id: string) => teams.find((t) => t.id === id);

  const { ahead, off, results } = useMemo(() => {
    const own = fixtures.filter((f) => involves(f, team.id)).sort(byKickoff);
    return {
      ahead: own.filter(isAhead),
      off: own.filter((f) => f.status === 'Postponed' || f.status === 'Cancelled'),
      results: own.filter((f) => f.status === 'Played').reverse(),
    };
  }, [fixtures, team.id]);

  const row = useMemo(
    () => calculateStandings(competition, teams, fixtures, 'all', team.groupName ?? 'all').find((r) => r.team.id === team.id),
    [competition, teams, fixtures, team.groupName, team.id]
  );

  // Start with the match the visitor came from, then the next one, then the last one.
  const focus = match ?? ahead[0] ?? results[0];
  const opponents = teams.filter((t) => t.competitionId === team.competitionId && t.id !== team.id);
  const [chosenOpponent, setChosenOpponent] = useState('');
  const opponent =
    opponents.find((t) => t.id === chosenOpponent) ??
    opponents.find((t) => focus && t.id === opponentId(focus, team.id)) ??
    opponents[0];

  const lineupMatch = match ?? ahead.find(hasLineup) ?? results.find(hasLineup) ?? focus;

  const facts = [
    { label: 'District', value: districts.find((d) => d.id === team.districtId)?.name },
    { label: 'Division', value: team.groupName ? `${team.division} · ${team.groupName}` : team.division },
    { label: 'Head Coach', value: team.headCoachName },
    { label: 'Assistant Coach', value: team.assistantCoachName },
    { label: 'Registered Players', value: team.totalPlayers },
    { label: 'Registered', value: team.registrationDate },
  ].filter((f) => f.value);

  const numbers = row && [
    // A knockout cup has no table.
    ...(competition?.format === 'Knockout' ? [] : [
      { label: team.groupName ? `Position, ${team.groupName}` : 'Position', value: row.played ? `#${row.position}` : '-' },
      { label: 'Points', value: row.points },
    ]),
    { label: 'Played', value: row.played },
    { label: 'Won', value: row.won },
    { label: 'Drawn', value: row.drawn },
    { label: 'Lost', value: row.lost },
    { label: 'Goals', value: `${row.gf}:${row.ga}` },
  ];

  const squad = team.squadNumbers && [
    { label: 'Goalkeepers', entries: team.squadNumbers.goalkeepers },
    { label: 'Defenders', entries: team.squadNumbers.defenders },
    { label: 'Midfielders', entries: team.squadNumbers.midfielders },
    { label: 'Attackers', entries: team.squadNumbers.attackers },
  ].filter((g) => g.entries.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <button
        type="button"
        onClick={onAllTeams}
        className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#0F5132] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        All teams
      </button>

      <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-4">
          <TeamCrest team={team} size="lg" />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-display font-bold text-[#0B192C] break-words">{team.name}</h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              {competition?.name} · {competition?.season}
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-[#EDF2F7]">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs text-[#5B6B80]">{f.label}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[#0B192C] break-words">{f.value}</dd>
            </div>
          ))}
        </dl>
        {numbers && (
          <div className="pt-4 border-t border-[#EDF2F7] flex flex-wrap items-end justify-between gap-4">
            <dl className="flex flex-wrap gap-x-6 gap-y-3">
              {numbers.map((n) => (
                <div key={n.label}>
                  <dt className="text-xs text-[#5B6B80]">{n.label}</dt>
                  <dd className="font-mono-num text-lg font-bold text-[#0B192C]">{n.value}</dd>
                </div>
              ))}
            </dl>
            {row.form.length > 0 && (
              <div>
                <p className="text-xs text-[#5B6B80] mb-1">Form, latest last</p>
                <ul className="flex gap-1">
                  {row.form.map((r, idx) => (
                    <li key={idx} title={FORM_WORD[r]} className={`w-6 h-6 rounded text-white text-[11px] font-bold inline-flex items-center justify-center ${FORM_STYLE[r]}`}>
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {opponent && (
          <Section
            title="Head to Head"
            aside={
              <select
                aria-label="Compare with"
                value={opponent.id}
                onChange={(e) => setChosenOpponent(e.target.value)}
                className="max-w-full px-3 py-2 min-h-[44px] text-xs bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
              >
                {opponents.map((t) => (
                  <option key={t.id} value={t.id}>vs {t.name}</option>
                ))}
              </select>
            }
          >
            <HeadToHead club={team} opponent={opponent} data={data} onOpenMatch={onOpenMatch} />
          </Section>
        )}
        {lineupMatch && (
          <Section
            title="Line-ups"
            aside={
              <button
                type="button"
                onClick={() => onOpenMatch(lineupMatch)}
                className="min-h-[44px] text-xs font-semibold text-[#0F5132] hover:underline"
              >
                Match details
              </button>
            }
          >
            <p className="text-xs text-[#475569]">
              {getTeam(lineupMatch.homeTeamId)?.name ?? 'Home'} vs {getTeam(lineupMatch.awayTeamId)?.name ?? 'Away'} · {lineupMatch.date}
            </p>
            <MatchLineups match={lineupMatch} getTeam={getTeam} />
          </Section>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <MatchList title="Live & Upcoming Fixtures" empty="No upcoming fixtures have been published." matches={ahead} renderMatch={renderMatch} />
          {off.length > 0 && (
            <MatchList title="Postponed & Cancelled" empty="" matches={off} renderMatch={renderMatch} />
          )}
        </div>
        <MatchList title="Results" empty="No results have been confirmed yet." matches={results} renderMatch={renderMatch} />
      </div>

      {squad && squad.length > 0 && (
        <Section
          title="Squad by Position"
          aside={
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132]">
              <Users className="w-3.5 h-3.5" />
              {team.totalPlayers} players
            </span>
          }
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {squad.map((g) => (
              <div key={g.label} className="rounded-lg border border-[#DCE3EB] bg-[#F8FAFC] p-3">
                <h3 className="font-semibold text-[#0B192C]">{g.label}</h3>
                <p className="mt-1.5 text-[#334155] leading-relaxed">{g.entries.map(formatSquadEntry).join(', ')}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
};
