export type StaffRole = 'system_admin' | 'league_manager';

export interface AuthUser {
  id: string;
  role: StaffRole;
  fullName: string;
  email: string;
}

export type TeamStatus = 'Pending' | 'Approved' | 'Rejected';
export type Division = 'Division 1' | 'Division 2' | 'Division 3';
export type AccountStatus = 'Active' | 'Suspended' | 'Inactive';
export type StadiumStatus = 'Operational' | 'Maintenance' | 'Reserved';
export type CompetitionFormat = 'Round-Robin' | 'Knockout' | 'Group + Knockout';
export type CompetitionStatus = 'Active' | 'Registration Open' | 'Upcoming' | 'Completed';
export type MatchStatus =
  | 'Scheduled'
  | 'Upcoming'
  | 'Live'
  | 'Played'
  | 'Postponed'
  | 'Cancelled';
export type MatchStage = 'Round-Robin' | 'Group Stage' | 'Knockout';
export type CardType = 'Yellow' | 'Red';
export type AnnouncementCategory =
  | 'Competition Opening'
  | 'Registration Deadline'
  | 'League Regulations'
  | 'Matchday'
  | 'League Decision'
  | 'Emergency'
  | 'Fixture Change';

export interface District {
  id: string;
  name: string;
  code: string;
  region: string;
}

export interface LeagueManager {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  assignedDistrictIds: string[];
  assignedCompetitionIds: string[];
  status: AccountStatus;
  joinedDate: string;
  lastPasswordReset?: string;
}

/** Venue administrator contact. A record only: it has no login. */
export interface StadiumContact {
  stadiumId: string;
  fullName: string;
  email: string;
  phone: string;
  status: AccountStatus;
}

export interface Stadium {
  id: string;
  name: string;
  districtId: string;
  location: string;
  capacity: number;
  surface: 'Natural Turf' | 'Hybrid Grass' | 'FIFA Pro Turf';
  floodlights: boolean;
  status: StadiumStatus;
}

export interface Competition {
  id: string;
  name: string;
  season: string;
  format: CompetitionFormat;
  districtIds: string[];
  managerIds: string[];
  status: CompetitionStatus;
  startDate: string;
  endDate: string;
  description: string;
}

export interface TeamSquadNumbers {
  goalkeepers: string[];
  defenders: string[];
  midfielders: string[];
  attackers: string[];
}

export interface Team {
  id: string;
  name: string;
  shortCode: string;
  logoPrimary: string;
  logoSecondary: string;
  logoUrl?: string;
  groupName?: string;
  districtId: string;
  competitionId: string;
  division: Division;
  headCoachName: string;
  headCoachPhone: string;
  assistantCoachName?: string;
  totalPlayers: number;
  squadNumbers?: TeamSquadNumbers;
  registrationDate: string;
  status: TeamStatus;
}

export interface CoachRecord {
  id: string;
  fullName: string;
  phone?: string;
  email?: string;
  teamId: string;
  role: 'Head Coach' | 'Assistant Coach';
}

export interface GoalScorer {
  id: string;
  playerName: string;
  teamId: string;
  minute: number;
}

export interface ManOfTheMatch {
  playerName: string;
  teamId: string;
  jerseyNumber?: string;
}

export interface MatchLineup {
  homeFormation?: string;
  awayFormation?: string;
  homeStarters: string[];
  awayStarters: string[];
  homeSubstitutes?: string[];
  awaySubstitutes?: string[];
}

export interface Fixture {
  id: string;
  competitionId: string;
  round: string;
  stage: MatchStage;
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: string;
  date: string; // YYYY-MM-DD
  kickoffTime: string; // HH:mm
  status: MatchStatus;
  referee?: string;
  homeScore?: number;
  awayScore?: number;
  homePenalties?: number;
  awayPenalties?: number;
  goalScorers: GoalScorer[];
  manOfTheMatch?: ManOfTheMatch;
  lineup?: MatchLineup;
  matchNotes?: string;
  changeReason?: string;
  updatedAt: string;
}

export interface DisciplinaryRecord {
  id: string;
  competitionId: string;
  playerName: string;
  jerseyNumber?: string;
  teamId: string;
  matchId: string;
  cardType: CardType;
  minute: number;
  reason?: string;
  date: string;
}

export interface SuspensionRules {
  competitionId: string;
  yellowCardThreshold: number;
  yellowAccumulationBanMatches: number;
  directRedBanMatches: number;
  notes: string;
}

export interface Announcement {
  id: string;
  competitionId: string;
  title: string;
  category: AnnouncementCategory;
  content: string;
  status: 'Published' | 'Draft';
  /** Empty while the announcement is a draft. */
  publishedAt: string;
  authorName: string;
  relatedMatchId?: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  actorRole: 'System Admin' | 'League Manager' | 'System';
  action: string;
  affectedRecord: string;
  category:
    | 'Manager'
    | 'Stadium'
    | 'Competition'
    | 'Team'
    | 'Fixture'
    | 'Result'
    | 'Discipline'
    | 'Announcement'
    | 'System';
  timestamp: string;
}

export interface StandingsRow {
  position: number;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export interface SystemSettings {
  currentSeason: string;
  matchDurationMinutes: number;
  minBufferMinutes: number;
  publicPortalEnabled: boolean;
  autoPublishFixtureChanges: boolean;
  maxPlayersPerTeam: number;
  minPlayersPerTeam: number;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  teamConflicts: string[];
  stadiumConflicts: string[];
  suggestedSlots: string[];
  availableStadiumIds: string[];
}

/** Everything the public website may show. */
export interface PublicSnapshot {
  settings: SystemSettings;
  districts: District[];
  stadiums: Pick<Stadium, 'id' | 'name' | 'districtId'>[];
  competitions: Omit<Competition, 'managerIds'>[];
  teams: Team[];
  fixtures: Fixture[];
  disciplinary: DisciplinaryRecord[];
  announcements: Announcement[];
}

/** Everything the signed-in staff member may see. Admin-only lists are empty for managers. */
export interface StaffSnapshot {
  user: AuthUser;
  settings: SystemSettings;
  districts: District[];
  stadiums: Stadium[];
  stadiumContacts: StadiumContact[];
  competitions: Competition[];
  managers: LeagueManager[];
  admins: Pick<LeagueManager, 'id' | 'fullName' | 'email' | 'status' | 'joinedDate'>[];
  teams: Team[];
  coaches: CoachRecord[];
  fixtures: Fixture[];
  disciplinary: DisciplinaryRecord[];
  suspensionRules: SuspensionRules[];
  announcements: Announcement[];
  activityLogs: ActivityLog[];
}
