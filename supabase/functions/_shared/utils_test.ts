// Deno unit tests for Travio backend shared validation and slug utilities
// Run with: deno test supabase/functions/_shared/utils_test.ts

import {
  assertEquals,
  assertExists,
} from 'https://deno.land/std@0.224.0/assert/mod.ts';

import {
  buildSlug,
  haversineDistanceKm,
  mapToCategory,
  sanitizeQuery,
  validateAndCleanPlaces,
} from './utils.ts';

// 1. Slug Generation Tests
Deno.test('buildSlug - formats city and country correctly', () => {
  assertEquals(buildSlug('Manali', 'IN'), 'manali-in');
  assertEquals(buildSlug('Mysuru', 'in'), 'mysuru-in');
  assertEquals(buildSlug('New York', 'US'), 'new-york-us');
  assertEquals(buildSlug('São Paulo', 'br'), 'sao-paulo-br');
  assertEquals(buildSlug('St. Moritz', 'CH'), 'st-moritz-ch');
  assertEquals(buildSlug('Bengaluru / Bangalore', 'in'), 'bengaluru-bangalore-in');
  assertEquals(buildSlug('', 'in'), 'city-in');
});

// 2. Query Sanitization & Validation Tests
Deno.test('sanitizeQuery - accepts valid queries', () => {
  const r1 = sanitizeQuery('Manali');
  assertEquals(r1.valid, true);
  assertEquals(r1.query, 'Manali');

  const r2 = sanitizeQuery('   Ooty hill station   ');
  assertEquals(r2.valid, true);
  assertEquals(r2.query, 'Ooty hill station');
});

Deno.test('sanitizeQuery - rejects queries shorter than 2 chars', () => {
  const r1 = sanitizeQuery('a');
  assertEquals(r1.valid, false);
  assertExists(r1.error);

  const r2 = sanitizeQuery('   ');
  assertEquals(r2.valid, false);
  assertExists(r2.error);
});

Deno.test('sanitizeQuery - rejects queries longer than 80 chars', () => {
  const longQuery = 'A'.repeat(81);
  const r = sanitizeQuery(longQuery);
  assertEquals(r.valid, false);
  assertExists(r.error);
});

Deno.test('sanitizeQuery - strips HTML tags and control characters', () => {
  const r = sanitizeQuery('<script>alert("hack")</script>Jaipur');
  assertEquals(r.valid, true);
  assertEquals(r.query, 'script alert hack /script Jaipur');
});

// 3. Haversine Distance Tests
Deno.test('haversineDistanceKm - calculates accurate distance', () => {
  // Mysore Palace (12.3051, 76.6552) to Chamundi Hill (12.2743, 76.6713) is ~4.1 km
  const dist = haversineDistanceKm(12.3051, 76.6552, 12.2743, 76.6713);
  assertEquals(dist >= 3.8 && dist <= 4.5, true);

  // Same point distance should be 0
  assertEquals(haversineDistanceKm(12.3051, 76.6552, 12.3051, 76.6552), 0);
});

// 4. Category Mapping Tests
Deno.test('mapToCategory - maps exact domain categories', () => {
  assertEquals(mapToCategory('historical'), 'historical');
  assertEquals(mapToCategory('nature'), 'nature');
  assertEquals(mapToCategory('religious'), 'religious');
  assertEquals(mapToCategory('food'), 'food');
  assertEquals(mapToCategory('shopping'), 'shopping');
  assertEquals(mapToCategory('adventure'), 'adventure');
  assertEquals(mapToCategory('museum'), 'museum');
});

Deno.test('mapToCategory - maps synonyms to valid categories', () => {
  assertEquals(mapToCategory('Historic Fort'), 'historical');
  assertEquals(mapToCategory('Hindu Temple'), 'religious');
  assertEquals(mapToCategory('Waterfalls & Garden'), 'nature');
  assertEquals(mapToCategory('Art Gallery'), 'museum');
  assertEquals(mapToCategory('Trekking & Camping'), 'adventure');
  assertEquals(mapToCategory('Street Bazaar'), 'shopping');
});

// 5. Place Validation & Cleaning Tests
Deno.test('validateAndCleanPlaces - filters out invalid and out-of-range places', () => {
  const cityLat = 12.2958;
  const cityLng = 76.6394; // Mysuru centre

  const rawPlaces = [
    // 1. Valid place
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
    // 2. Out of distance place (> 60 km away, e.g. Bengaluru ~140 km)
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
    // 3. Negative entry fee (insane)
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
    // 4. Absurd visit duration (> 720 mins)
    {
      name: 'Absurd Duration Place',
      category: 'nature',
      lat: 12.3000,
      lng: 76.6400,
      entry_fee: 50,
      avg_visit_mins: 2000,
      open_time: '09:00',
      close_time: '18:00',
    },
    // 5. Invalid close time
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
    // 6. Duplicate place with lower confidence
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
    // 7. Valid low-confidence place (should flag needs_verification)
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

  // Exactly 2 valid places: Mysore Palace & Hidden Pottery Workshop
  assertEquals(result.validPlaces.length, 2);
  assertEquals(result.validPlaces[0].name, 'Mysore Palace');
  assertEquals(result.validPlaces[0].needs_verification, false);

  assertEquals(result.validPlaces[1].name, 'Hidden Pottery Workshop');
  assertEquals(result.validPlaces[1].needs_verification, true); // confidence < 0.6

  // 5 rejected items (Bangalore Palace, negative fee, absurd duration, bad time, duplicate)
  assertEquals(result.rejected.length, 5);
});
