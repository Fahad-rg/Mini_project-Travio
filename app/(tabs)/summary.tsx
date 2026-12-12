import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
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
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { TRAVEL_MODE_LABELS } from '@/constants/config';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  getDayColor,
  useThemeColors,
} from '@/constants/theme';
import { getCostBreakdownDonut } from '@/lib/analytics';
import { formatINR, formatPlacePrimaryFact, formatTime12h } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
import { formatDurationMins, getBudgetStatus } from '@/lib/tripCalc';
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

  const placesMap = useMemo(
    () => new Map<string, Place>(currentPlaces.map((p) => [p.id, p])),
    [currentPlaces]
  );

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [showNewTripConfirm, setShowNewTripConfirm] = useState(false);

  const budgetStatus = getBudgetStatus(summary.remainingBudget, preferences.budget);
  const spentRatio = preferences.budget > 0 ? summary.totalCost / preferences.budget : 0;

  const costSlices = useMemo(() => getCostBreakdownDonut(summary), [summary]);

  const handleSaveTrip = () => {
    triggerHaptic('success');
    const title = `${preferences.days}-Day ${preferences.city} Tour`;
    const trip = saveTrip(title);
    setSavedNotice(`Saved as "${trip.title}"`);
    setTimeout(() => setSavedNotice(null), 4000);
  };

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

  const handleShare = async () => {
    triggerHaptic('light');

    const memberCount = Math.max(1, Math.round(preferences.members ?? 1));
    let message = `📍 ${preferences.days}-Day ${preferences.city} Trip Itinerary (${memberCount} ${memberCount === 1 ? 'Member' : 'Members'})\n`;
    message += `💰 Budget: ${formatINR(preferences.budget)} | Spent: ${formatINR(summary.totalCost)} | Remaining: ${formatINR(summary.remainingBudget)}\n`;
    message += `🧭 Stops: ${summary.placeCount} places | Distance: ${summary.totalKm} km | Time: ${formatDurationMins(summary.totalMins)}\n\n`;

    summary.perDay.forEach((dayPlan) => {
      message += `--- DAY ${dayPlan.day} (${dayPlan.km} km, ${formatDurationMins(dayPlan.visitMins + dayPlan.travelMins)}) ---\n`;
      if (dayPlan.stops.length === 0) {
        message += `  (No stops scheduled)\n`;
      } else {
        dayPlan.stops.forEach((s, idx) => {
          const place = placesMap.get(s.placeId);
          const name = place ? place.name : s.placeId;
          const fee = place ? formatPlacePrimaryFact(place) : '';
          message += `  ${idx + 1}. ${formatTime12h(s.arrival)} - ${formatTime12h(s.departure)}: ${name} (${fee})\n`;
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
        <ResponsiveContainer style={styles.contentStack}>
          {/* Saved Confirmation Toast */}
          {savedNotice ? (
            <TouchableOpacity
              style={[
                styles.savedAlert,
                {
                  backgroundColor: colors.successLight,
                  borderColor: colors.success,
                },
              ]}
              onPress={() => router.push('/saved')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${savedNotice}. Tap to view saved trips.`}
            >
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={[styles.savedAlertText, { color: colors.success }]}>
                {savedNotice}
              </Text>
              <Text style={[Typography.tiny, { color: colors.success, fontFamily: FontFamily.bold }]}>
                View →
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* 1. Trip Summary Hero Card */}
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, Shadows.lg]}
          >
            <View style={styles.heroHeader}>
              <View style={styles.heroTitleGroup}>
                <Text style={styles.heroTitle}>
                  {preferences.days}-Day {preferences.city}
                </Text>
                <Text style={styles.heroSubtitle}>
                  {(TRAVEL_MODE_LABELS[preferences.travelMode] ?? preferences.travelMode).toUpperCase()} mode · {summary.placeCount}{' '}
                  {summary.placeCount === 1 ? 'stop' : 'stops'}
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
                        : 'rgba(239, 68, 68, 0.38)',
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

            {/* Budget Utilization Meter */}
            <View style={styles.heroBudgetMeter}>
              <View style={styles.heroMeterLabelRow}>
                <Text style={styles.heroMeterLabel}>
                  Budget used: {formatINR(summary.totalCost)} of {formatINR(preferences.budget)}
                </Text>
              </View>
              <ProgressBar
                progress={spentRatio}
                color={
                  budgetStatus === 'red'
                    ? '#FCA5A5'
                    : budgetStatus === 'amber'
                    ? '#FCD34D'
                    : '#FFFFFF'
                }
                trackColor="rgba(255,255,255,0.22)"
                height={7}
              />
            </View>

            {/* 2x2 Metrics Grid */}
            <View style={styles.heroMetricsGrid}>
              <View style={styles.heroMetricBox}>
                <View style={styles.metricIconPill}>
                  <Ionicons name="wallet-outline" size={14} color="rgba(255,255,255,0.85)" />
                  <Text style={styles.heroMetricLabel}>Estimated</Text>
                </View>
                <Text style={styles.heroMetricVal}>{formatINR(summary.totalCost)}</Text>
              </View>

              <View style={styles.heroMetricBox}>
                <View style={styles.metricIconPill}>
                  <Ionicons name="cash-outline" size={14} color="rgba(255,255,255,0.85)" />
                  <Text style={styles.heroMetricLabel}>Remaining</Text>
                </View>
                <Text
                  style={[
                    styles.heroMetricVal,
                    budgetStatus === 'red' && { color: '#FCA5A5' },
                  ]}
                >
                  {formatINR(summary.remainingBudget)}
                </Text>
              </View>

              <View style={styles.heroMetricBox}>
                <View style={styles.metricIconPill}>
                  <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.85)" />
                  <Text style={styles.heroMetricLabel}>Total Time</Text>
                </View>
                <Text style={styles.heroMetricVal}>
                  {formatDurationMins(summary.totalMins)}
                </Text>
              </View>

              <View style={styles.heroMetricBox}>
                <View style={styles.metricIconPill}>
                  <Ionicons name="navigate-outline" size={14} color="rgba(255,255,255,0.85)" />
                  <Text style={styles.heroMetricLabel}>Distance</Text>
                </View>
                <Text style={styles.heroMetricVal}>{summary.totalKm} km</Text>
              </View>
            </View>
          </LinearGradient>

          {/* 2. Cost Breakdown */}
          <Card style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Cost Breakdown
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/analytics')}
                accessibilityRole="button"
                accessibilityLabel="View full analytics"
              >
                <Text style={[Typography.caption, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                  Insights →
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.stackedBar, { backgroundColor: colors.surfaceAlt }]}>
              {summary.totalCost > 0 ? (
                costSlices.map((slice) => {
                  const segmentFlex = slice.value;
                  return (
                    <View
                      key={slice.label}
                      style={[
                        styles.stackedSegment,
                        {
                          flex: segmentFlex,
                          backgroundColor: slice.color,
                        },
                      ]}
                    />
                  );
                })
              ) : null}
            </View>

            <View style={styles.legendContainer}>
              <View style={styles.legendItem}>
                <View style={[styles.legendIconBox, { backgroundColor: colors.primarysoft }]}>
                  <Ionicons name="ticket-outline" size={14} color={colors.primary} />
                </View>
                <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                  Entry Tickets
                </Text>
                <Text style={[styles.legendAmount, { color: colors.textPrimary }]}>
                  {formatINR(summary.entryCost)}
                </Text>
              </View>

              <View style={styles.legendItem}>
                <View style={[styles.legendIconBox, { backgroundColor: colors.infoLight }]}>
                  <Ionicons name="car-outline" size={14} color={colors.info} />
                </View>
                <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                  Transport ({TRAVEL_MODE_LABELS[preferences.travelMode] ?? preferences.travelMode})
                </Text>
                <Text style={[styles.legendAmount, { color: colors.textPrimary }]}>
                  {formatINR(summary.travelCost)}
                </Text>
              </View>

              <View style={styles.legendItem}>
                <View style={[styles.legendIconBox, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="restaurant-outline" size={14} color={colors.accentDark} />
                </View>
                <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
                  Daily Meals
                </Text>
                <Text style={[styles.legendAmount, { color: colors.textPrimary }]}>
                  {formatINR(summary.foodCost)}
                </Text>
              </View>
            </View>
          </Card>

          {/* 3. Warnings (placed right above schedule when active) */}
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
                <Ionicons name="alert-circle" size={20} color={colors.warning} />
                <Text style={[styles.warningsTitle, { color: colors.warning }]}>
                  {summary.warnings.length} Schedule & Budget{' '}
                  {summary.warnings.length === 1 ? 'Notice' : 'Notices'}
                </Text>
              </View>

              <View style={styles.warningsList}>
                {summary.warnings.map((w, idx) => {
                  const isOverBudget = w.type === 'OVER_BUDGET';
                  return (
                    <View key={`${w.type}-${idx}`} style={styles.warningRow}>
                      <Ionicons
                        name={isOverBudget ? 'cash-outline' : 'time-outline'}
                        size={16}
                        color={isOverBudget ? colors.danger : colors.warning}
                      />
                      <Text style={[styles.warningMessage, { color: colors.textPrimary }]}>
                        {w.message}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* 4. Per-Day Timeline */}
          <Card style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Daily Schedule
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/itinerary')}
                accessibilityRole="button"
                accessibilityLabel="Edit itinerary"
              >
                <Text style={[Typography.caption, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                  Edit →
                </Text>
              </TouchableOpacity>
            </View>

            {summary.perDay.map((dayPlan, dayIdx) => {
              const dayColor = getDayColor(dayPlan.day);
              return (
                <View
                  key={dayPlan.day}
                  style={[
                    styles.dayTimelineContainer,
                    dayIdx === 0 && { marginTop: 4, paddingTop: 4, borderTopWidth: 0 },
                    dayIdx > 0 && { borderTopColor: colors.border },
                  ]}
                >
                  <View style={styles.dayTimelineHeader}>
                    <View style={[styles.dayBadge, { backgroundColor: colors.surfaceAlt }]}>
                      <View style={[styles.dayDot, { backgroundColor: dayColor }]} />
                      <Text style={[styles.dayTimelineTitle, { color: colors.textPrimary }]}>
                        Day {dayPlan.day}
                      </Text>
                    </View>
                    <Text style={[styles.dayTimelineMeta, { color: colors.textSecondary }]}>
                      {dayPlan.stops.length} stops · {dayPlan.km} km ·{' '}
                      {formatDurationMins(dayPlan.visitMins + dayPlan.travelMins)}
                    </Text>
                  </View>

                  {dayPlan.stops.length === 0 ? (
                    <Text style={[styles.noStopsDayText, { color: colors.textMuted }]}>
                      No stops scheduled for Day {dayPlan.day}
                    </Text>
                  ) : (
                    <View style={styles.timelineList}>
                      {dayPlan.stops.map((schedStop, idx) => {
                        const place = placesMap.get(schedStop.placeId);
                        const isLast = idx === dayPlan.stops.length - 1;
                        return (
                          <TouchableOpacity
                            key={`${schedStop.placeId}-${idx}`}
                            style={styles.timelineItem}
                            onPress={() =>
                              router.push({
                                pathname: '/place-detail',
                                params: { placeId: schedStop.placeId },
                              })
                            }
                            activeOpacity={0.75}
                          >
                            <View style={styles.timelineNodeCol}>
                              <View style={[styles.timelineDot, { backgroundColor: dayColor }]} />
                              {!isLast ? (
                                <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
                              ) : null}
                            </View>

                            <View style={styles.timelineContent}>
                              <View style={styles.timelineTimeRow}>
                                <Text style={[styles.timelineTimeText, { color: dayColor }]}>
                                  {formatTime12h(schedStop.arrival)} – {formatTime12h(schedStop.departure)}
                                </Text>
                                <Badge
                                  label={place ? formatPlacePrimaryFact(place) : 'Free'}
                                  variant={
                                    place?.category === 'food'
                                      ? place.dietaryType === 'veg'
                                        ? 'success'
                                        : place.dietaryType === 'nonveg'
                                        ? 'danger'
                                        : 'neutral'
                                      : place?.entryFee === 0
                                      ? 'success'
                                      : 'neutral'
                                  }
                                  size="sm"
                                />
                              </View>
                              <Text style={[styles.timelinePlaceName, { color: colors.textPrimary }]}>
                                {place?.name ?? schedStop.placeId}
                              </Text>
                              {place ? (
                                <Text style={[styles.timelinePlaceCat, { color: colors.textMuted }]}>
                                  {place.category} · Avg spending time: {place.avgVisitMins}m
                                </Text>
                              ) : null}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </Card>

          {/* 5. Actions */}
          <View style={styles.buttonRow}>
            <Button
              title="Save Trip"
              variant="primary"
              icon="bookmark-outline"
              onPress={handleSaveTrip}
              style={{ flex: 1 }}
            />

            <Button
              title="Share"
              variant="secondary"
              icon="share-social-outline"
              onPress={handleShare}
              style={{ flex: 1 }}
            />
          </View>

          <Button
            title="Start a New Trip"
            variant="ghost"
            icon="add-circle-outline"
            onPress={handleStartNewTrip}
            style={{ width: '100%' }}
          />
        </ResponsiveContainer>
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
                ...Shadows.lg,
              },
            ]}
          >
            <View style={[styles.modalIconCircle, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="alert-circle" size={30} color={colors.warning} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Start a New Trip?
            </Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              This clears your current stops so you can pick a fresh plan. Saved trips stay untouched.
            </Text>

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="outline"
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
    padding: Spacing.md,
    paddingBottom: Spacing.xxxl + 12,
  },
  contentStack: {
    gap: Spacing.md,
  },
  savedAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  savedAlertText: {
    ...Typography.bodyMedium,
    fontFamily: FontFamily.bold,
    flex: 1,
  },
  heroCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg + 2,
    gap: Spacing.md,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  heroTitleGroup: {
    flex: 1,
  },
  heroTitle: {
    ...Typography.hero,
    color: '#FFFFFF',
  },
  heroSubtitle: {
    ...Typography.caption,
    color: 'rgba(255, 255, 255, 0.85)',
    fontFamily: FontFamily.semiBold,
    marginTop: 2,
  },
  budgetPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  budgetPillText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
  },
  heroBudgetMeter: {
    gap: 6,
  },
  heroMeterLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroMeterLabel: {
    ...Typography.caption,
    color: 'rgba(255, 255, 255, 0.92)',
    fontFamily: FontFamily.semiBold,
  },
  heroMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  heroMetricBox: {
    width: '48.5%',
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
    fontFamily: FontFamily.bold,
    textTransform: 'uppercase',
  },
  heroMetricVal: {
    ...Typography.title,
    color: '#FFFFFF',
  },
  card: {
    gap: Spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    ...Typography.title2,
    fontFamily: FontFamily.bold,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginVertical: Spacing.xs,
  },
  stackedSegment: {
    height: '100%',
  },
  legendContainer: {
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  legendIconBox: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendLabel: {
    ...Typography.bodyMedium,
    flex: 1,
  },
  legendAmount: {
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dayTimelineTitle: {
    ...Typography.caption,
    fontFamily: FontFamily.bold,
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
    minHeight: 42,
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
    fontFamily: FontFamily.bold,
  },
  timelinePlaceName: {
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
  },
  timelinePlaceCat: {
    ...Typography.tiny,
    textTransform: 'capitalize',
  },
  warningsCard: {
    borderRadius: Radius.card,
    padding: Spacing.md + 2,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  warningsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  warningsTitle: {
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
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
    ...Typography.caption,
    flex: 1,
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  modalTitle: {
    ...Typography.title2,
    fontFamily: FontFamily.bold,
    textAlign: 'center',
  },
  modalSub: {
    ...Typography.body,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
  },
});
