import placesData from '@/data/places.json';
import { calculateTrip } from '@/lib/tripCalc';
import { Place, Preferences, Stop } from '@/types';

const places = placesData as Place[];

describe('Trip Calculator Engine (lib/tripCalc.ts)', () => {
  const basePreferences: Preferences = {
    city: 'Mysuru',
    budget: 2000,
    days: 1,
    interests: ['historical', 'nature'],
    travelMode: 'auto',
    dayStart: '10:00',
    dayEnd: '19:00',
    foodPerDay: 300,
  };

  test('warning: OVER_BUDGET is triggered when total cost exceeds budget', () => {
    const tightPrefs: Preferences = {
      ...basePreferences,
      budget: 100, // Very low budget
    };

    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 }, // entry 100
      { placeId: 'mysore-zoo', day: 1, order: 1 },    // entry 100 + travel + food (300)
    ];

    const summary = calculateTrip(places, stops, tightPrefs);

    expect(summary.totalCost).toBeGreaterThan(tightPrefs.budget);
    const overBudgetWarn = summary.warnings.find((w) => w.type === 'OVER_BUDGET');
    expect(overBudgetWarn).toBeDefined();
    expect(overBudgetWarn?.message).toContain('exceeds budget');
  });

  test('warning: DAY_TIME_EXCEEDED is triggered when schedule finishes past dayEnd', () => {
    const earlyEndPrefs: Preferences = {
      ...basePreferences,
      dayStart: '10:00',
      dayEnd: '12:00', // Only 2 hours window
    };

    // Mysore Palace alone requires 120 mins (finish at 12:00). Adding Mysore Zoo (150 mins) pushes past 12:00
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'mysore-zoo', day: 1, order: 1 },
    ];

    const summary = calculateTrip(places, stops, earlyEndPrefs);

    const dayTimeWarn = summary.warnings.find((w) => w.type === 'DAY_TIME_EXCEEDED');
    expect(dayTimeWarn).toBeDefined();
    expect(dayTimeWarn?.message).toContain('exceeding target end time 12:00');
  });

  test('warning: ARRIVES_AFTER_CLOSING names the place when arrival is past closing', () => {
    // Railway Museum closes at 17:30
    const latePrefs: Preferences = {
      ...basePreferences,
      dayStart: '18:00', // Arrives at 18:00, after 17:30 closing
    };

    const stops: Stop[] = [
      { placeId: 'railway-museum', day: 1, order: 0 },
    ];

    const summary = calculateTrip(places, stops, latePrefs);

    const arrivesAfterWarn = summary.warnings.find(
      (w) => w.type === 'ARRIVES_AFTER_CLOSING'
    );
    expect(arrivesAfterWarn).toBeDefined();
    // Must name the place
    expect(arrivesAfterWarn?.message).toContain('Railway Museum');
    expect(arrivesAfterWarn?.message).toContain('after closing time (17:30)');
  });

  test('warning: BEFORE_OPENING includes waiting minutes when arriving before opening', () => {
    // Mysore Palace opens at 10:00
    const earlyPrefs: Preferences = {
      ...basePreferences,
      dayStart: '09:00', // Arrives 60 minutes early
    };

    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
    ];

    const summary = calculateTrip(places, stops, earlyPrefs);

    const beforeOpenWarn = summary.warnings.find((w) => w.type === 'BEFORE_OPENING');
    expect(beforeOpenWarn).toBeDefined();
    expect(beforeOpenWarn?.message).toContain('Mysore Palace');
    expect(beforeOpenWarn?.message).toContain('Waiting 60 min');
  });

  test('foodCost only charges for days that actually have stops', () => {
    const multiDayPrefs: Preferences = {
      ...basePreferences,
      days: 3,
      foodPerDay: 400,
    };

    // Only Day 2 has a stop; Day 1 and Day 3 have no stops
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 2, order: 0 },
    ];

    const summary = calculateTrip(places, stops, multiDayPrefs);

    // Food cost should be 400 * 1 day with stops = 400 (not 400 * 3)
    expect(summary.foodCost).toBe(400);
  });

  test('customVisitMins overrides place default visit duration', () => {
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0, customVisitMins: 45 },
    ];

    const summary = calculateTrip(places, stops, basePreferences);
    expect(summary.visitMins).toBe(45);
    expect(summary.perDay[0].visitMins).toBe(45);
  });

  test('WORKED EXAMPLE: budget 1500, 1 day, Mysore Palace -> Devaraja Market -> Jaganmohan Palace -> Chamundi Hill', () => {
    const workedPrefs: Preferences = {
      city: 'Mysuru',
      budget: 1500,
      days: 1,
      interests: ['historical', 'shopping', 'museum', 'nature'],
      travelMode: 'auto',
      dayStart: '10:00',
      dayEnd: '19:00',
      foodPerDay: 300,
    };

    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'devaraja-market', day: 1, order: 1 },
      { placeId: 'jaganmohan-palace', day: 1, order: 2 },
      { placeId: 'chamundi-hill', day: 1, order: 3 },
    ];

    const summary = calculateTrip(places, stops, workedPrefs);

    // Print the summary numbers
    console.log('\n================ WORKED EXAMPLE SUMMARY ================');
    console.log(`Places Planned:     ${summary.placeCount}`);
    console.log(`Total Distance:     ${summary.totalKm} km`);
    console.log(`Travel Duration:    ${summary.travelMins} mins`);
    console.log(`Visit Duration:     ${summary.visitMins} mins`);
    console.log(`Total Time:         ${summary.totalMins} mins`);
    console.log(`Entry Ticket Cost:  ₹${summary.entryCost}`);
    console.log(`Travel Cost (Auto): ₹${summary.travelCost}`);
    console.log(`Food Cost:          ₹${summary.foodCost}`);
    console.log(`Total Cost:         ₹${summary.totalCost}`);
    console.log(`Remaining Budget:   ₹${summary.remainingBudget} (out of ₹${workedPrefs.budget})`);
    console.log(`Active Warnings:    ${summary.warnings.length}`);
    summary.warnings.forEach((w, idx) => {
      console.log(`  [${idx + 1}] ${w.type}: ${w.message}`);
    });
    console.log('Stops Schedule:');
    summary.perDay[0].stops.forEach((s, idx) => {
      console.log(`  Stop ${idx + 1} (${s.placeId}): Arrival ${s.arrival} -> Departure ${s.departure}`);
    });
    console.log('========================================================\n');

    expect(summary.placeCount).toBe(4);
    // Entry costs: Mysore Palace (100) + Devaraja (0) + Jaganmohan (50) + Chamundi (0) = 150
    expect(summary.entryCost).toBe(150);
    expect(summary.foodCost).toBe(300);
    expect(summary.totalKm).toBeGreaterThan(0);
    expect(summary.travelCost).toBeGreaterThan(0);
    expect(summary.totalCost).toBe(summary.entryCost + summary.travelCost + summary.foodCost);
    expect(summary.remainingBudget).toBe(workedPrefs.budget - summary.totalCost);
    expect(summary.remainingBudget).toBeGreaterThan(0);
  });

  test('applies routeOverrides.legs to substitute real road distances and durations', () => {
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'chamundi-hill', day: 1, order: 1 },
    ];

    // Standard baseline calculation without overrides
    const baseline = calculateTrip(places, stops, basePreferences);

    // Provide OSRM road override
    const overrides = {
      legs: {
        'mysore-palace->chamundi-hill': {
          distanceKm: 8.5,
          durationMins: 22,
        },
      },
    };

    const overridden = calculateTrip(places, stops, basePreferences, overrides);

    expect(overridden.totalKm).toBe(8.5);
    expect(overridden.perDay[0].km).toBe(8.5);
    expect(overridden.perDay[0].travelMins).toBe(22);
    // Cost for auto at ₹15/km for 8.5 km = Math.round(8.5 * 15) = 128
    expect(overridden.travelCost).toBe(128);

    // Mysore Palace opens at 10:00. Tourist waits until 10:00, visits for 120 mins until 12:00, then travels 22 mins -> arrival at Chamundi Hill is 12:22
    expect(overridden.perDay[0].stops[1].arrival).toBe('12:22');
  });

  test('applies routeOverrides custom costPerKm and foodPerDay', () => {
    const stops: Stop[] = [
      { placeId: 'mysore-palace', day: 1, order: 0 },
      { placeId: 'chamundi-hill', day: 1, order: 1 },
    ];

    const overrides = {
      costPerKm: 20,
      customFoodPerDay: 500,
      legs: {
        'mysore-palace->chamundi-hill': {
          distanceKm: 10,
          durationMins: 25,
        },
      },
    };

    const summary = calculateTrip(places, stops, basePreferences, overrides);

    expect(summary.totalKm).toBe(10);
    expect(summary.travelCost).toBe(200); // 10 km * 20
    expect(summary.foodCost).toBe(500);
  });
});
