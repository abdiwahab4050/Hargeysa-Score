'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Building2,
  Calendar,
  Download,
  FileText,
  LayoutDashboard,
  Lock,
  Megaphone,
  Search,
  ShieldAlert,
  Sparkles,
  Table2,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { BarChart } from '@/components/shared/BarChart';
import { DashboardShell, useSection, type NavItem } from '@/components/shared/DashboardShell';
import { NumberField, primaryButton, TextAreaField } from '@/components/shared/form';
import { ExportButtons, ReportTable } from '@/components/shared/ReportView';
import {
  ConfirmDialog, EmptyState, FootballIcon, Modal, Pagination, StatCard, StatusBadge, TeamCrest,
} from '@/components/shared/ui';
import { useLeague } from '@/context/LeagueContext';
import { groupFixturesByDay } from '@/domain/dates';
import { formatScore, isAhead } from '@/domain/matches';
import {
  cardsReport, coachesReport, fixturesReport, playersReport, scorersReport, stadiumsReport, standingsReport,
  statisticsReport, teamsReport, type Report,
} from '@/domain/reports';
import { formatSquadEntry } from '@/domain/squad';
import { calculateStandings, DIVISIONS, getTopScorers, groupNames } from '@/domain/standings';
import { activeSuspensions } from '@/domain/suspensions';
import { api } from '@/lib/api';
import type {
  Announcement, CoachRecord, DisciplinaryRecord, Division, Fixture, MatchStatus, SuspensionRules, Team, TeamStatus,
} from '@/types/league';
import { downloadFourthRefereeDocx } from '@/utils/matchReportDoc';
import {
  AnnouncementFormModal, AutoGenerateFixturesModal, CoachFormModal, DisciplinaryFormModal, FixtureScheduleModal,
  MatchResultModal, TeamFormModal,
} from './ManagerModals';

type ManagerTab =
  | 'overview'
  | 'teams'
  | 'coaches'
  | 'fixtures'
  | 'results'
  | 'scorers'
  | 'disciplinary'
  | 'standings'
  | 'stadiums'
  | 'announcements'
  | 'reports';

const NAV_ITEMS: NavItem<ManagerTab>[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'teams', label: 'Teams', icon: Users },
  { id: 'coaches', label: 'Coaches', icon: UserCheck },
  { id: 'fixtures', label: 'Fixtures & Scheduling', icon: Calendar },
  { id: 'results', label: 'Matches & Results', icon: Trophy },
  { id: 'scorers', label: 'Top Scorers', icon: Award },
  { id: 'disciplinary', label: 'Disciplinary Records', icon: ShieldAlert },
  { id: 'standings', label: 'League Standings', icon: Table2 },
  { id: 'stadiums', label: 'Stadiums', icon: Building2 },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'reports', label: 'Reports', icon: FileText },
];

const STATUS_FILTERS: ('all' | MatchStatus)[] = ['all', 'Upcoming', 'Scheduled', 'Live', 'Played', 'Postponed', 'Cancelled'];

const REPORTS = [
  'Team registrations', 'Total players per team', 'Coach information', 'Fixtures', 'Match results', 'League standings',
  'Top scorers', 'Yellow cards', 'Red cards', 'Stadium utilisation', 'Competition statistics',
] as const;
type ReportType = (typeof REPORTS)[number];

export const LeagueManagerDashboard: React.FC = () => {
  const {
    user, logout, competitions, districts, stadiums, teams, coaches, fixtures, disciplinary, suspensionRules, announcements, notify, act,
  } = useLeague();

  const [tab, setTab] = useSection(NAV_ITEMS);
  const [competitionId, setCompetitionId] = useState('');

  // Filters
  const [teamSearch, setTeamSearch] = useState('');
  const [teamDistrict, setTeamDistrict] = useState('all');
  const [teamDivision, setTeamDivision] = useState<'all' | Division>('all');
  const [standingsDivision, setStandingsDivision] = useState<'all' | Division>('all');
  const [scorerDivision, setScorerDivision] = useState<'all' | Division>('all');
  const [teamStatusFilter, setTeamStatusFilter] = useState<string>('all');
  const [teamPage, setTeamPage] = useState(1);

  const [coachSearch, setCoachSearch] = useState('');
  const [fixtureViewMode, setFixtureViewMode] = useState<'table' | 'calendar'>('table');
  const [fixtureStatusFilter, setFixtureStatusFilter] = useState<'all' | MatchStatus>('all');
  const [resultStatusFilter, setResultStatusFilter] = useState<'all' | MatchStatus>('all');
  const [standingsGroup, setStandingsGroup] = useState('all');
  const [coachToRemove, setCoachToRemove] = useState<CoachRecord | null>(null);
  const [cardToRemove, setCardToRemove] = useState<DisciplinaryRecord | null>(null);
  const [discSearch, setDiscSearch] = useState('');
  const [discTeamFilter, setDiscTeamFilter] = useState('all');
  const [scorerSearch, setScorerSearch] = useState('');
  const [scorerTeamFilter, setScorerTeamFilter] = useState('all');
  const [reportType, setReportType] = useState<ReportType>('League standings');

  // Modals
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [viewingTeam, setViewingTeam] = useState<Team | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    team: Team;
    nextStatus: TeamStatus;
  } | null>(null);

  const [coachModalOpen, setCoachModalOpen] = useState(false);
  const [editingCoach, setEditingCoach] = useState<CoachRecord | null>(null);

  const [fixtureModalOpen, setFixtureModalOpen] = useState(false);
  const [editingFixture, setEditingFixture] = useState<Fixture | null>(null);
  const [autoGenOpen, setAutoGenOpen] = useState(false);

  const [resultFixture, setResultFixture] = useState<Fixture | null>(null);
  const [discModalOpen, setDiscModalOpen] = useState(false);
  const [defaultDiscMatchId, setDefaultDiscMatchId] = useState<string | undefined>(undefined);

  const [annModalOpen, setAnnModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);

  // The database only returns the competitions assigned to this account.
  const currentComp = competitions.find((c) => c.id === competitionId) ?? competitions[0];

  const selectCompetition = (id: string) => {
    setCompetitionId(id);
    setTeamPage(1);
    setTeamDistrict('all');
    setDiscTeamFilter('all');
    setScorerTeamFilter('all');
    setStandingsGroup('all');
  };

  const compId = currentComp?.id || '';

  const compTeams = useMemo(
    () => teams.filter((t) => t.competitionId === compId),
    [teams, compId]
  );
  const compCoaches = useMemo(
    () => coaches.filter((c) => compTeams.some((t) => t.id === c.teamId)),
    [coaches, compTeams]
  );
  const compFixtures = useMemo(
    () =>
      fixtures
        .filter((f) => f.competitionId === compId)
        .sort((a, b) => `${a.date} ${a.kickoffTime}`.localeCompare(`${b.date} ${b.kickoffTime}`)),
    [fixtures, compId]
  );
  const compDisc = useMemo(
    () => disciplinary.filter((d) => d.competitionId === compId),
    [disciplinary, compId]
  );
  const compAnns = useMemo(
    () => announcements.filter((a) => a.competitionId === compId),
    [announcements, compId]
  );
  const standings = useMemo(
    () => calculateStandings(currentComp, teams, fixtures, standingsDivision, standingsGroup),
    [currentComp, teams, fixtures, standingsDivision, standingsGroup]
  );
  const overallStandings = useMemo(() => calculateStandings(currentComp, teams, fixtures), [currentComp, teams, fixtures]);
  const rules = suspensionRules.find((r) => r.competitionId === compId);
  const suspensions = useMemo(() => (rules ? activeSuspensions(compDisc, compFixtures, rules) : []), [compDisc, compFixtures, rules]);
  const topScorers = useMemo(
    () => getTopScorers(compId, fixtures, teams, scorerDivision),
    [compId, fixtures, teams, scorerDivision]
  );

  const getTeam = (id: string) => teams.find((t) => t.id === id);
  const getDistrict = (id: string) => districts.find((d) => d.id === id);
  const getStadium = (id: string) => stadiums.find((s) => s.id === id);

  const totalPlayersCount = compTeams.reduce((sum, t) => sum + t.totalPlayers, 0);
  const playedCount = compFixtures.filter((f) => f.status === 'Played').length;
  const upcomingCount = compFixtures.filter((f) => f.status === 'Upcoming').length;
  const postponedCount = compFixtures.filter((f) => f.status === 'Postponed').length;
  const scheduledCount = compFixtures.filter((f) => f.status === 'Scheduled').length;
  const yellowCount = compDisc.filter((d) => d.cardType === 'Yellow').length;
  const redCount = compDisc.filter((d) => d.cardType === 'Red').length;

  const pendingTeams = compTeams.filter((t) => t.status === 'Pending');

  // Pagination for Teams table
  const filteredTeams = compTeams.filter((t) => {
    if (teamDistrict !== 'all' && t.districtId !== teamDistrict) return false;
    if (teamDivision !== 'all' && t.division !== teamDivision) return false;
    if (teamStatusFilter !== 'all' && t.status !== teamStatusFilter) return false;
    const q = teamSearch.trim().toLowerCase();
    if (
      q &&
      !t.name.toLowerCase().includes(q) &&
      !t.headCoachName.toLowerCase().includes(q)
    )
      return false;
    return true;
  });
  const pageSize = 6;
  const totalTeamPages = Math.max(1, Math.ceil(filteredTeams.length / pageSize));
  const pagedTeams = filteredTeams.slice(
    (teamPage - 1) * pageSize,
    teamPage * pageSize
  );

  const report = (): Report => {
    const allScorers = () => getTopScorers(compId, fixtures, teams);
    const lookups = { teams, stadiums };
    switch (reportType) {
      case 'Team registrations': return teamsReport(compTeams, districts);
      case 'Total players per team': return playersReport(compTeams);
      case 'Coach information': return coachesReport(compCoaches, teams);
      case 'Fixtures': return fixturesReport(reportType, compFixtures, lookups);
      case 'Match results': return fixturesReport(reportType, compFixtures.filter((f) => f.status === 'Played'), lookups);
      case 'League standings': return standingsReport(overallStandings);
      case 'Top scorers': return scorersReport(allScorers());
      case 'Yellow cards': return cardsReport('Yellow', compDisc, teams);
      case 'Red cards': return cardsReport('Red', compDisc, teams);
      case 'Stadium utilisation': return stadiumsReport(stadiums, districts, compFixtures);
      case 'Competition statistics': return statisticsReport(compTeams, compFixtures, compDisc);
    }
  };

  const setTeamStatus = (team: Team, status: TeamStatus) =>
    act(() => api('PATCH', `/teams/${team.id}/status`, { status }), `Team ${status.toLowerCase()}`, team.name);

  const handleDownloadRefereeForm = async (fixture?: Fixture) => {
    if (!currentComp) return;
    try {
      const filename = await downloadFourthRefereeDocx({
        competitionName: currentComp.name,
        season: currentComp.season,
        fixture,
        homeTeam: fixture ? getTeam(fixture.homeTeamId) : undefined,
        awayTeam: fixture ? getTeam(fixture.awayTeamId) : undefined,
        stadium: fixture ? getStadium(fixture.stadiumId) : undefined,
        cards: fixture ? compDisc.filter((d) => d.matchId === fixture.id) : [],
        teamLookup: getTeam,
      });
      notify(
        'Word form downloaded',
        `${filename} is ready to open in Microsoft Word or print for the Fourth Referee.`
      );
    } catch {
      notify('Download failed', 'Could not generate the Word document. Please try again.', 'error');
    }
  };

  if (!currentComp) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#DCE3EB] rounded-xl p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-[#FEF3C7] text-[#92400E] mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-display font-bold text-[#0B192C]">
            No Competition Assigned
          </h1>
          <p className="text-xs text-[#475569] leading-relaxed">
            Your League Manager account ({user.email}) has not been assigned to a competition yet. Please contact the System Admin to assign your league access.
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Link href="/" className="px-4 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg">
              Public Website
            </Link>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      role="League Manager"
      icon={Trophy}
      items={NAV_ITEMS}
      section={tab}
      onSection={setTab}
      context={`League Manager / ${currentComp.name}`}
      alerts={[
        { count: pendingTeams.length, text: 'team registration(s) waiting for approval.', urgent: true },
        { count: upcomingCount + scheduledCount, text: 'match(es) still to be played.' },
        { count: postponedCount, text: 'postponed match(es) without a new date.' },
      ]}
      sidebarTop={
        <div className="p-4 border-b border-[#1D395E]">
          <label htmlFor="mgr-comp-select" className="block text-[11px] font-medium text-[#94A3B8] mb-2">
            Assigned Competition
          </label>
          <select
            id="mgr-comp-select"
            value={compId}
            onChange={(e) => selectCompetition(e.target.value)}
            className="w-full px-2.5 py-2 text-xs font-medium bg-[#132844] text-white border border-[#2C4C78] rounded-lg focus:outline-none focus:border-[#198754]"
          >
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.season})
              </option>
            ))}
          </select>
        </div>
      }
    >
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-display font-bold text-[#0B192C]">
                    Competition Quick Actions
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Operational shortcuts for {currentComp.name}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTeam(null);
                      setTeamModalOpen(true);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                  >
                    + Register Team
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFixture(null);
                      setFixtureModalOpen(true);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#132844] rounded-lg whitespace-nowrap"
                  >
                    + Create Fixture
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('results')}
                    className="px-3.5 py-2 text-xs font-medium text-[#0B192C] bg-[#F6F8FA] border border-[#DCE3EB] hover:bg-[#EDF2F7] rounded-lg whitespace-nowrap"
                  >
                    Record Result
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnn(null);
                      setAnnModalOpen(true);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-[#0B192C] bg-[#F6F8FA] border border-[#DCE3EB] hover:bg-[#EDF2F7] rounded-lg whitespace-nowrap"
                  >
                    Publish Announcement
                  </button>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                <StatCard
                  label="Registered Teams"
                  value={compTeams.length}
                  detail={`${pendingTeams.length} awaiting review`}
                  onClick={() => setTab('teams')}
                />
                <StatCard
                  label="Total Registered Players"
                  value={totalPlayersCount}
                  detail="Sum of team squad counts"
                  accent="green"
                />
                <StatCard
                  label="Participating Coaches"
                  value={compCoaches.length}
                  detail="Admin directory only"
                  onClick={() => setTab('coaches')}
                />
                <StatCard
                  label="Scheduled Matches"
                  value={scheduledCount}
                  onClick={() => {
                    setFixtureStatusFilter('Scheduled');
                    setTab('fixtures');
                  }}
                />
                <StatCard
                  label="Played Matches"
                  value={playedCount}
                  accent="green"
                  onClick={() => {
                    setResultStatusFilter('Played');
                    setTab('results');
                  }}
                />
                <StatCard
                  label="Upcoming Matches"
                  value={upcomingCount}
                  onClick={() => {
                    setFixtureStatusFilter('Upcoming');
                    setTab('fixtures');
                  }}
                />
                <StatCard
                  label="Postponed Matches"
                  value={postponedCount}
                  accent={postponedCount ? 'amber' : 'default'}
                  onClick={() => {
                    setFixtureStatusFilter('Postponed');
                    setTab('fixtures');
                  }}
                />
                <StatCard
                  label="Yellow Cards"
                  value={yellowCount}
                  accent="amber"
                  onClick={() => setTab('disciplinary')}
                />
                <StatCard
                  label="Red Cards"
                  value={redCount}
                  accent="red"
                  onClick={() => setTab('disciplinary')}
                />
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                {/* Pending Team Approvals */}
                <div className="lg:col-span-6 bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#DCE3EB] flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Team Registrations Awaiting Review
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('teams')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      All teams
                    </button>
                  </div>
                  <div className="divide-y divide-[#EDF2F7]">
                    {pendingTeams.length > 0 ? (
                      pendingTeams.map((t) => (
                        <div
                          key={t.id}
                          className="p-4 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <TeamCrest
                              team={t}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0B192C] truncate">
                                {t.name}
                              </p>
                              <p className="text-xs text-[#475569] truncate">
                                {getDistrict(t.districtId)?.name} · {t.totalPlayers}{' '}
                                players · Coach: {t.headCoachName}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setTeamStatus(t, 'Approved')}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatusConfirm({ team: t, nextStatus: 'Rejected' })}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FCA5A5]/60 rounded"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="p-6 text-xs text-[#475569]">
                        All submitted team registrations have been reviewed.
                      </p>
                    )}
                  </div>
                </div>

                {/* Match Statistics Chart */}
                <div className="lg:col-span-6 bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Club Goals & Points Distribution
                    </h2>
                    <span className="text-xs text-[#5B6B80]">Top 6 clubs</span>
                  </div>
                  <BarChart
                    data={overallStandings.slice(0, 6).map((r) => ({
                      label: r.team.name,
                      value: r.points,
                      secondaryValue: r.gf,
                    }))}
                    primaryLabel="League Points"
                    secondaryLabel="Goals Scored"
                  />
                </div>
              </div>

              {/* Upcoming Matches & Recent Results */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#DCE3EB] flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Upcoming Matches
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('fixtures')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      Manage schedule
                    </button>
                  </div>
                  <div className="divide-y divide-[#EDF2F7]">
                    {groupFixturesByDay(
                      compFixtures.filter(isAhead).slice(0, 6),
                      'asc'
                    ).map((group) => (
                      <div key={group.meta.dateStr}>
                        <div className="px-4 py-2 bg-[#F8FAFC] flex items-center justify-between text-[11px] font-semibold text-[#0F5132]">
                          <span>{group.meta.title}</span>
                          <span className="font-mono-num text-[#5B6B80]">
                            {group.meta.subtitle}
                          </span>
                        </div>
                        <div className="divide-y divide-[#EDF2F7]">
                          {group.matches.map((m) => (
                            <div
                              key={m.id}
                              className="p-4 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0B192C] truncate">
                                  {getTeam(m.homeTeamId)?.name} vs{' '}
                                  {getTeam(m.awayTeamId)?.name}
                                </p>
                                <p className="text-[#475569] mt-0.5 truncate">
                                  {m.kickoffTime} · {getStadium(m.stadiumId)?.name}
                                </p>
                              </div>
                              <StatusBadge status={m.status} compact />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#DCE3EB] flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Recent Match Results & Announcements
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('results')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      All results
                    </button>
                  </div>
                  <div className="divide-y divide-[#EDF2F7]">
                    {compFixtures
                      .filter((f) => f.status === 'Played')
                      .slice(-3)
                      .reverse()
                      .map((m) => (
                        <div
                          key={m.id}
                          className="p-4 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-semibold text-[#0B192C] truncate">
                            {getTeam(m.homeTeamId)?.name} vs{' '}
                            {getTeam(m.awayTeamId)?.name}
                          </span>
                          <span className="font-mono-num font-bold text-[#0F5132] shrink-0">
                            {formatScore(m)}
                          </span>
                        </div>
                      ))}
                    {compAnns.slice(0, 2).map((a) => (
                      <div key={a.id} className="p-4 text-xs bg-[#F8FAFC]">
                        <p className="font-semibold text-[#0B192C] truncate">
                          Notice: {a.title}
                        </p>
                        <p className="text-[#5B6B80] mt-0.5">
                          {a.category} · {a.publishedAt}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TEAMS MANAGEMENT */}
          {tab === 'teams' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      aria-label="Search teams and coaches"
                      type="text"
                      value={teamSearch}
                      onChange={(e) => {
                        setTeamSearch(e.target.value);
                        setTeamPage(1);
                      }}
                      placeholder="Search team or head coach..."
                      className="pl-9 pr-3 py-2 text-xs border border-[#DCE3EB] rounded-lg w-56"
                    />
                  </div>
                  <select
                    aria-label="Division"
                    value={teamDivision}
                    onChange={(e) => {
                      setTeamDivision(e.target.value as 'all' | Division);
                      setTeamPage(1);
                    }}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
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
                    value={teamDistrict}
                    onChange={(e) => {
                      setTeamDistrict(e.target.value);
                      setTeamPage(1);
                    }}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Districts</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Registration status"
                    value={teamStatusFilter}
                    onChange={(e) => {
                      setTeamStatusFilter(e.target.value);
                      setTeamPage(1);
                    }}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="Approved">Approved</option>
                    <option value="Pending">Pending</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingTeam(null);
                    setTeamModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                >
                  + Add Team
                </button>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Team</th>
                        <th className="py-3 px-4 text-left font-semibold">Division</th>
                        <th className="py-3 px-4 text-left font-semibold">District</th>
                        <th className="py-3 px-4 text-left font-semibold">Head Coach</th>
                        <th className="py-3 px-4 text-right font-semibold">Total Players</th>
                        <th className="py-3 px-4 text-left font-semibold">Registered</th>
                        <th className="py-3 px-4 text-left font-semibold">Status</th>
                        <th className="py-3 px-4 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {pagedTeams.map((t) => (
                        <tr key={t.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => setViewingTeam(t)}
                              className="flex items-center gap-2.5 text-left hover:underline"
                            >
                              <TeamCrest
                                team={t}
                                size="xs"
                              />
                              <span className="font-semibold text-[#0B192C]">
                                {t.name}
                              </span>
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold bg-[#E8F5EE] text-[#0F5132] border border-[#B7DFC8] whitespace-nowrap">
                              {t.division}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#475569]">
                            {getDistrict(t.districtId)?.name}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <p className="font-medium text-[#0B192C]">
                              {t.headCoachName}
                            </p>
                            <p className="text-[#5B6B80] font-mono-num">
                              {t.headCoachPhone}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <p className="font-mono-num font-bold text-[#0F5132]">
                              {t.totalPlayers}
                            </p>
                            {t.squadNumbers && (
                              <p className="text-[10px] text-[#5B6B80] font-mono-num whitespace-nowrap">
                                {t.squadNumbers.goalkeepers.length} GK · {t.squadNumbers.defenders.length} DEF · {t.squadNumbers.midfielders.length} MID · {t.squadNumbers.attackers.length} ATT
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono-num text-[#475569]">
                            {t.registrationDate}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={t.status} compact />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {t.status !== 'Approved' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setStatusConfirm({
                                      team: t,
                                      nextStatus: 'Approved',
                                    })
                                  }
                                  className="px-2 py-1 text-xs font-semibold text-[#0F5132] bg-[#E8F5EE] hover:bg-[#D1FAE5] rounded"
                                >
                                  Approve
                                </button>
                              )}
                              {t.status !== 'Rejected' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setStatusConfirm({
                                      team: t,
                                      nextStatus: 'Rejected',
                                    })
                                  }
                                  className="px-2 py-1 text-xs font-medium text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] rounded"
                                >
                                  Reject
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTeam(t);
                                  setTeamModalOpen(true);
                                }}
                                className="px-2 py-1 text-xs font-medium text-[#0B192C] border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredTeams.length === 0 && (
                  <div className="p-6">
                    <EmptyState
                      title="No teams found"
                      description="Register a new club or adjust your search filters."
                      actionLabel="Register Team"
                      onAction={() => {
                        setEditingTeam(null);
                        setTeamModalOpen(true);
                      }}
                    />
                  </div>
                )}
                <Pagination
                  page={teamPage}
                  totalPages={totalTeamPages}
                  totalItems={filteredTeams.length}
                  onPageChange={setTeamPage}
                />
              </div>
            </div>
          )}

          {/* COACHES */}
          {tab === 'coaches' && (
            <div className="space-y-4">
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg p-4 text-xs text-[#1E3A8A]">
                <strong>Administrative Directory Only:</strong> Coaches do not have login accounts or a private coach dashboard. Coaches view schedules, standings, and notices on the Public League Website.
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    aria-label="Search coaches"
                    type="text"
                    value={coachSearch}
                    onChange={(e) => setCoachSearch(e.target.value)}
                    placeholder="Search coach name or team..."
                    className="pl-9 pr-3 py-2 text-xs border border-[#DCE3EB] rounded-lg w-64"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCoach(null);
                    setCoachModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
                >
                  + Add Coach Record
                </button>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Full Name</th>
                        <th className="py-3 px-4 text-left font-semibold">Role</th>
                        <th className="py-3 px-4 text-left font-semibold">Assigned Team</th>
                        <th className="py-3 px-4 text-left font-semibold">Phone Number</th>
                        <th className="py-3 px-4 text-left font-semibold">Email</th>
                        <th className="py-3 px-4 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {compCoaches
                        .filter((c) => {
                          const q = coachSearch.trim().toLowerCase();
                          const tName = getTeam(c.teamId)?.name.toLowerCase() || '';
                          return (
                            !q ||
                            c.fullName.toLowerCase().includes(q) ||
                            tName.includes(q)
                          );
                        })
                        .map((c) => (
                          <tr key={c.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4 font-semibold text-[#0B192C]">
                              {c.fullName}
                            </td>
                            <td className="py-3 px-4 text-xs text-[#475569]">{c.role}</td>
                            <td className="py-3 px-4 text-xs font-medium text-[#0F5132]">
                              {getTeam(c.teamId)?.name}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono-num text-[#334155]">
                              {c.phone || '—'}
                            </td>
                            <td className="py-3 px-4 text-xs text-[#5B6B80]">
                              {c.email || '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCoach(c);
                                  setCoachModalOpen(true);
                                }}
                                className="px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                              >
                                Edit
                              </button>
                              {c.role === 'Assistant Coach' && (
                                <button
                                  type="button"
                                  onClick={() => setCoachToRemove(c)}
                                  className="ml-2 text-xs text-[#DC2626] hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* FIXTURES & SCHEDULING */}
          {tab === 'fixtures' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setFixtureViewMode('table')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                        fixtureViewMode === 'table'
                          ? 'bg-white text-[#0B192C] shadow-xs'
                          : 'text-[#475569]'
                      }`}
                    >
                      Table View
                    </button>
                    <button
                      type="button"
                      onClick={() => setFixtureViewMode('calendar')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                        fixtureViewMode === 'calendar'
                          ? 'bg-white text-[#0B192C] shadow-xs'
                          : 'text-[#475569]'
                      }`}
                    >
                      Calendar View
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                    {STATUS_FILTERS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setFixtureStatusFilter(status)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                          fixtureStatusFilter === status
                            ? 'bg-[#0B192C] text-white'
                            : 'text-[#475569] hover:text-[#0B192C]'
                        }`}
                      >
                        {status === 'all' ? 'All' : status}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoGenOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B192C] bg-[#F8FAFC] border border-[#DCE3EB] hover:bg-[#EDF2F7] rounded-lg"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#0F5132]" />
                    Auto-Generate Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFixture(null);
                      setFixtureModalOpen(true);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
                  >
                    + Create Fixture
                  </button>
                </div>
              </div>

              {(() => {
                const visibleFixtures = compFixtures.filter(
                  (f) => fixtureStatusFilter === 'all' || f.status === fixtureStatusFilter
                );
                const groupedFixtures = groupFixturesByDay(visibleFixtures, 'asc');
                if (groupedFixtures.length === 0) {
                  return (
                    <div className="bg-white border border-[#DCE3EB] rounded-lg p-6">
                      <EmptyState
                        title="No matches in this category"
                        description="Switch the match category filter or schedule a new fixture."
                        actionLabel="Show All"
                        onAction={() => setFixtureStatusFilter('all')}
                      />
                    </div>
                  );
                }
                return fixtureViewMode === 'table' ? (
                <div className="space-y-4">
                  {groupedFixtures.map((group) => (
                    <div
                      key={group.meta.dateStr}
                      className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden"
                    >
                      <div className="px-4 py-2.5 bg-[#0B192C] text-white flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold">{group.meta.title}</span>
                          {group.meta.subtitle && (
                            <span className="text-[#A7F3D0] font-mono-num">
                              · {group.meta.subtitle}
                            </span>
                          )}
                        </div>
                        <span className="text-[#CBD5E1] font-mono-num">
                          {group.matches.length}{' '}
                          {group.matches.length === 1 ? 'match' : 'matches'}
                        </span>
                      </div>
                      <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                        <table className="w-full text-sm">
                          <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                            <tr>
                              <th className="py-2.5 px-4 text-left font-semibold">Round</th>
                              <th className="py-2.5 px-4 text-left font-semibold">Matchup</th>
                              <th className="py-2.5 px-4 text-left font-semibold">Stadium</th>
                              <th className="py-2.5 px-4 text-left font-semibold">Kickoff</th>
                              <th className="py-2.5 px-4 text-left font-semibold">Status</th>
                              <th className="py-2.5 px-4 text-right font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EDF2F7]">
                            {group.matches.map((f) => (
                              <tr key={f.id} className="hover:bg-[#F8FAFC]">
                                <td className="py-3 px-4 text-xs text-[#475569]">
                                  {f.round}
                                </td>
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-[#0B192C]">
                                    {getTeam(f.homeTeamId)?.name} vs{' '}
                                    {getTeam(f.awayTeamId)?.name}
                                  </p>
                                  {f.lineup &&
                                    (f.lineup.homeStarters.length > 0 ||
                                      f.lineup.awayStarters.length > 0) && (
                                      <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-semibold text-[#0F5132] bg-[#E8F5EE] border border-[#B7DFC8] px-1.5 py-0.5 rounded">
                                        Lineups Ready
                                      </span>
                                    )}
                                </td>
                                <td className="py-3 px-4 text-xs text-[#475569]">
                                  {getStadium(f.stadiumId)?.name}
                                </td>
                                <td className="py-3 px-4 text-xs font-mono-num text-[#334155]">
                                  {f.kickoffTime}
                                </td>
                                <td className="py-3 px-4">
                                  <StatusBadge status={f.status} compact />
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadRefereeForm(f)}
                                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#0B192C] border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                                      title="Download Fourth Referee Word Form (.docx)"
                                    >
                                      <FileText className="w-3 h-3" />
                                      Word
                                    </button>
                                    {f.status !== 'Played' && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingFixture(f);
                                            setFixtureModalOpen(true);
                                          }}
                                          className="px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                                        >
                                          Edit / Lineup
                                        </button>
                                        <button
                                          type="button"
                                          disabled={!isAhead(f)}
                                          onClick={() => setResultFixture(f)}
                                          className="disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-1 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded"
                                        >
                                          Enter Result
                                        </button>
                                      </>
                                    )}
                                    {f.status === 'Played' && (
                                      <span className="font-mono-num text-xs font-bold text-[#0F5132]">
                                        {formatScore(f)}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupedFixtures.map((group) => (
                    <div
                      key={group.meta.dateStr}
                      className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden"
                    >
                      <div className="px-4 py-2.5 bg-[#0B192C] text-white flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-display font-bold">{group.meta.title}</span>
                          {group.meta.subtitle && (
                            <p className="text-[10px] text-[#A7F3D0] font-mono-num">
                              {group.meta.subtitle}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0">
                          {group.matches.length}{' '}
                          {group.matches.length === 1 ? 'match' : 'matches'}
                        </span>
                      </div>
                      <div className="divide-y divide-[#EDF2F7]">
                        {group.matches.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            disabled={m.status === 'Played'}
                            onClick={() => {
                              setEditingFixture(m);
                              setFixtureModalOpen(true);
                            }}
                            className="block w-full text-left p-3.5 space-y-1.5 text-xs enabled:hover:bg-[#F8FAFC]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono-num font-bold text-[#0F5132]">
                                {m.kickoffTime}
                              </span>
                              <StatusBadge status={m.status} compact />
                            </div>
                            <p className="font-semibold text-[#0B192C]">
                              {getTeam(m.homeTeamId)?.name} vs{' '}
                              {getTeam(m.awayTeamId)?.name}
                            </p>
                            <p className="text-[#5B6B80]">
                              {getStadium(m.stadiumId)?.name}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              );
              })()}
            </div>
          )}

          {/* MATCHES & RESULTS */}
          {tab === 'results' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#475569]">
                  Confirming a final match score updates public match results, top scorers, and league standings immediately.
                </p>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                  {STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setResultStatusFilter(status)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                        resultStatusFilter === status
                          ? 'bg-[#0B192C] text-white'
                          : 'text-[#475569] hover:text-[#0B192C]'
                      }`}
                    >
                      {status === 'all' ? 'All' : status}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleDownloadRefereeForm()}
                    className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-[#F8FAFC] hover:bg-[#EDF2F7] border border-[#DCE3EB] rounded-md"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0F5132]" />
                    4th Referee Form (.docx)
                  </button>
                </div>
              </div>
              {(() => {
                const filteredResults = compFixtures.filter(
                  (f) => resultStatusFilter === 'all' || f.status === resultStatusFilter
                );
                const grouped = groupFixturesByDay(filteredResults, 'asc');
                if (grouped.length === 0) {
                  return (
                    <div className="bg-white border border-[#DCE3EB] rounded-lg p-6">
                      <EmptyState
                        title="No matches in this category"
                        description="Select another match status category to view fixtures and results."
                        actionLabel="Show All"
                        onAction={() => setResultStatusFilter('all')}
                      />
                    </div>
                  );
                }
                return grouped.map((group) => (
                <div key={group.meta.dateStr} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#DCE3EB] pb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-display font-bold text-[#0B192C]">
                        {group.meta.title}
                      </h2>
                      {group.meta.subtitle && (
                        <span className="text-xs font-mono-num text-[#5B6B80]">
                          ({group.meta.subtitle})
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#475569] font-mono-num">
                      {group.matches.length}{' '}
                      {group.matches.length === 1 ? 'match' : 'matches'}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {group.matches.map((f) => {
                      const home = getTeam(f.homeTeamId);
                      const away = getTeam(f.awayTeamId);
                      const matchCards = compDisc
                        .filter((d) => d.matchId === f.id)
                        .sort((a, b) => a.minute - b.minute);
                      const homeGoals = f.goalScorers
                        .filter((g) => g.teamId === f.homeTeamId)
                        .sort((a, b) => a.minute - b.minute);
                      const awayGoals = f.goalScorers
                        .filter((g) => g.teamId === f.awayTeamId)
                        .sort((a, b) => a.minute - b.minute);
                      const homeCards = matchCards.filter((d) => d.teamId === f.homeTeamId);
                      const awayCards = matchCards.filter((d) => d.teamId === f.awayTeamId);
                      const hasEvents =
                        homeGoals.length > 0 ||
                        awayGoals.length > 0 ||
                        homeCards.length > 0 ||
                        awayCards.length > 0;

                      return (
                        <div
                          key={f.id}
                          className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between text-xs text-[#475569]">
                            <span>
                              {f.round} · {group.meta.title} · {f.kickoffTime}
                            </span>
                            <StatusBadge status={f.status} compact />
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-display font-bold text-sm text-[#0B192C]">
                              {home?.name}
                            </span>
                            <span className="font-mono-num text-base font-bold px-3 py-1 rounded bg-[#F6F8FA] border border-[#DCE3EB]">
                              {f.status === 'Played'
                                ? formatScore(f)
                                : 'vs'}
                            </span>
                            <span className="font-display font-bold text-sm text-[#0B192C] text-right">
                              {away?.name}
                            </span>
                          </div>

                          {hasEvents && (
                            <div className="pt-2.5 border-t border-[#EDF2F7] grid grid-cols-2 gap-3 text-xs">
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
                                  <p
                                    key={c.id}
                                    className="flex items-center gap-1.5 text-[#334155]"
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
                          )}

                          {f.manOfTheMatch && (
                            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#FEF9C3]/60 border border-[#FDE68A] text-xs">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#92400E]">
                                <Award className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                                Man of the Match
                              </span>
                              <span className="font-semibold text-[#0B192C] text-right">
                                {f.manOfTheMatch.playerName}
                                {f.manOfTheMatch.jerseyNumber
                                  ? ` #${f.manOfTheMatch.jerseyNumber}`
                                  : ''}
                                <span className="font-normal text-[#92400E]">
                                  {' '}
                                  · {getTeam(f.manOfTheMatch.teamId)?.name}
                                </span>
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EDF2F7] text-xs">
                            <span className="text-[#5B6B80]">
                              {getStadium(f.stadiumId)?.name}
                              {f.referee ? ` · Ref: ${f.referee}` : ''}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDownloadRefereeForm(f)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-[#0B192C] bg-[#F8FAFC] hover:bg-[#EDF2F7] border border-[#DCE3EB] rounded"
                                title="Download pre-filled Fourth Referee Word Form (.docx)"
                              >
                                <FileText className="w-3.5 h-3.5 text-[#0F5132]" />
                                Word Form
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDefaultDiscMatchId(f.id);
                                  setDiscModalOpen(true);
                                }}
                                className="px-2.5 py-1.5 font-medium text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#FDE68A] rounded"
                              >
                                + Card
                              </button>
                              <button
                                type="button"
                                disabled={f.status === 'Postponed' || f.status === 'Cancelled'}
                                onClick={() => setResultFixture(f)}
                                className="disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded"
                              >
                                {f.status === 'Played' ? 'Edit Result' : 'Record Result'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ));
              })()}
            </div>
          )}

          {/* TOP GOAL SCORERS */}
          {tab === 'scorers' && (() => {
            const totalCompetitionGoals = topScorers.reduce((sum, s) => sum + s.goals, 0);
            const goldenBoot = topScorers[0] || null;
            const filteredScorers = topScorers.filter((s) => {
              if (scorerTeamFilter !== 'all' && s.teamId !== scorerTeamFilter) return false;
              const q = scorerSearch.trim().toLowerCase();
              if (
                q &&
                !s.playerName.toLowerCase().includes(q) &&
                !s.teamName.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });

            return (
              <div className="space-y-6">
                <div className="grid sm:grid-cols-3 gap-4">
                  <StatCard
                    label="Golden Boot Leader"
                    value={goldenBoot ? goldenBoot.playerName : '—'}
                    detail={
                      goldenBoot
                        ? `${goldenBoot.goals} goal${goldenBoot.goals === 1 ? '' : 's'} · ${goldenBoot.teamName}`
                        : 'No goals recorded yet'
                    }
                    accent="green"
                  />
                  <StatCard
                    label="Total Goals Scored"
                    value={totalCompetitionGoals}
                    detail={`Across ${playedCount} played match(es)`}
                  />
                  <StatCard
                    label="Goal Scorers Listed"
                    value={topScorers.length}
                    detail="Updated automatically from results"
                  />
                </div>

                <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        aria-label="Search scorers"
                        type="text"
                        value={scorerSearch}
                        onChange={(e) => setScorerSearch(e.target.value)}
                        placeholder="Search player or team..."
                        className="pl-9 pr-3 py-2 text-xs border border-[#DCE3EB] rounded-lg w-56"
                      />
                    </div>
                    <select
                      aria-label="Division"
                      value={scorerDivision}
                      onChange={(e) => setScorerDivision(e.target.value as 'all' | Division)}
                      className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                    >
                      <option value="all">All Divisions</option>
                      {DIVISIONS.map((div) => (
                        <option key={div} value={div}>
                          {div}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Team"
                      value={scorerTeamFilter}
                      onChange={(e) => setScorerTeamFilter(e.target.value)}
                      className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                    >
                      <option value="all">All Teams</option>
                      {compTeams
                        .filter((t) => scorerDivision === 'all' || t.division === scorerDivision)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('results')}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
                  >
                    Record Match Goals
                  </button>
                </div>

                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  {filteredScorers.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        title="No goal scorers found"
                        description="Record goal scorers inside Matches & Results to populate the leaderboard."
                        actionLabel="Go to Matches & Results"
                        onAction={() => setTab('results')}
                      />
                    </div>
                  ) : (
                    <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                      <table className="w-full text-sm">
                        <thead className="bg-[#0B192C] text-white text-xs">
                          <tr>
                            <th className="py-3 px-4 text-left font-semibold">Rank</th>
                            <th className="py-3 px-4 text-left font-semibold">Player</th>
                            <th className="py-3 px-4 text-left font-semibold">Team</th>
                            <th className="py-3 px-4 text-right font-semibold">Matches Scored</th>
                            <th className="py-3 px-4 text-right font-semibold">Total Goals</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDF2F7]">
                          {filteredScorers.map((s) => {
                            const rank = topScorers.findIndex(
                              (item) =>
                                item.playerName === s.playerName && item.teamId === s.teamId
                            ) + 1;
                            return (
                              <tr key={`${s.playerName}-${s.teamId}`} className="hover:bg-[#F8FAFC]">
                                <td className="py-3 px-4 font-mono-num font-bold text-[#0B192C]">
                                  {rank === 1 ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs">
                                      #1
                                    </span>
                                  ) : (
                                    `#${rank}`
                                  )}
                                </td>
                                <td className="py-3 px-4 font-semibold text-[#0B192C]">
                                  {s.playerName}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <TeamCrest
                                      team={s.team}
                                      size="xs"
                                    />
                                    <span className="text-xs font-medium text-[#334155]">
                                      {s.teamName}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num text-[#475569]">
                                  {s.matchesScored}
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F5132] text-base">
                                  {s.goals}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* DISCIPLINARY RECORDS */}
          {tab === 'disciplinary' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <StatCard label="Total Yellow Cards" value={yellowCount} accent="amber" />
                <StatCard label="Total Red Cards" value={redCount} accent="red" />
                <StatCard
                  label="Automatic Ban Threshold"
                  value={`${rules?.yellowCardThreshold ?? 3} Yellows`}
                  detail={`${rules?.directRedBanMatches ?? 2}-match direct red ban`}
                />
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      aria-label="Search players"
                      type="text"
                      value={discSearch}
                      onChange={(e) => setDiscSearch(e.target.value)}
                      placeholder="Filter by player name..."
                      className="pl-9 pr-3 py-2 text-xs border border-[#DCE3EB] rounded-lg w-56"
                    />
                  </div>
                  <select
                    aria-label="Team"
                    value={discTeamFilter}
                    onChange={(e) => setDiscTeamFilter(e.target.value)}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Teams</option>
                    {compTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setDiscModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
                >
                  + Log Card Incident
                </button>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Player Name</th>
                        <th className="py-3 px-4 text-left font-semibold">Team</th>
                        <th className="py-3 px-4 text-left font-semibold">Card</th>
                        <th className="py-3 px-4 text-right font-semibold">Minute</th>
                        <th className="py-3 px-4 text-left font-semibold">Reason</th>
                        <th className="py-3 px-4 text-left font-semibold">Date</th>
                        <th className="py-3 px-4 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {compDisc
                        .filter((d) => {
                          if (discTeamFilter !== 'all' && d.teamId !== discTeamFilter)
                            return false;
                          const q = discSearch.trim().toLowerCase();
                          if (q && !d.playerName.toLowerCase().includes(q)) return false;
                          return true;
                        })
                        .map((d) => (
                          <tr key={d.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4 font-semibold text-[#0B192C]">
                              {d.playerName}
                              {d.jerseyNumber ? ` (#${d.jerseyNumber})` : ''}
                            </td>
                            <td className="py-3 px-4 text-xs text-[#475569]">
                              {getTeam(d.teamId)?.name}
                            </td>
                            <td className="py-3 px-4">
                              <StatusBadge status={d.cardType} compact />
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num">
                              {d.minute}&apos;
                            </td>
                            <td className="py-3 px-4 text-xs text-[#475569]">
                              {d.reason || '—'}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono-num text-[#475569]">
                              {d.date}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setCardToRemove(d)}
                                className="text-xs text-[#DC2626] hover:underline"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {compDisc.length === 0 && (
                <EmptyState title="No cards recorded" description="Yellow and red cards you record appear here and on the public website." />
              )}

              <div className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-display font-bold text-[#0B192C]">Suspended Players</h2>
                <p className="text-xs text-[#475569]">
                  Worked out from the cards and the policy below. A ban counts down each time the team plays.
                </p>
                {suspensions.length === 0 ? (
                  <p className="text-xs text-[#0F5132] font-medium">Nobody is suspended.</p>
                ) : (
                  <ul className="divide-y divide-[#EDF2F7]">
                    {suspensions.map((p) => (
                      <li key={`${p.teamId}-${p.playerName}`} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <span>
                          <strong className="text-[#0B192C]">{p.playerName}</strong> · {getTeam(p.teamId)?.name}
                          <span className="block text-[#5B6B80]">{p.reason}</span>
                        </span>
                        <span className="font-semibold text-[#991B1B] whitespace-nowrap">
                          {p.matchesRemaining} {p.matchesRemaining === 1 ? 'match' : 'matches'} left
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {rules && <SuspensionRulesForm key={rules.competitionId} rules={rules} />}
            </div>
          )}

          {/* LEAGUE STANDINGS */}
          {tab === 'standings' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 text-xs text-[#475569] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {groupNames(compTeams).length > 0 && (
                    <select
                      aria-label="Group"
                      value={standingsGroup}
                      onChange={(e) => setStandingsGroup(e.target.value)}
                      className="px-3 py-1.5 border border-[#DCE3EB] rounded-md bg-[#F6F8FA] font-semibold text-[#334155]"
                    >
                      <option value="all">All Groups</option>
                      {groupNames(compTeams).map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  )}
                  <span className="font-semibold text-[#0B192C] mr-1">Division:</span>
                  {(['all', ...DIVISIONS] as const).map((div) => (
                    <button
                      key={div}
                      type="button"
                      onClick={() => setStandingsDivision(div)}
                      className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                        standingsDivision === div
                          ? 'bg-[#0F5132] text-white'
                          : 'bg-[#F6F8FA] text-[#334155] border border-[#DCE3EB] hover:bg-[#EDF2F7]'
                      }`}
                    >
                      {div === 'all' ? 'All Divisions' : div}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setTab('results')}
                  className="font-semibold text-[#0F5132] hover:underline"
                >
                  Record match result
                </button>
              </div>
              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead className="bg-[#0B192C] text-white text-xs">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Pos</th>
                        <th className="py-3 px-4 text-left font-semibold">Team</th>
                        <th className="py-3 px-3 text-right font-semibold">P</th>
                        <th className="py-3 px-3 text-right font-semibold">W</th>
                        <th className="py-3 px-3 text-right font-semibold">D</th>
                        <th className="py-3 px-3 text-right font-semibold">L</th>
                        <th className="py-3 px-3 text-right font-semibold">GF</th>
                        <th className="py-3 px-3 text-right font-semibold">GA</th>
                        <th className="py-3 px-3 text-right font-semibold">GD</th>
                        <th className="py-3 px-4 text-right font-semibold">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {standings.map((r) => (
                        <tr key={r.team.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 font-mono-num font-bold">
                            {r.position}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <TeamCrest
                                team={r.team}
                                size="xs"
                              />
                              <span className="font-semibold text-[#0B192C]">
                                {r.team.name}
                              </span>
                              {standingsDivision === 'all' && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E8F5EE] text-[#0F5132] border border-[#B7DFC8] whitespace-nowrap">
                                  {r.team.division}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num">{r.played}</td>
                          <td className="py-3 px-3 text-right font-mono-num">{r.won}</td>
                          <td className="py-3 px-3 text-right font-mono-num">{r.drawn}</td>
                          <td className="py-3 px-3 text-right font-mono-num">{r.lost}</td>
                          <td className="py-3 px-3 text-right font-mono-num">{r.gf}</td>
                          <td className="py-3 px-3 text-right font-mono-num">{r.ga}</td>
                          <td className="py-3 px-3 text-right font-mono-num">
                            {r.gd > 0 ? `+${r.gd}` : r.gd}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F5132]">
                            {r.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STADIUMS (READ ONLY) */}
          {tab === 'stadiums' && (
            <div className="space-y-4">
              <p className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg p-4 text-xs text-[#1E3A8A]">
                Stadiums are managed by the System Admin. Use this list to plan your matches.
              </p>
              {stadiums.length === 0 && (
                <EmptyState title="No stadiums yet" description="The System Admin has not registered a stadium." />
              )}
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {stadiums.map((s) => (
                  <div key={s.id} className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-display font-bold text-[#0B192C]">{s.name}</h2>
                      <StatusBadge status={s.status} compact />
                    </div>
                    <p className="text-[#475569]">{[getDistrict(s.districtId)?.name, s.location].filter(Boolean).join(' · ')}</p>
                    <p className="text-[#475569]">
                      {s.capacity.toLocaleString('en-US')} seats · {s.surface} · {s.floodlights ? 'Floodlights' : 'No floodlights'}
                    </p>
                    <p className="font-medium text-[#0F5132]">
                      {compFixtures.filter((f) => f.stadiumId === s.id && isAhead(f)).length} of your matches still to be played here
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ANNOUNCEMENTS */}
          {tab === 'announcements' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex items-center justify-between gap-3">
                <p className="text-xs text-[#475569]">
                  All published announcements appear on the Public League Website for clubs, coaches, and supporters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnn(null);
                    setAnnModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                >
                  + New Announcement
                </button>
              </div>

              {compAnns.length === 0 && (
                <EmptyState title="No announcements yet" description="Write the first notice for this competition." />
              )}
              <div className="space-y-3">
                {compAnns.map((ann) => (
                  <div
                    key={ann.id}
                    className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-[#475569]">
                        <span className="font-semibold text-[#0F5132]">
                          {ann.category}
                        </span>
                        <span>·</span>
                        <span className="font-mono-num">{ann.publishedAt || 'Not published'}</span>
                      </div>
                      <StatusBadge status={ann.status} compact />
                    </div>
                    <h3 className="text-base font-display font-bold text-[#0B192C]">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-[#334155] leading-relaxed whitespace-pre-line">
                      {ann.content}
                    </p>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnn(ann);
                          setAnnModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F8FAFC]"
                      >
                        Edit
                      </button>
                      {ann.status === 'Draft' && (
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              () =>
                                api('PUT', `/announcements/${ann.id}`, {
                                  competitionId: compId, title: ann.title, category: ann.category, content: ann.content, status: 'Published',
                                }),
                              'Announcement published',
                              ann.title
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded"
                        >
                          Publish Now
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORTS */}
          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
                  Report:
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value as ReportType)}
                    className="px-3 py-2 border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    {REPORTS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadRefereeForm()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B192C] bg-[#F8FAFC] hover:bg-[#EDF2F7] border border-[#DCE3EB] rounded-lg"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0F5132]" />
                    4th Referee Form (.docx)
                  </button>
                  <ExportButtons report={report()} scope={`${currentComp.name} ${currentComp.season}`} />
                </div>
              </div>
              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <h2 className="px-4 py-3.5 text-base font-display font-bold text-[#0B192C]">
                  {reportType}: {currentComp.name}
                </h2>
                <ReportTable report={report()} />
              </div>
            </div>
          )}

      {/* Forms */}
      {teamModalOpen && (
        <TeamFormModal onClose={() => setTeamModalOpen(false)} editingTeam={editingTeam} competition={currentComp} />
      )}

      <Modal
        open={Boolean(viewingTeam)}
        onClose={() => setViewingTeam(null)}
        title={viewingTeam?.name || 'Team Profile'}
        subtitle="Team summary and registered squad by position"
        maxWidth="max-w-xl"
      >
        {viewingTeam && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <TeamCrest
                team={viewingTeam}
                size="md"
              />
              <div>
                <p className="font-display font-bold text-[#0B192C]">
                  {viewingTeam.name}
                </p>
                <StatusBadge status={viewingTeam.status} compact />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#DCE3EB] text-xs">
              <div>
                <p className="text-[#5B6B80]">Division</p>
                <p className="font-semibold text-[#0F5132]">{viewingTeam.division}</p>
              </div>
              <div>
                <p className="text-[#5B6B80]">District</p>
                <p className="font-semibold">{getDistrict(viewingTeam.districtId)?.name}</p>
              </div>
              <div>
                <p className="text-[#5B6B80]">Total Registered Players</p>
                <p className="font-mono-num font-bold text-[#0F5132]">
                  {viewingTeam.totalPlayers} Players
                </p>
              </div>
              <div>
                <p className="text-[#5B6B80]">Head Coach</p>
                <p className="font-semibold">{viewingTeam.headCoachName}</p>
              </div>
              <div>
                <p className="text-[#5B6B80]">Coach Phone</p>
                <p className="font-mono-num">{viewingTeam.headCoachPhone}</p>
              </div>
            </div>

            {viewingTeam.squadNumbers && (
              <div className="pt-3 border-t border-[#DCE3EB] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-display font-bold text-[#0B192C]">
                    Squad by Position
                  </h4>
                  <span className="text-[11px] font-mono-num text-[#0F5132] font-bold">
                    Total: {viewingTeam.totalPlayers}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    {
                      label: 'Goalkeepers',
                      nums: viewingTeam.squadNumbers.goalkeepers,
                      style: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
                    },
                    {
                      label: 'Defenders',
                      nums: viewingTeam.squadNumbers.defenders,
                      style: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]',
                    },
                    {
                      label: 'Midfielders',
                      nums: viewingTeam.squadNumbers.midfielders,
                      style: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
                    },
                    {
                      label: 'Attackers',
                      nums: viewingTeam.squadNumbers.attackers,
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
                          {group.nums.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {group.nums.length > 0 ? (
                          group.nums.map((num) => (
                            <span
                              key={`${group.label}-${num}`}
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${group.style}`}
                            >
                              {formatSquadEntry(num)}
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
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(statusConfirm)}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() => (statusConfirm ? setTeamStatus(statusConfirm.team, statusConfirm.nextStatus) : undefined)}
        title={
          statusConfirm?.nextStatus === 'Approved'
            ? 'Approve Team Registration'
            : 'Reject Team Registration'
        }
        description={
          statusConfirm
            ? `Update ${statusConfirm.team.name} status to ${statusConfirm.nextStatus}?`
            : ''
        }
        confirmLabel={statusConfirm?.nextStatus === 'Approved' ? 'Approve Team' : 'Reject Team'}
        tone={statusConfirm?.nextStatus === 'Approved' ? 'green' : 'red'}
      />

      <ConfirmDialog
        open={Boolean(coachToRemove)}
        onClose={() => setCoachToRemove(null)}
        onConfirm={() =>
          coachToRemove
            ? act(() => api('DELETE', `/coaches/${coachToRemove.id}`), 'Coach record removed', coachToRemove.fullName)
            : undefined
        }
        title="Remove Coach Record"
        description={`Remove ${coachToRemove?.fullName ?? ''} from ${getTeam(coachToRemove?.teamId ?? '')?.name ?? 'the team'}? This cannot be undone.`}
        confirmLabel="Remove"
        tone="red"
      />
      <ConfirmDialog
        open={Boolean(cardToRemove)}
        onClose={() => setCardToRemove(null)}
        onConfirm={() =>
          cardToRemove ? act(() => api('DELETE', `/cards/${cardToRemove.id}`), 'Card removed', cardToRemove.playerName) : undefined
        }
        title="Remove Card"
        description={`Remove the ${cardToRemove?.cardType.toLowerCase() ?? ''} card of ${cardToRemove?.playerName ?? ''}? A suspension based on it ends too.`}
        confirmLabel="Remove Card"
        tone="red"
      />

      {coachModalOpen && (
        <CoachFormModal onClose={() => setCoachModalOpen(false)} editingCoach={editingCoach} competitionId={compId} />
      )}
      {fixtureModalOpen && (
        <FixtureScheduleModal onClose={() => setFixtureModalOpen(false)} editingFixture={editingFixture} competition={currentComp} />
      )}
      {autoGenOpen && <AutoGenerateFixturesModal onClose={() => setAutoGenOpen(false)} competition={currentComp} />}
      {resultFixture && <MatchResultModal onClose={() => setResultFixture(null)} fixture={resultFixture} />}
      {discModalOpen && (
        <DisciplinaryFormModal
          onClose={() => {
            setDiscModalOpen(false);
            setDefaultDiscMatchId(undefined);
          }}
          competitionId={compId}
          defaultMatchId={defaultDiscMatchId}
        />
      )}
      {annModalOpen && <AnnouncementFormModal onClose={() => setAnnModalOpen(false)} editing={editingAnn} competitionId={compId} />}
    </DashboardShell>
  );
};

const SuspensionRulesForm: React.FC<{ rules: SuspensionRules }> = ({ rules }) => {
  const { act } = useLeague();
  const [draft, setDraft] = useState(rules);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    await act(() => api('PUT', `/suspension-rules/${rules.competitionId}`, draft), 'Suspension policy saved');
    setPending(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-4">
      <h2 className="text-sm font-display font-bold text-[#0B192C]">Suspension Policy for This Competition</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <NumberField
          label="Yellow Cards Before a Ban" min={2} max={10} value={draft.yellowCardThreshold}
          onChange={(yellowCardThreshold) => setDraft({ ...draft, yellowCardThreshold })}
        />
        <NumberField
          label="Yellow Card Ban (Matches)" min={1} max={5} value={draft.yellowAccumulationBanMatches}
          onChange={(yellowAccumulationBanMatches) => setDraft({ ...draft, yellowAccumulationBanMatches })}
        />
        <NumberField
          label="Red Card Ban (Matches)" min={1} max={10} value={draft.directRedBanMatches}
          onChange={(directRedBanMatches) => setDraft({ ...draft, directRedBanMatches })}
        />
      </div>
      <TextAreaField label="Committee Policy Notes" rows={2} maxLength={1000} value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? 'Saving…' : 'Save Suspension Policy'}
      </button>
    </form>
  );
};
