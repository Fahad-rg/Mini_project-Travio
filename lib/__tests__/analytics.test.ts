import {
  getCostBreakdownDonut,
  getFeeVsPopularityScatter,
  getPlacesPerCategory,
  getTripInsights,
  getVisitTimePerPlaceBars,
} from '@/lib/analytics';
import { Place, Stop, TripSummary } from '@/types';

const mockPlaces: Place[] = [
  {
    id: 'p1',
    name: 'Royal Palace',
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
    id: 'p2',
    name: 'Chamundi Hills',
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
    id: 'p3',
    name: 'Art Museum',
    city: 'Mysuru',
    category: 'museum',
    lat: 12.3082,
    lng: 76.6496,
    description: '',
    entryFee: 50,
    avgVisitMins: 75,
    openTime: '08:30',
    closeTime: '17:30',
    popularity: 4,
    rating: 4.3,
  },
  {
    id: 'p4',
    name: 'Heritage Market',
    city: 'Mysuru',
    category: 'shopping',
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
];

describe('Analytics Calculations Engine (lib/analytics.ts)', () => {
  test('getPlacesPerCategory groups categories and sorts descending by count', () => {
    const result = getPlacesPerCategory(mockPlaces, 'Mysuru');
    expect(result.length).toBe(4);
    // All categories in mockPlaces have 1 place each
    expect(result[0].value).toBe(1);
    expect(result.map((r) => r.category)).toContain('historical');
    expect(result.map((r) => r.category)).toContain('nature');
  });

  test('getFeeVsPopularityScatter maps entry fees, popularity, and categories', () => {
    const points = getFeeVsPopularityScatter(mockPlaces, 'Mysuru');
    expect(points.length).toBe(4);

    const palace = points.find((p) => p.placeId === 'p1');
    expect(palace?.entryFee).toBe(100);
    expect(palace?.popularity).toBe(5);
    expect(palace?.rating).toBe(4.8);

    const hill = points.find((p) => p.placeId === 'p2');
    expect(hill?.entryFee).toBe(0);
    expect(hill?.popularity).toBe(5);
  });

  test('getCostBreakdownDonut computes slices and handles empty cost', () => {
    const summary: TripSummary = {
      totalCost: 550,
      entryCost: 150,
      travelCost: 100,
      foodCost: 300,
      totalMins: 300,
      visitMins: 240,
      travelMins: 60,
      totalKm: 12,
      placeCount: 3,
      remainingBudget: 1450,
      warnings: [],
      perDay: [],
    };

    const slices = getCostBreakdownDonut(summary);
    expect(slices.length).toBe(3);
    expect(slices[0].label).toBe('Entry Tickets');
    expect(slices[0].value).toBe(150);
    expect(slices[1].label).toBe('Travel');
    expect(slices[1].value).toBe(100);
    expect(slices[2].label).toBe('Food Allowance');
    expect(slices[2].value).toBe(300);

    // Empty trip test
    const emptySummary: TripSummary = {
      ...summary,
      totalCost: 0,
      entryCost: 0,
      travelCost: 0,
      foodCost: 0,
    };
    const emptySlices = getCostBreakdownDonut(emptySummary);
    expect(emptySlices.length).toBe(1);
    expect(emptySlices[0].label).toBe('No expenses yet');
  });

  test('getVisitTimePerPlaceBars maps planned stops with customVisitMins support', () => {
    const stops: Stop[] = [
      { placeId: 'p1', day: 1, order: 0, customVisitMins: 90 }, // Custom 90 mins instead of 120
      { placeId: 'p2', day: 1, order: 1 }, // Default 60 mins
    ];

    const bars = getVisitTimePerPlaceBars(stops, mockPlaces);
    expect(bars.length).toBe(2);
    expect(bars[0].value).toBe(90);
    expect(bars[0].fullName).toBe('Royal Palace');
    expect(bars[1].value).toBe(60);
    expect(bars[1].fullName).toBe('Chamundi Hills');
  });

  test('getTripInsights calculates cheapest category, free place, best value, and average visit time', () => {
    const stops: Stop[] = [
      { placeId: 'p1', day: 1, order: 0 }, // 120 mins
      { placeId: 'p2', day: 1, order: 1 }, // 60 mins
    ];

    const insights = getTripInsights(mockPlaces, 'Mysuru', stops);

    // Cheapest category (nature and shopping have 0 avg fee)
    expect(insights.cheapestCategory.avgFee).toBe(0);

    // Most popular free place is Chamundi Hills (popularity 5, rating 4.6 vs Market 4, 4.4)
    expect(insights.mostPopularFreePlace?.name).toBe('Chamundi Hills');
    expect(insights.mostPopularFreePlace?.popularity).toBe(5);

    // Best value place is defined
    expect(insights.bestValuePlace).toBeDefined();

    // Average visit time of planned stops: (120 + 60) / 2 = 90 mins
    expect(insights.averageVisitTimeMins).toBe(90);
    expect(insights.totalPlacesInCity).toBe(4);
    expect(insights.freePlacesCount).toBe(2);
  });

  test('getTripInsights calculates average visit time across city when stops is empty', () => {
    const insights = getTripInsights(mockPlaces, 'Mysuru', []);
    // City average: (120 + 60 + 75 + 45) / 4 = 300 / 4 = 75
    expect(insights.averageVisitTimeMins).toBe(75);
  });
});
