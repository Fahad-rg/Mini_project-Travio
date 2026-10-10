import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';

export function SummaryBar() {
  const router = useRouter();
  const summary = useTripSummary();
  const preferences = useTripStore((state) => state.preferences);

  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);

  const statusColors = {
    green: {
      badgeBg: Colors.light.successLight,
      badgeText: Colors.light.success,
      label: 'On Track',
    },
    amber: {
      badgeBg: Colors.light.warningLight,
      badgeText: Colors.light.warning,
      label: 'Tight',
    },
    red: {
      badgeBg: Colors.light.dangerLight,
      badgeText: Colors.light.danger,
      label: 'Over Budget',
    },
  }[budgetStatus];

  const handlePress = () => {
    router.push('/(tabs)/summary');
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={`Trip Summary: ${summary.placeCount} places, Total cost ₹${summary.totalCost}, Remaining budget ₹${summary.remainingBudget}. Tap to view detailed summary.`}
    >
      <View style={styles.topRow}>
        <View style={styles.statsGroup}>
          <Text style={styles.countText}>{summary.placeCount} Stops</Text>
          <Text style={styles.dotSeparator}>•</Text>
          <Text style={styles.statDetail}>
            {formatDurationMins(summary.totalMins)}
          </Text>
          <Text style={styles.dotSeparator}>•</Text>
          <Text style={styles.statDetail}>{summary.totalKm} km</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusColors.badgeBg },
          ]}
        >
          <Text
            style={[
              styles.statusBadgeText,
              { color: statusColors.badgeText },
            ]}
          >
            {statusColors.label}
          </Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.costItem}>
          <Text style={styles.costLabel}>Total Cost</Text>
          <Text style={styles.costValue}>₹{summary.totalCost}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.costItem}>
          <Text style={styles.costLabel}>Remaining Budget</Text>
          <Text
            style={[
              styles.costValue,
              { color: statusColors.badgeText },
            ]}
          >
            ₹{summary.remainingBudget}
          </Text>
        </View>

        <View style={styles.viewAction}>
          <Text style={styles.viewActionText}>Details</Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={Colors.light.primary}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    gap: Spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  countText: {
    ...Typography.bodyBold,
    color: Colors.light.primary,
  },
  dotSeparator: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  statDetail: {
    ...Typography.bodyMedium,
    color: Colors.light.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  statusBadgeText: {
    ...Typography.tiny,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  costItem: {
    gap: 2,
  },
  costLabel: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  costValue: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.light.border,
    marginHorizontal: Spacing.xs,
  },
  viewAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: Spacing.xs,
  },
  viewActionText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.primary,
  },
});
