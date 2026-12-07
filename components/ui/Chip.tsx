import React from 'react';
import {
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  count?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'sm' | 'md';
  accessibilityLabel?: string;
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  count,
  style,
  textStyle,
  size = 'md',
  accessibilityLabel,
}: ChipProps) {
  const colors = useThemeColors();

  const isSmall = size === 'sm';
  const minHeight = isSmall ? 36 : 42;

  let renderedIcon: React.ReactNode = null;
  if (icon) {
    if (React.isValidElement(icon)) {
      renderedIcon = icon;
    } else {
      renderedIcon = (
        <Text style={{ color: selected ? '#FFFFFF' : colors.textPrimary }}>
          {String(icon)}
        </Text>
      );
    }
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        {
          minHeight,
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          paddingHorizontal: isSmall ? Spacing.md : Spacing.md + 2,
          paddingVertical: isSmall ? 6 : 9,
        },
        selected ? Shadows.sm : null,
        style,
      ]}
    >
      {renderedIcon ? <View style={styles.icon}>{renderedIcon}</View> : null}
      <Text
        style={[
          styles.label,
          {
            color: selected ? '#FFFFFF' : colors.textPrimary,
            fontSize: isSmall ? Typography.caption.fontSize : Typography.bodyMedium.fontSize,
            fontFamily: selected ? FontFamily.bold : FontFamily.medium,
          },
          textStyle,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {typeof count === 'number' ? (
        <View
          style={[
            styles.countBadge,
            {
              backgroundColor: selected ? 'rgba(255,255,255,0.22)' : colors.surfaceAlt,
            },
          ]}
        >
          <Text
            style={[
              styles.countText,
              { color: selected ? '#FFFFFF' : colors.textSecondary },
            ]}
          >
            {count}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  icon: {
    marginRight: 6,
  },
  label: {
    fontWeight: '500',
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.full,
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
