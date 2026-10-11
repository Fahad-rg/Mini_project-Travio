import placesData from '@/data/places.json';
import {
  formatCityLabel,
  getSavedTripOverview,
  mergePlaceLists,
  placesForSavedTrip,
} from '@/lib/savedTrips';
import { Place, Preferences, Trip } from '@/types';

const places = placesData as Place[];

const prefs: Preferences = {
  city: 'Mysuru',
  budget: 1500,
  days: 1,
  interests: ['historical'],
  travelMode: 'auto',
  dayStart: '10:00',
  dayEnd: '18:00',
  foodPerDay: 300,
};

const baseTrip: Trip = {
  id: 't1',
  title: 'Heritage',
  preferences: prefs,
  stops: [
    { placeId: 'mysore-palace', day: 1, order: 0 },
    { placeId: 'chamundi-hill', day: 1, order: 1 },
  ],
  createdAt: '2026-10-11T00:00:00.000Z',
};

describe('savedTrips helpers', () => {
  test('formatCityLabel shows "Name, State" and falls back', () => {
    expect(formatCityLabel({ name: 'Manali', region: 'Himachal Pradesh' })).toBe(
      'Manali, Himachal Pradesh'
    );
    expect(formatCityLabel({ name: 'Goa', region: undefined })).toBe('Goa');
    expect(formatCityLabel(null, 'Mysuru')).toBe('Mysuru');
  });

  test('placesForSavedTrip prefers the snapshot', () => {
    const snapshot = places.slice(0, 2);
    expect(placesForSavedTrip({ ...baseTrip, placesSnapshot: snapshot }, places)).toBe(snapshot);
    expect(placesForSavedTrip(baseTrip, places)).toBe(places);
  });

  test('overview numbers match calculateTrip even when another city is active', () => {
    const snapshot = places.filter((p) => p.id === 'mysore-palace' || p.id === 'chamundi-hill');
    const trip: Trip = {
      ...baseTrip,
      placesSnapshot: snapshot,
      city: {
        id: 'mysuru',
        slug: 'mysuru-karnataka',
        name: 'Mysuru',
        region: 'Karnataka',
        country: 'India',
        lat: 12.3,
        lng: 76.65,
        status: 'ready',
        source: 'verified',
      },
    };
    // Active city has no matching places at all
    const overview = getSavedTripOverview(trip, []);
    expect(overview.placeCount).toBe(2);
    expect(overview.totalCost).toBeGreaterThan(0);
    expect(overview.cityLabel).toBe('Mysuru, Karnataka');
    expect(overview.days).toBe(1);
  });

  test('mergePlaceLists keeps snapshot places missing from the fresh list', () => {
    const fresh = places.slice(0, 1);
    const snapshot = places.slice(0, 3);
    const merged = mergePlaceLists(fresh, snapshot);
    expect(merged).toHaveLength(3);
    expect(new Set(merged.map((p) => p.id)).size).toBe(3);
  });
});
