import { resolveTripDayDate } from '@/lib/advisories';
import { roadKm, travelMins } from '@/lib/distance';
import { timeStringToMinutes } from '@/lib/tripCalc';
import { Place, Preferences, Stop } from '@/types';

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type ItineraryRow =
  | { kind: 'day_header'; day: number; key: string }
  | { kind: 'stop'; stop: Stop; key: string };

/**
 * Reindexes `order` contiguously (0, 1, 2, ...) within each day independently
 * without modifying stops on any unaffected day.
 */
export function reindexStopsPerDay(stops: Stop[]): Stop[] {
  const days = Array.from(new Set(stops.map((s) => s.day))).sort((a, b) => a - b);
  const result: Stop[] = [];
  for (const day of days) {
    const dayStops = stops
      .filter((s) => s.day === day)
      .sort((a, b) => a.order - b.order);
    dayStops.forEach((stop, idx) => {
      result.push({ ...stop, day, order: idx });
    });
  }
  return result;
}

/**
 * Builds the flat list of rows (day headers + stop rows) for Itinerary's DraggableFlatList.
 * Keeps keys stable (`stop-${placeId}` when unique across days) so cross-day drags
 * do not flash or remount cards, and renders headers for empty days so any day is a drop target.
 */
export function buildItineraryRows(
  stops: Stop[],
  totalDays: number
): { rows: ItineraryRow[]; showDayHeaders: boolean } {
  const orderedStops = [...stops].sort((a, b) => a.day - b.day || a.order - b.order);
  const maxStopDay = orderedStops.reduce((max, s) => Math.max(max, s.day), 1);
  const effectiveTotalDays = Math.max(1, totalDays, maxStopDay);
  const showDayHeaders = effectiveTotalDays > 1 || maxStopDay > 1;

  const idCounts = new Map<string, number>();
  for (const stop of orderedStops) {
    idCounts.set(stop.placeId, (idCounts.get(stop.placeId) ?? 0) + 1);
  }

  const keyForStop = (stop: Stop): string =>
    (idCounts.get(stop.placeId) ?? 0) <= 1
      ? `stop-${stop.placeId}`
      : `stop-${stop.placeId}-d${stop.day}`;

  if (!showDayHeaders) {
    return {
      showDayHeaders: false,
      rows: orderedStops.map((stop) => ({
        kind: 'stop',
        stop,
        key: keyForStop(stop),
      })),
    };
  }

  const stopsByDay = new Map<number, Stop[]>();
  for (let d = 1; d <= effectiveTotalDays; d += 1) {
    stopsByDay.set(d, []);
  }
  for (const stop of orderedStops) {
    const list = stopsByDay.get(stop.day);
    if (list) {
      list.push(stop);
    } else {
      stopsByDay.set(stop.day, [stop]);
    }
  }

  const rows: ItineraryRow[] = [];
  for (let d = 1; d <= effectiveTotalDays; d += 1) {
    rows.push({ kind: 'day_header', day: d, key: `header-day-${d}` });
    const dayStops = stopsByDay.get(d) ?? [];
    for (const stop of dayStops) {
      rows.push({ kind: 'stop', stop, key: keyForStop(stop) });
    }
  }

  return { showDayHeaders: true, rows };
}

/**
 * Resolves the updated `Stop[]` list immediately after a drag-and-drop operation.
 *
 * Strictly preserves the exact stop sequence of every day NOT involved in the drag:
 * - Removing a stop from Day X leaves Day X's remaining stops in order.
 * - Inserting at Day Y places the stop at the exact dropped position with `day: Y`.
 * - Untouched days (e.g. Day 2 when dragging from Day 1 -> Day 3) are completely unaffected.
 * - Closed / out-of-hours drops are always allowed so user agency is respected.
 */
export function resolveStopsAfterDrag(
  rows: ItineraryRow[],
  _fromIndex: number,
  toIndex: number
): Stop[] {
  const hasHeaders = rows.some((r) => r.kind === 'day_header');
  if (!hasHeaders) {
    return rows
      .filter((r): r is Extract<ItineraryRow, { kind: 'stop' }> => r.kind === 'stop')
      .map((r, idx) => ({ ...r.stop, order: idx }));
  }

  const movedRow = rows[toIndex];
  const movedPlaceId = movedRow?.kind === 'stop' ? movedRow.stop.placeId : undefined;

  const firstHeader = rows.find(
    (r): r is Extract<ItineraryRow, { kind: 'day_header' }> => r.kind === 'day_header'
  );
  let activeDay = firstHeader?.day ?? 1;

  const stopsByDay = new Map<number, Stop[]>();

  rows.forEach((row, index) => {
    if (row.kind === 'day_header') {
      activeDay = row.day;
      if (!stopsByDay.has(activeDay)) {
        stopsByDay.set(activeDay, []);
      }
      return;
    }

    const bucket = stopsByDay.get(activeDay) ?? [];
    const updatedStop: Stop = {
      ...row.stop,
      day: activeDay,
      order: bucket.length,
    };

    const existingIdx = bucket.findIndex((s) => s.placeId === updatedStop.placeId);
    if (existingIdx !== -1) {
      // If the dragged stop landed on a day that already contains the same placeId,
      // prefer the freshly dropped stop at its chosen index instead of creating a duplicate.
      if (index === toIndex && updatedStop.placeId === movedPlaceId) {
        bucket.splice(existingIdx, 1);
        bucket.push(updatedStop);
      }
    } else {
      bucket.push(updatedStop);
    }

    stopsByDay.set(activeDay, bucket);
  });

  const flatStops: Stop[] = [];
  const sortedDays = Array.from(stopsByDay.keys()).sort((a, b) => a - b);
  for (const day of sortedDays) {
    const dayStops = stopsByDay.get(day) ?? [];
    dayStops.forEach((stop, idx) => {
      flatStops.push({ ...stop, day, order: idx });
    });
  }

  return flatStops;
}

export interface DayTimingScore {
  afterClosingCount: number;
  beforeOpeningCount: number;
  beforeOpeningWaitMins: number;
  overrunMins: number;
  totalTravelKm: number;
  finishMins: number;
}

/**
 * Evaluates a single day's stop ordering against opening/closing windows and `dayEnd`.
 */
export function evaluateSingleDayTimings(
  dayStops: Stop[],
  placesMap: Map<string, Place>,
  preferences: Preferences
): DayTimingScore {
  if (dayStops.length === 0) {
    const startMins = timeStringToMinutes(preferences.dayStart || '09:00');
    return {
      afterClosingCount: 0,
      beforeOpeningCount: 0,
      beforeOpeningWaitMins: 0,
      overrunMins: 0,
      totalTravelKm: 0,
      finishMins: startMins,
    };
  }

  let currentMins = timeStringToMinutes(preferences.dayStart || '09:00');
  const dayEndMins = timeStringToMinutes(preferences.dayEnd || '19:00');
  let afterClosingCount = 0;
  let beforeOpeningCount = 0;
  let beforeOpeningWaitMins = 0;
  let totalTravelKm = 0;

  for (let i = 0; i < dayStops.length; i += 1) {
    const stop = dayStops[i];
    const place = placesMap.get(stop.placeId);
    if (!place) continue;

    if (i > 0) {
      const prevPlace = placesMap.get(dayStops[i - 1].placeId);
      if (prevPlace) {
        const legKm = roadKm(prevPlace, place);
        totalTravelKm += legKm;
        currentMins += travelMins(legKm, preferences.travelMode);
      }
    }

    const arrivalMins = currentMins;
    const hasOpen = Boolean(place.openTime && place.openTime.includes(':'));
    const hasClose = Boolean(place.closeTime && place.closeTime.includes(':'));
    const openMins = hasOpen ? timeStringToMinutes(place.openTime!) : 0;
    const closeMins = hasClose ? timeStringToMinutes(place.closeTime!) : 24 * 60;

    let effectiveStart = arrivalMins;
    if (hasOpen && arrivalMins < openMins) {
      beforeOpeningCount += 1;
      beforeOpeningWaitMins += openMins - arrivalMins;
      effectiveStart = openMins;
    }
    if (hasClose && arrivalMins >= closeMins) {
      afterClosingCount += 1;
    }

    const visitMins = stop.customVisitMins ?? place.avgVisitMins;
    currentMins = effectiveStart + visitMins;
  }

  return {
    afterClosingCount,
    beforeOpeningCount,
    beforeOpeningWaitMins,
    overrunMins: Math.max(0, currentMins - dayEndMins),
    totalTravelKm: Number(totalTravelKm.toFixed(2)),
    finishMins: currentMins,
  };
}

function isBetterTimingScore(a: DayTimingScore, b: DayTimingScore): boolean {
  if (a.afterClosingCount !== b.afterClosingCount) {
    return a.afterClosingCount < b.afterClosingCount;
  }
  const aExceeds = a.overrunMins > 0 ? 1 : 0;
  const bExceeds = b.overrunMins > 0 ? 1 : 0;
  if (aExceeds !== bExceeds) return aExceeds < bExceeds;
  if (a.overrunMins !== b.overrunMins) return a.overrunMins < b.overrunMins;
  if (a.beforeOpeningCount !== b.beforeOpeningCount) {
    return a.beforeOpeningCount < b.beforeOpeningCount;
  }
  if (a.beforeOpeningWaitMins !== b.beforeOpeningWaitMins) {
    return a.beforeOpeningWaitMins < b.beforeOpeningWaitMins;
  }
  return a.totalTravelKm < b.totalTravelKm;
}

function findOptimalOrderForDay(
  dayStops: Stop[],
  placesMap: Map<string, Place>,
  preferences: Preferences
): { stops: Stop[]; score: DayTimingScore } {
  const baseScore = evaluateSingleDayTimings(dayStops, placesMap, preferences);
  if (dayStops.length <= 1) {
    return { stops: dayStops, score: baseScore };
  }

  if (dayStops.length <= 7) {
    let bestOrder = dayStops;
    let bestScore = baseScore;
    const current: Stop[] = [];
    const used = new Array<boolean>(dayStops.length).fill(false);

    const permute = () => {
      if (current.length === dayStops.length) {
        const candidate = current.map((s, idx) => ({ ...s, order: idx }));
        const score = evaluateSingleDayTimings(candidate, placesMap, preferences);
        if (isBetterTimingScore(score, bestScore)) {
          bestScore = score;
          bestOrder = candidate;
        }
        return;
      }

      for (let i = 0; i < dayStops.length; i += 1) {
        if (used[i]) continue;
        used[i] = true;
        current.push(dayStops[i]);
        permute();
        current.pop();
        used[i] = false;
      }
    };

    permute();
    return { stops: bestOrder, score: bestScore };
  }

  // Fallback heuristic for large single-day lists (>7 stops)
  const sorted = [...dayStops].sort((a, b) => {
    const pA = placesMap.get(a.placeId);
    const pB = placesMap.get(b.placeId);
    const openA = pA?.openTime ? timeStringToMinutes(pA.openTime) : 0;
    const openB = pB?.openTime ? timeStringToMinutes(pB.openTime) : 0;
    if (openA !== openB) return openA - openB;
    const closeA = pA?.closeTime ? timeStringToMinutes(pA.closeTime) : 24 * 60;
    const closeB = pB?.closeTime ? timeStringToMinutes(pB.closeTime) : 24 * 60;
    return closeA - closeB;
  });
  const candidate = sorted.map((s, idx) => ({ ...s, order: idx }));
  const sortedScore = evaluateSingleDayTimings(candidate, placesMap, preferences);
  return isBetterTimingScore(sortedScore, baseScore)
    ? { stops: candidate, score: sortedScore }
    : { stops: dayStops, score: baseScore };
}

export interface MoveDayOption {
  targetDay: number;
  weekdayName: string;
  isOpenOnDay: boolean;
  fitsTiming: boolean;
  score: DayTimingScore;
  resultingDayStops: Stop[];
}

export interface RearrangePlan {
  sourceDay: number;
  targetPlace?: Place;
  currentDayScore: DayTimingScore;
  reorderedSameDayStops: Stop[];
  reorderedSameDayScore: DayTimingScore;
  sameDayImproves: boolean;
  moveOptions: MoveDayOption[];
}

/**
 * Generates surgical rearrange options for a Live Advisory closed-day or timing conflict.
 * Reordering stays isolated to `sourceDay`; moving a stop affects ONLY `sourceDay` and `targetDay`.
 */
export function buildRearrangePlan(params: {
  stops: Stop[];
  sourceDay: number;
  targetPlaceId?: string;
  placesMap: Map<string, Place>;
  preferences: Preferences;
}): RearrangePlan {
  const { stops, sourceDay, targetPlaceId, placesMap, preferences } = params;
  const maxStopDay = stops.reduce((max, s) => Math.max(max, s.day), 1);
  const totalDays = Math.max(1, preferences.days || 1, maxStopDay);

  const sourceDayStops = stops
    .filter((s) => s.day === sourceDay)
    .sort((a, b) => a.order - b.order);

  const currentDayScore = evaluateSingleDayTimings(sourceDayStops, placesMap, preferences);
  const optimalSameDay = findOptimalOrderForDay(sourceDayStops, placesMap, preferences);

  const orderChanged = optimalSameDay.stops.some(
    (s, idx) => s.placeId !== sourceDayStops[idx]?.placeId
  );
  const sameDayImproves =
    orderChanged && isBetterTimingScore(optimalSameDay.score, currentDayScore);

  const effectiveMovePlaceId =
    targetPlaceId ?? sourceDayStops[sourceDayStops.length - 1]?.placeId;
  const stopToMove = effectiveMovePlaceId
    ? sourceDayStops.find((s) => s.placeId === effectiveMovePlaceId)
    : undefined;
  const targetPlace = stopToMove ? placesMap.get(stopToMove.placeId) : undefined;

  const moveOptions: MoveDayOption[] = [];

  if (stopToMove) {
    for (let d = 1; d <= totalDays; d += 1) {
      if (d === sourceDay) continue;

      const tripDate = resolveTripDayDate(preferences.startDate, d);
      const dayOfWeek = tripDate.getDay();
      const weekdayName = WEEKDAY_NAMES[dayOfWeek] ?? 'Day';
      const isOpenOnDay = !(targetPlace?.closedDays?.includes(dayOfWeek) ?? false);

      const destDayStops = stops
        .filter((s) => s.day === d && s.placeId !== stopToMove.placeId)
        .sort((a, b) => a.order - b.order);

      // Find the insertion index on `candidateDay` that fits timings best without shuffling existing stops
      let bestInserted = [
        ...destDayStops,
        { ...stopToMove, day: d, order: destDayStops.length },
      ].map((s, idx) => ({ ...s, day: d, order: idx }));
      let bestScore = evaluateSingleDayTimings(bestInserted, placesMap, preferences);

      for (let insertAt = 0; insertAt <= destDayStops.length; insertAt += 1) {
        const candidate = [...destDayStops];
        candidate.splice(insertAt, 0, { ...stopToMove, day: d, order: insertAt });
        const normalized = candidate.map((s, idx) => ({ ...s, day: d, order: idx }));
        const score = evaluateSingleDayTimings(normalized, placesMap, preferences);
        if (isBetterTimingScore(score, bestScore)) {
          bestScore = score;
          bestInserted = normalized;
        }
      }

      const fitsTiming =
        bestScore.afterClosingCount === 0 && bestScore.overrunMins === 0;

      moveOptions.push({
        targetDay: d,
        weekdayName,
        isOpenOnDay,
        fitsTiming,
        score: bestScore,
        resultingDayStops: bestInserted,
      });
    }

    moveOptions.sort((a, b) => {
      if (a.isOpenOnDay !== b.isOpenOnDay) return a.isOpenOnDay ? -1 : 1;
      if (a.fitsTiming !== b.fitsTiming) return a.fitsTiming ? -1 : 1;
      if (isBetterTimingScore(a.score, b.score)) return -1;
      if (isBetterTimingScore(b.score, a.score)) return 1;
      return a.targetDay - b.targetDay;
    });
  }

  return {
    sourceDay,
    targetPlace,
    currentDayScore,
    reorderedSameDayStops: optimalSameDay.stops,
    reorderedSameDayScore: optimalSameDay.score,
    sameDayImproves,
    moveOptions,
  };
}

/**
 * Applies a chosen day-move from `buildRearrangePlan` while leaving every unrelated day
 * completely untouched.
 */
export function applyMoveStopToDaySlot(
  stops: Stop[],
  placeId: string,
  fromDay: number,
  targetDay: number,
  resultingTargetDayStops: Stop[]
): Stop[] {
  const untouchedAndRemoved = stops.filter(
    (s) =>
      !(s.day === fromDay && s.placeId === placeId) &&
      s.day !== targetDay
  );
  return reindexStopsPerDay([...untouchedAndRemoved, ...resultingTargetDayStops]);
}
