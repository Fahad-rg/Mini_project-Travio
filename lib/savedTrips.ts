import { calculateTrip } from '@/lib/tripCalc';
import { City, Place, Trip } from '@/types';

export interface SavedTripOverview {
  cityLabel: string;
  days: number;
  placeCount: number;
  totalCost: number;
  createdAt: string;
}

/**
 * Formats a destination as "Name, State" when the state is known.
 */
export function formatCityLabel(city: Pick<City, 'name' | 'region'> | null | undefined, fallback = ''): string {
  if (!city || !city.name) return fallback;
  return city.region ? `${city.name}, ${city.region}` : city.name;
}

/**
 * Picks the best place list for computing a saved trip's numbers:
 * the trip's own snapshot when present, otherwise the currently loaded places.
 */
export function placesForSavedTrip(trip: Trip, fallbackPlaces: Place[]): Place[] {
  if (trip.placesSnapshot && trip.placesSnapshot.length > 0) {
    return trip.placesSnapshot;
  }
  return fallbackPlaces;
}

/**
 * Computes the overview numbers shown on a saved-trip card.
 * Pure: all math is delegated to calculateTrip.
 */
export function getSavedTripOverview(trip: Trip, fallbackPlaces: Place[]): SavedTripOverview {
  const places = placesForSavedTrip(trip, fallbackPlaces);
  const summary = calculateTrip(places, trip.stops, trip.preferences);
  return {
    cityLabel: formatCityLabel(trip.city, trip.preferences.city),
    days: trip.preferences.days,
    placeCount: summary.placeCount,
    totalCost: summary.totalCost,
    createdAt: trip.createdAt,
  };
}

/**
 * Merges a freshly fetched full place list with a trip's snapshot so that
 * every stop still resolves even if the remote list changed.
 */
export function mergePlaceLists(primary: Place[], snapshot: Place[]): Place[] {
  const ids = new Set(primary.map((p) => p.id));
  return [...primary, ...snapshot.filter((p) => !ids.has(p.id))];
}
