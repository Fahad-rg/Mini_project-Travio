import { haversineKm, roadKm, travelCost, travelMins } from '@/lib/distance';

describe('Distance & Travel Metrics (lib/distance.ts)', () => {
  const mysorePalace = { lat: 12.3051, lng: 76.6552 };
  const chamundiHill = { lat: 12.2753, lng: 76.6703 };

  test('haversineKm returns 0 for identical points', () => {
    expect(haversineKm(mysorePalace, mysorePalace)).toBe(0);
  });

  test('haversineKm calculates accurate great-circle distance', () => {
    const straightDist = haversineKm(mysorePalace, chamundiHill);
    // Mysore Palace to Chamundi Hill straight line is ~3.6 - 4.0 km
    expect(straightDist).toBeGreaterThan(3.5);
    expect(straightDist).toBeLessThan(4.2);
  });

  test('roadKm applies 1.3 roadFactor multiplier', () => {
    const straightDist = haversineKm(mysorePalace, chamundiHill);
    const roadDist = roadKm(mysorePalace, chamundiHill);
    expect(roadDist).toBe(Number((straightDist * 1.3).toFixed(2)));
    expect(roadDist).toBeGreaterThan(straightDist);
  });

  test('travelMins computes travel duration based on speed km/h', () => {
    const dist = 15;
    // Own Vehicle: 30 km/h -> 0.5h -> 30 mins
    expect(travelMins(dist, 'own_vehicle')).toBe(30);
    // Bike: 25 km/h -> 0.6h -> 36 mins
    expect(travelMins(dist, 'bike')).toBe(36);
    // Auto: 25 km/h -> 36 mins
    expect(travelMins(dist, 'auto')).toBe(36);
    // Cab: 30 km/h -> 0.5h -> 30 mins
    expect(travelMins(dist, 'cab')).toBe(30);

    expect(travelMins(0, 'auto')).toBe(0);
    expect(travelMins(-5, 'auto')).toBe(0);
  });

  test('travelCost computes travel costs based on cost per km in INR', () => {
    const dist = 10;
    // Own Vehicle: 6 INR/km -> 60 INR
    expect(travelCost(dist, 'own_vehicle')).toBe(60);
    // Bike: 4 INR/km -> 40 INR
    expect(travelCost(dist, 'bike')).toBe(40);
    // Auto: 15 INR/km -> 150 INR
    expect(travelCost(dist, 'auto')).toBe(150);
    // Cab: 18 INR/km -> 180 INR
    expect(travelCost(dist, 'cab')).toBe(180);

    expect(travelCost(0, 'cab')).toBe(0);
  });
});
