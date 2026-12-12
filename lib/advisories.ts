import { DayWeather, Place, Preferences, Stop, Warning } from '@/types';

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  localName: string;
  name: string;
}

export type AdvisorySeverity = 'emergency' | 'warning' | 'info';

export type AdvisoryIssueType =
  | 'holiday'
  | 'weather'
  | 'closed'
  | 'after_closing'
  | 'before_opening'
  | 'day_exceeded';

export interface TripAdvisory {
  id: string;
  severity: AdvisorySeverity;
  day?: number;
  placeId?: string;
  issueType?: AdvisoryIssueType;
  title: string;
  description: string;
  actionType?: 'rearrange';
  actionLabel?: string;
  suggestedDay?: number;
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
  warnings?: Warning[];
}): TripAdvisory[] {
  const { stops, placesMap, preferences, weatherByDay, holidays, warnings } = params;
  const advisories: TripAdvisory[] = [];
  const maxStopDay = stops.reduce((max, s) => Math.max(max, s.day), 1);
  const totalDays = Math.max(1, preferences.days || 1, maxStopDay);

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
        issueType: 'holiday',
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
          issueType: 'weather',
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
        let suggestedDay: number | undefined;
        let suggestedWeekdayName: string | undefined;
        for (let altDay = 1; altDay <= totalDays; altDay += 1) {
          if (altDay === day) continue;
          const altDow = resolveTripDayDate(preferences.startDate, altDay).getDay();
          if (!place.closedDays.includes(altDow)) {
            suggestedDay = altDay;
            suggestedWeekdayName = WEEKDAY_NAMES[altDow];
            break;
          }
        }

        advisories.push({
          id: `adv_closed_${day}_${place.id}`,
          severity: 'warning',
          day,
          placeId: place.id,
          issueType: 'closed',
          suggestedDay,
          actionType: 'rearrange',
          actionLabel: 'Rearrange',
          title: `${place.name} may be closed on Day ${day}`,
          description: suggestedDay
            ? `Typically closed on ${WEEKDAY_NAMES[dayOfWeek]}s — tap Rearrange to move it to Day ${suggestedDay} (${suggestedWeekdayName}).`
            : `Typically closed on ${WEEKDAY_NAMES[dayOfWeek]}s — tap Rearrange to move this stop to another day or adjust timing.`,
        });
      }
    }
  }

  // 4. Live Timing Conflicts (after closing, before opening, or day overrun) with Rearrange option
  const seenIds = new Set(advisories.map((a) => a.id));
  for (const w of warnings ?? []) {
    if (w.day === undefined) continue;
    if (w.type === 'ARRIVES_AFTER_CLOSING' && w.placeId) {
      const placeName = placesMap.get(w.placeId)?.name ?? 'Stop';
      const id = `adv_timing_close_${w.day}_${w.placeId}`;
      if (!seenIds.has(id)) {
        seenIds.add(id);
        advisories.push({
          id,
          severity: 'warning',
          day: w.day,
          placeId: w.placeId,
          issueType: 'after_closing',
          actionType: 'rearrange',
          actionLabel: 'Rearrange',
          title: `Timing conflict on Day ${w.day}: ${placeName}`,
          description: `${w.message} Tap Rearrange to adjust Day ${w.day} or move to another day.`,
        });
      }
    } else if (w.type === 'BEFORE_OPENING' && w.placeId) {
      const placeName = placesMap.get(w.placeId)?.name ?? 'Stop';
      const id = `adv_timing_open_${w.day}_${w.placeId}`;
      if (!seenIds.has(id)) {
        seenIds.add(id);
        advisories.push({
          id,
          severity: 'warning',
          day: w.day,
          placeId: w.placeId,
          issueType: 'before_opening',
          actionType: 'rearrange',
          actionLabel: 'Rearrange',
          title: `Early arrival on Day ${w.day}: ${placeName}`,
          description: `${w.message} Tap Rearrange to optimize Day ${w.day} opening hours.`,
        });
      }
    } else if (w.type === 'DAY_TIME_EXCEEDED') {
      const id = `adv_timing_day_${w.day}`;
      if (!seenIds.has(id)) {
        seenIds.add(id);
        advisories.push({
          id,
          severity: 'warning',
          day: w.day,
          issueType: 'day_exceeded',
          actionType: 'rearrange',
          actionLabel: 'Rearrange',
          title: `Day ${w.day} schedule runs past end time`,
          description: `${w.message} Tap Rearrange to reorder Day ${w.day} or move a stop to another day.`,
        });
      }
    }
  }

  return advisories;
}
