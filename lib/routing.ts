import { roadKm, travelMins } from '@/lib/distance';
import { LegOverride, Place, RouteResult, Stop, TravelMode } from '@/types';

/**
 * In-memory cache for OSRM routes, keyed by coordinate string and travel mode.
 */
const routeCache = new Map<string, RouteResult>();

/**
 * Clears the in-memory route cache (useful for testing).
 */
export function clearRouteCache(): void {
  routeCache.clear();
}

/**
 * Computes a fallback route when the network is offline or OSRM request times out.
 * Connects coordinates with straight lines and uses local roadKm & travelMins.
 */
function computeFallbackRoute(
  coords: [number, number][],
  travelMode: TravelMode = 'auto'
): RouteResult {
  if (coords.length <= 1) {
    return {
      geometry: coords.map(([lng, lat]) => [lat, lng]),
      distanceKm: 0,
      durationMins: 0,
      isApproximate: true,
    };
  }

  let totalKm = 0;
  for (let i = 1; i < coords.length; i++) {
    const [prevLng, prevLat] = coords[i - 1];
    const [currLng, currLat] = coords[i];
    const legDist = roadKm(
      { lat: prevLat, lng: prevLng },
      { lat: currLat, lng: currLng }
    );
    totalKm += legDist;
  }

  const roundedKm = Number(totalKm.toFixed(2));
  const duration = travelMins(roundedKm, travelMode);

  return {
    geometry: coords.map(([lng, lat]) => [lat, lng]),
    distanceKm: roundedKm,
    durationMins: duration,
    isApproximate: true,
  };
}

/**
 * Fetches driving route geometry and real distance/duration from the public OSRM API:
 * https://router.project-osrm.org/route/v1/driving/{lng1,lat1;lng2,lat2}?overview=full&geometries=geojson
 *
 * Requirements:
 * - In-memory cache keyed by the coordinates string
 * - 5-second timeout via AbortController
 * - If request fails or times out, falls back to dashed straight line geometry with local roadKm & travelMins
 *
 * @param coords Array of [lng, lat] coordinate pairs
 * @param travelMode User's preferred travel mode for duration estimation
 */
export async function fetchRoute(
  coords: [number, number][],
  travelMode: TravelMode = 'auto'
): Promise<RouteResult> {
  if (coords.length <= 1) {
    return {
      geometry: coords.map(([lng, lat]) => [lat, lng]),
      distanceKm: 0,
      durationMins: 0,
      isApproximate: false,
    };
  }

  const cacheKey = `${coords
    .map(([lng, lat]) => `${lng.toFixed(5)},${lat.toFixed(5)}`)
    .join(';')}:${travelMode}`;

  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey)!;
  }

  const coordPath = coords
    .map(([lng, lat]) => `${lng.toFixed(6)},${lat.toFixed(6)}`)
    .join(';');

  const url = `https://router.project-osrm.org/route/v1/driving/${coordPath}?overview=full&geometries=geojson`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`OSRM HTTP error ${response.status}`);
    }

    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        distance?: number; // meters
        duration?: number; // seconds
        geometry?: {
          type: string;
          coordinates: [number, number][]; // [lng, lat]
        };
      }>;
    };

    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      const bestRoute = data.routes[0];
      const rawDistanceMeters = bestRoute.distance ?? 0;
      const rawDurationSecs = bestRoute.duration ?? 0;

      const distanceKm = Number((rawDistanceMeters / 1000).toFixed(2));
      // Estimate duration based on user's travel mode if different from driving, or use OSRM driving duration
      let durationMins = Math.max(1, Math.round(rawDurationSecs / 60));
      if (travelMode !== 'auto' && travelMode !== 'cab') {
        durationMins = travelMins(distanceKm, travelMode);
      }

      const rawGeo = bestRoute.geometry?.coordinates ?? coords;
      // Convert GeoJSON [lng, lat] coordinates to Leaflet [lat, lng]
      const leafletGeometry: [number, number][] = rawGeo.map(([lng, lat]) => [lat, lng]);

      const result: RouteResult = {
        geometry: leafletGeometry,
        distanceKm,
        durationMins,
        isApproximate: false,
      };

      routeCache.set(cacheKey, result);
      return result;
    }

    throw new Error('OSRM route not found in response');
  } catch (error) {
    clearTimeout(timeoutId);
    // On timeout, abort, network error, or invalid payload, return safe approximate fallback
    const fallback = computeFallbackRoute(coords, travelMode);
    routeCache.set(cacheKey, fallback);
    return fallback;
  }
}

/**
 * Helper to fetch routes and leg overrides for consecutive stops within a day or multi-day trip.
 */
export async function fetchTripDayRoutes(
  dayStops: Stop[],
  placesMap: Map<string, Place>,
  travelMode: TravelMode = 'auto'
): Promise<{
  fullGeometry: [number, number][];
  totalDistanceKm: number;
  totalDurationMins: number;
  isApproximate: boolean;
  legs: Record<string, LegOverride>;
}> {
  if (dayStops.length <= 1) {
    return {
      fullGeometry: [],
      totalDistanceKm: 0,
      totalDurationMins: 0,
      isApproximate: false,
      legs: {},
    };
  }

  const legs: Record<string, LegOverride> = {};
  const fullGeometry: [number, number][] = [];
  let totalDistanceKm = 0;
  let totalDurationMins = 0;
  let isApproximate = false;

  for (let i = 1; i < dayStops.length; i++) {
    const prevPlace = placesMap.get(dayStops[i - 1].placeId);
    const currPlace = placesMap.get(dayStops[i].placeId);

    if (prevPlace && currPlace) {
      const legCoords: [number, number][] = [
        [prevPlace.lng, prevPlace.lat],
        [currPlace.lng, currPlace.lat],
      ];

      const legRoute = await fetchRoute(legCoords, travelMode);
      const legKey = `${prevPlace.id}->${currPlace.id}`;

      legs[legKey] = {
        distanceKm: legRoute.distanceKm,
        durationMins: legRoute.durationMins,
      };

      if (legRoute.isApproximate) {
        isApproximate = true;
      }

      totalDistanceKm += legRoute.distanceKm;
      totalDurationMins += legRoute.durationMins;

      // Append leg geometry without repeating identical seam point
      if (fullGeometry.length > 0 && legRoute.geometry.length > 0) {
        fullGeometry.push(...legRoute.geometry.slice(1));
      } else {
        fullGeometry.push(...legRoute.geometry);
      }
    }
  }

  return {
    fullGeometry,
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalDurationMins,
    isApproximate,
    legs,
  };
}
