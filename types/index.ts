export type Category =
  | 'historical'
  | 'nature'
  | 'religious'
  | 'food'
  | 'shopping'
  | 'adventure'
  | 'museum';

export type DietaryType = 'veg' | 'veg_nonveg' | 'nonveg';

export type TravelMode = 'own_vehicle' | 'bike' | 'auto' | 'cab';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface City {
  id: string;
  slug: string;
  name: string;
  region?: string; // Indian state (e.g. "Karnataka", "Himachal Pradesh")
  country: string; // Always "India"
  lat: number;
  lng: number;
  status: 'generating' | 'ready' | 'failed';
  source: 'verified' | 'ai';
  bestTimeToVisit?: string;
  typicalDailyBudgetHint?: number;
  generatedAt?: string;
  lastRefreshedAt?: string;
  searchCount?: number;
  errorMessage?: string;
}

export interface Place {
  id: string;
  name: string;
  city: string;
  cityId?: string;
  category: Category;
  lat: number;
  lng: number;
  description: string;
  entryFee: number; // in INR for Indian citizens (0 if free)
  foreignerFee?: number; // optional in INR for foreign tourists
  avgVisitMins: number;
  openTime: string; // "HH:mm" (24-hour format)
  closeTime: string; // "HH:mm" (24-hour format)
  closedDays?: number[]; // [0=Sun, 1=Mon, ..., 6=Sat]
  seasonalNote?: string;
  popularity: number; // 1-5 scale
  rating: number; // 1-5 scale
  imageUrl?: string;
  dietaryType?: DietaryType;
  source?: 'verified' | 'ai';
  confidence?: number; // 0.0 - 1.0
  needsVerification?: boolean;
}

export interface DestinationOption {
  name: string;
  state: string;
  lat: number;
  lng: number;
}

export interface ResolveResult {
  status: 'ready' | 'generating' | 'not_found' | 'rate_limited' | 'failed' | 'ambiguous';
  city?: City;
  cityId?: string;
  slug?: string;
  name?: string;
  estimatedSeconds?: number;
  error?: string;
  options?: DestinationOption[];
}

export type BudgetTier = 'lowest' | 'feasible' | 'best';

export interface Preferences {
  city: string;
  cityId?: string;
  budget: number;
  budgetTier?: BudgetTier;
  days: number;
  members?: number;
  startDate?: string; // Optional ISO string or YYYY-MM-DD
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
  /** Destination the trip was planned for (snapshot at save time). */
  city?: City;
  /** Places referenced by the trip's stops (snapshot so saved trips work offline / across cities). */
  placesSnapshot?: Place[];
}

export type WarningType =
  | 'OVER_BUDGET'
  | 'DAY_TIME_EXCEEDED'
  | 'ARRIVES_AFTER_CLOSING'
  | 'BEFORE_OPENING'
  | 'CLOSED_ON_DAY';

export interface Warning {
  type: WarningType;
  message: string;
  placeId?: string;
  day?: number;
}

export interface PlaceReport {
  id?: string;
  placeId: string;
  field: string;
  note: string;
  createdAt?: string;
}

export interface ScheduledStop {
  placeId: string;
  arrival: string; // "HH:mm"
  departure: string; // "HH:mm"
  distanceKmFromPrev?: number;
  travelMinsFromPrev?: number;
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

export interface AiPlanRequest {
  userText: string;
  preferences: Preferences;
  cityId: string;
}

export interface AiPlanStop {
  placeId: string;
  day: number;
  reason: string;
}

export interface AiPlanResult {
  title: string;
  stops: AiPlanStop[];
  notes?: string;
}

