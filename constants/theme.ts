import { useColorScheme } from 'react-native';

/**
 * Application Theme Tokens
 * Primary: Teal (#0F766E)
 * Background: Off-white (#F8FAFC)
 * Cards: 16px border radius, subtle borders and clean typography.
 */

export const Colors = {
  light: {
    primary: '#0F766E',
    primaryHover: '#0D9488',
    primaryDark: '#115E59',
    primaryLight: '#CCFBF1',
    primarySubtle: '#F0FDFA',

    background: '#F8FAFC',
    backgroundAlt: '#F1F5F9',
    surface: '#FFFFFF',
    surfaceHover: '#F8FAFC',
    card: '#FFFFFF',

    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    borderFocus: '#0F766E',

    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    textInverse: '#FFFFFF',

    // Budget Status & Badges
    success: '#059669',
    successLight: '#D1FAE5',
    warning: '#D97706',
    warningLight: '#FEF3C7',
    danger: '#DC2626',
    dangerLight: '#FEE2E2',

    shadow: 'rgba(15, 23, 42, 0.06)',
  },
  dark: {
    primary: '#14B8A6',
    primaryHover: '#2DD4BF',
    primaryDark: '#0F766E',
    primaryLight: '#134E4A',
    primarySubtle: '#042F2E',

    background: '#0B0F19',
    backgroundAlt: '#111827',
    surface: '#1E293B',
    surfaceHover: '#334155',
    card: '#1E293B',

    border: '#334155',
    borderLight: '#1E293B',
    borderFocus: '#14B8A6',

    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    textInverse: '#0F172A',

    success: '#10B981',
    successLight: '#064E3B',
    warning: '#F59E0B',
    warningLight: '#78350F',
    danger: '#EF4444',
    dangerLight: '#7F1D1D',

    shadow: 'rgba(0, 0, 0, 0.4)',
  },
} as const;

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  card: 16, // Required: 16px rounded cards
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Typography = {
  hero: {
    fontSize: 28,
    fontWeight: '800' as const,
    lineHeight: 34,
  },
  title1: {
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 28,
  },
  title2: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
  title3: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500' as const,
    lineHeight: 20,
  },
  bodyBold: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
  },
  tiny: {
    fontSize: 11,
    fontWeight: '600' as const,
    lineHeight: 14,
  },
} as const;

/**
 * Palette of colors assigned to distinct days for map pins, timeline items, and badges.
 */
export const DAY_COLORS: Record<number, string> = {
  1: '#0F766E', // Primary Teal
  2: '#2563EB', // Blue
  3: '#7C3AED', // Purple
  4: '#D97706', // Amber
  5: '#E11D48', // Rose
  6: '#059669', // Emerald
  7: '#4F46E5', // Indigo
};

export function getDayColor(day: number): string {
  return DAY_COLORS[day] ?? '#0F766E';
}

export type ColorPalette = {
  [K in keyof typeof Colors.light]: string;
};

/**
 * Returns the active color palette based on system color scheme.
 * Supports light and dark modes seamlessly.
 */
export function useThemeColors(): ColorPalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? Colors.dark : Colors.light;
}

export const Theme = Colors.light;

