import { TravelMode } from '@/types';

/**
 * Average travel speeds by transportation mode (km/h)
 */
export const SPEED_KMH: Record<TravelMode, number> = {
  walk: 5,
  bike: 25,
  auto: 25,
  cab: 30,
};

/**
 * Estimated cost per kilometer in INR by transportation mode
 */
export const COST_PER_KM: Record<TravelMode, number> = {
  walk: 0,
  bike: 4,
  auto: 15,
  cab: 18,
};

/**
 * Road curvature multiplier applied over straight-line (Haversine) distance.
 * Indian urban and semi-urban road networks typically vary 1.25x - 1.4x straight line.
 */
export const ROAD_FACTOR = 1.3;

/**
 * Default estimated food expense allowance per day (in INR)
 */
export const DEFAULT_FOOD_PER_DAY = 300;
