import { clearRouteCache, fetchRoute, fetchTripDayRoutes } from '@/lib/routing';
import { Place, Stop } from '@/types';

describe('Routing Engine (lib/routing.ts)', () => {
  beforeEach(() => {
    clearRouteCache();
    jest.restoreAllMocks();
  });

  test('returns 0 distance and empty geometry for 0 or 1 coordinate', async () => {
    const singleCoord: [number, number][] = [[76.6552, 12.3051]];
    const res = await fetchRoute(singleCoord, 'auto');

    expect(res.distanceKm).toBe(0);
    expect(res.durationMins).toBe(0);
    expect(res.isApproximate).toBe(false);
    expect(res.geometry).toEqual([[12.3051, 76.6552]]);
  });

  test('returns approximate fallback on network failure or timeout', async () => {
    // Mock fetch to simulate failure / offline / timeout
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('Network request failed'));

    const coords: [number, number][] = [
      [76.6552, 12.3051], // Mysore Palace
      [76.6703, 12.2753], // Chamundi Hill
    ];

    const res = await fetchRoute(coords, 'auto');

    expect(res.isApproximate).toBe(true);
    expect(res.distanceKm).toBeGreaterThan(0);
    expect(res.durationMins).toBeGreaterThan(0);
    // Straight line geometry in Leaflet [lat, lng] format
    expect(res.geometry).toEqual([
      [12.3051, 76.6552],
      [12.2753, 76.6703],
    ]);
  });

  test('successfully parses OSRM response and converts [lng, lat] to [lat, lng]', async () => {
    const mockOsrmResponse = {
      code: 'Ok',
      routes: [
        {
          distance: 4500, // 4.5 km
          duration: 600, // 10 mins
          geometry: {
            type: 'LineString',
            coordinates: [
              [76.6552, 12.3051],
              [76.6601, 12.2902],
              [76.6703, 12.2753],
            ],
          },
        },
      ],
    };

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockOsrmResponse,
    } as Response);

    const coords: [number, number][] = [
      [76.6552, 12.3051],
      [76.6703, 12.2753],
    ];

    const res = await fetchRoute(coords, 'auto');

    expect(res.isApproximate).toBe(false);
    expect(res.distanceKm).toBe(4.5);
    expect(res.durationMins).toBe(10);
    expect(res.geometry).toEqual([
      [12.3051, 76.6552],
      [12.2902, 76.6601],
      [12.2753, 76.6703],
    ]);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);

    // Second call with same coords should hit in-memory cache without fetching again
    const cachedRes = await fetchRoute(coords, 'auto');
    expect(cachedRes).toEqual(res);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test('fetchTripDayRoutes computes consecutive legs and produces routeOverrides record', async () => {
    const placesMap = new Map<string, Place>([
      [
        'p1',
        {
          id: 'p1',
          name: 'Place 1',
          city: 'Mysuru',
          category: 'historical',
          lat: 12.3051,
          lng: 76.6552,
          description: '',
          entryFee: 50,
          avgVisitMins: 60,
          openTime: '09:00',
          closeTime: '17:00',
          popularity: 5,
          rating: 4.5,
        },
      ],
      [
        'p2',
        {
          id: 'p2',
          name: 'Place 2',
          city: 'Mysuru',
          category: 'nature',
          lat: 12.2753,
          lng: 76.6703,
          description: '',
          entryFee: 0,
          avgVisitMins: 60,
          openTime: '06:00',
          closeTime: '20:00',
          popularity: 4,
          rating: 4.6,
        },
      ],
    ]);

    const stops: Stop[] = [
      { placeId: 'p1', day: 1, order: 0 },
      { placeId: 'p2', day: 1, order: 1 },
    ];

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        code: 'Ok',
        routes: [
          {
            distance: 5200,
            duration: 720,
            geometry: {
              type: 'LineString',
              coordinates: [
                [76.6552, 12.3051],
                [76.6703, 12.2753],
              ],
            },
          },
        ],
      }),
    } as Response);

    const tripRoutes = await fetchTripDayRoutes(stops, placesMap, 'auto');

    expect(tripRoutes.totalDistanceKm).toBe(5.2);
    expect(tripRoutes.totalDurationMins).toBe(12);
    expect(tripRoutes.isApproximate).toBe(false);
    expect(tripRoutes.legs['p1->p2']).toEqual({
      distanceKm: 5.2,
      durationMins: 12,
    });
  });

  test('airplane mode / offline fallback: produces straight-line dashed route and approximate badge flag', async () => {
    // Simulate airplane mode / offline where fetch fails immediately
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch (offline)'));

    const coords: [number, number][] = [
      [76.6552, 12.3051],
      [76.6496, 12.3082],
      [76.6703, 12.2753],
    ];

    const route = await fetchRoute(coords, 'auto');

    expect(route.isApproximate).toBe(true);
    expect(route.distanceKm).toBeGreaterThan(0);
    expect(route.durationMins).toBeGreaterThan(0);
    // Straight-line coordinates connecting the waypoints
    expect(route.geometry.length).toBe(3);
    expect(route.geometry[0]).toEqual([12.3051, 76.6552]);
  });

  test('multi-day trip stops: handles day 1 and day 2 routes independently', async () => {
    const placesMap = new Map<string, Place>([
      [
        'd1_p1',
        {
          id: 'd1_p1',
          name: 'Day 1 Place 1',
          city: 'Mysuru',
          category: 'historical',
          lat: 12.3051,
          lng: 76.6552,
          description: '',
          entryFee: 100,
          avgVisitMins: 60,
          openTime: '09:00',
          closeTime: '18:00',
          popularity: 5,
          rating: 4.8,
        },
      ],
      [
        'd1_p2',
        {
          id: 'd1_p2',
          name: 'Day 1 Place 2',
          city: 'Mysuru',
          category: 'nature',
          lat: 12.3116,
          lng: 76.6515,
          description: '',
          entryFee: 0,
          avgVisitMins: 45,
          openTime: '07:00',
          closeTime: '21:00',
          popularity: 4,
          rating: 4.4,
        },
      ],
      [
        'd2_p1',
        {
          id: 'd2_p1',
          name: 'Day 2 Place 1',
          city: 'Mysuru',
          category: 'religious',
          lat: 12.2753,
          lng: 76.6703,
          description: '',
          entryFee: 0,
          avgVisitMins: 60,
          openTime: '06:00',
          closeTime: '20:00',
          popularity: 5,
          rating: 4.7,
        },
      ],
      [
        'd2_p2',
        {
          id: 'd2_p2',
          name: 'Day 2 Place 2',
          city: 'Mysuru',
          category: 'historical',
          lat: 12.3213,
          lng: 76.6578,
          description: '',
          entryFee: 0,
          avgVisitMins: 45,
          openTime: '08:00',
          closeTime: '18:00',
          popularity: 4,
          rating: 4.5,
        },
      ],
    ]);

    const day1Stops: Stop[] = [
      { placeId: 'd1_p1', day: 1, order: 0 },
      { placeId: 'd1_p2', day: 1, order: 1 },
    ];

    const day2Stops: Stop[] = [
      { placeId: 'd2_p1', day: 2, order: 0 },
      { placeId: 'd2_p2', day: 2, order: 1 },
    ];

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        code: 'Ok',
        routes: [
          {
            distance: 3000,
            duration: 480,
            geometry: {
              type: 'LineString',
              coordinates: [
                [76.6552, 12.3051],
                [76.6515, 12.3116],
              ],
            },
          },
        ],
      }),
    } as Response);

    const d1Result = await fetchTripDayRoutes(day1Stops, placesMap, 'auto');
    expect(d1Result.totalDistanceKm).toBe(3);
    expect(d1Result.legs['d1_p1->d1_p2']).toBeDefined();

    const d2Result = await fetchTripDayRoutes(day2Stops, placesMap, 'auto');
    expect(d2Result.totalDistanceKm).toBe(3);
    expect(d2Result.legs['d2_p1->d2_p2']).toBeDefined();
  });

  test('caches results in memory keyed by coordinates (fetch called once)', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        code: 'Ok',
        routes: [
          {
            distance: 2000,
            duration: 300,
            geometry: { type: 'LineString', coordinates: [[76.65, 12.3], [76.66, 12.31]] },
          },
        ],
      }),
    } as Response);
    globalThis.fetch = fetchMock;

    const coords: [number, number][] = [
      [76.65, 12.3],
      [76.66, 12.31],
    ];
    const first = await fetchRoute(coords, 'auto');
    const second = await fetchRoute(coords, 'auto');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
    expect(first.distanceKm).toBe(2);
    expect(first.durationMins).toBe(5);
  });

  test('falls back to approximate route when OSRM takes longer than 5 seconds', async () => {
    jest.useFakeTimers();
    try {
      globalThis.fetch = jest.fn(
        (_url: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
          })
      ) as typeof fetch;

      const coords: [number, number][] = [
        [76.6552, 12.3051],
        [76.6703, 12.2753],
      ];
      const pending = fetchRoute(coords, 'auto');
      jest.advanceTimersByTime(5001);
      const res = await pending;

      expect(res.isApproximate).toBe(true);
      expect(res.distanceKm).toBeGreaterThan(0);
    } finally {
      jest.useRealTimers();
    }
  });
});


