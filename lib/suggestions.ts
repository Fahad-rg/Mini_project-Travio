import { formatINR } from '@/lib/format';
import { scorePlace } from '@/lib/scoring';
import { timeStringToMinutes } from '@/lib/tripCalc';
import {
  DayWeather,
  Place,
  Preferences,
  Stop,
  TripSuggestion,
  TripSummary,
} from '@/types';

/**
 * Pure calculation function generating actionable rule-based trip suggestions.
 * User agency principle: suggestions are purely observational until the user explicitly applies one.
 *
 * Rules:
 * 1. Over budget: suggest removing the stop with the lowest score per rupee.
 * 2. Under budget with time left: suggest the top-scoring unvisited place that fits budget and remaining day time.
 * 3. Place closes before arrival: suggest swapping order earlier in the day.
 * 4. Rain probability > 60%: suggest preferring indoor attractions (museums, palaces).
 */
export function generateSuggestions(
  places: Place[],
  stops: Stop[],
  preferences: Preferences,
  tripSummary: TripSummary,
  weatherByDay?: Record<number, DayWeather>
): TripSuggestion[] {
  const suggestions: TripSuggestion[] = [];
  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));
  const matchedCity = places.filter(
    (p) => !p.city || p.city.toLowerCase() === preferences.city.toLowerCase()
  );
  const cityPlaces = matchedCity.length > 0 ? matchedCity : places;

  // -------------------------------------------------------------
  // Rule 1: Over Budget -> Suggest removing stop with lowest score per rupee
  // -------------------------------------------------------------
  if (tripSummary.remainingBudget < 0 && stops.length > 0) {
    let lowestRatio = Infinity;
    let worstStop: Stop | null = null;
    let worstPlace: Place | null = null;

    for (const stop of stops) {
      const place = placesMap.get(stop.placeId);
      if (!place) continue;

      const score = scorePlace(place, preferences);
      // If paid, calculate score per rupee. If free, ratio is very high.
      const ratio = place.entryFee > 0 ? score / place.entryFee : score * 100;

      if (ratio < lowestRatio) {
        lowestRatio = ratio;
        worstStop = stop;
        worstPlace = place;
      }
    }

    if (worstStop && worstPlace) {
      const overrun = Math.abs(tripSummary.remainingBudget);
      suggestions.push({
        id: `sug_overbudget_${worstStop.placeId}_${worstStop.day}`,
        type: 'REMOVE_LOW_VALUE',
        day: worstStop.day,
        placeId: worstStop.placeId,
        title: `Over Budget by ${formatINR(overrun)}`,
        description: `Remove ${worstPlace.name} (lowest score-per-rupee in your plan) to save ${formatINR(worstPlace.entryFee)}.`,
        actionText: `Remove ${worstPlace.name}`,
        savingsOrCost: worstPlace.entryFee,
      });
    }
  }

  // -------------------------------------------------------------
  // Rule 2: Under Budget with Time Left -> Suggest top-scoring unvisited place
  // -------------------------------------------------------------
  if (tripSummary.remainingBudget > 0 && stops.length > 0) {
    const plannedPlaceIds = new Set(stops.map((s) => s.placeId));
    const unvisitedPlaces = cityPlaces.filter((p) => !plannedPlaceIds.has(p.id));

    const dayEndMins = timeStringToMinutes(preferences.dayEnd);

    // Find a day with remaining time before dayEnd
    let eligibleDay: number | null = null;
    let availableMinsInDay = 0;

    for (const daySummary of tripSummary.perDay) {
      const lastStop = daySummary.stops[daySummary.stops.length - 1];
      const dayFinishMins = lastStop
        ? timeStringToMinutes(lastStop.departure)
        : timeStringToMinutes(preferences.dayStart);

      const remainingMins = dayEndMins - dayFinishMins;
      if (remainingMins >= 60) {
        eligibleDay = daySummary.day;
        availableMinsInDay = remainingMins;
        break;
      }
    }

    if (eligibleDay !== null && unvisitedPlaces.length > 0) {
      // Find candidate unvisited places fitting budget and remaining time
      const affordableCandidates = unvisitedPlaces.filter(
        (p) =>
          p.entryFee <= tripSummary.remainingBudget &&
          p.avgVisitMins <= availableMinsInDay
      );

      if (affordableCandidates.length > 0) {
        // Pick the candidate with the highest preference score
        const sorted = [...affordableCandidates].sort(
          (a, b) => scorePlace(b, preferences) - scorePlace(a, preferences)
        );

        const topPick = sorted[0];
        suggestions.push({
          id: `sug_underbudget_${topPick.id}_${eligibleDay}`,
          type: 'ADD_RECOMMENDED_PLACE',
          day: eligibleDay,
          targetPlaceId: topPick.id,
          title: `Free Time on Day ${eligibleDay}`,
          description: `You have ${availableMinsInDay}m and ${formatINR(tripSummary.remainingBudget)} left. Add ${topPick.name} (${topPick.avgVisitMins}m, ${formatINR(topPick.entryFee)})!`,
          actionText: `Add to Day ${eligibleDay}`,
          savingsOrCost: topPick.entryFee,
        });
      }
    }
  }

  // -------------------------------------------------------------
  // Rule 3: Place Closes Before Arrival -> Suggest swapping order earlier
  // -------------------------------------------------------------
  for (const daySummary of tripSummary.perDay) {
    if (daySummary.stops.length <= 1) continue;

    for (let i = 0; i < daySummary.stops.length; i++) {
      const scheduled = daySummary.stops[i];
      const place = placesMap.get(scheduled.placeId);
      if (!place || !place.closeTime || !place.closeTime.includes(':')) continue;

      const arrivalMins = timeStringToMinutes(scheduled.arrival);
      const closeMins = timeStringToMinutes(place.closeTime);

      if (arrivalMins >= closeMins && i > 0) {
        suggestions.push({
          id: `sug_swap_${place.id}_${daySummary.day}`,
          type: 'SWAP_ORDER',
          day: daySummary.day,
          placeId: place.id,
          title: `Closing Warning: ${place.name}`,
          description: `${place.name} closes at ${place.closeTime} but arrival is ${scheduled.arrival}. Move it earlier in Day ${daySummary.day} to avoid missing entry.`,
          actionText: `Move Earlier in Day ${daySummary.day}`,
        });
        break; // One swap suggestion per day is sufficient
      }
    }
  }

  // -------------------------------------------------------------
  // Rule 4: Weather Rain Advisory -> Rain probability > 60%
  // -------------------------------------------------------------
  if (weatherByDay) {
    for (let d = 1; d <= preferences.days; d++) {
      const weather = weatherByDay[d];
      if (weather && weather.precipitationProbability >= 60) {
        // Check if there are outdoor places on this day
        const dayStops = stops.filter((s) => s.day === d);
        const hasOutdoor = dayStops.some((s) => {
          const p = placesMap.get(s.placeId);
          return (
            p &&
            (p.category === 'nature' || p.category === 'adventure')
          );
        });

        if (hasOutdoor || dayStops.length > 0) {
          suggestions.push({
            id: `sug_rain_${d}`,
            type: 'RAIN_INDOOR',
            day: d,
            title: `Rain Alert for Day ${d} (${weather.precipitationProbability}%)`,
            description: `${weather.weatherCondition} expected on Day ${d}. Prefer indoor attractions like museums or palaces.`,
            actionText: `Explore Indoor Places`,
          });
        }
      }
    }
  }

  return suggestions;
}
