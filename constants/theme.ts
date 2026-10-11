import { Platform, useColorScheme } from 'react-native';

/**
 * Modern Travel App Design System Tokens
 * Primary: Deep Teal (#0F766E)
 * Accent: Warm Amber (#F59E0B)
 * Generous whitespace, WCAG compliant contrast, sleek cross-platform elevation
 */

export const Colors = {
  light: {
    // Core brand tokens
    primary: '#0F766E',
    primaryHover: '#0D9488',
    primaryDark: '#115E59',
    primaryLight: '#CCFBF1',
    primarysoft: '#F0FDFA',
    primarySoft: '#F0FDFA', // alias
    primarySubtle: '#F0FDFA', // alias

    // Warm highlights
    accent: '#F59E0B',
    accentLight: '#FEF3C7',
    accentDark: '#B45309',

    // Surfaces & Backgrounds
    background: '#F8FAFC',
    backgroundAlt: '#F1F5F9', // alias
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    surfaceHover: '#F8FAFC',
    card: '#FFFFFF',

    // Borders
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    borderFocus: '#0F766E',

    // Typography
    textPrimary: '#0F172A',
    text: '#0F172A', // alias
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    textInverse: '#FFFFFF',

    // Semantic feedback
    success: '#059669',
    successLight: '#D1FAE5',
    warning: '#D97706',
    warningLight: '#FEF3C7',
    danger: '#DC2626',
    dangerLight: '#FEE2E2',

    shadow: 'rgba(15, 23, 42, 0.08)',
  },
  dark: {
    // Core brand tokens
    primary: '#14B8A6',
    primaryHover: '#2DD4BF',
    primaryDark: '#0F766E',
    primaryLight: '#134E4A',
    primarysoft: '#042F2E',
    primarySoft: '#042F2E', // alias
    primarySubtle: '#042F2E', // alias

    // Warm highlights
    accent: '#FBBF24',
    accentLight: '#78350F',
    accentDark: '#D97706',

    // Surfaces & Backgrounds
    background: '#090D16',
    backgroundAlt: '#141C2E', // alias
    surface: '#141C2E',
    surfaceAlt: '#1E293B',
    surfaceHover: '#243048',
    card: '#141C2E',

    // Borders
    border: '#2A364F',
    borderLight: '#1E293B',
    borderFocus: '#14B8A6',

    // Typography
    textPrimary: '#F8FAFC',
    text: '#F8FAFC', // alias
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    textInverse: '#0F172A',

    // Semantic feedback
    success: '#10B981',
    successLight: '#064E3B',
    warning: '#F59E0B',
    warningLight: '#78350F',
    danger: '#EF4444',
    dangerLight: '#7F1D1D',

    shadow: 'rgba(0, 0, 0, 0.55)',
  },
} as const;

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  card: 16,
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

export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  card: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
} as const;

// Cross-platform font family mappings
export const FontFamily = {
  regular: Platform.select({
    web: 'PlusJakartaSans_400Regular, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'PlusJakartaSans_400Regular',
  }),
  medium: Platform.select({
    web: 'PlusJakartaSans_500Medium, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'PlusJakartaSans_500Medium',
  }),
  semiBold: Platform.select({
    web: 'PlusJakartaSans_600SemiBold, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'PlusJakartaSans_600SemiBold',
  }),
  bold: Platform.select({
    web: 'PlusJakartaSans_700Bold, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'PlusJakartaSans_700Bold',
  }),
  extraBold: Platform.select({
    web: 'PlusJakartaSans_800ExtraBold, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'PlusJakartaSans_800ExtraBold',
  }),
};

export const Typography = {
  display: {
    fontSize: 32,
    fontWeight: '800' as const,
    lineHeight: 40,
    fontFamily: FontFamily.extraBold,
  },
  hero: {
    fontSize: 28,
    fontWeight: '800' as const,
    lineHeight: 34,
    fontFamily: FontFamily.extraBold,
  },
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
    fontFamily: FontFamily.bold,
  },
  title1: {
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 28,
    fontFamily: FontFamily.bold,
  },
  title2: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
    fontFamily: FontFamily.bold,
  },
  title3: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
    fontFamily: FontFamily.semiBold,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500' as const,
    lineHeight: 22,
    fontFamily: FontFamily.medium,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
    fontFamily: FontFamily.regular,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500' as const,
    lineHeight: 20,
    fontFamily: FontFamily.medium,
  },
  bodyBold: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
    fontFamily: FontFamily.semiBold,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
    fontFamily: FontFamily.medium,
  },
  tiny: {
    fontSize: 11,
    fontWeight: '600' as const,
    lineHeight: 14,
    fontFamily: FontFamily.semiBold,
  },
} as const;

export const DAY_COLORS: Record<number, string> = {
  1: '#0F766E', // Primary Teal
  2: '#2563EB', // Vibrant Blue
  3: '#7C3AED', // Royal Purple
  4: '#D97706', // Warm Amber
  5: '#E11D48', // Rose Pink
  6: '#059669', // Emerald Green
  7: '#4F46E5', // Indigo
};

export function getDayColor(day: number): string {
  return DAY_COLORS[day] ?? '#0F766E';
}

export type ColorPalette = {
  [K in keyof typeof Colors.light]: string;
};

export function useThemeColors(): ColorPalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? Colors.dark : Colors.light;
}

export const Theme = Colors.light;
