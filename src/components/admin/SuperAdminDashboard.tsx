'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  FileText,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { BarChart } from '@/components/shared/BarChart';
import { DashboardShell, useSection, type NavItem } from '@/components/shared/DashboardShell';
import { CheckField, NumberField, primaryButton, TextField } from '@/components/shared/form';
import { ExportButtons, ReportTable } from '@/components/shared/ReportView';
import { ConfirmDialog, EmptyState, Modal, Pagination, StatCard, StatusBadge, TeamCrest } from '@/components/shared/ui';
import { useLeague } from '@/context/LeagueContext';
import { activityReport, competitionsReport, fixturesReport, stadiumsReport, teamsReport } from '@/domain/reports';
import { api } from '@/lib/api';
import type {
  AccountStatus, Competition, District, LeagueManager, MatchStatus, Stadium, SystemSettings,
} from '@/types/league';
import { CompetitionFormModal, DistrictFormModal, ManagerFormModal, StadiumFormModal } from './AdminModals';

type AdminTab =
  | 'overview'
  | 'managers'
  | 'competitions'
  | 'districts'
  | 'stadiums'
  | 'reports'
  | 'roles'
  | 'logs'
  | 'settings';

const ADMIN_NAV: NavItem<AdminTab>[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'managers', label: 'League Managers', icon: Users },
  { id: 'competitions', label: 'Competitions', icon: Trophy },
  { id: 'districts', label: 'Districts', icon: MapPin },
  { id: 'stadiums', label: 'Stadiums', icon: Building2 },
  { id: 'reports', label: 'System Reports', icon: FileText },
  { id: 'roles', label: 'User & Role Management', icon: ShieldCheck },
  { id: 'logs', label: 'Activity Logs', icon: Activity },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

const MATCH_STATUSES: MatchStatus[] = ['Scheduled', 'Upcoming', 'Live', 'Played', 'Postponed', 'Cancelled'];
const REPORTS = ['Matches', 'Competition summary', 'Team registrations', 'Stadium utilisation'] as const;
type ReportType = (typeof REPORTS)[number];

type ManagerAction = { manager: LeagueManager; kind: AccountStatus | 'reset' };
const MANAGER_ACTIONS: Record<ManagerAction['kind'], { title: string; label: string; done: string; describe: (m: LeagueManager) => string }> = {
  Active: {
    title: 'Activate Account', label: 'Activate', done: 'Account activated',
    describe: (m) => `${m.fullName} can sign in again and manage the assigned competitions.`,
  },
  Suspended: {
    title: 'Suspend Account', label: 'Suspend', done: 'Account suspended',
    describe: (m) => `${m.fullName} loses access at once, until you activate the account again.`,
  },
  Inactive: {
    title: 'Deactivate Account', label: 'Deactivate', done: 'Account deactivated',
    describe: (m) => `${m.fullName} loses access at once. Use this for people who no longer manage a competition.`,
  },
  reset: {
    title: 'Send Password Reset', label: 'Send Email', done: 'Password reset email sent',
    describe: (m) => `Send a link to ${m.email} for choosing a new password?`,
  },
};

export const SuperAdminDashboard: React.FC = () => {
  const {
    districts, stadiums, stadiumContacts, competitions, managers, admins, teams, fixtures, activityLogs, settings, act,
  } = useLeague();

  const [tab, setTab] = useSection(ADMIN_NAV);
  const [stadiumSubTab, setStadiumSubTab] = useState<'venues' | 'contacts'>('venues');

  // Filters
  const [managerSearch, setManagerSearch] = useState('');
  const [managerStatusFilter, setManagerStatusFilter] = useState<'all' | AccountStatus>('all');
  const [managerDistrictFilter, setManagerDistrictFilter] = useState('all');
  const [managerPage, setManagerPage] = useState(1);

  const [logSearch, setLogSearch] = useState('');
  const [logCategory, setLogCategory] = useState('all');
  const [logPage, setLogPage] = useState(1);

  const [reportType, setReportType] = useState<ReportType>('Matches');
  const [reportComp, setReportComp] = useState('all');
  const [reportDistrict, setReportDistrict] = useState('all');
  const [reportStatus, setReportStatus] = useState('all');
  const [reportDate, setReportDate] = useState('');

  // Modals
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<LeagueManager | null>(null);

  const [stadiumModalOpen, setStadiumModalOpen] = useState(false);
  const [editingStadium, setEditingStadium] = useState<Stadium | null>(null);

  const [compModalOpen, setCompModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [viewingComp, setViewingComp] = useState<Competition | null>(null);

  const [districtModalOpen, setDistrictModalOpen] = useState(false);
  const [editingDistrict, setEditingDistrict] = useState<District | null>(null);

  const [managerAction, setManagerAction] = useState<ManagerAction | null>(null);

  const playedMatches = fixtures.filter((f) => f.status === 'Played').length;
  const upcomingMatches = fixtures.filter((f) => f.status === 'Upcoming').length;
  const scheduledMatches = fixtures.filter((f) => f.status === 'Scheduled').length;

  const getDistrictName = (id: string) =>
    districts.find((d) => d.id === id)?.name || '—';

  const filteredManagers = useMemo(
    () =>
      managers.filter((m) => {
        if (managerStatusFilter !== 'all' && m.status !== managerStatusFilter) return false;
        if (
          managerDistrictFilter !== 'all' &&
          !m.assignedDistrictIds.includes(managerDistrictFilter)
        )
          return false;
        const q = managerSearch.trim().toLowerCase();
        if (
          q &&
          !m.fullName.toLowerCase().includes(q) &&
          !m.email.toLowerCase().includes(q)
        )
          return false;
        return true;
      }),
    [managers, managerSearch, managerStatusFilter, managerDistrictFilter]
  );

  const managerPageSize = 6;
  const pagedManagers = filteredManagers.slice(
    (managerPage - 1) * managerPageSize,
    managerPage * managerPageSize
  );

  const filteredLogs = useMemo(
    () =>
      activityLogs.filter((l) => {
        if (logCategory !== 'all' && l.category !== logCategory) return false;
        const q = logSearch.trim().toLowerCase();
        if (
          q &&
          !l.actor.toLowerCase().includes(q) &&
          !l.action.toLowerCase().includes(q) &&
          !l.affectedRecord.toLowerCase().includes(q)
        )
          return false;
        return true;
      }),
    [activityLogs, logCategory, logSearch]
  );

  const logPageSize = 8;
  const pagedLogs = filteredLogs.slice(
    (logPage - 1) * logPageSize,
    logPage * logPageSize
  );

  const filteredReportFixtures = useMemo(
    () =>
      fixtures.filter((f) => {
        if (reportComp !== 'all' && f.competitionId !== reportComp) return false;
        if (reportStatus !== 'all' && f.status !== reportStatus) return false;
        if (reportDate && f.date !== reportDate) return false;
        if (reportDistrict !== 'all') {
          const std = stadiums.find((s) => s.id === f.stadiumId);
          if (std?.districtId !== reportDistrict) return false;
        }
        return true;
      }),
    [fixtures, reportComp, reportStatus, reportDate, reportDistrict, stadiums]
  );

  const report = () => {
    const inScope = teams.filter(
      (t) => (reportComp === 'all' || t.competitionId === reportComp) && (reportDistrict === 'all' || t.districtId === reportDistrict)
    );
    switch (reportType) {
      case 'Matches':
        return fixturesReport(reportType, filteredReportFixtures, { teams, stadiums, competitions });
      case 'Competition summary':
        return competitionsReport(competitions.filter((c) => reportComp === 'all' || c.id === reportComp), teams, fixtures);
      case 'Team registrations':
        return teamsReport(inScope, districts);
      case 'Stadium utilisation':
        return stadiumsReport(
          stadiums.filter((s) => reportDistrict === 'all' || s.districtId === reportDistrict),
          districts,
          filteredReportFixtures
        );
    }
  };
  const reportScope = competitions.find((c) => c.id === reportComp)?.name ?? 'All competitions';

  return (
    <DashboardShell
      role="System Admin"
      icon={ShieldCheck}
      items={ADMIN_NAV}
      section={tab}
      onSection={setTab}
      context={`System Admin / ${settings.currentSeason}`}
      alerts={[
        { count: stadiums.filter((s) => s.status === 'Maintenance').length, text: 'stadium(s) under maintenance.' },
        { count: teams.filter((t) => t.status === 'Pending').length, text: 'team registration(s) waiting for a League Manager.' },
        {
          count: competitions.filter((c) => c.status !== 'Completed' && c.managerIds.length === 0).length,
          text: 'open competition(s) without a League Manager.',
          urgent: true,
        },
      ]}
    >
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard
                  label="Total Competitions"
                  value={competitions.length}
                  detail={`${competitions.filter((c) => c.status === 'Active').length} active`}
                  accent="green"
                  onClick={() => setTab('competitions')}
                />
                <StatCard
                  label="Total Districts"
                  value={districts.length}
                  onClick={() => setTab('districts')}
                />
                <StatCard
                  label="Registered Teams"
                  value={teams.length}
                  detail={`${teams.filter((t) => t.status === 'Approved').length} approved`}
                />
                <StatCard
                  label="Total Stadiums"
                  value={stadiums.length}
                  detail={`${stadiums.filter((s) => s.status === 'Operational').length} operational`}
                  onClick={() => setTab('stadiums')}
                />
                <StatCard
                  label="League Managers"
                  value={managers.length}
                  detail={`${managers.filter((m) => m.status === 'Active').length} active accounts`}
                  onClick={() => setTab('managers')}
                />
                <StatCard
                  label="Scheduled Matches"
                  value={scheduledMatches}
                />
                <StatCard
                  label="Played Matches"
                  value={playedMatches}
                  accent="green"
                />
                <StatCard
                  label="Upcoming Matches"
                  value={upcomingMatches}
                />
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-4">
                  <h2 className="text-sm font-display font-bold text-[#0B192C]">
                    Competition Activity Across Districts
                  </h2>
                  <BarChart
                    data={districts.map((d) => ({
                      label: d.name,
                      value: teams.filter((t) => t.districtId === d.id).length,
                      secondaryValue: fixtures.filter((f) => {
                        const s = stadiums.find((st) => st.id === f.stadiumId);
                        return s?.districtId === d.id;
                      }).length,
                    }))}
                    primaryLabel="Registered Teams"
                    secondaryLabel="Hosted Matches"
                  />
                </div>

                <div className="lg:col-span-6 bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#DCE3EB] flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Recent System Activity & Audit Events
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('logs')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      View all logs
                    </button>
                  </div>
                  <div className="divide-y divide-[#EDF2F7]">
                    {activityLogs.length === 0 && <p className="p-5 text-xs text-[#475569]">Nothing has been recorded yet.</p>}
                    {activityLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0B192C]">
                            {log.actor}
                          </span>
                          <span className="font-mono-num text-[#5B6B80]">
                            {log.timestamp}
                          </span>
                        </div>
                        <p className="text-[#475569]">
                          {log.action}: <strong className="text-[#0B192C]">{log.affectedRecord}</strong>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#DCE3EB]">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Recently Registered Teams Across Platform
                    </h2>
                  </div>
                  <div className="divide-y divide-[#EDF2F7]">
                    {teams.length === 0 && <p className="p-5 text-xs text-[#475569]">No teams are registered yet.</p>}
                    {[...teams].sort((a, b) => b.registrationDate.localeCompare(a.registrationDate)).slice(0, 5).map((t) => (
                      <div
                        key={t.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TeamCrest
                            team={t}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B192C] truncate">
                              {t.name}
                            </p>
                            <p className="text-[#5B6B80] truncate">
                              {getDistrictName(t.districtId)} · {t.totalPlayers} players
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={t.status} compact />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#DCE3EB] flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-[#0B192C]">
                      Competition Summaries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('competitions')}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="divide-y divide-[#EDF2F7]">
                    {competitions.map((c) => (
                      <div
                        key={c.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0B192C] truncate">
                            {c.name}
                          </p>
                          <p className="text-[#5B6B80]">
                            {c.format} · {c.districtIds.length} districts ·{' '}
                            {teams.filter((t) => t.competitionId === c.id).length} teams
                          </p>
                        </div>
                        <StatusBadge status={c.status} compact />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* LEAGUE MANAGERS */}
          {tab === 'managers' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      aria-label="Search League Managers"
                      value={managerSearch}
                      onChange={(e) => {
                        setManagerSearch(e.target.value);
                        setManagerPage(1);
                      }}
                      placeholder="Search name or email..."
                      className="pl-9 pr-3 py-2 text-xs border border-[#DCE3EB] rounded-lg w-56"
                    />
                  </div>
                  <select
                    aria-label="District"
                    value={managerDistrictFilter}
                    onChange={(e) => {
                      setManagerDistrictFilter(e.target.value);
                      setManagerPage(1);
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
                    aria-label="Account status"
                    value={managerStatusFilter}
                    onChange={(e) => {
                      setManagerStatusFilter(e.target.value as 'all' | AccountStatus);
                      setManagerPage(1);
                    }}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingManager(null);
                    setManagerModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                >
                  + Register League Manager
                </button>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Full Name</th>
                        <th className="py-3 px-4 text-left font-semibold">Username / Email</th>
                        <th className="py-3 px-4 text-left font-semibold">Assigned Competition</th>
                        <th className="py-3 px-4 text-left font-semibold">Assigned District</th>
                        <th className="py-3 px-4 text-left font-semibold">Status</th>
                        <th className="py-3 px-4 text-left font-semibold">Registered</th>
                        <th className="py-3 px-4 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {pagedManagers.map((m) => (
                        <tr key={m.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#0B192C]">{m.fullName}</p>
                            <p className="text-xs text-[#5B6B80] font-mono-num">{m.phone}</p>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <p className="font-mono-num text-[#0B192C]">{m.email}</p>
                            {m.lastPasswordReset && (
                              <p className="text-[11px] text-[#0F5132] mt-0.5">
                                Reset sent {m.lastPasswordReset}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#334155]">
                            {m.assignedCompetitionIds
                              .map(
                                (cid) =>
                                  competitions.find((c) => c.id === cid)?.name || ''
                              )
                              .filter(Boolean)
                              .join(' · ') || 'Unassigned'}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#334155]">
                            {m.assignedDistrictIds
                              .map((id) => getDistrictName(id))
                              .join(', ') || 'None'}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={m.status} compact />
                          </td>
                          <td className="py-3 px-4 text-xs font-mono-num text-[#475569]">
                            {m.joinedDate}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingManager(m);
                                  setManagerModalOpen(true);
                                }}
                                className="px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                              >
                                Edit / Assign
                              </button>
                              <button
                                type="button"
                                onClick={() => setManagerAction({ manager: m, kind: 'reset' })}
                                title="Initiate Password Reset"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                              >
                                <KeyRound className="w-3 h-3 text-[#0F5132]" />
                                Reset PW
                              </button>
                              <select
                                aria-label={`Set status for ${m.fullName}`}
                                value={m.status}
                                onChange={(e) =>
                                  setManagerAction({ manager: m, kind: e.target.value as AccountStatus })
                                }
                                className="px-2 py-1 text-xs border border-[#DCE3EB] rounded bg-white"
                              >
                                <option value="Active">Active</option>
                                <option value="Suspended">Suspended</option>
                                <option value="Inactive">Inactive</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredManagers.length === 0 && (
                  <p className="p-6 text-xs text-[#475569]">
                    {managers.length ? 'No League Manager matches these filters.' : 'No League Managers yet. Register the first one.'}
                  </p>
                )}
                <Pagination
                  page={managerPage}
                  totalPages={Math.max(1, Math.ceil(filteredManagers.length / managerPageSize))}
                  totalItems={filteredManagers.length}
                  onPageChange={setManagerPage}
                />
              </div>
            </div>
          )}

          {/* STADIUMS (ADMIN-ONLY) */}
          {tab === 'stadiums' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setStadiumSubTab('venues')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                      stadiumSubTab === 'venues'
                        ? 'bg-white text-[#0B192C] shadow-xs'
                        : 'text-[#475569]'
                    }`}
                  >
                    Stadiums ({stadiums.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStadiumSubTab('contacts')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                      stadiumSubTab === 'contacts'
                        ? 'bg-white text-[#0B192C] shadow-xs'
                        : 'text-[#475569]'
                    }`}
                  >
                    Stadium Contacts ({stadiumContacts.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingStadium(null);
                    setStadiumModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                >
                  + Register Stadium
                </button>
              </div>

              {stadiums.length === 0 ? (
                <EmptyState title="No stadiums yet" description="Matches can be scheduled once a stadium is registered." />
              ) : stadiumSubTab === 'venues' ? (
                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                        <tr>
                          <th className="py-3 px-4 text-left font-semibold">Stadium</th>
                          <th className="py-3 px-4 text-left font-semibold">District</th>
                          <th className="py-3 px-4 text-right font-semibold">Capacity</th>
                          <th className="py-3 px-4 text-left font-semibold">Administrator</th>
                          <th className="py-3 px-4 text-right font-semibold">Matches</th>
                          <th className="py-3 px-4 text-left font-semibold">Status</th>
                          <th className="py-3 px-4 text-right font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2F7]">
                        {stadiums.map((s) => {
                          const admin = stadiumContacts.find((c) => c.stadiumId === s.id);
                          const usage = fixtures.filter((f) => f.stadiumId === s.id).length;
                          return (
                            <tr key={s.id} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#0B192C]">{s.name}</p>
                                <p className="text-xs text-[#5B6B80]">
                                  {[s.location, s.surface].filter(Boolean).join(' · ')}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-xs text-[#475569]">
                                {getDistrictName(s.districtId)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num">
                                {s.capacity.toLocaleString('en-US')}
                              </td>
                              <td className="py-3 px-4 text-xs">
                                <p className="font-medium text-[#0B192C]">
                                  {admin?.fullName || 'Unassigned'}
                                </p>
                                <p className="text-[#5B6B80]">{admin?.email}</p>
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num font-bold text-[#0F5132]">
                                {usage}
                              </td>
                              <td className="py-3 px-4">
                                <StatusBadge status={s.status} compact />
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStadium(s);
                                    setStadiumModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                        <tr>
                          <th className="py-3 px-4 text-left font-semibold">Administrator</th>
                          <th className="py-3 px-4 text-left font-semibold">Assigned Stadium</th>
                          <th className="py-3 px-4 text-left font-semibold">Status</th>
                          <th className="py-3 px-4 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2F7]">
                        {stadiumContacts.map((sa) => {
                          const std = stadiums.find((s) => s.id === sa.stadiumId);
                          return (
                            <tr key={sa.stadiumId} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#0B192C]">{sa.fullName}</p>
                                <p className="text-xs text-[#5B6B80]">
                                  {[sa.email, sa.phone].filter(Boolean).join(' · ')}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-xs font-medium text-[#0F5132]">
                                {std?.name || '—'}
                              </td>
                              <td className="py-3 px-4">
                                <StatusBadge status={sa.status} compact />
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStadium(std ?? null);
                                    setStadiumModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COMPETITIONS */}
          {tab === 'competitions' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#475569]">
                  Create and configure regional football competitions, assign districts, and designate League Managers.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingComp(null);
                    setCompModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                >
                  + New Competition
                </button>
              </div>

              {competitions.length === 0 && (
                <EmptyState title="No competitions yet" description="Create a competition, then assign a League Manager to run it." />
              )}
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {competitions.map((c) => {
                  const compTeamCount = teams.filter(
                    (t) => t.competitionId === c.id
                  ).length;
                  const compMatchCount = fixtures.filter(
                    (f) => f.competitionId === c.id
                  ).length;
                  return (
                    <div
                      key={c.id}
                      className="bg-white border border-[#DCE3EB] rounded-lg p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#0F5132]">
                            {c.format} · Season {c.season}
                          </span>
                          <StatusBadge status={c.status} compact />
                        </div>
                        <h3 className="text-base font-display font-bold text-[#0B192C]">
                          {c.name}
                        </h3>
                        <p className="text-xs text-[#475569] line-clamp-2">
                          {c.description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-[#EDF2F7]">
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <p className="text-[#5B6B80]">Districts</p>
                            <p className="font-mono-num font-bold">
                              {c.districtIds.length}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#5B6B80]">Teams</p>
                            <p className="font-mono-num font-bold">{compTeamCount}</p>
                          </div>
                          <div>
                            <p className="text-[#5B6B80]">Matches</p>
                            <p className="font-mono-num font-bold">{compMatchCount}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingComp(c)}
                            className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#132844] rounded"
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingComp(c);
                              setCompModalOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F8FAFC]"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* DISTRICTS */}
          {tab === 'districts' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#475569]">
                  Manage administrative football districts across the HargeisaScore network.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDistrict(null);
                    setDistrictModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
                >
                  + Add District
                </button>
              </div>
              {districts.length === 0 && (
                <EmptyState title="No districts yet" description="Teams and stadiums belong to a district, so add these first." />
              )}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {districts.map((d) => (
                  <div
                    key={d.id}
                    className="bg-white border border-[#DCE3EB] rounded-lg p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-xs font-bold text-[#0F5132]">
                        {d.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDistrict(d);
                          setDistrictModalOpen(true);
                        }}
                        className="text-xs text-[#475569] hover:text-[#0B192C]"
                      >
                        Edit
                      </button>
                    </div>
                    <div>
                      <h3 className="text-base font-display font-bold text-[#0B192C]">
                        {d.name}
                      </h3>
                      <p className="text-xs text-[#5B6B80]">{d.region}</p>
                    </div>
                    <div className="pt-3 border-t border-[#EDF2F7] flex justify-between text-xs text-[#475569] font-mono-num">
                      <span>
                        {stadiums.filter((s) => s.districtId === d.id).length} stadiums
                      </span>
                      <span>
                        {teams.filter((t) => t.districtId === d.id).length} teams
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SYSTEM REPORTS */}
          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Report"
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value as ReportType)}
                    className="px-3 py-2 text-xs font-semibold border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    {REPORTS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Competition"
                    value={reportComp}
                    onChange={(e) => setReportComp(e.target.value)}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Competitions</option>
                    {competitions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="District"
                    value={reportDistrict}
                    onChange={(e) => setReportDistrict(e.target.value)}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Districts</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  {(reportType === 'Matches' || reportType === 'Stadium utilisation') && (
                    <>
                      <select
                        aria-label="Match status"
                        value={reportStatus}
                        onChange={(e) => setReportStatus(e.target.value)}
                        className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                      >
                        <option value="all">All Match Statuses</option>
                        {MATCH_STATUSES.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                      <input
                        type="date"
                        aria-label="Match date"
                        value={reportDate}
                        onChange={(e) => setReportDate(e.target.value)}
                        className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                      />
                    </>
                  )}
                </div>

                <ExportButtons report={report()} scope={reportScope} />
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <h2 className="px-4 py-3.5 text-base font-display font-bold text-[#0B192C]">
                  {reportType}: {reportScope}
                </h2>
                <ReportTable report={report()} />
              </div>
            </div>
          )}

          {/* ACTIVITY LOGS */}
          {tab === 'logs' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5B6B80] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      aria-label="Search the activity log"
                      value={logSearch}
                      onChange={(e) => {
                        setLogSearch(e.target.value);
                        setLogPage(1);
                      }}
                      placeholder="Search actor, action, or record..."
                      className="pl-9 pr-3 py-2 text-xs border border-[#DCE3EB] rounded-lg w-64"
                    />
                  </div>
                  <select
                    aria-label="Event category"
                    value={logCategory}
                    onChange={(e) => {
                      setLogCategory(e.target.value);
                      setLogPage(1);
                    }}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Event Categories</option>
                    <option value="Manager">Manager</option>
                    <option value="Stadium">Stadium</option>
                    <option value="Competition">Competition</option>
                    <option value="Team">Team</option>
                    <option value="Fixture">Fixture</option>
                    <option value="Result">Result</option>
                    <option value="Discipline">Discipline</option>
                    <option value="Announcement">Announcement</option>
                    <option value="System">System</option>
                  </select>
                </div>

                <ExportButtons report={activityReport(filteredLogs)} scope="System" />
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Timestamp</th>
                        <th className="py-3 px-4 text-left font-semibold">Actor</th>
                        <th className="py-3 px-4 text-left font-semibold">Action</th>
                        <th className="py-3 px-4 text-left font-semibold">Affected Record</th>
                        <th className="py-3 px-4 text-left font-semibold">Category</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {pagedLogs.map((l) => (
                        <tr key={l.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 text-xs font-mono-num text-[#5B6B80]">
                            {l.timestamp}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <p className="font-semibold text-[#0B192C]">{l.actor}</p>
                            <p className="text-[#5B6B80]">{l.actorRole}</p>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#334155]">{l.action}</td>
                          <td className="py-3 px-4 text-xs font-medium text-[#0B192C]">
                            {l.affectedRecord}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#0F5132] font-medium">
                            {l.category}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredLogs.length === 0 && <p className="p-6 text-xs text-[#475569]">No activity matches these filters.</p>}
                <Pagination
                  page={logPage}
                  totalPages={Math.max(1, Math.ceil(filteredLogs.length / logPageSize))}
                  totalItems={filteredLogs.length}
                  onPageChange={setLogPage}
                />
              </div>
            </div>
          )}

          {/* USER & ROLE MANAGEMENT */}
          {tab === 'roles' && (
            <div className="space-y-4">
            <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#DCE3EB] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-display font-bold text-[#0B192C]">People Who Can Sign In</h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    League Managers are registered and changed under League Managers. System Admins are added on the server.
                  </p>
                </div>
                <button type="button" onClick={() => setTab('managers')} className="text-xs font-semibold text-[#0F5132] hover:underline">
                  Manage League Managers
                </button>
              </div>
              <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-[#475569]">
                    <tr>
                      {['Name', 'Email', 'Role', 'Status', 'Registered'].map((heading) => (
                        <th key={heading} className="py-3 px-4 text-left font-semibold">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F7]">
                    {[
                      ...admins.map((a) => ({ ...a, role: 'System Admin' })),
                      ...managers.map((m) => ({ ...m, role: 'League Manager' })),
                    ].map((person) => (
                      <tr key={person.id}>
                        <td className="py-3 px-4 font-semibold text-[#0B192C]">{person.fullName}</td>
                        <td className="py-3 px-4 font-mono-num">{person.email}</td>
                        <td className="py-3 px-4">{person.role}</td>
                        <td className="py-3 px-4"><StatusBadge status={person.status} compact /></td>
                        <td className="py-3 px-4 font-mono-num text-[#475569]">{person.joinedDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#DCE3EB]">
                <h2 className="text-sm font-display font-bold text-[#0B192C]">
                  Platform Role & Access Policy Matrix
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Enforcing HargeisaScore access boundaries across all user groups
                </p>
              </div>
              <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold">Role</th>
                      <th className="py-3 px-4 text-left font-semibold">Sign-In Access</th>
                      <th className="py-3 px-4 text-left font-semibold">Primary Scope</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F7] text-xs">
                    <tr>
                      <td className="py-3 px-4 font-semibold text-[#0B192C]">
                        System Admin
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F5132]">
                        Authenticated Dashboard
                      </td>
                      <td className="py-3 px-4 text-[#475569]">
                        Competitions, districts, stadiums and their contacts, League Manager registration & credentials, system settings, and audit logs.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-[#0B192C]">
                        League Manager
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F5132]">
                        Authenticated Dashboard
                      </td>
                      <td className="py-3 px-4 text-[#475569]">
                        Assigned competitions: team approvals (total player count only), coach records, conflict-free fixtures, results, discipline, announcements, reports.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-[#0B192C]">
                        Coaches & Public Visitors
                      </td>
                      <td className="py-3 px-4 font-medium text-[#475569]">
                        No Login / Public Website Only
                      </td>
                      <td className="py-3 px-4 text-[#475569]">
                        View public teams, fixtures, results, standings, statistics, and announcements. No coach dashboard exists.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-[#0B192C]">
                        Players
                      </td>
                      <td className="py-3 px-4 font-medium text-[#991B1B]">
                        No Accounts / Not Registered Individually
                      </td>
                      <td className="py-3 px-4 text-[#475569]">
                        Recorded at team level via total player count; names entered manually only for goals and disciplinary cards.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            </div>
          )}

          {/* SYSTEM SETTINGS */}
          {tab === 'settings' && <SettingsForm key={JSON.stringify(settings)} settings={settings} />}

      {/* Forms */}
      {managerModalOpen && <ManagerFormModal onClose={() => setManagerModalOpen(false)} editing={editingManager} />}
      {stadiumModalOpen && (
        <StadiumFormModal
          onClose={() => setStadiumModalOpen(false)}
          editing={editingStadium}
          contact={stadiumContacts.find((c) => c.stadiumId === editingStadium?.id) ?? null}
        />
      )}
      {compModalOpen && <CompetitionFormModal onClose={() => setCompModalOpen(false)} editing={editingComp} />}
      {districtModalOpen && <DistrictFormModal onClose={() => setDistrictModalOpen(false)} editing={editingDistrict} />}

      {managerAction && (
        <ConfirmDialog
          open
          onClose={() => setManagerAction(null)}
          onConfirm={() => {
            const { manager, kind } = managerAction;
            return act(
              () =>
                kind === 'reset'
                  ? api('POST', `/admin/managers/${manager.id}/password-reset`)
                  : api('PATCH', `/admin/managers/${manager.id}/status`, { status: kind }),
              MANAGER_ACTIONS[kind].done,
              manager.fullName
            );
          }}
          title={MANAGER_ACTIONS[managerAction.kind].title}
          description={MANAGER_ACTIONS[managerAction.kind].describe(managerAction.manager)}
          confirmLabel={MANAGER_ACTIONS[managerAction.kind].label}
          tone={managerAction.kind === 'Suspended' || managerAction.kind === 'Inactive' ? 'red' : 'green'}
        />
      )}

      <Modal
        open={Boolean(viewingComp)}
        onClose={() => setViewingComp(null)}
        title={viewingComp?.name || 'Competition Detail'}
        subtitle={
          viewingComp
            ? `HargeisaScore ${viewingComp.season} · ${viewingComp.format}`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        {viewingComp && (
          <div className="space-y-4 text-xs">
            <p className="text-sm text-[#334155]">{viewingComp.description}</p>
            <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#DCE3EB]">
              <div>
                <p className="font-semibold text-[#0B192C] mb-1.5">
                  Assigned Districts
                </p>
                <p className="text-[#475569]">
                  {viewingComp.districtIds.map(getDistrictName).join(', ') || 'None'}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0B192C] mb-1.5">
                  Assigned League Managers
                </p>
                <p className="text-[#475569]">
                  {viewingComp.managerIds
                    .map((mid) => managers.find((m) => m.id === mid)?.fullName)
                    .filter(Boolean)
                    .join(', ') || 'Nobody yet'}
                </p>
              </div>
            </div>
            <div className="pt-3 border-t border-[#DCE3EB]">
              <p className="font-semibold text-[#0B192C] mb-2">
                Participating Teams (
                {teams.filter((t) => t.competitionId === viewingComp.id).length})
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {teams
                  .filter((t) => t.competitionId === viewingComp.id)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-2.5 bg-[#F6F8FA] rounded-lg"
                    >
                      <span className="font-medium text-[#0B192C]">{t.name}</span>
                      <StatusBadge status={t.status} compact />
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
};

const SettingsForm: React.FC<{ settings: SystemSettings }> = ({ settings }) => {
  const { act } = useLeague();
  const [draft, setDraft] = useState(settings);
  const [pending, setPending] = useState(false);
  const set = <K extends keyof SystemSettings>(key: K) => (value: SystemSettings[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    await act(() => api('PUT', '/admin/settings', draft), 'System settings saved');
    setPending(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#DCE3EB] rounded-lg p-6 space-y-5 max-w-3xl">
      <div>
        <h2 className="text-base font-display font-bold text-[#0B192C]">Platform Governance Settings</h2>
        <p className="text-xs text-[#475569] mt-0.5">These rules apply to every competition.</p>
      </div>
      <TextField label="Current Season" required maxLength={20} value={draft.currentSeason} onChange={set('currentSeason')} className="max-w-xs" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <NumberField label="Match Duration (Min)" min={20} max={240} value={draft.matchDurationMinutes} onChange={set('matchDurationMinutes')} />
        <NumberField label="Conflict Buffer (Min)" min={0} max={240} value={draft.minBufferMinutes} onChange={set('minBufferMinutes')} />
        <NumberField label="Min Players / Team" min={1} max={100} value={draft.minPlayersPerTeam} onChange={set('minPlayersPerTeam')} />
        <NumberField label="Max Players / Team" min={1} max={100} value={draft.maxPlayersPerTeam} onChange={set('maxPlayersPerTeam')} />
      </div>
      <div className="space-y-2 pt-3 border-t border-[#EDF2F7]">
        <CheckField label="Public website is open (when off, visitors see a notice)" checked={draft.publicPortalEnabled} onChange={set('publicPortalEnabled')} />
        <CheckField
          label="Publish an announcement by default when a match is rescheduled or postponed"
          checked={draft.autoPublishFixtureChanges} onChange={set('autoPublishFixtureChanges')}
        />
      </div>
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? 'Saving…' : 'Save System Settings'}
      </button>
    </form>
  );
};
