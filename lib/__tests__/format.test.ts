import { formatINR } from '@/lib/format';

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
