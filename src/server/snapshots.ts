import 'server-only';
import type { PostgrestError } from '@supabase/supabase-js';
import { localDate, localDateTime, localTime } from '@/domain/dates';
import { env } from '@/lib/env';
import { createPublicClient } from '@/lib/supabase/server';
import type { Database } from '@/types/database';
import type {
  Announcement, CoachRecord, DisciplinaryRecord, Fixture, LeagueManager, MatchLineup, PublicSnapshot,
  StaffSnapshot, SystemSettings, Team, TeamSquadNumbers,
} from '@/types/league';
import type { Staff } from './auth';
import { fromDatabase, run } from './errors';

type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
const PAGE = 1000;

/** The API returns at most 1000 rows per request, so long lists are read page by page. */
async function all<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw fromDatabase(error);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

const logoUrl = (path: string | null) =>
  path ? `${env().SUPABASE_URL}/storage/v1/object/public/team-logos/${path}` : undefined;

const toSettings = (r: Row<'system_settings'>): SystemSettings => ({
  currentSeason: r.current_season,
  matchDurationMinutes: r.match_duration_minutes,
  minBufferMinutes: r.min_buffer_minutes,
  minPlayersPerTeam: r.min_players_per_team,
  maxPlayersPerTeam: r.max_players_per_team,
  publicPortalEnabled: r.public_portal_enabled,
  autoPublishFixtureChanges: r.auto_publish_fixture_changes,
});

const TEAM_COLUMNS =
  'id, competition_id, district_id, name, short_code, logo_primary, logo_secondary, logo_path, division, group_name, total_players, squad, registration_date, status' as const;

type TeamRow = Omit<Row<'teams'>, 'created_at'>;
type CoachRow = Pick<Row<'coaches'>, 'id' | 'team_id' | 'role' | 'full_name'> & Partial<Pick<Row<'coaches'>, 'phone' | 'email'>>;

function toTeam(r: TeamRow, coaches: CoachRow[]): Team {
  const head = coaches.find((c) => c.role === 'Head Coach');
  const assistant = coaches.find((c) => c.role === 'Assistant Coach');
  return {
    id: r.id,
    name: r.name,
    shortCode: r.short_code,
    logoPrimary: r.logo_primary,
    logoSecondary: r.logo_secondary,
    logoUrl: logoUrl(r.logo_path),
    groupName: r.group_name ?? undefined,
    districtId: r.district_id,
    competitionId: r.competition_id,
    division: r.division,
    headCoachName: head?.full_name ?? '',
    headCoachPhone: head?.phone ?? '',
    assistantCoachName: assistant?.full_name,
    totalPlayers: r.total_players,
    squadNumbers: (r.squad as unknown as TeamSquadNumbers | null) ?? undefined,
    registrationDate: r.registration_date,
    status: r.status,
  };
}

function toTeams(teams: TeamRow[], coaches: CoachRow[]): Team[] {
  const byTeam = Map.groupBy(coaches, (c) => c.team_id);
  return teams.map((t) => toTeam(t, byTeam.get(t.id) ?? []));
}

type FixtureRow = Row<'fixtures'> & { goals: Pick<Row<'goals'>, 'id' | 'team_id' | 'player_name' | 'minute'>[] };
const FIXTURE_COLUMNS = '*, goals(id, team_id, player_name, minute)' as const;

const toFixture = (r: FixtureRow): Fixture => ({
  id: r.id,
  competitionId: r.competition_id,
  round: r.round,
  stage: r.stage,
  homeTeamId: r.home_team_id,
  awayTeamId: r.away_team_id,
  stadiumId: r.stadium_id,
  date: localDate(r.kickoff_at),
  kickoffTime: localTime(r.kickoff_at),
  status: r.status,
  referee: r.referee ?? undefined,
  homeScore: r.home_score ?? undefined,
  awayScore: r.away_score ?? undefined,
  homePenalties: r.home_penalties ?? undefined,
  awayPenalties: r.away_penalties ?? undefined,
  goalScorers: r.goals
    .map((g) => ({ id: g.id, playerName: g.player_name, teamId: g.team_id, minute: g.minute }))
    .sort((a, b) => a.minute - b.minute),
  manOfTheMatch:
    r.motm_name && r.motm_team_id
      ? { playerName: r.motm_name, teamId: r.motm_team_id, jerseyNumber: r.motm_jersey ?? undefined }
      : undefined,
  lineup: (r.lineup as unknown as MatchLineup | null) ?? undefined,
  matchNotes: r.match_notes ?? undefined,
  changeReason: r.change_reason ?? undefined,
  updatedAt: localDateTime(r.updated_at),
});

const toCard = (r: Row<'disciplinary_records'>): DisciplinaryRecord => ({
  id: r.id,
  competitionId: r.competition_id,
  playerName: r.player_name,
  jerseyNumber: r.jersey_number ?? undefined,
  teamId: r.team_id,
  matchId: r.fixture_id,
  cardType: r.card_type,
  minute: r.minute,
  reason: r.reason ?? undefined,
  date: r.incident_date,
});

const ANNOUNCEMENT_COLUMNS = 'id, competition_id, fixture_id, title, category, content, status, author_name, published_at' as const;
const toAnnouncement = (r: Omit<Row<'announcements'>, 'created_at' | 'updated_at'>): Announcement => ({
  id: r.id,
  competitionId: r.competition_id,
  title: r.title,
  category: r.category,
  content: r.content,
  status: r.status,
  publishedAt: r.published_at ? localDateTime(r.published_at) : '',
  authorName: r.author_name,
  relatedMatchId: r.fixture_id ?? undefined,
});

type CompetitionRow = Row<'competitions'> & { competition_districts: { district_id: string }[] };
const toCompetition = (r: CompetitionRow) => ({
  id: r.id,
  name: r.name,
  season: r.season,
  format: r.format,
  status: r.status,
  startDate: r.start_date,
  endDate: r.end_date,
  description: r.description,
  districtIds: r.competition_districts.map((d) => d.district_id),
});

/** Reads as an anonymous visitor, so the database itself withholds anything private. */
export async function loadPublicSnapshot(): Promise<PublicSnapshot> {
  const db = createPublicClient();
  const [settings, districts, stadiums, competitions, teams, coaches, fixtures, cards, announcements] = await Promise.all([
    run(db.from('system_settings').select('*').single()),
    run(db.from('districts').select('id, name, code, region').order('name')),
    run(db.from('stadiums').select('id, name, district_id').order('name')),
    run(db.from('competitions').select('*, competition_districts(district_id)').order('start_date', { ascending: false }).order('name')),
    all((a, b) => db.from('teams').select(TEAM_COLUMNS).order('name').order('id').range(a, b)),
    all((a, b) => db.from('coaches').select('id, team_id, role, full_name').order('id').range(a, b)),
    all((a, b) => db.from('fixtures').select(FIXTURE_COLUMNS).order('kickoff_at').order('id').range(a, b)),
    all((a, b) => db.from('disciplinary_records').select('*').order('incident_date', { ascending: false }).order('id').range(a, b)),
    all((a, b) => db.from('announcements').select(ANNOUNCEMENT_COLUMNS).order('published_at', { ascending: false }).order('id').range(a, b)),
  ]);
  return {
    settings: toSettings(settings),
    districts,
    stadiums: stadiums.map((s) => ({ id: s.id, name: s.name, districtId: s.district_id })),
    competitions: competitions.map(toCompetition),
    teams: toTeams(teams, coaches),
    fixtures: fixtures.map(toFixture),
    disciplinary: cards.map(toCard),
    announcements: announcements.map(toAnnouncement),
  };
}

const LOG_LIMIT = 1000;

/** Reads as the signed-in person. Row-level security limits managers to their competitions. */
export async function loadStaffSnapshot({ db, user }: Staff): Promise<StaffSnapshot> {
  const [settings, districts, stadiums, contacts, competitions, assignments, managerDistricts, profiles, teams, coaches, fixtures, cards, rules, announcements, logs] =
    await Promise.all([
      run(db.from('system_settings').select('*').single()),
      run(db.from('districts').select('id, name, code, region').order('name')),
      run(db.from('stadiums').select('*').order('name')),
      run(db.from('stadium_contacts').select('*')),
      run(db.from('competitions').select('*, competition_districts(district_id)').order('start_date', { ascending: false }).order('name')),
      run(db.from('competition_managers').select('*')),
      run(db.from('manager_districts').select('*')),
      run(db.from('profiles').select('*').order('created_at', { ascending: false })),
      all((a, b) => db.from('teams').select('*').order('created_at', { ascending: false }).order('id').range(a, b)),
      all((a, b) => db.from('coaches').select('*').order('created_at').order('id').range(a, b)),
      all((a, b) => db.from('fixtures').select(FIXTURE_COLUMNS).order('kickoff_at').order('id').range(a, b)),
      all((a, b) => db.from('disciplinary_records').select('*').order('incident_date', { ascending: false }).order('id').range(a, b)),
      run(db.from('suspension_rules').select('*')),
      all((a, b) => db.from('announcements').select('*').order('created_at', { ascending: false }).order('id').range(a, b)),
      run(db.from('activity_logs').select('*').order('id', { ascending: false }).limit(LOG_LIMIT)),
    ]);

  const managers: LeagueManager[] = profiles
    .filter((p) => p.role === 'league_manager')
    .map((p) => ({
      id: p.id,
      fullName: p.full_name,
      email: p.email,
      phone: p.phone,
      status: p.status,
      joinedDate: localDate(p.created_at),
      lastPasswordReset: p.last_password_reset ? localDateTime(p.last_password_reset) : undefined,
      assignedCompetitionIds: assignments.filter((a) => a.manager_id === p.id).map((a) => a.competition_id),
      assignedDistrictIds: managerDistricts.filter((d) => d.manager_id === p.id).map((d) => d.district_id),
    }));

  return {
    user,
    settings: toSettings(settings),
    districts,
    stadiums: stadiums.map((s) => ({
      id: s.id, name: s.name, districtId: s.district_id, location: s.location, capacity: s.capacity,
      surface: s.surface, floodlights: s.floodlights, status: s.status,
    })),
    stadiumContacts: contacts.map((c) => ({
      stadiumId: c.stadium_id, fullName: c.full_name, email: c.email, phone: c.phone, status: c.status,
    })),
    competitions: competitions.map((c) => ({
      ...toCompetition(c),
      managerIds: assignments.filter((a) => a.competition_id === c.id).map((a) => a.manager_id),
    })),
    managers,
    admins: profiles
      .filter((p) => p.role === 'system_admin')
      .map((p) => ({ id: p.id, fullName: p.full_name, email: p.email, status: p.status, joinedDate: localDate(p.created_at) })),
    teams: toTeams(teams, coaches),
    coaches: coaches.map((c): CoachRecord => ({
      id: c.id, teamId: c.team_id, role: c.role, fullName: c.full_name,
      phone: c.phone ?? undefined, email: c.email ?? undefined,
    })),
    fixtures: fixtures.map(toFixture),
    disciplinary: cards.map(toCard),
    suspensionRules: rules.map((r) => ({
      competitionId: r.competition_id, yellowCardThreshold: r.yellow_card_threshold,
      yellowAccumulationBanMatches: r.yellow_ban_matches, directRedBanMatches: r.red_ban_matches, notes: r.notes,
    })),
    announcements: announcements.map(toAnnouncement),
    activityLogs: logs.map((l) => ({
      id: String(l.id), actor: l.actor_name, actorRole: l.actor_role as StaffSnapshot['activityLogs'][number]['actorRole'],
      action: l.action, affectedRecord: l.affected_record, category: l.category, timestamp: localDateTime(l.created_at),
    })),
  };
}
