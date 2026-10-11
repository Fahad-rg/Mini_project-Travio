import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus, getCurrencySymbol } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';

export function SummaryBar() {
  const router = useRouter();
  const colors = useThemeColors();
  const summary = useTripSummary();
  const preferences = useTripStore((state) => state.preferences);

  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);

  let statusColor = colors.success;
  let statusBg = colors.successLight;
  let statusText = 'On Track';

  if (budgetStatus === 'amber') {
    statusColor = colors.warning;
    statusBg = colors.warningLight;
    statusText = 'Tight';
  } else if (budgetStatus === 'red') {
    statusColor = colors.danger;
    statusBg = colors.dangerLight;
    statusText = 'Over Budget';
  }

  // Budget spent ratio
  const spentRatio = preferences.budget > 0 ? summary.totalCost / preferences.budget : 0;
  const currencySymbol = getCurrencySymbol(preferences.currency);

  const handlePress = () => {
    router.push('/(tabs)/summary');
  };

  return (
    <TouchableOpacity
      style={[
        styles.floatingContainer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        Shadows.lg,
      ]}
      onPress={handlePress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={`Trip Summary: ${summary.placeCount} places, Total cost ${currencySymbol}${summary.totalCost}, Remaining budget ${currencySymbol}${summary.remainingBudget}. Tap to view summary.`}
    >
      {/* Top Stats Line */}
      <View style={styles.topRow}>
        <View style={styles.statsGroup}>
          <View style={[styles.stopsPill, { backgroundColor: colors.primarysoft }]}>
            <Ionicons name="location" size={12} color={colors.primary} />
            <Text style={[styles.stopsCountText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
              {summary.placeCount} Stops
            </Text>
          </View>
          <Text style={[styles.dotSeparator, { color: colors.textMuted }]}>•</Text>
          <Text style={[styles.statDetail, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>
            {formatDurationMins(summary.totalMins)}
          </Text>
          <Text style={[styles.dotSeparator, { color: colors.textMuted }]}>•</Text>
          <Text style={[styles.statDetail, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>
            {summary.totalKm} km
          </Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusBadgeText, { color: statusColor, fontFamily: FontFamily.bold }]}>
            {statusText}
          </Text>
        </View>
      </View>

      {/* Progress Bar of Budget Utilization */}
      <View style={styles.progressRow}>
        <ProgressBar
          progress={spentRatio}
          color={statusColor}
          trackColor={colors.surfaceAlt}
          height={6}
        />
      </View>

      {/* Bottom Financial Metric Line */}
      <View style={styles.bottomRow}>
        <View style={styles.costItem}>
          <Text style={[Typography.tiny, { color: colors.textMuted, fontFamily: FontFamily.bold }]}>
            TOTAL COST
          </Text>
          <Text style={[Typography.title3, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
            {currencySymbol}{summary.totalCost}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.costItem}>
          <Text style={[Typography.tiny, { color: colors.textMuted, fontFamily: FontFamily.bold }]}>
            REMAINING
          </Text>
          <Text style={[Typography.title3, { color: statusColor, fontFamily: FontFamily.bold }]}>
            {currencySymbol}{summary.remainingBudget}
          </Text>
        </View>

        <View style={styles.viewAction}>
          <Text style={[Typography.caption, { color: colors.primary, fontFamily: FontFamily.bold }]}>
            View Trip
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1.5,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stopsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  stopsCountText: {
    fontSize: 12,
  },
  dotSeparator: {
    fontSize: 12,
  },
  statDetail: {
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 11,
  },
  progressRow: {
    marginVertical: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  costItem: {
    gap: 2,
  },
  divider: {
    width: 1,
    height: 24,
  },
  viewAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
