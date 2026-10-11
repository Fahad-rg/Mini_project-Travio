import { generateSuggestions } from '@/lib/suggestions';
import { calculateTrip } from '@/lib/tripCalc';
import { DayWeather, Place, Preferences, Stop } from '@/types';

const mockPlaces: Place[] = [
  {
    id: 'mysore-palace',
    name: 'Mysore Palace',
    city: 'Mysuru',
    category: 'historical',
    lat: 12.3051,
    lng: 76.6552,
    description: '',
    entryFee: 100,
    avgVisitMins: 120,
    openTime: '10:00',
    closeTime: '17:30',
    popularity: 5,
    rating: 4.8,
  },
  {
    id: 'expensive-art',
    name: 'Expensive Art Gallery',
    city: 'Mysuru',
    category: 'museum',
    lat: 12.3082,
    lng: 76.6496,
    description: '',
    entryFee: 800, // Very high fee
    avgVisitMins: 60,
    openTime: '10:00',
    closeTime: '17:00',
    popularity: 3,
    rating: 3.5, // Low rating
  },
  {
    id: 'chamundi-hill',
    name: 'Chamundi Hill',
    city: 'Mysuru',
    category: 'nature',
    lat: 12.2753,
    lng: 76.6703,
    description: '',
    entryFee: 0,
    avgVisitMins: 60,
    openTime: '06:00',
    closeTime: '21:00',
    popularity: 5,
    rating: 4.6,
  },
  {
    id: 'early-closing-temple',
    name: 'Early Closing Temple',
    city: 'Mysuru',
    category: 'religious',
    lat: 12.3116,
    lng: 76.6515,
    description: '',
    entryFee: 20,
    avgVisitMins: 45,
    openTime: '07:00',
    closeTime: '11:00', // Closes early at 11:00
    popularity: 4,
    rating: 4.5,
  },
];

const basePrefs: Preferences = {
  city: 'Mysuru',
  budget: 2000,
  days: 1,
  interests: ['historical', 'nature'],
  travelMode: 'auto',
  dayStart: '09:00',
  dayEnd: '19:00',
  foodPerDay: 300,
};

describe('Rule-Based Suggestions Engine (lib/suggestions.ts)', () => {
  test('Rule 1: Suggests removing the stop with the lowest score-per-rupee when over budget', () => {
    const tightPrefs: Preferences = {
      ...basePrefs,
      budget: 500, // Low budget
    };

    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'expensive-art', day: 1, order: 1 }, // ₹800 fee -> over budget
    ];

    const summary = calculateTrip(mockPlaces, stops, tightPrefs);
    expect(summary.remainingBudget).toBeLessThan(0);

    const suggestions = generateSuggestions(mockPlaces, stops, tightPrefs, summary);
    const overBudgetSuggestion = suggestions.find((s) => s.type === 'REMOVE_LOW_VALUE');

    expect(overBudgetSuggestion).toBeDefined();
    expect(overBudgetSuggestion?.placeId).toBe('expensive-art');
    expect(overBudgetSuggestion?.actionText).toContain('Remove Expensive Art Gallery');
    expect(overBudgetSuggestion?.savingsOrCost).toBe(800);
  });

  test('Rule 2: Suggests top-scoring unvisited place when under budget with available time', () => {
    // Only 1 stop planned (120 mins). Day finishes around 11:00. Day ends at 19:00.
    const stops: Stop[] = [{ placeId: 'mysore-palace', day: 1, order: 0 }];

    const summary = calculateTrip(mockPlaces, stops, basePrefs);
    expect(summary.remainingBudget).toBeGreaterThan(0);

    const suggestions = generateSuggestions(mockPlaces, stops, basePrefs, summary);
    const addSuggestion = suggestions.find((s) => s.type === 'ADD_RECOMMENDED_PLACE');

    expect(addSuggestion).toBeDefined();
    // Chamundi Hill is free, popular (5), rating 4.6 and matches nature interest
    expect(addSuggestion?.targetPlaceId).toBe('chamundi-hill');
    expect(addSuggestion?.day).toBe(1);
    expect(addSuggestion?.actionText).toBe('Add to Day 1');
  });

  test('Rule 3: Suggests swapping order when place arrives after closing time', () => {
    // Palace visits 10:00 to 12:00. Temple closes at 11:00.
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'early-closing-temple', day: 1, order: 1 },
    ];

    const summary = calculateTrip(mockPlaces, stops, basePrefs);
    // Arrival at temple is around 12:04, but temple closes at 11:00
    const closingWarning = summary.warnings.find((w) => w.type === 'ARRIVES_AFTER_CLOSING');
    expect(closingWarning).toBeDefined();

    const suggestions = generateSuggestions(mockPlaces, stops, basePrefs, summary);
    const swapSuggestion = suggestions.find((s) => s.type === 'SWAP_ORDER');

    expect(swapSuggestion).toBeDefined();
    expect(swapSuggestion?.placeId).toBe('early-closing-temple');
    expect(swapSuggestion?.actionText).toContain('Move Earlier in Day 1');
  });

  test('Rule 4: Suggests indoor attractions when rain probability exceeds 60%', () => {
    const stops: Stop[] = [{ placeId: 'chamundi-hill', day: 1, order: 0 }]; // Outdoor
    const summary = calculateTrip(mockPlaces, stops, basePrefs);

    const rainyWeather: Record<number, DayWeather> = {
      1: {
        day: 1,
        date: '2026-10-11',
        maxTemp: 24,
        minTemp: 18,
        precipitationProbability: 80, // Heavy rain forecast
        weatherCode: 63,
        weatherCondition: 'Rain',
        iconName: 'rainy',
      },
    };

    const suggestions = generateSuggestions(
      mockPlaces,
      stops,
      basePrefs,
      summary,
      rainyWeather
    );
    const rainSuggestion = suggestions.find((s) => s.type === 'RAIN_INDOOR');

    expect(rainSuggestion).toBeDefined();
    expect(rainSuggestion?.day).toBe(1);
    expect(rainSuggestion?.title).toContain('Rain Alert for Day 1 (80%)');
    expect(rainSuggestion?.description).toContain('indoor attractions');
  });

  test('generates suggestions for destinations with case differences or remote places', () => {
    const manaliPlaces: Place[] = [
      {
        id: 'hadimba-temple',
        name: 'Hadimba Temple',
        city: 'Manali',
        category: 'religious',
        lat: 32.2498,
        lng: 77.1706,
        description: '',
        entryFee: 50,
        avgVisitMins: 45,
        openTime: '08:00',
        closeTime: '18:00',
        popularity: 5,
        rating: 4.7,
      },
      {
        id: 'solang-valley',
        name: 'Solang Valley',
        city: 'manali', // lowercase
        category: 'adventure',
        lat: 32.3161,
        lng: 77.1578,
        description: '',
        entryFee: 0,
        avgVisitMins: 120,
        openTime: '09:00',
        closeTime: '18:00',
        popularity: 5,
        rating: 4.8,
      },
    ];

    const manaliPrefs: Preferences = {
      ...basePrefs,
      city: 'Manali',
      budget: 3000,
    };

    const stops: Stop[] = [{ placeId: 'hadimba-temple', day: 1, order: 0 }];
    const summary = calculateTrip(manaliPlaces, stops, manaliPrefs);

    const suggestions = generateSuggestions(manaliPlaces, stops, manaliPrefs, summary);
    const addSuggestion = suggestions.find((s) => s.type === 'ADD_RECOMMENDED_PLACE');

    expect(addSuggestion).toBeDefined();
    expect(addSuggestion?.targetPlaceId).toBe('solang-valley');
  });
});
