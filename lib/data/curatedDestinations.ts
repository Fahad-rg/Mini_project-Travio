import curatedData from '@/data/curatedDestinations.json';
import placesData from '@/data/places.json';
import { City, Place } from '@/types';

interface CuratedCityEntry extends City {
  aliases: string[];
}

interface CuratedDataShape {
  cities: CuratedCityEntry[];
  places: Place[];
}

const rawCurated = curatedData as CuratedDataShape;

export const MYSURU_CITY: City = {
  id: 'mysuru-karnataka-in',
  slug: 'mysuru-karnataka',
  name: 'Mysuru',
  region: 'Karnataka',
  country: 'India',
  lat: 12.2958,
  lng: 76.6394,
  status: 'ready',
  source: 'verified',
  bestTimeToVisit: 'October to March for pleasant sightseeing and Dasara celebrations',
  searchCount: 999,
};

export const bundledMysuruPlaces: Place[] = (placesData as Place[]).map((p) => ({
  ...p,
  cityId: 'mysuru-karnataka-in',
  city: 'Mysuru',
  source: 'verified',
  confidence: 1.0,
  needsVerification: false,
}));

const MYSURU_ALIASES = ['mysuru', 'mysore', 'mysuru-karnataka', 'mysore-karnataka'];

const extraCuratedCities: City[] = rawCurated.cities.map(({ aliases: _aliases, ...city }) => city);

export const CURATED_CITIES: City[] = [MYSURU_CITY, ...extraCuratedCities];

const ALIAS_MAP = new Map<string, City>();
for (const alias of MYSURU_ALIASES) {
  ALIAS_MAP.set(alias, MYSURU_CITY);
}
for (const entry of rawCurated.cities) {
  const { aliases, ...city } = entry;
  ALIAS_MAP.set(city.id.toLowerCase(), city);
  ALIAS_MAP.set(city.slug.toLowerCase(), city);
  ALIAS_MAP.set(city.name.toLowerCase(), city);
  for (const alias of aliases) {
    ALIAS_MAP.set(alias.toLowerCase(), city);
  }
}

export const CURATED_PLACES_BY_CITY_ID: Record<string, Place[]> = {
  [MYSURU_CITY.id]: bundledMysuruPlaces,
};

for (const place of rawCurated.places) {
  if (!place.cityId) continue;
  if (!CURATED_PLACES_BY_CITY_ID[place.cityId]) {
    CURATED_PLACES_BY_CITY_ID[place.cityId] = [];
  }
  CURATED_PLACES_BY_CITY_ID[place.cityId].push({
    ...place,
    source: 'verified',
    confidence: 1.0,
    needsVerification: false,
  });
}

export function findCuratedCityByQuery(query: string): City | null {
  const clean = query.toLowerCase().trim();
  if (!clean) return null;
  const exact = ALIAS_MAP.get(clean);
  if (exact) return exact;

  // Match queries like "Goa, Goa" or "Kodaikanal, Tamil Nadu"
  const cityToken = clean.split(',')[0]?.trim();
  if (cityToken) {
    return ALIAS_MAP.get(cityToken) ?? null;
  }
  return null;
}

export function getCuratedCityById(id: string): City | null {
  const clean = id.toLowerCase().trim();
  return CURATED_CITIES.find((c) => c.id.toLowerCase() === clean) ?? null;
}

export function getCuratedCityBySlug(slug: string): City | null {
  const clean = slug.toLowerCase().trim();
  return (
    CURATED_CITIES.find((c) => c.slug.toLowerCase() === clean) ??
    ALIAS_MAP.get(clean) ??
    null
  );
}

export function getCuratedPlacesByCityId(cityId: string): Place[] | null {
  if (
    cityId === MYSURU_CITY.id ||
    cityId === 'mysuru' ||
    cityId === 'mysore' ||
    cityId === 'mysuru-karnataka'
  ) {
    return bundledMysuruPlaces;
  }
  const direct = CURATED_PLACES_BY_CITY_ID[cityId];
  if (direct && direct.length > 0) return direct;

  const matchedCity = findCuratedCityByQuery(cityId);
  if (matchedCity) {
    return CURATED_PLACES_BY_CITY_ID[matchedCity.id] ?? null;
  }
  return null;
}
