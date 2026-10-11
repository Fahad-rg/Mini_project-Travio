import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  FontFamily,
  Radius,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { Warning } from '@/types';

interface WarningBannerProps {
  warnings: Warning[];
}

export function WarningBanner({ warnings }: WarningBannerProps) {
  const colors = useThemeColors();
  const [expanded, setExpanded] = useState(false);

  if (!warnings || warnings.length === 0) {
    return null;
  }

  const hasOverBudget = warnings.some((w) => w.type === 'OVER_BUDGET');
  const bannerBg = hasOverBudget ? colors.dangerLight : colors.warningLight;
  const bannerBorder = hasOverBudget ? colors.danger : colors.warning;
  const iconColor = hasOverBudget ? colors.danger : colors.warning;
  const titleColor = hasOverBudget ? colors.danger : colors.warning;

  const previewWarning = warnings[0];

  return (
    <View style={[styles.container, { backgroundColor: bannerBg, borderColor: bannerBorder }]}>
      <TouchableOpacity
        style={styles.headerRow}
        onPress={() => setExpanded((prev) => !prev)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Warnings: ${warnings.length} active notices. Tap to ${expanded ? 'collapse' : 'expand'}.`}
      >
        <Ionicons name="alert-circle" size={20} color={iconColor} />
        <View style={styles.headerInfo}>
          <Text style={[styles.headerTitle, { color: titleColor, fontFamily: FontFamily.bold }]}>
            {warnings.length} Schedule & Budget {warnings.length === 1 ? 'Notice' : 'Notices'}
          </Text>
          {!expanded && previewWarning ? (
            <Text style={[styles.previewText, { color: titleColor, fontFamily: FontFamily.regular }]} numberOfLines={1}>
              {previewWarning.message}
            </Text>
          ) : null}
        </View>

        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={iconColor}
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.expandedList}>
          {warnings.map((w, idx) => {
            const isDanger = w.type === 'OVER_BUDGET';
            return (
              <View key={`${w.type}-${idx}`} style={styles.warningItem}>
                <Ionicons
                  name={isDanger ? 'wallet-outline' : 'time-outline'}
                  size={15}
                  color={isDanger ? colors.danger : colors.warning}
                />
                <Text style={[styles.warningText, { color: titleColor, fontFamily: FontFamily.medium }]}>
                  {w.message}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    ...Typography.bodyBold,
  },
  previewText: {
    ...Typography.caption,
  },
  expandedList: {
    gap: 6,
    paddingTop: Spacing.xs,
  },
  warningItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  warningText: {
    ...Typography.caption,
    flex: 1,
    lineHeight: 18,
  },
});
