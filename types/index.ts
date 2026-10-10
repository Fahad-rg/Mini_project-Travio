export type Category =
  | 'historical'
  | 'nature'
  | 'religious'
  | 'food'
  | 'shopping'
  | 'adventure'
  | 'museum';

export type TravelMode = 'walk' | 'bike' | 'auto' | 'cab';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Place {
  id: string;
  name: string;
  city: string;
  category: Category;
  lat: number;
  lng: number;
  description: string;
  entryFee: number; // in INR
  avgVisitMins: number;
  openTime: string; // "HH:mm" (24-hour format)
  closeTime: string; // "HH:mm" (24-hour format)
  popularity: number; // 1-5 scale
  rating: number; // 1-5 scale
  imageUrl?: string;
  needsVerification?: boolean;
}

export interface Preferences {
  city: string;
  budget: number;
  days: number;
  interests: Category[];
  travelMode: TravelMode;
  dayStart: string; // "HH:mm"
  dayEnd: string; // "HH:mm"
  foodPerDay: number;
}

export interface Stop {
  placeId: string;
  day: number;
  order: number;
  customVisitMins?: number;
}

export interface Trip {
  id: string;
  title: string;
  preferences: Preferences;
  stops: Stop[];
  createdAt: string; // ISO 8601 string timestamp
}

export type WarningType =
  | 'OVER_BUDGET'
  | 'DAY_TIME_EXCEEDED'
  | 'ARRIVES_AFTER_CLOSING'
  | 'BEFORE_OPENING';

export interface Warning {
  type: WarningType;
  message: string;
  placeId?: string;
  day?: number;
}

export interface ScheduledStop {
  placeId: string;
  arrival: string; // "HH:mm"
  departure: string; // "HH:mm"
}

export interface DaySummary {
  day: number;
  visitMins: number;
  travelMins: number;
  km: number;
  cost: number;
  stops: ScheduledStop[];
}

export interface TripSummary {
  totalCost: number;
  entryCost: number;
  travelCost: number;
  foodCost: number;
  totalMins: number;
  visitMins: number;
  travelMins: number;
  totalKm: number;
  placeCount: number;
  remainingBudget: number;
  warnings: Warning[];
  perDay: DaySummary[];
}

export interface ScoredPlace {
  place: Place;
  score: number;
  matchPercent: number;
}

export interface OptimizationResult {
  suggestedStops: Stop[];
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  savingsKm: number;
}

export interface LegOverride {
  distanceKm: number;
  durationMins: number;
}

export interface RouteOverrides {
  customFoodPerDay?: number;
  costPerKm?: number;
  speedKmh?: number;
  legs?: Record<string, LegOverride>; // key: `${fromPlaceId}->${toPlaceId}`
}

export interface RouteResult {
  geometry: [number, number][]; // [lat, lng] coordinates for Leaflet polyline
  distanceKm: number;
  durationMins: number;
  isApproximate: boolean;
}

export type SuggestionType =
  | 'REMOVE_LOW_VALUE'
  | 'ADD_RECOMMENDED_PLACE'
  | 'SWAP_ORDER'
  | 'RAIN_INDOOR';

export interface TripSuggestion {
  id: string;
  type: SuggestionType;
  title: string;
  description: string;
  actionText: string;
  day?: number;
  placeId?: string;
  targetPlaceId?: string;
  savingsOrCost?: number;
}

export interface DayWeather {
  day: number;
  date: string;
  maxTemp: number;
  minTemp: number;
  precipitationProbability: number; // 0..100
  weatherCode: number;
  weatherCondition: string;
  iconName: string;
}
