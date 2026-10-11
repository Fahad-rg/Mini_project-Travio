import {
  clearPlanCache,
  createPlacesRepository,
} from '../data/placesRepository';
import { calculateTrip } from '../tripCalc';
import { initialPreferences } from '../../store/tripStore';
import {
  validateAndCleanAiPlan,
} from '../../supabase/functions/_shared/utils';
import { Place, Stop } from '../../types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('AI Itinerary Planning from Text Prompt (Phase 6)', () => {
  beforeEach(() => {
    clearPlanCache();
  });

  describe('validateAndCleanAiPlan (Backend Validation)', () => {
    const validPlaceIds = new Set(['place-1', 'place-2', 'place-3', 'place-4']);

    it('validates and formats a correct Gemini plan', () => {
      const raw = {
        title: 'Heritage Palace Tour',
        notes: 'Wear comfortable walking shoes.',
        stops: [
          { placeId: 'place-1', day: 1, reason: 'Iconic royal palace.' },
          { placeId: 'place-2', day: 1, reason: 'Scenic hillside viewpoint.' },
        ],
      };

      const result = validateAndCleanAiPlan(raw, validPlaceIds, 2);
      expect(result.valid).toBe(true);
      expect(result.plan).toBeDefined();
      expect(result.plan?.title).toBe('Heritage Palace Tour');
      expect(result.plan?.notes).toBe('Wear comfortable walking shoes.');
      expect(result.plan?.stops).toHaveLength(2);
      expect(result.plan?.stops[0].placeId).toBe('place-1');
      expect(result.plan?.stops[1].placeId).toBe('place-2');
    });

    it('silently drops hallucinated or unknown place IDs', () => {
      const raw = {
        title: 'Mixed Tour',
        stops: [
          { placeId: 'place-1', day: 1, reason: 'Good place' },
          { placeId: 'unknown-fake-id-999', day: 1, reason: 'Hallucinated attraction' },
          { placeId: 'place-2', day: 1, reason: 'Another good place' },
        ],
      };

      const result = validateAndCleanAiPlan(raw, validPlaceIds, 2);
      expect(result.valid).toBe(true);
      expect(result.plan?.stops).toHaveLength(2);
      expect(result.plan?.stops.map((s) => s.placeId)).toEqual(['place-1', 'place-2']);
    });

    it('deduplicates stops with duplicate place IDs', () => {
      const raw = {
        title: 'Duplicate Test',
        stops: [
          { placeId: 'place-1', day: 1, reason: 'First visit' },
          { placeId: 'place-1', day: 2, reason: 'Accidental repeat' },
          { placeId: 'place-3', day: 2, reason: 'Distinct attraction' },
        ],
      };

      const result = validateAndCleanAiPlan(raw, validPlaceIds, 2);
      expect(result.valid).toBe(true);
      expect(result.plan?.stops).toHaveLength(2);
      expect(result.plan?.stops.map((s) => s.placeId)).toEqual(['place-1', 'place-3']);
    });

    it('clamps days between 1 and maxDays', () => {
      const raw = {
        title: 'Clamping Test',
        stops: [
          { placeId: 'place-1', day: -1, reason: 'Negative day' },
          { placeId: 'place-2', day: 0, reason: 'Zero day' },
          { placeId: 'place-3', day: 10, reason: 'Exceeding max days' },
        ],
      };

      const maxDays = 2;
      const result = validateAndCleanAiPlan(raw, validPlaceIds, maxDays);
      expect(result.valid).toBe(true);
      expect(result.plan?.stops[0].day).toBe(1);
      expect(result.plan?.stops[1].day).toBe(1);
      expect(result.plan?.stops[2].day).toBe(2);
    });

    it('rejects payloads where no valid stops remain', () => {
      const raw = {
        title: 'All Invalid Tour',
        stops: [
          { placeId: 'ghost-1', day: 1 },
          { placeId: 'ghost-2', day: 1 },
        ],
      };

      const result = validateAndCleanAiPlan(raw, validPlaceIds, 2);
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/No valid tourist places/i);
    });

    it('rejects invalid or non-object payloads', () => {
      expect(validateAndCleanAiPlan(null, validPlaceIds).valid).toBe(false);
      expect(validateAndCleanAiPlan('invalid string', validPlaceIds).valid).toBe(false);
      expect(validateAndCleanAiPlan({ title: 'No stops' }, validPlaceIds).valid).toBe(false);
    });
  });

  describe('placesRepository.generatePlanFromText', () => {
    it('returns an offline curated plan using local places when no Supabase backend is configured', async () => {
      const localRepo = createPlacesRepository(null);

      const plan = await localRepo.generatePlanFromText({
        userText: 'heritage palaces and royal history',
        cityId: 'mysuru-karnataka-in',
        preferences: { ...initialPreferences, days: 1 },
      });

      expect(plan).toBeDefined();
      expect(plan.title).toContain('Mysuru');
      expect(plan.stops.length).toBeGreaterThan(0);
      expect(plan.stops.every((s) => s.day === 1)).toBe(true);
      expect(plan.stops[0].placeId).toBeDefined();
    });

    it('returns cached plan on repeated request with same parameters without triggering cooldown', async () => {
      const localRepo = createPlacesRepository(null);
      const req = {
        userText: 'relaxed garden visit',
        cityId: 'mysuru-karnataka-in',
        preferences: { ...initialPreferences, days: 1 },
      };

      const firstPlan = await localRepo.generatePlanFromText(req);
      // Repeated request immediately: should hit planCache and succeed
      const secondPlan = await localRepo.generatePlanFromText(req);

      expect(secondPlan).toBe(firstPlan);
    });

    it('enforces 5-second cooldown error on distinct requests', async () => {
      const localRepo = createPlacesRepository(null);

      await localRepo.generatePlanFromText({
        userText: 'first prompt',
        cityId: 'mysuru-karnataka-in',
        preferences: { ...initialPreferences, days: 1 },
      });

      await expect(
        localRepo.generatePlanFromText({
          userText: 'different second prompt within 5s',
          cityId: 'mysuru-karnataka-in',
          preferences: { ...initialPreferences, days: 1 },
        })
      ).rejects.toThrow(/Please wait \d+ second/i);
    });

    it('distributes places across multiple days when preferences.days > 1', async () => {
      const localRepo = createPlacesRepository(null);

      const plan = await localRepo.generatePlanFromText({
        userText: 'comprehensive multi-day tour',
        cityId: 'mysuru-karnataka-in',
        preferences: { ...initialPreferences, days: 2 },
      });

      const day1Stops = plan.stops.filter((s) => s.day === 1);
      const day2Stops = plan.stops.filter((s) => s.day === 2);

      expect(day1Stops.length).toBeGreaterThan(0);
      expect(day2Stops.length).toBeGreaterThan(0);
    });
  });

  describe('Live Trip Metrics Calculation for AI Plan Preview', () => {
    const mockPlaces: Place[] = [
      {
        id: 'place-a',
        name: 'Palace A',
        city: 'Mysuru',
        category: 'historical',
        lat: 12.3051,
        lng: 76.6551,
        description: 'Test palace',
        entryFee: 100,
        avgVisitMins: 90,
        openTime: '09:00',
        closeTime: '17:00',
        popularity: 5,
        rating: 4.8,
      },
      {
        id: 'place-b',
        name: 'Garden B',
        city: 'Mysuru',
        category: 'nature',
        lat: 12.3151,
        lng: 76.6651,
        description: 'Test garden',
        entryFee: 50,
        avgVisitMins: 60,
        openTime: '08:00',
        closeTime: '18:00',
        popularity: 4,
        rating: 4.5,
      },
    ];

    it('computes live stats strictly with calculateTrip and never trusts unverified numbers', () => {
      const previewStops: Stop[] = [
        { placeId: 'place-a', day: 1, order: 0 },
        { placeId: 'place-b', day: 1, order: 1 },
      ];

      const prefs = {
        ...initialPreferences,
        budget: 1500,
        days: 1,
      };

      const summary = calculateTrip(mockPlaces, previewStops, prefs);

      // Entry fees = 100 + 50 = 150
      // Food per day = 300
      // Travel cost (auto) = 30
      // Total = 480
      expect(summary.totalCost).toBe(480);
      expect(summary.remainingBudget).toBe(1500 - summary.totalCost);
      expect(summary.totalKm).toBeGreaterThan(0);
      expect(summary.totalMins).toBeGreaterThan(150); // 90 + 60 visit mins + travel time
    });
  });
});
