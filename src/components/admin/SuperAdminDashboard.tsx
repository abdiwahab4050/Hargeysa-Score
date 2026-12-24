import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  FileSpreadsheet,
  FileText,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useRclms } from '../../context/RclmsContext';
import {
  AccountStatus,
  Competition,
  District,
  LeagueManager,
  Stadium,
  StadiumAdmin,
} from '../../types/rclms';
import {
  BarChartSvg,
  Modal,
  Pagination,
  StatCard,
  StatusBadge,
  TeamCrest,
} from '../shared/RclmsPrimitives';
import {
  CompetitionFormModal,
  DistrictFormModal,
  ManagerFormModal,
  StadiumFormModal,
} from './AdminModals';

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

const ADMIN_NAV: { id: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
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

export const SuperAdminDashboard: React.FC = () => {
  const {
    setExperience,
    logout,
    districts,
    stadiums,
    stadiumAdmins,
    competitions,
    managers,
    teams,
    fixtures,
    activityLogs,
    settings,
    setManagerStatus,
    initiateManagerPasswordReset,
    setStadiumAdminStatus,
    updateSettings,
    notify,
  } = useRclms();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [stadiumSubTab, setStadiumSubTab] = useState<'venues' | 'accounts'>('venues');

  // Filters
  const [managerSearch, setManagerSearch] = useState('');
  const [managerStatusFilter, setManagerStatusFilter] = useState<'all' | AccountStatus>('all');
  const [managerDistrictFilter, setManagerDistrictFilter] = useState('all');
  const [managerPage, setManagerPage] = useState(1);

  const [logSearch, setLogSearch] = useState('');
  const [logCategory, setLogCategory] = useState('all');
  const [logPage, setLogPage] = useState(1);

  const [reportComp, setReportComp] = useState('all');
  const [reportDistrict, setReportDistrict] = useState('all');
  const [reportStatus, setReportStatus] = useState('all');
  const [reportDate, setReportDate] = useState('');

  // Modals
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<LeagueManager | null>(null);

  const [stadiumModalOpen, setStadiumModalOpen] = useState(false);
  const [editingStadium, setEditingStadium] = useState<Stadium | null>(null);
  const [editingStadiumAdmin, setEditingStadiumAdmin] =
    useState<StadiumAdmin | null>(null);

  const [compModalOpen, setCompModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [viewingComp, setViewingComp] = useState<Competition | null>(null);

  const [districtModalOpen, setDistrictModalOpen] = useState(false);
  const [editingDistrict, setEditingDistrict] = useState<District | null>(null);

  // System settings state
  const [draftSettings, setDraftSettings] = useState(settings);

  const playedMatches = fixtures.filter((f) => f.status === 'Played').length;
  const upcomingMatches = fixtures.filter((f) => f.status === 'Upcoming').length;
  const scheduledMatches = fixtures.filter((f) => f.status === 'Scheduled').length;

  const getDistrictName = (id: string) =>
    districts.find((d) => d.id === id)?.name || '—';

  const exportCsv = (filename: string, rows: string[][]) => {
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify('Report exported', `${filename} downloaded.`);
  };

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

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] text-[#0B192C]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#07111E]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Super Admin Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#07111E] text-white flex flex-col border-r border-[#1D395E] transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1D395E]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-[#0F5132] border border-[#198754] inline-flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </span>
            <div>
              <p className="font-display font-bold text-sm leading-none">HargeisaScore</p>
              <p className="text-[11px] text-[#94A3B8] mt-1">System Admin</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#CBD5E1]"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F5132] text-white'
                    : 'text-[#CBD5E1] hover:bg-[#132844] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1D395E]">
          <button
            type="button"
            onClick={() => setExperience('public')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#132844] hover:bg-[#1D395E] text-xs font-medium text-[#A7F3D0]"
          >
            <Globe className="w-3.5 h-3.5" />
            View Public Website
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#DCE3EB] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#DCE3EB]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#64748B] truncate">
                System Admin / {settings.currentSeason}
              </p>
              <h1 className="text-base font-display font-bold text-[#0B192C] truncate">
                {ADMIN_NAV.find((n) => n.id === tab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="p-2 rounded-lg border border-[#DCE3EB] text-[#334155] hover:bg-[#F8FAFC] relative"
                aria-label="Platform alerts"
              >
                <Bell className="w-4 h-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#DCE3EB] rounded-lg shadow-lg p-3 z-30 space-y-2 text-xs">
                  <p className="font-semibold text-[#0B192C]">
                    Platform Governance Alerts
                  </p>
                  <p className="text-[#475569]">
                    {stadiums.filter((s) => s.status === 'Maintenance').length} stadium(s) currently flagged under Maintenance.
                  </p>
                  <p className="text-[#475569]">
                    {teams.filter((t) => t.status === 'Pending').length} club registrations awaiting manager review.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0B192C] text-white rounded-lg hover:bg-[#132844] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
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
                  <BarChartSvg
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
                    {activityLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0B192C]">
                            {log.actor}
                          </span>
                          <span className="font-mono-num text-[#64748B]">
                            {log.timestamp}
                          </span>
                        </div>
                        <p className="text-[#475569]">
                          {log.action} — <strong className="text-[#0B192C]">{log.affectedRecord}</strong>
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
                    {teams.slice(0, 5).map((t) => (
                      <div
                        key={t.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TeamCrest
                            name={t.name}
                            shortCode={t.shortCode}
                            primary={t.logoPrimary}
                            secondary={t.logoSecondary}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B192C] truncate">
                              {t.name}
                            </p>
                            <p className="text-[#64748B] truncate">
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
                      Stadium & Competition Summaries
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
                          <p className="text-[#64748B]">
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
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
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
                <div className="overflow-x-auto">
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
                            <p className="text-xs text-[#64748B] font-mono-num">{m.phone}</p>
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
                                onClick={() => initiateManagerPasswordReset(m.id)}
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
                                  setManagerStatus(m.id, e.target.value as AccountStatus)
                                }
                                className="px-2 py-1 text-xs border border-[#DCE3EB] rounded bg-white"
                              >
                                <option value="Active">Active</option>
                                <option value="Suspended">Suspend</option>
                                <option value="Inactive">Deactivate</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
                    onClick={() => setStadiumSubTab('accounts')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                      stadiumSubTab === 'accounts'
                        ? 'bg-white text-[#0B192C] shadow-xs'
                        : 'text-[#475569]'
                    }`}
                  >
                    Stadium Admin Accounts ({stadiumAdmins.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingStadium(null);
                    setEditingStadiumAdmin(null);
                    setStadiumModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg whitespace-nowrap"
                >
                  + Register Stadium
                </button>
              </div>

              {stadiumSubTab === 'venues' ? (
                <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                        <tr>
                          <th className="py-3 px-4 text-left font-semibold">Stadium</th>
                          <th className="py-3 px-4 text-left font-semibold">District</th>
                          <th className="py-3 px-4 text-right font-semibold">Capacity</th>
                          <th className="py-3 px-4 text-left font-semibold">Assigned Admin</th>
                          <th className="py-3 px-4 text-right font-semibold">Matches</th>
                          <th className="py-3 px-4 text-left font-semibold">Status</th>
                          <th className="py-3 px-4 text-right font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2F7]">
                        {stadiums.map((s) => {
                          const admin = stadiumAdmins.find((a) => a.id === s.adminId);
                          const usage = fixtures.filter((f) => f.stadiumId === s.id).length;
                          return (
                            <tr key={s.id} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#0B192C]">{s.name}</p>
                                <p className="text-xs text-[#64748B]">
                                  {s.location} · {s.surface}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-xs text-[#475569]">
                                {getDistrictName(s.districtId)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num">
                                {s.capacity.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-xs">
                                <p className="font-medium text-[#0B192C]">
                                  {admin?.fullName || 'Unassigned'}
                                </p>
                                <p className="text-[#64748B]">{admin?.email}</p>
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
                                    setEditingStadiumAdmin(admin || null);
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
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-xs text-[#475569]">
                        <tr>
                          <th className="py-3 px-4 text-left font-semibold">Administrator</th>
                          <th className="py-3 px-4 text-left font-semibold">Assigned Stadium</th>
                          <th className="py-3 px-4 text-left font-semibold">Last Active</th>
                          <th className="py-3 px-4 text-left font-semibold">Status</th>
                          <th className="py-3 px-4 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF2F7]">
                        {stadiumAdmins.map((sa) => {
                          const std = stadiums.find((s) => s.id === sa.stadiumId);
                          return (
                            <tr key={sa.id} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#0B192C]">{sa.fullName}</p>
                                <p className="text-xs text-[#64748B]">
                                  {sa.email} · {sa.phone}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-xs font-medium text-[#0F5132]">
                                {std?.name || '—'}
                              </td>
                              <td className="py-3 px-4 text-xs font-mono-num text-[#475569]">
                                {sa.lastActive}
                              </td>
                              <td className="py-3 px-4">
                                <StatusBadge status={sa.status} compact />
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setStadiumAdminStatus(
                                      sa.id,
                                      sa.status === 'Active' ? 'Suspended' : 'Active'
                                    )
                                  }
                                  className="px-2.5 py-1 text-xs font-medium border border-[#DCE3EB] rounded hover:bg-[#F1F5F9]"
                                >
                                  {sa.status === 'Active' ? 'Suspend' : 'Activate'}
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
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex items-center justify-between gap-3">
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

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                            <p className="text-[#64748B]">Districts</p>
                            <p className="font-mono-num font-bold">
                              {c.districtIds.length}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#64748B]">Teams</p>
                            <p className="font-mono-num font-bold">{compTeamCount}</p>
                          </div>
                          <div>
                            <p className="text-[#64748B]">Matches</p>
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
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex items-center justify-between">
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
                      <p className="text-xs text-[#64748B]">{d.region}</p>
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
                  <select
                    value={reportStatus}
                    onChange={(e) => setReportStatus(e.target.value)}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  >
                    <option value="all">All Match Statuses</option>
                    <option value="Played">Played</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-[#F6F8FA]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv('hargeisascore-system-report.csv', [
                        ['Competition', 'Round', 'Home', 'Away', 'Stadium', 'Date', 'Status'],
                        ...filteredReportFixtures.map((f) => [
                          competitions.find((c) => c.id === f.competitionId)?.name || '',
                          f.round,
                          teams.find((t) => t.id === f.homeTeamId)?.name || '',
                          teams.find((t) => t.id === f.awayTeamId)?.name || '',
                          stadiums.find((s) => s.id === f.stadiumId)?.name || '',
                          f.date,
                          f.status,
                        ]),
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-[#475569]">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold">Competition</th>
                        <th className="py-3 px-4 text-left font-semibold">Matchup</th>
                        <th className="py-3 px-4 text-left font-semibold">Stadium</th>
                        <th className="py-3 px-4 text-left font-semibold">Date</th>
                        <th className="py-3 px-4 text-left font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F7]">
                      {filteredReportFixtures.map((f) => (
                        <tr key={f.id}>
                          <td className="py-2.5 px-4 text-[#475569]">
                            {competitions.find((c) => c.id === f.competitionId)?.name}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-[#0B192C]">
                            {teams.find((t) => t.id === f.homeTeamId)?.name} vs{' '}
                            {teams.find((t) => t.id === f.awayTeamId)?.name}
                          </td>
                          <td className="py-2.5 px-4 text-[#475569]">
                            {stadiums.find((s) => s.id === f.stadiumId)?.name}
                          </td>
                          <td className="py-2.5 px-4 font-mono-num">{f.date}</td>
                          <td className="py-2.5 px-4">
                            <StatusBadge status={f.status} compact />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVITY LOGS */}
          {tab === 'logs' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE3EB] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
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

                <button
                  type="button"
                  onClick={() =>
                    exportCsv('hargeisascore-audit-logs.csv', [
                      ['Timestamp', 'Actor', 'Role', 'Action', 'Affected Record'],
                      ...filteredLogs.map((l) => [
                        l.timestamp,
                        l.actor,
                        l.actorRole,
                        l.action,
                        l.affectedRecord,
                      ]),
                    ])
                  }
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#132844] rounded-lg"
                >
                  Export Audit CSV
                </button>
              </div>

              <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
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
                          <td className="py-3 px-4 text-xs font-mono-num text-[#64748B]">
                            {l.timestamp}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <p className="font-semibold text-[#0B192C]">{l.actor}</p>
                            <p className="text-[#64748B]">{l.actorRole}</p>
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
            <div className="bg-white border border-[#DCE3EB] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#DCE3EB]">
                <h2 className="text-sm font-display font-bold text-[#0B192C]">
                  Platform Role & Access Policy Matrix
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Enforcing HargeisaScore access boundaries across all user groups
                </p>
              </div>
              <div className="overflow-x-auto">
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
                        Competitions, districts, stadiums, stadium accounts, League Manager registration & credentials, system settings, and audit logs.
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
          )}

          {/* SYSTEM SETTINGS */}
          {tab === 'settings' && (
            <div className="bg-white border border-[#DCE3EB] rounded-lg p-6 space-y-5 max-w-3xl">
              <div>
                <h2 className="text-base font-display font-bold text-[#0B192C]">
                  Platform Governance Settings
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Scheduling conflict windows, squad size bounds, and public publishing defaults
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Platform Name
                  </label>
                  <input
                    type="text"
                    value={draftSettings.platformName}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        platformName: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Current Season Label
                  </label>
                  <input
                    type="text"
                    value={draftSettings.currentSeason}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        currentSeason: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Match Duration (Min)
                  </label>
                  <input
                    type="number"
                    value={draftSettings.matchDurationMinutes}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        matchDurationMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Conflict Buffer (Min)
                  </label>
                  <input
                    type="number"
                    value={draftSettings.minBufferMinutes}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        minBufferMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Min Players / Team
                  </label>
                  <input
                    type="number"
                    value={draftSettings.minPlayersPerTeam}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        minPlayersPerTeam: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Max Players / Team
                  </label>
                  <input
                    type="number"
                    value={draftSettings.maxPlayersPerTeam}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        maxPlayersPerTeam: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#EDF2F7]">
                <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftSettings.publicPortalEnabled}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        publicPortalEnabled: e.target.checked,
                      })
                    }
                    className="rounded border-[#DCE3EB] text-[#0F5132]"
                  />
                  Public League Website enabled (open access without login)
                </label>
                <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftSettings.autoPublishFixtureChanges}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        autoPublishFixtureChanges: e.target.checked,
                      })
                    }
                    className="rounded border-[#DCE3EB] text-[#0F5132]"
                  />
                  Default to auto-publishing fixture change announcements on reschedule/postponement
                </label>
              </div>

              <button
                type="button"
                onClick={() => updateSettings(draftSettings)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
              >
                Save System Settings
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <ManagerFormModal
        open={managerModalOpen}
        onClose={() => setManagerModalOpen(false)}
        editing={editingManager}
      />

      <StadiumFormModal
        open={stadiumModalOpen}
        onClose={() => setStadiumModalOpen(false)}
        editingStadium={editingStadium}
        editingAdmin={editingStadiumAdmin}
      />

      <CompetitionFormModal
        open={compModalOpen}
        onClose={() => setCompModalOpen(false)}
        editing={editingComp}
      />

      <DistrictFormModal
        open={districtModalOpen}
        onClose={() => setDistrictModalOpen(false)}
        editing={editingDistrict}
      />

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
                  {viewingComp.districtIds.map(getDistrictName).join(', ')}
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
                    .join(', ')}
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
    </div>
  );
};
