import { TravelMode } from '@/types';

export const TRAVEL_MODE_LABELS: Record<TravelMode, string> = {
  own_vehicle: 'Own Vehicle',
  bike: 'Bike',
  auto: 'Auto',
  cab: 'Cab',
};

/**
 * Average travel speeds by transportation mode (km/h)
 */
export const SPEED_KMH: Record<TravelMode, number> = {
  own_vehicle: 30,
  bike: 25,
  auto: 25,
  cab: 30,
};

/**
 * Estimated cost per kilometer in INR by transportation mode
 */
export const COST_PER_KM: Record<TravelMode, number> = {
  own_vehicle: 6,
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

/**
 * Comfortable daily sightseeing + travel cap (minutes) so days stay relaxed
 * rather than 9-10 hour marathons, leaving room for meals and rest.
 */
export const MAX_COMFORTABLE_DAY_MINS = 360;

/**
 * Comfortable maximum number of stops per day before spilling over to the next day.
 */
export const MAX_COMFORTABLE_STOPS_PER_DAY = 4;

/**
 * Default city center coordinates for centering map when no stops are planned.
 */
export const CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  Mysuru: { lat: 12.3051, lng: 76.6552 },
  Mysore: { lat: 12.3051, lng: 76.6552 },
  Kashmir: { lat: 34.0837, lng: 74.7973 },
  Mangaluru: { lat: 12.9141, lng: 74.8560 },
  Mangalore: { lat: 12.9141, lng: 74.8560 },
  Goa: { lat: 15.4909, lng: 73.8278 },
  Kodaikanal: { lat: 10.2381, lng: 77.4892 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Coorg: { lat: 12.4244, lng: 75.7382 },
  Ooty: { lat: 11.4102, lng: 76.695 },
  Wayanad: { lat: 11.6854, lng: 76.132 },
};
