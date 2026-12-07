import { useMemo } from 'react';

import placesData from '@/data/places.json';
import { CURATED_PLACES_BY_CITY_ID } from '@/lib/data/curatedDestinations';
import { calculateTrip } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place, TripSummary } from '@/types';

const bundledPlaces = placesData as Place[];

const CURATED_IMAGE_BY_ID: Record<string, string> = {};
for (const cityPlaces of Object.values(CURATED_PLACES_BY_CITY_ID)) {
  for (const place of cityPlaces) {
    if (place.imageUrl) {
      CURATED_IMAGE_BY_ID[place.id] = place.imageUrl;
    }
  }
}

/**
 * Returns the currently active tourist places for the selected destination.
 * Falls back to bundled places if store places are empty, and merges any newly added curated places/imageUrls.
 */
export function useCurrentPlaces(): Place[] {
  const storePlaces = useTripStore((state) => state.places);
  const currentCity = useTripStore((state) => state.currentCity);
  const preferences = useTripStore((state) => state.preferences);

  return useMemo(() => {
    const activeCityId = currentCity?.id ?? preferences.cityId;
    const curatedCityList = activeCityId ? CURATED_PLACES_BY_CITY_ID[activeCityId] : undefined;

    const base = storePlaces && storePlaces.length > 0 ? storePlaces : bundledPlaces;
    const enriched = base.map((p) => {
      const curatedImg = CURATED_IMAGE_BY_ID[p.id];
      return curatedImg && !p.imageUrl ? { ...p, imageUrl: curatedImg } : p;
    });

    if (curatedCityList && curatedCityList.length > 0) {
      const existingIds = new Set(enriched.map((p) => p.id));
      const extras = curatedCityList.filter((p) => !existingIds.has(p.id));
      if (extras.length > 0) {
        return [...enriched, ...extras];
      }
    }

    return enriched;
  }, [storePlaces, currentCity?.id, preferences.cityId]);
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
