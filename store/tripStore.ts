import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_FOOD_PER_DAY } from '@/constants/config';
import placesData from '@/data/places.json';
import { calculateTripSummary } from '@/lib/calc';
import { Place, Preferences, Stop, Trip, TripSummary } from '@/types';

const initialPreferences: Preferences = {
  city: 'Mysuru',
  budget: 3000,
  days: 1,
  interests: ['historical', 'nature', 'religious'],
  travelMode: 'auto',
  dayStart: '09:00',
  dayEnd: '19:00',
  foodPerDay: DEFAULT_FOOD_PER_DAY,
};

interface TripState {
  preferences: Preferences;
  stops: Stop[];
  allPlaces: Place[];
  // Actions
  setPreferences: (partial: Partial<Preferences>) => void;
  addStop: (placeId: string, day?: number) => void;
  removeStop: (placeId: string, day: number) => void;
  reorderStops: (day: number, reorderedDayStops: Stop[]) => void;
  setStopCustomMins: (placeId: string, day: number, customMins?: number) => void;
  clearTrip: () => void;
  getTripSummary: () => TripSummary;
}

const placesList = placesData as Place[];
const placesMap: Record<string, Place> = Object.fromEntries(
  placesList.map((p) => [p.id, p])
);

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      preferences: initialPreferences,
      stops: [
        { placeId: 'mysore-palace', day: 1, order: 0 },
        { placeId: 'mysore-zoo', day: 1, order: 1 },
        { placeId: 'chamundi-hill', day: 1, order: 2 },
      ],
      allPlaces: placesList,

      setPreferences: (partial) => {
        set((state) => ({
          preferences: { ...state.preferences, ...partial },
        }));
      },

      addStop: (placeId, day = 1) => {
        set((state) => {
          // Do not add duplicates on the same day unless user deliberately chooses to
          const existingDayStops = state.stops.filter((s) => s.day === day);
          const alreadyOnDay = existingDayStops.some((s) => s.placeId === placeId);
          if (alreadyOnDay) {
            return state;
          }
          const newStop: Stop = {
            placeId,
            day,
            order: existingDayStops.length,
          };
          return {
            stops: [...state.stops, newStop],
          };
        });
      },

      removeStop: (placeId, day) => {
        set((state) => {
          const remaining = state.stops
            .filter((s) => !(s.placeId === placeId && s.day === day))
            .map((s, idx) => ({ ...s, order: idx })); // re-index
          return { stops: remaining };
        });
      },

      reorderStops: (day, reorderedDayStops) => {
        set((state) => {
          const indexed = reorderedDayStops.map((stop, index) => ({
            ...stop,
            order: index,
            day,
          }));
          const otherDaysStops = state.stops.filter((s) => s.day !== day);
          return {
            stops: [...otherDaysStops, ...indexed],
          };
        });
      },

      setStopCustomMins: (placeId, day, customMins) => {
        set((state) => ({
          stops: state.stops.map((s) =>
            s.placeId === placeId && s.day === day
              ? { ...s, customVisitMins: customMins }
              : s
          ),
        }));
      },

      clearTrip: () => {
        set({ stops: [] });
      },

      getTripSummary: () => {
        const { stops, preferences } = get();
        return calculateTripSummary(stops, placesMap, preferences);
      },
    }),
    {
      name: 'trip-planner-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        preferences: state.preferences,
        stops: state.stops,
      }),
    }
  )
);
