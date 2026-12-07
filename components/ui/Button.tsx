import { Ionicons } from '@expo/vector-icons';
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

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title?: string;
  label?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode | keyof typeof Ionicons.glyphMap;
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
  label,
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
  const displayTitle = title ?? label ?? '';

  let containerBg = colors.primary;
  let textColor = '#FFFFFF';
  let borderColor = 'transparent';
  let borderWidth = 0;

  if (variant === 'secondary' || variant === 'outline') {
    containerBg = colors.surface;
    textColor = colors.textPrimary;
    borderColor = colors.border;
    borderWidth = 1.25;
  } else if (variant === 'soft') {
    containerBg = colors.primarysoft;
    textColor = colors.primary;
    borderColor = colors.primaryLight;
    borderWidth = 1;
  } else if (variant === 'ghost') {
    containerBg = 'transparent';
    textColor = colors.primary;
  } else if (variant === 'danger') {
    containerBg = colors.danger;
    textColor = '#FFFFFF';
  }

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

  let renderedIcon: React.ReactNode = null;
  if (icon) {
    if (React.isValidElement(icon)) {
      renderedIcon = icon;
    } else if (typeof icon === 'string') {
      const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;
      if (icon in Ionicons.glyphMap) {
        renderedIcon = (
          <Ionicons
            name={icon as keyof typeof Ionicons.glyphMap}
            size={iconSize}
            color={textColor}
          />
        );
      } else {
        renderedIcon = <Text style={{ color: textColor, fontSize: iconSize }}>{icon}</Text>;
      }
    } else {
      renderedIcon = <Text style={{ color: textColor }}>{String(icon)}</Text>;
    }
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || displayTitle}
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
          {renderedIcon && iconPosition === 'left' ? (
            <View style={styles.iconLeft}>{renderedIcon}</View>
          ) : null}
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
            numberOfLines={1}
          >
            {displayTitle}
          </Text>
          {renderedIcon && iconPosition === 'right' ? (
            <View style={styles.iconRight}>{renderedIcon}</View>
          ) : null}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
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
