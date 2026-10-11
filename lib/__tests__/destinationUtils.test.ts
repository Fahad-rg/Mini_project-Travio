import {
  buildSlug,
  haversineDistanceKm,
  mapToCategory,
  sanitizeQuery,
  validateAndCleanPlaces,
} from '../../supabase/functions/_shared/utils';

describe('destinationUtils (Supabase Backend Shared Logic)', () => {
  describe('buildSlug', () => {
    it('generates deterministic lowercase slugs with country codes', () => {
      expect(buildSlug('Manali', 'IN')).toBe('manali-in');
      expect(buildSlug('Mysuru', 'in')).toBe('mysuru-in');
      expect(buildSlug('New York', 'US')).toBe('new-york-us');
      expect(buildSlug('São Paulo', 'br')).toBe('sao-paulo-br');
      expect(buildSlug('St. Moritz', 'CH')).toBe('st-moritz-ch');
      expect(buildSlug('Bengaluru / Bangalore', 'in')).toBe('bengaluru-bangalore-in');
    });

    it('handles unexpected inputs safely', () => {
      // @ts-expect-error test invalid input
      expect(buildSlug(null, 'IN')).toBe('city-in');
      expect(buildSlug('', 'IN')).toBe('city-in');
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

    it('rejects non-string queries', () => {
      const r = sanitizeQuery(12345);
      expect(r.valid).toBe(false);
    });
  });

  describe('haversineDistanceKm', () => {
    it('calculates accurate distance between known coordinates', () => {
      // Mysore Palace (12.3051, 76.6552) to Chamundi Hill (12.2743, 76.6713) is ~4.1 km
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

    it('returns null for unmappable string', () => {
      expect(mapToCategory('cryptocurrency')).toBeNull();
    });
  });

  describe('validateAndCleanPlaces', () => {
    const cityLat = 12.2958;
    const cityLng = 76.6394; // Mysuru centre

    it('filters out places outside distance, invalid fee, duration, or times', () => {
      const rawPlaces = [
        {
          name: 'Mysore Palace',
          category: 'historical',
          lat: 12.3051,
          lng: 76.6552,
          description: 'Grand royal residence of Wadiyars.',
          entry_fee: 100,
          avg_visit_mins: 120,
          open_time: '10:00',
          close_time: '17:30',
          popularity: 5,
          rating: 4.8,
          confidence: 0.95,
        },
        // > 60 km away
        {
          name: 'Bangalore Palace',
          category: 'historical',
          lat: 12.9988,
          lng: 77.5921,
          entry_fee: 250,
          avg_visit_mins: 90,
          open_time: '10:00',
          close_time: '17:00',
        },
        // Negative entry fee
        {
          name: 'Negative Fee Place',
          category: 'nature',
          lat: 12.3000,
          lng: 76.6400,
          entry_fee: -50,
          avg_visit_mins: 60,
          open_time: '09:00',
          close_time: '18:00',
        },
        // Duration > 720 mins
        {
          name: 'Absurd Duration Place',
          category: 'nature',
          lat: 12.3000,
          lng: 76.6400,
          entry_fee: 50,
          avg_visit_mins: 1000,
          open_time: '09:00',
          close_time: '18:00',
        },
        // Invalid time
        {
          name: 'Bad Time Place',
          category: 'museum',
          lat: 12.3000,
          lng: 76.6400,
          entry_fee: 20,
          avg_visit_mins: 60,
          open_time: '09:00',
          close_time: '25:99',
        },
        // Duplicate place
        {
          name: 'Mysore Palace',
          category: 'historical',
          lat: 12.3051,
          lng: 76.6552,
          entry_fee: 100,
          avg_visit_mins: 120,
          open_time: '10:00',
          close_time: '17:30',
          confidence: 0.5,
        },
        // Confidence < 0.6 flags needs_verification
        {
          name: 'Hidden Pottery Workshop',
          category: 'shopping',
          lat: 12.3100,
          lng: 76.6500,
          entry_fee: 0,
          avg_visit_mins: 45,
          open_time: '10:00',
          close_time: '18:00',
          confidence: 0.45,
        },
      ];

      const result = validateAndCleanPlaces(rawPlaces, cityLat, cityLng, 60);

      expect(result.validPlaces.length).toBe(2);
      expect(result.validPlaces[0].name).toBe('Mysore Palace');
      expect(result.validPlaces[0].needs_verification).toBe(false);

      expect(result.validPlaces[1].name).toBe('Hidden Pottery Workshop');
      expect(result.validPlaces[1].needs_verification).toBe(true);

      expect(result.rejected.length).toBe(5);
    });
  });
});
