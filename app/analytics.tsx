import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import {
  FontFamily,
  Layout,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import {
  getCostBreakdownDonut,
  getFeeVsPopularityScatter,
  getPlacesPerCategory,
  getScatterBubbleLayout,
  getScatterMaxFee,
  getTripInsights,
  getVisitBarWidthPercent,
  getVisitTimePerPlaceBars,
  PlaceScatterPoint,
  TripInsights,
} from '@/lib/analytics';
import { formatINR } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
import { useTripStore } from '@/store/tripStore';

export default function AnalyticsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { width: windowWidth } = useWindowDimensions();

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const tripSummary = useTripSummary();
  const allPlaces = useCurrentPlaces();

  const [selectedScatterPoint, setSelectedScatterPoint] =
    useState<PlaceScatterPoint | null>(null);

  const effectiveWidth = Math.min(windowWidth, Layout.maxContentWidth);
  const chartWidth = Math.max(240, effectiveWidth - Spacing.md * 2 - Spacing.lg * 2 - 20);

  const categoryBarData = useMemo(
    () => getPlacesPerCategory(allPlaces, preferences.city),
    [allPlaces, preferences.city]
  );

  const scatterPoints = useMemo(
    () => getFeeVsPopularityScatter(allPlaces, preferences.city),
    [allPlaces, preferences.city]
  );

  const costDonutData = useMemo(
    () => getCostBreakdownDonut(tripSummary),
    [tripSummary]
  );

  const visitTimeBars = useMemo(
    () => getVisitTimePerPlaceBars(stops, allPlaces),
    [stops, allPlaces]
  );

  const insights: TripInsights = useMemo(
    () => getTripInsights(allPlaces, preferences.city, stops),
    [allPlaces, preferences.city, stops]
  );

  const maxFee = useMemo(() => getScatterMaxFee(scatterPoints), [scatterPoints]);
  const halfMaxFee = useMemo(() => Math.round(maxFee / 2), [maxFee]);
  const maxCategoryCount = useMemo(
    () => Math.max(...categoryBarData.map((d) => d.value), 4),
    [categoryBarData]
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.contentStack}>
          {/* Header Banner */}
          <View
            style={[
              styles.headerCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              Shadows.card,
            ]}
          >
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    Typography.title2,
                    { color: colors.textPrimary, fontFamily: FontFamily.bold },
                  ]}
                >
                  {preferences.city} Insights
                </Text>
                <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {preferences.days}-Day Itinerary · {stops.length} Stops Planned
                </Text>
              </View>

              <View
                style={[
                  styles.cityPill,
                  {
                    backgroundColor: colors.primarysoft,
                    borderColor: colors.primaryLight,
                  },
                ]}
              >
                <Ionicons name="analytics" size={14} color={colors.primary} />
                <Text
                  style={[
                    styles.cityPillText,
                    { color: colors.primary, fontFamily: FontFamily.bold },
                  ]}
                >
                  Live
                </Text>
              </View>
            </View>
          </View>

          {/* 4 Insight Cards (2x2 Grid) */}
          <View style={styles.insightsGrid}>
            <View
              style={[
                styles.insightCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                Shadows.card,
              ]}
            >
              <View style={[styles.insightIcon, { backgroundColor: colors.primarysoft }]}>
                <Ionicons name="pricetag" size={18} color={colors.primary} />
              </View>
              <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>
                Cheapest Category
              </Text>
              <Text
                style={[
                  Typography.bodyBold,
                  styles.insightValue,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
                numberOfLines={1}
              >
                {insights.cheapestCategory.category}
              </Text>
              <Text style={[styles.insightSub, { color: colors.textMuted }]}>
                Avg {formatINR(insights.cheapestCategory.avgFee)} fee
              </Text>
            </View>

            <View
              style={[
                styles.insightCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                Shadows.card,
              ]}
            >
              <View style={[styles.insightIcon, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="sparkles" size={18} color={colors.accentDark} />
              </View>
              <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>
                Top Free Spot
              </Text>
              <Text
                style={[
                  Typography.bodyBold,
                  styles.insightValue,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
                numberOfLines={1}
              >
                {insights.mostPopularFreePlace?.name ?? 'None'}
              </Text>
              <Text style={[styles.insightSub, { color: colors.textMuted }]}>
                ★ {insights.mostPopularFreePlace?.rating ?? 0} · {insights.freePlacesCount} free
              </Text>
            </View>

            <View
              style={[
                styles.insightCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                Shadows.card,
              ]}
            >
              <View style={[styles.insightIcon, { backgroundColor: colors.primarysoft }]}>
                <Ionicons name="ribbon" size={18} color={colors.primary} />
              </View>
              <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>
                Best Value
              </Text>
              <Text
                style={[
                  Typography.bodyBold,
                  styles.insightValue,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
                numberOfLines={1}
              >
                {insights.bestValuePlace?.name ?? 'N/A'}
              </Text>
              <Text style={[styles.insightSub, { color: colors.textMuted }]}>
                ★ {insights.bestValuePlace?.rating ?? 0} ·{' '}
                {formatINR(insights.bestValuePlace?.entryFee ?? 0)}
              </Text>
            </View>

            <View
              style={[
                styles.insightCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
                Shadows.card,
              ]}
            >
              <View style={[styles.insightIcon, { backgroundColor: colors.infoLight }]}>
                <Ionicons name="time" size={18} color={colors.info} />
              </View>
              <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>
                Avg Visit Time
              </Text>
              <Text
                style={[
                  Typography.bodyBold,
                  styles.insightValue,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
              >
                {insights.averageVisitTimeMins} mins
              </Text>
              <Text style={[styles.insightSub, { color: colors.textMuted }]}>
                {stops.length > 0 ? 'Across your stops' : 'City average'}
              </Text>
            </View>
          </View>

          {/* Chart 1: Places per Category */}
          <View
            style={[
              styles.chartCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <View style={styles.chartHeader}>
              <Ionicons name="grid-outline" size={18} color={colors.primary} />
              <Text
                style={[
                  Typography.title3,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
              >
                Attractions by Category
              </Text>
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              {insights.totalPlacesInCity} places across categories in {preferences.city}
            </Text>

            <View style={styles.chartWrapper}>
              <BarChart
                data={categoryBarData}
                barWidth={26}
                spacing={16}
                roundedTop
                roundedBottom={false}
                xAxisThickness={1}
                yAxisThickness={1}
                xAxisColor={colors.border}
                yAxisColor={colors.border}
                yAxisTextStyle={[styles.axisText, { color: colors.textMuted }]}
                xAxisLabelTextStyle={[styles.axisText, { color: colors.textMuted }]}
                noOfSections={4}
                maxValue={maxCategoryCount}
                height={180}
                width={chartWidth}
                isAnimated
              />
            </View>
          </View>

          {/* Chart 2: Cost Breakdown */}
          <View
            style={[
              styles.chartCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <View style={styles.chartHeader}>
              <Ionicons name="pie-chart-outline" size={18} color={colors.primary} />
              <Text
                style={[
                  Typography.title3,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
              >
                Trip Cost Breakdown
              </Text>
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Estimated {formatINR(tripSummary.totalCost)} total expense
            </Text>

            {tripSummary.totalCost === 0 ? (
              <View style={styles.emptyChartNotice}>
                <Ionicons name="wallet-outline" size={30} color={colors.textMuted} />
                <Text style={[Typography.bodyBold, { color: colors.textSecondary }]}>
                  No expenses yet
                </Text>
                <Text style={[Typography.caption, styles.emptyNoticeSub, { color: colors.textMuted }]}>
                  Add places in Discover to see ticket, travel, and meal breakdowns.
                </Text>
              </View>
            ) : (
              <View style={styles.pieChartContainer}>
                <PieChart
                  data={costDonutData}
                  donut
                  radius={76}
                  innerRadius={48}
                  backgroundColor={colors.surface}
                  centerLabelComponent={() => (
                    <View style={styles.donutCenter}>
                      <Text style={[styles.donutCenterLabel, { color: colors.textMuted }]}>
                        Total
                      </Text>
                      <Text
                        style={[
                          styles.donutCenterValue,
                          { color: colors.textPrimary, fontFamily: FontFamily.bold },
                        ]}
                      >
                        {formatINR(tripSummary.totalCost)}
                      </Text>
                    </View>
                  )}
                />

                <View style={styles.legendContainer}>
                  {costDonutData.map((slice) => (
                    <View key={slice.label} style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
                      <View style={styles.legendTextGroup}>
                        <Text style={[Typography.caption, { color: colors.textPrimary }]}>
                          {slice.label}
                        </Text>
                        <Text style={[styles.legendAmount, { color: colors.textSecondary }]}>
                          {formatINR(slice.value)} ({slice.percentage}%)
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Chart 3: Visit Duration per Stop */}
          <View
            style={[
              styles.chartCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <View style={styles.chartHeader}>
              <Ionicons name="hourglass-outline" size={18} color={colors.primary} />
              <Text
                style={[
                  Typography.title3,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
              >
                Visit Duration per Stop
              </Text>
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Time allocated for each planned stop
            </Text>

            {visitTimeBars.length === 0 ? (
              <View style={styles.emptyChartNotice}>
                <Ionicons name="list-outline" size={30} color={colors.textMuted} />
                <Text style={[Typography.bodyBold, { color: colors.textSecondary }]}>
                  No stops in itinerary
                </Text>
                <Pressable
                  style={[styles.inlineActionBtn, { backgroundColor: colors.primarysoft }]}
                  onPress={() => router.push('/(tabs)/discover')}
                  accessibilityRole="button"
                  accessibilityLabel="Add Places from Discover"
                >
                  <Text
                    style={[
                      styles.inlineActionText,
                      { color: colors.primary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    Browse Places
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.horizontalBarsContainer}>
                {visitTimeBars.map((bar, idx) => {
                  const barDuration = bar.value;
                  return (
                    <View key={`${bar.fullName}-${bar.day}-${idx}`} style={styles.barRow}>
                      <View style={styles.barLabelGroup}>
                        <Text
                          style={[styles.barPlaceName, { color: colors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {bar.fullName}
                        </Text>
                        <Text style={[styles.barPlaceDay, { color: colors.textMuted }]}>
                          Day {bar.day}
                        </Text>
                      </View>

                      <View style={[styles.barTrack, { backgroundColor: colors.surfaceAlt }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              backgroundColor: bar.frontColor,
                              width: `${getVisitBarWidthPercent(barDuration)}%`,
                            },
                          ]}
                        />
                      </View>

                      <Text style={[styles.barValueText, { color: colors.textSecondary }]}>
                        {barDuration}m
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Chart 4: Entry Fee vs Popularity */}
          <View
            style={[
              styles.chartCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <View style={styles.chartHeader}>
              <Ionicons name="stats-chart-outline" size={18} color={colors.primary} />
              <Text
                style={[
                  Typography.title3,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
              >
                Entry Fee vs Popularity
              </Text>
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Tap any bubble to inspect ticket fee, popularity, and rating
            </Text>

            <View
              style={[
                styles.scatterPlotBox,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <View style={styles.scatterYAxis}>
                <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>5★</Text>
                <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>4★</Text>
                <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>3★</Text>
              </View>

              <View style={[styles.scatterGridArea, { borderColor: colors.border }]}>
                <View style={[styles.gridLine, { top: '0%', backgroundColor: colors.border }]} />
                <View style={[styles.gridLine, { top: '50%', backgroundColor: colors.border }]} />
                <View style={[styles.gridLine, { top: '100%', backgroundColor: colors.border }]} />

                {scatterPoints.map((point) => {
                  const { leftPercent, topPercent, bubbleSize } = getScatterBubbleLayout(
                    point,
                    maxFee
                  );
                  const isSelected = selectedScatterPoint?.placeId === point.placeId;

                  return (
                    <Pressable
                      key={point.placeId}
                      style={[
                        styles.scatterBubble,
                        {
                          left: `${leftPercent}%`,
                          top: `${topPercent}%`,
                          width: bubbleSize,
                          height: bubbleSize,
                          backgroundColor: point.color,
                          borderColor: isSelected ? colors.primary : '#FFFFFF',
                          borderWidth: isSelected ? 3 : 2,
                          transform: [{ scale: isSelected ? 1.25 : 1 }],
                        },
                      ]}
                      onPress={() => {
                        triggerHaptic('selection');
                        setSelectedScatterPoint(point);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${point.name}, Entry Fee ${point.entryFee}, Popularity ${point.popularity}`}
                    />
                  );
                })}
              </View>
            </View>

            <View style={styles.scatterXAxis}>
              <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>Free</Text>
              <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>
                {formatINR(halfMaxFee)}
              </Text>
              <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>
                {formatINR(maxFee)}
              </Text>
            </View>

            {selectedScatterPoint ? (
              <View
                style={[
                  styles.calloutCard,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <View style={styles.calloutHeader}>
                  <Text
                    style={[
                      Typography.bodyBold,
                      styles.calloutTitle,
                      { color: colors.textPrimary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    {selectedScatterPoint.name}
                  </Text>
                  <View
                    style={[
                      styles.calloutCategoryPill,
                      { backgroundColor: selectedScatterPoint.color },
                    ]}
                  >
                    <Text style={styles.calloutCategoryText}>
                      {selectedScatterPoint.category}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.calloutMeta, { color: colors.textSecondary }]}>
                  Entry:{' '}
                  {selectedScatterPoint.entryFee > 0
                    ? formatINR(selectedScatterPoint.entryFee)
                    : 'Free'}{' '}
                  · Popularity {selectedScatterPoint.popularity}/5 · Rating ★{' '}
                  {selectedScatterPoint.rating}
                </Text>
              </View>
            ) : (
              <Text style={[styles.calloutHint, { color: colors.textMuted }]}>
                Showing {scatterPoints.length} places in {preferences.city}. Bubble size = rating.
              </Text>
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  contentStack: {
    gap: Spacing.md,
  },
  headerCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  cityPillText: {
    fontSize: 11,
  },
  insightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  insightCard: {
    width: '48.5%',
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    gap: 3,
  },
  insightIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  insightLabel: {
    fontSize: 11,
  },
  insightValue: {
    fontSize: 14,
  },
  insightSub: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
  },
  chartCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: Spacing.xs + 2,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  chartWrapper: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  axisText: {
    fontSize: 10,
    fontWeight: '500',
  },
  emptyChartNotice: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptyNoticeSub: {
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  pieChartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: Spacing.md,
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  donutCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  donutCenterValue: {
    fontSize: 13,
  },
  legendContainer: {
    gap: Spacing.sm,
    minWidth: 140,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  legendTextGroup: {
    flex: 1,
  },
  legendAmount: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
  },
  horizontalBarsContainer: {
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  barLabelGroup: {
    width: 100,
  },
  barPlaceName: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
  },
  barPlaceDay: {
    fontSize: 10,
  },
  barTrack: {
    flex: 1,
    height: 12,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  barValueText: {
    width: 40,
    textAlign: 'right',
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
  },
  inlineActionBtn: {
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineActionText: {
    fontSize: 12,
  },
  scatterPlotBox: {
    flexDirection: 'row',
    height: 164,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    marginTop: Spacing.xs,
  },
  scatterYAxis: {
    width: 28,
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  scatterGridArea: {
    flex: 1,
    position: 'relative',
    borderLeftWidth: 1,
    borderBottomWidth: 1,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
  },
  scatterBubble: {
    position: 'absolute',
    borderRadius: Radius.full,
    ...Shadows.sm,
  },
  scatterXAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 36,
    paddingRight: Spacing.sm,
    paddingTop: 4,
  },
  scatterAxisLabel: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
  },
  calloutCard: {
    marginTop: Spacing.xs,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  calloutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  calloutTitle: {
    fontSize: 13,
  },
  calloutCategoryPill: {
    paddingHorizontal: Spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  calloutCategoryText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: FontFamily.bold,
    textTransform: 'capitalize',
  },
  calloutMeta: {
    fontSize: 11,
  },
  calloutHint: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
});
