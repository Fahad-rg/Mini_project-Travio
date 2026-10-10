import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import placesData from '@/data/places.json';
import { triggerHaptic } from '@/lib/haptics';
import { useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place } from '@/types';

const allPlaces = placesData as Place[];
const placesMap = new Map<string, Place>(allPlaces.map((p) => [p.id, p]));

export default function SummaryScreen() {
  const summary = useTripSummary();
  const preferences = useTripStore((state) => state.preferences);
  const stops = useTripStore((state) => state.stops);
  const saveTrip = useTripStore((state) => state.saveTrip);

  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const totalCost = summary.totalCost;
  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);
  const statusColor =
    budgetStatus === 'green'
      ? Colors.light.success
      : budgetStatus === 'amber'
      ? Colors.light.warning
      : Colors.light.danger;

  // Stacked bar percentages
  const entryPercent =
    totalCost > 0 ? Math.round((summary.entryCost / totalCost) * 100) : 0;
  const travelPercent =
    totalCost > 0 ? Math.round((summary.travelCost / totalCost) * 100) : 0;
  const foodPercent =
    totalCost > 0 ? Math.max(0, 100 - entryPercent - travelPercent) : 0;

  // Save Trip Action
  const handleSaveTrip = () => {
    triggerHaptic('success');
    const title = `${preferences.days}-Day ${preferences.city} Tour`;
    const trip = saveTrip(title);
    setSavedNotice(`Saved as "${trip.title}"`);
    setTimeout(() => setSavedNotice(null), 4000);
  };

  // Share as text Action
  const handleShare = async () => {
    triggerHaptic('light');

    let message = `🏛️ ${preferences.days}-Day ${preferences.city} Trip Itinerary\n`;
    message += `💰 Budget: ₹${preferences.budget} | Total Cost: ₹${summary.totalCost} | Remaining: ₹${summary.remainingBudget}\n`;
    message += `📍 Stops: ${summary.placeCount} places | Distance: ${summary.totalKm} km | Time: ${formatDurationMins(summary.totalMins)}\n\n`;

    summary.perDay.forEach((dayPlan) => {
      message += `--- DAY ${dayPlan.day} (${dayPlan.km} km, ${formatDurationMins(dayPlan.visitMins + dayPlan.travelMins)}) ---\n`;
      if (dayPlan.stops.length === 0) {
        message += `  (No stops scheduled)\n`;
      } else {
        dayPlan.stops.forEach((s, idx) => {
          const place = placesMap.get(s.placeId);
          const name = place ? place.name : s.placeId;
          const fee = place ? (place.entryFee === 0 ? 'Free' : `₹${place.entryFee}`) : '';
          message += `  ${idx + 1}. ${s.arrival} - ${s.departure}: ${name} (${fee})\n`;
        });
      }
      message += `\n`;
    });

    if (summary.warnings.length > 0) {
      message += `⚠️ Notices:\n`;
      summary.warnings.forEach((w) => {
        message += `  • ${w.message}\n`;
      });
      message += `\n`;
    }

    message += `Planned with Trip Planner mobile app.`;

    try {
      await Share.share({
        message,
        title: `${preferences.days}-Day ${preferences.city} Trip`,
      });
    } catch {
      // Ignored
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Saved Alert Banner */}
        {savedNotice ? (
          <View style={styles.savedAlert}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.light.success} />
            <Text style={styles.savedAlertText}>{savedNotice}</Text>
          </View>
        ) : null}

        {/* 1. Hero Card: "N-Day <City> Trip" */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View>
              <Text style={styles.heroTitle}>
                {preferences.days}-Day {preferences.city} Trip
              </Text>
              <Text style={styles.heroSubtitle}>
                {preferences.travelMode.toUpperCase()} Mode • {summary.placeCount} Stops Planned
              </Text>
            </View>

            <View
              style={[
                styles.budgetPill,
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
              <Text style={[styles.budgetPillText, { color: statusColor }]}>
                {budgetStatus === 'green'
                  ? 'On Track'
                  : budgetStatus === 'amber'
                  ? 'Tight Budget'
                  : 'Over Budget'}
              </Text>
            </View>
          </View>

          {/* Quick Metrics Grid */}
          <View style={styles.heroMetricsGrid}>
            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricLabel}>Estimated Cost</Text>
              <Text style={styles.heroMetricVal}>₹{summary.totalCost}</Text>
            </View>

            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricLabel}>Remaining Budget</Text>
              <Text style={[styles.heroMetricVal, { color: statusColor }]}>
                ₹{summary.remainingBudget}
              </Text>
            </View>

            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricLabel}>Total Time</Text>
              <Text style={styles.heroMetricVal}>
                {formatDurationMins(summary.totalMins)}
              </Text>
            </View>

            <View style={styles.heroMetricBox}>
              <Text style={styles.heroMetricLabel}>Est. Distance</Text>
              <Text style={styles.heroMetricVal}>{summary.totalKm} km</Text>
            </View>
          </View>
        </View>

        {/* 2. Stacked Bar for Cost Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Cost Breakdown</Text>
          <Text style={styles.cardSubtitle}>
            Entry tickets, transport fare, and daily food expenses:
          </Text>

          {/* Stacked Horizontal Progress Bar */}
          <View style={styles.stackedBar}>
            {entryPercent > 0 ? (
              <View
                style={[
                  styles.stackedSegment,
                  {
                    flex: entryPercent,
                    backgroundColor: Colors.light.primary,
                  },
                ]}
              />
            ) : null}
            {travelPercent > 0 ? (
              <View
                style={[
                  styles.stackedSegment,
                  {
                    flex: travelPercent,
                    backgroundColor: '#0284C7', // Sky Blue
                  },
                ]}
              />
            ) : null}
            {foodPercent > 0 ? (
              <View
                style={[
                  styles.stackedSegment,
                  {
                    flex: foodPercent,
                    backgroundColor: '#F59E0B', // Amber
                  },
                ]}
              />
            ) : null}
          </View>

          {/* Legend Items */}
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendColorBox,
                  { backgroundColor: Colors.light.primary },
                ]}
              />
              <Text style={styles.legendLabel}>Entry Tickets:</Text>
              <Text style={styles.legendAmount}>
                ₹{summary.entryCost} ({entryPercent}%)
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendColorBox, { backgroundColor: '#0284C7' }]}
              />
              <Text style={styles.legendLabel}>Travel Fare:</Text>
              <Text style={styles.legendAmount}>
                ₹{summary.travelCost} ({travelPercent}%)
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendColorBox, { backgroundColor: '#F59E0B' }]}
              />
              <Text style={styles.legendLabel}>Food Allowance:</Text>
              <Text style={styles.legendAmount}>
                ₹{summary.foodCost} ({foodPercent}%)
              </Text>
            </View>
          </View>
        </View>

        {/* 3. Per-Day Timeline of Stops with Times */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily Timelines</Text>
          <Text style={styles.cardSubtitle}>
            Sequential arrival and departure times per stop:
          </Text>

          {summary.perDay.map((dayPlan) => (
            <View key={dayPlan.day} style={styles.dayTimelineContainer}>
              <View style={styles.dayTimelineHeader}>
                <Text style={styles.dayTimelineTitle}>Day {dayPlan.day}</Text>
                <Text style={styles.dayTimelineMeta}>
                  {dayPlan.stops.length} stops • {dayPlan.km} km •{' '}
                  {formatDurationMins(dayPlan.visitMins + dayPlan.travelMins)}
                </Text>
              </View>

              {dayPlan.stops.length === 0 ? (
                <Text style={styles.noStopsDayText}>No stops scheduled</Text>
              ) : (
                <View style={styles.timelineList}>
                  {dayPlan.stops.map((schedStop, idx) => {
                    const place = placesMap.get(schedStop.placeId);
                    const isLast = idx === dayPlan.stops.length - 1;
                    return (
                      <View key={`${schedStop.placeId}-${idx}`} style={styles.timelineItem}>
                        {/* Timeline Node & Vertical Connector */}
                        <View style={styles.timelineNodeCol}>
                          <View style={styles.timelineDot} />
                          {!isLast ? <View style={styles.timelineLine} /> : null}
                        </View>

                        {/* Stop Content */}
                        <View style={styles.timelineContent}>
                          <View style={styles.timelineTimeRow}>
                            <Text style={styles.timelineTimeText}>
                              {schedStop.arrival} – {schedStop.departure}
                            </Text>
                            <Text style={styles.timelineFeeText}>
                              {place?.entryFee === 0 ? 'Free' : `₹${place?.entryFee ?? 0}`}
                            </Text>
                          </View>
                          <Text style={styles.timelinePlaceName}>
                            {place?.name ?? schedStop.placeId}
                          </Text>
                          <Text style={styles.timelinePlaceCat}>
                            {place?.category.toUpperCase()} • {place?.avgVisitMins}m visit
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          ))}
        </View>

        {/* 4. Active Warnings List with Icons */}
        {summary.warnings.length > 0 ? (
          <View style={[styles.card, styles.warningsCard]}>
            <View style={styles.warningsHeader}>
              <Ionicons
                name="alert-circle"
                size={22}
                color={Colors.light.warning}
              />
              <Text style={styles.warningsTitle}>
                Schedule & Budget Notices ({summary.warnings.length})
              </Text>
            </View>

            <View style={styles.warningsList}>
              {summary.warnings.map((w, idx) => {
                const isOverBudget = w.type === 'OVER_BUDGET';
                return (
                  <View key={`${w.type}-${idx}`} style={styles.warningRow}>
                    <Ionicons
                      name={isOverBudget ? 'cash-outline' : 'time-outline'}
                      size={18}
                      color={
                        isOverBudget
                          ? Colors.light.danger
                          : Colors.light.warning
                      }
                    />
                    <Text style={styles.warningMessage}>{w.message}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* 5. Buttons: Save Trip and Share as Text */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSaveTrip}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Save this trip"
          >
            <Ionicons name="bookmark" size={18} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Save Trip</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleShare}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Share itinerary as text"
          >
            <Ionicons name="share-social" size={18} color={Colors.light.primaryDark} />
            <Text style={styles.shareBtnText}>Share Text</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  savedAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.successLight,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.success,
  },
  savedAlertText: {
    ...Typography.bodyBold,
    color: Colors.light.success,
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
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroTitle: {
    ...Typography.hero,
    color: Colors.light.text,
  },
  heroSubtitle: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  budgetPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  budgetPillText: {
    ...Typography.tiny,
    fontWeight: '700',
  },
  heroMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  heroMetricBox: {
    width: '48%',
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 3,
  },
  heroMetricLabel: {
    ...Typography.tiny,
    color: Colors.light.textSecondary,
    textTransform: 'uppercase',
  },
  heroMetricVal: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.sm,
  },
  cardTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  cardSubtitle: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.xs,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: Colors.light.backgroundAlt,
    marginVertical: Spacing.xs,
  },
  stackedSegment: {
    height: '100%',
  },
  legendContainer: {
    gap: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  legendColorBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  legendLabel: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  legendAmount: {
    ...Typography.bodyBold,
    color: Colors.light.text,
    marginLeft: 'auto',
  },
  dayTimelineContainer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  dayTimelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  dayTimelineTitle: {
    ...Typography.title3,
    color: Colors.light.primaryDark,
  },
  dayTimelineMeta: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  noStopsDayText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    fontStyle: 'italic',
    paddingVertical: Spacing.xs,
  },
  timelineList: {
    paddingLeft: Spacing.xs,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  timelineNodeCol: {
    alignItems: 'center',
    width: 16,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 40,
    backgroundColor: Colors.light.border,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing.md,
    gap: 2,
  },
  timelineTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineTimeText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  timelineFeeText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  timelinePlaceName: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  timelinePlaceCat: {
    ...Typography.tiny,
    color: Colors.light.textMuted,
  },
  warningsCard: {
    backgroundColor: '#FFFBEB',
    borderColor: Colors.light.warning,
  },
  warningsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  warningsTitle: {
    ...Typography.title3,
    color: '#92400E',
  },
  warningsList: {
    gap: Spacing.xs,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  warningMessage: {
    ...Typography.body,
    color: '#78350F',
    flex: 1,
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.card,
    height: 52, // Large touch target
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  saveBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.primarySubtle,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
    borderRadius: Radius.card,
    height: 52, // Large touch target
  },
  shareBtnText: {
    ...Typography.bodyBold,
    color: Colors.light.primaryDark,
  },
});
