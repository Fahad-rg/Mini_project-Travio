import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';

import { Radius, Shadows, useThemeColors } from '@/constants/theme';

export interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'filled' | 'tinted' | 'outline' | 'ghost';
  size?: number; // visual size, touch target will always be at least 44
  rounded?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'tinted',
  size = 40,
  rounded = true,
  disabled = false,
  style,
}: IconButtonProps) {
  const colors = useThemeColors();

  let bg = colors.surfaceAlt;
  let border = 'transparent';

  if (variant === 'filled') {
    bg = colors.primary;
  } else if (variant === 'outline') {
    bg = colors.surface;
    border = colors.border;
  } else if (variant === 'ghost') {
    bg = 'transparent';
  } else if (variant === 'tinted') {
    bg = colors.surfaceAlt;
  }

  const borderRadius = rounded ? Radius.full : Radius.md;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.touchable,
        {
          width: Math.max(44, size),
          height: Math.max(44, size),
          borderRadius,
          backgroundColor: bg,
          borderColor: border,
          borderWidth: border !== 'transparent' ? 1 : 0,
          opacity: disabled ? 0.5 : 1,
        },
        variant === 'filled' ? Shadows.sm : null,
        style,
      ]}
    >
      {icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touchable: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
