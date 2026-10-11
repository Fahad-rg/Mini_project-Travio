import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus, getCurrencySymbol } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place } from '@/types';

export default function SummaryScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const summary = useTripSummary();
  const preferences = useTripStore((state) => state.preferences);
  const stops = useTripStore((state) => state.stops);
  const saveTrip = useTripStore((state) => state.saveTrip);
  const clearTrip = useTripStore((state) => state.clearTrip);
  const currentPlaces = useCurrentPlaces();

  const placesMap = React.useMemo(
    () => new Map<string, Place>(currentPlaces.map((p) => [p.id, p])),
    [currentPlaces]
  );
  const currencySymbol = getCurrencySymbol(preferences.currency);

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [showNewTripConfirm, setShowNewTripConfirm] = useState(false);

  const totalCost = summary.totalCost;
  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);
  const statusColor =
    budgetStatus === 'green'
      ? colors.success
      : budgetStatus === 'amber'
      ? colors.warning
      : colors.danger;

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

  // Start a new trip Action
  const handleStartNewTrip = () => {
    triggerHaptic('selection');
    if (stops.length > 0) {
      setShowNewTripConfirm(true);
    } else {
      router.push('/preferences');
    }
  };

  const handleConfirmNewTrip = () => {
    setShowNewTripConfirm(false);
    triggerHaptic('medium');
    clearTrip();
    router.push('/preferences');
  };

  // Share as text Action
  const handleShare = async () => {
    triggerHaptic('light');

    let message = `🏛️ ${preferences.days}-Day ${preferences.city} Trip Itinerary\n`;
    message += `💰 Budget: ${currencySymbol}${preferences.budget} | Total Cost: ${currencySymbol}${summary.totalCost} | Remaining: ${currencySymbol}${summary.remainingBudget}\n`;
    message += `📍 Stops: ${summary.placeCount} places | Distance: ${summary.totalKm} km | Time: ${formatDurationMins(summary.totalMins)}\n\n`;

    summary.perDay.forEach((dayPlan) => {
      message += `--- DAY ${dayPlan.day} (${dayPlan.km} km, ${formatDurationMins(dayPlan.visitMins + dayPlan.travelMins)}) ---\n`;
      if (dayPlan.stops.length === 0) {
        message += `  (No stops scheduled)\n`;
      } else {
        dayPlan.stops.forEach((s, idx) => {
          const place = placesMap.get(s.placeId);
          const name = place ? place.name : s.placeId;
          const fee = place ? (place.entryFee === 0 ? 'Free' : `${currencySymbol}${place.entryFee}`) : '';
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

    message += `Planned with Travio`;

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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Saved Alert Banner */}
        {savedNotice ? (
          <View
            style={[
              styles.savedAlert,
              {
                backgroundColor: colors.successLight,
                borderColor: colors.success,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={[styles.savedAlertText, { color: colors.success }]}>
              {savedNotice}
            </Text>
          </View>
        ) : null}

        {/* 1. Polarsteps-Style Gradient Hero Card */}
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, Shadows.lg]}
        >
          <View style={styles.heroHeader}>
            <View style={styles.heroTitleGroup}>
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
                      ? 'rgba(255, 255, 255, 0.22)'
                      : budgetStatus === 'amber'
                      ? 'rgba(245, 158, 11, 0.35)'
                      : 'rgba(239, 68, 68, 0.35)',
                },
              ]}
            >
              <Text style={styles.budgetPillText}>
                {budgetStatus === 'green'
                  ? 'On Track'
                  : budgetStatus === 'amber'
                  ? 'Tight Budget'
                  : 'Over Budget'}
              </Text>
            </View>
          </View>

          {/* 2x2 Stats Grid with Icons & Big Numbers */}
          <View style={styles.heroMetricsGrid}>
            <View style={styles.heroMetricBox}>
              <View style={styles.metricIconPill}>
                <Ionicons name="wallet-outline" size={16} color="#FFFFFF" />
                <Text style={styles.heroMetricLabel}>Estimated Cost</Text>
              </View>
              <Text style={styles.heroMetricVal}>{currencySymbol}{summary.totalCost.toLocaleString()}</Text>
            </View>

            <View style={styles.heroMetricBox}>
              <View style={styles.metricIconPill}>
                <Ionicons name="cash-outline" size={16} color="#FFFFFF" />
                <Text style={styles.heroMetricLabel}>Remaining</Text>
              </View>
              <Text
                style={[
                  styles.heroMetricVal,
                  budgetStatus === 'red' && { color: '#FCA5A5' },
                ]}
              >
                {currencySymbol}{summary.remainingBudget.toLocaleString()}
              </Text>
            </View>

            <View style={styles.heroMetricBox}>
              <View style={styles.metricIconPill}>
                <Ionicons name="time-outline" size={16} color="#FFFFFF" />
                <Text style={styles.heroMetricLabel}>Total Time</Text>
              </View>
              <Text style={styles.heroMetricVal}>
                {formatDurationMins(summary.totalMins)}
              </Text>
            </View>

            <View style={styles.heroMetricBox}>
              <View style={styles.metricIconPill}>
                <Ionicons name="navigate-outline" size={16} color="#FFFFFF" />
                <Text style={styles.heroMetricLabel}>Distance</Text>
              </View>
              <Text style={styles.heroMetricVal}>{summary.totalKm} km</Text>
            </View>
          </View>
        </LinearGradient>

        {/* 2. Stacked Bar for Cost Breakdown */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Cost Breakdown
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            Live allocation of entry tickets, transport fare, and daily food expenses:
          </Text>

          {/* Stacked Horizontal Progress Bar */}
          <View style={[styles.stackedBar, { backgroundColor: colors.surfaceAlt }]}>
            {entryPercent > 0 ? (
              <View
                style={[
                  styles.stackedSegment,
                  {
                    flex: entryPercent,
                    backgroundColor: colors.primary,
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
                    backgroundColor: colors.accent,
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
                  { backgroundColor: colors.primary },
                ]}
              />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                Entry Tickets
              </Text>
              <Text style={[styles.legendAmount, { color: colors.textPrimary }]}>
                {currencySymbol}{summary.entryCost.toLocaleString()} ({entryPercent}%)
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendColorBox, { backgroundColor: '#0284C7' }]}
              />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                Travel Fare
              </Text>
              <Text style={[styles.legendAmount, { color: colors.textPrimary }]}>
                {currencySymbol}{summary.travelCost.toLocaleString()} ({travelPercent}%)
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[styles.legendColorBox, { backgroundColor: colors.accent }]}
              />
              <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                Food Allowance
              </Text>
              <Text style={[styles.legendAmount, { color: colors.textPrimary }]}>
                {currencySymbol}{summary.foodCost.toLocaleString()} ({foodPercent}%)
              </Text>
            </View>
          </View>
        </Card>

        {/* 3. Per-Day Timeline of Stops with Times */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Daily Timelines
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            Sequential arrival and departure schedule across all trip days:
          </Text>

          {summary.perDay.map((dayPlan) => (
            <View
              key={dayPlan.day}
              style={[
                styles.dayTimelineContainer,
                { borderTopColor: colors.border },
              ]}
            >
              <View style={styles.dayTimelineHeader}>
                <View style={styles.dayBadge}>
                  <Text style={[styles.dayTimelineTitle, { color: colors.primary }]}>
                    Day {dayPlan.day}
                  </Text>
                </View>
                <Text
                  style={[styles.dayTimelineMeta, { color: colors.textSecondary }]}
                >
                  {dayPlan.stops.length} stops • {dayPlan.km} km •{' '}
                  {formatDurationMins(dayPlan.visitMins + dayPlan.travelMins)}
                </Text>
              </View>

              {dayPlan.stops.length === 0 ? (
                <Text style={[styles.noStopsDayText, { color: colors.textMuted }]}>
                  No stops scheduled for this day
                </Text>
              ) : (
                <View style={styles.timelineList}>
                  {dayPlan.stops.map((schedStop, idx) => {
                    const place = placesMap.get(schedStop.placeId);
                    const isLast = idx === dayPlan.stops.length - 1;
                    return (
                      <View
                        key={`${schedStop.placeId}-${idx}`}
                        style={styles.timelineItem}
                      >
                        {/* Timeline Node & Connector */}
                        <View style={styles.timelineNodeCol}>
                          <View
                            style={[
                              styles.timelineDot,
                              { backgroundColor: colors.primary },
                            ]}
                          />
                          {!isLast ? (
                            <View
                              style={[
                                styles.timelineLine,
                                { backgroundColor: colors.border },
                              ]}
                            />
                          ) : null}
                        </View>

                        {/* Stop Content */}
                        <View style={styles.timelineContent}>
                          <View style={styles.timelineTimeRow}>
                            <Text
                              style={[
                                styles.timelineTimeText,
                                { color: colors.primary },
                              ]}
                            >
                              {schedStop.arrival} – {schedStop.departure}
                            </Text>
                            <Badge
                              label={place?.entryFee === 0 ? 'Free' : `${currencySymbol}${place?.entryFee ?? 0}`}
                              variant={place?.entryFee === 0 ? 'success' : 'neutral'}
                              size="sm"
                            />
                          </View>
                          <Text
                            style={[
                              styles.timelinePlaceName,
                              { color: colors.textPrimary },
                            ]}
                          >
                            {place?.name ?? schedStop.placeId}
                          </Text>
                          <Text
                            style={[
                              styles.timelinePlaceCat,
                              { color: colors.textSecondary },
                            ]}
                          >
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
        </Card>

        {/* 4. Active Warnings List with Icons */}
        {summary.warnings.length > 0 ? (
          <View
            style={[
              styles.warningsCard,
              {
                backgroundColor: colors.warningLight,
                borderColor: colors.warning,
              },
            ]}
          >
            <View style={styles.warningsHeader}>
              <Ionicons
                name="alert-circle"
                size={22}
                color={colors.warning}
              />
              <Text style={[styles.warningsTitle, { color: colors.warning }]}>
                Trip Notices ({summary.warnings.length})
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
                      color={isOverBudget ? colors.danger : colors.warning}
                    />
                    <Text
                      style={[
                        styles.warningMessage,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {w.message}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* 5. Buttons: Save Trip and Share as Text */}
        <View style={styles.buttonRow}>
          <Button
            title="Save Trip"
            variant="primary"
            icon="bookmark-outline"
            onPress={handleSaveTrip}
            style={{ flex: 1 }}
          />

          <Button
            title="Share Text"
            variant="secondary"
            icon="share-social-outline"
            onPress={handleShare}
            style={{ flex: 1 }}
          />
        </View>

        {/* Start a New Trip button */}
        <Button
          title="Start a New Trip"
          variant="ghost"
          icon="add-circle-outline"
          onPress={handleStartNewTrip}
          style={{ width: '100%' }}
        />
      </ScrollView>

      {/* Start New Trip Confirmation Modal */}
      <Modal
        visible={showNewTripConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewTripConfirm(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.card,
              },
            ]}
          >
            <View
              style={[
                styles.modalIconCircle,
                { backgroundColor: colors.warningLight },
              ]}
            >
              <Ionicons name="alert-circle" size={32} color={colors.warning} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Start a New Trip?
            </Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              Starting a new trip will reset your current itinerary stops. Your saved trips will remain safe. Continue?
            </Text>

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setShowNewTripConfirm(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Continue"
                variant="danger"
                onPress={handleConfirmNewTrip}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl + 20,
  },
  savedAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  savedAlertText: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: Radius.card,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroTitleGroup: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  heroTitle: {
    ...Typography.hero,
    color: '#FFFFFF',
  },
  heroSubtitle: {
    ...Typography.caption,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '600',
    marginTop: 3,
  },
  budgetPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  budgetPillText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  heroMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  heroMetricBox: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
  },
  metricIconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMetricLabel: {
    ...Typography.tiny,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  heroMetricVal: {
    ...Typography.title,
    color: '#FFFFFF',
  },
  card: {
    gap: Spacing.sm,
  },
  cardTitle: {
    ...Typography.title,
  },
  cardSubtitle: {
    ...Typography.caption,
    marginBottom: Spacing.xs,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 16,
    borderRadius: Radius.full,
    overflow: 'hidden',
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
    paddingVertical: 2,
  },
  legendColorBox: {
    width: 12,
    height: 12,
    borderRadius: Radius.xs,
  },
  legendLabel: {
    ...Typography.bodyMedium,
  },
  legendAmount: {
    ...Typography.bodyBold,
    marginLeft: 'auto',
  },
  dayTimelineContainer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  dayTimelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  dayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  dayTimelineTitle: {
    ...Typography.title3,
    fontWeight: '700',
  },
  dayTimelineMeta: {
    ...Typography.caption,
  },
  noStopsDayText: {
    ...Typography.caption,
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
    borderRadius: Radius.full,
    marginTop: 5,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 46,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing.md,
    gap: 3,
  },
  timelineTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineTimeText: {
    ...Typography.caption,
    fontWeight: '700',
  },
  timelinePlaceName: {
    ...Typography.bodyBold,
  },
  timelinePlaceCat: {
    ...Typography.tiny,
  },
  warningsCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  warningsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  warningsTitle: {
    ...Typography.title3,
    fontWeight: '700',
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
    ...Typography.bodyMedium,
    flex: 1,
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...Typography.title2,
  },
  modalSub: {
    ...Typography.body,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
    marginTop: Spacing.xs,
  },
});
