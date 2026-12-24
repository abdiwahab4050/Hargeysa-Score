'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Calendar,
  ChevronRight,
  Clock,
  LogIn,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  Search,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { getMatchDayMeta, groupFixturesByDay } from '@/domain/dates';
import { formatScore, isAhead } from '@/domain/matches';
import { formatSquadEntry } from '@/domain/squad';
import { calculateStandings, DIVISIONS, getTopScorers, groupNames } from '@/domain/standings';
import type { Announcement, Division, Fixture, PublicSnapshot, Team } from '@/types/league';
import { BarChart } from '@/components/shared/BarChart';
import { EmptyState, FootballIcon, Modal, StatusBadge, TeamCrest } from '@/components/shared/ui';

type PublicPage =
  | 'home'
  | 'teams'
  | 'fixtures'
  | 'results'
  | 'standings'
  | 'statistics'
  | 'announcements';

const PUBLIC_NAV: { id: PublicPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'teams', label: 'Teams' },
  { id: 'fixtures', label: 'Fixtures' },
  { id: 'results', label: 'Results' },
  { id: 'standings', label: 'Standings' },
  { id: 'statistics', label: 'Statistics' },
  { id: 'announcements', label: 'Announcements' },
];

const REFRESH_MS = 60_000;

export const PublicWebsite: React.FC<{ data: PublicSnapshot }> = ({ data }) => {
  const { competitions, districts, stadiums, teams, fixtures, disciplinary, announcements } = data;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // The address holds the page, league and division, so links and the Back button work.
  const page = PUBLIC_NAV.find((item) => `/${item.id}` === pathname)?.id ?? 'home';
  const league = competitions.find((c) => c.id === params.get('league'));
  const hasSelectedLeague = Boolean(league) || page !== 'home';
  // Without a choice, show the running league with the most matches.
  const busiest = useMemo(() => {
    const matches = (id: string) => fixtures.filter((f) => f.competitionId === id).length;
    return competitions.filter((c) => c.status === 'Active').sort((a, b) => matches(b.id) - matches(a.id))[0];
  }, [competitions, fixtures]);
  const activeComp = league ?? busiest ?? competitions[0];
  const selectedCompetitionId = activeComp?.id ?? '';
  const selectedDivision = DIVISIONS.find((d) => d === params.get('division')) ?? 'all';

  const address = (next: { page?: PublicPage; league?: string | null; division?: 'all' | Division }) => {
    const query = new URLSearchParams();
    const leagueId = next.league === undefined ? selectedCompetitionId : next.league;
    const division = next.division ?? selectedDivision;
    const target = next.page ?? page;
    if (leagueId) query.set('league', leagueId);
    if (division !== 'all') query.set('division', division);
    const search = query.toString();
    return `${target === 'home' ? '/' : `/${target}`}${search ? `?${search}` : ''}`;
  };
  // Every page is already loaded, so moving between them needs no request.
  const goTo = (next: Parameters<typeof address>[0], scroll = true) => {
    window.history.pushState(null, '', address(next));
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const setSelectedDivision = (division: 'all' | Division) =>
    goTo({ division, ...(hasSelectedLeague ? {} : { league: null }) }, false);

  // Picks up new results and notices while the page stays open.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [router]);

  const [selectedGroup, setSelectedGroup] = useState('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters
  const [teamSearch, setTeamSearch] = useState('');
  const [teamDistrictFilter, setTeamDistrictFilter] = useState('all');

  const [fixtureRoundFilter, setFixtureRoundFilter] = useState('all');
  const [fixtureDistrictFilter, setFixtureDistrictFilter] = useState('all');
  const [fixtureTeamFilter, setFixtureTeamFilter] = useState('all');
  const [fixtureDateFilter, setFixtureDateFilter] = useState('');

  const [announcementCategory, setAnnouncementCategory] = useState('all');

  // Detail modals
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Fixture | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<Announcement | null>(null);

  const approvedTeams = useMemo(
    () =>
      teams.filter(
        (t) =>
          t.competitionId === selectedCompetitionId &&
          t.status === 'Approved' &&
          (selectedDivision === 'all' || t.division === selectedDivision)
      ),
    [teams, selectedCompetitionId, selectedDivision]
  );

  const selectedDivisionTeamIds = useMemo(
    () => new Set(approvedTeams.map((t) => t.id)),
    [approvedTeams]
  );

  const compFixtures = useMemo(
    () =>
      fixtures.filter(
        (f) =>
          f.competitionId === selectedCompetitionId &&
          (selectedDivision === 'all' ||
            selectedDivisionTeamIds.has(f.homeTeamId) ||
            selectedDivisionTeamIds.has(f.awayTeamId))
      ),
    [fixtures, selectedCompetitionId, selectedDivision, selectedDivisionTeamIds]
  );

  const upcomingFixtures = useMemo(
    () =>
      compFixtures
        .filter((f) => f.status !== 'Played')
        .sort((a, b) => `${a.date} ${a.kickoffTime}`.localeCompare(`${b.date} ${b.kickoffTime}`)),
    [compFixtures]
  );

  const nextFixtures = upcomingFixtures.filter(isAhead);

  const playedFixtures = useMemo(
    () =>
      compFixtures
        .filter((f) => f.status === 'Played')
        .sort((a, b) => `${b.date} ${b.kickoffTime}`.localeCompare(`${a.date} ${a.kickoffTime}`)),
    [compFixtures]
  );

  const groups = groupNames(approvedTeams);
  const group = page === 'standings' && groups.includes(selectedGroup) ? selectedGroup : 'all';
  const standings = useMemo(
    () => calculateStandings(activeComp, teams, fixtures, selectedDivision, group),
    [activeComp, teams, fixtures, selectedDivision, group]
  );

  const topScorers = useMemo(
    () => getTopScorers(selectedCompetitionId, fixtures, teams, selectedDivision),
    [selectedCompetitionId, fixtures, teams, selectedDivision]
  );

  const publishedAnnouncements = useMemo(
    () =>
      announcements
        .filter(
          (a) =>
            a.status === 'Published' &&
            a.competitionId === selectedCompetitionId
        )
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    [announcements, selectedCompetitionId]
  );

  const compDisciplinary = useMemo(
    () =>
      disciplinary.filter(
        (d) =>
          d.competitionId === selectedCompetitionId &&
          (selectedDivision === 'all' || selectedDivisionTeamIds.has(d.teamId))
      ),
    [disciplinary, selectedCompetitionId, selectedDivision, selectedDivisionTeamIds]
  );

  const yellowTotal = compDisciplinary.filter((d) => d.cardType === 'Yellow').length;
  const redTotal = compDisciplinary.filter((d) => d.cardType === 'Red').length;

  const getTeam = (id: string) => teams.find((t) => t.id === id);
  const getDistrict = (id: string) => districts.find((d) => d.id === id);
  const getStadium = (id: string) => stadiums.find((s) => s.id === id);

  const navigate = (next: PublicPage) => {
    setMobileMenuOpen(false);
    goTo({ page: next });
  };

  const selectLeague = (compId: string) => {
    setAnnouncementCategory('all');
    setFixtureRoundFilter('all');
    setFixtureTeamFilter('all');
    setFixtureDistrictFilter('all');
    setFixtureDateFilter('');
    setTeamSearch('');
    setTeamDistrictFilter('all');
    goTo({ league: compId });
  };

  if (!activeComp) {
    return (
      <PublicNotice title="No competitions yet" text="Competitions will appear here as soon as the league opens them." />
    );
  }

  const renderMatchCard = (match: Fixture) => {
    const home = getTeam(match.homeTeamId);
    const away = getTeam(match.awayTeamId);
    const stadium = getStadium(match.stadiumId);
    const isPlayed = match.status === 'Played';
    const isChanged = Boolean(match.changeReason);
    const dayMeta = getMatchDayMeta(match.date);

    return (
      <button
        key={match.id}
        type="button"
        onClick={() => setSelectedMatch(match)}
        className="w-full text-left bg-white border border-[#DCE3EB] rounded-lg p-4 hover:border-[#0F5132] transition-colors focus-visible:outline-2 focus-visible:outline-[#0F5132]"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
          <span className="truncate">
            {match.round} · {dayMeta.title} · {match.kickoffTime}
          </span>
          <StatusBadge status={match.status} compact />
        </div>

        <div className="mt-3.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {home && (
              <TeamCrest
                team={home}
                size="sm"
              />
            )}
            <span className="text-sm font-display font-semibold text-[#0B192C]">
              {home?.name || 'Home Club'}
            </span>
          </div>

          <div className="px-2.5 py-1 rounded bg-[#F6F8FA] border border-[#DCE3EB] font-mono-num text-sm font-bold text-[#0B192C] whitespace-nowrap">
            {isPlayed
              ? formatScore(match)
              : 'vs'}
          </div>

          <div className="flex items-center justify-end gap-2.5 min-w-0">
            <span className="text-sm font-display font-semibold text-[#0B192C] text-right">
              {away?.name || 'Away Club'}
            </span>
            {away && (
              <TeamCrest
                team={away}
                size="sm"
              />
            )}
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#EDF2F7] flex items-center justify-between gap-2 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
            <span className="truncate">{stadium?.name || 'District Stadium'}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {match.lineup &&
              (match.lineup.homeStarters.length > 0 ||
                match.lineup.awayStarters.length > 0) && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E8F5EE] text-[#0F5132] border border-[#B7DFC8] text-[10px] font-semibold">
                  <Users className="w-3 h-3" />
                  Lineups
                </span>
              )}
            <span className="text-[#0F5132] font-medium whitespace-nowrap">
              Details
            </span>
          </div>
        </div>

        {(() => {
          const matchCards = compDisciplinary.filter((d) => d.matchId === match.id);
          const yellow = matchCards.filter((d) => d.cardType === 'Yellow').length;
          const red = matchCards.filter((d) => d.cardType === 'Red').length;
          if (yellow === 0 && red === 0) return null;
          return (
            <div className="mt-2 pt-2 border-t border-[#EDF2F7] flex flex-wrap items-center gap-3 text-[11px] text-[#475569]">
              {matchCards.map((c) => (
                <span key={c.id} className="inline-flex items-center gap-1">
                  <span className="font-medium text-[#0B192C]">{c.playerName}</span>
                  <span
                    className={`inline-block w-2 h-3 rounded-[2px] border shrink-0 ${
                      c.cardType === 'Yellow'
                        ? 'bg-[#FACC15] border-[#CA8A04]'
                        : 'bg-[#DC2626] border-[#991B1B]'
                    }`}
                  />
                  <span className="text-[#5B6B80]">
                    ({getTeam(c.teamId)?.shortCode} {c.minute}&apos;)
                  </span>
                </span>
              ))}
            </div>
          );
        })()}

        {match.manOfTheMatch && (
          <div className="mt-2 pt-2 border-t border-[#EDF2F7] flex items-center gap-1.5 text-[11px] text-[#92400E]">
            <Award className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <span className="font-semibold">MOTM:</span>
            <span className="font-medium text-[#0B192C]">
              {match.manOfTheMatch.playerName}
              {match.manOfTheMatch.jerseyNumber
                ? ` #${match.manOfTheMatch.jerseyNumber}`
                : ''}
            </span>
            <span className="text-[#5B6B80] shrink-0">
              ({getTeam(match.manOfTheMatch.teamId)?.shortCode})
            </span>
          </div>
        )}

        {isChanged && match.changeReason && (
          <p className="mt-2 text-xs text-[#92400E] bg-[#FEF3C7]/70 rounded px-2.5 py-1.5 leading-snug">
            Notice: {match.changeReason}
          </p>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0B192C] overflow-x-hidden">
      {/* Public Header — Clean 3-Zone Mobile-First Bar */}
      <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-[#1D395E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-2 focus-visible:outline-white rounded"
          >
            <span className="w-8 h-8 rounded-md bg-[#0F5132] border border-[#198754] inline-flex items-center justify-center">
              <Trophy className="w-4 h-4 text-white" />
            </span>
            <span className="font-display font-bold text-base tracking-tight text-white">
              HargeisaScore
            </span>
          </button>

          {/* Zone 2: Single-line navigation links */}
          <nav
            className="hidden lg:flex items-center gap-5 text-sm font-medium"
            aria-label="Public league navigation"
          >
            {PUBLIC_NAV.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-white border-[#198754]'
                      : 'text-[#CBD5E1] border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single subtle Login link + mobile menu trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/login" prefetch={false}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#2C4C78] text-[#E2E8F0] hover:text-white hover:border-[#476B9E] hover:bg-[#132844] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Login
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#CBD5E1] hover:text-white hover:bg-[#132844]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#1D395E] bg-[#0B192C] px-4 py-3 space-y-1">
            {PUBLIC_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full text-left px-3.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors flex items-center ${
                  page === item.id
                    ? 'bg-[#0F5132] text-white'
                    : 'text-[#CBD5E1] hover:bg-[#132844] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 mt-2 border-t border-[#1D395E]">
              <Link href="/login" prefetch={false}
                className="w-full text-left px-3.5 min-h-[44px] rounded-lg text-sm font-medium text-[#E2E8F0] hover:bg-[#132844] hover:text-white flex items-center gap-2"
              >
                <LogIn className="w-4 h-4 text-[#A7F3D0]" />
                Login
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Active Competition Context Strip (Below header, cleanly integrated) */}
      <div className="bg-white border-b border-[#DCE3EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#475569] min-w-0">
            <span className="font-semibold text-[#0B192C] truncate">
              HargeisaScore {activeComp.season}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="pub-comp-select" className="text-xs text-[#475569] whitespace-nowrap">
                Competition:
              </label>
              <select
                id="pub-comp-select"
                value={selectedCompetitionId}
                onChange={(e) => selectLeague(e.target.value)}
                className="text-xs font-medium bg-[#F6F8FA] border border-[#DCE3EB] rounded-md px-2.5 py-1.5 text-[#0B192C] focus:outline-none focus:border-[#0F5132]"
              >
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="pub-div-select" className="text-xs text-[#475569] whitespace-nowrap">
                Division:
              </label>
              <select
                id="pub-div-select"
                value={selectedDivision}
                onChange={(e) => {
                  setSelectedDivision(e.target.value as 'all' | Division);
                  setFixtureTeamFilter('all');
                }}
                className="text-xs font-medium bg-[#F6F8FA] border border-[#DCE3EB] rounded-md px-2.5 py-1.5 text-[#0B192C] focus:outline-none focus:border-[#0F5132]"
              >
                <option value="all">All Divisions</option>
                {DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>
            {hasSelectedLeague && (
              <button
                type="button"
                onClick={() => goTo({ page: 'home', league: null })}
                className="text-xs font-medium text-[#0F5132] hover:underline whitespace-nowrap ml-1"
              >
                All Leagues
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Public Content */}
      <main className="flex-1">
        {!hasSelectedLeague ? (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div className="max-w-2xl space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F5132]">
                  HargeisaScore {activeComp.season}
                </p>
                <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-[#0B192C]">
                  Choose a Stadium League &amp; Division
                </h1>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  Select a division and one of the official district stadium competitions below to inspect its clubs, match fixtures, results, standings, statistics, and stadium announcements.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {(['all', ...DIVISIONS] as const).map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setSelectedDivision(div)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      selectedDivision === div
                        ? 'bg-[#0F5132] text-white'
                        : 'bg-white text-[#334155] border border-[#DCE3EB] hover:border-[#0F5132]'
                    }`}
                  >
                    {div === 'all' ? 'All Divisions' : div}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              {competitions.map((comp) => {
                const compClubCount = teams.filter(
                  (t) =>
                    t.competitionId === comp.id &&
                    t.status === 'Approved' &&
                    (selectedDivision === 'all' || t.division === selectedDivision)
                ).length;
                const compMatchCount = fixtures.filter(
                  (f) => f.competitionId === comp.id
                ).length;
                const compAnnCount = announcements.filter(
                  (a) => a.competitionId === comp.id && a.status === 'Published'
                ).length;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => selectLeague(comp.id)}
                    className="group text-left bg-white border border-[#DCE3EB] hover:border-[#0F5132] rounded-xl p-6 transition-all shadow-xs hover:shadow-md flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132]">
                          <MapPin className="w-3.5 h-3.5" />
                          HargeisaScore {comp.season}
                        </span>
                        <StatusBadge status={comp.status} compact />
                      </div>
                      <h2 className="text-xl font-display font-bold text-[#0B192C] group-hover:text-[#0F5132] transition-colors">
                        {comp.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                        {comp.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#EDF2F7] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs text-[#475569] font-mono-num">
                        <span>{compClubCount} {compClubCount === 1 ? 'Club' : 'Clubs'}</span>
                        <span>·</span>
                        <span>{compMatchCount} {compMatchCount === 1 ? 'Match' : 'Matches'}</span>
                        <span>·</span>
                        <span>{compAnnCount} {compAnnCount === 1 ? 'Notice' : 'Notices'}</span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132]">
                        Observe League
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <>
        {page === 'home' && (
          <div>
            {/* 1 & 2. Hero Section */}
            <section className="relative bg-[#07111E] text-white overflow-hidden">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 lg:py-14 grid lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center space-y-4 sm:space-y-5">
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-white [text-wrap:balance]">
                    {activeComp.name}
                  </h1>
                  <p className="text-sm sm:text-base text-[#CBD5E1] max-w-2xl leading-relaxed">
                    {activeComp.description} Follow verified match schedules, confirmed scores, league standings, player statistics, and official announcements.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('fixtures')}
                      className="px-5 min-h-[44px] rounded-lg bg-[#146C43] hover:bg-[#198754] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
                    >
                      View Match Schedule
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('standings')}
                      className="px-5 min-h-[44px] rounded-lg bg-[#132844] hover:bg-[#1D395E] text-white text-sm font-medium border border-[#2C4C78] transition-colors whitespace-nowrap shrink-0"
                    >
                      League Standings
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="relative h-56 sm:h-72 lg:h-full min-h-[220px] rounded-xl overflow-hidden border border-[#1D395E] bg-[#0B192C]">
                    <Image
                      src="/images/hero-matchday.jpg"
                      alt="Evening match under stadium floodlights"
                      fill
                      priority
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07111E]/90 via-[#07111E]/30 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#A7F3D0] font-medium">
                          Matchday Coverage
                        </p>
                        <p className="text-sm font-display font-bold text-white">
                          {approvedTeams.length} Participating Clubs · {districts.length} Districts
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
              {/* 10. Latest Announcements & Schedule Updates */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-display font-bold text-[#0B192C]">
                      Official Announcements & Schedule Updates
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Official notices published specifically for {activeComp.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('announcements')}
                    className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
                  >
                    All announcements
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {publishedAnnouncements.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {publishedAnnouncements.slice(0, 3).map((ann) => (
                      <button
                        key={ann.id}
                        type="button"
                        onClick={() => setSelectedAnnouncement(ann)}
                        className="text-left bg-white border border-[#DCE3EB] rounded-lg p-5 hover:border-[#0F5132] transition-colors flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                            <span className="font-medium text-[#0F5132]">
                              {ann.category}
                            </span>
                            <span className="font-mono-num">{ann.publishedAt.split(' ')[0]}</span>
                          </div>
                          <h3 className="mt-2 text-sm font-display font-bold text-[#0B192C] leading-snug">
                            {ann.title}
                          </h3>
                          <p className="mt-1.5 text-xs text-[#475569] line-clamp-2 leading-relaxed">
                            {ann.content}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#0B192C] inline-flex items-center gap-1">
                          Read notice
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title={`No announcements for ${activeComp.name}`}
                    description="Official stadium notices published by the League Manager will appear here."
                  />
                )}
              </section>

              {/* 4 & 5. Upcoming Matches & Recent Results */}
              <section className="grid lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-display font-bold text-[#0B192C]">
                      Upcoming & Scheduled Fixtures
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('fixtures')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0"
                    >
                      Full schedule
                    </button>
                  </div>
                  {nextFixtures.length > 0 ? (
                    <div className="space-y-4">
                      {groupFixturesByDay(nextFixtures.slice(0, 6), 'asc').map((group) => (
                        <div key={group.meta.dateStr} className="space-y-2.5">
                          <div className="flex items-center justify-between border-b border-[#DCE3EB] pb-1.5">
                            <span className="text-xs font-display font-bold text-[#0F5132]">
                              {group.meta.title}
                            </span>
                            {group.meta.subtitle && (
                              <span className="text-[11px] font-mono-num text-[#5B6B80]">
                                {group.meta.subtitle}
                              </span>
                            )}
                          </div>
                          <div className="space-y-3">
                            {group.matches.map(renderMatchCard)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title="No upcoming fixtures scheduled"
                      description="New matchdays published by the League Manager will appear here automatically."
                    />
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-display font-bold text-[#0B192C]">
                      Recent Match Results
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('results')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0"
                    >
                      All results
                    </button>
                  </div>
                  {playedFixtures.length > 0 ? (
                    <div className="space-y-4">
                      {groupFixturesByDay(playedFixtures.slice(0, 6), 'desc').map((group) => (
                        <div key={group.meta.dateStr} className="space-y-2.5">
                          <div className="flex items-center justify-between border-b border-[#DCE3EB] pb-1.5">
                            <span className="text-xs font-display font-bold text-[#0B192C]">
                              {group.meta.title}
                            </span>
                            {group.meta.subtitle && (
                              <span className="text-[11px] font-mono-num text-[#5B6B80]">
                                {group.meta.subtitle}
                              </span>
                            )}
                          </div>
                          <div className="space-y-3">
                            {group.matches.map(renderMatchCard)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title="No played results yet"
                      description="Confirmed final scores and goal scorers will appear once matches finish."
                    />
                  )}
                </div>
              </section>

              {/* 6, 7 & 8. Standings + Top Scorers & Cards */}
              <section className="grid lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-display font-bold text-[#0B192C]">
                      League Standings
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('standings')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0"
                    >
                      Full table
                    </button>
                  </div>

                  {/* Mobile Standings Cards (< sm) */}
                  <div className="sm:hidden space-y-2.5">
                    {standings.map((row) => (
                      <button
                        key={row.team.id}
                        type="button"
                        onClick={() => setSelectedTeam(row.team)}
                        className="w-full text-left bg-white border border-[#DCE3EB] rounded-lg p-3.5 flex items-center justify-between gap-3 hover:border-[#0F5132]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-num text-xs font-bold text-[#5B6B80] w-5">
                            {row.position}
                          </span>
                          <TeamCrest
                            team={row.team}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0B192C] truncate">
                              {row.team.name}
                            </p>
                            <p className="text-xs text-[#5B6B80] font-mono-num">
                              P {row.played} · W {row.won} · D {row.drawn} · L {row.lost} · GD{' '}
                              {row.gd > 0 ? `+${row.gd}` : row.gd}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono-num text-base font-bold text-[#0F5132]">
                            {row.points}
                          </span>
                          <p className="text-[10px] text-[#5B6B80] uppercase">Pts</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Tablet & Desktop Standings Table (>= sm) */}
                  <div className="hidden sm:block bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                    <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                      <table className="w-full text-sm">
                        <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                          <tr>
                            <th className="py-2.5 px-3 text-left font-semibold">#</th>
                            <th className="py-2.5 px-3 text-left font-semibold">Team</th>
                            <th className="py-2.5 px-2.5 text-right font-semibold">P</th>
                            <th className="py-2.5 px-2.5 text-right font-semibold">W</th>
                            <th className="py-2.5 px-2.5 text-right font-semibold">D</th>
                            <th className="py-2.5 px-2.5 text-right font-semibold">L</th>
                            <th className="py-2.5 px-2.5 text-right font-semibold">GD</th>
                            <th className="py-2.5 px-3 text-right font-semibold">Pts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDF2F7]">
                          {standings.map((row) => (
                            <tr
                              key={row.team.id}
                              onClick={() => setSelectedTeam(row.team)}
                              className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                            >
                              <td className="py-2.5 px-3 font-mono-num text-xs font-bold text-[#0B192C]">
                                {row.position}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <TeamCrest
                                    team={row.team}
                                    size="xs"
                                  />
                                  <span className="font-medium text-[#0B192C] truncate">
                                    {row.team.name}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono-num text-[#334155]">
                                {row.played}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono-num text-[#334155]">
                                {row.won}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono-num text-[#334155]">
                                {row.drawn}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono-num text-[#334155]">
                                {row.lost}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono-num text-[#334155]">
                                {row.gd > 0 ? `+${row.gd}` : row.gd}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#0F5132]">
                                {row.points}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-display font-bold text-[#0B192C]">
                        Top Scorers
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigate('statistics')}
                        className="text-xs font-semibold text-[#0F5132] hover:underline"
                      >
                        Full stats
                      </button>
                    </div>
                    <div className="bg-white border border-[#DCE3EB] rounded-lg divide-y divide-[#EDF2F7]">
                      {topScorers.slice(0, 5).map((scorer, idx) => (
                        <div
                          key={`${scorer.playerName}-${scorer.teamId}`}
                          className="px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono-num text-xs font-bold text-[#5B6B80] w-4">
                              {idx + 1}.
                            </span>
                            <TeamCrest
                              team={scorer.team}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0B192C] truncate">
                                {scorer.playerName}
                              </p>
                              <p className="text-xs text-[#475569] truncate">
                                {scorer.teamName}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono-num text-sm font-bold text-[#0F5132] shrink-0">
                            {scorer.goals}
                          </span>
                        </div>
                      ))}
                      {topScorers.length === 0 && (
                        <p className="p-4 text-xs text-[#475569]">
                          Scorers will appear once results are confirmed.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Discipline Summary */}
                  <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-display font-bold text-[#0B192C]">
                        Disciplinary Summary
                      </h3>
                      <button
                        type="button"
                        onClick={() => navigate('statistics')}
                        className="text-xs font-medium text-[#0F5132] hover:underline"
                      >
                        View cards
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-[#FEF9C3]/60 border border-[#FDE047] rounded-md p-3">
                        <p className="text-xs text-[#713F12]">Yellow Cards</p>
                        <p className="text-xl font-display font-bold font-mono-num text-[#713F12] mt-0.5">
                          {yellowTotal}
                        </p>
                      </div>
                      <div className="bg-[#FEE2E2]/60 border border-[#FCA5A5] rounded-md p-3">
                        <p className="text-xs text-[#991B1B]">Red Cards</p>
                        <p className="text-xl font-display font-bold font-mono-num text-[#991B1B] mt-0.5">
                          {redTotal}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Participating Teams */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-display font-bold text-[#0B192C]">
                      Participating Teams
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Approved clubs competing in {activeComp.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('teams')}
                    className="text-xs font-semibold text-[#0F5132] hover:underline whitespace-nowrap shrink-0"
                  >
                    All teams
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {approvedTeams.slice(0, 6).map((team) => {
                    const district = getDistrict(team.districtId);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => setSelectedTeam(team)}
                        className="text-left bg-white border border-[#DCE3EB] rounded-lg p-4 hover:border-[#0F5132] transition-colors flex items-center gap-4"
                      >
                        <TeamCrest
                          team={team}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-display font-bold text-[#0B192C] truncate">
                            {team.name}
                          </h3>
                          <p className="text-xs text-[#475569] mt-0.5 truncate">
                            {district?.name} · {team.totalPlayers} registered players
                          </p>
                          <p className="text-xs text-[#5B6B80] mt-0.5 truncate">
                            Coach: {team.headCoachName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TEAMS PAGE */}
        {page === 'teams' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-display font-bold text-[#0B192C]">
                  Participating Teams
                </h1>
                <p className="text-sm text-[#475569] mt-1">
                  Approved clubs, district representation, head coaches, and total squad counts
                </p>
              </div>
              <div className="w-full sm:w-auto flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    aria-label="Search teams and coaches"
                    type="text"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="Search club or coach..."
                    className="pl-9 pr-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-white border border-[#DCE3EB] rounded-lg w-full sm:w-56 focus:outline-none focus:border-[#0F5132]"
                  />
                </div>
                <select
                  aria-label="Division"
                  value={selectedDivision}
                  onChange={(e) => setSelectedDivision(e.target.value as 'all' | Division)}
                  className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-white border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
                >
                  <option value="all">All Divisions</option>
                  {DIVISIONS.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="District"
                  value={teamDistrictFilter}
                  onChange={(e) => setTeamDistrictFilter(e.target.value)}
                  className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-white border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
                >
                  <option value="all">All Districts</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(() => {
              const filtered = approvedTeams.filter((t) => {
                const matchDistrict =
                  teamDistrictFilter === 'all' || t.districtId === teamDistrictFilter;
                const q = teamSearch.trim().toLowerCase();
                const matchQuery =
                  !q ||
                  t.name.toLowerCase().includes(q) ||
                  t.headCoachName.toLowerCase().includes(q);
                return matchDistrict && matchQuery;
              });

              if (filtered.length === 0) {
                return (
                  <EmptyState
                    title="No teams match your filters"
                    description="Adjust the division, district, or search keyword to view approved clubs."
                    actionLabel="Clear filters"
                    onAction={() => {
                      setSelectedDivision('all');
                      setTeamDistrictFilter('all');
                      setTeamSearch('');
                    }}
                  />
                );
              }

              return (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filtered.map((team) => {
                    const district = getDistrict(team.districtId);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => setSelectedTeam(team)}
                        className="text-left bg-white border border-[#DCE3EB] rounded-lg p-5 hover:border-[#0F5132] transition-colors space-y-4"
                      >
                        <div className="flex items-center gap-3.5">
                          <TeamCrest
                            team={team}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2 className="text-base font-display font-bold text-[#0B192C] truncate">
                                {team.name}
                              </h2>
                              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E8F5EE] text-[#0F5132] border border-[#B7DFC8] whitespace-nowrap">
                                {team.division}
                              </span>
                            </div>
                            <p className="text-xs text-[#475569]">
                              {district?.name} · Registered {team.registrationDate}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#EDF2F7] grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <p className="text-[#5B6B80]">Head Coach</p>
                            <p className="font-medium text-[#0B192C] mt-0.5 truncate">
                              {team.headCoachName}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#5B6B80]">Total Players</p>
                            <p className="font-mono-num font-bold text-[#0F5132] mt-0.5">
                              {team.totalPlayers} Players
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* FIXTURES PAGE */}
        {page === 'fixtures' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div>
              <h1 className="text-2xl font-display font-bold text-[#0B192C]">
                Match Fixtures & Schedule
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Upcoming and scheduled fixtures updated automatically from league operations
              </p>
            </div>

            <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3">
              <select
                aria-label="Round"
                value={fixtureRoundFilter}
                onChange={(e) => setFixtureRoundFilter(e.target.value)}
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg"
              >
                <option value="all">All Rounds</option>
                {Array.from(new Set(compFixtures.map((f) => f.round))).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                aria-label="Team"
                value={fixtureTeamFilter}
                onChange={(e) => setFixtureTeamFilter(e.target.value)}
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg"
              >
                <option value="all">All Teams</option>
                {approvedTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Stadium district"
                value={fixtureDistrictFilter}
                onChange={(e) => setFixtureDistrictFilter(e.target.value)}
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg"
              >
                <option value="all">All Stadium Districts</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <input
                aria-label="Match date"
                type="date"
                value={fixtureDateFilter}
                onChange={(e) => setFixtureDateFilter(e.target.value)}
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg"
              />

              {(fixtureRoundFilter !== 'all' ||
                fixtureTeamFilter !== 'all' ||
                fixtureDistrictFilter !== 'all' ||
                fixtureDateFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setFixtureRoundFilter('all');
                    setFixtureTeamFilter('all');
                    setFixtureDistrictFilter('all');
                    setFixtureDateFilter('');
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#0F5132] hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>

            {(() => {
              const filtered = upcomingFixtures.filter((f) => {
                if (fixtureRoundFilter !== 'all' && f.round !== fixtureRoundFilter)
                  return false;
                if (
                  fixtureTeamFilter !== 'all' &&
                  f.homeTeamId !== fixtureTeamFilter &&
                  f.awayTeamId !== fixtureTeamFilter
                )
                  return false;
                if (fixtureDateFilter && f.date !== fixtureDateFilter) return false;
                if (fixtureDistrictFilter !== 'all') {
                  const std = getStadium(f.stadiumId);
                  if (std?.districtId !== fixtureDistrictFilter) return false;
                }
                return true;
              });

              if (filtered.length === 0) {
                return (
                  <EmptyState
                    title="No fixtures match these criteria"
                    description="Try clearing the date or round filter to inspect all scheduled matches."
                  />
                );
              }

              return (
                <div className="space-y-8">
                  {groupFixturesByDay(filtered, 'asc').map((group) => (
                    <section key={group.meta.dateStr} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EB] pb-2">
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-display font-bold text-[#0B192C]">
                            {group.meta.title}
                          </h2>
                          {group.meta.subtitle && (
                            <span className="text-xs font-mono-num text-[#5B6B80]">
                              · {group.meta.subtitle}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono-num text-[#475569]">
                          {group.matches.length}{' '}
                          {group.matches.length === 1 ? 'match' : 'matches'}
                        </span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        {group.matches.map(renderMatchCard)}
                      </div>
                    </section>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* RESULTS PAGE */}
        {page === 'results' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div>
              <h1 className="text-2xl font-display font-bold text-[#0B192C]">
                Confirmed Match Results
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Final scores with recorded goal scorers and match minutes
              </p>
            </div>

            {playedFixtures.length === 0 ? (
              <EmptyState
                title="No played matches recorded"
                description="Confirmed scores from the League Manager will appear here."
              />
            ) : (
              <div className="space-y-8">
                {groupFixturesByDay(playedFixtures, 'desc').map((group) => (
                  <section key={group.meta.dateStr} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EB] pb-2">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-display font-bold text-[#0B192C]">
                          {group.meta.title}
                        </h2>
                        {group.meta.subtitle && (
                          <span className="text-xs font-mono-num text-[#5B6B80]">
                            · {group.meta.subtitle}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono-num text-[#475569]">
                        {group.matches.length}{' '}
                        {group.matches.length === 1 ? 'result' : 'results'}
                      </span>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      {group.matches.map((match) => {
                        const home = getTeam(match.homeTeamId);
                        const away = getTeam(match.awayTeamId);
                        const std = getStadium(match.stadiumId);
                        return (
                          <div
                            key={match.id}
                            className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-4"
                          >
                            <div className="flex items-center justify-between text-xs text-[#475569]">
                              <span>
                                {match.round} · {group.meta.title} · {std?.name}
                              </span>
                              <StatusBadge status="Played" compact />
                            </div>

                            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {home && (
                                  <TeamCrest
                                    team={home}
                                    size="sm"
                                  />
                                )}
                                <span className="font-display font-bold text-sm text-[#0B192C]">
                                  {home?.name}
                                </span>
                              </div>

                              <div className="px-3 py-1.5 rounded bg-[#0B192C] text-white font-mono-num font-bold text-base">
                                {formatScore(match)}
                              </div>

                              <div className="flex items-center justify-end gap-2.5 min-w-0">
                                <span className="font-display font-bold text-sm text-[#0B192C] text-right">
                                  {away?.name}
                                </span>
                                {away && (
                                  <TeamCrest
                                    team={away}
                                    size="sm"
                                  />
                                )}
                              </div>
                            </div>

                            {(() => {
                              const homeGoals = match.goalScorers
                                .filter((g) => g.teamId === match.homeTeamId)
                                .sort((a, b) => a.minute - b.minute);
                              const awayGoals = match.goalScorers
                                .filter((g) => g.teamId === match.awayTeamId)
                                .sort((a, b) => a.minute - b.minute);
                              const matchCards = compDisciplinary
                                .filter((d) => d.matchId === match.id)
                                .sort((a, b) => a.minute - b.minute);
                              const homeCards = matchCards.filter(
                                (d) => d.teamId === match.homeTeamId
                              );
                              const awayCards = matchCards.filter(
                                (d) => d.teamId === match.awayTeamId
                              );
                              const hasEvents =
                                homeGoals.length > 0 ||
                                awayGoals.length > 0 ||
                                homeCards.length > 0 ||
                                awayCards.length > 0;

                              if (!hasEvents) return null;
                              return (
                                <div className="pt-3 border-t border-[#EDF2F7] grid grid-cols-2 gap-3 text-xs text-[#475569]">
                                  <div className="space-y-1.5">
                                    {homeGoals.map((g) => (
                                      <p key={g.id} className="flex items-center gap-1.5 text-[#0F5132] font-medium">
                                        <span>{g.playerName}</span>
                                        <FootballIcon className="w-3.5 h-3.5" />
                                        <span className="font-mono-num text-[11px] text-[#5B6B80]">
                                          {g.minute}&apos;
                                        </span>
                                      </p>
                                    ))}
                                    {homeCards.map((c) => (
                                      <p key={c.id} className="flex items-center gap-1.5 text-[#334155]">
                                        <span className="font-medium text-[#0B192C]">
                                          {c.playerName}
                                          {c.jerseyNumber ? ` #${c.jerseyNumber}` : ''}
                                        </span>
                                        <span
                                          className={`inline-block w-2.5 h-3.5 rounded-[2px] border shrink-0 ${
                                            c.cardType === 'Yellow'
                                              ? 'bg-[#FACC15] border-[#CA8A04]'
                                              : 'bg-[#DC2626] border-[#991B1B]'
                                          }`}
                                          title={`${c.cardType} Card`}
                                        />
                                        <span className="font-mono-num text-[11px] text-[#5B6B80]">
                                          {c.minute}&apos;
                                        </span>
                                      </p>
                                    ))}
                                  </div>
                                  <div className="space-y-1.5 text-right">
                                    {awayGoals.map((g) => (
                                      <p key={g.id} className="flex items-center justify-end gap-1.5 text-[#0F5132] font-medium">
                                        <span>{g.playerName}</span>
                                        <FootballIcon className="w-3.5 h-3.5" />
                                        <span className="font-mono-num text-[11px] text-[#5B6B80]">
                                          {g.minute}&apos;
                                        </span>
                                      </p>
                                    ))}
                                    {awayCards.map((c) => (
                                      <p
                                        key={c.id}
                                        className="flex items-center justify-end gap-1.5 text-[#334155]"
                                      >
                                        <span className="font-medium text-[#0B192C]">
                                          {c.playerName}
                                          {c.jerseyNumber ? ` #${c.jerseyNumber}` : ''}
                                        </span>
                                        <span
                                          className={`inline-block w-2.5 h-3.5 rounded-[2px] border shrink-0 ${
                                            c.cardType === 'Yellow'
                                              ? 'bg-[#FACC15] border-[#CA8A04]'
                                              : 'bg-[#DC2626] border-[#991B1B]'
                                          }`}
                                          title={`${c.cardType} Card`}
                                        />
                                        <span className="font-mono-num text-[11px] text-[#5B6B80]">
                                          {c.minute}&apos;
                                        </span>
                                      </p>
                                    ))}
                                  </div>
                                </div>
                              );
                            })()}

                            {match.manOfTheMatch && (
                              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#FEF9C3]/60 border border-[#FDE68A] text-xs">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#92400E]">
                                  <Award className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                                  Man of the Match
                                </span>
                                <span className="font-semibold text-[#0B192C] text-right">
                                  {match.manOfTheMatch.playerName}
                                  {match.manOfTheMatch.jerseyNumber
                                    ? ` #${match.manOfTheMatch.jerseyNumber}`
                                    : ''}
                                  <span className="font-normal text-[#92400E]">
                                    {' '}
                                    · {getTeam(match.manOfTheMatch.teamId)?.name}
                                  </span>
                                </span>
                              </div>
                            )}

                            <div className="flex items-center justify-between text-xs text-[#5B6B80]">
                              <span>
                                {match.referee ? `Referee: ${match.referee}` : 'Official Match Report'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedMatch(match)}
                                className="text-[#0F5132] font-semibold hover:underline"
                              >
                                Full match sheet
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STANDINGS PAGE */}
        {page === 'standings' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-display font-bold text-[#0B192C]">
                  League Standings — {activeComp.name}
                  {selectedDivision !== 'all' ? ` (${selectedDivision})` : ''}
                </h1>
                <p className="text-sm text-[#475569] mt-1">
                  Win = 3 pts · Draw = 1 pt · Loss = 0 pts · Ranked by Points, Goal Difference, then Goals Scored
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', ...DIVISIONS] as const).map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setSelectedDivision(div)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      selectedDivision === div
                        ? 'bg-[#0F5132] text-white'
                        : 'bg-white text-[#334155] border border-[#DCE3EB] hover:border-[#0F5132]'
                    }`}
                  >
                    {div === 'all' ? 'All Divisions' : div}
                  </button>
                ))}
              </div>
            </div>

            {groups.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Group">
                {['all', ...groups].map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={group === name}
                    onClick={() => setSelectedGroup(name)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      group === name
                        ? 'bg-[#0B192C] text-white'
                        : 'bg-white text-[#334155] border border-[#DCE3EB] hover:border-[#0B192C]'
                    }`}
                  >
                    {name === 'all' ? 'All Groups' : name}
                  </button>
                ))}
              </div>
            )}

            {standings.length === 0 ? (
              <EmptyState
                title={selectedDivision === 'all' ? 'No approved clubs yet' : `No clubs in ${selectedDivision} yet`}
                description="Switch to All Divisions or another division to view league standings."
                actionLabel="View All Divisions"
                onAction={() => setSelectedDivision('all')}
              />
            ) : (
            <>

            {/* Mobile Standings Cards (< md) */}
            <div className="md:hidden space-y-3">
              {standings.map((row) => (
                <button
                  key={row.team.id}
                  type="button"
                  onClick={() => setSelectedTeam(row.team)}
                  className="w-full text-left bg-white border border-[#DCE3EB] rounded-lg p-4 space-y-3 hover:border-[#0F5132]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num text-sm font-bold text-[#0B192C] w-5">
                        #{row.position}
                      </span>
                      <TeamCrest
                        team={row.team}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-[#0B192C] truncate">
                          {row.team.name}
                        </p>
                        <p className="text-xs text-[#5B6B80]">
                          {getDistrict(row.team.districtId)?.name}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-lg font-bold text-[#0F5132]">
                        {row.points}
                      </p>
                      <p className="text-[10px] text-[#5B6B80] uppercase">Pts</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 pt-2.5 border-t border-[#EDF2F7] text-xs font-mono-num text-center">
                    <div>
                      <p className="text-[#5B6B80]">P</p>
                      <p className="font-semibold text-[#0B192C]">{row.played}</p>
                    </div>
                    <div>
                      <p className="text-[#5B6B80]">W-D-L</p>
                      <p className="font-semibold text-[#0B192C]">
                        {row.won}-{row.drawn}-{row.lost}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#5B6B80]">GF:GA</p>
                      <p className="font-semibold text-[#0B192C]">
                        {row.gf}:{row.ga}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#5B6B80]">GD</p>
                      <p className="font-semibold text-[#0B192C]">
                        {row.gd > 0 ? `+${row.gd}` : row.gd}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Tablet & Desktop Standings Table (>= md) */}
            <div className="hidden md:block bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
              <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                <table className="w-full text-sm">
                  <thead className="bg-[#0B192C] text-white text-xs">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold">Pos</th>
                      <th className="py-3 px-4 text-left font-semibold">Club</th>
                      <th className="py-3 px-3 text-right font-semibold">P</th>
                      <th className="py-3 px-3 text-right font-semibold">W</th>
                      <th className="py-3 px-3 text-right font-semibold">D</th>
                      <th className="py-3 px-3 text-right font-semibold">L</th>
                      <th className="py-3 px-3 text-right font-semibold">GF</th>
                      <th className="py-3 px-3 text-right font-semibold">GA</th>
                      <th className="py-3 px-3 text-right font-semibold">GD</th>
                      <th className="py-3 px-4 text-right font-semibold">Pts</th>
                      <th className="py-3 px-4 text-left font-semibold">Form</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F7]">
                    {standings.map((row) => (
                      <tr
                        key={row.team.id}
                        onClick={() => setSelectedTeam(row.team)}
                        className="hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono-num font-bold text-[#0B192C]">
                          {row.position}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <TeamCrest
                              team={row.team}
                              size="xs"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTeam(row.team);
                                  }}
                                  className="font-semibold text-[#0B192C] text-left hover:underline"
                                >
                                  {row.team.name}
                                </button>
                                {selectedDivision === 'all' && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E8F5EE] text-[#0F5132] border border-[#B7DFC8] whitespace-nowrap">
                                    {row.team.division}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#5B6B80]">
                                {getDistrict(row.team.districtId)?.name}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num">{row.played}</td>
                        <td className="py-3 px-3 text-right font-mono-num">{row.won}</td>
                        <td className="py-3 px-3 text-right font-mono-num">{row.drawn}</td>
                        <td className="py-3 px-3 text-right font-mono-num">{row.lost}</td>
                        <td className="py-3 px-3 text-right font-mono-num">{row.gf}</td>
                        <td className="py-3 px-3 text-right font-mono-num">{row.ga}</td>
                        <td className="py-3 px-3 text-right font-mono-num">
                          {row.gd > 0 ? `+${row.gd}` : row.gd}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F5132]">
                          {row.points}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1">
                            {row.form.map((f, i) => (
                              <span
                                key={i}
                                className={`w-5 h-5 rounded text-[10px] font-mono-num font-bold inline-flex items-center justify-center ${
                                  f === 'W'
                                    ? 'bg-[#0F5132] text-white'
                                    : f === 'D'
                                    ? 'bg-[#CBD5E1] text-[#0B192C]'
                                    : 'bg-[#FEE2E2] text-[#991B1B]'
                                }`}
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            </>
            )}
          </div>
        )}

        {/* STATISTICS PAGE */}
        {page === 'statistics' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
            <div>
              <h1 className="text-2xl font-display font-bold text-[#0B192C]">
                Competition Statistics & Discipline
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Top goal scorers, team attack performance, and disciplinary yellow/red card totals
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-4">
                <h2 className="text-base font-display font-bold text-[#0B192C]">
                  Top Goal Scorers
                </h2>
                {topScorers.length === 0 && (
                  <p className="text-xs text-[#475569]">Goal scorers appear after the first confirmed result.</p>
                )}
                <div className="divide-y divide-[#EDF2F7]">
                  {topScorers.map((s, idx) => (
                    <div
                      key={`${s.playerName}-${s.teamId}`}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-xs font-bold text-[#5B6B80] w-5">
                          {idx + 1}.
                        </span>
                        <TeamCrest
                          team={s.team}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B192C] truncate">
                            {s.playerName}
                          </p>
                          <p className="text-xs text-[#475569] truncate">
                            {s.teamName} · {s.matchesScored} matches scored
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[#0F5132]">
                        {s.goals} goals
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-4">
                <h2 className="text-base font-display font-bold text-[#0B192C]">
                  Team Goals Scored vs Conceded
                </h2>
                <BarChart
                  data={standings.map((r) => ({
                    label: r.team.name,
                    value: r.gf,
                    secondaryValue: r.ga,
                  }))}
                  primaryLabel="Goals Scored (GF)"
                  secondaryLabel="Goals Conceded (GA)"
                />
              </div>
            </div>

            <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#DCE3EB] flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-display font-bold text-[#0B192C]">
                  Public Yellow & Red Card Ledger
                </h2>
                <span className="text-xs text-[#475569] font-mono-num">
                  Yellow: {yellowTotal} · Red: {redTotal}
                </span>
              </div>

              {compDisciplinary.length === 0 && (
                <p className="px-5 py-4 text-xs text-[#475569]">No cards recorded in this competition.</p>
              )}
              {/* Mobile card list */}
              <div className="sm:hidden divide-y divide-[#EDF2F7]">
                {compDisciplinary.map((rec) => {
                  const team = getTeam(rec.teamId);
                  return (
                    <div key={rec.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0B192C] truncate">
                          {rec.playerName}
                          {rec.jerseyNumber ? ` (#${rec.jerseyNumber})` : ''}
                        </p>
                        <p className="text-xs text-[#475569] truncate">
                          {team?.name} · {rec.date}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={rec.cardType} compact />
                        <span className="font-mono-num text-xs text-[#334155]">
                          {rec.minute}&apos;
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop & tablet table */}
              <div className="hidden sm:block overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                    <tr>
                      <th className="py-2.5 px-4 text-left font-semibold">Player</th>
                      <th className="py-2.5 px-4 text-left font-semibold">Team</th>
                      <th className="py-2.5 px-4 text-left font-semibold">Card</th>
                      <th className="py-2.5 px-4 text-right font-semibold">Minute</th>
                      <th className="py-2.5 px-4 text-left font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F7]">
                    {compDisciplinary.map((rec) => {
                      const team = getTeam(rec.teamId);
                      return (
                        <tr key={rec.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 px-4 font-medium text-[#0B192C]">
                            {rec.playerName}
                            {rec.jerseyNumber ? ` (#${rec.jerseyNumber})` : ''}
                          </td>
                          <td className="py-2.5 px-4 text-[#475569]">{team?.name}</td>
                          <td className="py-2.5 px-4">
                            <StatusBadge status={rec.cardType} compact />
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-num">
                            {rec.minute}&apos;
                          </td>
                          <td className="py-2.5 px-4 font-mono-num text-[#475569]">
                            {rec.date}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS PAGE */}
        {page === 'announcements' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-display font-bold text-[#0B192C]">
                  {activeComp.name} Announcements
                </h1>
                <p className="text-sm text-[#475569] mt-1">
                  Official notices, fixture changes, competition regulations, and matchday updates for {activeComp.name}
                </p>
              </div>
              <select
                aria-label="Announcement category"
                value={announcementCategory}
                onChange={(e) => setAnnouncementCategory(e.target.value)}
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs bg-white border border-[#DCE3EB] rounded-lg"
              >
                <option value="all">All Categories</option>
                <option value="Fixture Change">Fixture Change</option>
                <option value="Matchday">Matchday</option>
                <option value="League Regulations">League Regulations</option>
                <option value="Registration Deadline">Registration Deadline</option>
                <option value="Competition Opening">Competition Opening</option>
                <option value="League Decision">League Decision</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>

            {(() => {
              const filteredAnns = publishedAnnouncements.filter(
                (a) =>
                  announcementCategory === 'all' ||
                  a.category === announcementCategory
              );
              if (filteredAnns.length === 0) {
                return (
                  <EmptyState
                    title={`No announcements for ${activeComp.name}`}
                    description="Official notices published for this stadium league will appear here."
                  />
                );
              }
              return (
                <div className="space-y-4">
                  {filteredAnns.map((ann) => (
                    <article
                      key={ann.id}
                      className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                          <Megaphone className="w-3.5 h-3.5 text-[#0F5132]" />
                          <span className="font-semibold text-[#0F5132]">
                            {ann.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{ann.publishedAt}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ann.authorName}</span>
                        </div>
                        {ann.category === 'Fixture Change' && (
                          <StatusBadge status="Fixture Change" compact />
                        )}
                      </div>
                      <h2 className="text-lg font-display font-bold text-[#0B192C]">
                        {ann.title}
                      </h2>
                      <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                        {ann.content}
                      </p>
                    </article>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
          </>
        )}
      </main>

      {/* Public Footer */}
      <footer className="bg-[#0B192C] text-[#CBD5E1] border-t border-[#1D395E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <p className="font-display font-bold text-white text-sm">
              HargeisaScore
            </p>
            <p className="mt-1 text-[#94A3B8]">
              Public competition website for supporters, team coaches, and district clubs.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="font-semibold text-[#A7F3D0]">
                ©Sigma softwares
              </p>
              <a
                href="tel:0636644130"
                className="inline-flex items-center gap-1.5 text-[#CBD5E1] hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#A7F3D0]" />
                <span>063-6644130</span>
              </a>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('fixtures')}
              className="hover:text-white py-1"
            >
              Fixtures
            </button>
            <button
              type="button"
              onClick={() => navigate('standings')}
              className="hover:text-white py-1"
            >
              Standings
            </button>
            <button
              type="button"
              onClick={() => navigate('announcements')}
              className="hover:text-white py-1"
            >
              Announcements
            </button>
            <Link href="/login" prefetch={false}
              className="text-[#CBD5E1] hover:text-white font-medium py-1"
            >
              Login
            </Link>
          </div>
        </div>
      </footer>

      {/* Team Detail Modal (Notice: totalPlayers count only — zero individual player lists) */}
      <Modal
        open={!!selectedTeam}
        onClose={() => setSelectedTeam(null)}
        title={selectedTeam?.name || 'Team Details'}
        subtitle={
          selectedTeam
            ? `${getDistrict(selectedTeam.districtId)?.name || ''} · Official Club Summary`
            : undefined
        }
      >
        {selectedTeam && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <TeamCrest
                team={selectedTeam}
                size="lg"
              />
              <div>
                <h3 className="text-lg font-display font-bold text-[#0B192C]">
                  {selectedTeam.name}
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Club Code: {selectedTeam.shortCode} · Registered {selectedTeam.registrationDate}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#DCE3EB] text-sm">
              <div>
                <p className="text-xs text-[#5B6B80]">Head Coach</p>
                <p className="font-semibold text-[#0B192C] mt-0.5">
                  {selectedTeam.headCoachName}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5B6B80]">Total Registered Players</p>
                <p className="font-mono-num font-bold text-[#0F5132] mt-0.5 flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {selectedTeam.totalPlayers} Players
                </p>
              </div>
              {selectedTeam.assistantCoachName && (
                <div>
                  <p className="text-xs text-[#5B6B80]">Assistant Coach</p>
                  <p className="font-medium text-[#0B192C] mt-0.5">
                    {selectedTeam.assistantCoachName}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-[#5B6B80]">Division</p>
                <p className="font-semibold text-[#0F5132] mt-0.5">
                  {selectedTeam.division}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5B6B80]">District</p>
                <p className="font-medium text-[#0B192C] mt-0.5">
                  {getDistrict(selectedTeam.districtId)?.name}
                </p>
              </div>
            </div>

            {selectedTeam.squadNumbers && (
              <div className="pt-4 border-t border-[#DCE3EB] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-[#475569]">
                    Squad by Position
                  </h4>
                  <span className="text-[11px] font-mono-num font-bold text-[#0F5132]">
                    Total: {selectedTeam.totalPlayers}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    {
                      label: 'Goalkeepers',
                      entries: selectedTeam.squadNumbers.goalkeepers,
                      style: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
                    },
                    {
                      label: 'Defenders',
                      entries: selectedTeam.squadNumbers.defenders,
                      style: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]',
                    },
                    {
                      label: 'Midfielders',
                      entries: selectedTeam.squadNumbers.midfielders,
                      style: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
                    },
                    {
                      label: 'Attackers',
                      entries: selectedTeam.squadNumbers.attackers,
                      style: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
                    },
                  ].map((group) => (
                    <div
                      key={group.label}
                      className="rounded-lg border border-[#DCE3EB] bg-[#F8FAFC] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#0B192C]">{group.label}</span>
                        <span className="font-mono-num text-[11px] text-[#5B6B80]">
                          {group.entries.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {group.entries.length > 0 ? (
                          group.entries.map((entry) => (
                            <span
                              key={`${group.label}-${entry}`}
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${group.style}`}
                            >
                              {formatSquadEntry(entry)}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-[#94A3B8]">None listed</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#DCE3EB]">
              <h4 className="text-xs font-semibold text-[#475569] mb-2.5">
                Club Matches
              </h4>
              <div className="space-y-2">
                {fixtures
                  .filter(
                    (f) =>
                      f.homeTeamId === selectedTeam.id ||
                      f.awayTeamId === selectedTeam.id
                  )
                  .slice(0, 4)
                  .map((m) => {
                    const h = getTeam(m.homeTeamId);
                    const a = getTeam(m.awayTeamId);
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 text-xs py-2 px-3 bg-[#F6F8FA] rounded-md"
                      >
                        <span className="truncate font-medium text-[#0B192C]">
                          {h?.name} vs {a?.name}
                        </span>
                        <span className="font-mono-num text-[#475569] shrink-0">
                          {m.status === 'Played'
                            ? formatScore(m)
                            : `${m.date} ${m.kickoffTime}`}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Match Detail Modal */}
      <Modal
        open={!!selectedMatch}
        onClose={() => setSelectedMatch(null)}
        title={
          selectedMatch
            ? `${getTeam(selectedMatch.homeTeamId)?.name || 'Home'} vs ${
                getTeam(selectedMatch.awayTeamId)?.name || 'Away'
              }`
            : 'Match Sheet'
        }
        subtitle={
          selectedMatch
            ? `${selectedMatch.round} · ${selectedMatch.date} at ${selectedMatch.kickoffTime}`
            : undefined
        }
      >
        {selectedMatch && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg p-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {getTeam(selectedMatch.homeTeamId) && (
                  <TeamCrest
                    team={getTeam(selectedMatch.homeTeamId)!}
                    size="md"
                  />
                )}
                <span className="font-display font-bold text-sm text-[#0B192C]">
                  {getTeam(selectedMatch.homeTeamId)?.name}
                </span>
              </div>

              <div className="text-center shrink-0">
                <p className="font-mono-num text-2xl font-bold text-[#0B192C]">
                  {selectedMatch.status === 'Played'
                    ? formatScore(selectedMatch)
                    : 'vs'}
                </p>
                <div className="mt-1">
                  <StatusBadge status={selectedMatch.status} compact />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 min-w-0">
                <span className="font-display font-bold text-sm text-[#0B192C] text-right">
                  {getTeam(selectedMatch.awayTeamId)?.name}
                </span>
                {getTeam(selectedMatch.awayTeamId) && (
                  <TeamCrest
                    team={getTeam(selectedMatch.awayTeamId)!}
                    size="md"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-[#475569]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0F5132]" />
                <span>{getStadium(selectedMatch.stadiumId)?.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0F5132]" />
                <span className="font-mono-num">
                  {selectedMatch.date} · {selectedMatch.kickoffTime}
                </span>
              </div>
              {selectedMatch.referee && (
                <div className="col-span-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0F5132]" />
                  <span>Match Referee: {selectedMatch.referee}</span>
                </div>
              )}
            </div>

            {selectedMatch.changeReason && (
              <div className="p-3 rounded-lg bg-[#FEF3C7] text-xs text-[#92400E]">
                Schedule Update: {selectedMatch.changeReason}
              </div>
            )}

            {selectedMatch.lineup &&
              (selectedMatch.lineup.homeStarters.length > 0 ||
                selectedMatch.lineup.awayStarters.length > 0) && (
                <div className="pt-3 border-t border-[#DCE3EB] space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#0B192C] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#0F5132]" />
                    Starting Lineups
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    {[
                      {
                        teamName: getTeam(selectedMatch.homeTeamId)?.name || 'Home',
                        formation: selectedMatch.lineup.homeFormation,
                        starters: selectedMatch.lineup.homeStarters,
                        subs: selectedMatch.lineup.homeSubstitutes,
                      },
                      {
                        teamName: getTeam(selectedMatch.awayTeamId)?.name || 'Away',
                        formation: selectedMatch.lineup.awayFormation,
                        starters: selectedMatch.lineup.awayStarters,
                        subs: selectedMatch.lineup.awaySubstitutes,
                      },
                    ].map((side) => (
                      <div
                        key={side.teamName}
                        className="rounded-lg border border-[#DCE3EB] bg-[#F8FAFC] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#DCE3EB]">
                          <span className="font-semibold text-[#0B192C] truncate">
                            {side.teamName}
                          </span>
                          {side.formation && (
                            <span className="px-1.5 py-0.5 rounded bg-[#0B192C] text-white font-mono-num text-[10px] font-bold shrink-0">
                              {side.formation}
                            </span>
                          )}
                        </div>
                        {side.starters.length > 0 ? (
                          <ul className="space-y-1">
                            {side.starters.map((player, idx) => (
                              <li
                                key={`${side.teamName}-s-${idx}`}
                                className="text-[#334155] font-medium"
                              >
                                {formatSquadEntry(player)}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-[11px] text-[#94A3B8]">Not announced yet</p>
                        )}
                        {side.subs && side.subs.length > 0 && (
                          <div className="pt-2 border-t border-[#EDF2F7] space-y-1">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B6B80]">
                              Substitutes
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {side.subs.map((sub, idx) => (
                                <span
                                  key={`${side.teamName}-sub-${idx}`}
                                  className="px-1.5 py-0.5 rounded bg-white border border-[#DCE3EB] text-[10px] text-[#475569]"
                                >
                                  {formatSquadEntry(sub)}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {selectedMatch.goalScorers.length > 0 && (
              <div className="pt-3 border-t border-[#DCE3EB]">
                <h4 className="text-xs font-semibold text-[#0B192C] mb-2">
                  Recorded Goal Scorers
                </h4>
                <div className="space-y-1.5">
                  {selectedMatch.goalScorers
                    .slice()
                    .sort((a, b) => a.minute - b.minute)
                    .map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between text-xs py-1.5 px-3 bg-[#F6F8FA] rounded"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0B192C]">
                          <span>{g.playerName}</span>
                          <FootballIcon className="w-3.5 h-3.5" />
                          <span className="text-[#5B6B80] font-normal">
                            · {getTeam(g.teamId)?.name}
                          </span>
                        </span>
                        <span className="font-mono-num font-bold text-[#0F5132]">
                          {g.minute}&apos;
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {(() => {
              const matchCards = compDisciplinary
                .filter((d) => d.matchId === selectedMatch.id)
                .sort((a, b) => a.minute - b.minute);
              if (matchCards.length === 0) return null;
              const homeCards = matchCards.filter(
                (c) => c.teamId === selectedMatch.homeTeamId
              );
              const awayCards = matchCards.filter(
                (c) => c.teamId === selectedMatch.awayTeamId
              );
              return (
                <div className="pt-3 border-t border-[#DCE3EB] space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#0B192C]">
                    Disciplinary Cards
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#5B6B80]">
                        {getTeam(selectedMatch.homeTeamId)?.name}
                      </p>
                      {homeCards.length > 0 ? (
                        homeCards.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center gap-1.5 py-1.5 px-2.5 bg-[#F6F8FA] rounded"
                          >
                            <span className="font-medium text-[#0B192C] truncate">
                              {c.playerName}
                              {c.jerseyNumber ? ` #${c.jerseyNumber}` : ''}
                            </span>
                            <span
                              className={`inline-block w-2.5 h-3.5 rounded-[2px] border shrink-0 ${
                                c.cardType === 'Yellow'
                                  ? 'bg-[#FACC15] border-[#CA8A04]'
                                  : 'bg-[#DC2626] border-[#991B1B]'
                              }`}
                            />
                            <span className="font-mono-num text-[#5B6B80] ml-auto">
                              {c.minute}&apos;
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-[11px] text-[#94A3B8]">No cards</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#5B6B80] text-right">
                        {getTeam(selectedMatch.awayTeamId)?.name}
                      </p>
                      {awayCards.length > 0 ? (
                        awayCards.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-end gap-1.5 py-1.5 px-2.5 bg-[#F6F8FA] rounded"
                          >
                            <span className="font-medium text-[#0B192C] truncate">
                              {c.playerName}
                              {c.jerseyNumber ? ` #${c.jerseyNumber}` : ''}
                            </span>
                            <span
                              className={`inline-block w-2.5 h-3.5 rounded-[2px] border shrink-0 ${
                                c.cardType === 'Yellow'
                                  ? 'bg-[#FACC15] border-[#CA8A04]'
                                  : 'bg-[#DC2626] border-[#991B1B]'
                              }`}
                            />
                            <span className="font-mono-num text-[#5B6B80]">
                              {c.minute}&apos;
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-[11px] text-[#94A3B8] text-right">No cards</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {selectedMatch.manOfTheMatch && (
              <div className="pt-3 border-t border-[#DCE3EB]">
                <h4 className="text-xs font-semibold text-[#0B192C] mb-2">
                  Man of the Match
                </h4>
                <div className="flex items-center justify-between gap-2 py-2.5 px-3 rounded-lg bg-[#FEF9C3]/60 border border-[#FDE68A] text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#0B192C]">
                    <Award className="w-4 h-4 text-[#D97706] shrink-0" />
                    <span>
                      {selectedMatch.manOfTheMatch.playerName}
                      {selectedMatch.manOfTheMatch.jerseyNumber
                        ? ` #${selectedMatch.manOfTheMatch.jerseyNumber}`
                        : ''}
                    </span>
                  </span>
                  <span className="font-medium text-[#92400E]">
                    {getTeam(selectedMatch.manOfTheMatch.teamId)?.name}
                  </span>
                </div>
              </div>
            )}

            {selectedMatch.matchNotes && (
              <div className="pt-3 border-t border-[#DCE3EB] text-xs text-[#475569]">
                <p className="font-semibold text-[#0B192C] mb-1">Match Notes</p>
                <p>{selectedMatch.matchNotes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Announcement Reader Modal */}
      <Modal
        open={!!selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title || 'Announcement'}
        subtitle={
          selectedAnnouncement
            ? `${selectedAnnouncement.category} · Published ${selectedAnnouncement.publishedAt}`
            : undefined
        }
      >
        {selectedAnnouncement && (
          <div className="space-y-4">
            <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
              {selectedAnnouncement.content}
            </p>
            <p className="text-xs text-[#5B6B80] pt-3 border-t border-[#DCE3EB]">
              Issued by: {selectedAnnouncement.authorName}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

/** A full page for when there is nothing to show yet. */
export const PublicNotice: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <main className="min-h-screen flex items-center justify-center p-6 bg-[#0B192C] text-white text-center">
    <div className="max-w-md space-y-3">
      <Trophy className="w-8 h-8 mx-auto text-[#10B981]" />
      <p className="font-display font-semibold">HargeisaScore</p>
      <h1 className="text-2xl font-display font-bold">{title}</h1>
      <p className="text-sm text-[#CBD5E1]">{text}</p>
    </div>
  </main>
);
