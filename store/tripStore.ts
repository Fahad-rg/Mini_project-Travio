import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';

import { DEFAULT_FOOD_PER_DAY } from '@/constants/config';
import { CURATED_PLACES_BY_CITY_ID } from '@/lib/data/curatedDestinations';
import { bundledMysuruPlaces, MYSURU_CITY } from '@/lib/data/placesRepository';
import { arrangeSelectedStops } from '@/lib/schedulePlanner';
import { City, Place, Preferences, RouteOverrides, Stop, Trip } from '@/types';

export const initialPreferences: Preferences = {
  city: 'Mysuru',
  cityId: 'mysuru-karnataka-in',
  budget: 3000,
  days: 1,
  interests: ['historical', 'nature', 'religious'],
  travelMode: 'auto',
  dayStart: '09:00',
  dayEnd: '19:00',
  foodPerDay: DEFAULT_FOOD_PER_DAY,
};

/**
 * Normalizes stops so that within every day, order values are strictly contiguous (0, 1, 2, ...).
 */
export function reindexContiguous(stops: Stop[]): Stop[] {
  const days = Array.from(new Set(stops.map((s) => s.day))).sort((a, b) => a - b);
  const result: Stop[] = [];
  for (const d of days) {
    const dayStops = stops
      .filter((s) => s.day === d)
      .sort((a, b) => a.order - b.order);
    dayStops.forEach((s, idx) => {
      result.push({ ...s, day: d, order: idx });
    });
  }
  return result;
}

export interface TripState {
  preferences: Preferences;
  stops: Stop[];
  savedTrips: Trip[];
  hasConfiguredPreferences: boolean;
  useRoadRoutes: boolean;
  routeOverrides?: RouteOverrides;
  places: Place[];
  currentCity: City | null;

  // Actions
  setPreferences: (partial: Partial<Preferences>) => void;
  setHasConfiguredPreferences: (configured: boolean) => void;
  setUseRoadRoutes: (enabled: boolean) => void;
  setRouteOverrides: (overrides: RouteOverrides | undefined) => void;
  setPlaces: (places: Place[]) => void;
  setCurrentCity: (city: City | null) => void;
  addStop: (placeId: string, day?: number) => void;
  removeStop: (placeId: string, day: number) => void;
  toggleSmartPlace: (placeId: string, allPlaces: Place[]) => void;
  reorderStops: (day: number, reorderedDayStops: Stop[]) => void;
  moveStopToDay: (placeId: string, fromDay: number, toDay: number) => void;
  setCustomVisitMins: (placeId: string, day: number, mins?: number) => void;
  setStops: (stops: Stop[]) => void;
  clearTrip: () => void;
  saveTrip: (title?: string) => Trip;
  loadTrip: (tripId: string) => void;
  deleteTrip: (tripId: string) => void;
  renameTrip: (tripId: string, newTitle: string) => void;
  duplicateTrip: (tripId: string) => Trip | null;
  applyOptimizedOrder: (day: number, optimizedStops: Stop[]) => void;
}

/**
 * Error-proof AsyncStorage adapter: catches quota/permission errors and discards
 * corrupted non-JSON payloads so app hydration can never crash on boot.
 */
const safeStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const value = await AsyncStorage.getItem(name);
      if (value === null) return null;
      JSON.parse(value);
      return value;
    } catch {
      try {
        await AsyncStorage.removeItem(name);
      } catch {
        // ignore cleanup errors
      }
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch {
      // ignore storage quota/private-mode write errors
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      // ignore storage removal errors
    }
  },
};

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      preferences: initialPreferences,
      stops: [],
      savedTrips: [],
      hasConfiguredPreferences: false,
      useRoadRoutes: true,
      routeOverrides: undefined,
      places: bundledMysuruPlaces,
      currentCity: MYSURU_CITY,

      setPreferences: (partial) => {
        set((state) => ({
          preferences: { ...state.preferences, ...partial },
        }));
      },

      setHasConfiguredPreferences: (configured) => {
        set({ hasConfiguredPreferences: configured });
      },

      setUseRoadRoutes: (enabled) => {
        set({ useRoadRoutes: enabled });
      },

      setRouteOverrides: (overrides) => {
        set({ routeOverrides: overrides });
      },

      setPlaces: (places) => {
        set({ places });
      },

      setCurrentCity: (currentCity) => {
        set({ currentCity });
      },

      addStop: (placeId, day = 1) => {
        set((state) => {
          const dayStops = state.stops.filter((s) => s.day === day);
          const alreadyExists = dayStops.some((s) => s.placeId === placeId);
          if (alreadyExists) {
            return state;
          }

          const newStop: Stop = {
            placeId,
            day,
            order: dayStops.length,
          };

          return {
            stops: reindexContiguous([...state.stops, newStop]),
          };
        });
      },

      removeStop: (placeId, day) => {
        set((state) => {
          const remaining = state.stops.filter(
            (s) => !(s.placeId === placeId && s.day === day)
          );
          return {
            stops: reindexContiguous(remaining),
          };
        });
      },

      toggleSmartPlace: (placeId, allPlaces) => {
        set((state) => {
          const currentIds = Array.from(new Set(state.stops.map((s) => s.placeId)));
          const exists = currentIds.includes(placeId);
          const nextIds = exists
            ? currentIds.filter((id) => id !== placeId)
            : [...currentIds, placeId];

          const nextStops = arrangeSelectedStops(
            nextIds,
            allPlaces,
            state.preferences,
            state.stops
          );
          return { stops: nextStops };
        });
      },

      reorderStops: (day, reorderedDayStops) => {
        set((state) => {
          const otherDays = state.stops.filter((s) => s.day !== day);
          const updatedDayStops = reorderedDayStops.map((stop, idx) => ({
            ...stop,
            day,
            order: idx,
          }));
          return {
            stops: reindexContiguous([...otherDays, ...updatedDayStops]),
          };
        });
      },

      moveStopToDay: (placeId, fromDay, toDay) => {
        set((state) => {
          if (fromDay === toDay) {
            return state;
          }

          const targetStop = state.stops.find(
            (s) => s.placeId === placeId && s.day === fromDay
          );
          if (!targetStop) {
            return state;
          }

          const remaining = state.stops.filter(
            (s) => !(s.placeId === placeId && s.day === fromDay)
          );
          const toDayCount = remaining.filter((s) => s.day === toDay).length;

          const movedStop: Stop = {
            ...targetStop,
            day: toDay,
            order: toDayCount,
          };

          return {
            stops: reindexContiguous([...remaining, movedStop]),
          };
        });
      },

      setCustomVisitMins: (placeId, day, mins) => {
        set((state) => ({
          stops: state.stops.map((s) =>
            s.placeId === placeId && s.day === day
              ? { ...s, customVisitMins: mins }
              : s
          ),
        }));
      },

      setStops: (stops) => {
        set({ stops: reindexContiguous(stops) });
      },

      clearTrip: () => {
        set({ stops: [] });
      },

      saveTrip: (title) => {
        const state = get();
        const tripTitle =
          title?.trim() ||
          `${state.preferences.city} Trip (${new Date().toLocaleDateString()})`;

        const usedIds = new Set(state.stops.map((s) => s.placeId));
        const newTrip: Trip = {
          id: `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          title: tripTitle,
          preferences: { ...state.preferences },
          stops: reindexContiguous([...state.stops]),
          createdAt: new Date().toISOString(),
          city: state.currentCity ?? undefined,
          placesSnapshot: state.places.filter((p) => usedIds.has(p.id)),
        };

        set({
          savedTrips: [newTrip, ...state.savedTrips],
        });

        return newTrip;
      },

      loadTrip: (tripId) => {
        const state = get();
        const found = state.savedTrips.find((t) => t.id === tripId);
        if (!found) {
          return;
        }

        const switchingCity =
          found.city !== undefined && found.city.id !== state.currentCity?.id;

        if (switchingCity && found.city) {
          // Restore the trip's destination with the snapshot of places it uses.
          // Screens may later replace `places` with the full list for that city.
          set({
            preferences: { ...found.preferences },
            stops: reindexContiguous([...found.stops]),
            currentCity: found.city,
            places: found.placesSnapshot ?? [],
            routeOverrides: undefined,
          });
          return;
        }

        set({
          preferences: { ...found.preferences },
          stops: reindexContiguous([...found.stops]),
          routeOverrides: undefined,
        });
      },

      deleteTrip: (tripId) => {
        set((state) => ({
          savedTrips: state.savedTrips.filter((t) => t.id !== tripId),
        }));
      },

      renameTrip: (tripId, newTitle) => {
        set((state) => ({
          savedTrips: state.savedTrips.map((t) =>
            t.id === tripId ? { ...t, title: newTitle.trim() || t.title } : t
          ),
        }));
      },

      duplicateTrip: (tripId) => {
        const state = get();
        const found = state.savedTrips.find((t) => t.id === tripId);
        if (!found) return null;

        const duplicated: Trip = {
          id: `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          title: `Copy of ${found.title}`,
          preferences: { ...found.preferences },
          stops: reindexContiguous([...found.stops]),
          createdAt: new Date().toISOString(),
          city: found.city,
          placesSnapshot: found.placesSnapshot ? [...found.placesSnapshot] : undefined,
        };

        set({
          savedTrips: [duplicated, ...state.savedTrips],
        });

        return duplicated;
      },

      applyOptimizedOrder: (day, optimizedStops) => {
        set((state) => {
          const otherDays = state.stops.filter((s) => s.day !== day);
          const updatedDayStops = optimizedStops.map((stop, idx) => ({
            ...stop,
            day,
            order: idx,
          }));

          return {
            stops: reindexContiguous([...otherDays, ...updatedDayStops]),
          };
        });
      },
    }),
    {
      name: 'travio-storage-v2',
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      onRehydrateStorage: () => (rehydratedState) => {
        // Clear any legacy v1 storage & recent cities on fresh test state
        AsyncStorage.multiRemove(['travio-storage', '@travio/recent_cities']).catch(() => {});

        // Backfill imageUrls and newly added curated places onto persisted store state
        if (rehydratedState && Array.isArray(rehydratedState.places) && rehydratedState.places.length > 0) {
          const curatedById = new Map<string, Place>();
          for (const cityPlaces of Object.values(CURATED_PLACES_BY_CITY_ID)) {
            for (const p of cityPlaces) {
              curatedById.set(p.id, p);
            }
          }
          let updated = false;
          const enriched = rehydratedState.places.map((p) => {
            const match = curatedById.get(p.id);
            if (match?.imageUrl && p.imageUrl !== match.imageUrl) {
              updated = true;
              return { ...p, imageUrl: match.imageUrl };
            }
            return p;
          });

          const activeCityId = rehydratedState.currentCity?.id ?? rehydratedState.preferences?.cityId;
          const curatedCityPlaces = activeCityId ? CURATED_PLACES_BY_CITY_ID[activeCityId] : undefined;
          if (curatedCityPlaces && curatedCityPlaces.length > 0) {
            const existingIds = new Set(enriched.map((p) => p.id));
            const extras = curatedCityPlaces.filter((p) => !existingIds.has(p.id));
            if (extras.length > 0) {
              enriched.push(...extras);
              updated = true;
            }
          }

          if (updated) {
            rehydratedState.setPlaces(enriched);
          }
        }
      },
      partialize: (state) => ({
        preferences: state.preferences,
        stops: state.stops,
        savedTrips: state.savedTrips,
        hasConfiguredPreferences: state.hasConfiguredPreferences,
        places: state.places,
        currentCity: state.currentCity,
      }),
    }
  )
);
