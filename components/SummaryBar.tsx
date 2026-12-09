import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { GestureResponderEvent, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  FontFamily,
  Layout,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';

export function SummaryBar() {
  const router = useRouter();
  const pathname = usePathname();
  const colors = useThemeColors();
  const summary = useTripSummary();
  const preferences = useTripStore((state) => state.preferences);

  const nextRoute: '/(tabs)/itinerary' | '/(tabs)/map' | '/(tabs)/summary' =
    pathname.includes('discover')
      ? '/(tabs)/itinerary'
      : pathname.includes('itinerary')
      ? '/(tabs)/map'
      : '/(tabs)/summary';

  const handleNextPress = (e: GestureResponderEvent) => {
    e.stopPropagation();
    router.push(nextRoute);
  };

  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);

  let statusColor = colors.success;
  let statusBg = colors.successLight;

  if (budgetStatus === 'amber') {
    statusColor = colors.warning;
    statusBg = colors.warningLight;
  } else if (budgetStatus === 'red') {
    statusColor = colors.danger;
    statusBg = colors.dangerLight;
  }

  const spentRatio = preferences.budget > 0 ? summary.totalCost / preferences.budget : 0;
  const isOver = summary.remainingBudget < 0;

  return (
    <View style={styles.outerWrap} pointerEvents="box-none">
      <TouchableOpacity
        style={[
          styles.floatingContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
          Shadows.lg,
        ]}
        onPress={() => router.push('/(tabs)/summary')}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel={`Trip Summary: ${summary.placeCount} places, Total cost ${formatINR(summary.totalCost)}, Remaining budget ${formatINR(summary.remainingBudget)}. Tap to view summary.`}
      >
        <ProgressBar
          progress={spentRatio}
          color={statusColor}
          trackColor={colors.surfaceAlt}
          height={4}
        />

        <View style={styles.mainRow}>
          <View style={styles.leftCol}>
            <View style={styles.topStatsRow}>
              <View style={[styles.stopsPill, { backgroundColor: colors.primarysoft }]}>
                <Ionicons name="location" size={11} color={colors.primary} />
                <Text style={[styles.stopsCountText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                  {summary.placeCount} {summary.placeCount === 1 ? 'stop' : 'stops'}
                </Text>
              </View>
              <Text style={[styles.metaText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>
                {formatDurationMins(summary.totalMins)} · {summary.totalKm} km
              </Text>
            </View>

            <View style={styles.costRow}>
              <Text style={[styles.spentAmount, { color: colors.textPrimary, fontFamily: FontFamily.extraBold }]}>
                {formatINR(summary.totalCost)}
              </Text>
              <Text style={[styles.budgetOf, { color: colors.textMuted, fontFamily: FontFamily.medium }]}>
                / {formatINR(preferences.budget)}
              </Text>
            </View>
          </View>

          <View style={styles.rightCol}>
            <View style={[styles.remainingBadge, { backgroundColor: statusBg }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.remainingText, { color: statusColor, fontFamily: FontFamily.bold }]}>
                {isOver
                  ? `${formatINR(Math.abs(summary.remainingBudget))} over`
                  : `${formatINR(summary.remainingBudget)} left`}
              </Text>
            </View>
            <View style={styles.nextActionRow}>
              <TouchableOpacity
                style={[styles.nextBtn, { backgroundColor: colors.primary }]}
                onPress={handleNextPress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Go to next page"
              >
                <Text style={[styles.nextBtnText, { fontFamily: FontFamily.bold }]}>
                  Next
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chevronCircle, { backgroundColor: colors.surfaceAlt }]}
                onPress={handleNextPress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Go to next page"
              >
                <Ionicons name="chevron-forward" size={15} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  floatingContainer: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  leftCol: {
    flex: 1,
    gap: 3,
  },
  topStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stopsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  stopsCountText: {
    fontSize: 11,
  },
  metaText: {
    fontSize: 11,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  spentAmount: {
    ...Typography.title3,
  },
  budgetOf: {
    fontSize: 12,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  nextActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  nextBtnText: {
    fontSize: 11,
    color: '#FFFFFF',
  },
  remainingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  remainingText: {
    fontSize: 12,
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
