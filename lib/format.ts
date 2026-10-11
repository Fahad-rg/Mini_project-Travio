/**
 * Travio Indian Rupee (INR) Formatting Utility
 * All destinations and expenses in Travio are in India (INR).
 */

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

export default formatINR;
