import placesData from '@/data/places.json';
import { haversineKm, roadKm, travelCost, travelMins } from '@/lib/distance';
import { clearRouteCache, fetchRoute } from '@/lib/routing';
import { arrangeSelectedStops } from '@/lib/schedulePlanner';
import { calculateTrip, timeStringToMinutes } from '@/lib/tripCalc';
import { clearWeatherCache, fetchCityWeather } from '@/lib/weather';
import { useTripStore } from '@/store/tripStore';
import { validateAndCleanAiPlan } from '@/supabase/functions/_shared/utils';
import { Place, Preferences, Stop } from '@/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const samplePlaces = placesData as Place[];

const basePrefs: Preferences = {
  city: 'Mysuru',
  budget: 3000,
  days: 2,
  interests: ['historical', 'nature'],
  travelMode: 'own_vehicle',
  dayStart: '09:00',
  dayEnd: '19:00',
  foodPerDay: 300,
};

describe('Pre-Launch Security, Error & Interruption Resilience', () => {
  beforeEach(() => {
    clearRouteCache();
    clearWeatherCache();
    useTripStore.getState().clearTrip();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Security & Input Sanitization', () => {
    it('rejects malformed or tampered AI plan payloads and strips unknown place IDs', () => {
      const validIds = new Set(['mysore-palace', 'chamundi-hill']);

      expect(validateAndCleanAiPlan(null, validIds, 3).valid).toBe(false);
      expect(validateAndCleanAiPlan('{"hack":true}', validIds, 3).valid).toBe(false);
      expect(validateAndCleanAiPlan({ title: 'No stops' }, validIds, 3).valid).toBe(false);

      const tampered = {
        title: '<script>alert(1)</script>Trip',
        stops: [
          { placeId: '__proto__', day: 1 },
          { placeId: 'constructor', day: 2 },
          { placeId: 'mysore-palace', day: 999 },
          { placeId: 'mysore-palace', day: -5 },
          { placeId: 'chamundi-hill', day: 0 },
        ],
      };

      const res = validateAndCleanAiPlan(tampered, validIds, 3);
      expect(res.valid).toBe(true);
      expect(res.plan?.stops).toHaveLength(2);
      expect(res.plan?.stops[0]).toMatchObject({ placeId: 'mysore-palace', day: 3 });
      expect(res.plan?.stops[1]).toMatchObject({ placeId: 'chamundi-hill', day: 1 });
    });

    it('guards timeStringToMinutes against malformed, empty, or out-of-range strings without NaN', () => {
      expect(timeStringToMinutes('')).toBe(0);
      expect(timeStringToMinutes('invalid')).toBe(0);
      expect(timeStringToMinutes('99:99')).toBe(24 * 60 - 1);
      expect(timeStringToMinutes('-10:00')).toBe(0);
      expect(Number.isNaN(timeStringToMinutes('bad:input'))).toBe(false);
    });
  });

  describe('Network & Interruption Resilience', () => {
    it('falls back gracefully in fetchRoute on network failure, HTTP 500, and AbortError', async () => {
      const coords: [number, number][] = [
        [74.856, 12.9141],
        [74.842, 12.8996],
      ];

      // 1. Simulated AbortError (timeout/interruption)
      jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Aborted'));
      const abortedRes = await fetchRoute(coords, 'own_vehicle');
      expect(abortedRes.isApproximate).toBe(true);
      expect(Number.isFinite(abortedRes.distanceKm)).toBe(true);
      expect(abortedRes.geometry).toHaveLength(2);

      clearRouteCache();

      // 2. Simulated HTTP 503 outage
      jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({}),
      } as unknown as Response);
      const httpErrRes = await fetchRoute(coords, 'auto');
      expect(httpErrRes.isApproximate).toBe(true);
      expect(httpErrRes.distanceKm).toBeGreaterThan(0);

      clearRouteCache();

      // 3. Simulated corrupted JSON payload
      jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('Unexpected token');
        },
      } as unknown as Response);
      const badJsonRes = await fetchRoute(coords, 'cab');
      expect(badJsonRes.isApproximate).toBe(true);
    });

    it('fails silently in fetchCityWeather on HTTP 500, offline error, or malformed JSON', async () => {
      jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      } as unknown as Response);
      await expect(fetchCityWeather('Mangaluru', 3, true)).resolves.toEqual({});

      jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Network request failed'));
      await expect(fetchCityWeather('Mangaluru', 3, true)).resolves.toEqual({});

      jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ unexpected: true }),
      } as unknown as Response);
      await expect(fetchCityWeather('Mangaluru', 3, true)).resolves.toEqual({});
    });
  });

  describe('Calculation & Store Error Recovery', () => {
    it('computes safe finite trip summaries even with orphan stop IDs and malformed times', () => {
      const corruptedStops: Stop[] = [
        { placeId: 'non-existent-place-xyz', day: 1, order: 0 },
        { placeId: samplePlaces[0].id, day: 1, order: 1 },
      ];
      const corruptedPrefs: Preferences = {
        ...basePrefs,
        budget: -500,
        dayStart: 'invalid',
        dayEnd: 'invalid',
      };

      const summary = calculateTrip(samplePlaces, corruptedStops, corruptedPrefs);
      expect(Number.isFinite(summary.totalCost)).toBe(true);
      expect(Number.isFinite(summary.remainingBudget)).toBe(true);
      expect(Number.isFinite(summary.totalMins)).toBe(true);
    });

    it('handles corrupted preferences, invalid dates, and duplicate IDs in arrangeSelectedStops', () => {
      const weirdPrefs: Preferences = {
        ...basePrefs,
        days: 0,
        startDate: 'not-a-valid-date',
      };

      const stops = arrangeSelectedStops(
        ['mysore-palace', 'mysore-palace', 'unknown-id-123', 'chamundi-hill'],
        samplePlaces,
        weirdPrefs
      );

      expect(stops).toHaveLength(2);
      expect(stops.every((s) => s.day >= 1)).toBe(true);
    });

    it('ignores invalid store mutations without throwing', () => {
      const store = useTripStore.getState();
      expect(() => {
        store.removeStop('non-existent', 1);
        store.moveStopToDay('non-existent', 1, 2);
        store.moveStopToDay('non-existent', 1, 1);
      }).not.toThrow();
      expect(useTripStore.getState().stops).toEqual([]);
    });

    it('guards distance, travel time, and travel cost helpers against NaN or invalid coordinates', () => {
      expect(haversineKm({ lat: Number.NaN, lng: 74.85 }, { lat: 12.91, lng: 74.85 })).toBe(0);
      expect(roadKm({ lat: Infinity, lng: 0 }, { lat: 12.91, lng: 74.85 })).toBe(0);
      expect(travelMins(Number.NaN, 'own_vehicle')).toBe(0);
      expect(travelCost(-10, 'auto')).toBe(0);
    });

    it('never emits undefined closing or opening warnings when openTime/closeTime are omitted', () => {
      const variesPlace: Place = {
        ...samplePlaces[0],
        id: 'varies-place',
        openTime: undefined as unknown as string,
        closeTime: undefined as unknown as string,
      };
      const summary = calculateTrip(
        [variesPlace],
        [{ placeId: 'varies-place', day: 1, order: 0 }],
        basePrefs
      );
      expect(
        summary.warnings.some(
          (w) =>
            w.type === 'ARRIVES_AFTER_CLOSING' ||
            w.type === 'BEFORE_OPENING' ||
            w.message.includes('undefined')
        )
      ).toBe(false);
    });
  });
});
