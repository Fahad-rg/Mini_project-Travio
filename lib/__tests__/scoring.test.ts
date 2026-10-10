import placesData from '@/data/places.json';
import { rankPlaces, scorePlace } from '@/lib/scoring';
import { Place, Preferences } from '@/types';

const places = placesData as Place[];

describe('Scoring & Recommendation Engine (lib/scoring.ts)', () => {
  const samplePlace: Place = {
    id: 'test-palace',
    name: 'Test Palace',
    city: 'Mysuru',
    category: 'historical',
    lat: 12.3,
    lng: 76.6,
    description: 'A test palace',
    entryFee: 100,
    avgVisitMins: 60,
    openTime: '09:00',
    closeTime: '18:00',
    popularity: 5, // 5 / 5 = 1.0 -> weight 0.2
    rating: 5,     // 5 / 5 = 1.0 -> weight 0.15
  };

  test('scorePlace calculates exact weighted formula with interest match', () => {
    const prefs: Preferences = {
      city: 'Mysuru',
      budget: 1000, // affordability = 1 - 100/1000 = 0.9 -> 0.15 * 0.9 = 0.135
      days: 1,
      interests: ['historical'], // match = 1 -> 0.5 * 1 = 0.5
      travelMode: 'auto',
      dayStart: '09:00',
      dayEnd: '18:00',
      foodPerDay: 300,
    };

    // Expected score:
    // 0.5 * 1.0 + 0.2 * (5/5) + 0.15 * (5/5) + 0.15 * (1 - 100/1000)
    // = 0.5 + 0.2 + 0.15 + 0.135 = 0.985
    const score = scorePlace(samplePlace, prefs);
    expect(score).toBeCloseTo(0.985, 3);
  });

  test('scorePlace gives 0 interestMatch when category does not match interests', () => {
    const prefs: Preferences = {
      city: 'Mysuru',
      budget: 1000,
      days: 1,
      interests: ['nature'], // samplePlace is 'historical' -> match = 0
      travelMode: 'auto',
      dayStart: '09:00',
      dayEnd: '18:00',
      foodPerDay: 300,
    };

    // Expected score: 0.5*0 + 0.2*1 + 0.15*1 + 0.15*0.9 = 0 + 0.2 + 0.15 + 0.135 = 0.485
    const score = scorePlace(samplePlace, prefs);
    expect(score).toBeCloseTo(0.485, 3);
  });

  test('scorePlace clamps affordability between 0 and 1', () => {
    const expensivePlace: Place = {
      ...samplePlace,
      entryFee: 5000,
    };

    const lowBudgetPrefs: Preferences = {
      city: 'Mysuru',
      budget: 1000, // entryFee > budget -> negative raw affordability -> clamped to 0
      days: 1,
      interests: ['historical'],
      travelMode: 'auto',
      dayStart: '09:00',
      dayEnd: '18:00',
      foodPerDay: 300,
    };

    const score = scorePlace(expensivePlace, lowBudgetPrefs);
    // 0.5*1 + 0.2*1 + 0.15*1 + 0.15*0 = 0.85
    expect(score).toBeCloseTo(0.85, 3);
  });

  test('rankPlaces returns list sorted descending with matchPercent', () => {
    const prefs: Preferences = {
      city: 'Mysuru',
      budget: 2000,
      days: 2,
      interests: ['nature', 'religious'],
      travelMode: 'auto',
      dayStart: '09:00',
      dayEnd: '18:00',
      foodPerDay: 300,
    };

    const ranked = rankPlaces(places, prefs);

    expect(ranked.length).toBe(places.length);
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].score).toBeGreaterThanOrEqual(ranked[i].score);
    }

    // Top places should be nature or religious
    expect(['nature', 'religious']).toContain(ranked[0].place.category);
    expect(ranked[0].matchPercent).toBeGreaterThanOrEqual(ranked[ranked.length - 1].matchPercent);
    expect(ranked[0].matchPercent).toBeLessThanOrEqual(100);
  });
});
