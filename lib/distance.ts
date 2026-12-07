import { COST_PER_KM, ROAD_FACTOR, SPEED_KMH } from '@/constants/config';
import { GeoPoint, TravelMode } from '@/types';

/**
 * Calculates the straight-line great-circle distance between two GPS coordinates
 * using the Haversine formula on a spherical Earth (radius R = 6371 km).
 */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  if (
    !a ||
    !b ||
    !Number.isFinite(a.lat) ||
    !Number.isFinite(a.lng) ||
    !Number.isFinite(b.lat) ||
    !Number.isFinite(b.lng)
  ) {
    return 0;
  }
  if (a.lat === b.lat && a.lng === b.lng) {
    return 0;
  }

  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const R = 6371; // Earth mean radius in kilometers

  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);

  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLon = Math.sin(dLon / 2);

  const h = Math.max(
    0,
    Math.min(
      1,
      sinHalfLat * sinHalfLat +
        Math.cos(lat1) * Math.cos(lat2) * sinHalfLon * sinHalfLon
    )
  );

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number((R * c).toFixed(4));
}

/**
 * Calculates estimated road driving/walking distance applying the road curvature factor (default 1.3).
 */
export function roadKm(a: GeoPoint, b: GeoPoint): number {
  if (a.lat === b.lat && a.lng === b.lng) {
    return 0;
  }
  const straightLine = haversineKm(a, b);
  return Number((straightLine * ROAD_FACTOR).toFixed(2));
}

/**
 * Calculates estimated travel duration in minutes based on distance and travel mode.
 */
export function travelMins(km: number, mode: TravelMode): number {
  if (!Number.isFinite(km) || km <= 0) {
    return 0;
  }
  const speed = SPEED_KMH[mode] ?? SPEED_KMH.cab;
  return Math.ceil((km / speed) * 60);
}

/**
 * Calculates travel transport cost in INR based on distance and mode.
 */
export function travelCost(km: number, mode: TravelMode): number {
  if (!Number.isFinite(km) || km <= 0) {
    return 0;
  }
  const rate = COST_PER_KM[mode] ?? COST_PER_KM.cab;
  return Math.round(km * rate);
}
