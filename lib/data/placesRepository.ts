import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

import {
  bundledMysuruPlaces,
  CURATED_CITIES,
  findCuratedCityByQuery,
  getCuratedCityById,
  getCuratedCityBySlug,
  getCuratedPlacesByCityId,
  MYSURU_CITY,
} from '@/lib/data/curatedDestinations';
import {
  AiPlanRequest,
  AiPlanResult,
  AiPlanStop,
  City,
  DestinationOption,
  Place,
  PlaceReport,
  ResolveResult,
} from '@/types';

export const CACHED_CITIES_KEY = '@travio/cached_cities';
export const CACHED_PLACES_PREFIX = '@travio/cached_places_';
export const RECENT_CITIES_KEY = '@travio/recent_cities';

export { bundledMysuruPlaces, MYSURU_CITY };

export type ResolveDestinationInput =
  | string
  | {
      query: string;
      state?: string;
      lat?: number;
      lng?: number;
    };

export interface PlacesRepository {
  getCityBySlug(slug: string): Promise<City | null>;
  getCityById(id: string): Promise<City | null>;
  getPlaces(cityId: string): Promise<Place[]>;
  resolveDestination(input: ResolveDestinationInput): Promise<ResolveResult>;
  getPopularCities(): Promise<City[]>;
  getCachedCities(): Promise<City[]>;
  getRecentCities(): Promise<City[]>;
  addRecentCity(city: City): Promise<void>;
  pollCityReady(cityIdOrSlug: string, maxSeconds?: number): Promise<City | null>;
  submitPlaceReport(report: PlaceReport): Promise<{ success: boolean; error?: string }>;
  generatePlanFromText(request: AiPlanRequest): Promise<AiPlanResult>;
}

export function mapDbCity(row: Record<string, unknown>): City {
  return {
    id: String(row.id ?? ''),
    slug: String(row.slug ?? ''),
    name: String(row.name ?? ''),
    region: row.region ? String(row.region) : undefined,
    country: 'India',
    lat: Number(row.lat ?? 0),
    lng: Number(row.lng ?? 0),
    status: (row.status as City['status']) ?? 'ready',
    source: (row.source as City['source']) ?? 'ai',
    bestTimeToVisit: row.best_time_to_visit ? String(row.best_time_to_visit) : undefined,
    typicalDailyBudgetHint:
      row.typical_daily_budget_hint !== null && row.typical_daily_budget_hint !== undefined
        ? Number(row.typical_daily_budget_hint)
        : undefined,
    generatedAt: row.generated_at ? String(row.generated_at) : undefined,
    lastRefreshedAt: row.last_refreshed_at ? String(row.last_refreshed_at) : undefined,
    searchCount: typeof row.search_count === 'number' ? row.search_count : 0,
    errorMessage: row.error_message ? String(row.error_message) : undefined,
  };
}

export function mapDbPlace(row: Record<string, unknown>, cityName?: string): Place {
  return {
    id: String(row.id ?? ''),
    name: String(row.name ?? ''),
    city: cityName ?? '',
    cityId: row.city_id ? String(row.city_id) : undefined,
    category: (row.category as Place['category']) ?? 'historical',
    lat: Number(row.lat ?? 0),
    lng: Number(row.lng ?? 0),
    description: String(row.description ?? ''),
    entryFee: Number(row.entry_fee ?? 0),
    foreignerFee:
      row.foreigner_fee !== null && row.foreigner_fee !== undefined
        ? Number(row.foreigner_fee)
        : undefined,
    avgVisitMins: Number(row.avg_visit_mins ?? 60),
    openTime: String(row.open_time ?? '09:00'),
    closeTime: String(row.close_time ?? '18:00'),
    closedDays: Array.isArray(row.closed_days)
      ? (row.closed_days as number[])
      : undefined,
    seasonalNote: row.seasonal_note ? String(row.seasonal_note) : undefined,
    popularity: Number(row.popularity ?? 3),
    rating: Number(row.rating ?? 4.0),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    dietaryType:
      row.dietary_type === 'veg' ||
      row.dietary_type === 'veg_nonveg' ||
      row.dietary_type === 'nonveg'
        ? row.dietary_type
        : undefined,
    source: (row.source as Place['source']) ?? 'verified',
    confidence:
      row.confidence !== null && row.confidence !== undefined
        ? Number(row.confidence)
        : undefined,
    needsVerification: Boolean(row.needs_verification),
  };
}

/**
 * Creates a PlacesRepository instance.
 * If supabaseClient is null or not provided, operates completely in local/offline mode.
 */
export function createPlacesRepository(supabaseClient?: SupabaseClient | null): PlacesRepository {
  const getCachedCities = async (): Promise<City[]> => {
    try {
      const raw = await AsyncStorage.getItem(CACHED_CITIES_KEY);
      if (!raw) return [...CURATED_CITIES];
      const parsed = JSON.parse(raw) as City[];
      if (!Array.isArray(parsed)) return [...CURATED_CITIES];
      const merged = [...parsed];
      for (const curated of CURATED_CITIES) {
        if (!merged.some((c) => c.id === curated.id || c.slug === curated.slug)) {
          merged.push(curated);
        }
      }
      return merged;
    } catch {
      return [...CURATED_CITIES];
    }
  };

  const saveCachedCity = async (city: City): Promise<void> => {
    try {
      const current = await getCachedCities();
      const updated = [city, ...current.filter((c) => c.id !== city.id && c.slug !== city.slug)];
      await AsyncStorage.setItem(CACHED_CITIES_KEY, JSON.stringify(updated));
    } catch {
      // Non-fatal cache failure
    }
  };

  const getCachedPlaces = async (cityId: string): Promise<Place[] | null> => {
    try {
      const raw = await AsyncStorage.getItem(`${CACHED_PLACES_PREFIX}${cityId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Place[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  };

  const saveCachedPlaces = async (cityId: string, places: Place[]): Promise<void> => {
    try {
      await AsyncStorage.setItem(
        `${CACHED_PLACES_PREFIX}${cityId}`,
        JSON.stringify(places)
      );
    } catch {
      // Non-fatal cache failure
    }
  };

  const getRecentCities = async (): Promise<City[]> => {
    try {
      const raw = await AsyncStorage.getItem(RECENT_CITIES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as City[];
      if (!Array.isArray(parsed) || parsed.length === 0) return [];
      return parsed;
    } catch {
      return [];
    }
  };

  const addRecentCity = async (city: City): Promise<void> => {
    try {
      const current = await getRecentCities();
      const filtered = current.filter((c) => c.id !== city.id && c.slug !== city.slug);
      const updated = [city, ...filtered].slice(0, 8);
      await AsyncStorage.setItem(RECENT_CITIES_KEY, JSON.stringify(updated));
    } catch {
      // Non-fatal cache failure
    }
  };

  const getCityById = async (id: string): Promise<City | null> => {
    if (id === MYSURU_CITY.id || id === 'mysuru') {
      return MYSURU_CITY;
    }

    // Try Supabase first if online
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('cities')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (data && !error) {
          const city = mapDbCity(data);
          await saveCachedCity(city);
          return city;
        }
      } catch {
        // Fallback to cache
      }
    }

    // Search curated & local cache
    const curated = getCuratedCityById(id);
    if (curated) {
      return curated;
    }
    const cached = await getCachedCities();
    return cached.find((c) => c.id === id) ?? null;
  };

  const getCityBySlug = async (slug: string): Promise<City | null> => {
    const cleanSlug = slug.toLowerCase().trim();
    if (
      cleanSlug === 'mysuru' ||
      cleanSlug === 'mysore' ||
      cleanSlug === 'mysuru-karnataka'
    ) {
      return MYSURU_CITY;
    }

    // Try Supabase first if available
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('cities')
          .select('*')
          .eq('slug', cleanSlug)
          .maybeSingle();

        if (data && !error) {
          const city = mapDbCity(data);
          await saveCachedCity(city);
          return city;
        }
      } catch {
        // Fallback to cache
      }
    }

    // Search curated & local cache
    const curated = getCuratedCityBySlug(cleanSlug);
    if (curated) {
      return curated;
    }
    const cached = await getCachedCities();
    return cached.find((c) => c.slug === cleanSlug) ?? null;
  };

  const getPlaces = async (cityId: string): Promise<Place[]> => {
    // Return curated verified places immediately for bundled destinations
    const curatedPlaces = getCuratedPlacesByCityId(cityId);
    if (curatedPlaces && curatedPlaces.length > 0) {
      await saveCachedPlaces(cityId, curatedPlaces);
      return curatedPlaces;
    }

    // Try Supabase if available
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('places')
          .select('*')
          .eq('city_id', cityId)
          .order('popularity', { ascending: false });

        if (data && !error && data.length > 0) {
          const cityObj = await getCityById(cityId);
          const mapped = data.map((row) => mapDbPlace(row, cityObj?.name ?? ''));
          await saveCachedPlaces(cityId, mapped);
          return mapped;
        }
      } catch {
        // Supabase error / offline - fallback to cache below
      }
    }

    // Check AsyncStorage cache
    const cachedPlaces = await getCachedPlaces(cityId);
    if (cachedPlaces && cachedPlaces.length > 0) {
      return cachedPlaces;
    }

    return [];
  };

  const resolveDestination = async (
    input: ResolveDestinationInput
  ): Promise<ResolveResult> => {
    const isObject = typeof input === 'object' && input !== null;
    const queryStr = (isObject ? input.query : input).trim();
    const stateFilter = isObject ? input.state : undefined;

    if (!queryStr) {
      return { status: 'not_found', error: 'Please enter a destination name' };
    }

    const lower = queryStr.toLowerCase();

    // Instant curated match (Mysuru/Mysore, Kashmir, Mangaluru/Mangalore, Goa, Kodaikanal)
    const curatedCity = findCuratedCityByQuery(queryStr);
    if (curatedCity) {
      await addRecentCity(curatedCity);
      await saveCachedCity(curatedCity);
      return {
        status: 'ready',
        city: curatedCity,
        cityId: curatedCity.id,
        slug: curatedCity.slug,
        name: curatedCity.name,
      };
    }

    // If Supabase client is available, invoke edge function
    if (supabaseClient) {
      try {
        const reqBody: Record<string, unknown> = { query: queryStr };
        if (stateFilter) {
          reqBody.state = stateFilter;
        }
        if (isObject && input.lat !== undefined && input.lng !== undefined) {
          reqBody.lat = input.lat;
          reqBody.lng = input.lng;
        }

        const { data, error } = await supabaseClient.functions.invoke(
          'resolve-destination',
          {
            body: reqBody,
          }
        );

        if (error) {
          throw error;
        }

        if (data) {
          if (data.status === 'ambiguous') {
            return {
              status: 'ambiguous',
              options: (data.options as DestinationOption[]) || [],
            };
          }

          if (data.status === 'ready') {
            let city: City | null = null;
            if (data.cityId) {
              city = await getCityById(data.cityId);
            }
            if (!city && data.slug) {
              city = await getCityBySlug(data.slug);
            }

            if (!city) {
              city = {
                id: data.cityId || `city-${data.slug}`,
                slug: data.slug || lower,
                name: data.name || queryStr,
                region: stateFilter,
                country: 'India',
                status: 'ready',
                source: 'ai',
                lat: 0,
                lng: 0,
              };
            }

            await saveCachedCity(city);
            await addRecentCity(city);

            return {
              status: 'ready',
              city,
              cityId: city.id,
              slug: city.slug,
              name: city.name,
            };
          }

          if (data.status === 'generating') {
            return {
              status: 'generating',
              cityId: data.cityId,
              slug: data.slug,
              name: data.name ?? queryStr,
              estimatedSeconds: data.estimated_seconds ?? 20,
            };
          }

          if (data.status === 'rate_limited') {
            return {
              status: 'rate_limited',
              error:
                data.message ??
                'Daily generation limit reached. Maximum 5 destination generations per IP per day.',
            };
          }

          if (data.status === 'not_found') {
            return {
              status: 'not_found',
              error: "We couldn't find that place, check the spelling",
            };
          }

          if (
            data.status === 'error' ||
            data.status === 'failed' ||
            data.status === 'geocoder_error'
          ) {
            return {
              status: 'failed',
              error:
                data.error ??
                (data as { detail?: string }).detail ??
                'Failed to build destination. Please try again.',
            };
          }
        }
      } catch (err: unknown) {
        // If edge function/network throws, fallback to local/cached check
        console.warn('Supabase resolveDestination failed, checking offline cache:', err);
      }
    }

    // Offline / Fallback resolution: search cached cities
    const cachedCities = await getCachedCities();
    const matched = cachedCities.find(
      (c) =>
        c.name.toLowerCase().includes(lower) ||
        c.slug.toLowerCase().includes(lower) ||
        lower.includes(c.name.toLowerCase())
    );

    if (matched) {
      await addRecentCity(matched);
      return {
        status: 'ready',
        city: matched,
        cityId: matched.id,
        slug: matched.slug,
        name: matched.name,
      };
    }

    return {
      status: 'not_found',
      error: "We couldn't find that place, check the spelling",
    };
  };

  const pollCityReady = async (
    cityIdOrSlug: string,
    maxSeconds = 90
  ): Promise<City | null> => {
    const startTime = Date.now();
    const maxMs = maxSeconds * 1000;

    while (Date.now() - startTime < maxMs) {
      await new Promise((res) => setTimeout(res, 3000));

      const city =
        (await getCityById(cityIdOrSlug)) ?? (await getCityBySlug(cityIdOrSlug));

      if (city) {
        if (city.status === 'ready') {
          await saveCachedCity(city);
          await addRecentCity(city);
          return city;
        }
        if (city.status === 'failed') {
          return null;
        }
      }
    }

    return null;
  };

  const getPopularCities = async (): Promise<City[]> => {
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('cities')
          .select('*')
          .eq('status', 'ready')
          .order('search_count', { ascending: false })
          .limit(8);

        if (data && !error && data.length > 0) {
          const cities = data.map(mapDbCity);
          const curatedIds = new Set(CURATED_CITIES.map((c) => c.id));
          const curatedSlugs = new Set(CURATED_CITIES.map((c) => c.slug));
          const extra = cities.filter(
            (c) =>
              !curatedIds.has(c.id) &&
              !curatedSlugs.has(c.slug) &&
              c.slug !== 'mysuru'
          );
          const result = [...CURATED_CITIES, ...extra];
          for (const c of result) {
            await saveCachedCity(c);
          }
          return result;
        }
      } catch {
        // Fallback to cache
      }
    }

    return getCachedCities();
  };

  const submitPlaceReport = async (
    report: PlaceReport
  ): Promise<{ success: boolean; error?: string }> => {
    if (supabaseClient) {
      try {
        const { error } = await supabaseClient.from('place_reports').insert({
          place_id: report.placeId,
          field: report.field,
          note: report.note,
        });

        if (error) {
          return { success: false, error: error.message };
        }
        return { success: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return { success: false, error: msg };
      }
    }

    // Local / offline mode: accept report gracefully
    return { success: true };
  };

  const generatePlanFromText = async (
    request: AiPlanRequest
  ): Promise<AiPlanResult> => {
    const cacheKey = `${request.cityId}:${request.userText.toLowerCase().trim()}:${request.preferences.days}`;
    if (planCache.has(cacheKey)) {
      return planCache.get(cacheKey)!;
    }

    const now = Date.now();
    if (now - lastPlanRequestTime < 5000) {
      const waitSec = Math.ceil((5000 - (now - lastPlanRequestTime)) / 1000);
      throw new Error(`Please wait ${waitSec} second${waitSec > 1 ? 's' : ''} before creating another AI plan.`);
    }
    lastPlanRequestTime = now;

    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient.functions.invoke('plan-from-text', {
          body: request,
        });

        if (!error && data?.status === 'success' && data.plan) {
          planCache.set(cacheKey, data.plan);
          return data.plan as AiPlanResult;
        }
        if (error) {
          console.warn('plan-from-text edge function error:', error);
        }
      } catch (err) {
        console.warn('plan-from-text invoke error:', err);
      }
    }

    // Local / Offline Heuristic Fallback
    const localPlaces = await getPlaces(request.cityId);
    const validPlaces = localPlaces.length > 0 ? localPlaces : bundledMysuruPlaces;

    const text = request.userText.toLowerCase();
    const days = Math.max(1, Math.min(7, request.preferences.days));

    // Sort/filter places that match prompt keywords
    const matched = validPlaces.filter((p) => {
      const name = p.name.toLowerCase();
      const desc = p.description.toLowerCase();
      const cat = p.category.toLowerCase();
      return (
        name.includes(text) ||
        desc.includes(text) ||
        cat.includes(text) ||
        (text.includes('free') && p.entryFee === 0) ||
        (text.includes('heritage') && (cat === 'historical' || cat === 'heritage')) ||
        (text.includes('nature') && cat === 'nature') ||
        (text.includes('temple') && cat === 'religious')
      );
    });

    const candidates = matched.length >= 2 ? matched : validPlaces;
    const sorted = [...candidates].sort((a, b) => b.popularity - a.popularity);

    const stopsCountPerDay = 3;
    const stops: AiPlanStop[] = [];

    for (let d = 1; d <= days; d++) {
      const dayCandidates = sorted.slice((d - 1) * stopsCountPerDay, d * stopsCountPerDay);
      for (const place of dayCandidates) {
        stops.push({
          placeId: place.id,
          day: d,
          reason: `Highlighted ${place.category} attraction fitting your trip style.`,
        });
      }
    }

    if (stops.length === 0 && validPlaces.length > 0) {
      stops.push({
        placeId: validPlaces[0].id,
        day: 1,
        reason: 'Essential must-see destination.',
      });
    }

    const fallbackPlan: AiPlanResult = {
      title: `${request.preferences.city} Custom Tour`,
      stops,
      notes: 'Curated offline plan matching your preferred travel pace.',
    };

    planCache.set(cacheKey, fallbackPlan);
    return fallbackPlan;
  };

  return {
    getCityBySlug,
    getCityById,
    getPlaces,
    resolveDestination,
    getPopularCities,
    getCachedCities,
    getRecentCities,
    addRecentCity,
    pollCityReady,
    submitPlaceReport,
    generatePlanFromText,
  };
}

const planCache = new Map<string, AiPlanResult>();
let lastPlanRequestTime = 0;

export function clearPlanCache(): void {
  planCache.clear();
  lastPlanRequestTime = 0;
}

// Default Supabase Client initialization
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

let defaultSupabaseClient: SupabaseClient | null = null;
if (supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http')) {
  try {
    defaultSupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  } catch (err) {
    console.warn('Failed to initialize Supabase client:', err);
  }
}

export const supabaseClientInstance = defaultSupabaseClient;
export const placesRepository = createPlacesRepository(defaultSupabaseClient);
export default placesRepository;
