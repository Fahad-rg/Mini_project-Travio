import React from 'react';
import {
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { FontFamily, Radius, Spacing, Typography, useThemeColors } from '@/constants/theme';

export type BadgeVariant =
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'outline';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'sm' | 'md';
}

export function Badge({
  label,
  variant = 'primary',
  icon,
  style,
  textStyle,
  size = 'md',
}: BadgeProps) {
  const colors = useThemeColors();

  let bg = colors.primarysoft;
  let text = colors.primary;
  let border = 'transparent';

  switch (variant) {
    case 'accent':
      bg = colors.accentLight;
      text = colors.accentDark;
      break;
    case 'success':
      bg = colors.successLight;
      text = colors.success;
      break;
    case 'warning':
      bg = colors.warningLight;
      text = colors.warning;
      break;
    case 'danger':
      bg = colors.dangerLight;
      text = colors.danger;
      break;
    case 'neutral':
      bg = colors.surfaceAlt;
      text = colors.textSecondary;
      break;
    case 'outline':
      bg = 'transparent';
      text = colors.textSecondary;
      border = colors.border;
      break;
    case 'primary':
    default:
      bg = colors.primarysoft;
      text = colors.primary;
      break;
  }

  const isSmall = size === 'sm';

  let renderedIcon: React.ReactNode = null;
  if (icon) {
    if (React.isValidElement(icon)) {
      renderedIcon = icon;
    } else {
      renderedIcon = <Text style={{ color: text }}>{String(icon)}</Text>;
    }
  }

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: border !== 'transparent' ? 1 : 0,
          paddingHorizontal: isSmall ? 6 : 10,
          paddingVertical: isSmall ? 2 : 4,
        },
        style,
      ]}
    >
      {renderedIcon ? <View style={styles.icon}>{renderedIcon}</View> : null}
      <Text
        style={[
          styles.text,
          {
            color: text,
            fontSize: isSmall ? Typography.tiny.fontSize : Typography.caption.fontSize,
            fontFamily: FontFamily.semiBold,
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontWeight: '600',
  },
});
