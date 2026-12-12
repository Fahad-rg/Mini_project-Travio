/**
 * Travio Formatting Utilities
 * All destinations and expenses in Travio are in India (INR).
 */
import { Category, DietaryType } from '@/types';

/**
 * Maps dietary type codes to user-facing Indian menu labels.
 */
export function formatDietaryLabel(type?: DietaryType): string {
  if (type === 'veg') return 'Veg';
  if (type === 'nonveg') return 'Non-Veg';
  return 'Veg & Non-Veg';
}

/**
 * Returns the primary badge/essential text for a place:
 * - For food spots: dietary menu label ("Menu: Veg", "Menu: Non-Veg", "Menu: Veg & Non-Veg")
 * - For all other places: formatted entry fee ("Free" or "₹...")
 */
export function formatPlacePrimaryFact(place: {
  category: Category;
  entryFee: number;
  dietaryType?: DietaryType;
}): string {
  if (place.category === 'food') {
    return `Menu: ${formatDietaryLabel(place.dietaryType)}`;
  }
  return place.entryFee === 0 ? 'Free' : formatINR(place.entryFee);
}

/**
 * Formats a numeric amount in INR using standard Indian digit grouping (e.g. ₹1,25,000).
 * The Indian numbering system groups the last 3 digits, and then every 2 digits thereafter.
 *
 * @param amount Number to format
 * @returns Formatted currency string with ₹ prefix (e.g. "₹1,25,000", "₹500", "₹0")
 */
export function formatINR(amount: number): string {
  if (isNaN(amount) || !isFinite(amount)) return '₹0';
  const isNegative = amount < 0;
  const rounded = Math.round(Math.abs(amount));
  const s = rounded.toString();

  if (s.length <= 3) {
    return `${isNegative ? '-' : ''}₹${s}`;
  }

  const lastThree = s.slice(-3);
  const remaining = s.slice(0, -3);
  const groupedRemaining = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${isNegative ? '-' : ''}₹${groupedRemaining},${lastThree}`;
}

/**
 * Formats a 24-hour "HH:mm" clock string into 12-hour "h:mm AM/PM" format.
 */
export function formatTime12h(timeStr?: string): string {
  if (!timeStr) {
    return '';
  }

  const trimmed = timeStr.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) {
    return trimmed;
  }

  const hours24 = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    !Number.isInteger(hours24) ||
    !Number.isInteger(minutes) ||
    hours24 < 0 ||
    hours24 > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return trimmed;
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

export default formatINR;
