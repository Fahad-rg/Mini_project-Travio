import { COST_PER_KM, DEFAULT_FOOD_PER_DAY } from '@/constants/config';
import { BudgetTier, Place, TravelMode } from '@/types';

export const BUDGET_TIER_OPTIONS: readonly BudgetTier[] = ['lowest', 'feasible', 'best'];

export const BUDGET_TIER_LABELS: Record<BudgetTier, string> = {
  lowest: 'Lowest',
  feasible: 'Feasible',
  best: 'Best',
};

export interface BudgetTierInput {
  places: Place[];
  days: number;
  members?: number;
  travelMode: TravelMode;
  foodPerDay: number;
}

function roundBudgetAmount(amount: number): number {
  if (amount <= 0) return 0;
  const step = amount >= 1000 ? 100 : 50;
  return Math.round(amount / step) * step;
}

function average(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

/**
 * Calculates estimated INR budgets for Lowest, Feasible, and Best trip styles
 * from the active destination's entry fees, trip length, travel mode, and meal budget.
 */
export function calculateBudgetTiers(
  input: BudgetTierInput
): Record<BudgetTier, number> {
  const safeDays = Math.max(1, Math.min(7, Math.round(input.days || 1)));
  const safeMembers = Math.max(1, Math.min(50, Math.round(input.members || 1)));
  const safeFood = Math.max(0, Number.isFinite(input.foodPerDay) ? input.foodPerDay : DEFAULT_FOOD_PER_DAY);
  const perKm = COST_PER_KM[input.travelMode] ?? COST_PER_KM.auto;

  const sortedFees = input.places
    .map((p) => Math.max(0, p.entryFee || 0))
    .sort((a, b) => a - b);

  const count = sortedFees.length;
  const lowSlice = count > 0 ? sortedFees.slice(0, Math.max(1, Math.ceil(count * 0.3))) : [];
  const midStart = Math.floor(count * 0.2);
  const midEnd = Math.max(midStart + 1, Math.ceil(count * 0.75));
  const midSlice = count > 0 ? sortedFees.slice(midStart, midEnd) : [];
  const topSlice = count > 0 ? sortedFees.slice(Math.floor(count * 0.5)) : [];

  const avgLowFee = count > 0 ? average(lowSlice) : 25;
  const avgMidFee = count > 0 ? average(midSlice) : 120;
  const avgTopFee = count > 0 ? average(topSlice) : 280;

  const rawLowestPerDay = avgLowFee * 3 * safeMembers + perKm * 8 + safeFood * safeMembers;
  const rawFeasiblePerDay = (avgMidFee * 4 * safeMembers + perKm * 14 + safeFood * safeMembers) * 1.12;
  const rawBestPerDay = (avgTopFee * 4.5 * safeMembers + perKm * 24 + safeFood * safeMembers * 1.35) * 1.15;

  const lowest = Math.max(500 * safeDays, roundBudgetAmount(rawLowestPerDay * safeDays));
  const feasible = Math.max(
    lowest + 500 * safeDays,
    Math.max(1500 * safeDays, roundBudgetAmount(rawFeasiblePerDay * safeDays))
  );
  const best = Math.max(
    feasible + 1000 * safeDays,
    Math.max(3000 * safeDays, roundBudgetAmount(rawBestPerDay * safeDays))
  );

  return { lowest, feasible, best };
}

/**
 * Parses a budget text entry to a BudgetTier if the user typed or selected a tier name.
 */
export function parseBudgetTierLabel(input: string): BudgetTier | null {
  const normalized = input.trim().toLowerCase();
  if (normalized === 'lowest') return 'lowest';
  if (normalized === 'feasible') return 'feasible';
  if (normalized === 'best') return 'best';
  return null;
}

/**
 * Resolves the positive numeric INR budget from either an active tier preset or numeric text.
 */
export function resolveBudgetInputValue(
  budgetInput: string,
  activeTier: BudgetTier | null,
  tiers: Record<BudgetTier, number>
): number {
  const matchedTier = activeTier ?? parseBudgetTierLabel(budgetInput);
  if (matchedTier) {
    return tiers[matchedTier];
  }
  const parsed = parseInt(budgetInput.trim(), 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}
