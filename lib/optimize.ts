import { roadKm } from '@/lib/distance';
import { OptimizationResult, Place, Stop } from '@/types';

/**
 * Computes the total road distance for an ordered sequence of stops.
 */
function computeRouteDistance(stops: Stop[], placesMap: Map<string, Place>): number {
  let total = 0;
  for (let i = 1; i < stops.length; i++) {
    const prev = placesMap.get(stops[i - 1].placeId);
    const curr = placesMap.get(stops[i].placeId);
    if (prev && curr) {
      total += roadKm(prev, curr);
    }
  }
  return Number(total.toFixed(2));
}

/**
 * Pure function that calculates a suggested itinerary order using the Nearest Neighbour algorithm.
 *
 * It evaluates route distance before and after optimization and returns the suggested order.
 * It NEVER modifies the input array or the store.
 *
 * @param stops Array of planned stops (e.g. for a specific day or entire route)
 * @param places Array of known tourist places
 * @param startPlaceId Optional place ID to pin as the first stop
 */
export function nearestNeighbourOrder(
  stops: Stop[],
  places: Place[],
  startPlaceId?: string
): OptimizationResult {
  if (stops.length <= 1) {
    return {
      suggestedStops: stops.map((s, idx) => ({ ...s, order: idx })),
      originalDistanceKm: 0,
      optimizedDistanceKm: 0,
      savingsKm: 0,
    };
  }

  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));
  const originalDistanceKm = computeRouteDistance(stops, placesMap);

  // Clone stops array so we never mutate inputs
  const availableStops = stops.map((s) => ({ ...s }));

  // Determine starting stop
  let startIndex = 0;
  if (startPlaceId) {
    const foundIdx = availableStops.findIndex((s) => s.placeId === startPlaceId);
    if (foundIdx !== -1) {
      startIndex = foundIdx;
    }
  }

  const resultStops: Stop[] = [];
  const [startStop] = availableStops.splice(startIndex, 1);
  resultStops.push({ ...startStop, order: 0 });

  let currentStop = startStop;

  while (availableStops.length > 0) {
    const currentPlace = placesMap.get(currentStop.placeId);

    let nearestIdx = 0;
    let shortestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < availableStops.length; i++) {
      const candidateStop = availableStops[i];
      const candidatePlace = placesMap.get(candidateStop.placeId);

      let distance = 0;
      if (currentPlace && candidatePlace) {
        distance = roadKm(currentPlace, candidatePlace);
      }

      if (distance < shortestDistance) {
        shortestDistance = distance;
        nearestIdx = i;
      }
    }

    const [nextStop] = availableStops.splice(nearestIdx, 1);
    resultStops.push({ ...nextStop, order: resultStops.length });
    currentStop = nextStop;
  }

  const optimizedDistanceKm = computeRouteDistance(resultStops, placesMap);
  const savingsKm = Number(
    Math.max(0, originalDistanceKm - optimizedDistanceKm).toFixed(2)
  );

  return {
    suggestedStops: resultStops,
    originalDistanceKm,
    optimizedDistanceKm,
    savingsKm,
  };
}
