import { z } from 'zod';

/** One definition per form, used by the API. Messages are written for the person filling the form. */

const text = (label: string, max: number, min = 1) =>
  z.string({ error: `${label} is required.` }).trim()
    .min(min, min > 1 ? `${label} must have at least ${min} characters.` : `${label} is required.`)
    .max(max, `${label} can have at most ${max} characters.`);
const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} can have at most ${max} characters.`).optional().default('');
const id = (label: string) => z.uuid({ error: `Choose a ${label}.` });
const ids = z.array(z.uuid()).max(200).transform((list) => [...new Set(list)]);
const date = (label: string) => z.iso.date({ error: `${label} must be a valid date.` });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Kickoff time must look like 20:30.');
const whole = (label: string, min: number, max: number) =>
  z.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`).max(max, `${label} can be at most ${max}.`);
const phone = (label: string) =>
  z.string({ error: `${label} is required.` }).trim().regex(/^\+?[\d\s()-]{6,30}$/, `${label} is not a valid phone number.`);
const optionalPhone = (label: string) => z.union([z.literal(''), phone(label)]).optional().default('');
const email = z.string({ error: 'Email is required.' }).trim().toLowerCase().pipe(z.email('Enter a valid email address.').max(254));
const optionalEmail = z.union([z.literal(''), email]).optional().default('');
const colour = z.string().regex(/^#[0-9a-f]{6}$/i, 'Choose a valid crest colour.');
const accountStatus = z.enum(['Active', 'Suspended', 'Inactive']);
const player = z.string().trim().min(1).max(80);

export const passwordSchema = z.string()
  .min(8, 'Password must have at least 8 characters.')
  .max(72, 'Password can have at most 72 characters.')
  .regex(/[A-Za-z]/, 'Password must contain a letter.')
  .regex(/\d/, 'Password must contain a number.');

export const loginSchema = z.object({
  email, password: z.string().min(1, 'Password is required.').max(200), keepLoggedIn: z.boolean().default(false),
});
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ tokenHash: z.string().min(10).max(500), password: passwordSchema });

export const teamSchema = z.object({
  competitionId: id('competition'),
  districtId: id('district'),
  name: text('Team name', 120, 2),
  shortCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,3}$/, 'Club code must be 2 or 3 letters or numbers.'),
  logoPrimary: colour,
  logoSecondary: colour,
  division: z.enum(['Division 1', 'Division 2', 'Division 3']),
  headCoachName: text('Head coach name', 120, 2),
  headCoachPhone: phone('Head coach phone number'),
  assistantCoachName: optionalText('Assistant coach name', 120),
  totalPlayers: whole('Total players', 1, 100),
  squad: z.object({
    goalkeepers: z.array(player).max(100), defenders: z.array(player).max(100),
    midfielders: z.array(player).max(100), attackers: z.array(player).max(100),
  }).nullish().transform((v) => v ?? null),
  registrationDate: date('Registration date'),
  status: z.enum(['Pending', 'Approved', 'Rejected']),
}).superRefine((team, ctx) => {
  if (!team.squad) return;
  const listed = Object.values(team.squad).flat().map((entry) => entry.toLowerCase());
  if (new Set(listed).size !== listed.length) {
    ctx.addIssue({ code: 'custom', path: ['squad'], message: 'Each player can be listed in one position only.' });
  }
  if (listed.length > team.totalPlayers) {
    ctx.addIssue({ code: 'custom', path: ['squad'], message: 'The squad list has more players than the total player count.' });
  }
});
export const teamStatusSchema = z.object({ status: z.enum(['Pending', 'Approved', 'Rejected']) });

export const coachSchema = z.object({
  teamId: id('team'), role: z.enum(['Head Coach', 'Assistant Coach']),
  fullName: text('Full name', 120, 2), phone: optionalPhone('Phone number'), email: optionalEmail,
}).refine((c) => c.role !== 'Head Coach' || c.phone, { path: ['phone'], message: 'A head coach needs a phone number.' });

const lineup = z.object({
  homeFormation: z.string().trim().max(20).optional(), awayFormation: z.string().trim().max(20).optional(),
  homeStarters: z.array(player).max(11, 'A starting line-up has at most 11 players.'),
  awayStarters: z.array(player).max(11, 'A starting line-up has at most 11 players.'),
  homeSubstitutes: z.array(player).max(15).optional(), awaySubstitutes: z.array(player).max(15).optional(),
}).nullish().transform((v) => v ?? null);

export const fixtureSchema = z.object({
  competitionId: id('competition'),
  round: text('Competition round', 60),
  stage: z.enum(['Round-Robin', 'Group Stage', 'Knockout']),
  homeTeamId: id('home team'), awayTeamId: id('away team'), stadiumId: id('stadium'),
  date: date('Match date'), kickoffTime: time,
  status: z.enum(['Scheduled', 'Upcoming', 'Live']),
  referee: optionalText('Referee', 120), lineup,
}).refine((f) => f.homeTeamId !== f.awayTeamId, { path: ['awayTeamId'], message: 'Home and away must be different teams.' });

export const fixtureUpdateSchema = z.object({
  stadiumId: id('stadium'), date: date('Match date'), kickoffTime: time,
  status: z.enum(['Scheduled', 'Upcoming', 'Live', 'Postponed', 'Cancelled']),
  referee: optionalText('Referee', 120), changeReason: optionalText('Reason', 300), lineup,
  publishAnnouncement: z.boolean(),
});

export const conflictSchema = z.object({
  fixtureId: z.uuid().optional(), homeTeamId: id('home team'), awayTeamId: id('away team'),
  stadiumId: id('stadium'), date: date('Match date'), kickoffTime: time,
});

export const generateSchema = z.object({
  competitionId: id('competition'),
  division: z.enum(['all', 'Division 1', 'Division 2', 'Division 3']),
  startDate: date('Start date'),
  kickoffTimes: z.array(time).min(1, 'Choose at least one kickoff time.').max(12).transform((t) => [...new Set(t)]),
  stadiumIds: ids.pipe(z.array(z.string()).min(1, 'Choose at least one stadium.')),
  groupCount: whole('Number of groups', 2, 8),
});

const optionalScore = z.number().int().min(0).max(99).nullish().transform((v) => v ?? null);
export const resultSchema = z.object({
  homeScore: whole('Home score', 0, 99), awayScore: whole('Away score', 0, 99),
  homePenalties: optionalScore, awayPenalties: optionalScore,
  goalScorers: z.array(z.object({
    teamId: z.uuid(), playerName: text('Goal scorer name', 120, 2), minute: whole('Goal minute', 1, 120),
  })).max(60),
  motmName: optionalText('Man of the match', 120), motmTeamId: z.uuid().nullish(),
  motmJersey: optionalText('Jersey number', 3),
  referee: optionalText('Referee', 120), matchNotes: optionalText('Match notes', 1000),
}).refine((r) => (r.homePenalties === null) === (r.awayPenalties === null), {
  path: ['homePenalties'], message: 'Enter the penalty score for both teams.',
}).refine((r) => r.homePenalties === null || r.homePenalties !== r.awayPenalties, {
  path: ['homePenalties'], message: 'A penalty shoot-out cannot end level.',
}).refine((r) => !r.motmName || r.motmTeamId, { path: ['motmTeamId'], message: 'Choose the team of the man of the match.' });

export const cardSchema = z.object({
  competitionId: id('competition'), matchId: id('match'), teamId: id('team'),
  playerName: text('Player name', 120, 2), jerseyNumber: optionalText('Jersey number', 3),
  cardType: z.enum(['Yellow', 'Red']), minute: whole('Minute', 1, 120),
  reason: optionalText('Reason', 300), date: date('Date'),
});

export const suspensionRulesSchema = z.object({
  yellowCardThreshold: whole('Yellow card threshold', 2, 10),
  yellowAccumulationBanMatches: whole('Yellow card ban', 1, 5),
  directRedBanMatches: whole('Red card ban', 1, 10), notes: optionalText('Notes', 1000),
});

export const announcementSchema = z.object({
  competitionId: id('competition'), title: text('Title', 200, 3),
  category: z.enum(['Competition Opening', 'Registration Deadline', 'League Regulations', 'Matchday', 'League Decision', 'Emergency', 'Fixture Change']),
  content: text('Notice details', 5000, 3), status: z.enum(['Draft', 'Published']),
});

const managerBase = z.object({
  fullName: text('Full name', 120, 2), email, phone: optionalPhone('Phone number'), status: accountStatus,
  districtIds: ids, competitionIds: ids,
});
export const newManagerSchema = managerBase.extend({ password: passwordSchema });
export const managerSchema = managerBase.extend({
  password: z.union([z.literal(''), passwordSchema]).optional().transform((v) => v || undefined),
});
export const managerStatusSchema = z.object({ status: accountStatus });

export const competitionSchema = z.object({
  name: text('Competition name', 120, 2), season: text('Season', 20),
  format: z.enum(['Round-Robin', 'Knockout', 'Group + Knockout']),
  status: z.enum(['Active', 'Registration Open', 'Upcoming', 'Completed']),
  startDate: date('Start date'), endDate: date('End date'),
  description: optionalText('Description', 1000), districtIds: ids, managerIds: ids,
}).refine((c) => c.endDate >= c.startDate, { path: ['endDate'], message: 'The end date must be on or after the start date.' });

export const districtSchema = z.object({
  name: text('District name', 120, 2),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, 'District code must be 2 to 6 letters or numbers.'),
  region: optionalText('Region', 120),
});

export const stadiumSchema = z.object({
  stadium: z.object({
    name: text('Stadium name', 120, 2), districtId: id('district'), location: optionalText('Location', 200),
    capacity: whole('Capacity', 0, 200000), surface: z.enum(['Natural Turf', 'Hybrid Grass', 'FIFA Pro Turf']),
    floodlights: z.boolean(), status: z.enum(['Operational', 'Maintenance', 'Reserved']),
  }),
  contact: z.object({
    fullName: text('Contact name', 120, 2), email: optionalEmail, phone: optionalPhone('Contact phone number'),
    status: accountStatus,
  }).nullable(),
});

export const settingsSchema = z.object({
  currentSeason: text('Season', 20),
  matchDurationMinutes: whole('Match duration', 20, 240), minBufferMinutes: whole('Buffer', 0, 240),
  minPlayersPerTeam: whole('Minimum players', 1, 100), maxPlayersPerTeam: whole('Maximum players', 1, 100),
  publicPortalEnabled: z.boolean(), autoPublishFixtureChanges: z.boolean(),
}).refine((s) => s.maxPlayersPerTeam >= s.minPlayersPerTeam, {
  path: ['maxPlayersPerTeam'], message: 'Maximum players must be at least the minimum.',
});
