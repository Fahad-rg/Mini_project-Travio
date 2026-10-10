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
});
