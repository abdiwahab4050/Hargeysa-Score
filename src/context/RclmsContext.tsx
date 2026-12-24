import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_MANAGER_PASSWORDS,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_COACHES,
  INITIAL_COMPETITIONS,
  INITIAL_DISCIPLINARY,
  INITIAL_DISTRICTS,
  INITIAL_FIXTURES,
  INITIAL_MANAGERS,
  INITIAL_SETTINGS,
  INITIAL_STADIUM_ADMINS,
  INITIAL_STADIUMS,
  INITIAL_SUSPENSION_RULES,
  INITIAL_SYSTEM_ADMIN,
  INITIAL_TEAMS,
} from '../data/rclmsData';
import {
  AccountStatus,
  ActivityLog,
  Announcement,
  AuthUser,
  CoachRecord,
  Competition,
  DisciplinaryRecord,
  District,
  ExperienceMode,
  Fixture,
  GoalScorer,
  LeagueManager,
  ManOfTheMatch,
  MatchLineup,
  MatchStatus,
  Stadium,
  StadiumAdmin,
  SuspensionRules,
  SystemSettings,
  Team,
  TeamStatus,
} from '../types/rclms';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface RclmsContextValue {
  experience: ExperienceMode;
  setExperience: (mode: ExperienceMode) => void;
  authUser: AuthUser | null;
  login: (
    email: string,
    password: string
  ) => { ok: boolean; error?: string; role?: 'system_admin' | 'league_manager' };
  logout: () => void;
  activeManagerId: string;
  setActiveManagerId: (id: string) => void;
  activeCompetitionId: string;
  setActiveCompetitionId: (id: string) => void;

  districts: District[];
  stadiums: Stadium[];
  stadiumAdmins: StadiumAdmin[];
  competitions: Competition[];
  managers: LeagueManager[];
  teams: Team[];
  coaches: CoachRecord[];
  fixtures: Fixture[];
  disciplinary: DisciplinaryRecord[];
  suspensionRules: SuspensionRules;
  announcements: Announcement[];
  activityLogs: ActivityLog[];
  settings: SystemSettings;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;

  // League Manager operations
  addTeam: (team: Omit<Team, 'id'>) => void;
  updateTeam: (team: Team) => void;
  setTeamStatus: (teamId: string, status: TeamStatus) => void;

  addCoach: (coach: Omit<CoachRecord, 'id'>) => void;
  updateCoach: (coach: CoachRecord) => void;

  addFixture: (fixture: Omit<Fixture, 'id' | 'updatedAt'>) => void;
  addFixturesBatch: (fixtures: Omit<Fixture, 'id' | 'updatedAt'>[]) => void;
  updateFixtureSchedule: (
    fixtureId: string,
    updates: {
      date: string;
      kickoffTime: string;
      stadiumId: string;
      status: MatchStatus;
      changeReason?: string;
      lineup?: MatchLineup;
    },
    publishAnnouncement?: boolean
  ) => void;
  confirmMatchResult: (
    fixtureId: string,
    payload: {
      homeScore: number;
      awayScore: number;
      goalScorers: GoalScorer[];
      manOfTheMatch?: ManOfTheMatch;
      referee?: string;
      matchNotes?: string;
    }
  ) => void;

  addDisciplinary: (record: Omit<DisciplinaryRecord, 'id'>) => void;
  deleteDisciplinary: (id: string) => void;
  updateSuspensionRules: (rules: SuspensionRules) => void;

  saveAnnouncement: (
    ann: Omit<Announcement, 'id' | 'publishedAt'> & { id?: string }
  ) => void;
  publishAnnouncementById: (id: string) => void;

  // System Admin operations
  saveManager: (
    mgr: Omit<LeagueManager, 'id'> & { id?: string; initialPassword?: string }
  ) => void;
  setManagerStatus: (id: string, status: AccountStatus) => void;
  initiateManagerPasswordReset: (id: string) => void;
  saveStadiumAndAdmin: (payload: {
    stadium: Omit<Stadium, 'id' | 'adminId'> & { id?: string };
    admin: Omit<StadiumAdmin, 'id' | 'stadiumId' | 'lastActive'> & { id?: string };
  }) => void;
  setStadiumAdminStatus: (id: string, status: AccountStatus) => void;
  saveCompetition: (comp: Omit<Competition, 'id'> & { id?: string }) => void;
  saveDistrict: (dist: Omit<District, 'id'> & { id?: string }) => void;
  updateSettings: (settings: SystemSettings) => void;
}

const RclmsContext = createContext<RclmsContextValue | null>(null);

function nowStamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

function hashForMode(mode: ExperienceMode): string {
  if (mode === 'login') return '#/login';
  if (mode === 'system_admin') return '#/admin';
  if (mode === 'league_manager') return '#/manager';
  return '#/';
}

export const RclmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [experience, setExperienceState] = useState<ExperienceMode>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#/login') {
      return 'login';
    }
    return 'public';
  });
  const [activeManagerId, setActiveManagerId] = useState<string>('mgr-1');
  const [activeCompetitionId, setActiveCompetitionIdState] = useState<string>('comp-1');

  const credentialsRef = useRef<Record<string, string>>({
    [INITIAL_SYSTEM_ADMIN.email.toLowerCase()]: INITIAL_SYSTEM_ADMIN.defaultPassword,
    ...Object.fromEntries(
      Object.entries(DEFAULT_MANAGER_PASSWORDS).map(([k, v]) => [k.toLowerCase(), v])
    ),
  });

  const [districts, setDistricts] = useState<District[]>(INITIAL_DISTRICTS);
  const [stadiums, setStadiums] = useState<Stadium[]>(INITIAL_STADIUMS);
  const [stadiumAdmins, setStadiumAdmins] = useState<StadiumAdmin[]>(INITIAL_STADIUM_ADMINS);
  const [competitions, setCompetitions] = useState<Competition[]>(INITIAL_COMPETITIONS);
  const [managers, setManagers] = useState<LeagueManager[]>(INITIAL_MANAGERS);
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [coaches, setCoaches] = useState<CoachRecord[]>(INITIAL_COACHES);
  const [fixtures, setFixtures] = useState<Fixture[]>(INITIAL_FIXTURES);
  const [disciplinary, setDisciplinary] = useState<DisciplinaryRecord[]>(INITIAL_DISCIPLINARY);
  const [suspensionRules, setSuspensionRules] = useState<SuspensionRules>(
    INITIAL_SUSPENSION_RULES
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(INITIAL_ACTIVITY_LOGS);
  const [settings, setSettings] = useState<SystemSettings>(INITIAL_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = (
    title: string,
    detail?: string,
    tone: ToastMessage['tone'] = 'success'
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, detail, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setExperience = (next: ExperienceMode) => {
    if (next === 'system_admin' && authUser?.role !== 'system_admin') {
      setExperienceState('login');
      if (typeof window !== 'undefined') window.location.hash = '#/login';
      notify('Authentication required', 'Sign in with a System Admin account to continue.', 'warning');
      return;
    }
    if (next === 'league_manager' && authUser?.role !== 'league_manager') {
      setExperienceState('login');
      if (typeof window !== 'undefined') window.location.hash = '#/login';
      notify('Authentication required', 'Sign in with an assigned League Manager account to continue.', 'warning');
      return;
    }
    setExperienceState(next);
    if (typeof window !== 'undefined') {
      const targetHash = hashForMode(next);
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  };

  // Protect direct dashboard URLs via hash navigation
  useEffect(() => {
    const syncFromHash = () => {
      const h = window.location.hash;
      if (h === '#/admin') {
        if (authUser?.role === 'system_admin') {
          setExperienceState('system_admin');
        } else {
          setExperienceState('login');
          window.location.hash = '#/login';
          notify('Protected route', 'Authorized System Admin sign-in is required.', 'warning');
        }
      } else if (h === '#/manager') {
        if (authUser?.role === 'league_manager') {
          setExperienceState('league_manager');
        } else {
          setExperienceState('login');
          window.location.hash = '#/login';
          notify('Protected route', 'Authorized League Manager sign-in is required.', 'warning');
        }
      } else if (h === '#/login') {
        setExperienceState('login');
      } else if (h === '#/' || h === '') {
        setExperienceState('public');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [authUser]);

  const login = (
    rawEmail: string,
    password: string
  ): { ok: boolean; error?: string; role?: 'system_admin' | 'league_manager' } => {
    const identifier = rawEmail.trim().toLowerCase();
    if (!identifier || !password) {
      return { ok: false, error: 'Please enter both your email/username and password.' };
    }

    // System Admin check
    if (
      identifier === INITIAL_SYSTEM_ADMIN.email.toLowerCase() ||
      identifier === 'systemadmin' ||
      identifier === 'admin'
    ) {
      const expected = credentialsRef.current[INITIAL_SYSTEM_ADMIN.email.toLowerCase()];
      if (password !== expected) {
        return { ok: false, error: 'Invalid credentials. Verify your email and password.' };
      }
      const user: AuthUser = {
        role: 'system_admin',
        fullName: INITIAL_SYSTEM_ADMIN.fullName,
        email: INITIAL_SYSTEM_ADMIN.email,
      };
      setAuthUser(user);
      setExperienceState('system_admin');
      if (typeof window !== 'undefined') window.location.hash = '#/admin';
      notify('Signed in as System Admin', 'Welcome to HargeisaScore platform governance.');
      return { ok: true, role: 'system_admin' };
    }

    // League Manager check
    const mgr = managers.find((m) => m.email.toLowerCase() === identifier);
    if (!mgr) {
      return {
        ok: false,
        error: 'Account not found. Staff accounts are provisioned exclusively by the System Admin.',
      };
    }

    const expectedMgrPassword = credentialsRef.current[mgr.email.toLowerCase()];
    if (!expectedMgrPassword || password !== expectedMgrPassword) {
      return { ok: false, error: 'Incorrect password. Please try again or initiate password recovery.' };
    }

    if (mgr.status === 'Suspended') {
      return {
        ok: false,
        error: 'This League Manager account is currently suspended. Contact the System Admin.',
      };
    }
    if (mgr.status === 'Inactive') {
      return {
        ok: false,
        error: 'This League Manager account is inactive. Contact the System Admin to reactivate access.',
      };
    }

    const user: AuthUser = {
      role: 'league_manager',
      fullName: mgr.fullName,
      email: mgr.email,
      managerId: mgr.id,
    };
    setAuthUser(user);
    setActiveManagerId(mgr.id);
    if (mgr.assignedCompetitionIds[0]) {
      setActiveCompetitionIdState(mgr.assignedCompetitionIds[0]);
    }
    setExperienceState('league_manager');
    if (typeof window !== 'undefined') window.location.hash = '#/manager';
    notify('Signed in', `Welcome, ${mgr.fullName}.`);
    return { ok: true, role: 'league_manager' };
  };

  const logout = () => {
    setAuthUser(null);
    setExperienceState('public');
    if (typeof window !== 'undefined') window.location.hash = '#/';
    notify('Signed out', 'Returned to the HargeisaScore public website.', 'info');
  };

  const logEvent = (
    actor: string,
    actorRole: ActivityLog['actorRole'],
    action: string,
    affectedRecord: string,
    category: ActivityLog['category']
  ) => {
    setActivityLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        actor,
        actorRole,
        action,
        affectedRecord,
        category,
        timestamp: nowStamp(),
      },
      ...prev,
    ]);
  };

  const currentManager =
    (authUser?.role === 'league_manager' && authUser.managerId
      ? managers.find((m) => m.id === authUser.managerId)
      : undefined) ||
    managers.find((m) => m.id === activeManagerId) ||
    managers[0];

  const canManagerAccessCompetition = (competitionId: string): boolean => {
    if (authUser?.role !== 'league_manager') return true;
    const mgr = managers.find((m) => m.id === (authUser.managerId || activeManagerId));
    return Boolean(mgr && mgr.assignedCompetitionIds.includes(competitionId));
  };

  const setActiveCompetitionId = (id: string) => {
    if (authUser?.role === 'league_manager' && !canManagerAccessCompetition(id)) {
      notify(
        'Access restricted',
        'You can only view and manage your assigned competition.',
        'warning'
      );
      return;
    }
    setActiveCompetitionIdState(id);
  };

  useEffect(() => {
    if (authUser?.role === 'league_manager') {
      const mgr = managers.find((m) => m.id === authUser.managerId);
      const assignedId = mgr?.assignedCompetitionIds[0];
      if (assignedId && assignedId !== activeCompetitionId) {
        setActiveCompetitionIdState(assignedId);
      }
    }
  }, [authUser, managers, activeCompetitionId]);

  const addTeam = (teamData: Omit<Team, 'id'>) => {
    if (!canManagerAccessCompetition(teamData.competitionId)) {
      notify('Access denied', 'You cannot register teams outside your assigned competition.', 'error');
      return;
    }
    const id = `team-${Date.now()}`;
    const newTeam: Team = { ...teamData, id };
    setTeams((prev) => [newTeam, ...prev]);

    // Keep administrative coach records synced
    setCoaches((prev) => [
      {
        id: `c-${Date.now()}-h`,
        fullName: teamData.headCoachName,
        phone: teamData.headCoachPhone,
        teamId: id,
        role: 'Head Coach',
      },
      ...(teamData.assistantCoachName
        ? [
            {
              id: `c-${Date.now()}-a`,
              fullName: teamData.assistantCoachName,
              phone: teamData.headCoachPhone,
              teamId: id,
              role: 'Assistant Coach' as const,
            },
          ]
        : []),
      ...prev,
    ]);

    logEvent(
      currentManager.fullName,
      'League Manager',
      `Registered team (${teamData.totalPlayers} players)`,
      teamData.name,
      'Team'
    );
    notify('Team registered', `${teamData.name} added with ${teamData.totalPlayers} total players.`);
  };

  const updateTeam = (updated: Team) => {
    if (!canManagerAccessCompetition(updated.competitionId)) {
      notify('Access denied', 'You cannot modify teams outside your assigned competition.', 'error');
      return;
    }
    setTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    logEvent(
      currentManager.fullName,
      'League Manager',
      'Updated team details',
      updated.name,
      'Team'
    );
    notify('Team updated', `${updated.name} changes saved.`);
  };

  const setTeamStatus = (teamId: string, status: TeamStatus) => {
    const target = teams.find((t) => t.id === teamId);
    if (!target || !canManagerAccessCompetition(target.competitionId)) {
      notify('Access denied', 'You cannot approve or reject teams outside your assigned competition.', 'error');
      return;
    }
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, status } : t))
    );
    logEvent(
      currentManager.fullName,
      'League Manager',
      `Set team status to ${status}`,
      target.name,
      'Team'
    );
    notify(
      `Team ${status.toLowerCase()}`,
      status === 'Approved'
        ? `${target.name} is now visible on the Public League Website.`
        : `${target.name} status updated to ${status}.`
    );
  };

  const addCoach = (coachData: Omit<CoachRecord, 'id'>) => {
    const team = teams.find((t) => t.id === coachData.teamId);
    if (!team || !canManagerAccessCompetition(team.competitionId)) {
      notify('Access denied', 'You cannot manage coaches outside your assigned competition.', 'error');
      return;
    }
    const id = `c-${Date.now()}`;
    setCoaches((prev) => [{ ...coachData, id }, ...prev]);
    const teamName = team.name || 'Team';
    logEvent(
      currentManager.fullName,
      'League Manager',
      'Added administrative coach record',
      `${coachData.fullName} (${teamName})`,
      'Team'
    );
    notify('Coach record saved', `${coachData.fullName} recorded for ${teamName}.`);
  };

  const updateCoach = (updated: CoachRecord) => {
    const team = teams.find((t) => t.id === updated.teamId);
    if (!team || !canManagerAccessCompetition(team.competitionId)) {
      notify('Access denied', 'You cannot update coaches outside your assigned competition.', 'error');
      return;
    }
    setCoaches((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    notify('Coach record updated', `${updated.fullName} details updated.`);
  };

  const addFixture = (fixtureData: Omit<Fixture, 'id' | 'updatedAt'>) => {
    if (!canManagerAccessCompetition(fixtureData.competitionId)) {
      notify('Access denied', 'You cannot schedule fixtures outside your assigned competition.', 'error');
      return;
    }
    const newFixture: Fixture = {
      ...fixtureData,
      id: `fix-${Date.now()}`,
      updatedAt: nowStamp(),
    };
    setFixtures((prev) => [newFixture, ...prev]);
    const home = teams.find((t) => t.id === fixtureData.homeTeamId)?.name || 'Home';
    const away = teams.find((t) => t.id === fixtureData.awayTeamId)?.name || 'Away';
    logEvent(
      currentManager.fullName,
      'League Manager',
      `Scheduled fixture (${fixtureData.date} ${fixtureData.kickoffTime})`,
      `${home} vs ${away}`,
      'Fixture'
    );
    notify(
      'Fixture published',
      `${home} vs ${away} is now live on the Public Fixtures calendar.`
    );
  };

  const addFixturesBatch = (items: Omit<Fixture, 'id' | 'updatedAt'>[]) => {
    if (items.some((i) => !canManagerAccessCompetition(i.competitionId))) {
      notify('Access denied', 'Cannot generate fixtures outside your assigned competition.', 'error');
      return;
    }
    const stamp = nowStamp();
    const created: Fixture[] = items.map((item, idx) => ({
      ...item,
      id: `fix-${Date.now()}-${idx}`,
      updatedAt: stamp,
    }));
    setFixtures((prev) => [...created, ...prev]);
    logEvent(
      currentManager.fullName,
      'League Manager',
      `Generated ${created.length} conflict-free fixtures`,
      competitions.find((c) => c.id === activeCompetitionId)?.name || 'Competition',
      'Fixture'
    );
    notify(
      'Schedule generated',
      `${created.length} conflict-free fixtures added and reflected publicly.`
    );
  };

  const updateFixtureSchedule = (
    fixtureId: string,
    updates: {
      date: string;
      kickoffTime: string;
      stadiumId: string;
      status: MatchStatus;
      changeReason?: string;
      lineup?: MatchLineup;
    },
    publishAnnouncement = true
  ) => {
    const existing = fixtures.find((f) => f.id === fixtureId);
    if (!existing) return;
    if (!canManagerAccessCompetition(existing.competitionId)) {
      notify('Access denied', 'You cannot modify fixtures outside your assigned competition.', 'error');
      return;
    }

    setFixtures((prev) =>
      prev.map((f) =>
        f.id === fixtureId ? { ...f, ...updates, updatedAt: nowStamp() } : f
      )
    );

    const home = teams.find((t) => t.id === existing.homeTeamId)?.name || 'Home';
    const away = teams.find((t) => t.id === existing.awayTeamId)?.name || 'Away';
    const std = stadiums.find((s) => s.id === updates.stadiumId)?.name || 'Stadium';

    if (publishAnnouncement) {
      const annTitle = `Fixture Schedule Update: ${home} vs ${away}`;
      const annContent = `${home} vs ${away} (${existing.round}) status updated to ${updates.status}. Venue: ${std} · Date: ${updates.date} at ${updates.kickoffTime}.${
        updates.changeReason ? ` Reason: ${updates.changeReason}` : ''
      }`;
      setAnnouncements((prev) => [
        {
          id: `ann-${Date.now()}`,
          competitionId: existing.competitionId,
          title: annTitle,
          category: 'Fixture Change',
          content: annContent,
          status: 'Published',
          publishedAt: nowStamp(),
          authorName: currentManager.fullName,
          relatedMatchId: fixtureId,
        },
        ...prev,
      ]);
    }

    logEvent(
      currentManager.fullName,
      'League Manager',
      `Updated fixture status to ${updates.status}`,
      `${home} vs ${away}`,
      'Fixture'
    );
    notify(
      'Fixture updated',
      publishAnnouncement
        ? `${home} vs ${away} updated and public fixture-change notice published.`
        : `${home} vs ${away} schedule saved.`
    );
  };

  const confirmMatchResult = (
    fixtureId: string,
    payload: {
      homeScore: number;
      awayScore: number;
      goalScorers: GoalScorer[];
      manOfTheMatch?: ManOfTheMatch;
      referee?: string;
      matchNotes?: string;
    }
  ) => {
    const existing = fixtures.find((f) => f.id === fixtureId);
    if (!existing) return;
    if (!canManagerAccessCompetition(existing.competitionId)) {
      notify('Access denied', 'You cannot record results outside your assigned competition.', 'error');
      return;
    }

    setFixtures((prev) =>
      prev.map((f) =>
        f.id === fixtureId
          ? {
              ...f,
              homeScore: payload.homeScore,
              awayScore: payload.awayScore,
              goalScorers: payload.goalScorers,
              manOfTheMatch: payload.manOfTheMatch,
              referee: payload.referee || f.referee,
              matchNotes: payload.matchNotes,
              status: 'Played',
              updatedAt: nowStamp(),
            }
          : f
      )
    );

    const home = teams.find((t) => t.id === existing.homeTeamId)?.name || 'Home';
    const away = teams.find((t) => t.id === existing.awayTeamId)?.name || 'Away';

    logEvent(
      currentManager.fullName,
      'League Manager',
      `Confirmed final score (${payload.homeScore}-${payload.awayScore})`,
      `${home} vs ${away}`,
      'Result'
    );
    notify(
      'Match result confirmed',
      `${home} ${payload.homeScore}-${payload.awayScore} ${away}. League standings & top scorers recalculated.`
    );
  };

  const addDisciplinary = (record: Omit<DisciplinaryRecord, 'id'>) => {
    if (!canManagerAccessCompetition(record.competitionId)) {
      notify('Access denied', 'You cannot log cards outside your assigned competition.', 'error');
      return;
    }
    const id = `disc-${Date.now()}`;
    setDisciplinary((prev) => [{ ...record, id }, ...prev]);
    const teamName = teams.find((t) => t.id === record.teamId)?.name || 'Team';
    logEvent(
      currentManager.fullName,
      'League Manager',
      `Recorded ${record.cardType} card (${record.minute}')`,
      `${record.playerName} · ${teamName}`,
      'Discipline'
    );
    notify(
      `${record.cardType} card recorded`,
      `${record.playerName} (${teamName}) logged at ${record.minute}'.`
    );
  };

  const deleteDisciplinary = (id: string) => {
    const target = disciplinary.find((d) => d.id === id);
    if (!target || !canManagerAccessCompetition(target.competitionId)) {
      notify('Access denied', 'You cannot modify records outside your assigned competition.', 'error');
      return;
    }
    setDisciplinary((prev) => prev.filter((d) => d.id !== id));
    notify('Disciplinary entry removed', 'Card statistics updated.', 'info');
  };

  const updateSuspensionRules = (rules: SuspensionRules) => {
    setSuspensionRules(rules);
    logEvent(
      currentManager.fullName,
      'League Manager',
      'Updated suspension threshold rules',
      `${rules.yellowCardThreshold} Yellow = ${rules.yellowAccumulationBanMatches} match ban`,
      'Discipline'
    );
    notify('Suspension rules updated', 'Disciplinary policy saved.');
  };

  const saveAnnouncement = (
    ann: Omit<Announcement, 'id' | 'publishedAt'> & { id?: string }
  ) => {
    if (!canManagerAccessCompetition(ann.competitionId)) {
      notify('Access denied', 'You cannot publish announcements outside your assigned competition.', 'error');
      return;
    }
    const stamp = nowStamp();
    if (ann.id) {
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === ann.id ? { ...a, ...ann, publishedAt: stamp } : a
        )
      );
      notify('Announcement updated', `${ann.title} saved.`);
    } else {
      const id = `ann-${Date.now()}`;
      setAnnouncements((prev) => [{ ...ann, id, publishedAt: stamp }, ...prev]);
      logEvent(
        currentManager.fullName,
        'League Manager',
        ann.status === 'Published' ? 'Published public announcement' : 'Saved announcement draft',
        ann.title,
        'Announcement'
      );
      notify(
        ann.status === 'Published' ? 'Announcement published' : 'Draft saved',
        ann.status === 'Published'
          ? 'Notice is now visible on the Public League Website.'
          : 'Saved to drafts.'
      );
    }
  };

  const publishAnnouncementById = (id: string) => {
    const target = announcements.find((a) => a.id === id);
    if (!target || !canManagerAccessCompetition(target.competitionId)) {
      notify('Access denied', 'You cannot publish announcements outside your assigned competition.', 'error');
      return;
    }
    setAnnouncements((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: 'Published', publishedAt: nowStamp() } : a
      )
    );
    logEvent(
      currentManager.fullName,
      'League Manager',
      'Published announcement',
      target.title,
      'Announcement'
    );
    notify('Announcement published', `${target.title} is now public.`);
  };

  // System Admin actions
  const saveManager = (
    mgr: Omit<LeagueManager, 'id'> & { id?: string; initialPassword?: string }
  ) => {
    const { initialPassword, ...cleanManager } = mgr;
    if (initialPassword && initialPassword.trim()) {
      credentialsRef.current[cleanManager.email.trim().toLowerCase()] =
        initialPassword.trim();
    }

    if (cleanManager.id) {
      setManagers((prev) =>
        prev.map((m) =>
          m.id === cleanManager.id
            ? {
                ...m,
                ...cleanManager,
                id: cleanManager.id!,
                passwordSet: m.passwordSet || Boolean(initialPassword),
              }
            : m
        )
      );
      // Sync competition managerIds
      setCompetitions((prev) =>
        prev.map((c) => {
          const shouldHave = cleanManager.assignedCompetitionIds.includes(c.id);
          const has = c.managerIds.includes(cleanManager.id!);
          if (shouldHave && !has)
            return { ...c, managerIds: [...c.managerIds, cleanManager.id!] };
          if (!shouldHave && has)
            return {
              ...c,
              managerIds: c.managerIds.filter((x) => x !== cleanManager.id),
            };
          return c;
        })
      );
      logEvent(
        'System Admin',
        'System Admin',
        'Updated League Manager & assignments',
        cleanManager.fullName,
        'Manager'
      );
      notify('Manager updated', `${cleanManager.fullName} details and assignments updated.`);
    } else {
      const id = `mgr-${Date.now()}`;
      if (!credentialsRef.current[cleanManager.email.trim().toLowerCase()]) {
        credentialsRef.current[cleanManager.email.trim().toLowerCase()] = 'Manager@2026';
      }
      setManagers((prev) => [
        { ...cleanManager, id, passwordSet: true },
        ...prev,
      ]);
      setCompetitions((prev) =>
        prev.map((c) =>
          cleanManager.assignedCompetitionIds.includes(c.id)
            ? { ...c, managerIds: [...c.managerIds, id] }
            : c
        )
      );
      logEvent(
        'System Admin',
        'System Admin',
        'Registered League Manager account',
        cleanManager.fullName,
        'Manager'
      );
      notify(
        'League Manager registered',
        `${cleanManager.fullName} can now sign in with assigned credentials.`
      );
    }
  };

  const setManagerStatus = (id: string, status: AccountStatus) => {
    const target = managers.find((m) => m.id === id);
    setManagers((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    if (target) {
      logEvent(
        'System Admin',
        'System Admin',
        `Set League Manager status to ${status}`,
        target.fullName,
        'Manager'
      );
      notify('Account status updated', `${target.fullName} is now ${status}.`);
    }
  };

  const initiateManagerPasswordReset = (id: string) => {
    const target = managers.find((m) => m.id === id);
    if (!target) return;
    const stamp = nowStamp();
    setManagers((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, lastPasswordReset: stamp, passwordSet: true } : m
      )
    );
    logEvent(
      'System Admin',
      'System Admin',
      'Initiated League Manager password reset',
      `${target.fullName} (${target.email})`,
      'Manager'
    );
    notify(
      'Password reset initiated',
      `Secure reset link dispatched to ${target.email}.`
    );
  };

  const saveStadiumAndAdmin = (payload: {
    stadium: Omit<Stadium, 'id' | 'adminId'> & { id?: string };
    admin: Omit<StadiumAdmin, 'id' | 'stadiumId' | 'lastActive'> & { id?: string };
  }) => {
    const stadiumId = payload.stadium.id || `std-${Date.now()}`;
    const adminId = payload.admin.id || `sa-${Date.now()}`;

    const newAdmin: StadiumAdmin = {
      ...payload.admin,
      id: adminId,
      stadiumId,
      lastActive: nowStamp(),
    };
    const newStadium: Stadium = {
      ...payload.stadium,
      id: stadiumId,
      adminId,
    };

    if (payload.stadium.id) {
      setStadiums((prev) => prev.map((s) => (s.id === stadiumId ? newStadium : s)));
      setStadiumAdmins((prev) => {
        const exists = prev.some((a) => a.id === adminId);
        return exists
          ? prev.map((a) => (a.id === adminId ? newAdmin : a))
          : [newAdmin, ...prev];
      });
      logEvent(
        'System Admin',
        'System Admin',
        'Updated stadium & stadium administrator account',
        newStadium.name,
        'Stadium'
      );
      notify('Stadium updated', `${newStadium.name} and assigned account saved.`);
    } else {
      setStadiums((prev) => [newStadium, ...prev]);
      setStadiumAdmins((prev) => [newAdmin, ...prev]);
      logEvent(
        'System Admin',
        'System Admin',
        'Registered new stadium & administrator account',
        newStadium.name,
        'Stadium'
      );
      notify(
        'Stadium registered',
        `${newStadium.name} added with account for ${newAdmin.fullName}.`
      );
    }
  };

  const setStadiumAdminStatus = (id: string, status: AccountStatus) => {
    const target = stadiumAdmins.find((a) => a.id === id);
    setStadiumAdmins((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    if (target) {
      logEvent(
        'System Admin',
        'System Admin',
        `Set Stadium Admin account to ${status}`,
        target.fullName,
        'Stadium'
      );
      notify('Stadium account updated', `${target.fullName} status set to ${status}.`);
    }
  };

  const saveCompetition = (comp: Omit<Competition, 'id'> & { id?: string }) => {
    if (comp.id) {
      setCompetitions((prev) =>
        prev.map((c) => (c.id === comp.id ? { ...c, ...comp, id: comp.id! } : c))
      );
      logEvent(
        'System Admin',
        'System Admin',
        'Updated competition configuration',
        comp.name,
        'Competition'
      );
      notify('Competition updated', `${comp.name} saved.`);
    } else {
      const id = `comp-${Date.now()}`;
      setCompetitions((prev) => [{ ...comp, id }, ...prev]);
      logEvent(
        'System Admin',
        'System Admin',
        'Created new competition',
        comp.name,
        'Competition'
      );
      notify('Competition created', `${comp.name} is now available across assigned districts.`);
    }
  };

  const saveDistrict = (dist: Omit<District, 'id'> & { id?: string }) => {
    if (dist.id) {
      setDistricts((prev) =>
        prev.map((d) => (d.id === dist.id ? { ...d, ...dist, id: dist.id! } : d))
      );
      notify('District updated', `${dist.name} saved.`);
    } else {
      const id = `dist-${Date.now()}`;
      setDistricts((prev) => [...prev, { ...dist, id }]);
      logEvent(
        'System Admin',
        'System Admin',
        'Added new district',
        `${dist.name} (${dist.code})`,
        'System'
      );
      notify('District created', `${dist.name} added to platform.`);
    }
  };

  const updateSettings = (next: SystemSettings) => {
    setSettings(next);
    logEvent(
      'System Admin',
      'System Admin',
      'Updated global system settings',
      next.currentSeason,
      'System'
    );
    notify('System settings saved', 'Platform governance rules updated.');
  };

  return (
    <RclmsContext.Provider
      value={{
        experience,
        setExperience,
        authUser,
        login,
        logout,
        activeManagerId,
        setActiveManagerId,
        activeCompetitionId,
        setActiveCompetitionId,
        districts,
        stadiums,
        stadiumAdmins,
        competitions,
        managers,
        teams,
        coaches,
        fixtures,
        disciplinary,
        suspensionRules,
        announcements,
        activityLogs,
        settings,
        toasts,
        dismissToast,
        notify,
        addTeam,
        updateTeam,
        setTeamStatus,
        addCoach,
        updateCoach,
        addFixture,
        addFixturesBatch,
        updateFixtureSchedule,
        confirmMatchResult,
        addDisciplinary,
        deleteDisciplinary,
        updateSuspensionRules,
        saveAnnouncement,
        publishAnnouncementById,
        saveManager,
        setManagerStatus,
        initiateManagerPasswordReset,
        saveStadiumAndAdmin,
        setStadiumAdminStatus,
        saveCompetition,
        saveDistrict,
        updateSettings,
      }}
    >
      {children}
    </RclmsContext.Provider>
  );
};

export function useRclms(): RclmsContextValue {
  const ctx = useContext(RclmsContext);
  if (!ctx) throw new Error('useRclms must be used within RclmsProvider');
  return ctx;
}
