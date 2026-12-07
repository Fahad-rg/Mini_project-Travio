import { DayWeather, Place, Preferences, Stop } from '@/types';

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  localName: string;
  name: string;
}

export type AdvisorySeverity = 'emergency' | 'warning' | 'info';

export interface TripAdvisory {
  id: string;
  severity: AdvisorySeverity;
  day?: number;
  title: string;
  description: string;
}

export interface EmergencyHelpline {
  label: string;
  number: string;
  icon: 'shield-checkmark-outline' | 'medkit-outline' | 'call-outline' | 'compass-outline';
}

export const INDIA_EMERGENCY_HELPLINES: readonly EmergencyHelpline[] = [
  { label: 'Emergency', number: '112', icon: 'shield-checkmark-outline' },
  { label: 'Police', number: '100', icon: 'call-outline' },
  { label: 'Ambulance', number: '108', icon: 'medkit-outline' },
  { label: 'Tourist Helpline', number: '1363', icon: 'compass-outline' },
] as const;

const holidayCache = new Map<number, PublicHoliday[]>();

export function clearHolidayCache(): void {
  holidayCache.clear();
}

/**
 * Built-in recurring Indian & Karnataka public holidays used as an offline-safe
 * fallback if the live Nager.Date holiday API is unreachable.
 */
function getFallbackHolidaysForYear(year: number): PublicHoliday[] {
  return [
    { date: `${year}-01-01`, localName: "New Year's Day", name: "New Year's Day" },
    { date: `${year}-01-26`, localName: 'Republic Day', name: 'Republic Day' },
    { date: `${year}-05-01`, localName: 'May Day', name: 'Labour Day' },
    { date: `${year}-08-15`, localName: 'Independence Day', name: 'Independence Day' },
    { date: `${year}-10-02`, localName: 'Gandhi Jayanti', name: 'Gandhi Jayanti' },
    { date: `${year}-11-01`, localName: 'Karnataka Rajyotsava', name: 'Karnataka Formation Day' },
    { date: `${year}-12-25`, localName: 'Christmas Day', name: 'Christmas Day' },
  ];
}

/**
 * Fetches live public holidays for India for the given year from the free,
 * keyless Nager.Date API, merging with local fallback holidays and caching in memory.
 */
export async function fetchIndianPublicHolidays(year: number): Promise<PublicHoliday[]> {
  if (holidayCache.has(year)) {
    return holidayCache.get(year)!;
  }

  const fallback = getFallbackHolidaysForYear(year);
  const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/IN`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      return fallback;
    }

    const raw = (await response.json()) as Array<{
      date?: string;
      localName?: string;
      name?: string;
    }>;
    if (!Array.isArray(raw)) {
      return fallback;
    }

    const byDate = new Map<string, PublicHoliday>();
    for (const h of fallback) {
      byDate.set(h.date, h);
    }
    for (const item of raw) {
      if (item && typeof item.date === 'string' && typeof item.name === 'string') {
        byDate.set(item.date, {
          date: item.date,
          localName: typeof item.localName === 'string' ? item.localName : item.name,
          name: item.name,
        });
      }
    }

    const merged = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    holidayCache.set(year, merged);
    return merged;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeoutId);
  }
}

function formatDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveTripDayDate(startDate: string | undefined, day: number): Date {
  const base = startDate ? new Date(startDate) : new Date();
  const validBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const result = new Date(validBase);
  result.setDate(validBase.getDate() + (day - 1));
  return result;
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Computes real-time holiday, place-closure, and severe-weather emergency advisories
 * for the user's active itinerary.
 */
export function buildTripAdvisories(params: {
  stops: Stop[];
  placesMap: Map<string, Place>;
  preferences: Preferences;
  weatherByDay?: Record<number, DayWeather>;
  holidays?: PublicHoliday[];
}): TripAdvisory[] {
  const { stops, placesMap, preferences, weatherByDay, holidays } = params;
  const advisories: TripAdvisory[] = [];
  const totalDays = Math.max(1, preferences.days || 1);

  const holidayByDate = new Map<string, PublicHoliday>();
  for (const h of holidays ?? getFallbackHolidaysForYear(new Date().getFullYear())) {
    holidayByDate.set(h.date, h);
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const tripDate = resolveTripDayDate(preferences.startDate, day);
    const ymd = formatDateYmd(tripDate);
    const dayOfWeek = tripDate.getDay();

    // 1. Public Holiday check
    const holiday = holidayByDate.get(ymd);
    if (holiday) {
      advisories.push({
        id: `adv_holiday_${day}_${ymd}`,
        severity: 'warning',
        day,
        title: `Public Holiday on Day ${day}: ${holiday.localName}`,
        description:
          'Expect higher crowds at popular attractions; government museums and banks may have restricted hours.',
      });
    }

    // 2. Severe Weather / Emergency Weather check
    const weather = weatherByDay?.[day];
    if (weather) {
      const isStorm = weather.weatherCode >= 95;
      const isHeavyRain = weather.precipitationProbability >= 75;
      if (isStorm || isHeavyRain) {
        advisories.push({
          id: `adv_weather_${day}`,
          severity: isStorm ? 'emergency' : 'warning',
          day,
          title: isStorm
            ? `Severe Weather Alert on Day ${day}: ${weather.weatherCondition}`
            : `Heavy Rain Advisory on Day ${day} (${weather.precipitationProbability}%)`,
          description: isStorm
            ? 'Thunderstorm forecast — avoid beaches, cliffs, and open hilltops; prefer indoor stops and keep emergency numbers handy.'
            : 'High chance of rain — carry rain gear and consider swapping outdoor beaches/parks for indoor museums or temples.',
        });
      }
    }

    // 3. Weekly Place Closure check for scheduled stops
    const dayStops = stops.filter((s) => s.day === day);
    for (const stop of dayStops) {
      const place = placesMap.get(stop.placeId);
      if (place?.closedDays && place.closedDays.includes(dayOfWeek)) {
        advisories.push({
          id: `adv_closed_${day}_${place.id}`,
          severity: 'warning',
          day,
          title: `${place.name} may be closed on Day ${day}`,
          description: `Typically closed on ${WEEKDAY_NAMES[dayOfWeek]}s — consider moving this stop to another day.`,
        });
      }
    }
  }

  return advisories;
}
