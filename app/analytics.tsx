import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FontFamily,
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
  getTripInsights,
  getVisitTimePerPlaceBars,
  PlaceScatterPoint,
  TripInsights,
} from '@/lib/analytics';
import { formatINR } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
import { useTripStore } from '@/store/tripStore';

const screenWidth = Dimensions.get('window').width;

export default function AnalyticsScreen() {
  const router = useRouter();
  const colors = useThemeColors();

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const tripSummary = useTripSummary();
  const allPlaces = useCurrentPlaces();

  const [selectedScatterPoint, setSelectedScatterPoint] =
    useState<PlaceScatterPoint | null>(null);

  // 1. Places per category data
  const categoryBarData = useMemo(() => {
    return getPlacesPerCategory(allPlaces, preferences.city);
  }, [allPlaces, preferences.city]);

  // 2. Fee vs Popularity scatter points
  const scatterPoints = useMemo(() => {
    return getFeeVsPopularityScatter(allPlaces, preferences.city);
  }, [allPlaces, preferences.city]);

  // 3. Cost breakdown donut data
  const costDonutData = useMemo(() => {
    return getCostBreakdownDonut(tripSummary);
  }, [tripSummary]);

  // 4. Visit time per place data
  const visitTimeBars = useMemo(() => {
    return getVisitTimePerPlaceBars(stops, allPlaces);
  }, [stops, allPlaces]);

  // 5. Tourist Insight cards computation
  const insights: TripInsights = useMemo(() => {
    return getTripInsights(allPlaces, preferences.city, stops);
  }, [allPlaces, preferences.city, stops]);

  const maxFee = useMemo(() => {
    return Math.max(...scatterPoints.map((p) => p.entryFee), 100);
  }, [scatterPoints]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Summary Banner */}
        <View
          style={[
            styles.headerCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View>
              <Text
                style={[
                  Typography.title2,
                  styles.headerCity,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
              >
                {preferences.city} Insights
              </Text>
              <Text
                style={[
                  Typography.caption,
                  styles.headerSub,
                  { color: colors.textSecondary },
                ]}
              >
                {preferences.days}-Day Itinerary • {stops.length} Stops Planned
              </Text>
            </View>
            <View
              style={[
                styles.cityPill,
                {
                  backgroundColor: colors.primarysoft,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="analytics" size={14} color={colors.primary} />
              <Text
                style={[
                  styles.cityPillText,
                  { color: colors.primary, fontFamily: FontFamily.semiBold },
                ]}
              >
                Live Data
              </Text>
            </View>
          </View>
        </View>

        {/* 4 Insight Cards (2x2 Grid) */}
        <View style={styles.insightsGrid}>
          {/* 1. Cheapest Category */}
          <View
            style={[
              styles.insightCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.insightIcon, { backgroundColor: colors.primarysoft }]}>
              <Ionicons name="pricetag" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>Cheapest Category</Text>
            <Text
              style={[
                Typography.bodyBold,
                styles.insightValue,
                { color: colors.textPrimary, fontFamily: FontFamily.bold },
              ]}
            >
              {insights.cheapestCategory.category}
            </Text>
            <Text style={[styles.insightSub, { color: colors.textMuted }]}>
              Avg {formatINR(insights.cheapestCategory.avgFee)} fee
            </Text>
          </View>

          {/* 2. Most Popular Free Place */}
          <View
            style={[
              styles.insightCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.insightIcon, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="sparkles" size={20} color={colors.accentDark} />
            </View>
            <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>Top Free Attraction</Text>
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
              ★ {insights.mostPopularFreePlace?.rating ?? 0} • {insights.freePlacesCount} free in city
            </Text>
          </View>

          {/* 3. Best Value Place */}
          <View
            style={[
              styles.insightCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.insightIcon, { backgroundColor: 'rgba(124, 58, 237, 0.12)' }]}>
              <Ionicons name="ribbon" size={20} color="#7C3AED" />
            </View>
            <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>Best Rating / ₹</Text>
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
              ★ {insights.bestValuePlace?.rating} • {formatINR(insights.bestValuePlace?.entryFee ?? 0)}
            </Text>
          </View>

          {/* 4. Average Visit Time */}
          <View
            style={[
              styles.insightCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <View style={[styles.insightIcon, { backgroundColor: 'rgba(2, 132, 199, 0.12)' }]}>
              <Ionicons name="time" size={20} color="#0284C7" />
            </View>
            <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>Avg Visit Duration</Text>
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

        {/* Chart 1: Places per Category (Bar) */}
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={styles.chartHeader}>
            <Ionicons name="grid-outline" size={18} color={colors.primary} />
            <Text
              style={[
                Typography.title3,
                styles.chartTitle,
                { color: colors.textPrimary, fontFamily: FontFamily.bold },
              ]}
            >
              Attractions by Category
            </Text>
          </View>
          <Text style={[Typography.caption, styles.chartSub, { color: colors.textSecondary }]}>
            Distribution of {insights.totalPlacesInCity} places across categories in {preferences.city}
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
              maxValue={Math.max(...categoryBarData.map((d) => d.value), 4)}
              height={180}
              width={screenWidth - 84}
              isAnimated
            />
          </View>
        </View>

        {/* Chart 2: Cost Breakdown of Current Trip (Donut) */}
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={styles.chartHeader}>
            <Ionicons name="pie-chart-outline" size={18} color={colors.primary} />
            <Text
              style={[
                Typography.title3,
                styles.chartTitle,
                { color: colors.textPrimary, fontFamily: FontFamily.bold },
              ]}
            >
              Trip Cost Breakdown
            </Text>
          </View>
          <Text style={[Typography.caption, styles.chartSub, { color: colors.textSecondary }]}>
            Estimated {formatINR(tripSummary.totalCost)} total expense for your {preferences.days}-day tour
          </Text>

          {tripSummary.totalCost === 0 ? (
            <View style={styles.emptyChartNotice}>
              <Ionicons name="wallet-outline" size={32} color={colors.textMuted} />
              <Text style={[Typography.bodyBold, styles.emptyNoticeText, { color: colors.textSecondary }]}>
                No costs calculated yet.
              </Text>
              <Text style={[Typography.caption, styles.emptyNoticeSub, { color: colors.textMuted }]}>
                Add places in Discover to generate ticket, travel, and meal breakdowns.
              </Text>
            </View>
          ) : (
            <View style={styles.pieChartContainer}>
              <View style={styles.pieWrapper}>
                <PieChart
                  data={costDonutData}
                  donut
                  radius={80}
                  innerRadius={50}
                  centerLabelComponent={() => (
                    <View style={styles.donutCenter}>
                      <Text style={[styles.donutCenterLabel, { color: colors.textMuted }]}>Total</Text>
                      <Text style={[styles.donutCenterValue, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                        {formatINR(tripSummary.totalCost)}
                      </Text>
                    </View>
                  )}
                />
              </View>

              {/* Cost Legend */}
              <View style={styles.legendContainer}>
                {costDonutData.map((slice) => (
                  <View key={slice.label} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
                    <View style={styles.legendTextGroup}>
                      <Text style={[Typography.caption, styles.legendLabel, { color: colors.textPrimary }]}>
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

        {/* Chart 3: Visit Time Per Place (Horizontal Bars) */}
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={styles.chartHeader}>
            <Ionicons name="hourglass-outline" size={18} color={colors.primary} />
            <Text
              style={[
                Typography.title3,
                styles.chartTitle,
                { color: colors.textPrimary, fontFamily: FontFamily.bold },
              ]}
            >
              Visit Duration per Stop
            </Text>
          </View>
          <Text style={[Typography.caption, styles.chartSub, { color: colors.textSecondary }]}>
            Estimated time spent exploring each planned place (in minutes)
          </Text>

          {visitTimeBars.length === 0 ? (
            <View style={styles.emptyChartNotice}>
              <Ionicons name="list-outline" size={32} color={colors.textMuted} />
              <Text style={[Typography.bodyBold, styles.emptyNoticeText, { color: colors.textSecondary }]}>
                No stops in itinerary
              </Text>
              <Pressable
                style={[styles.inlineActionBtn, { backgroundColor: colors.primarysoft }]}
                onPress={() => router.push('/(tabs)/discover')}
                accessibilityRole="button"
                accessibilityLabel="Add Places from Discover"
              >
                <Text style={[styles.inlineActionText, { color: colors.primary, fontFamily: FontFamily.semiBold }]}>
                  Add Places from Discover
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.horizontalBarsContainer}>
              {visitTimeBars.map((bar, idx) => (
                <View key={`${bar.fullName}-${bar.day}-${idx}`} style={styles.barRow}>
                  <View style={styles.barLabelGroup}>
                    <Text style={[styles.barPlaceName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {bar.fullName}
                    </Text>
                    <Text style={[styles.barPlaceDay, { color: colors.textMuted }]}>Day {bar.day}</Text>
                  </View>

                  <View style={[styles.barTrack, { backgroundColor: colors.surfaceAlt }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          backgroundColor: bar.frontColor,
                          width: `${Math.min(100, Math.max(12, (bar.value / 180) * 100))}%`,
                        },
                      ]}
                    />
                  </View>

                  <Text style={[styles.barValueText, { color: colors.textSecondary }]}>{bar.value}m</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Chart 4: Entry Fee vs Popularity (Scatter / Bubble Plot) */}
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={styles.chartHeader}>
            <Ionicons name="stats-chart-outline" size={18} color={colors.primary} />
            <Text
              style={[
                Typography.title3,
                styles.chartTitle,
                { color: colors.textPrimary, fontFamily: FontFamily.bold },
              ]}
            >
              Entry Fee vs Popularity
            </Text>
          </View>
          <Text style={[Typography.caption, styles.chartSub, { color: colors.textSecondary }]}>
            Tap any bubble to inspect place ticket fees, popularity score (1-5), and rating
          </Text>

          {/* Scatter Plot Visualizer */}
          <View
            style={[
              styles.scatterPlotBox,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Y Axis Legend */}
            <View style={styles.scatterYAxis}>
              <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>5★</Text>
              <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>4★</Text>
              <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>3★</Text>
            </View>

            {/* Grid Area with Bubbles */}
            <View style={[styles.scatterGridArea, { borderColor: colors.border }]}>
              {/* Horizontal Grid lines */}
              <View style={[styles.gridLine, { top: '0%', backgroundColor: colors.border }]} />
              <View style={[styles.gridLine, { top: '50%', backgroundColor: colors.border }]} />
              <View style={[styles.gridLine, { top: '100%', backgroundColor: colors.border }]} />

              {scatterPoints.map((point) => {
                // X Position: normalized by maxFee (0 to 100%)
                const leftPercent =
                  maxFee > 0 ? Math.min(88, Math.max(4, (point.entryFee / maxFee) * 85)) : 50;

                // Y Position: popularity (3 to 5 mapped to 90% down to 8%)
                const popNorm = Math.max(3, Math.min(5, point.popularity));
                const topPercent = Math.min(84, Math.max(8, (5 - popNorm) * 40 + 8));

                // Bubble Size: proportional to rating (4 to 5 stars -> 24px to 36px)
                const bubbleSize = Math.round(point.rating * 6);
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

          {/* X Axis Legend */}
          <View style={styles.scatterXAxis}>
            <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>₹0 (Free)</Text>
            <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>{formatINR(Math.round(maxFee / 2))}</Text>
            <Text style={[styles.scatterAxisLabel, { color: colors.textMuted }]}>{formatINR(maxFee)}</Text>
          </View>

          {/* Selected Bubble Callout Banner */}
          {selectedScatterPoint ? (
            <View
              style={[
                styles.calloutCard,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                },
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
                Entry Fee: {selectedScatterPoint.entryFee > 0 ? formatINR(selectedScatterPoint.entryFee) : 'Free'} •{' '}
                Popularity: {selectedScatterPoint.popularity}/5 • Rating: ★ {selectedScatterPoint.rating}
              </Text>
            </View>
          ) : (
            <Text style={[styles.calloutHint, { color: colors.textMuted }]}>
              Showing {scatterPoints.length} places in {preferences.city}. Bubble size = rating.
            </Text>
          )}
        </View>
      </ScrollView>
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
    paddingBottom: Spacing.xxl,
  },
  headerCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    ...Shadows.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerCity: {
    fontSize: 20,
  },
  headerSub: {
    marginTop: 2,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  cityPillText: {
    fontSize: 11,
  },
  insightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  insightCard: {
    width: (screenWidth - Spacing.lg * 2 - Spacing.md) / 2,
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    ...Shadows.sm,
    gap: 4,
  },
  insightIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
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
    fontWeight: '500',
  },
  chartCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    ...Shadows.sm,
    gap: Spacing.sm,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  chartTitle: {
    fontSize: 17,
  },
  chartSub: {
    marginBottom: Spacing.sm,
  },
  chartWrapper: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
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
  emptyNoticeText: {
    fontSize: 14,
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
  pieWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 14,
  },
  legendContainer: {
    gap: Spacing.sm,
    minWidth: 140,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  legendTextGroup: {
    flex: 1,
  },
  legendLabel: {
    fontSize: 12,
  },
  legendAmount: {
    fontSize: 11,
    fontWeight: '600',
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
    fontWeight: '600',
  },
  barPlaceDay: {
    fontSize: 10,
  },
  barTrack: {
    flex: 1,
    height: 14,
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
    fontWeight: '600',
  },
  inlineActionBtn: {
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineActionText: {
    fontSize: 12,
  },
  scatterPlotBox: {
    flexDirection: 'row',
    height: 160,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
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
    fontWeight: '500',
  },
  calloutCard: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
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
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  calloutCategoryText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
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
