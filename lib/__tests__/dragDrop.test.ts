import {
  applyMoveStopToDaySlot,
  buildItineraryRows,
  buildRearrangePlan,
  resolveStopsAfterDrag,
} from '@/lib/dragDrop';
import { calculateTrip } from '@/lib/tripCalc';
import { Place, Preferences, Stop } from '@/types';

const makePlace = (overrides: Partial<Place> & { id: string; name: string }): Place => ({
  city: 'Mangaluru',
  category: 'historical',
  lat: 12.87,
  lng: 74.84,
  entryFee: 0,
  avgVisitMins: 60,
  rating: 4.5,
  openTime: '09:00',
  closeTime: '18:00',
  description: 'Test place',
  popularity: 80,
  ...overrides,
});

describe('Itinerary Drag-and-Drop & Cross-Day Preservation (lib/dragDrop.ts)', () => {
  const places: Place[] = [
    makePlace({ id: 'p1', name: 'Kadri Temple', lat: 12.885, lng: 74.855, openTime: '06:00', closeTime: '20:00' }),
    makePlace({ id: 'p2', name: 'Machali', lat: 12.875, lng: 74.845, openTime: '11:30', closeTime: '15:30' }),
    makePlace({ id: 'p3', name: 'Kudroli Temple', lat: 12.878, lng: 74.832, openTime: '06:00', closeTime: '21:00' }),
    makePlace({ id: 'p4', name: 'Bejai Museum', lat: 12.886, lng: 74.843, openTime: '09:30', closeTime: '17:30', closedDays: [2] }), // Closed Tuesday
    makePlace({ id: 'p5', name: 'Panambur Beach', lat: 12.942, lng: 74.801, openTime: '05:00', closeTime: '21:00' }),
    makePlace({ id: 'p6', name: 'Sultan Battery', lat: 12.889, lng: 74.828, openTime: '09:00', closeTime: '18:00' }),
  ];
  const placesMap = new Map(places.map((p) => [p.id, p]));

  const basePrefs: Preferences = {
    city: 'Mangaluru',
    budget: 8000,
    days: 3,
    startDate: '2026-10-11', // Sunday (Day 1=Sun, Day 2=Mon, Day 3=Tue)
    interests: ['historical', 'nature'],
    travelMode: 'own_vehicle',
    dayStart: '09:00',
    dayEnd: '19:00',
    foodPerDay: 300,
  };

  test('moving a stop from Day 1 to the middle of Day 3 leaves Day 2 completely unaffected', () => {
    const stops: Stop[] = [
      { placeId: 'p1', day: 1, order: 0 },
      { placeId: 'p2', day: 1, order: 1 },
      { placeId: 'p3', day: 2, order: 0 },
      { placeId: 'p4', day: 2, order: 1 },
      { placeId: 'p5', day: 3, order: 0 },
      { placeId: 'p6', day: 3, order: 1 },
    ];

    const { rows, showDayHeaders } = buildItineraryRows(stops, 3);
    expect(showDayHeaders).toBe(true);
    // Keys for unique stops omit day suffix so moving across days stays smooth
    expect(rows.find((r) => r.kind === 'stop' && r.stop.placeId === 'p2')?.key).toBe('stop-p2');

    // Simulate dragging `p2` (index 2 in rows: H1, p1, p2, H2, p3, p4, H3, p5, p6)
    // and dropping it between p5 and p6 in Day 3.
    const fromIndex = rows.findIndex((r) => r.kind === 'stop' && r.stop.placeId === 'p2');
    const p6IndexBefore = rows.findIndex((r) => r.kind === 'stop' && r.stop.placeId === 'p6');
    const reorderedRows = [...rows];
    const [dragged] = reorderedRows.splice(fromIndex, 1);
    // Drop between p5 and p6 (target index shifts by 1 because fromIndex < p6IndexBefore)
    const toIndex = p6IndexBefore - 1;
    reorderedRows.splice(toIndex, 0, dragged);

    const nextStops = resolveStopsAfterDrag(reorderedRows, fromIndex, toIndex);

    // Day 1 has p1 only
    expect(nextStops.filter((s) => s.day === 1)).toEqual([{ placeId: 'p1', day: 1, order: 0 }]);
    // Day 2 is 100% untouched
    expect(nextStops.filter((s) => s.day === 2)).toEqual([
      { placeId: 'p3', day: 2, order: 0 },
      { placeId: 'p4', day: 2, order: 1 },
    ]);
    // Day 3 has p2 inserted between p5 and p6 with day: 3
    expect(nextStops.filter((s) => s.day === 3)).toEqual([
      { placeId: 'p5', day: 3, order: 0 },
      { placeId: 'p2', day: 3, order: 1 },
      { placeId: 'p6', day: 3, order: 2 },
    ]);
  });

  test('allows dragging into an empty Day 3 and still keeps Day 2 untouched, even if closed on Day 3', () => {
    const stops: Stop[] = [
      { placeId: 'p4', day: 1, order: 0 }, // Bejai Museum (closed on Day 3 = Tuesday)
      { placeId: 'p1', day: 1, order: 1 },
      { placeId: 'p3', day: 2, order: 0 },
    ];

    const { rows } = buildItineraryRows(stops, 3);
    // Rows: [H1, p4, p1, H2, p3, H3]
    expect(rows[rows.length - 1]).toEqual({ kind: 'day_header', day: 3, key: 'header-day-3' });

    // Drag p4 to the very end (after H3)
    const fromIndex = 1;
    const reordered = [...rows];
    const [dragged] = reordered.splice(fromIndex, 1);
    const toIndex = reordered.length;
    reordered.push(dragged);

    const nextStops = resolveStopsAfterDrag(reordered, fromIndex, toIndex);
    expect(nextStops.filter((s) => s.day === 1)).toEqual([{ placeId: 'p1', day: 1, order: 0 }]);
    expect(nextStops.filter((s) => s.day === 2)).toEqual([{ placeId: 'p3', day: 2, order: 0 }]);
    expect(nextStops.filter((s) => s.day === 3)).toEqual([{ placeId: 'p4', day: 3, order: 0 }]);

    // Verify closed warning is emitted for Day 3 without blocking drop
    const summary = calculateTrip(places, nextStops, basePrefs);
    expect(summary.warnings.some((w) => w.type === 'CLOSED_ON_DAY' && w.day === 3 && w.placeId === 'p4')).toBe(true);

    // Build rearrange plan and move p4 cleanly to an open day
    const plan = buildRearrangePlan({
      stops: nextStops,
      sourceDay: 3,
      targetPlaceId: 'p4',
      placesMap,
      preferences: basePrefs,
    });
    const openOption = plan.moveOptions.find((o) => o.isOpenOnDay);
    expect(openOption).toBeDefined();

    const movedStops = applyMoveStopToDaySlot(
      nextStops,
      'p4',
      3,
      openOption!.targetDay,
      openOption!.resultingDayStops
    );
    expect(movedStops.some((s) => s.placeId === 'p4' && s.day === openOption!.targetDay)).toBe(true);
  });

  test('buildRearrangePlan reorders same day to fix before-opening / after-closing conflicts cleanly', () => {
    const stops: Stop[] = [
      { placeId: 'p1', day: 1, order: 0 },
      // On Day 3: Machali opens at 11:30 & closes at 15:30.
      // Placing Machali first at 09:00 causes BEFORE_OPENING (wait 150m), pushing Sultan Battery late.
      { placeId: 'p2', day: 3, order: 0 },
      { placeId: 'p6', day: 3, order: 1 },
      { placeId: 'p5', day: 3, order: 2 },
    ];

    const plan = buildRearrangePlan({
      stops,
      sourceDay: 3,
      targetPlaceId: 'p2',
      placesMap,
      preferences: basePrefs,
    });

    expect(plan.sameDayImproves).toBe(true);
    expect(plan.reorderedSameDayScore.beforeOpeningCount).toBeLessThanOrEqual(
      plan.currentDayScore.beforeOpeningCount
    );
    expect(plan.reorderedSameDayScore.beforeOpeningWaitMins).toBeLessThan(
      plan.currentDayScore.beforeOpeningWaitMins
    );
  });
});
