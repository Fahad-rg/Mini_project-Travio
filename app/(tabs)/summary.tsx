import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';

export default function SummaryScreen() {
  const summary = useTripSummary();
  const preferences = useTripStore((state) => state.preferences);

  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);
  const statusColor =
    budgetStatus === 'green'
      ? Colors.light.success
      : budgetStatus === 'amber'
      ? Colors.light.warning
      : Colors.light.danger;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBox}>
          <Text style={styles.title}>Trip Cost & Time Summary</Text>
          <Text style={styles.subtitle}>
            Live metrics calculated for {preferences.city} ({preferences.days}{' '}
            {preferences.days === 1 ? 'day' : 'days'})
          </Text>
        </View>

        {/* Budget Status Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View>
              <Text style={styles.heroLabel}>Remaining Budget</Text>
              <Text style={[styles.heroValue, { color: statusColor }]}>
                ₹{summary.remainingBudget}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    budgetStatus === 'green'
                      ? Colors.light.successLight
                      : budgetStatus === 'amber'
                      ? Colors.light.warningLight
                      : Colors.light.dangerLight,
                },
              ]}
            >
              <Text style={[styles.statusText, { color: statusColor }]}>
                {budgetStatus === 'green'
                  ? 'Within Budget'
                  : budgetStatus === 'amber'
                  ? 'Budget Warning'
                  : 'Over Budget'}
              </Text>
            </View>
          </View>

          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.min(
                    100,
                    Math.max(0, (summary.totalCost / (preferences.budget || 1)) * 100)
                  )}%`,
                  backgroundColor: statusColor,
                },
              ]}
            />
          </View>

          <View style={styles.budgetFooter}>
            <Text style={styles.budgetFooterText}>
              Spent: ₹{summary.totalCost}
            </Text>
            <Text style={styles.budgetFooterText}>
              Budget: ₹{preferences.budget}
            </Text>
          </View>
        </View>

        {/* Cost Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Cost Breakdown</Text>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Entry Tickets</Text>
            <Text style={styles.breakdownValue}>₹{summary.entryCost}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>
              Travel Fare ({preferences.travelMode.toUpperCase()})
            </Text>
            <Text style={styles.breakdownValue}>₹{summary.travelCost}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Food Allowance</Text>
            <Text style={styles.breakdownValue}>₹{summary.foodCost}</Text>
          </View>
          <View style={[styles.breakdownRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Estimated Cost</Text>
            <Text style={styles.totalValue}>₹{summary.totalCost}</Text>
          </View>
        </View>

        {/* Time & Distance Metrics */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Time & Travel Metrics</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Ionicons
                name="time-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.metricTitle}>Total Time</Text>
              <Text style={styles.metricVal}>
                {formatDurationMins(summary.totalMins)}
              </Text>
            </View>

            <View style={styles.metricItem}>
              <Ionicons
                name="eye-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.metricTitle}>Visiting Time</Text>
              <Text style={styles.metricVal}>
                {formatDurationMins(summary.visitMins)}
              </Text>
            </View>

            <View style={styles.metricItem}>
              <Ionicons
                name="car-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.metricTitle}>Travel Time</Text>
              <Text style={styles.metricVal}>
                {formatDurationMins(summary.travelMins)}
              </Text>
            </View>

            <View style={styles.metricItem}>
              <Ionicons
                name="navigate-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.metricTitle}>Total Distance</Text>
              <Text style={styles.metricVal}>{summary.totalKm} km</Text>
            </View>
          </View>
        </View>

        {/* Active Warnings Card */}
        {summary.warnings.length > 0 ? (
          <View style={[styles.card, styles.warningCard]}>
            <Text style={styles.warningCardTitle}>
              Active Schedule & Budget Notices ({summary.warnings.length})
            </Text>
            {summary.warnings.map((w, idx) => (
              <View key={`${w.type}-${idx}`} style={styles.warningItem}>
                <Ionicons
                  name="alert-circle"
                  size={18}
                  color={
                    w.type === 'OVER_BUDGET'
                      ? Colors.light.danger
                      : Colors.light.warning
                  }
                />
                <Text style={styles.warningItemText}>{w.message}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  headerBox: {
    gap: 4,
  },
  title: {
    ...Typography.title1,
    color: Colors.light.text,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  heroCard: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    gap: Spacing.md,
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  heroValue: {
    ...Typography.hero,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusText: {
    ...Typography.caption,
    fontWeight: '700',
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.backgroundAlt,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  budgetFooterText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.md,
  },
  cardTitle: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  breakdownLabel: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  breakdownValue: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: Spacing.md,
    marginTop: Spacing.xs,
  },
  totalLabel: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  totalValue: {
    ...Typography.title3,
    color: Colors.light.primary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  metricItem: {
    width: '47%',
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
  },
  metricTitle: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  metricVal: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  warningCard: {
    borderColor: Colors.light.warning,
    backgroundColor: '#FFFBEB',
  },
  warningCardTitle: {
    ...Typography.title3,
    color: '#92400E',
  },
  warningItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  warningItemText: {
    ...Typography.body,
    color: '#78350F',
    flex: 1,
    lineHeight: 18,
  },
});
