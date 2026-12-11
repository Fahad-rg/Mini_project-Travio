import { COST_PER_KM, DEFAULT_FOOD_PER_DAY } from '@/constants/config';
import { roadKm, travelCost, travelMins } from '@/lib/distance';
import {
  DaySummary,
  Place,
  Preferences,
  RouteOverrides,
  ScheduledStop,
  Stop,
  TripSummary,
  Warning,
} from '@/types';

export { RouteOverrides };

/**
 * Converts a 24-hour "HH:mm" time string to integer minutes from midnight (0..1439).
 */
export function timeStringToMinutes(timeStr: string): number {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const [hStr, mStr] = timeStr.split(':');
  const h = parseInt(hStr ?? '0', 10);
  const m = parseInt(mStr ?? '0', 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(24 * 60 - 1, h * 60 + m));
}

/**
 * Converts minutes from midnight into a 24-hour "HH:mm" string.
 */
export function minutesToTimeString(minutes: number): string {
  const normalized = Math.max(0, Math.floor(minutes));
  const h = Math.floor(normalized / 60) % 24;
  const m = normalized % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(h)}:${pad(m)}`;
}

/**
 * Returns remaining budget category based on percentage of original budget remaining.
 * - 'green': >= 30% remaining
 * - 'amber': > 0% and < 30% remaining
 * - 'red': <= 0% remaining (over budget)
 */
export function getBudgetStatus(
  remainingBudget: number,
  totalBudget: number
): 'green' | 'amber' | 'red' {
  if (totalBudget <= 0 || remainingBudget <= 0) {
    return 'red';
  }
  const percent = (remainingBudget / totalBudget) * 100;
  if (percent >= 30) {
    return 'green';
  }
  return 'amber';
}

/**
 * Formats total minutes into a human-readable duration string e.g. "5h 49m" or "45m".
 */
export function formatDurationMins(totalMins: number): string {
  if (totalMins <= 0) return '0m';
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

import { formatINR, formatTime12h } from './format';
export { formatINR };

/**
 * Maps to Indian Rupee symbol ₹.
 */
export function getCurrencySymbol(_currency?: string): string {
  return '₹';
}

/**
 * Formats an amount using Indian Rupee formatINR (e.g. ₹1,25,000).
 */
export function formatCurrency(amount: number, _currency?: string): string {
  return formatINR(amount);
}


/**
 * Pure calculation engine for evaluating a trip plan.
 *
 * Computes:
 * - entryCost: Sum of entry fees across all stops
 * - travelCost: Travel cost based on roadKm * costPerKm between consecutive stops within each day
 * - foodCost: foodPerDay * number of days that have planned stops
 * - time: Visit minutes (with customVisitMins support) + travel minutes
 * - Clock arrival and departure times per stop beginning at dayStart
 * - remainingBudget: budget - totalCost
 * - Warnings:
 *   - OVER_BUDGET
 *   - DAY_TIME_EXCEEDED (departure past dayEnd)
 *   - ARRIVES_AFTER_CLOSING (names the place)
 *   - BEFORE_OPENING (includes waiting minutes)
 */
export function calculateTrip(
  places: Place[],
  stops: Stop[],
  prefs: Preferences,
  routeOverrides?: RouteOverrides
): TripSummary {
  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));
  const warnings: Warning[] = [];

  // Determine total days to evaluate (at least prefs.days, or max stop day)
  const maxStopDay = stops.reduce((max, s) => Math.max(max, s.day), 0);
  const totalDays = Math.max(prefs.days, maxStopDay);

  // Group stops by day, sorted by order
  const stopsByDay = new Map<number, Stop[]>();
  for (let d = 1; d <= totalDays; d++) {
    stopsByDay.set(d, []);
  }

  for (const stop of stops) {
    if (!stopsByDay.has(stop.day)) {
      stopsByDay.set(stop.day, []);
    }
    stopsByDay.get(stop.day)!.push(stop);
  }

  let totalEntryCost = 0;
  let totalTravelCost = 0;
  let totalVisitMins = 0;
  let totalTravelMins = 0;
  let totalKm = 0;
  let daysWithStopsCount = 0;

  const perDay: DaySummary[] = [];

  for (let d = 1; d <= totalDays; d++) {
    const rawDayStops = stopsByDay.get(d) ?? [];
    // Sort stops within day by order ascending
    const dayStops = [...rawDayStops].sort((a, b) => a.order - b.order);

    if (dayStops.length > 0) {
      daysWithStopsCount++;
    }

    let currentTimeMins = timeStringToMinutes(prefs.dayStart);
    let dayVisitMins = 0;
    let dayTravelMins = 0;
    let dayKm = 0;
    let dayTravelCost = 0;
    let dayEntryCost = 0;
    const scheduledStops: ScheduledStop[] = [];

    for (let i = 0; i < dayStops.length; i++) {
      const stop = dayStops[i];
      const place = placesMap.get(stop.placeId);

      if (!place) {
        continue;
      }

      let legDistanceFromPrev = 0;
      let legMinsFromPrev = 0;

      // Travel from previous stop within the same day
      if (i > 0) {
        const prevStop = dayStops[i - 1];
        const prevPlace = placesMap.get(prevStop.placeId);

        if (prevPlace) {
          const legKey = `${prevPlace.id}->${place.id}`;
          const legOverride = routeOverrides?.legs?.[legKey];

          const legDistance = legOverride !== undefined ? legOverride.distanceKm : roadKm(prevPlace, place);
          const legMins =
            legOverride !== undefined
              ? legOverride.durationMins
              : travelMins(legDistance, prefs.travelMode);
          const legCost =
            routeOverrides?.costPerKm !== undefined
              ? Math.round(legDistance * routeOverrides.costPerKm)
              : travelCost(legDistance, prefs.travelMode);

          legDistanceFromPrev = Number(legDistance.toFixed(2));
          legMinsFromPrev = legMins;
          dayKm += legDistance;
          dayTravelMins += legMins;
          dayTravelCost += legCost;
          currentTimeMins += legMins;
        }
      }

      const arrivalMins = currentTimeMins;
      const arrivalTimeStr = minutesToTimeString(arrivalMins);

      // Check operating hours only when explicit HH:mm timings exist
      const hasOpenTime = Boolean(place.openTime && place.openTime.includes(':'));
      const hasCloseTime = Boolean(place.closeTime && place.closeTime.includes(':'));
      const openTimeMins = hasOpenTime ? timeStringToMinutes(place.openTime!) : 0;
      const closeTimeMins = hasCloseTime ? timeStringToMinutes(place.closeTime!) : 24 * 60;

      // Check closedDays warning if startDate is provided
      if (prefs.startDate && place.closedDays && place.closedDays.length > 0) {
        // Date for day d (d is 1-indexed)
        const [yearStr, monthStr, dayStr] = prefs.startDate.split('T')[0].split('-');
        const y = parseInt(yearStr ?? '2026', 10);
        const m = parseInt(monthStr ?? '1', 10) - 1;
        const startDayNum = parseInt(dayStr ?? '1', 10);
        const stopDate = new Date(y, m, startDayNum + (d - 1));
        const dayOfWeek = stopDate.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat

        if (place.closedDays.includes(dayOfWeek)) {
          const DAY_NAMES = [
            'Sunday',
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
          ];
          warnings.push({
            type: 'CLOSED_ON_DAY',
            message: `${place.name} is usually closed on ${DAY_NAMES[dayOfWeek]} (Day ${d}).`,
            placeId: place.id,
            day: d,
          });
        }
      }

      let effectiveVisitStartMins = arrivalMins;

      if (hasOpenTime && arrivalMins < openTimeMins) {
        const waitingMinutes = openTimeMins - arrivalMins;
        warnings.push({
          type: 'BEFORE_OPENING',
          message: `Arrival at ${place.name} (${formatTime12h(arrivalTimeStr)}) is before opening time (${formatTime12h(place.openTime)}). Waiting ${waitingMinutes} min.`,
          placeId: place.id,
          day: d,
        });
        // Tourist waits until opening time before starting visit
        effectiveVisitStartMins = openTimeMins;
      }

      if (hasCloseTime && arrivalMins >= closeTimeMins) {
        warnings.push({
          type: 'ARRIVES_AFTER_CLOSING',
          message: `Arrival at ${place.name} (${formatTime12h(arrivalTimeStr)}) is after closing time (${formatTime12h(place.closeTime)}).`,
          placeId: place.id,
          day: d,
        });
      }

      const visitDuration = stop.customVisitMins ?? place.avgVisitMins;
      const departureMins = effectiveVisitStartMins + visitDuration;
      const departureTimeStr = minutesToTimeString(departureMins);
      const memberCount = Math.max(1, Math.round(prefs.members ?? 1));

      currentTimeMins = departureMins;
      dayVisitMins += visitDuration;
      dayEntryCost += place.entryFee * memberCount;

      scheduledStops.push({
        placeId: place.id,
        arrival: arrivalTimeStr,
        departure: departureTimeStr,
        ...(i > 0
          ? {
              distanceKmFromPrev: legDistanceFromPrev,
              travelMinsFromPrev: legMinsFromPrev,
            }
          : {}),
      });
    }

    // Check if day schedule exceeds target dayEnd
    const dayEndMins = timeStringToMinutes(prefs.dayEnd);
    if (dayStops.length > 0 && currentTimeMins > dayEndMins) {
      warnings.push({
        type: 'DAY_TIME_EXCEEDED',
        message: `Day ${d} finishes at ${formatTime12h(minutesToTimeString(currentTimeMins))}, exceeding target end time ${formatTime12h(prefs.dayEnd)}.`,
        day: d,
      });
    }

    totalEntryCost += dayEntryCost;
    totalTravelCost += dayTravelCost;
    totalVisitMins += dayVisitMins;
    totalTravelMins += dayTravelMins;
    totalKm += dayKm;

    perDay.push({
      day: d,
      visitMins: dayVisitMins,
      travelMins: dayTravelMins,
      km: Number(dayKm.toFixed(2)),
      cost: dayEntryCost + dayTravelCost,
      stops: scheduledStops,
    });
  }

  // foodCost = foodPerDay * number of days that have stops * members
  const memberCount = Math.max(1, Math.round(prefs.members ?? 1));
  const effectiveFoodPerDay =
    routeOverrides?.customFoodPerDay ?? prefs.foodPerDay ?? DEFAULT_FOOD_PER_DAY;
  const foodCost = effectiveFoodPerDay * daysWithStopsCount * memberCount;

  const totalCost = totalEntryCost + totalTravelCost + foodCost;
  const remainingBudget = prefs.budget - totalCost;

  if (totalCost > prefs.budget) {
    warnings.unshift({
      type: 'OVER_BUDGET',
      message: `Total trip cost (${formatINR(totalCost)}) exceeds budget (${formatINR(prefs.budget)}) by ${formatINR(totalCost - prefs.budget)}.`,
    });
  }

  return {
    totalCost,
    entryCost: totalEntryCost,
    travelCost: totalTravelCost,
    foodCost,
    totalMins: totalVisitMins + totalTravelMins,
    visitMins: totalVisitMins,
    travelMins: totalTravelMins,
    totalKm: Number(totalKm.toFixed(2)),
    placeCount: stops.length,
    remainingBudget,
    warnings,
    perDay,
  };
}
