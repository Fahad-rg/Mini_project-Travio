import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

import { Radius, Shadows, Spacing, useThemeColors } from '@/constants/theme';

export interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  variant?: 'elevated' | 'outlined' | 'flat';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  activeOpacity?: number;
  accessibilityLabel?: string;
}

export function Card({
  children,
  style,
  onPress,
  variant = 'elevated',
  padding = 'lg',
  activeOpacity = 0.85,
  accessibilityLabel,
}: CardProps) {
  const colors = useThemeColors();

  let paddingValue: number = Spacing.lg;
  if (padding === 'none') paddingValue = 0;
  else if (padding === 'sm') paddingValue = Spacing.sm;
  else if (padding === 'md') paddingValue = Spacing.md;

  const cardStyle: ViewStyle[] = [
    styles.card,
    {
      backgroundColor: variant === 'flat' ? colors.surfaceAlt : colors.surface,
      borderColor: colors.border,
      borderWidth: variant === 'flat' ? 0 : 1,
      padding: paddingValue,
    },
    variant === 'elevated' ? (Shadows.card as ViewStyle) : {},
    style || {},
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={activeOpacity}
        style={cardStyle}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
});
