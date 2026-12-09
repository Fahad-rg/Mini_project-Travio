import AsyncStorage from '@react-native-async-storage/async-storage';
import { SupabaseClient } from '@supabase/supabase-js';

import {
  CACHED_CITIES_KEY,
  CACHED_PLACES_PREFIX,
  createPlacesRepository,
  MYSURU_CITY,
} from '@/lib/data/placesRepository';
import { City, Place, PlaceReport } from '@/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('placesRepository (lib/data/placesRepository.ts)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  describe('Local / Offline Fallback Mode', () => {
    const localRepo = createPlacesRepository(null);

    test('resolves Mysuru query instantly without backend', async () => {
      const result = await localRepo.resolveDestination('Mysuru');
      expect(result.status).toBe('ready');
      expect(result.name).toBe('Mysuru');
      expect(result.cityId).toBe(MYSURU_CITY.id);
      expect(result.city?.region).toBe('Karnataka');
      expect(result.city?.country).toBe('India');
      expect(result.city?.source).toBe('verified');
      expect(result.city?.bestTimeToVisit).toBeDefined();
    });

    test('resolves Mysore alias instantly', async () => {
      const result = await localRepo.resolveDestination('mysore');
      expect(result.status).toBe('ready');
      expect(result.cityId).toBe(MYSURU_CITY.id);
    });

    test('getCityBySlug returns Mysuru bundled city', async () => {
      const city = await localRepo.getCityBySlug('mysuru');
      expect(city).not.toBeNull();
      expect(city?.name).toBe('Mysuru');
      expect(city?.slug).toBe('mysuru-karnataka');
      expect(city?.country).toBe('India');
    });

    test('getPlaces returns bundled Mysuru places and sets city metadata', async () => {
      const places = await localRepo.getPlaces(MYSURU_CITY.id);
      expect(places.length).toBeGreaterThan(0);
      expect(places[0].city).toBe('Mysuru');
      expect(places[0].source).toBe('verified');
      expect(places[0].needsVerification).toBe(false);
    });

    test('returns not_found for empty query', async () => {
      const result = await localRepo.resolveDestination('   ');
      expect(result.status).toBe('not_found');
      expect(result.error).toContain('Please enter a destination name');
    });

    test('returns not_found for unknown query when offline without cache', async () => {
      const result = await localRepo.resolveDestination('Atlantis Underwater');
      expect(result.status).toBe('not_found');
      expect(result.error).toContain("We couldn't find that place");
    });

    test('reads previously cached cities and places in offline mode', async () => {
      const cachedCity: City = {
        id: 'jaipur-rajasthan-in',
        slug: 'jaipur-rajasthan',
        name: 'Jaipur',
        region: 'Rajasthan',
        country: 'India',
        status: 'ready',
        source: 'ai',
        bestTimeToVisit: 'November to February',
        typicalDailyBudgetHint: 2000,
        lat: 26.9124,
        lng: 75.7873,
      };

      const cachedPlaces: Place[] = [
        {
          id: 'hawa-mahal',
          name: 'Hawa Mahal',
          city: 'Jaipur',
          cityId: 'jaipur-rajasthan-in',
          category: 'historical',
          lat: 26.9239,
          lng: 75.8267,
          description: 'Palace of Winds',
          entryFee: 50,
          foreignerFee: 200,
          avgVisitMins: 60,
          openTime: '09:00',
          closeTime: '17:00',
          popularity: 5,
          rating: 4.6,
          source: 'ai',
        },
      ];

      await AsyncStorage.setItem(CACHED_CITIES_KEY, JSON.stringify([cachedCity]));
      await AsyncStorage.setItem(
        `${CACHED_PLACES_PREFIX}jaipur-rajasthan-in`,
        JSON.stringify(cachedPlaces)
      );

      // Resolving Jaipur offline matches cache
      const resolveResult = await localRepo.resolveDestination('Jaipur');
      expect(resolveResult.status).toBe('ready');
      expect(resolveResult.city?.id).toBe('jaipur-rajasthan-in');
      expect(resolveResult.city?.region).toBe('Rajasthan');

      // Fetching places returns cached places
      const places = await localRepo.getPlaces('jaipur-rajasthan-in');
      expect(places.length).toBe(1);
      expect(places[0].name).toBe('Hawa Mahal');
      expect(places[0].entryFee).toBe(50);
      expect(places[0].foreignerFee).toBe(200);
    });

    test('resolves all 7 Karnataka PDF cities with full places data', async () => {
      const queries = [
        { query: 'mysore', expectedName: 'Mysuru', minPlaces: 25 },
        { query: 'Bengaluru', expectedName: 'Bengaluru', minPlaces: 15 },
        { query: 'Coorg', expectedName: 'Coorg', minPlaces: 12 },
        { query: 'Chikkamagaluru', expectedName: 'Chikkamagaluru', minPlaces: 13 },
        { query: 'manglore', expectedName: 'Mangaluru', minPlaces: 14 },
        { query: 'Mangalore', expectedName: 'Mangaluru', minPlaces: 14 },
        { query: 'Udupi', expectedName: 'Udupi', minPlaces: 13 },
        { query: 'Hampi', expectedName: 'Hampi', minPlaces: 18 },
      ];

      for (const q of queries) {
        const res = await localRepo.resolveDestination(q.query);
        expect(res.status).toBe('ready');
        expect(res.name).toBe(q.expectedName);
        expect(res.city?.source).toBe('verified');
        expect(res.cityId).toBeDefined();

        const places = await localRepo.getPlaces(res.cityId!);
        expect(places.length).toBeGreaterThanOrEqual(q.minPlaces);
        expect(places.every((p) => p.city === q.expectedName)).toBe(true);
        expect(places.every((p) => p.lat !== 0 && p.lng !== 0)).toBe(true);
      }
    });
  });

  describe('Remote Supabase Mode (Mocked Client)', () => {
    test('resolveDestination invokes edge function and handles "ready"', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'ready',
              cityId: 'manali-himachal-pradesh-in',
              slug: 'manali-himachal-pradesh',
              name: 'Manali',
            },
            error: null,
          }),
        },
        from: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: {
                  id: 'manali-himachal-pradesh-in',
                  slug: 'manali-himachal-pradesh',
                  name: 'Manali',
                  region: 'Himachal Pradesh',
                  country: 'India',
                  status: 'ready',
                  source: 'ai',
                  best_time_to_visit: 'May to June for cool mountain weather',
                  typical_daily_budget_hint: 2500,
                  lat: 32.2396,
                  lng: 77.1887,
                },
                error: null,
              }),
            }),
          }),
        }),
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('Manali');

      expect(mockSupabase.functions.invoke).toHaveBeenCalledWith(
        'resolve-destination',
        { body: { query: 'Manali' } }
      );
      expect(result.status).toBe('ready');
      expect(result.city?.name).toBe('Manali');
      expect(result.city?.region).toBe('Himachal Pradesh');
      expect(result.city?.country).toBe('India');
      expect(result.city?.bestTimeToVisit).toContain('May to June');

      // Verify it was cached in AsyncStorage
      const cached = await repo.getCachedCities();
      expect(cached.some((c) => c.slug === 'manali-himachal-pradesh')).toBe(true);
    });

    test('resolveDestination handles "ambiguous" status with options', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'ambiguous',
              options: [
                { name: 'Aurangabad', state: 'Maharashtra', lat: 19.8762, lng: 75.3433 },
                { name: 'Aurangabad', state: 'Bihar', lat: 24.7535, lng: 84.3736 },
              ],
            },
            error: null,
          }),
        },
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('Aurangabad');

      expect(result.status).toBe('ambiguous');
      expect(result.options?.length).toBe(2);
      expect(result.options?.[0].state).toBe('Maharashtra');
      expect(result.options?.[1].state).toBe('Bihar');
    });

    test('resolveDestination with object input passes state and coordinates', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'ready',
              cityId: 'aurangabad-maharashtra-in',
              slug: 'aurangabad-maharashtra',
              name: 'Aurangabad',
            },
            error: null,
          }),
        },
        from: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: {
                  id: 'aurangabad-maharashtra-in',
                  slug: 'aurangabad-maharashtra',
                  name: 'Aurangabad',
                  region: 'Maharashtra',
                  country: 'India',
                  status: 'ready',
                  source: 'ai',
                  best_time_to_visit: 'October to March',
                  lat: 19.8762,
                  lng: 75.3433,
                },
                error: null,
              }),
            }),
          }),
        }),
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination({
        query: 'Aurangabad',
        state: 'Maharashtra',
        lat: 19.8762,
        lng: 75.3433,
      });

      expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('resolve-destination', {
        body: { query: 'Aurangabad', state: 'Maharashtra', lat: 19.8762, lng: 75.3433 },
      });
      expect(result.status).toBe('ready');
      expect(result.city?.bestTimeToVisit).toBe('October to March');
    });

    test('resolveDestination handles "generating" status with estimatedSeconds', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'generating',
              cityId: 'manali-himachal-in',
              slug: 'manali',
              name: 'Manali',
              estimated_seconds: 20,
            },
            error: null,
          }),
        },
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('Manali');

      expect(result.status).toBe('generating');
      expect(result.name).toBe('Manali');
      expect(result.estimatedSeconds).toBe(20);
    });

    test('resolveDestination handles "not_found"', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'not_found',
            },
            error: null,
          }),
        },
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('XyzNonExistentPlace123');

      expect(result.status).toBe('not_found');
      expect(result.error).toContain("We couldn't find that place");
    });

    test('resolveDestination handles "rate_limited"', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'rate_limited',
              message: 'Daily generation quota exceeded. Maximum 5 destination generations per IP per day.',
            },
            error: null,
          }),
        },
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('Shimla');

      expect(result.status).toBe('rate_limited');
      expect(result.error).toContain('Daily generation quota exceeded');
    });

    test('getPlaces fetches places from Supabase and caches them', async () => {
      const mockSupabase = {
        from: jest.fn().mockImplementation((table: string) => {
          if (table === 'places') {
            return {
              select: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: [
                      {
                        id: 'place-1',
                        city_id: 'manali-himachal-in',
                        name: 'Hadimba Temple',
                        category: 'religious',
                        lat: 32.2483,
                        lng: 77.1805,
                        description: 'Ancient wooden temple',
                        entry_fee: 50,
                        foreigner_fee: 150,
                        avg_visit_mins: 60,
                        openTime: '08:00',
                        closeTime: '18:00',
                        closed_days: [1],
                        seasonal_note: 'Snow heavy in Jan',
                        popularity: 5,
                        rating: 4.6,
                        source: 'ai',
                        confidence: 0.9,
                        needs_verification: false,
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'cities') {
            return {
              select: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: {
                      id: 'manali-himachal-in',
                      slug: 'manali-himachal-pradesh',
                      name: 'Manali',
                      region: 'Himachal Pradesh',
                      country: 'India',
                      status: 'ready',
                      source: 'ai',
                    },
                    error: null,
                  }),
                }),
              }),
            };
          }
          return {};
        }),
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const places = await repo.getPlaces('manali-himachal-in');

      expect(places.length).toBe(1);
      expect(places[0].name).toBe('Hadimba Temple');
      expect(places[0].entryFee).toBe(50);
      expect(places[0].foreignerFee).toBe(150);
      expect(places[0].closedDays).toEqual([1]);
      expect(places[0].seasonalNote).toBe('Snow heavy in Jan');
      expect(places[0].source).toBe('ai');
    });

    test('submitPlaceReport inserts into place_reports table', async () => {
      const insertMock = jest.fn().mockResolvedValue({ error: null });
      const mockSupabase = {
        from: jest.fn().mockReturnValue({
          insert: insertMock,
        }),
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const report: PlaceReport = {
        placeId: 'place-123',
        field: 'entry_fee',
        note: 'Entry fee is now 100 instead of 50',
      };

      const result = await repo.submitPlaceReport(report);
      expect(result.success).toBe(true);
      expect(insertMock).toHaveBeenCalledWith({
        place_id: 'place-123',
        field: 'entry_fee',
        note: 'Entry fee is now 100 instead of 50',
      });
    });

    test('polling flow resolves when city status changes to ready', async () => {
      let callCount = 0;
      const mockSupabase = {
        from: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockImplementation(() => {
                callCount++;
                if (callCount < 2) {
                  return Promise.resolve({
                    data: {
                      id: 'goa-india',
                      slug: 'goa',
                      name: 'Goa',
                      region: 'Goa',
                      country: 'India',
                      status: 'generating',
                      source: 'ai',
                    },
                    error: null,
                  });
                }
                return Promise.resolve({
                  data: {
                    id: 'goa-india',
                    slug: 'goa',
                    name: 'Goa',
                    region: 'Goa',
                    country: 'India',
                    status: 'ready',
                    source: 'ai',
                  },
                  error: null,
                });
              }),
            }),
          }),
        }),
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);

      // Fast poll by overriding setTimeout or small duration
      const readyCity = await repo.pollCityReady('goa', 15);
      expect(readyCity).not.toBeNull();
      expect(readyCity?.status).toBe('ready');
      expect(readyCity?.name).toBe('Goa');
    }, 15000);
  });
});
