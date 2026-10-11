import {
  buildSlug,
  checkAmbiguousStates,
  geocodeWithNominatim,
  geocodeWithPhoton,
  haversineDistanceKm,
  isWithinIndia,
  mapToCategory,
  NominatimRawItem,
  resolveGeocode,
  sanitizeQuery,
  validateAndCleanPlaces,
} from '../../supabase/functions/_shared/utils';

describe('destinationUtils (Supabase Backend Shared Logic - India Only)', () => {
  describe('buildSlug (name + state format)', () => {
    it('generates deterministic lowercase slugs formatted as name + state', () => {
      expect(buildSlug('Manali', 'Himachal Pradesh')).toBe('manali-himachal-pradesh');
      expect(buildSlug('Mysuru', 'Karnataka')).toBe('mysuru-karnataka');
      expect(buildSlug('Aurangabad', 'Maharashtra')).toBe('aurangabad-maharashtra');
      expect(buildSlug('Aurangabad', 'Bihar')).toBe('aurangabad-bihar');
      expect(buildSlug('Bengaluru / Bangalore', 'Karnataka')).toBe('bengaluru-bangalore-karnataka');
    });

    it('handles single-word or missing state safely', () => {
      expect(buildSlug('Manali')).toBe('manali');
      // @ts-expect-error test invalid input
      expect(buildSlug(null)).toBe('city');
      expect(buildSlug('')).toBe('city');
    });
  });

  describe('isWithinIndia', () => {
    it('validates coordinates inside India bounding box (lat 6-37.5, lng 68-98)', () => {
      expect(isWithinIndia(28.6139, 77.2090)).toBe(true); // Delhi
      expect(isWithinIndia(12.2958, 76.6394)).toBe(true); // Mysuru
      expect(isWithinIndia(32.2432, 77.1892)).toBe(true); // Manali
      expect(isWithinIndia(8.0883, 77.5385)).toBe(true);  // Kanyakumari
      expect(isWithinIndia(27.1751, 78.0421)).toBe(true); // Agra
    });

    it('rejects coordinates outside India bounding box', () => {
      expect(isWithinIndia(51.5074, -0.1278)).toBe(false); // London
      expect(isWithinIndia(40.7128, -74.0060)).toBe(false); // New York
      expect(isWithinIndia(1.3521, 103.8198)).toBe(false);  // Singapore
      expect(isWithinIndia(3.5, 77.0)).toBe(false);        // South of lat 6
      expect(isWithinIndia(40.0, 77.0)).toBe(false);       // North of lat 37.5
    });
  });

  describe('checkAmbiguousStates', () => {
    it('flags ambiguous when results span multiple states for the same name', () => {
      const mockResults: NominatimRawItem[] = [
        {
          lat: 19.8762,
          lon: 75.3433,
          display_name: 'Aurangabad, Maharashtra, India',
          name: 'Aurangabad',
          address: {
            city: 'Aurangabad',
            state: 'Maharashtra',
            country: 'India',
            country_code: 'in',
          },
        },
        {
          lat: 24.7500,
          lon: 84.3700,
          display_name: 'Aurangabad, Bihar, India',
          name: 'Aurangabad',
          address: {
            county: 'Aurangabad',
            state: 'Bihar',
            country: 'India',
            country_code: 'in',
          },
        },
      ];

      const res = checkAmbiguousStates(mockResults, 'Aurangabad');
      expect(res.isAmbiguous).toBe(true);
      expect(res.options.length).toBe(2);
      expect(res.options[0].state).toBe('Maharashtra');
      expect(res.options[1].state).toBe('Bihar');
    });

    it('resolves unambiguously when a specific state is requested', () => {
      const mockResults: NominatimRawItem[] = [
        {
          lat: 19.8762,
          lon: 75.3433,
          name: 'Aurangabad',
          address: { city: 'Aurangabad', state: 'Maharashtra' },
        },
        {
          lat: 24.7500,
          lon: 84.3700,
          name: 'Aurangabad',
          address: { city: 'Aurangabad', state: 'Bihar' },
        },
      ];

      const res = checkAmbiguousStates(mockResults, 'Aurangabad', 'Bihar');
      expect(res.isAmbiguous).toBe(false);
      expect(res.bestMatch?.address?.state).toBe('Bihar');
    });

    it('returns unambiguous when all results belong to the same state', () => {
      const mockResults: NominatimRawItem[] = [
        {
          lat: 12.2958,
          lon: 76.6394,
          name: 'Mysuru',
          address: { city: 'Mysuru', state: 'Karnataka' },
        },
        {
          lat: 12.3051,
          lon: 76.6552,
          name: 'Mysore Palace',
          address: { city: 'Mysuru', state: 'Karnataka' },
        },
      ];

      const res = checkAmbiguousStates(mockResults, 'Mysuru');
      expect(res.isAmbiguous).toBe(false);
      expect(res.bestMatch?.name).toBe('Mysuru');
    });
  });

  describe('sanitizeQuery', () => {
    it('accepts valid 2 to 80 character queries', () => {
      const r1 = sanitizeQuery('Manali');
      expect(r1.valid).toBe(true);
      expect(r1.query).toBe('Manali');

      const r2 = sanitizeQuery('   Ooty hill station   ');
      expect(r2.valid).toBe(true);
      expect(r2.query).toBe('Ooty hill station');
    });

    it('rejects query shorter than 2 chars', () => {
      const r = sanitizeQuery('x');
      expect(r.valid).toBe(false);
      expect(r.error).toBeDefined();
    });

    it('rejects query longer than 80 chars', () => {
      const longQuery = 'A'.repeat(81);
      const r = sanitizeQuery(longQuery);
      expect(r.valid).toBe(false);
      expect(r.error).toBeDefined();
    });

    it('strips HTML tags and control characters', () => {
      const r = sanitizeQuery('<script>alert("hack")</script>Jaipur');
      expect(r.valid).toBe(true);
      expect(r.query).toBe('script alert hack /script Jaipur');
    });
  });

  describe('haversineDistanceKm', () => {
    it('calculates accurate distance between coordinates', () => {
      const dist = haversineDistanceKm(12.3051, 76.6552, 12.2743, 76.6713);
      expect(dist).toBeGreaterThanOrEqual(3.8);
      expect(dist).toBeLessThanOrEqual(4.5);
    });

    it('returns 0 for identical points', () => {
      expect(haversineDistanceKm(12.3051, 76.6552, 12.3051, 76.6552)).toBe(0);
    });
  });

  describe('mapToCategory', () => {
    it('maps exact categories', () => {
      expect(mapToCategory('historical')).toBe('historical');
      expect(mapToCategory('nature')).toBe('nature');
      expect(mapToCategory('religious')).toBe('religious');
      expect(mapToCategory('food')).toBe('food');
      expect(mapToCategory('shopping')).toBe('shopping');
      expect(mapToCategory('adventure')).toBe('adventure');
      expect(mapToCategory('museum')).toBe('museum');
    });

    it('maps synonym keywords', () => {
      expect(mapToCategory('Ancient Fort')).toBe('historical');
      expect(mapToCategory('Shiva Temple')).toBe('religious');
      expect(mapToCategory('Botanical Garden')).toBe('nature');
      expect(mapToCategory('Modern Art Gallery')).toBe('museum');
      expect(mapToCategory('Mountain Trekking')).toBe('adventure');
      expect(mapToCategory('Local Street Market')).toBe('shopping');
    });
  });

  describe('validateAndCleanPlaces (India Bounds & Foreigner Fee)', () => {
    const cityLat = 12.2958;
    const cityLng = 76.6394;

    it('validates places, enforces India bounds + 60km, and parses foreigner_fee', () => {
      const rawPlaces = [
        // Valid place with foreigner fee and ASI timings
        {
          name: 'Mysore Palace',
          category: 'historical',
          lat: 12.3051,
          lng: 76.6552,
          description: 'Official seat of the Wadiyar dynasty.',
          entry_fee: 100,
          foreigner_fee: 1000,
          avg_visit_mins: 120,
          open_time: '10:00',
          close_time: '17:30',
          closed_days: [],
          seasonal_note: 'Illuminated on Sundays and festive holidays',
          popularity: 5,
          rating: 4.8,
          confidence: 0.95,
          is_unsure: false,
        },
        // Valid place free for all
        {
          name: 'Chamundi Hill',
          category: 'nature',
          lat: 12.2743,
          lng: 76.6713,
          description: 'Prominent hill overlooking Mysuru.',
          entry_fee: 0,
          foreigner_fee: 0,
          avg_visit_mins: 90,
          open_time: '06:00',
          close_time: '21:00',
          popularity: 5,
          rating: 4.6,
          confidence: 0.9,
        },
        // Outside India bounding box (London) -> rejected
        {
          name: 'Big Ben In Mysore',
          category: 'historical',
          lat: 51.5007,
          lng: -0.1246,
          entry_fee: 50,
          avg_visit_mins: 60,
          open_time: '09:00',
          close_time: '18:00',
        },
        // Inside India but > 60 km from Mysuru (Bengaluru ~130 km away) -> rejected
        {
          name: 'Bangalore Palace',
          category: 'historical',
          lat: 12.9988,
          lng: 77.5921,
          entry_fee: 250,
          avg_visit_mins: 90,
          open_time: '10:00',
          close_time: '17:30',
        },
      ];

      const result = validateAndCleanPlaces(rawPlaces, cityLat, cityLng, 60);

      expect(result.validPlaces.length).toBe(2);
      expect(result.validPlaces[0].name).toBe('Mysore Palace');
      expect(result.validPlaces[0].foreigner_fee).toBe(1000);
      expect(result.validPlaces[1].name).toBe('Chamundi Hill');
      expect(result.validPlaces[1].foreigner_fee).toBe(0);

      expect(result.rejected.length).toBe(2);
      expect(result.rejected.some((r) => r.reason.includes('India bounding box'))).toBe(true);
      expect(result.rejected.some((r) => r.reason.includes('Exceeds max distance'))).toBe(true);
    });
  });

  describe('resolveGeocode (Nominatim + Photon fallback)', () => {
    it('returns ok when Nominatim responds 200 with results', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [
          {
            place_id: 123,
            name: 'Manali',
            lat: 32.2454,
            lon: 77.1872,
            class: 'place',
            type: 'town',
            display_name: 'Manali, Himachal Pradesh, India',
            address: { town: 'Manali', state: 'Himachal Pradesh', country: 'India', country_code: 'in' },
          },
        ],
      });

      const res = await resolveGeocode('Manali', mockFetch as unknown as typeof fetch);
      expect(res.status).toBe('ok');
      expect(res.source).toBe('nominatim');
      expect(res.results.length).toBe(1);
      expect(res.results[0].name).toBe('Manali');
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch.mock.calls[0][0]).toContain('countrycodes=in');
    });

    it('returns not_found when Nominatim answers 200 with empty list and Photon also returns empty list', async () => {
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => [],
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ features: [] }),
        });

      const res = await resolveGeocode('NonExistentPlaceXYZ', mockFetch as unknown as typeof fetch);
      expect(res.status).toBe('not_found');
      expect(res.results.length).toBe(0);
      expect(mockFetch).toHaveBeenCalledTimes(2); // Nominatim + Photon fallback
    });

    it('returns geocoder_error when Nominatim returns 403 and Photon fails', async () => {
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 403,
          text: async () => 'Forbidden',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          text: async () => 'Internal Error',
        });

      const res = await resolveGeocode('Manali', mockFetch as unknown as typeof fetch);
      expect(res.status).toBe('geocoder_error');
      expect(res.errorDetail).toContain('403');
    });

    it('falls back to Photon when Nominatim fails with 403 and Photon returns results', async () => {
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 403,
          text: async () => 'Forbidden',
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                properties: {
                  osm_id: 245773022,
                  osm_key: 'place',
                  osm_value: 'town',
                  name: 'Manali',
                  state: 'Himachal Pradesh',
                  country: 'India',
                  countrycode: 'IN',
                },
                geometry: {
                  type: 'Point',
                  coordinates: [77.1872926, 32.2454608],
                },
              },
            ],
          }),
        });

      const res = await resolveGeocode('Manali', mockFetch as unknown as typeof fetch);
      expect(res.status).toBe('ok');
      expect(res.source).toBe('photon');
      expect(res.results.length).toBe(1);
      expect(res.results[0].name).toBe('Manali');
      expect(res.results[0].address?.state).toBe('Himachal Pradesh');
      expect(Number(res.results[0].lat)).toBeCloseTo(32.2454, 3);
    });

    it('falls back to Photon when Nominatim returns 200 empty and Photon returns results', async () => {
      const mockFetch = jest
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => [],
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                properties: {
                  osm_id: 999,
                  osm_key: 'place',
                  name: 'Kasol',
                  state: 'Himachal Pradesh',
                  country: 'India',
                  countrycode: 'IN',
                },
                geometry: {
                  type: 'Point',
                  coordinates: [77.315, 32.01],
                },
              },
            ],
          }),
        });

      const res = await resolveGeocode('Kasol', mockFetch as unknown as typeof fetch);
      expect(res.status).toBe('ok');
      expect(res.source).toBe('photon');
      expect(res.results.length).toBe(1);
      expect(res.results[0].name).toBe('Kasol');
    });
  });
});
