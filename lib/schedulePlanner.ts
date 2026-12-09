import {
  CITY_CENTERS,
  MAX_COMFORTABLE_DAY_MINS,
  MAX_COMFORTABLE_STOPS_PER_DAY,
} from '@/constants/config';
import { roadKm, travelMins } from '@/lib/distance';
import { timeStringToMinutes } from '@/lib/tripCalc';
import { Place, Preferences, Stop } from '@/types';

function resolveDayOfWeek(startDate: string | undefined, day: number): number | null {
  if (!startDate) return null;
  const parsed = new Date(startDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const date = new Date(parsed);
  date.setDate(parsed.getDate() + (day - 1));
  return date.getDay();
}

interface CandidateEvaluation {
  place: Place;
  distKm: number;
  waitMins: number;
  startMins: number;
  departMins: number;
  closeMins: number;
  fitsWindow: boolean;
}

/**
 * Automatically arranges the user's selected places across their trip days
 * by opening/closing time windows and nearest-neighbour road distance.
 *
 * Example: If the day starts at 08:00 and a landmark opens at 10:00, earlier
 * open nearby places (such as Chamundi Hill) are scheduled first from 08:00–10:00
 * before routing to the 10:00 landmark.
 */
export function arrangeSelectedStops(
  selectedPlaceIds: string[],
  allPlaces: Place[],
  preferences: Preferences,
  existingStops?: Stop[]
): Stop[] {
  const uniqueIds = Array.from(new Set(selectedPlaceIds));
  if (uniqueIds.length === 0) return [];

  const placeMap = new Map<string, Place>(allPlaces.map((p) => [p.id, p]));
  const customVisitMap = new Map<string, number>();
  if (existingStops) {
    for (const s of existingStops) {
      if (s.customVisitMins !== undefined) {
        customVisitMap.set(s.placeId, s.customVisitMins);
      }
    }
  }

  const remaining: Place[] = uniqueIds
    .map((id) => placeMap.get(id))
    .filter((p): p is Place => p !== undefined);

  if (remaining.length === 0) return [];

  const totalDays = Math.max(1, Math.min(7, preferences.days || 1));
  const dayStartMins = timeStringToMinutes(preferences.dayStart || '09:00');
  const dayEndMins = timeStringToMinutes(preferences.dayEnd || '19:00');
  // Cap active sightseeing + travel per day at a comfortable pace so days aren't 9-10h marathons
  const effectiveDayEndMins = Math.min(
    dayEndMins,
    dayStartMins + MAX_COMFORTABLE_DAY_MINS
  );

  const arranged: Stop[] = [];
  const lastPlaceByDay = new Map<number, Place>();
  const dayEndByDay = new Map<number, number>();
  const dayCountByDay = new Map<number, number>();

  for (let day = 1; day <= totalDays && remaining.length > 0; day += 1) {
    let currentMins = dayStartMins;
    let currentPlace: Place | null = null;
    let order = 0;
    const dayOfWeek = resolveDayOfWeek(preferences.startDate, day);
    const daysLeft = totalDays - day + 1;
    const targetStopsToday = Math.min(
      MAX_COMFORTABLE_STOPS_PER_DAY,
      Math.ceil(remaining.length / daysLeft)
    );

    while (remaining.length > 0 && order < targetStopsToday) {
      const anchorPoint =
        currentPlace ??
        lastPlaceByDay.get(day - 1) ??
        CITY_CENTERS[preferences.city] ??
        null;

      const evaluated: CandidateEvaluation[] = remaining.map((cand) => {
        const distKm = anchorPoint ? roadKm(anchorPoint, cand) : 0;
        const travelM = currentPlace
          ? travelMins(distKm, preferences.travelMode)
          : 0;
        const arrival = currentMins + travelM;
        const openMins = cand.openTime
          ? timeStringToMinutes(cand.openTime)
          : 0;
        const closeMins = cand.closeTime
          ? timeStringToMinutes(cand.closeTime)
          : 24 * 60;
        const visitMins = customVisitMap.get(cand.id) ?? cand.avgVisitMins ?? 60;
        const waitMins = Math.max(0, openMins - arrival);
        const startMins = Math.max(arrival, openMins);
        const departMins = startMins + visitMins;
        const isClosedDay =
          dayOfWeek !== null && Boolean(cand.closedDays?.includes(dayOfWeek));

        return {
          place: cand,
          distKm,
          waitMins,
          startMins,
          departMins,
          closeMins,
          fitsWindow:
            !isClosedDay &&
            departMins <= closeMins &&
            departMins <= effectiveDayEndMins,
        };
      });

      const feasible = evaluated.filter((e) => e.fitsWindow);
      if (feasible.length === 0) {
        break;
      }

      // Prefer places that are open right now (minimal wait) and nearest
      const immediate = feasible.filter((e) => e.waitMins <= 15);
      const pool = immediate.length > 0 ? immediate : feasible;

      pool.sort((a, b) => {
        if (immediate.length === 0 && a.startMins !== b.startMins) {
          return a.startMins - b.startMins;
        }
        if (a.distKm !== b.distKm) {
          return a.distKm - b.distKm;
        }
        if (a.waitMins !== b.waitMins) {
          return a.waitMins - b.waitMins;
        }
        if (currentPlace === null && a.closeMins !== b.closeMins) {
          // Visit early-closing open places before evening-only spots
          return a.closeMins - b.closeMins;
        }
        return (b.place.popularity ?? 0) - (a.place.popularity ?? 0);
      });

      const chosen = pool[0];
      const customVisit = customVisitMap.get(chosen.place.id);
      arranged.push({
        placeId: chosen.place.id,
        day,
        order,
        ...(customVisit !== undefined ? { customVisitMins: customVisit } : {}),
      });

      order += 1;
      currentMins = chosen.departMins;
      currentPlace = chosen.place;
      lastPlaceByDay.set(day, chosen.place);
      dayEndByDay.set(day, currentMins);
      dayCountByDay.set(day, order);

      const removeIdx = remaining.findIndex((p) => p.id === chosen.place.id);
      if (removeIdx !== -1) {
        remaining.splice(removeIdx, 1);
      }
    }
  }

  // Ensure every selected place is kept, distributing any overflow evenly across days
  if (remaining.length > 0) {
    while (remaining.length > 0) {
      let targetDay = 1;
      let minCount = Infinity;
      let minEnd = Infinity;

      for (let d = 1; d <= totalDays; d += 1) {
        const count = dayCountByDay.get(d) ?? 0;
        const endM = dayEndByDay.get(d) ?? dayStartMins;
        if (count < minCount || (count === minCount && endM < minEnd)) {
          minCount = count;
          minEnd = endM;
          targetDay = d;
        }
      }

      const currentPlace = lastPlaceByDay.get(targetDay) ?? null;
      let bestIdx = 0;
      if (currentPlace) {
        let bestDist = Infinity;
        remaining.forEach((cand, idx) => {
          const d = roadKm(currentPlace, cand);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = idx;
          }
        });
      }

      const next = remaining.splice(bestIdx, 1)[0];
      const order = dayCountByDay.get(targetDay) ?? 0;
      const customVisit = customVisitMap.get(next.id);
      arranged.push({
        placeId: next.id,
        day: targetDay,
        order,
        ...(customVisit !== undefined ? { customVisitMins: customVisit } : {}),
      });

      const travelM = currentPlace
        ? travelMins(roadKm(currentPlace, next), preferences.travelMode)
        : 0;
      const visitM = customVisit ?? next.avgVisitMins ?? 60;
      lastPlaceByDay.set(targetDay, next);
      dayCountByDay.set(targetDay, order + 1);
      dayEndByDay.set(
        targetDay,
        (dayEndByDay.get(targetDay) ?? dayStartMins) + travelM + visitM
      );
    }

    // Keep stops sorted by (day, order) for consistent display
    arranged.sort((a, b) => (a.day !== b.day ? a.day - b.day : a.order - b.order));
  }

  return arranged;
}
