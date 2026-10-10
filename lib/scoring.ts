import { Place, Preferences, ScoredPlace } from '@/types';

/**
 * Calculates a multi-factor recommendation score for a place relative to user preferences.
 *
 * Formula:
 * score = 0.5 * interestMatch + 0.2 * (popularity / 5) + 0.15 * (rating / 5) + 0.15 * affordability
 *
 * where:
 * - interestMatch: 1 if user interests include place category, 0 otherwise
 * - affordability: (1 - entryFee / budget), clamped between 0 and 1
 */
export function scorePlace(place: Place, prefs: Preferences): number {
  const interestMatch = prefs.interests.includes(place.category) ? 1 : 0;

  const popularityTerm = Math.max(0, Math.min(1, place.popularity / 5));
  const ratingTerm = Math.max(0, Math.min(1, place.rating / 5));

  let affordability = 0;
  if (prefs.budget > 0) {
    const rawAffordability = 1 - place.entryFee / prefs.budget;
    affordability = Math.max(0, Math.min(1, rawAffordability));
  }

  const rawScore =
    0.5 * interestMatch +
    0.2 * popularityTerm +
    0.15 * ratingTerm +
    0.15 * affordability;

  return Number(Math.max(0, Math.min(1, rawScore)).toFixed(4));
}

/**
 * Ranks an array of places according to user preferences, returning places with score
 * and match percentage (0-100%), sorted in descending order of score.
 */
export function rankPlaces(
  places: Place[],
  prefs: Preferences
): ScoredPlace[] {
  const scored = places.map((place) => {
    const score = scorePlace(place, prefs);
    const matchPercent = Math.round(score * 100);
    return {
      place,
      score,
      matchPercent,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}

export type SortOption = 'match' | 'cheapest' | 'nearest' | 'rated';

/**
 * Sorts ranked places according to user-selected sort option.
 */
export function sortRankedPlaces(
  ranked: ScoredPlace[],
  sortBy: SortOption,
  referencePoint?: { lat: number; lng: number }
): ScoredPlace[] {
  const cloned = [...ranked];
  switch (sortBy) {
    case 'cheapest':
      return cloned.sort((a, b) => a.place.entryFee - b.place.entryFee);
    case 'rated':
      return cloned.sort((a, b) => b.place.rating - a.place.rating);
    case 'nearest':
      if (!referencePoint) return cloned;
      return cloned.sort((a, b) => {
        const dLatA = Math.abs(a.place.lat - referencePoint.lat);
        const dLonA = Math.abs(a.place.lng - referencePoint.lng);
        const dLatB = Math.abs(b.place.lat - referencePoint.lat);
        const dLonB = Math.abs(b.place.lng - referencePoint.lng);
        return dLatA + dLonA - (dLatB + dLonB);
      });
    case 'match':
    default:
      return cloned.sort((a, b) => b.score - a.score);
  }
}

