import { Ionicons } from '@expo/vector-icons';
import { Platform, useColorScheme } from 'react-native';

import { Category } from '@/types';

/**
 * Travio Design System Tokens
 * Calm Editorial Travel Studio: Deep Botanical Teal + Warm Amber accents,
 * crisp surface hierarchy, dark-mode parity, and accessible contrast.
 */

export const Colors = {
  light: {
    // Core brand tokens
    primary: '#0D7A72',
    primaryHover: '#0F968C',
    primaryDark: '#0A5C56',
    primaryLight: '#CCFBF1',
    primarysoft: '#EEFBF8',
    primarySoft: '#EEFBF8',
    primarySubtle: '#EEFBF8',

    // Warm highlights
    accent: '#F59E0B',
    accentLight: '#FEF3C7',
    accentDark: '#B45309',

    // Surfaces & Backgrounds
    background: '#F5F7F9',
    backgroundAlt: '#EDF1F5',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    surfaceHover: '#F8FAFC',
    card: '#FFFFFF',

    // Borders
    border: '#E2E8F0',
    borderLight: '#EEF2F6',
    borderFocus: '#0D7A72',

    // Typography
    textPrimary: '#0F172A',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    textInverse: '#FFFFFF',

    // Semantic feedback
    success: '#059669',
    successLight: '#DCFCE7',
    warning: '#D97706',
    warningLight: '#FEF3C7',
    danger: '#DC2626',
    dangerLight: '#FEE2E2',
    info: '#0284C7',
    infoLight: '#E0F2FE',

    shadow: 'rgba(15, 23, 42, 0.08)',
  },
  dark: {
    // Core brand tokens
    primary: '#14B8A6',
    primaryHover: '#2DD4BF',
    primaryDark: '#0F766E',
    primaryLight: '#134E4A',
    primarysoft: '#0B2B2A',
    primarySoft: '#0B2B2A',
    primarySubtle: '#0B2B2A',

    // Warm highlights
    accent: '#FBBF24',
    accentLight: '#451A03',
    accentDark: '#F59E0B',

    // Surfaces & Backgrounds
    background: '#090E1A',
    backgroundAlt: '#111827',
    surface: '#131B2E',
    surfaceAlt: '#1C2740',
    surfaceHover: '#24314F',
    card: '#131B2E',

    // Borders
    border: '#25324C',
    borderLight: '#1C2740',
    borderFocus: '#14B8A6',

    // Typography
    textPrimary: '#F8FAFC',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    textInverse: '#0F172A',

    // Semantic feedback
    success: '#10B981',
    successLight: '#064E3B',
    warning: '#FBBF24',
    warningLight: '#451A03',
    danger: '#F87171',
    dangerLight: '#450A0A',
    info: '#38BDF8',
    infoLight: '#0C4A6E',

    shadow: 'rgba(0, 0, 0, 0.55)',
  },
} as const;

export const Radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  card: 18,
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

export const Layout = {
  maxContentWidth: 760,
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
    shadowRadius: 4,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  card: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  lg: {
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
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
    fontSize: 30,
    fontWeight: '800' as const,
    lineHeight: 38,
    fontFamily: FontFamily.extraBold,
  },
  hero: {
    fontSize: 26,
    fontWeight: '800' as const,
    lineHeight: 32,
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
  1: '#0D7A72', // Deep Teal
  2: '#2563EB', // Royal Blue
  3: '#7C3AED', // Violet
  4: '#D97706', // Warm Amber
  5: '#E11D48', // Rose
  6: '#059669', // Emerald
  7: '#4F46E5', // Indigo
};

export function getDayColor(day: number): string {
  return DAY_COLORS[day] ?? '#0D7A72';
}

export interface CategoryMeta {
  id: Category;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  emoji: string;
  gradient: [string, string];
  tint: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  historical: {
    id: 'historical',
    label: 'Historical',
    icon: 'business-outline',
    emoji: '🏛️',
    gradient: ['#78350F', '#B45309'],
    tint: '#B45309',
  },
  nature: {
    id: 'nature',
    label: 'Nature',
    icon: 'leaf-outline',
    emoji: '🌿',
    gradient: ['#064E3B', '#059669'],
    tint: '#059669',
  },
  religious: {
    id: 'religious',
    label: 'Religious',
    icon: 'sparkles-outline',
    emoji: '🛕',
    gradient: ['#4C1D95', '#7C3AED'],
    tint: '#7C3AED',
  },
  food: {
    id: 'food',
    label: 'Food',
    icon: 'restaurant-outline',
    emoji: '🍛',
    gradient: ['#881337', '#E11D48'],
    tint: '#E11D48',
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    icon: 'bag-handle-outline',
    emoji: '🛍️',
    gradient: ['#701A75', '#C026D3'],
    tint: '#C026D3',
  },
  adventure: {
    id: 'adventure',
    label: 'Adventure',
    icon: 'trail-sign-outline',
    emoji: '🧗',
    gradient: ['#1E3A8A', '#2563EB'],
    tint: '#2563EB',
  },
  museum: {
    id: 'museum',
    label: 'Museum',
    icon: 'color-palette-outline',
    emoji: '🖼️',
    gradient: ['#0C4A6E', '#0284C7'],
    tint: '#0284C7',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORY_META);

export type ColorPalette = {
  [K in keyof typeof Colors.light]: string;
};

export function useThemeColors(): ColorPalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? Colors.dark : Colors.light;
}

export const Theme = Colors.light;
