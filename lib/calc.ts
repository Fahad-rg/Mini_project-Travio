import { COST_PER_KM, DEFAULT_FOOD_PER_DAY, ROAD_FACTOR, SPEED_KMH } from '@/constants/config';
import {
  DaySummary,
  Place,
  Preferences,
  ScheduledStop,
  Stop,
  TripSummary,
  Warning,
} from '@/types';

/**
 * Calculates straight-line distance in kilometers between two GPS coordinates using the Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Computes estimated road distance between two places applying the road curvature factor.
 */
export function calculateRoadDistanceKm(placeA: Place, placeB: Place): number {
  if (placeA.id === placeB.id) return 0;
  const straightLine = haversineDistanceKm(
    placeA.lat,
    placeA.lng,
    placeB.lat,
    placeB.lng
  );
  return Number((straightLine * ROAD_FACTOR).toFixed(2));
}

/**
 * Calculates estimated travel duration in minutes based on distance and transport mode.
 */
export function calculateTravelMinutes(
  distanceKm: number,
  mode: Preferences['travelMode']
): number {
  if (distanceKm <= 0) return 0;
  const speed = SPEED_KMH[mode] ?? SPEED_KMH.cab;
  const hours = distanceKm / speed;
  return Math.ceil(hours * 60);
}

/**
 * Calculates estimated transport cost in INR based on distance and transport mode.
 */
export function calculateTravelCost(
  distanceKm: number,
  mode: Preferences['travelMode']
): number {
  if (distanceKm <= 0) return 0;
  const rate = COST_PER_KM[mode] ?? COST_PER_KM.cab;
  return Math.round(distanceKm * rate);
}

/**
 * Converts a "HH:mm" time string into total minutes from midnight (0-1439).
 */
export function timeStringToMinutes(timeStr: string): number {
  const [hoursStr, minsStr] = timeStr.split(':');
  const hours = parseInt(hoursStr ?? '0', 10);
  const mins = parseInt(minsStr ?? '0', 10);
  return hours * 60 + mins;
}

/**
 * Converts total minutes from midnight into a 24-hour "HH:mm" string.
 */
export function minutesToTimeString(totalMinutes: number): string {
  const normalized = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(normalized / 60) % 24;
  const mins = normalized % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(hours)}:${pad(mins)}`;
}

/**
 * Calculates the day summary and checks for schedule or operational time conflicts.
 */
export function calculateDaySummary(
  day: number,
  dayStops: Stop[],
  placesMap: Record<string, Place>,
  preferences: Preferences
): { summary: DaySummary; warnings: Warning[] } {
  const warnings: Warning[] = [];
  const scheduledStops: ScheduledStop[] = [];

  let currentTimeMins = timeStringToMinutes(preferences.dayStart);
  let totalVisitMins = 0;
  let totalTravelMins = 0;
  let totalKm = 0;
  let travelCost = 0;
  let entryCost = 0;

  // Sort stops by user-defined order
  const sortedStops = [...dayStops].sort((a, b) => a.order - b.order);

  for (let i = 0; i < sortedStops.length; i++) {
    const currentStop = sortedStops[i];
    const place = placesMap[currentStop.placeId];

    if (!place) continue;

    // Travel from previous stop if i > 0
    if (i > 0) {
      const prevStop = sortedStops[i - 1];
      const prevPlace = placesMap[prevStop.placeId];

      if (prevPlace) {
        const legKm = calculateRoadDistanceKm(prevPlace, place);
        const legMins = calculateTravelMinutes(legKm, preferences.travelMode);
        const legCost = calculateTravelCost(legKm, preferences.travelMode);

        totalKm += legKm;
        totalTravelMins += legMins;
        travelCost += legCost;
        currentTimeMins += legMins;
      }
    }

    const arrivalMins = currentTimeMins;
    const arrivalTimeStr = minutesToTimeString(arrivalMins);

    // Visiting duration
    const visitMins = currentStop.customVisitMins ?? place.avgVisitMins;
    totalVisitMins += visitMins;
    entryCost += place.entryFee;

    const departureMins = arrivalMins + visitMins;
    const departureTimeStr = minutesToTimeString(departureMins);
    currentTimeMins = departureMins;

    scheduledStops.push({
      placeId: place.id,
      arrival: arrivalTimeStr,
      departure: departureTimeStr,
    });

    // Time window warnings
    const placeOpenMins = timeStringToMinutes(place.openTime);
    const placeCloseMins = timeStringToMinutes(place.closeTime);

    if (arrivalMins < placeOpenMins) {
      warnings.push({
        type: 'BEFORE_OPENING',
        message: `Arrival at ${place.name} (${arrivalTimeStr}) is before opening time (${place.openTime}).`,
        placeId: place.id,
        day,
      });
    }

    if (arrivalMins >= placeCloseMins) {
      warnings.push({
        type: 'ARRIVES_AFTER_CLOSING',
        message: `Arrival at ${place.name} (${arrivalTimeStr}) is after closing time (${place.closeTime}).`,
        placeId: place.id,
        day,
      });
    }
  }

  // Check if day schedule exceeds dayEnd limit
  const dayEndLimitMins = timeStringToMinutes(preferences.dayEnd);
  if (currentTimeMins > dayEndLimitMins && sortedStops.length > 0) {
    warnings.push({
      type: 'DAY_TIME_EXCEEDED',
      message: `Day ${day} finishes at ${minutesToTimeString(currentTimeMins)}, exceeding target end time ${preferences.dayEnd}.`,
      day,
    });
  }

  return {
    summary: {
      day,
      visitMins: totalVisitMins,
      travelMins: totalTravelMins,
      km: Number(totalKm.toFixed(2)),
      cost: travelCost + entryCost,
      stops: scheduledStops,
    },
    warnings,
  };
}

/**
 * Calculates complete trip metrics, budget consumption, and warnings across all days.
 */
export function calculateTripSummary(
  stops: Stop[],
  placesMap: Record<string, Place>,
  preferences: Preferences
): TripSummary {
  const perDay: DaySummary[] = [];
  const allWarnings: Warning[] = [];

  let totalEntryCost = 0;
  let totalTravelCost = 0;
  let totalVisitMins = 0;
  let totalTravelMins = 0;
  let totalKm = 0;

  // Group stops by day (1 .. preferences.days)
  const stopsByDay: Record<number, Stop[]> = {};
  for (let d = 1; d <= preferences.days; d++) {
    stopsByDay[d] = [];
  }

  for (const stop of stops) {
    if (!stopsByDay[stop.day]) {
      stopsByDay[stop.day] = [];
    }
    stopsByDay[stop.day].push(stop);
  }

  for (let d = 1; d <= preferences.days; d++) {
    const dayStops = stopsByDay[d] ?? [];
    const { summary, warnings } = calculateDaySummary(
      d,
      dayStops,
      placesMap,
      preferences
    );

    perDay.push(summary);
    allWarnings.push(...warnings);

    totalVisitMins += summary.visitMins;
    totalTravelMins += summary.travelMins;
    totalKm += summary.km;

    // Split costs for day
    for (const stop of dayStops) {
      const pl = placesMap[stop.placeId];
      if (pl) totalEntryCost += pl.entryFee;
    }
  }

  // Calculate travel cost from total km and mode
  totalTravelCost = calculateTravelCost(totalKm, preferences.travelMode);
  const foodCost = (preferences.foodPerDay || DEFAULT_FOOD_PER_DAY) * preferences.days;
  const totalCost = totalEntryCost + totalTravelCost + foodCost;
  const remainingBudget = preferences.budget - totalCost;

  if (totalCost > preferences.budget) {
    allWarnings.unshift({
      type: 'OVER_BUDGET',
      message: `Total estimated trip cost (₹${totalCost}) exceeds your budget (₹${preferences.budget}) by ₹${totalCost - preferences.budget}.`,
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
    warnings: allWarnings,
    perDay,
  };
}
