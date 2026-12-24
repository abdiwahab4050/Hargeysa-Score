import type { Fixture } from '@/types/league';

/** Kickoff times are entered and shown in Hargeisa time, wherever the server or viewer is. */
const UTC_OFFSET = '+03:00';
const OFFSET_MS = 3 * 60 * 60 * 1000;

const local = (instant: Date) => new Date(instant.getTime() + OFFSET_MS).toISOString();

export const toKickoffInstant = (date: string, time: string) => `${date}T${time}:00${UTC_OFFSET}`;
export const localDate = (instant: Date | string) => local(new Date(instant)).slice(0, 10);
export const localTime = (instant: Date | string) => local(new Date(instant)).slice(11, 16);
export const localDateTime = (instant: Date | string) => `${localDate(instant)} ${localTime(instant)}`;

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const offsetDateStr = (daysOffset: number) => addDays(localDate(new Date()), daysOffset);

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
  const target = new Date(Date.UTC(y, m - 1, d));
  const today = new Date(`${localDate(new Date())}T00:00:00Z`);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  const dayName = target.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const formattedDate = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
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

