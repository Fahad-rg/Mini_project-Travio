import {
  formatDietaryLabel,
  formatINR,
  formatPlacePrimaryFact,
  formatTime12h,
} from '@/lib/format';

describe('formatINR utility (lib/format.ts)', () => {
  test('formats small amounts correctly', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(5)).toBe('₹5');
    expect(formatINR(50)).toBe('₹50');
    expect(formatINR(500)).toBe('₹500');
  });

  test('formats thousands with comma before hundreds', () => {
    expect(formatINR(1000)).toBe('₹1,000');
    expect(formatINR(1500)).toBe('₹1,500');
    expect(formatINR(9999)).toBe('₹9,999');
    expect(formatINR(25000)).toBe('₹25,000');
    expect(formatINR(99999)).toBe('₹99,999');
  });

  test('formats lakhs using Indian digit grouping (2,2,3)', () => {
    expect(formatINR(100000)).toBe('₹1,00,000');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(550000)).toBe('₹5,50,000');
    expect(formatINR(9999999)).toBe('₹99,99,999');
  });

  test('formats crores using Indian digit grouping', () => {
    expect(formatINR(10000000)).toBe('₹1,00,00,000');
    expect(formatINR(12345678)).toBe('₹1,23,45,678');
  });

  test('rounds floating point amounts', () => {
    expect(formatINR(1499.6)).toBe('₹1,500');
    expect(formatINR(250.2)).toBe('₹250');
  });

  test('handles negative values', () => {
    expect(formatINR(-500)).toBe('-₹500');
    expect(formatINR(-125000)).toBe('-₹1,25,000');
  });

  test('handles NaN and non-finite values gracefully', () => {
    expect(formatINR(NaN)).toBe('₹0');
    expect(formatINR(Infinity)).toBe('₹0');
  });
});

describe('formatTime12h utility (lib/format.ts)', () => {
  test('formats midnight and morning hours with AM', () => {
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('00:15')).toBe('12:15 AM');
    expect(formatTime12h('06:30')).toBe('6:30 AM');
    expect(formatTime12h('09:00')).toBe('9:00 AM');
    expect(formatTime12h('11:59')).toBe('11:59 AM');
  });

  test('formats noon and afternoon/evening hours with PM', () => {
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('12:45')).toBe('12:45 PM');
    expect(formatTime12h('13:05')).toBe('1:05 PM');
    expect(formatTime12h('17:30')).toBe('5:30 PM');
    expect(formatTime12h('23:59')).toBe('11:59 PM');
  });

  test('handles empty or invalid values safely', () => {
    expect(formatTime12h(undefined)).toBe('');
    expect(formatTime12h('')).toBe('');
    expect(formatTime12h('invalid')).toBe('invalid');
    expect(formatTime12h('25:00')).toBe('25:00');
  });
});

describe('formatDietaryLabel & formatPlacePrimaryFact (lib/format.ts)', () => {
  test('formats dietary labels for food menus', () => {
    expect(formatDietaryLabel('veg')).toBe('Veg');
    expect(formatDietaryLabel('nonveg')).toBe('Non-Veg');
    expect(formatDietaryLabel('veg_nonveg')).toBe('Veg & Non-Veg');
  });

  test('replaces entry fees with Menu dietary label only for food places', () => {
    expect(
      formatPlacePrimaryFact({ category: 'food', entryFee: 0, dietaryType: 'veg' })
    ).toBe('Menu: Veg');
    expect(
      formatPlacePrimaryFact({ category: 'food', entryFee: 0, dietaryType: 'nonveg' })
    ).toBe('Menu: Non-Veg');
    expect(
      formatPlacePrimaryFact({ category: 'food', entryFee: 0, dietaryType: 'veg_nonveg' })
    ).toBe('Menu: Veg & Non-Veg');
    expect(formatPlacePrimaryFact({ category: 'historical', entryFee: 0 })).toBe('Free');
    expect(formatPlacePrimaryFact({ category: 'museum', entryFee: 100 })).toBe('₹100');
  });
});
