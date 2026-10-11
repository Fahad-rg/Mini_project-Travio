import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

import { FontFamily, Spacing, Typography, useThemeColors } from '@/constants/theme';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actionText?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export function SectionHeader({
  title,
  subtitle,
  icon,
  actionText,
  onActionPress,
  style,
}: SectionHeaderProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, style]}>
      <View style={styles.titleRow}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <View style={styles.textCol}>
          <Text
            style={[
              Typography.title2,
              { color: colors.textPrimary, fontFamily: FontFamily.bold },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                Typography.caption,
                { color: colors.textSecondary, fontFamily: FontFamily.regular, marginTop: 2 },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {actionText && onActionPress ? (
          <TouchableOpacity
            onPress={onActionPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={actionText}
            style={styles.actionBtn}
          >
            <Text
              style={[
                Typography.caption,
                { color: colors.primary, fontFamily: FontFamily.bold },
              ]}
            >
              {actionText}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  icon: {
    marginRight: Spacing.sm,
  },
  textCol: {
    flex: 1,
  },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    minHeight: 44,
    justifyContent: 'center',
  },
});
