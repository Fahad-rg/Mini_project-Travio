import { reindexContiguous, useTripStore } from '@/store/tripStore';
import { Stop } from '@/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Helper to verify that stop order values are strictly contiguous (0, 1, 2, ...) per day
function assertContiguousOrders(stops: Stop[]) {
  const days = Array.from(new Set(stops.map((s) => s.day)));
  for (const day of days) {
    const dayStops = stops
      .filter((s) => s.day === day)
      .sort((a, b) => a.order - b.order);
    dayStops.forEach((stop, expectedIndex) => {
      expect(stop.order).toBe(expectedIndex);
    });
  }
}

describe('Zustand Trip Store Actions & Reducers (store/tripStore.ts)', () => {
  beforeEach(() => {
    // Reset store before each test
    useTripStore.setState({
      preferences: {
        city: 'Mysuru',
        budget: 3000,
        days: 2,
        interests: ['historical', 'nature'],
        travelMode: 'auto',
        dayStart: '09:00',
        dayEnd: '19:00',
        foodPerDay: 300,
      },
      stops: [],
      savedTrips: [],
      hasConfiguredPreferences: false,
    });
  });

  test('setPreferences updates partial preferences', () => {
    const store = useTripStore.getState();
    store.setPreferences({ budget: 5000, travelMode: 'cab' });

    const updated = useTripStore.getState().preferences;
    expect(updated.budget).toBe(5000);
    expect(updated.travelMode).toBe('cab');
    expect(updated.city).toBe('Mysuru'); // Unchanged
  });

  test('addStop appends stops and maintains contiguous order', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-zoo', 1);
    store.addStop('chamundi-hill', 1);
    store.addStop('brindavan-gardens', 2);

    const { stops } = useTripStore.getState();
    expect(stops.length).toBe(4);
    assertContiguousOrders(stops);

    const day1Stops = stops.filter((s) => s.day === 1);
    expect(day1Stops[0]).toEqual({ placeId: 'mysore-palace', day: 1, order: 0 });
    expect(day1Stops[1]).toEqual({ placeId: 'mysore-zoo', day: 1, order: 1 });
    expect(day1Stops[2]).toEqual({ placeId: 'chamundi-hill', day: 1, order: 2 });

    const day2Stops = stops.filter((s) => s.day === 2);
    expect(day2Stops[0]).toEqual({ placeId: 'brindavan-gardens', day: 2, order: 0 });
  });

  test('addStop prevents duplicate places on the same day', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-palace', 1); // Duplicate attempt

    const { stops } = useTripStore.getState();
    expect(stops.length).toBe(1);
    assertContiguousOrders(stops);
  });

  test('removeStop removes place and re-indexes remaining stops contiguously', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-zoo', 1);
    store.addStop('chamundi-hill', 1);

    // Remove middle stop
    store.removeStop('mysore-zoo', 1);

    const { stops } = useTripStore.getState();
    expect(stops.length).toBe(2);
    expect(stops.map((s) => s.placeId)).toEqual(['mysore-palace', 'chamundi-hill']);
    assertContiguousOrders(stops);
    expect(stops[0].order).toBe(0);
    expect(stops[1].order).toBe(1);
  });

  test('reorderStops keeps orders contiguous for the day', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-zoo', 1);
    store.addStop('chamundi-hill', 1);

    const reversed: Stop[] = [
      { placeId: 'chamundi-hill', day: 1, order: 0 },
      { placeId: 'mysore-zoo', day: 1, order: 1 },
      { placeId: 'mysore-palace', day: 1, order: 2 },
    ];

    store.reorderStops(1, reversed);

    const { stops } = useTripStore.getState();
    assertContiguousOrders(stops);
    expect(stops[0].placeId).toBe('chamundi-hill');
    expect(stops[0].order).toBe(0);
    expect(stops[2].placeId).toBe('mysore-palace');
    expect(stops[2].order).toBe(2);
  });

  test('moveStopToDay moves stop to target day and maintains contiguous orders on both days', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-zoo', 1);
    store.addStop('chamundi-hill', 1);
    store.addStop('brindavan-gardens', 2);

    // Move mysore-zoo from day 1 to day 2
    store.moveStopToDay('mysore-zoo', 1, 2);

    const { stops } = useTripStore.getState();
    assertContiguousOrders(stops);

    const day1 = stops.filter((s) => s.day === 1);
    expect(day1.map((s) => s.placeId)).toEqual(['mysore-palace', 'chamundi-hill']);
    expect(day1[0].order).toBe(0);
    expect(day1[1].order).toBe(1);

    const day2 = stops.filter((s) => s.day === 2);
    expect(day2.map((s) => s.placeId)).toEqual(['brindavan-gardens', 'mysore-zoo']);
    expect(day2[0].order).toBe(0);
    expect(day2[1].order).toBe(1);
  });

  test('setCustomVisitMins modifies only the targeted stop', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-zoo', 1);

    store.setCustomVisitMins('mysore-palace', 1, 90);

    const { stops } = useTripStore.getState();
    const palace = stops.find((s) => s.placeId === 'mysore-palace');
    const zoo = stops.find((s) => s.placeId === 'mysore-zoo');

    expect(palace?.customVisitMins).toBe(90);
    expect(zoo?.customVisitMins).toBeUndefined();
  });

  test('clearTrip resets stops to empty array', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.clearTrip();

    expect(useTripStore.getState().stops).toEqual([]);
  });

  test('saveTrip, loadTrip, and deleteTrip manage saved trips', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('mysore-zoo', 1);

    const saved = store.saveTrip('My Heritage Tour');
    expect(saved.id).toBeDefined();
    expect(saved.title).toBe('My Heritage Tour');
    expect(saved.stops.length).toBe(2);
    expect(useTripStore.getState().savedTrips.length).toBe(1);

    // Clear current trip
    store.clearTrip();
    expect(useTripStore.getState().stops.length).toBe(0);

    // Load saved trip
    store.loadTrip(saved.id);
    const loadedStops = useTripStore.getState().stops;
    expect(loadedStops.length).toBe(2);
    assertContiguousOrders(loadedStops);

    // Delete trip
    store.deleteTrip(saved.id);
    expect(useTripStore.getState().savedTrips.length).toBe(0);
  });

  test('renameTrip updates title of targeted saved trip', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);

    const saved = store.saveTrip('Initial Title');
    expect(saved.title).toBe('Initial Title');

    store.renameTrip(saved.id, 'Updated Grand Tour');
    expect(useTripStore.getState().savedTrips[0].title).toBe('Updated Grand Tour');
  });

  test('duplicateTrip clones trip with Copy of prefix and independent id', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('chamundi-hill', 1);

    const original = store.saveTrip('Heritage Tour');
    const duplicate = store.duplicateTrip(original.id);

    expect(duplicate).toBeDefined();
    expect(duplicate?.id).not.toBe(original.id);
    expect(duplicate?.title).toBe('Copy of Heritage Tour');
    expect(duplicate?.stops.length).toBe(2);
    expect(useTripStore.getState().savedTrips.length).toBe(2);
  });

  test('applyOptimizedOrder applies suggested stops and ensures contiguous order', () => {
    const store = useTripStore.getState();
    store.addStop('mysore-palace', 1);
    store.addStop('chamundi-hill', 1);
    store.addStop('devaraja-market', 1);

    const optimized: Stop[] = [
      { placeId: 'devaraja-market', day: 1, order: 0 },
      { placeId: 'mysore-palace', day: 1, order: 1 },
      { placeId: 'chamundi-hill', day: 1, order: 2 },
    ];

    store.applyOptimizedOrder(1, optimized);

    const { stops } = useTripStore.getState();
    assertContiguousOrders(stops);
    expect(stops[0].placeId).toBe('devaraja-market');
    expect(stops[1].placeId).toBe('mysore-palace');
    expect(stops[2].placeId).toBe('chamundi-hill');
  });

  test('reindexContiguous helper correctly renumbers arbitrary stop orders', () => {
    const unorderedStops: Stop[] = [
      { placeId: 'p3', day: 1, order: 10 },
      { placeId: 'p1', day: 1, order: 2 },
      { placeId: 'p2', day: 1, order: 5 },
      { placeId: 'd2_p2', day: 2, order: 8 },
      { placeId: 'd2_p1', day: 2, order: 0 },
    ];

    const reindexed = reindexContiguous(unorderedStops);
    assertContiguousOrders(reindexed);

    const day1 = reindexed.filter((s) => s.day === 1);
    expect(day1.map((s) => s.placeId)).toEqual(['p1', 'p2', 'p3']);
    expect(day1.map((s) => s.order)).toEqual([0, 1, 2]);

    const day2 = reindexed.filter((s) => s.day === 2);
    expect(day2.map((s) => s.placeId)).toEqual(['d2_p1', 'd2_p2']);
    expect(day2.map((s) => s.order)).toEqual([0, 1]);
  });

  test('full end-to-end flow: add 4 places -> reorder -> optimize -> verify summary update -> save trip', () => {
    const placesData = require('@/data/places.json');
    const { calculateTrip } = require('@/lib/tripCalc');
    const { nearestNeighbourOrder } = require('@/lib/optimize');

    const store = useTripStore.getState();
    const prefs = store.preferences;

    // 1. Add 4 places to Day 1
    store.addStop('mysore-palace', 1);
    store.addStop('chamundi-hill', 1);
    store.addStop('devaraja-market', 1);
    store.addStop('st-philomenas-church', 1);

    expect(useTripStore.getState().stops.length).toBe(4);

    // 2. Simulate dragging / manual reordering
    const currentDay1Stops = useTripStore.getState().stops.filter((s) => s.day === 1);
    const draggedOrder: Stop[] = [
      currentDay1Stops[3], // st-philomenas-church
      currentDay1Stops[1], // chamundi-hill
      currentDay1Stops[0], // mysore-palace
      currentDay1Stops[2], // devaraja-market
    ].map((stop, idx) => ({ ...stop, order: idx }));

    store.reorderStops(1, draggedOrder);

    // 3. Calculate summary before optimization
    const stopsBeforeOpt = useTripStore.getState().stops;
    const summaryBeforeOpt = calculateTrip(placesData, stopsBeforeOpt, prefs);
    expect(summaryBeforeOpt.placeCount).toBe(4);
    expect(summaryBeforeOpt.perDay.length).toBe(prefs.days);
    expect(summaryBeforeOpt.perDay[0].stops.length).toBe(4);
    expect(summaryBeforeOpt.totalKm).toBeGreaterThan(0);

    // 4. Run optimization algorithm (pure function, does NOT mutate store)
    const day1Stops = stopsBeforeOpt.filter((s) => s.day === 1);
    const optResult = nearestNeighbourOrder(day1Stops, placesData);
    expect(optResult.suggestedStops.length).toBe(4);
    expect(useTripStore.getState().stops).toEqual(stopsBeforeOpt); // User agency: store unmutated!

    // 5. User explicitly applies optimized order
    store.applyOptimizedOrder(1, optResult.suggestedStops);
    const stopsAfterOpt = useTripStore.getState().stops;
    assertContiguousOrders(stopsAfterOpt);

    // 6. Verify summary updates with optimized metrics
    const summaryAfterOpt = calculateTrip(placesData, stopsAfterOpt, prefs);
    expect(summaryAfterOpt.totalKm).toBeLessThanOrEqual(summaryBeforeOpt.totalKm);
    expect(summaryAfterOpt.travelCost).toBeLessThanOrEqual(summaryBeforeOpt.travelCost);
    expect(summaryAfterOpt.placeCount).toBe(4);

    // 7. Save trip
    const saved = store.saveTrip('Optimized 4-Place Heritage Tour');
    expect(saved.id).toBeDefined();
    expect(saved.title).toBe('Optimized 4-Place Heritage Tour');
    expect(saved.stops.length).toBe(4);
    expect(useTripStore.getState().savedTrips.length).toBe(1);
    expect(useTripStore.getState().savedTrips[0].id).toBe(saved.id);
  });

  test('useRoadRoutes defaults to true and setUseRoadRoutes toggles it', () => {
    expect(useTripStore.getState().useRoadRoutes).toBe(true);

    useTripStore.getState().setUseRoadRoutes(false);
    expect(useTripStore.getState().useRoadRoutes).toBe(false);

    useTripStore.getState().setUseRoadRoutes(true);
    expect(useTripStore.getState().useRoadRoutes).toBe(true);
  });

  test('setRouteOverrides sets and clears route overrides', () => {
    expect(useTripStore.getState().routeOverrides).toBeUndefined();

    useTripStore.getState().setRouteOverrides({
      legs: {
        'p1->p2': { distanceKm: 7.2, durationMins: 18 },
      },
    });

    expect(useTripStore.getState().routeOverrides?.legs?.['p1->p2'].distanceKm).toBe(7.2);

    useTripStore.getState().setRouteOverrides(undefined);
    expect(useTripStore.getState().routeOverrides).toBeUndefined();
  });
});
