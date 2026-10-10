import placesData from '@/data/places.json';
import {
  calculateDaySummary,
  calculateRoadDistanceKm,
  calculateTravelCost,
  calculateTravelMinutes,
  calculateTripSummary,
  haversineDistanceKm,
  minutesToTimeString,
  timeStringToMinutes,
} from '@/lib/calc';
import { Place, Preferences, Stop } from '@/types';

const places = placesData as Place[];
const placesMap: Record<string, Place> = Object.fromEntries(
  places.map((p) => [p.id, p])
);

describe('Trip Planner Calculation Engine (lib/calc.ts)', () => {
  test('time conversion helpers work bidirectionally', () => {
    expect(timeStringToMinutes('00:00')).toBe(0);
    expect(timeStringToMinutes('09:30')).toBe(570);
    expect(timeStringToMinutes('18:45')).toBe(1125);
    expect(timeStringToMinutes('23:59')).toBe(1439);

    expect(minutesToTimeString(0)).toBe('00:00');
    expect(minutesToTimeString(570)).toBe('09:30');
    expect(minutesToTimeString(1125)).toBe('18:45');
  });

  test('haversine distance calculates accurate geographic distance', () => {
    const palace = placesMap['mysore-palace'];
    const chamundi = placesMap['chamundi-hill'];
    expect(palace).toBeDefined();
    expect(chamundi).toBeDefined();

    const straightLine = haversineDistanceKm(
      palace.lat,
      palace.lng,
      chamundi.lat,
      chamundi.lng
    );
    // Straight line between Mysore Palace and Chamundi Hill is ~3.6 - 4.2 km
    expect(straightLine).toBeGreaterThan(3);
    expect(straightLine).toBeLessThan(5);

    const roadKm = calculateRoadDistanceKm(palace, chamundi);
    expect(roadKm).toBeGreaterThan(straightLine);
    expect(roadKm).toBeCloseTo(straightLine * 1.3, 1);
  });

  test('calculates mode-dependent travel minutes and costs', () => {
    const distanceKm = 10;

    // Speeds: walk 5km/h, bike 25km/h, auto 25km/h, cab 30km/h
    expect(calculateTravelMinutes(distanceKm, 'walk')).toBe(120);
    expect(calculateTravelMinutes(distanceKm, 'bike')).toBe(24);
    expect(calculateTravelMinutes(distanceKm, 'auto')).toBe(24);
    expect(calculateTravelMinutes(distanceKm, 'cab')).toBe(20);

    // Costs: walk 0, bike 4, auto 15, cab 18
    expect(calculateTravelCost(distanceKm, 'walk')).toBe(0);
    expect(calculateTravelCost(distanceKm, 'bike')).toBe(40);
    expect(calculateTravelCost(distanceKm, 'auto')).toBe(150);
    expect(calculateTravelCost(distanceKm, 'cab')).toBe(180);
  });

  test('computes day schedule and flags warnings', () => {
    const preferences: Preferences = {
      city: 'Mysuru',
      budget: 2000,
      days: 1,
      interests: ['historical', 'nature'],
      travelMode: 'auto',
      dayStart: '09:00',
      dayEnd: '18:00',
      foodPerDay: 300,
    };

    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'mysore-zoo', day: 1, order: 1 },
      { placeId: 'chamundi-hill', day: 1, order: 2 },
    ];

    const { summary, warnings } = calculateDaySummary(
      1,
      stops,
      placesMap,
      preferences
    );

    expect(summary.day).toBe(1);
    expect(summary.stops.length).toBe(3);
    // First stop arrival should match dayStart
    expect(summary.stops[0].arrival).toBe('09:00');
    expect(summary.km).toBeGreaterThan(0);
    expect(summary.visitMins).toBe(
      placesMap['mysore-palace'].avgVisitMins +
        placesMap['mysore-zoo'].avgVisitMins +
        placesMap['chamundi-hill'].avgVisitMins
    );
    expect(Array.isArray(warnings)).toBe(true);
  });

  test('generates complete trip summary with remaining budget', () => {
    const preferences: Preferences = {
      city: 'Mysuru',
      budget: 1500,
      days: 1,
      interests: ['historical'],
      travelMode: 'cab',
      dayStart: '09:30',
      dayEnd: '19:00',
      foodPerDay: 400,
    };

    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'jaganmohan-palace', day: 1, order: 1 },
    ];

    const summary = calculateTripSummary(stops, placesMap, preferences);

    expect(summary.placeCount).toBe(2);
    expect(summary.entryCost).toBe(100 + 50); // Mysore Palace (100) + Jaganmohan (50)
    expect(summary.foodCost).toBe(400);
    expect(summary.travelCost).toBeGreaterThanOrEqual(0);
    expect(summary.totalCost).toBe(
      summary.entryCost + summary.travelCost + summary.foodCost
    );
    expect(summary.remainingBudget).toBe(preferences.budget - summary.totalCost);
    expect(summary.remainingBudget).toBeGreaterThan(0);
  });

  test('detects OVER_BUDGET warning when costs exceed budget', () => {
    const lowBudgetPreferences: Preferences = {
      city: 'Mysuru',
      budget: 100, // Very low budget
      days: 1,
      interests: ['historical'],
      travelMode: 'cab',
      dayStart: '09:00',
      dayEnd: '18:00',
      foodPerDay: 300,
    };

    const stops: Stop[] = [{ placeId: 'mysore-palace', day: 1, order: 0 }];

    const summary = calculateTripSummary(stops, placesMap, lowBudgetPreferences);
    expect(summary.totalCost).toBeGreaterThan(100);
    const overBudgetWarn = summary.warnings.find((w) => w.type === 'OVER_BUDGET');
    expect(overBudgetWarn).toBeDefined();
  });
});
