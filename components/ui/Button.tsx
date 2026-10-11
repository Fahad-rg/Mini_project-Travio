import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const colors = useThemeColors();

  // Variant styling
  let containerBg = colors.primary;
  let textColor = '#FFFFFF';
  let borderColor = 'transparent';
  let borderWidth = 0;

  if (variant === 'secondary') {
    containerBg = colors.surface;
    textColor = colors.primary;
    borderColor = colors.border;
    borderWidth = 1.5;
  } else if (variant === 'ghost') {
    containerBg = 'transparent';
    textColor = colors.primary;
  } else if (variant === 'danger') {
    containerBg = colors.danger;
    textColor = '#FFFFFF';
  }

  // Size styling
  let minHeight = 48;
  let paddingHorizontal: number = Spacing.lg;
  let fontSize: number = Typography.bodyBold.fontSize;

  if (size === 'sm') {
    minHeight = 40;
    paddingHorizontal = Spacing.md;
    fontSize = Typography.caption.fontSize;
  } else if (size === 'lg') {
    minHeight = 54;
    paddingHorizontal = Spacing.xl;
    fontSize = Typography.title3.fontSize;
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading }}
      style={[
        styles.base,
        {
          backgroundColor: containerBg,
          borderColor,
          borderWidth,
          minHeight,
          paddingHorizontal,
          opacity: disabled ? 0.5 : 1,
        },
        variant === 'primary' && !disabled ? Shadows.sm : undefined,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={styles.content}>
          {icon && iconPosition === 'left' ? <View style={styles.iconLeft}>{icon}</View> : null}
          <Text
            style={[
              styles.text,
              {
                color: textColor,
                fontSize,
                fontFamily: FontFamily.bold,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' ? <View style={styles.iconRight}>{icon}</View> : null}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.card,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    marginRight: Spacing.sm,
  },
  iconRight: {
    marginLeft: Spacing.sm,
  },
  text: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
