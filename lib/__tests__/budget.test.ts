import {
  BUDGET_TIER_LABELS,
  calculateBudgetTiers,
  parseBudgetTierLabel,
  resolveBudgetInputValue,
} from '@/lib/budget';
import { bundledMysuruPlaces } from '@/lib/data/curatedDestinations';

describe('Budget tier calculations', () => {
  it('computes strictly ordered Lowest < Feasible < Best tiers scaled by days and mode', () => {
    const oneDayAuto = calculateBudgetTiers({
      places: bundledMysuruPlaces,
      days: 1,
      travelMode: 'auto',
      foodPerDay: 300,
    });
    const threeDayCab = calculateBudgetTiers({
      places: bundledMysuruPlaces,
      days: 3,
      travelMode: 'cab',
      foodPerDay: 300,
    });

    expect(oneDayAuto.lowest).toBeGreaterThanOrEqual(500);
    expect(oneDayAuto.feasible).toBeGreaterThan(oneDayAuto.lowest);
    expect(oneDayAuto.best).toBeGreaterThan(oneDayAuto.feasible);

    expect(threeDayCab.lowest).toBeGreaterThan(oneDayAuto.lowest);
    expect(threeDayCab.feasible).toBeGreaterThan(oneDayAuto.feasible);
    expect(threeDayCab.best).toBeGreaterThan(oneDayAuto.best);
  });

  it('parses tier labels case-insensitively and resolves INR amounts', () => {
    const tiers = { lowest: 600, feasible: 1600, best: 3200 };

    expect(BUDGET_TIER_LABELS.lowest).toBe('Lowest');
    expect(parseBudgetTierLabel('lowest')).toBe('lowest');
    expect(parseBudgetTierLabel(' Feasible ')).toBe('feasible');
    expect(parseBudgetTierLabel('BEST')).toBe('best');
    expect(parseBudgetTierLabel('2500')).toBeNull();

    expect(resolveBudgetInputValue('Lowest', 'lowest', tiers)).toBe(600);
    expect(resolveBudgetInputValue('Feasible', null, tiers)).toBe(1600);
    expect(resolveBudgetInputValue('2750', null, tiers)).toBe(2750);
    expect(resolveBudgetInputValue('', null, tiers)).toBe(0);
  });

  it('scales budget tiers for multiple members', () => {
    const solo = calculateBudgetTiers({
      places: bundledMysuruPlaces,
      days: 1,
      members: 1,
      travelMode: 'auto',
      foodPerDay: 300,
    });
    const groupOfFour = calculateBudgetTiers({
      places: bundledMysuruPlaces,
      days: 1,
      members: 4,
      travelMode: 'auto',
      foodPerDay: 300,
    });

    expect(groupOfFour.lowest).toBeGreaterThan(solo.lowest);
    expect(groupOfFour.feasible).toBeGreaterThan(solo.feasible);
    expect(groupOfFour.best).toBeGreaterThan(solo.best);
  });
});
