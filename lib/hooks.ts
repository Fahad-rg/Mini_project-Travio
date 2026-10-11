import { useMemo } from 'react';

import placesData from '@/data/places.json';
import { calculateTrip } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place, TripSummary } from '@/types';

const bundledPlaces = placesData as Place[];

/**
 * Returns the currently active tourist places for the selected destination.
 * Falls back to bundled places if store places are empty.
 */
export function useCurrentPlaces(): Place[] {
  const storePlaces = useTripStore((state) => state.places);
  return storePlaces && storePlaces.length > 0 ? storePlaces : bundledPlaces;
}

/**
 * Custom React hook that computes the reactive TripSummary for the active trip.
 * Uses useMemo over the Zustand trip store state and current destination places.
 */
export function useTripSummary(): TripSummary {
  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const useRoadRoutes = useTripStore((state) => state.useRoadRoutes);
  const routeOverrides = useTripStore((state) => state.routeOverrides);
  const places = useCurrentPlaces();

  return useMemo(() => {
    const effectiveOverrides = useRoadRoutes ? routeOverrides : undefined;
    return calculateTrip(places, stops, preferences, effectiveOverrides);
  }, [places, stops, preferences, useRoadRoutes, routeOverrides]);
}
