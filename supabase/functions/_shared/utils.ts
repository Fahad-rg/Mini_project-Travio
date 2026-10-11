// Shared utility functions for Travio destination resolution and data validation

export type Category =
  | 'historical'
  | 'nature'
  | 'religious'
  | 'food'
  | 'shopping'
  | 'adventure'
  | 'museum';

export const VALID_CATEGORIES: ReadonlySet<Category> = new Set<Category>([
  'historical',
  'nature',
  'religious',
  'food',
  'shopping',
  'adventure',
  'museum',
]);

export const INDIA_BOUNDS = {
  minLat: 6.0,
  maxLat: 37.5,
  minLng: 68.0,
  maxLng: 98.0,
};

export function isWithinIndia(lat: number, lng: number): boolean {
  return (
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  );
}

export interface RawPlaceInput {
  name?: unknown;
  category?: unknown;
  lat?: unknown;
  lng?: unknown;
  description?: unknown;
  entry_fee?: unknown;
  foreigner_fee?: unknown;
  avg_visit_mins?: unknown;
  open_time?: unknown;
  close_time?: unknown;
  closed_days?: unknown;
  seasonal_note?: unknown;
  popularity?: unknown;
  rating?: unknown;
  confidence?: unknown;
  image_url?: unknown;
  is_unsure?: unknown;
}

export interface CleanedPlace {
  name: string;
  category: Category;
  lat: number;
  lng: number;
  description: string;
  entry_fee: number;
  foreigner_fee: number | null;
  avg_visit_mins: number;
  open_time: string;
  close_time: string;
  closed_days: number[];
  seasonal_note: string | null;
  popularity: number;
  rating: number;
  confidence: number;
  image_url: string | null;
  needs_verification: boolean;
  distance_from_center_km: number;
}

export interface ValidationResult {
  validPlaces: CleanedPlace[];
  rejected: Array<{ name: string; reason: string }>;
}

export function slugifyText(text: string): string {
  if (!text || typeof text !== 'string') return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // non-alphanumeric to hyphens
    .replace(/^-+|-+$/g, ''); // strip leading/trailing hyphens
}

/**
 * Builds a deterministic canonical slug in format: name + state.
 * Example: buildSlug('Manali', 'Himachal Pradesh') -> 'manali-himachal-pradesh'
 * Example: buildSlug('Mysuru', 'Karnataka') -> 'mysuru-karnataka'
 */
export function buildSlug(name: string, state?: string): string {
  const cleanName = slugifyText(name);
  const cleanState = state ? slugifyText(state) : '';

  if (cleanName && cleanState) {
    return `${cleanName}-${cleanState}`;
  }
  return cleanName || 'city';
}

/**
 * Validates and sanitizes a user query.
 * Checks length (2-80 chars) and strips control characters/junk.
 */
export function sanitizeQuery(rawQuery: unknown): {
  valid: boolean;
  query: string;
  error?: string;
} {
  if (typeof rawQuery !== 'string') {
    return { valid: false, query: '', error: 'Query must be a text string.' };
  }

  // Strip control characters, HTML tags, brackets, and quotes
  const cleaned = rawQuery
    .replace(/[\x00-\x1F\x7F<>"{}()[\]\\;`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 2) {
    return {
      valid: false,
      query: cleaned,
      error: 'Query is too short. Please provide at least 2 characters.',
    };
  }

  if (cleaned.length > 80) {
    return {
      valid: false,
      query: cleaned,
      error: 'Query is too long. Maximum allowed length is 80 characters.',
    };
  }

  return { valid: true, query: cleaned };
}

/**
 * Calculates great-circle distance between two coordinates in kilometers using Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Maps heuristic strings to our 7 strict domain categories.
 */
export function mapToCategory(val: unknown): Category | null {
  if (typeof val !== 'string') return null;
  const lower = val.toLowerCase().trim();

  if (VALID_CATEGORIES.has(lower as Category)) {
    return lower as Category;
  }

  // Common heuristic synonyms
  if (/museum|gallery|exhibition|heritage centre/i.test(lower)) return 'museum';
  if (/historic|fort|palace|monument|ruins|castle|memorial/i.test(lower)) return 'historical';
  if (/temple|church|mosque|shrine|cathedral|gurdwara|monastery|ashram/i.test(lower)) return 'religious';
  if (/nature|park|garden|lake|waterfall|forest|viewpoint|valley|peak|hill|sanctuary/i.test(lower)) return 'nature';
  if (/market|bazaar|mall|shopping|street market|emporium/i.test(lower)) return 'shopping';
  if (/food|restaurant|cafe|bakery|dining|street food/i.test(lower)) return 'food';
  if (/adventure|trek|rafting|camp|safari|amusement|sport/i.test(lower)) return 'adventure';

  return null;
}

/**
 * Validates HH:mm 24-hour time string format (00:00 to 23:59).
 */
export function isValidTimeString(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(val.trim());
}

/**
 * Validates, filters, deduplicates and scores AI-generated places against sane ranges.
 * - Sane ranges: fee (0 to 50000), visit duration (15 to 720 mins), valid 24h open/close times.
 * - Distance <= 60 km from city centre.
 * - Deduplicates by normalized place name.
 */
export function validateAndCleanPlaces(
  rawPlaces: unknown[],
  cityLat: number,
  cityLng: number,
  maxDistanceKm: number = 60
): ValidationResult {
  const validPlaces: CleanedPlace[] = [];
  const rejected: Array<{ name: string; reason: string }> = [];
  const seenNames = new Map<string, CleanedPlace>();

  if (!Array.isArray(rawPlaces)) {
    return { validPlaces: [], rejected: [{ name: 'Payload', reason: 'Places payload is not an array' }] };
  }

  for (const item of rawPlaces) {
    if (!item || typeof item !== 'object') {
      rejected.push({ name: 'Unknown', reason: 'Item is not an object' });
      continue;
    }

    const raw = item as RawPlaceInput;
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';

    if (!name) {
      rejected.push({ name: 'Unknown', reason: 'Missing place name' });
      continue;
    }

    // Latitude & Longitude validation
    const lat = typeof raw.lat === 'number' ? raw.lat : parseFloat(String(raw.lat));
    const lng = typeof raw.lng === 'number' ? raw.lng : parseFloat(String(raw.lng));

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      rejected.push({ name, reason: `Invalid coordinates (${lat}, ${lng})` });
      continue;
    }

    // India bounding box check (lat 6-37.5, lng 68-98)
    if (!isWithinIndia(lat, lng)) {
      rejected.push({
        name,
        reason: `Coordinates (${lat}, ${lng}) fall outside India bounding box (lat 6-37.5, lng 68-98)`,
      });
      continue;
    }

    // Distance check: must be <= 60 km from city center
    const dist = haversineDistanceKm(cityLat, cityLng, lat, lng);
    if (dist > maxDistanceKm) {
      rejected.push({
        name,
        reason: `Exceeds max distance from city center: ${dist.toFixed(1)} km > ${maxDistanceKm} km`,
      });
      continue;
    }

    // Category validation
    const category = mapToCategory(raw.category);
    if (!category) {
      rejected.push({ name, reason: `Invalid category: ${String(raw.category)}` });
      continue;
    }

    // Entry fee: sane range 0 to 50,000 for Indian citizens
    const rawFee = typeof raw.entry_fee === 'number' ? raw.entry_fee : parseFloat(String(raw.entry_fee ?? 0));
    if (isNaN(rawFee) || rawFee < 0 || rawFee > 50000) {
      rejected.push({ name, reason: `Entry fee outside sane range 0-50000: ${rawFee}` });
      continue;
    }
    const entryFee = Math.round(rawFee);

    // Foreigner fee: optional numeric in INR
    let foreignerFee: number | null = null;
    if (raw.foreigner_fee !== undefined && raw.foreigner_fee !== null) {
      const parsedForeignerFee = typeof raw.foreigner_fee === 'number'
        ? raw.foreigner_fee
        : parseFloat(String(raw.foreigner_fee));
      if (!isNaN(parsedForeignerFee) && parsedForeignerFee >= 0 && parsedForeignerFee <= 100000) {
        foreignerFee = Math.round(parsedForeignerFee);
      }
    }

    // Visit Duration: sane range 15 to 720 minutes (12 hours)
    const rawDuration = typeof raw.avg_visit_mins === 'number' ? raw.avg_visit_mins : parseInt(String(raw.avg_visit_mins ?? 60), 10);
    if (isNaN(rawDuration) || rawDuration < 15 || rawDuration > 720) {
      rejected.push({ name, reason: `Visit duration outside sane range 15-720 mins: ${rawDuration}` });
      continue;
    }
    const avgVisitMins = Math.round(rawDuration);

    // Open & Close times: must be valid HH:mm
    let openTime = typeof raw.open_time === 'string' ? raw.open_time.trim() : '09:00';
    let closeTime = typeof raw.close_time === 'string' ? raw.close_time.trim() : '18:00';

    if (!isValidTimeString(openTime)) {
      // If close to valid like "9:00", pad to "09:00"
      if (/^\d:[0-5]\d$/.test(openTime)) {
        openTime = `0${openTime}`;
      } else {
        rejected.push({ name, reason: `Invalid open_time format: ${openTime}` });
        continue;
      }
    }

    if (!isValidTimeString(closeTime)) {
      if (/^\d:[0-5]\d$/.test(closeTime)) {
        closeTime = `0${closeTime}`;
      } else {
        rejected.push({ name, reason: `Invalid close_time format: ${closeTime}` });
        continue;
      }
    }

    // Closed days: array of 0-6 (0=Sun)
    let closedDays: number[] = [];
    if (Array.isArray(raw.closed_days)) {
      closedDays = raw.closed_days
        .map((d) => (typeof d === 'number' ? d : parseInt(String(d), 10)))
        .filter((d) => !isNaN(d) && d >= 0 && d <= 6);
    }

    // Popularity (1-5)
    const pop = typeof raw.popularity === 'number' ? raw.popularity : parseInt(String(raw.popularity ?? 3), 10);
    const popularity = Math.max(1, Math.min(5, isNaN(pop) ? 3 : pop));

    // Rating (1.0 - 5.0)
    const rat = typeof raw.rating === 'number' ? raw.rating : parseFloat(String(raw.rating ?? 4.0));
    const rating = Math.max(1.0, Math.min(5.0, isNaN(rat) ? 4.0 : Math.round(rat * 10) / 10));

    // Confidence (0.0 - 1.0)
    const conf = typeof raw.confidence === 'number' ? raw.confidence : parseFloat(String(raw.confidence ?? 0.8));
    const confidence = Math.max(0.0, Math.min(1.0, isNaN(conf) ? 0.7 : conf));

    const isUnsure = raw.is_unsure === true || String(raw.is_unsure).toLowerCase() === 'true';
    const needsVerification = confidence < 0.6 || isUnsure;

    const description = typeof raw.description === 'string' && raw.description.trim().length > 0
      ? raw.description.trim()
      : `${name} is a renowned ${category} destination.`;

    const imageUrl = typeof raw.image_url === 'string' && raw.image_url.startsWith('http')
      ? raw.image_url.trim()
      : null;

    const seasonalNote = typeof raw.seasonal_note === 'string' && raw.seasonal_note.trim().length > 0
      ? raw.seasonal_note.trim()
      : null;

    const cleanedPlace: CleanedPlace = {
      name,
      category,
      lat,
      lng,
      description,
      entry_fee: entryFee,
      foreigner_fee: foreignerFee,
      avg_visit_mins: avgVisitMins,
      open_time: openTime,
      close_time: closeTime,
      closed_days: closedDays,
      seasonal_note: seasonalNote,
      popularity,
      rating,
      confidence,
      image_url: imageUrl,
      needs_verification: needsVerification,
      distance_from_center_km: dist,
    };

    // Deduplication by normalized name
    const normalizedKey = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const existing = seenNames.get(normalizedKey);
    if (!existing) {
      seenNames.set(normalizedKey, cleanedPlace);
      validPlaces.push(cleanedPlace);
    } else {
      // If duplicate, keep the one with higher confidence
      if (cleanedPlace.confidence > existing.confidence) {
        const idx = validPlaces.findIndex((p) => p.name === existing.name);
        if (idx !== -1) {
          validPlaces[idx] = cleanedPlace;
          seenNames.set(normalizedKey, cleanedPlace);
        }
      }
      rejected.push({ name, reason: 'Duplicate place name' });
    }
  }

  return { validPlaces, rejected };
}

export interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  state_district?: string;
  country?: string;
  country_code?: string;
}

export interface NominatimRawItem {
  place_id?: number | string;
  lat: string | number;
  lon?: string | number;
  lng?: string | number;
  display_name?: string;
  name?: string;
  class?: string;
  type?: string;
  importance?: number;
  address?: NominatimAddress;
}

export interface AmbiguousOption {
  name: string;
  state: string;
  lat: number;
  lng: number;
}

export interface GeocodeResult {
  success: boolean;
  status: 'ok' | 'not_found' | 'geocoder_error';
  results: NominatimRawItem[];
  errorDetail?: string;
  source?: 'nominatim' | 'photon';
}

export interface GeocodeOptions {
  userAgent?: string;
  referer?: string;
  contact?: string;
  timeoutMs?: number;
}

export function extractState(item: NominatimRawItem): string {
  return item.address?.state || item.address?.state_district || '';
}

export function extractCanonicalName(item: NominatimRawItem, fallbackQuery: string): string {
  return (
    item.address?.city ||
    item.address?.town ||
    item.address?.village ||
    item.address?.municipality ||
    item.name ||
    fallbackQuery
  );
}

/**
 * Geocodes an Indian destination query using OpenStreetMap Nominatim.
 * Restricted to India (countrycodes=in), with identifying User-Agent and retry on 429/5xx.
 */
export async function geocodeWithNominatim(
  query: string,
  fetchFn: typeof fetch = fetch,
  options?: GeocodeOptions
): Promise<{ ok: boolean; status: number; data: NominatimRawItem[]; error?: string }> {
  const q = `${query}, India`;
  const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    q
  )}&format=json&limit=5&addressdetails=1&countrycodes=in`;

  const userAgent =
    options?.userAgent ||
    'Travio-college-project/1.0 (contact: mohammedfahadsharif@gmail.com)';
  const referer = options?.referer || 'https://travio.app';

  const headers: Record<string, string> = {
    'User-Agent': userAgent,
    Referer: referer,
    Accept: 'application/json',
    'Accept-Language': 'en',
  };

  const doFetch = async () => {
    return await fetchFn(nominatimUrl, {
      headers,
      signal: AbortSignal.timeout(options?.timeoutMs || 10000),
    });
  };

  let res: Response;
  try {
    res = await doFetch();
    // Retry once after 1 second on 429 (rate-limit) or 5xx (server error)
    if (res.status === 429 || (res.status >= 500 && res.status <= 599)) {
      console.log(`[Nominatim] Received ${res.status}, retrying once after 1s...`);
      await new Promise((r) => setTimeout(r, 1000));
      res = await doFetch();
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.log(`[Nominatim] URL: ${nominatimUrl} | Fetch Threw: ${errorMsg}`);
    return { ok: false, status: 0, data: [], error: errorMsg };
  }

  console.log(`[Nominatim] URL: ${nominatimUrl} | Status: ${res.status}`);

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const detail = `HTTP ${res.status}: ${text.slice(0, 200)}`;
    console.log(`[Nominatim] Non-2xx response: ${detail}`);
    return { ok: false, status: res.status, data: [], error: detail };
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, status: res.status, data: [], error: 'Invalid JSON response from Nominatim' };
  }

  if (!Array.isArray(json)) {
    return { ok: false, status: res.status, data: [], error: 'Unexpected response shape from Nominatim' };
  }

  const items = json as NominatimRawItem[];
  console.log(`[Nominatim] Results count: ${items.length}`);

  // Prefer results whose class is 'place' or 'boundary' (cities, towns, villages, administrative areas, tourist places)
  const sorted = [...items].sort((a, b) => {
    const aPref = a.class === 'place' || a.class === 'boundary' ? 1 : 0;
    const bPref = b.class === 'place' || b.class === 'boundary' ? 1 : 0;
    return bPref - aPref;
  });

  return { ok: true, status: res.status, data: sorted };
}

/**
 * Fallback geocoder using Photon (https://photon.komoot.io) restricted to India.
 * Maps results to standard NominatimRawItem shape.
 */
export async function geocodeWithPhoton(
  query: string,
  fetchFn: typeof fetch = fetch,
  options?: { timeoutMs?: number }
): Promise<{ ok: boolean; status: number; data: NominatimRawItem[]; error?: string }> {
  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
    `${query}, India`
  )}&limit=5&lang=en`;

  let res: Response;
  try {
    res = await fetchFn(photonUrl, {
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(options?.timeoutMs || 10000),
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.log(`[Photon] URL: ${photonUrl} | Fetch Threw: ${errorMsg}`);
    return { ok: false, status: 0, data: [], error: errorMsg };
  }

  console.log(`[Photon] URL: ${photonUrl} | Status: ${res.status}`);

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const detail = `HTTP ${res.status}: ${text.slice(0, 200)}`;
    console.log(`[Photon] Non-2xx response: ${detail}`);
    return { ok: false, status: res.status, data: [], error: detail };
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, status: res.status, data: [], error: 'Invalid JSON response from Photon' };
  }

  const features = (json as { features?: unknown[] })?.features;
  if (!Array.isArray(features)) {
    return { ok: false, status: res.status, data: [], error: 'Unexpected response shape from Photon' };
  }

  console.log(`[Photon] Features count: ${features.length}`);

  const mapped: NominatimRawItem[] = [];

  for (const f of features) {
    if (!f || typeof f !== 'object') continue;
    const feat = f as {
      geometry?: { coordinates?: [number, number] };
      properties?: {
        osm_id?: number | string;
        osm_key?: string;
        osm_value?: string;
        type?: string;
        name?: string;
        country?: string;
        countrycode?: string;
        state?: string;
        city?: string;
        town?: string;
        village?: string;
        county?: string;
      };
    };

    const coords = feat.geometry?.coordinates;
    if (!coords || !Array.isArray(coords) || coords.length < 2) continue;
    const lng = Number(coords[0]);
    const lat = Number(coords[1]);

    const props = feat.properties || {};
    const countryCode = (props.countrycode || '').toLowerCase();
    const country = props.country || '';

    // Filter to India bounding box and country code
    if (countryCode !== 'in' && country.toLowerCase() !== 'india' && !isWithinIndia(lat, lng)) {
      continue;
    }

    const name = props.name || query;
    const state = props.state || '';
    const town = props.town || (props.type === 'town' || props.osm_value === 'town' ? name : undefined);
    const city = props.city || (props.type === 'city' || props.osm_value === 'city' ? name : undefined);

    const displayNameParts = [name, city || town || props.county, state, 'India'].filter(Boolean);

    mapped.push({
      place_id: props.osm_id || `${lat},${lng}`,
      lat,
      lon: lng,
      lng,
      display_name: displayNameParts.join(', '),
      name,
      class: props.osm_key || 'place',
      type: props.osm_value || props.type || 'town',
      address: {
        city,
        town,
        village: props.village,
        county: props.county,
        state,
        country: 'India',
        country_code: 'in',
      },
    });
  }

  // Prefer results whose class is 'place' or 'boundary'
  const sorted = [...mapped].sort((a, b) => {
    const aPref = a.class === 'place' || a.class === 'boundary' ? 1 : 0;
    const bPref = b.class === 'place' || b.class === 'boundary' ? 1 : 0;
    return bPref - aPref;
  });

  return { ok: true, status: res.status, data: sorted };
}

/**
 * Resolves destination geocoding using Nominatim with Photon fallback.
 * Distinguishes failures (geocoder_error vs not_found).
 */
export async function resolveGeocode(
  query: string,
  fetchFn: typeof fetch = fetch,
  options?: GeocodeOptions
): Promise<GeocodeResult> {
  // 1. Primary: Nominatim
  const nomResult = await geocodeWithNominatim(query, fetchFn, options);

  if (nomResult.ok && nomResult.data.length > 0) {
    return {
      success: true,
      status: 'ok',
      results: nomResult.data,
      source: 'nominatim',
    };
  }

  // 2. Fallback to Photon if Nominatim returned 0 results or failed
  console.log(
    `[Geocode] Nominatim returned ${nomResult.ok ? '0 results' : `error (${nomResult.error})`}, trying Photon fallback...`
  );
  const photonResult = await geocodeWithPhoton(query, fetchFn, options);

  if (photonResult.ok && photonResult.data.length > 0) {
    return {
      success: true,
      status: 'ok',
      results: photonResult.data,
      source: 'photon',
    };
  }

  // 3. Distinguish between not_found and geocoder_error:
  // If Nominatim succeeded with 200 OK and an empty list (and Photon also returned 0 results) -> not_found
  if (nomResult.ok && nomResult.data.length === 0) {
    return {
      success: false,
      status: 'not_found',
      results: [],
    };
  }

  // If Nominatim failed with non-2xx or threw -> geocoder_error
  return {
    success: false,
    status: 'geocoder_error',
    results: [],
    errorDetail: nomResult.error || photonResult.error || 'Geocoding service unavailable.',
  };
}

/**
 * Checks if Nominatim results in India span multiple states for the same query.
 * If so, returns { isAmbiguous: true, options: [...] } capped at max 5 options.
 */
export function checkAmbiguousStates(
  results: NominatimRawItem[],
  query: string,
  selectedState?: string
): {
  isAmbiguous: boolean;
  options: AmbiguousOption[];
  bestMatch?: NominatimRawItem;
} {
  // Filter by India bounding box (lat 6-37.5, lng 68-98)
  const inIndia = results.filter((item) => {
    const lat = parseFloat(String(item.lat));
    const lng = parseFloat(String(item.lon ?? item.lng));
    return !isNaN(lat) && !isNaN(lng) && isWithinIndia(lat, lng);
  });

  if (inIndia.length === 0) {
    return { isAmbiguous: false, options: [], bestMatch: undefined };
  }

  // If user explicitly provided a state filter
  if (selectedState && selectedState.trim()) {
    const cleanSelected = selectedState.trim().toLowerCase();
    const matched = inIndia.find((item) => {
      const st = extractState(item).toLowerCase();
      return st.includes(cleanSelected) || cleanSelected.includes(st);
    });
    if (matched) {
      return { isAmbiguous: false, options: [], bestMatch: matched };
    }
  }

  // Collect distinct states
  const stateMap = new Map<string, AmbiguousOption>();
  for (const item of inIndia) {
    const state = extractState(item);
    if (state && !stateMap.has(state.toLowerCase())) {
      const lat = parseFloat(String(item.lat));
      const lng = parseFloat(String(item.lon ?? item.lng));
      stateMap.set(state.toLowerCase(), {
        name: extractCanonicalName(item, query),
        state,
        lat,
        lng,
      });
    }
  }

  if (stateMap.size > 1) {
    return {
      isAmbiguous: true,
      options: Array.from(stateMap.values()).slice(0, 5),
      bestMatch: inIndia[0],
    };
  }

  return {
    isAmbiguous: false,
    options: [],
    bestMatch: inIndia[0],
  };
}

export interface RawAiPlanStop {
  placeId?: unknown;
  day?: unknown;
  reason?: unknown;
}

export interface RawAiPlanOutput {
  title?: unknown;
  stops?: unknown;
  notes?: unknown;
}

export interface ValidatedAiPlanStop {
  placeId: string;
  day: number;
  reason: string;
}

export interface ValidatedAiPlan {
  title: string;
  stops: ValidatedAiPlanStop[];
  notes?: string;
}

/**
 * Validates and cleans raw Gemini output for plan-from-text.
 * - Drops unknown placeIds
 * - Dedupes places
 * - Clamps days between 1 and maxDays
 * - Requires at least 1 valid stop
 */
export function validateAndCleanAiPlan(
  raw: unknown,
  validPlaceIds: Set<string>,
  maxDays: number = 3
): { valid: boolean; plan?: ValidatedAiPlan; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'AI plan response is not a valid JSON object.' };
  }

  const typed = raw as RawAiPlanOutput;
  const title =
    typeof typed.title === 'string' && typed.title.trim()
      ? typed.title.trim()
      : 'Customized AI Trip Plan';

  const notes =
    typeof typed.notes === 'string' && typed.notes.trim()
      ? typed.notes.trim()
      : undefined;

  if (!Array.isArray(typed.stops)) {
    return { valid: false, error: 'AI plan does not contain a stops array.' };
  }

  const cleanedStops: ValidatedAiPlanStop[] = [];
  const seenPlaceIds = new Set<string>();

  for (const s of typed.stops) {
    if (!s || typeof s !== 'object') continue;
    const rawStop = s as RawAiPlanStop;
    const placeId = typeof rawStop.placeId === 'string' ? rawStop.placeId.trim() : '';
    if (!placeId || !validPlaceIds.has(placeId)) {
      // Drop unknown place IDs
      continue;
    }

    if (seenPlaceIds.has(placeId)) {
      // Dedupe stops
      continue;
    }
    seenPlaceIds.add(placeId);

    const rawDay = typeof rawStop.day === 'number' ? rawStop.day : parseInt(String(rawStop.day ?? '1'), 10);
    const day = isNaN(rawDay) ? 1 : Math.max(1, Math.min(Math.max(1, maxDays), Math.round(rawDay)));

    const reason =
      typeof rawStop.reason === 'string' && rawStop.reason.trim()
        ? rawStop.reason.trim()
        : 'Recommended attraction based on your travel interests.';

    cleanedStops.push({
      placeId,
      day,
      reason,
    });
  }

  if (cleanedStops.length === 0) {
    return {
      valid: false,
      error: 'No valid tourist places from the destination could be scheduled in the plan.',
    };
  }

  return {
    valid: true,
    plan: {
      title,
      stops: cleanedStops,
      notes,
    },
  };
}

