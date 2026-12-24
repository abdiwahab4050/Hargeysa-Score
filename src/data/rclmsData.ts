import {
  ActivityLog,
  Announcement,
  CoachRecord,
  Competition,
  ConflictCheckResult,
  DisciplinaryRecord,
  District,
  Division,
  Fixture,
  LeagueManager,
  Stadium,
  StadiumAdmin,
  StandingsRow,
  SuspensionRules,
  SystemSettings,
  Team,
} from '../types/rclms';

export const DIVISIONS: Division[] = ['Division 1', 'Division 2', 'Division 3'];

export function offsetDateStr(daysOffset: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export interface MatchDayMeta {
  dateStr: string;
  title: string;
  subtitle: string;
  isToday: boolean;
  isTomorrow: boolean;
}

export function getMatchDayMeta(dateStr: string): MatchDayMeta {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return {
      dateStr,
      title: dateStr,
      subtitle: '',
      isToday: false,
      isTomorrow: false,
    };
  }
  const [y, m, d] = parts;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  const dayName = target.toLocaleDateString('en-US', { weekday: 'long' });
  const formattedDate = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (diffDays === 0) {
    return {
      dateStr,
      title: 'Today',
      subtitle: `${dayName}, ${formattedDate}`,
      isToday: true,
      isTomorrow: false,
    };
  }
  if (diffDays === 1) {
    return {
      dateStr,
      title: 'Tomorrow',
      subtitle: `${dayName}, ${formattedDate}`,
      isToday: false,
      isTomorrow: true,
    };
  }
  if (diffDays === -1) {
    return {
      dateStr,
      title: `Yesterday · ${dayName}, ${formattedDate}`,
      subtitle: dateStr,
      isToday: false,
      isTomorrow: false,
    };
  }
  return {
    dateStr,
    title: `${dayName}, ${formattedDate}`,
    subtitle: dateStr,
    isToday: false,
    isTomorrow: false,
  };
}

export function groupFixturesByDay(
  list: Fixture[],
  order: 'asc' | 'desc' = 'asc'
): { meta: MatchDayMeta; matches: Fixture[] }[] {
  const map = new Map<string, Fixture[]>();
  for (const f of list) {
    const arr = map.get(f.date) || [];
    arr.push(f);
    map.set(f.date, arr);
  }
  const sortedDates = Array.from(map.keys()).sort((a, b) =>
    order === 'asc' ? a.localeCompare(b) : b.localeCompare(a)
  );
  return sortedDates.map((dateStr) => ({
    meta: getMatchDayMeta(dateStr),
    matches: (map.get(dateStr) || []).slice().sort((a, b) =>
      order === 'asc'
        ? a.kickoffTime.localeCompare(b.kickoffTime)
        : b.kickoffTime.localeCompare(a.kickoffTime)
    ),
  }));
}

export function parseJerseyNumbers(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of input.split(/[\s,;]+/)) {
    const clean = part.replace(/^#/, '').trim();
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    result.push(clean);
  }
  return result;
}

export function parseSquadEntries(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const segment of input.split(/[,;\n]+/)) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    // If segment is only jersey numbers separated by spaces (e.g. "1 13 25" or "#1 #13"), split each number.
    const isNumbersOnly = /^(#?\d+\s+)+#?\d+$/.test(trimmed);
    const items = isNumbersOnly
      ? trimmed.split(/\s+/).map((n) => n.replace(/^#/, '').trim())
      : [trimmed.replace(/^#(\d+)$/, '$1')];
    for (const item of items) {
      if (!item) continue;
      const key = item.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export function formatSquadEntry(entry: string): string {
  const trimmed = entry.trim();
  if (!trimmed) return '';
  const bare = trimmed.replace(/^#/, '');
  return /^\d+$/.test(bare) ? `#${bare}` : trimmed;
}

export const HARGEISASCORE_IMAGES = {
  hero: '/src/assets/images/hero_ramadan_cup_1797511263360.jpg',
  stadiums: {
    'std-1': '/src/assets/images/stadium_central_arena_1797511263987.jpg',
    'std-2': '/src/assets/images/stadium_district_park_1797511264134.jpg',
    'std-3': '/src/assets/images/stadium_coastal_ground_1797511264417.jpg',
    'std-4': '/src/assets/images/stadium_district_park_1797511264134.jpg',
  } as Record<string, string>,
};

export const INITIAL_SYSTEM_ADMIN = {
  fullName: 'System Admin',
  email: 'admin@hargeisascore.org',
  defaultPassword: 'Admin@Hargeisa2026',
};

export const DEFAULT_MANAGER_PASSWORDS: Record<string, string> = {
  'a.warsame@hargeisascore.org': 'Manager@2026',
  'k.nur@hargeisascore.org': 'Manager@2026',
  'i.gedi@hargeisascore.org': 'Manager@2026',
  'f.farah@hargeisascore.org': 'Manager@2026',
};

export const INITIAL_DISTRICTS: District[] = [
  { id: 'dist-1', name: 'Maxamed Mooge District', code: 'MMD', region: 'Southern Zone' },
  { id: 'dist-2', name: 'Xawaadle District', code: 'XWD', region: 'Central Zone' },
  { id: 'dist-3', name: 'Dhalinta District', code: 'DHL', region: 'Northern Zone' },
  { id: 'dist-4', name: 'Guryo-Samo District', code: 'GUR', region: 'Eastern Zone' },
];

export const INITIAL_STADIUMS: Stadium[] = [
  {
    id: 'std-1',
    name: 'Maxamed Mooge Stadium',
    districtId: 'dist-1',
    location: 'Maxamed Mooge Avenue, Hargeisa',
    capacity: 18500,
    surface: 'Hybrid Grass',
    floodlights: true,
    status: 'Operational',
    adminId: 'sa-1',
  },
  {
    id: 'std-2',
    name: 'Xawaadle Stadium',
    districtId: 'dist-2',
    location: 'Xawaadle Main Road, Hargeisa',
    capacity: 9400,
    surface: 'FIFA Pro Turf',
    floodlights: true,
    status: 'Operational',
    adminId: 'sa-2',
  },
  {
    id: 'std-3',
    name: 'Dhalinta Stadium',
    districtId: 'dist-3',
    location: 'Dhalinta Youth Boulevard, Hargeisa',
    capacity: 11400,
    surface: 'Natural Turf',
    floodlights: true,
    status: 'Operational',
    adminId: 'sa-3',
  },
  {
    id: 'std-4',
    name: 'Guryo-Samo Stadium',
    districtId: 'dist-4',
    location: 'Guryo-Samo Sports Complex, Hargeisa',
    capacity: 7800,
    surface: 'FIFA Pro Turf',
    floodlights: true,
    status: 'Operational',
    adminId: 'sa-4',
  },
];

export const INITIAL_STADIUM_ADMINS: StadiumAdmin[] = [
  {
    id: 'sa-1',
    fullName: 'Tariq Al-Mansoor',
    email: 'tariq.mansoor@stadiums.hargeisascore.org',
    phone: '+252 63 540 1120',
    stadiumId: 'std-1',
    status: 'Active',
    lastActive: `${offsetDateStr(-1)} 21:15`,
  },
  {
    id: 'sa-2',
    fullName: 'Hassan Farah Warsame',
    email: 'hassan.warsame@stadiums.hargeisascore.org',
    phone: '+252 63 540 2294',
    stadiumId: 'std-2',
    status: 'Active',
    lastActive: `${offsetDateStr(-1)} 19:40`,
  },
  {
    id: 'sa-3',
    fullName: 'Yusuf Ibrahim Duale',
    email: 'yusuf.duale@stadiums.hargeisascore.org',
    phone: '+252 63 540 3381',
    stadiumId: 'std-3',
    status: 'Active',
    lastActive: `${offsetDateStr(-2)} 22:05`,
  },
  {
    id: 'sa-4',
    fullName: 'Nadia Omar Shire',
    email: 'nadia.shire@stadiums.hargeisascore.org',
    phone: '+252 63 540 4419',
    stadiumId: 'std-4',
    status: 'Active',
    lastActive: `${offsetDateStr(-2)} 16:20`,
  },
];

export const INITIAL_COMPETITIONS: Competition[] = [
  {
    id: 'comp-1',
    name: 'Maxamed Mooge Stadium',
    season: '2027',
    format: 'Group + Knockout',
    districtIds: ['dist-1', 'dist-2', 'dist-3', 'dist-4'],
    managerIds: ['mgr-1'],
    status: 'Active',
    startDate: offsetDateStr(-14),
    endDate: offsetDateStr(16),
    description:
      'HargeisaScore 2027 championship hosted at Maxamed Mooge Stadium, bringing together approved district clubs under evening floodlights.',
  },
  {
    id: 'comp-2',
    name: 'Xawaadle Stadium',
    season: '2027',
    format: 'Round-Robin',
    districtIds: ['dist-1', 'dist-2'],
    managerIds: ['mgr-2'],
    status: 'Active',
    startDate: offsetDateStr(-10),
    endDate: offsetDateStr(18),
    description:
      'HargeisaScore 2027 single-table round-robin league contested at Xawaadle Stadium.',
  },
  {
    id: 'comp-3',
    name: 'Dhalinta Stadium',
    season: '2027',
    format: 'Knockout',
    districtIds: ['dist-3', 'dist-4'],
    managerIds: ['mgr-3'],
    status: 'Registration Open',
    startDate: offsetDateStr(-4),
    endDate: offsetDateStr(20),
    description:
      'HargeisaScore 2027 knockout tournament contested at Dhalinta Stadium.',
  },
  {
    id: 'comp-4',
    name: 'Guryo-Samo Stadium',
    season: '2027',
    format: 'Group + Knockout',
    districtIds: ['dist-1', 'dist-4'],
    managerIds: ['mgr-4'],
    status: 'Active',
    startDate: offsetDateStr(-6),
    endDate: offsetDateStr(22),
    description:
      'HargeisaScore 2027 regional league hosted at Guryo-Samo Stadium across eastern and central clubs.',
  },
];

export const INITIAL_MANAGERS: LeagueManager[] = [
  {
    id: 'mgr-1',
    fullName: 'Abdirahman Warsame Ali',
    email: 'a.warsame@hargeisascore.org',
    phone: '+252 63 580 1012',
    assignedDistrictIds: ['dist-1'],
    assignedCompetitionIds: ['comp-1'],
    status: 'Active',
    joinedDate: '2026-11-15',
    passwordSet: true,
  },
  {
    id: 'mgr-2',
    fullName: 'Khadija Mohamed Nur',
    email: 'k.nur@hargeisascore.org',
    phone: '+252 63 580 2045',
    assignedDistrictIds: ['dist-2'],
    assignedCompetitionIds: ['comp-2'],
    status: 'Active',
    joinedDate: '2026-11-22',
    passwordSet: true,
  },
  {
    id: 'mgr-3',
    fullName: 'Ismail Abdullahi Gedi',
    email: 'i.gedi@hargeisascore.org',
    phone: '+252 63 580 3099',
    assignedDistrictIds: ['dist-3'],
    assignedCompetitionIds: ['comp-3'],
    status: 'Active',
    joinedDate: '2026-12-02',
    passwordSet: true,
  },
  {
    id: 'mgr-4',
    fullName: 'Fadumo Hassan Farah',
    email: 'f.farah@hargeisascore.org',
    phone: '+252 63 580 4120',
    assignedDistrictIds: ['dist-4'],
    assignedCompetitionIds: ['comp-4'],
    status: 'Active',
    joinedDate: '2026-12-05',
    passwordSet: true,
  },
];

export const INITIAL_TEAMS: Team[] = [
  {
    id: 'team-1',
    name: 'Al-Hilal Crescent FC',
    shortCode: 'HIL',
    logoPrimary: '#0F5132',
    logoSecondary: '#FFFFFF',
    districtId: 'dist-1',
    competitionId: 'comp-1',
    division: 'Division 1',
    headCoachName: 'Mahmoud Hassan Jama',
    headCoachPhone: '+252 63 411 8801',
    assistantCoachName: 'Faysal Abdi Omar',
    totalPlayers: 24,
    squadNumbers: {
      goalkeepers: ['1', '13', '25'],
      defenders: ['2', '3', '4', '5', '12', '15', '21', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '23'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-20),
    status: 'Approved',
  },
  {
    id: 'team-2',
    name: 'Xawaadle Falcons',
    shortCode: 'XWF',
    logoPrimary: '#0B192C',
    logoSecondary: '#D97706',
    districtId: 'dist-2',
    competitionId: 'comp-1',
    division: 'Division 1',
    headCoachName: 'Suleiman Farah Adan',
    headCoachPhone: '+252 63 411 8802',
    assistantCoachName: 'Liban Muse Egal',
    totalPlayers: 23,
    squadNumbers: {
      goalkeepers: ['1', '12', '24'],
      defenders: ['2', '3', '4', '5', '13', '16', '22'],
      midfielders: ['6', '8', '10', '14', '17', '18', '20', '23'],
      attackers: ['7', '9', '11', '15', '19'],
    },
    registrationDate: offsetDateStr(-19),
    status: 'Approved',
  },
  {
    id: 'team-3',
    name: 'Dhalinta United',
    shortCode: 'DHU',
    logoPrimary: '#1D395E',
    logoSecondary: '#38BDF8',
    districtId: 'dist-3',
    competitionId: 'comp-1',
    division: 'Division 2',
    headCoachName: 'Cabdiqani Yusuf Barre',
    headCoachPhone: '+252 63 411 8803',
    assistantCoachName: 'Kamaal Hassan',
    totalPlayers: 25,
    squadNumbers: {
      goalkeepers: ['1', '13', '26'],
      defenders: ['2', '3', '4', '5', '12', '15', '21', '24'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '22', '23'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-18),
    status: 'Approved',
  },
  {
    id: 'team-4',
    name: 'Guryo-Samo Athletic',
    shortCode: 'GSA',
    logoPrimary: '#146C43',
    logoSecondary: '#FACC15',
    districtId: 'dist-4',
    competitionId: 'comp-1',
    division: 'Division 2',
    headCoachName: 'Dahir Mohamed Elmi',
    headCoachPhone: '+252 63 411 8804',
    totalPlayers: 22,
    squadNumbers: {
      goalkeepers: ['1', '12'],
      defenders: ['2', '3', '4', '5', '13', '15', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '21'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-17),
    status: 'Approved',
  },
  {
    id: 'team-5',
    name: 'Maxamed Mooge Rovers',
    shortCode: 'MMR',
    logoPrimary: '#991B1B',
    logoSecondary: '#FFFFFF',
    districtId: 'dist-1',
    competitionId: 'comp-1',
    division: 'Division 3',
    headCoachName: 'Bashir Ahmed Geedi',
    headCoachPhone: '+252 63 411 8805',
    assistantCoachName: 'Nuh Abdi',
    totalPlayers: 21,
    squadNumbers: {
      goalkeepers: ['1', '13'],
      defenders: ['2', '3', '4', '5', '12', '15', '20'],
      midfielders: ['6', '8', '10', '14', '16', '18', '21'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-16),
    status: 'Approved',
  },
  {
    id: 'team-6',
    name: 'Medina Stars SC',
    shortCode: 'MED',
    logoPrimary: '#0F172A',
    logoSecondary: '#198754',
    districtId: 'dist-2',
    competitionId: 'comp-1',
    division: 'Division 3',
    headCoachName: 'Fuad Osman Hirsi',
    headCoachPhone: '+252 63 411 8806',
    totalPlayers: 24,
    squadNumbers: {
      goalkeepers: ['1', '12', '24'],
      defenders: ['2', '3', '4', '5', '13', '15', '21', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '23'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-15),
    status: 'Approved',
  },
  {
    id: 'team-7',
    name: 'East Ridge Wanderers',
    shortCode: 'ERW',
    logoPrimary: '#1E3A8A',
    logoSecondary: '#E2E8F0',
    districtId: 'dist-3',
    competitionId: 'comp-1',
    division: 'Division 2',
    headCoachName: 'Zakariye Ali Salad',
    headCoachPhone: '+252 63 411 8807',
    totalPlayers: 20,
    squadNumbers: {
      goalkeepers: ['1', '12'],
      defenders: ['2', '3', '4', '5', '13', '15', '20'],
      midfielders: ['6', '8', '10', '14', '16', '18'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-4),
    status: 'Pending',
  },
  {
    id: 'team-8',
    name: 'Green Valley Youth',
    shortCode: 'GVY',
    logoPrimary: '#065F46',
    logoSecondary: '#A7F3D0',
    districtId: 'dist-4',
    competitionId: 'comp-1',
    division: 'Division 3',
    headCoachName: 'Mukhtar Warsame',
    headCoachPhone: '+252 63 411 8808',
    totalPlayers: 19,
    squadNumbers: {
      goalkeepers: ['1', '12'],
      defenders: ['2', '3', '4', '5', '13', '15'],
      midfielders: ['6', '8', '10', '14', '16', '18'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-3),
    status: 'Pending',
  },
  {
    id: 'team-9',
    name: 'Civic Center FC',
    shortCode: 'CIV',
    logoPrimary: '#334155',
    logoSecondary: '#F8FAFC',
    districtId: 'dist-1',
    competitionId: 'comp-2',
    division: 'Division 1',
    headCoachName: 'Sharif Hassan Nur',
    headCoachPhone: '+252 63 411 8809',
    totalPlayers: 22,
    squadNumbers: {
      goalkeepers: ['1', '12'],
      defenders: ['2', '3', '4', '5', '13', '15', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '21'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-14),
    status: 'Approved',
  },
  {
    id: 'team-10',
    name: 'North Gate United',
    shortCode: 'NGU',
    logoPrimary: '#14532D',
    logoSecondary: '#FDE047',
    districtId: 'dist-2',
    competitionId: 'comp-2',
    division: 'Division 1',
    headCoachName: 'Ilyas Omar Mire',
    headCoachPhone: '+252 63 411 8810',
    totalPlayers: 23,
    squadNumbers: {
      goalkeepers: ['1', '12', '24'],
      defenders: ['2', '3', '4', '5', '13', '15', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '23'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-13),
    status: 'Approved',
  },
  {
    id: 'team-11',
    name: 'Jigjiga Yar Warriors',
    shortCode: 'JYW',
    logoPrimary: '#0F5132',
    logoSecondary: '#FDE047',
    districtId: 'dist-3',
    competitionId: 'comp-3',
    division: 'Division 1',
    headCoachName: 'Maxamed Cali Qalinle',
    headCoachPhone: '+252 63 411 8811',
    totalPlayers: 21,
    squadNumbers: {
      goalkeepers: ['1', '13'],
      defenders: ['2', '3', '4', '5', '12', '15', '20'],
      midfielders: ['6', '8', '10', '14', '16', '18', '21'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-10),
    status: 'Approved',
  },
  {
    id: 'team-12',
    name: '26 June Athletic',
    shortCode: 'J26',
    logoPrimary: '#0B192C',
    logoSecondary: '#38BDF8',
    districtId: 'dist-3',
    competitionId: 'comp-3',
    division: 'Division 2',
    headCoachName: 'Cabdiraxmaan Cilmi',
    headCoachPhone: '+252 63 411 8812',
    totalPlayers: 22,
    squadNumbers: {
      goalkeepers: ['1', '12'],
      defenders: ['2', '3', '4', '5', '13', '15', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '21'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-9),
    status: 'Approved',
  },
  {
    id: 'team-13',
    name: 'Guryo-Samo Stars',
    shortCode: 'GSS',
    logoPrimary: '#146C43',
    logoSecondary: '#FFFFFF',
    districtId: 'dist-4',
    competitionId: 'comp-4',
    division: 'Division 1',
    headCoachName: 'Axmed Xasan Boobe',
    headCoachPhone: '+252 63 411 8813',
    totalPlayers: 24,
    squadNumbers: {
      goalkeepers: ['1', '12', '24'],
      defenders: ['2', '3', '4', '5', '13', '15', '21', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '23'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-10),
    status: 'Approved',
  },
  {
    id: 'team-14',
    name: 'Ibrahim Kodbur FC',
    shortCode: 'KOD',
    logoPrimary: '#1E293B',
    logoSecondary: '#10B981',
    districtId: 'dist-1',
    competitionId: 'comp-4',
    division: 'Division 1',
    headCoachName: 'Siciid Cabdi Xirsi',
    headCoachPhone: '+252 63 411 8814',
    totalPlayers: 23,
    squadNumbers: {
      goalkeepers: ['1', '12', '24'],
      defenders: ['2', '3', '4', '5', '13', '15', '22'],
      midfielders: ['6', '8', '10', '14', '16', '18', '20', '23'],
      attackers: ['7', '9', '11', '17', '19'],
    },
    registrationDate: offsetDateStr(-9),
    status: 'Approved',
  },
];

export const INITIAL_COACHES: CoachRecord[] = [
  { id: 'c-1', fullName: 'Mahmoud Hassan Jama', phone: '+252 63 411 8801', email: 'm.jama@alhilal.club', teamId: 'team-1', role: 'Head Coach' },
  { id: 'c-2', fullName: 'Faysal Abdi Omar', phone: '+252 63 411 8811', teamId: 'team-1', role: 'Assistant Coach' },
  { id: 'c-3', fullName: 'Suleiman Farah Adan', phone: '+252 63 411 8802', email: 's.adan@falcons.club', teamId: 'team-2', role: 'Head Coach' },
  { id: 'c-4', fullName: 'Liban Muse Egal', phone: '+252 63 411 8812', teamId: 'team-2', role: 'Assistant Coach' },
  { id: 'c-5', fullName: 'Cabdiqani Yusuf Barre', phone: '+252 63 411 8803', teamId: 'team-3', role: 'Head Coach' },
  { id: 'c-6', fullName: 'Dahir Mohamed Elmi', phone: '+252 63 411 8804', teamId: 'team-4', role: 'Head Coach' },
  { id: 'c-7', fullName: 'Bashir Ahmed Geedi', phone: '+252 63 411 8805', teamId: 'team-5', role: 'Head Coach' },
  { id: 'c-8', fullName: 'Fuad Osman Hirsi', phone: '+252 63 411 8806', teamId: 'team-6', role: 'Head Coach' },
  { id: 'c-9', fullName: 'Sharif Hassan Nur', phone: '+252 63 411 8809', teamId: 'team-9', role: 'Head Coach' },
  { id: 'c-10', fullName: 'Ilyas Omar Mire', phone: '+252 63 411 8810', teamId: 'team-10', role: 'Head Coach' },
  { id: 'c-11', fullName: 'Maxamed Cali Qalinle', phone: '+252 63 411 8811', teamId: 'team-11', role: 'Head Coach' },
  { id: 'c-12', fullName: 'Cabdiraxmaan Cilmi', phone: '+252 63 411 8812', teamId: 'team-12', role: 'Head Coach' },
  { id: 'c-13', fullName: 'Axmed Xasan Boobe', phone: '+252 63 411 8813', teamId: 'team-13', role: 'Head Coach' },
  { id: 'c-14', fullName: 'Siciid Cabdi Xirsi', phone: '+252 63 411 8814', teamId: 'team-14', role: 'Head Coach' },
];

export const INITIAL_FIXTURES: Fixture[] = [
  {
    id: 'fix-1',
    competitionId: 'comp-1',
    round: 'Matchday 1',
    formatStage: 'Group Stage',
    homeTeamId: 'team-1',
    awayTeamId: 'team-2',
    stadiumId: 'std-1',
    date: offsetDateStr(-5),
    kickoffTime: '20:30',
    status: 'Played',
    referee: 'Mustafe Ahmed Rooble',
    homeScore: 2,
    awayScore: 1,
    goalScorers: [
      { id: 'g-1', playerName: 'Yassin Omar', teamId: 'team-1', minute: 23 },
      { id: 'g-2', playerName: 'Abdikadir Muse', teamId: 'team-2', minute: 54 },
      { id: 'g-3', playerName: 'Yassin Omar', teamId: 'team-1', minute: 81 },
    ],
    manOfTheMatch: { playerName: 'Yassin Omar', teamId: 'team-1', jerseyNumber: '9' },
    matchNotes: 'High-tempo opener under full floodlights; 14,200 spectators recorded.',
    updatedAt: `${offsetDateStr(-5)} 22:45`,
  },
  {
    id: 'fix-2',
    competitionId: 'comp-1',
    round: 'Matchday 1',
    formatStage: 'Group Stage',
    homeTeamId: 'team-3',
    awayTeamId: 'team-4',
    stadiumId: 'std-1',
    date: offsetDateStr(-4),
    kickoffTime: '21:00',
    status: 'Played',
    referee: 'Cumar Cabdi Warsame',
    homeScore: 1,
    awayScore: 1,
    goalScorers: [
      { id: 'g-4', playerName: 'Hamza Duale', teamId: 'team-3', minute: 38 },
      { id: 'g-5', playerName: 'Saacid Elmi', teamId: 'team-4', minute: 76 },
    ],
    manOfTheMatch: { playerName: 'Saacid Elmi', teamId: 'team-4', jerseyNumber: '10' },
    matchNotes: 'Balanced tactical contest on natural turf.',
    updatedAt: `${offsetDateStr(-4)} 23:10`,
  },
  {
    id: 'fix-3',
    competitionId: 'comp-1',
    round: 'Matchday 1',
    formatStage: 'Group Stage',
    homeTeamId: 'team-5',
    awayTeamId: 'team-6',
    stadiumId: 'std-1',
    date: offsetDateStr(-3),
    kickoffTime: '20:30',
    status: 'Played',
    referee: 'Khaalid Xasan Cilmi',
    homeScore: 0,
    awayScore: 3,
    goalScorers: [
      { id: 'g-6', playerName: 'Ismail Hirsi', teamId: 'team-6', minute: 14 },
      { id: 'g-7', playerName: 'Abdirizak Barre', teamId: 'team-6', minute: 42 },
      { id: 'g-8', playerName: 'Ismail Hirsi', teamId: 'team-6', minute: 68 },
    ],
    manOfTheMatch: { playerName: 'Ismail Hirsi', teamId: 'team-6', jerseyNumber: '11' },
    matchNotes: 'Clinical away display by Medina Stars SC.',
    updatedAt: `${offsetDateStr(-3)} 22:40`,
  },
  {
    id: 'fix-4',
    competitionId: 'comp-1',
    round: 'Matchday 2',
    formatStage: 'Group Stage',
    homeTeamId: 'team-2',
    awayTeamId: 'team-3',
    stadiumId: 'std-1',
    date: offsetDateStr(-2),
    kickoffTime: '20:30',
    status: 'Played',
    referee: 'Mustafe Ahmed Rooble',
    homeScore: 2,
    awayScore: 0,
    goalScorers: [
      { id: 'g-9', playerName: 'Abdikadir Muse', teamId: 'team-2', minute: 29 },
      { id: 'g-10', playerName: 'Najiib Adan', teamId: 'team-2', minute: 71 },
    ],
    manOfTheMatch: { playerName: 'Abdikadir Muse', teamId: 'team-2', jerseyNumber: '9' },
    matchNotes: 'Clean sheet victory for Xawaadle Falcons.',
    updatedAt: `${offsetDateStr(-2)} 22:35`,
  },
  {
    id: 'fix-5',
    competitionId: 'comp-1',
    round: 'Matchday 2',
    formatStage: 'Group Stage',
    homeTeamId: 'team-6',
    awayTeamId: 'team-1',
    stadiumId: 'std-1',
    date: offsetDateStr(-1),
    kickoffTime: '21:15',
    status: 'Played',
    referee: 'Cumar Cabdi Warsame',
    homeScore: 1,
    awayScore: 2,
    goalScorers: [
      { id: 'g-11', playerName: 'Ismail Hirsi', teamId: 'team-6', minute: 19 },
      { id: 'g-12', playerName: 'Yassin Omar', teamId: 'team-1', minute: 62 },
      { id: 'g-13', playerName: 'Salman Jama', teamId: 'team-1', minute: 88 },
    ],
    manOfTheMatch: { playerName: 'Salman Jama', teamId: 'team-1', jerseyNumber: '11' },
    matchNotes: 'Late winner keeps Al-Hilal Crescent unbeaten at the top.',
    updatedAt: `${offsetDateStr(-1)} 23:25`,
  },
  {
    id: 'fix-6',
    competitionId: 'comp-1',
    round: 'Matchday 2',
    formatStage: 'Group Stage',
    homeTeamId: 'team-4',
    awayTeamId: 'team-5',
    stadiumId: 'std-1',
    date: offsetDateStr(0),
    kickoffTime: '17:00',
    status: 'Played',
    referee: 'Khaalid Xasan Cilmi',
    homeScore: 3,
    awayScore: 1,
    goalScorers: [
      { id: 'g-14', playerName: 'Saacid Elmi', teamId: 'team-4', minute: 11 },
      { id: 'g-15', playerName: 'Guuleed Geedi', teamId: 'team-5', minute: 35 },
      { id: 'g-16', playerName: 'Saacid Elmi', teamId: 'team-4', minute: 65 },
      { id: 'g-17', playerName: 'Mawliid Shire', teamId: 'team-4', minute: 84 },
    ],
    manOfTheMatch: { playerName: 'Saacid Elmi', teamId: 'team-4', jerseyNumber: '10' },
    updatedAt: `${offsetDateStr(0)} 19:00`,
  },
  {
    id: 'fix-7',
    competitionId: 'comp-1',
    round: 'Matchday 3',
    formatStage: 'Group Stage',
    homeTeamId: 'team-1',
    awayTeamId: 'team-3',
    stadiumId: 'std-1',
    date: offsetDateStr(0),
    kickoffTime: '20:30',
    status: 'Upcoming',
    referee: 'Mustafe Ahmed Rooble',
    goalScorers: [],
    lineup: {
      homeFormation: '4-3-3',
      awayFormation: '4-2-3-1',
      homeStarters: [
        '#1 Ahmed Ali',
        '#2 Muse Warsame',
        '#4 Abdi Farah',
        '#5 Cabdi Noor',
        '#3 Xasan Cilmi',
        '#6 Ismail Omar',
        '#8 Liban Jama',
        '#10 Faysal Abdi',
        '#7 Khalid Nur',
        '#9 Yassin Omar',
        '#11 Salman Jama',
      ],
      awayStarters: [
        '#1 Maxamed Xasan',
        '#2 Yusuf Barre',
        '#4 Siciid Duale',
        '#5 Cumar Ali',
        '#3 Daahir Cabdi',
        '#6 Hamza Duale',
        '#8 Kamaal Hassan',
        '#10 Rashiid Muse',
        '#7 Naasir Farah',
        '#9 Axmed Shire',
        '#11 Bile Egal',
      ],
      homeSubstitutes: ['#13 Hassan Nur', '#14 Guuleed Geedi', '#17 Mawliid Ali', '#19 Sharmaarke Omar'],
      awaySubstitutes: ['#12 Zakariye Nur', '#15 Mustafe Warsame', '#18 Ciise Adan'],
    },
    updatedAt: `${offsetDateStr(0)} 20:30`,
  },
  {
    id: 'fix-8',
    competitionId: 'comp-1',
    round: 'Matchday 3',
    formatStage: 'Group Stage',
    homeTeamId: 'team-2',
    awayTeamId: 'team-6',
    stadiumId: 'std-1',
    date: offsetDateStr(1),
    kickoffTime: '20:30',
    status: 'Upcoming',
    referee: 'Cumar Cabdi Warsame',
    goalScorers: [],
    lineup: {
      homeFormation: '4-4-2',
      awayFormation: '4-3-3',
      homeStarters: [
        '#1 Nuh Farah',
        '#2 Jamaal Adan',
        '#4 Mahad Egal',
        '#5 Cabdixakiin Ali',
        '#3 Ciise Muse',
        '#6 Suleiman Omar',
        '#8 Maxamed Shire',
        '#10 Cabdiraxmaan Nur',
        '#7 Keyse Barre',
        '#9 Abdikadir Muse',
        '#11 Najiib Adan',
      ],
      awayStarters: [
        '#1 Cabdisalaan Hirsi',
        '#2 Xamse Osman',
        '#4 Saciid Geedi',
        '#5 Aadan Rooble',
        '#3 Farxaan Ali',
        '#6 Maxamuud Cilmi',
        '#8 Cabdirisaaq Nur',
        '#10 Yaasiin Barre',
        '#7 Abdirizak Barre',
        '#9 Mustafe Omar',
        '#11 Ismail Hirsi',
      ],
    },
    updatedAt: `${offsetDateStr(-1)} 10:00`,
  },
  {
    id: 'fix-9',
    competitionId: 'comp-1',
    round: 'Matchday 3',
    formatStage: 'Group Stage',
    homeTeamId: 'team-4',
    awayTeamId: 'team-1',
    stadiumId: 'std-1',
    date: offsetDateStr(2),
    kickoffTime: '21:00',
    status: 'Scheduled',
    goalScorers: [],
    updatedAt: `${offsetDateStr(-1)} 11:15`,
  },
  {
    id: 'fix-10',
    competitionId: 'comp-1',
    round: 'Matchday 4',
    formatStage: 'Group Stage',
    homeTeamId: 'team-5',
    awayTeamId: 'team-2',
    stadiumId: 'std-1',
    date: offsetDateStr(3),
    kickoffTime: '20:30',
    status: 'Scheduled',
    changeReason:
      'Rescheduled kickoff pending stadium floodlight inspection at Maxamed Mooge Stadium.',
    goalScorers: [],
    updatedAt: `${offsetDateStr(-1)} 16:45`,
  },
  {
    id: 'fix-11',
    competitionId: 'comp-2',
    round: 'Round 1',
    formatStage: 'Round-Robin',
    homeTeamId: 'team-9',
    awayTeamId: 'team-10',
    stadiumId: 'std-2',
    date: offsetDateStr(-2),
    kickoffTime: '19:45',
    status: 'Played',
    referee: 'Khaalid Xasan Cilmi',
    homeScore: 2,
    awayScore: 2,
    goalScorers: [
      { id: 'g-18', playerName: 'Axmed Nur', teamId: 'team-9', minute: 17 },
      { id: 'g-19', playerName: 'Cabdi Mire', teamId: 'team-10', minute: 49 },
      { id: 'g-20', playerName: 'Axmed Nur', teamId: 'team-9', minute: 74 },
      { id: 'g-21', playerName: 'Faysal Mire', teamId: 'team-10', minute: 90 },
    ],
    manOfTheMatch: { playerName: 'Axmed Nur', teamId: 'team-9', jerseyNumber: '7' },
    updatedAt: `${offsetDateStr(-2)} 21:55`,
  },
  {
    id: 'fix-12',
    competitionId: 'comp-2',
    round: 'Round 2',
    formatStage: 'Round-Robin',
    homeTeamId: 'team-10',
    awayTeamId: 'team-9',
    stadiumId: 'std-2',
    date: offsetDateStr(1),
    kickoffTime: '20:00',
    status: 'Upcoming',
    goalScorers: [],
    updatedAt: `${offsetDateStr(-1)} 09:30`,
  },
  {
    id: 'fix-13',
    competitionId: 'comp-3',
    round: 'Quarterfinal',
    formatStage: 'Knockout',
    homeTeamId: 'team-11',
    awayTeamId: 'team-12',
    stadiumId: 'std-3',
    date: offsetDateStr(2),
    kickoffTime: '20:30',
    status: 'Scheduled',
    goalScorers: [],
    updatedAt: `${offsetDateStr(-1)} 14:00`,
  },
  {
    id: 'fix-14',
    competitionId: 'comp-4',
    round: 'Matchday 1',
    formatStage: 'Group Stage',
    homeTeamId: 'team-13',
    awayTeamId: 'team-14',
    stadiumId: 'std-4',
    date: offsetDateStr(0),
    kickoffTime: '19:30',
    status: 'Upcoming',
    goalScorers: [],
    updatedAt: `${offsetDateStr(-1)} 15:10`,
  },
];

export const INITIAL_DISCIPLINARY: DisciplinaryRecord[] = [
  {
    id: 'disc-1',
    competitionId: 'comp-1',
    playerName: 'Abdikadir Muse',
    jerseyNumber: '9',
    teamId: 'team-2',
    matchId: 'fix-1',
    cardType: 'Yellow',
    minute: 61,
    reason: 'Late challenge on halfway line',
    date: offsetDateStr(-5),
  },
  {
    id: 'disc-2',
    competitionId: 'comp-1',
    playerName: 'Guuleed Geedi',
    jerseyNumber: '4',
    teamId: 'team-5',
    matchId: 'fix-3',
    cardType: 'Red',
    minute: 74,
    reason: 'Denial of an obvious goal-scoring opportunity',
    date: offsetDateStr(-3),
  },
  {
    id: 'disc-3',
    competitionId: 'comp-1',
    playerName: 'Salman Jama',
    jerseyNumber: '11',
    teamId: 'team-1',
    matchId: 'fix-5',
    cardType: 'Yellow',
    minute: 44,
    reason: 'Unsporting conduct / dissent',
    date: offsetDateStr(-1),
  },
  {
    id: 'disc-4',
    competitionId: 'comp-1',
    playerName: 'Hamza Duale',
    jerseyNumber: '8',
    teamId: 'team-3',
    matchId: 'fix-4',
    cardType: 'Yellow',
    minute: 68,
    reason: 'Reckless tackle',
    date: offsetDateStr(-2),
  },
  {
    id: 'disc-5',
    competitionId: 'comp-1',
    playerName: 'Mawliid Shire',
    jerseyNumber: '14',
    teamId: 'team-4',
    matchId: 'fix-6',
    cardType: 'Yellow',
    minute: 53,
    reason: 'Time wasting',
    date: offsetDateStr(0),
  },
  {
    id: 'disc-6',
    competitionId: 'comp-1',
    playerName: 'Abdirizak Barre',
    jerseyNumber: '7',
    teamId: 'team-6',
    matchId: 'fix-5',
    cardType: 'Red',
    minute: 89,
    reason: 'Second cautionable offence',
    date: offsetDateStr(-1),
  },
];

export const INITIAL_SUSPENSION_RULES: SuspensionRules = {
  yellowCardThreshold: 3,
  yellowAccumulationBanMatches: 1,
  directRedBanMatches: 2,
  notes:
    'Accumulating 3 yellow cards across the group stage triggers an automatic 1-match suspension. Direct red cards carry a minimum 2-match suspension subject to League Committee review.',
};

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    competitionId: 'comp-1',
    title: 'Fixture Change Notice: Maxamed Mooge Rovers vs Xawaadle Falcons Rescheduled',
    category: 'Fixture Change',
    content:
      'Matchday 4 fixture between Maxamed Mooge Rovers and Xawaadle Falcons has been scheduled for a revised slot while Maxamed Mooge Stadium completes lighting inspection.',
    status: 'Published',
    publishedAt: `${offsetDateStr(-1)} 16:50`,
    authorName: 'Abdirahman Warsame Ali',
    relatedMatchId: 'fix-10',
  },
  {
    id: 'ann-2',
    competitionId: 'comp-1',
    title: 'Matchday 3 Floodlight Arrival & Kit Guidelines',
    category: 'Matchday',
    content:
      'All participating clubs must arrive at Maxamed Mooge Stadium at least 60 minutes before kickoff. Team captains and head coaches must present the approved squad count sheet to the fourth official.',
    status: 'Published',
    publishedAt: `${offsetDateStr(-2)} 14:20`,
    authorName: 'Abdirahman Warsame Ali',
  },
  {
    id: 'ann-3',
    competitionId: 'comp-1',
    title: 'HargeisaScore 2027 Disciplinary & Tie-Breaker Regulations',
    category: 'League Regulations',
    content:
      'League standings are ranked by Total Points (Win 3, Draw 1, Loss 0), followed by Goal Difference and Goals Scored. Players receiving 3 cumulative yellow cards serve an automatic 1-match suspension.',
    status: 'Published',
    publishedAt: `${offsetDateStr(-14)} 09:00`,
    authorName: 'HargeisaScore Competition Secretariat',
  },
  {
    id: 'ann-4',
    competitionId: 'comp-3',
    title: 'Dhalinta Stadium Knockout Registration Open for 2027 Season',
    category: 'Registration Deadline',
    content:
      'District clubs intending to compete at Dhalinta Stadium in HargeisaScore 2027 must submit team registration and total player counts before kickoff.',
    status: 'Published',
    publishedAt: `${offsetDateStr(-3)} 12:00`,
    authorName: 'Ismail Abdullahi Gedi',
  },
  {
    id: 'ann-5',
    competitionId: 'comp-2',
    title: 'Xawaadle Stadium Round-Robin Matchday Schedule Confirmed',
    category: 'Matchday',
    content:
      'Supporters and visiting clubs at Xawaadle Stadium are reminded that gates open 90 minutes prior to evening kickoff under HargeisaScore 2027 regulations.',
    status: 'Published',
    publishedAt: `${offsetDateStr(-2)} 11:00`,
    authorName: 'Khadija Mohamed Nur',
  },
  {
    id: 'ann-6',
    competitionId: 'comp-4',
    title: 'Guryo-Samo Stadium Opening Matchday Notice',
    category: 'Competition Opening',
    content:
      'Guryo-Samo Stadium officially opens its HargeisaScore 2027 campaign today. Participating clubs must check in at the south technical gate before kickoff.',
    status: 'Published',
    publishedAt: `${offsetDateStr(-1)} 15:30`,
    authorName: 'Farah Hassan Farah',
  },
];

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'log-1',
    actor: 'Abdirahman Warsame Ali',
    actorRole: 'League Manager',
    action: 'Rescheduled fixture & published public notice',
    affectedRecord: 'Maxamed Mooge Rovers vs Xawaadle Falcons (Matchday 4)',
    category: 'Fixture',
    timestamp: `${offsetDateStr(-1)} 16:50`,
  },
  {
    id: 'log-2',
    actor: 'System Admin',
    actorRole: 'System Admin',
    action: 'Updated stadium status to Operational',
    affectedRecord: 'Guryo-Samo Stadium',
    category: 'Stadium',
    timestamp: `${offsetDateStr(-1)} 15:10`,
  },
  {
    id: 'log-3',
    actor: 'Khadija Mohamed Nur',
    actorRole: 'League Manager',
    action: 'Confirmed final match result (2-2)',
    affectedRecord: 'Civic Center FC vs North Gate United',
    category: 'Result',
    timestamp: `${offsetDateStr(-2)} 22:32`,
  },
  {
    id: 'log-4',
    actor: 'Abdirahman Warsame Ali',
    actorRole: 'League Manager',
    action: 'Logged disciplinary red card (89\')',
    affectedRecord: 'Abdirizak Barre · Medina Stars SC',
    category: 'Discipline',
    timestamp: `${offsetDateStr(-1)} 23:28`,
  },
  {
    id: 'log-5',
    actor: 'System Admin',
    actorRole: 'System Admin',
    action: 'Assigned competition access',
    affectedRecord: 'Ismail Abdullahi Gedi → Dhalinta Stadium',
    category: 'Manager',
    timestamp: `${offsetDateStr(-3)} 09:15`,
  },
];

export const INITIAL_SETTINGS: SystemSettings = {
  platformName: 'HargeisaScore',
  currentSeason: '2027',
  matchDurationMinutes: 90,
  minBufferMinutes: 30,
  publicPortalEnabled: true,
  autoPublishFixtureChanges: true,
  maxPlayersPerTeam: 28,
  minPlayersPerTeam: 15,
};

export function calculateStandings(
  competitionId: string,
  teams: Team[],
  fixtures: Fixture[],
  division: Division | 'all' = 'all'
): StandingsRow[] {
  const approvedTeams = teams.filter(
    (t) =>
      t.competitionId === competitionId &&
      t.status === 'Approved' &&
      (division === 'all' || t.division === division)
  );

  const completedFixtures = fixtures
    .filter(
      (f) =>
        f.competitionId === competitionId &&
        f.status === 'Played' &&
        typeof f.homeScore === 'number' &&
        typeof f.awayScore === 'number'
    )
    .sort((a, b) => `${a.date} ${a.kickoffTime}`.localeCompare(`${b.date} ${b.kickoffTime}`));

  const statsMap = new Map<
    string,
    {
      played: number;
      won: number;
      drawn: number;
      lost: number;
      gf: number;
      ga: number;
      points: number;
      form: ('W' | 'D' | 'L')[];
    }
  >();

  approvedTeams.forEach((team) => {
    statsMap.set(team.id, {
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
      form: [],
    });
  });

  completedFixtures.forEach((match) => {
    const home = statsMap.get(match.homeTeamId);
    const away = statsMap.get(match.awayTeamId);
    if (!home || !away) return;

    const hs = match.homeScore ?? 0;
    const as = match.awayScore ?? 0;

    home.played += 1;
    away.played += 1;
    home.gf += hs;
    home.ga += as;
    away.gf += as;
    away.ga += hs;

    if (hs > as) {
      home.won += 1;
      home.points += 3;
      home.form.push('W');
      away.lost += 1;
      away.form.push('L');
    } else if (hs < as) {
      away.won += 1;
      away.points += 3;
      away.form.push('W');
      home.lost += 1;
      home.form.push('L');
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
      home.form.push('D');
      away.form.push('D');
    }
  });

  const rows: StandingsRow[] = approvedTeams.map((team) => {
    const s = statsMap.get(team.id)!;
    return {
      position: 0,
      team,
      played: s.played,
      won: s.won,
      drawn: s.drawn,
      lost: s.lost,
      gf: s.gf,
      ga: s.ga,
      gd: s.gf - s.ga,
      points: s.points,
      form: s.form.slice(-5),
    };
  });

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.team.name.localeCompare(b.team.name);
  });

  return rows.map((row, index) => ({ ...row, position: index + 1 }));
}

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function checkFixtureConflict(params: {
  fixtureId?: string;
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: string;
  date: string;
  kickoffTime: string;
  fixtures: Fixture[];
  teams: Team[];
  stadiums: Stadium[];
  windowMinutes?: number;
}): ConflictCheckResult {
  const {
    fixtureId,
    homeTeamId,
    awayTeamId,
    stadiumId,
    date,
    kickoffTime,
    fixtures,
    teams,
    stadiums,
    windowMinutes = 120,
  } = params;

  const teamConflicts: string[] = [];
  const stadiumConflicts: string[] = [];
  const targetMin = toMinutes(kickoffTime);

  const selectedStadium = stadiums.find((s) => s.id === stadiumId);
  if (selectedStadium && selectedStadium.status === 'Maintenance') {
    stadiumConflicts.push(
      `${selectedStadium.name} is currently under Maintenance and cannot host scheduled fixtures.`
    );
  }

  const sameDayFixtures = fixtures.filter(
    (f) => f.id !== fixtureId && f.date === date
  );

  for (const existing of sameDayFixtures) {
    const existingMin = toMinutes(existing.kickoffTime);
    const overlaps = Math.abs(existingMin - targetMin) < windowMinutes;
    if (!overlaps) continue;

    const existingHome = teams.find((t) => t.id === existing.homeTeamId)?.name || 'Home Team';
    const existingAway = teams.find((t) => t.id === existing.awayTeamId)?.name || 'Away Team';

    if (
      existing.homeTeamId === homeTeamId ||
      existing.awayTeamId === homeTeamId
    ) {
      const teamName = teams.find((t) => t.id === homeTeamId)?.name || 'Home team';
      teamConflicts.push(
        `${teamName} is already scheduled (${existingHome} vs ${existingAway} at ${existing.kickoffTime}).`
      );
    }

    if (
      existing.homeTeamId === awayTeamId ||
      existing.awayTeamId === awayTeamId
    ) {
      const teamName = teams.find((t) => t.id === awayTeamId)?.name || 'Away team';
      teamConflicts.push(
        `${teamName} is already scheduled (${existingHome} vs ${existingAway} at ${existing.kickoffTime}).`
      );
    }

    if (existing.stadiumId === stadiumId) {
      const stdName = selectedStadium?.name || 'Selected stadium';
      stadiumConflicts.push(
        `${stdName} already hosts ${existingHome} vs ${existingAway} at ${existing.kickoffTime}.`
      );
    }
  }

  const candidateSlots = ['17:30', '19:30', '20:30', '21:45', '22:30'];
  const suggestedSlots = candidateSlots.filter((slot) => {
    const slotMin = toMinutes(slot);
    return !sameDayFixtures.some((existing) => {
      const existingMin = toMinutes(existing.kickoffTime);
      const overlaps = Math.abs(existingMin - slotMin) < windowMinutes;
      if (!overlaps) return false;
      const involvesTeam =
        existing.homeTeamId === homeTeamId ||
        existing.awayTeamId === homeTeamId ||
        existing.homeTeamId === awayTeamId ||
        existing.awayTeamId === awayTeamId;
      const involvesStadium = existing.stadiumId === stadiumId;
      return involvesTeam || involvesStadium;
    });
  });

  const availableStadiumIds = stadiums
    .filter((std) => {
      if (std.status === 'Maintenance') return false;
      return !sameDayFixtures.some(
        (existing) =>
          existing.stadiumId === std.id &&
          Math.abs(toMinutes(existing.kickoffTime) - targetMin) < windowMinutes
      );
    })
    .map((s) => s.id);

  return {
    hasConflict: teamConflicts.length > 0 || stadiumConflicts.length > 0,
    teamConflicts,
    stadiumConflicts,
    suggestedSlots,
    availableStadiumIds,
  };
}

export interface TopScorerSummary {
  playerName: string;
  teamId: string;
  teamName: string;
  shortCode: string;
  logoPrimary: string;
  logoSecondary: string;
  goals: number;
  matchesScored: number;
}

export function getTopScorers(
  competitionId: string | 'all',
  fixtures: Fixture[],
  teams: Team[],
  division: Division | 'all' = 'all'
): TopScorerSummary[] {
  const allowedTeamIds =
    division === 'all'
      ? null
      : new Set(teams.filter((t) => t.division === division).map((t) => t.id));
  const map = new Map<string, { playerName: string; teamId: string; goals: number; matchIds: Set<string> }>();

  fixtures
    .filter(
      (f) =>
        (competitionId === 'all' || f.competitionId === competitionId) &&
        f.status === 'Played'
    )
    .forEach((f) => {
      f.goalScorers.forEach((g) => {
        if (allowedTeamIds && !allowedTeamIds.has(g.teamId)) return;
        const key = `${g.playerName.trim().toLowerCase()}__${g.teamId}`;
        const existing = map.get(key);
        if (existing) {
          existing.goals += 1;
          existing.matchIds.add(f.id);
        } else {
          map.set(key, {
            playerName: g.playerName,
            teamId: g.teamId,
            goals: 1,
            matchIds: new Set([f.id]),
          });
        }
      });
    });

  return Array.from(map.values())
    .map((entry) => {
      const team = teams.find((t) => t.id === entry.teamId);
      return {
        playerName: entry.playerName,
        teamId: entry.teamId,
        teamName: team?.name || 'Unknown Club',
        shortCode: team?.shortCode || 'CLB',
        logoPrimary: team?.logoPrimary || '#0B192C',
        logoSecondary: team?.logoSecondary || '#FFFFFF',
        goals: entry.goals,
        matchesScored: entry.matchIds.size,
      };
    })
    .sort((a, b) => b.goals - a.goals || a.playerName.localeCompare(b.playerName));
}
