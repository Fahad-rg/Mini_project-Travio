import { useMemo } from 'react';

import placesData from '@/data/places.json';
import { calculateTrip } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place, TripSummary } from '@/types';

const allPlaces = placesData as Place[];

/**
 * Custom React hook that computes the reactive TripSummary for the active trip.
 * Uses useMemo over the Zustand trip store state and the static tourist places dataset.
 */
export function useTripSummary(): TripSummary {
  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);

  return useMemo(() => {
    return calculateTrip(allPlaces, stops, preferences);
  }, [stops, preferences]);
}
