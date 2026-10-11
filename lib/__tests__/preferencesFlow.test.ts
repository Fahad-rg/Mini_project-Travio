import placesData from '@/data/places.json';
import { calculateTrip } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place } from '@/types';

const allPlaces = placesData as Place[];

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('Trip Preferences & Navigation State Flows', () => {
  beforeEach(() => {
    useTripStore.setState({
      preferences: {
        city: 'Mysuru',
        budget: 3000,
        days: 1,
        interests: ['historical', 'nature', 'religious'],
        travelMode: 'auto',
        dayStart: '09:00',
        dayEnd: '19:00',
        foodPerDay: 300,
      },
      stops: [
        { placeId: 'mysore-palace', day: 1, order: 0 },
        { placeId: 'mysore-zoo', day: 1, order: 1 },
      ],
      savedTrips: [
        {
          id: 'test-saved-trip',
          title: 'Saved Historical Tour',
          preferences: {
            city: 'Mysuru',
            budget: 5000,
            days: 2,
            interests: ['historical'],
            travelMode: 'cab',
            dayStart: '09:00',
            dayEnd: '18:00',
            foodPerDay: 400,
          },
          stops: [{ placeId: 'mysore-palace', day: 1, order: 0 }],
          createdAt: new Date().toISOString(),
        },
      ],
      hasConfiguredPreferences: true,
    });
  });

  test('Updating budget only preserves stops and recalculates live metrics', () => {
    const store = useTripStore.getState();
    const initialStops = store.stops;
    expect(initialStops.length).toBe(2);

    // Initial calculation with 3000 budget
    const initialSummary = calculateTrip(allPlaces, initialStops, store.preferences);
    expect(initialSummary.remainingBudget).toBe(3000 - initialSummary.totalCost);

    // Edit budget to 6000
    store.setPreferences({ budget: 6000 });

    const updatedState = useTripStore.getState();
    // Stops must remain untouched
    expect(updatedState.stops).toEqual(initialStops);
    expect(updatedState.preferences.budget).toBe(6000);

    // Live calculation reflects updated remaining budget
    const updatedSummary = calculateTrip(allPlaces, updatedState.stops, updatedState.preferences);
    expect(updatedSummary.totalCost).toBe(initialSummary.totalCost);
    expect(updatedSummary.remainingBudget).toBe(6000 - updatedSummary.totalCost);
  });

  test('Updating travel mode, interests, times, or food preserves existing stops', () => {
    const store = useTripStore.getState();
    const initialStops = store.stops;

    store.setPreferences({
      travelMode: 'cab',
      interests: ['nature', 'adventure'],
      dayStart: '08:00',
      dayEnd: '20:00',
      foodPerDay: 500,
    });

    const updatedState = useTripStore.getState();
    expect(updatedState.stops).toEqual(initialStops);
    expect(updatedState.preferences.travelMode).toBe('cab');
    expect(updatedState.preferences.foodPerDay).toBe(500);
  });

  test('Changing destination clears stops while leaving saved trips untouched', () => {
    const store = useTripStore.getState();
    expect(store.stops.length).toBe(2);
    expect(store.savedTrips.length).toBe(1);

    // Simulate destination change confirmation
    store.clearTrip();
    store.setPreferences({ city: 'Bengaluru', days: 2 });

    const updatedState = useTripStore.getState();
    expect(updatedState.preferences.city).toBe('Bengaluru');
    expect(updatedState.preferences.days).toBe(2);
    expect(updatedState.stops.length).toBe(0);

    // Saved trips must remain untouched
    expect(updatedState.savedTrips.length).toBe(1);
    expect(updatedState.savedTrips[0].id).toBe('test-saved-trip');
    expect(updatedState.savedTrips[0].title).toBe('Saved Historical Tour');
  });

  test('Start a new trip clears current stops and leaves saved trips untouched', () => {
    const store = useTripStore.getState();
    expect(store.stops.length).toBe(2);
    expect(store.savedTrips.length).toBe(1);

    // Action: Start new trip
    store.clearTrip();

    const updatedState = useTripStore.getState();
    expect(updatedState.stops.length).toBe(0);
    expect(updatedState.savedTrips.length).toBe(1);
    expect(updatedState.savedTrips[0].id).toBe('test-saved-trip');
    expect(updatedState.hasConfiguredPreferences).toBe(true);
  });

  test('First launch flag toggles correctly', () => {
    useTripStore.setState({ hasConfiguredPreferences: false });
    expect(useTripStore.getState().hasConfiguredPreferences).toBe(false);

    useTripStore.getState().setHasConfiguredPreferences(true);
    expect(useTripStore.getState().hasConfiguredPreferences).toBe(true);
  });
});
