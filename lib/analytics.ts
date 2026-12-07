import { getDayColor } from '@/constants/theme';
import { Category, Place, Stop, TripSummary } from '@/types';

export const CATEGORY_COLORS: Record<string, string> = {
  historical: '#0F766E', // Teal
  nature: '#059669', // Emerald
  religious: '#D97706', // Amber
  museum: '#7C3AED', // Purple
  shopping: '#E11D48', // Rose
  park: '#10B981', // Green
  viewpoint: '#3B82F6', // Blue
  heritage: '#B45309', // Dark Amber
  adventure: '#F97316', // Orange
};

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? '#64748B';
}

export interface CategoryBarItem {
  value: number;
  label: string;
  category: Category;
  frontColor: string;
}

export interface PlaceScatterPoint {
  placeId: string;
  name: string;
  entryFee: number; // X-axis (INR)
  popularity: number; // Y-axis (1-5)
  rating: number; // bubble size indicator (1-5)
  category: Category;
  color: string;
}

export interface CostDonutItem {
  value: number;
  text?: string;
  color: string;
  label: string;
  percentage: number;
}

export interface PlaceVisitTimeItem {
  value: number; // Visit minutes
  label: string; // Truncated label for axis
  fullName: string;
  day: number;
  order: number;
  frontColor: string;
}

export interface TripInsights {
  cheapestCategory: { category: string; avgFee: number };
  mostPopularFreePlace: {
    name: string;
    popularity: number;
    rating: number;
    category: string;
  } | null;
  bestValuePlace: {
    name: string;
    rating: number;
    entryFee: number;
    ratio: number;
  } | null;
  averageVisitTimeMins: number;
  totalPlacesInCity: number;
  freePlacesCount: number;
}

/**
 * Computes places per category formatted for BarChart display.
 */
export function getPlacesPerCategory(
  places: Place[],
  city?: string
): CategoryBarItem[] {
  const filtered = city ? places.filter((p) => p.city === city) : places;
  const countMap = new Map<Category, number>();

  for (const place of filtered) {
    countMap.set(place.category, (countMap.get(place.category) ?? 0) + 1);
  }

  const items: CategoryBarItem[] = [];
  countMap.forEach((count, cat) => {
    // Capitalize label for presentation
    const formattedLabel = cat.charAt(0).toUpperCase() + cat.slice(1, 4);
    items.push({
      value: count,
      label: formattedLabel,
      category: cat,
      frontColor: getCategoryColor(cat),
    });
  });

  // Sort descending by count
  return items.sort((a, b) => b.value - a.value);
}

/**
 * Computes Entry Fee vs Popularity scatter/bubble points for all places in a city.
 */
export function getFeeVsPopularityScatter(
  places: Place[],
  city: string
): PlaceScatterPoint[] {
  const cityPlaces = places.filter((p) => p.city === city);

  return cityPlaces.map((place) => ({
    placeId: place.id,
    name: place.name,
    entryFee: place.entryFee,
    popularity: place.popularity,
    rating: place.rating,
    category: place.category,
    color: getCategoryColor(place.category),
  }));
}

import { formatINR } from '@/lib/format';

/**
 * Computes Cost Breakdown formatted for PieChart/Donut display.
 */
export function getCostBreakdownDonut(
  tripSummary: TripSummary,
  _currency?: string
): CostDonutItem[] {
  const { totalCost, entryCost, travelCost, foodCost } = tripSummary;

  if (totalCost <= 0) {
    return [
      {
        value: 1,
        color: '#E2E8F0',
        label: 'No expenses yet',
        percentage: 100,
        text: '₹0',
      },
    ];
  }

  const slices: CostDonutItem[] = [];

  if (entryCost > 0) {
    slices.push({
      value: entryCost,
      color: '#0F766E', // Teal
      label: 'Entry Tickets',
      percentage: Math.round((entryCost / totalCost) * 100),
      text: formatINR(entryCost),
    });
  }

  if (travelCost > 0) {
    slices.push({
      value: travelCost,
      color: '#2563EB', // Blue
      label: 'Travel',
      percentage: Math.round((travelCost / totalCost) * 100),
      text: formatINR(travelCost),
    });
  }

  if (foodCost > 0) {
    slices.push({
      value: foodCost,
      color: '#D97706', // Amber
      label: 'Food Allowance',
      percentage: Math.round((foodCost / totalCost) * 100),
      text: formatINR(foodCost),
    });
  }

  return slices;
}

/**
 * Computes visit time per planned stop formatted for horizontal BarChart display.
 */
export function getVisitTimePerPlaceBars(
  stops: Stop[],
  places: Place[]
): PlaceVisitTimeItem[] {
  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));

  return stops
    .map((stop) => {
      const place = placesMap.get(stop.placeId);
      if (!place) return null;

      const visitDuration = stop.customVisitMins ?? place.avgVisitMins;
      const shortLabel =
        place.name.length > 10 ? `${place.name.slice(0, 8)}..` : place.name;

      return {
        value: visitDuration,
        label: shortLabel,
        fullName: place.name,
        day: stop.day,
        order: stop.order,
        frontColor: getDayColor(stop.day),
      };
    })
    .filter((item): item is PlaceVisitTimeItem => item !== null);
}

/**
 * Pure calculation function generating actionable tourist insights.
 * - cheapestCategory: Category with lowest average fee in the city
 * - mostPopularFreePlace: Highest popularity place with ₹0 fee
 * - bestValuePlace: Place with highest rating per fee (or highest rating among free/nominal places)
 * - averageVisitTimeMins: Average visit duration of planned stops (or city average if no stops)
 */
export function getTripInsights(
  places: Place[],
  city: string,
  stops: Stop[]
): TripInsights {
  const cityPlaces = places.filter((p) => p.city === city);
  const placesMap = new Map<string, Place>(places.map((p) => [p.id, p]));

  // 1. Cheapest Category in City
  const categoryFees = new Map<Category, number[]>();
  for (const place of cityPlaces) {
    const list = categoryFees.get(place.category) ?? [];
    list.push(place.entryFee);
    categoryFees.set(place.category, list);
  }

  let cheapestCatName = 'historical';
  let lowestAvgFee = Infinity;

  categoryFees.forEach((fees, cat) => {
    const avg = fees.reduce((sum, f) => sum + f, 0) / fees.length;
    if (avg < lowestAvgFee) {
      lowestAvgFee = avg;
      cheapestCatName = cat;
    }
  });

  // 2. Most Popular Free Place
  const freePlaces = cityPlaces.filter((p) => p.entryFee === 0);
  const sortedFree = [...freePlaces].sort((a, b) => {
    if (b.popularity !== a.popularity) {
      return b.popularity - a.popularity;
    }
    return b.rating - a.rating;
  });

  const mostPopularFree =
    sortedFree.length > 0
      ? {
          name: sortedFree[0].name,
          popularity: sortedFree[0].popularity,
          rating: sortedFree[0].rating,
          category: sortedFree[0].category,
        }
      : null;

  // 3. Best Rating-per-Rupee Place
  // For paid places: rating / entryFee. For free places, evaluate base high score.
  let bestValue: TripInsights['bestValuePlace'] = null;
  let highestRatio = -1;

  for (const place of cityPlaces) {
    // If paid, calculate rating / entryFee * 100 for readable index
    // If free, ratio is based on rating
    const effectiveFee = Math.max(1, place.entryFee);
    const ratio = Number(((place.rating / effectiveFee) * (place.entryFee > 0 ? 10 : 100)).toFixed(2));

    if (ratio > highestRatio) {
      highestRatio = ratio;
      bestValue = {
        name: place.name,
        rating: place.rating,
        entryFee: place.entryFee,
        ratio,
      };
    }
  }

  // 4. Average Visit Time
  let averageVisitTimeMins = 0;
  if (stops.length > 0) {
    let totalMins = 0;
    let validCount = 0;
    for (const stop of stops) {
      const p = placesMap.get(stop.placeId);
      if (p) {
        totalMins += stop.customVisitMins ?? p.avgVisitMins;
        validCount++;
      }
    }
    averageVisitTimeMins = validCount > 0 ? Math.round(totalMins / validCount) : 0;
  } else if (cityPlaces.length > 0) {
    const sum = cityPlaces.reduce((acc, p) => acc + p.avgVisitMins, 0);
    averageVisitTimeMins = Math.round(sum / cityPlaces.length);
  }

  return {
    cheapestCategory: {
      category: cheapestCatName.charAt(0).toUpperCase() + cheapestCatName.slice(1),
      avgFee: Math.round(lowestAvgFee === Infinity ? 0 : lowestAvgFee),
    },
    mostPopularFreePlace: mostPopularFree,
    bestValuePlace: bestValue,
    averageVisitTimeMins,
    totalPlacesInCity: cityPlaces.length,
    freePlacesCount: freePlaces.length,
  };
}

/**
 * Returns the maximum entry fee among scatter points, floored at 100 for readable axis ticks.
 */
export function getScatterMaxFee(points: PlaceScatterPoint[]): number {
  return Math.max(...points.map((p) => p.entryFee), 100);
}

/**
 * Computes normalized bubble chart coordinates and diameter for a scatter point.
 */
export function getScatterBubbleLayout(
  point: PlaceScatterPoint,
  maxFee: number
): { leftPercent: number; topPercent: number; bubbleSize: number } {
  const leftPercent =
    maxFee > 0 ? Math.min(88, Math.max(4, (point.entryFee / maxFee) * 85)) : 50;
  const popNorm = Math.max(3, Math.min(5, point.popularity));
  const topPercent = Math.min(84, Math.max(8, (5 - popNorm) * 40 + 8));
  const bubbleSize = Math.round(point.rating * 6);
  return { leftPercent, topPercent, bubbleSize };
}

/**
 * Computes clamped horizontal bar width percentage (12%..100%) for a visit duration in minutes.
 */
export function getVisitBarWidthPercent(minutes: number): number {
  return Math.min(100, Math.max(12, (minutes / 180) * 100));
}
