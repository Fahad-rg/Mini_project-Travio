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
      expect(result.city?.currency).toBe('INR');
      expect(result.city?.source).toBe('verified');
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
      expect(city?.currency).toBe('INR');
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
        id: 'paris-france',
        slug: 'paris',
        name: 'Paris',
        country: 'France',
        currency: 'EUR',
        status: 'ready',
        source: 'ai',
        lat: 48.8566,
        lng: 2.3522,
      };

      const cachedPlaces: Place[] = [
        {
          id: 'eiffel-tower',
          name: 'Eiffel Tower',
          city: 'Paris',
          cityId: 'paris-france',
          category: 'historical',
          lat: 48.8584,
          lng: 2.2945,
          description: 'Iconic iron lattice tower',
          entryFee: 25,
          avgVisitMins: 120,
          openTime: '09:00',
          closeTime: '23:00',
          popularity: 5,
          rating: 4.8,
          source: 'ai',
        },
      ];

      await AsyncStorage.setItem(CACHED_CITIES_KEY, JSON.stringify([cachedCity]));
      await AsyncStorage.setItem(
        `${CACHED_PLACES_PREFIX}paris-france`,
        JSON.stringify(cachedPlaces)
      );

      // Resolving Paris offline matches cache
      const resolveResult = await localRepo.resolveDestination('Paris');
      expect(resolveResult.status).toBe('ready');
      expect(resolveResult.city?.id).toBe('paris-france');
      expect(resolveResult.city?.currency).toBe('EUR');

      // Fetching places returns cached places
      const places = await localRepo.getPlaces('paris-france');
      expect(places.length).toBe(1);
      expect(places[0].name).toBe('Eiffel Tower');
      expect(places[0].entryFee).toBe(25);
    });
  });

  describe('Remote Supabase Mode (Mocked Client)', () => {
    test('resolveDestination invokes edge function and handles "ready"', async () => {
      const mockSupabase = {
        functions: {
          invoke: jest.fn().mockResolvedValue({
            data: {
              status: 'ready',
              cityId: 'tokyo-japan',
              slug: 'tokyo',
              name: 'Tokyo',
            },
            error: null,
          }),
        },
        from: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: {
                  id: 'tokyo-japan',
                  slug: 'tokyo',
                  name: 'Tokyo',
                  country: 'Japan',
                  currency: 'JPY',
                  status: 'ready',
                  source: 'ai',
                  lat: 35.6762,
                  lng: 139.6503,
                },
                error: null,
              }),
            }),
          }),
        }),
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('Tokyo');

      expect(mockSupabase.functions.invoke).toHaveBeenCalledWith(
        'resolve-destination',
        { body: { query: 'Tokyo' } }
      );
      expect(result.status).toBe('ready');
      expect(result.city?.name).toBe('Tokyo');
      expect(result.city?.currency).toBe('JPY');

      // Verify it was cached in AsyncStorage
      const cached = await repo.getCachedCities();
      expect(cached.some((c) => c.slug === 'tokyo')).toBe(true);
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
              message: 'Daily generation limit reached for your IP address.',
            },
            error: null,
          }),
        },
      } as unknown as SupabaseClient;

      const repo = createPlacesRepository(mockSupabase);
      const result = await repo.resolveDestination('Rome');

      expect(result.status).toBe('rate_limited');
      expect(result.error).toContain('Daily generation limit reached');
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
                      slug: 'manali',
                      name: 'Manali',
                      currency: 'INR',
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
                      status: 'generating',
                      currency: 'INR',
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
                    status: 'ready',
                    currency: 'INR',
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
