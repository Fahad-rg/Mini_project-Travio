import placesData from '@/data/places.json';
import { nearestNeighbourOrder } from '@/lib/optimize';
import { Place, Stop } from '@/types';

const places = placesData as Place[];

describe('Route Optimization Engine (lib/optimize.ts)', () => {
  test('returns 0 distance and same stops for 0 or 1 stop without error', () => {
    const singleStop: Stop[] = [{ placeId: 'mysore-palace', day: 1, order: 0 }];
    const result = nearestNeighbourOrder(singleStop, places);

    expect(result.originalDistanceKm).toBe(0);
    expect(result.optimizedDistanceKm).toBe(0);
    expect(result.savingsKm).toBe(0);
    expect(result.suggestedStops.length).toBe(1);
    expect(result.suggestedStops[0].placeId).toBe('mysore-palace');
  });

  test('does not modify input stops array or place objects', () => {
    const initialStops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'chamundi-hill', day: 1, order: 1 },
      { placeId: 'devaraja-market', day: 1, order: 2 },
    ];
    const frozenCopy = JSON.parse(JSON.stringify(initialStops));

    const result = nearestNeighbourOrder(initialStops, places);

    // Initial array must be unaltered
    expect(initialStops).toEqual(frozenCopy);
    expect(result.suggestedStops).toBeDefined();
    expect(result.suggestedStops).not.toBe(initialStops);
  });

  test('optimizes a zigzag route to reduce or maintain distance', () => {
    // Deliberately zigzag route: Mysore Palace (center) -> Chamundi Hill (south) -> Devaraja Market (center) -> Nandi Statue (south hill)
    const zigzagStops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'chamundi-hill', day: 1, order: 1 },
      { placeId: 'devaraja-market', day: 1, order: 2 },
      { placeId: 'nandi-statue', day: 1, order: 3 },
    ];

    const result = nearestNeighbourOrder(zigzagStops, places, 'mysore-palace');

    expect(result.originalDistanceKm).toBeGreaterThan(0);
    expect(result.optimizedDistanceKm).toBeLessThanOrEqual(result.originalDistanceKm);
    expect(result.savingsKm).toBeGreaterThanOrEqual(0);
    expect(result.suggestedStops.length).toBe(4);
    // Preserves all places
    const ids = result.suggestedStops.map((s) => s.placeId);
    expect(ids).toContain('mysore-palace');
    expect(ids).toContain('chamundi-hill');
    expect(ids).toContain('devaraja-market');
    expect(ids).toContain('nandi-statue');
  });

  test('respects startPlaceId when provided', () => {
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'chamundi-hill', day: 1, order: 1 },
      { placeId: 'devaraja-market', day: 1, order: 2 },
    ];

    const result = nearestNeighbourOrder(stops, places, 'chamundi-hill');
    expect(result.suggestedStops[0].placeId).toBe('chamundi-hill');
    expect(result.suggestedStops[0].order).toBe(0);
  });
});
