import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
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

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import {
  getCostBreakdownDonut,
  getFeeVsPopularityScatter,
  getPlacesPerCategory,
  getTripInsights,
  getVisitTimePerPlaceBars,
  PlaceScatterPoint,
  TripInsights,
} from '@/lib/analytics';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
import { getCurrencySymbol } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place } from '@/types';

const screenWidth = Dimensions.get('window').width;

export default function AnalyticsScreen() {
  const router = useRouter();

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const tripSummary = useTripSummary();
  const allPlaces = useCurrentPlaces();
  const currencySymbol = getCurrencySymbol(preferences.currency);

  const [selectedScatterPoint, setSelectedScatterPoint] =
    useState<PlaceScatterPoint | null>(null);

  // 1. Places per category data
  const categoryBarData = useMemo(() => {
    return getPlacesPerCategory(allPlaces, preferences.city);
  }, [preferences.city]);

  // 2. Fee vs Popularity scatter points
  const scatterPoints = useMemo(() => {
    return getFeeVsPopularityScatter(allPlaces, preferences.city);
  }, [preferences.city]);

  // 3. Cost breakdown donut data
  const costDonutData = useMemo(() => {
    return getCostBreakdownDonut(tripSummary, preferences.currency);
  }, [tripSummary, preferences.currency]);

  // 4. Visit time per place data
  const visitTimeBars = useMemo(() => {
    return getVisitTimePerPlaceBars(stops, allPlaces);
  }, [stops]);

  // 5. Tourist Insight cards computation
  const insights: TripInsights = useMemo(() => {
    return getTripInsights(allPlaces, preferences.city, stops);
  }, [preferences.city, stops]);

  const maxFee = useMemo(() => {
    return Math.max(...scatterPoints.map((p) => p.entryFee), 100);
  }, [scatterPoints]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Summary Banner */}
        <View style={styles.headerCard}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerCity}>{preferences.city} Insights</Text>
              <Text style={styles.headerSub}>
                {preferences.days}-Day Itinerary • {stops.length} Stops Planned
              </Text>
            </View>
            <View style={styles.cityPill}>
              <Ionicons name="analytics" size={14} color={Colors.light.primary} />
              <Text style={styles.cityPillText}>Live Data</Text>
            </View>
          </View>
        </View>

        {/* 4 Insight Cards (2x2 Grid) */}
        <View style={styles.insightsGrid}>
          {/* 1. Cheapest Category */}
          <View style={styles.insightCard}>
            <View style={[styles.insightIcon, { backgroundColor: Colors.light.primarySubtle }]}>
              <Ionicons name="pricetag" size={20} color={Colors.light.primary} />
            </View>
            <Text style={styles.insightLabel}>Cheapest Category</Text>
            <Text style={styles.insightValue}>{insights.cheapestCategory.category}</Text>
            <Text style={styles.insightSub}>Avg {currencySymbol}{insights.cheapestCategory.avgFee} fee</Text>
          </View>

          {/* 2. Most Popular Free Place */}
          <View style={styles.insightCard}>
            <View style={[styles.insightIcon, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="sparkles" size={20} color="#D97706" />
            </View>
            <Text style={styles.insightLabel}>Top Free Attraction</Text>
            <Text style={styles.insightValue} numberOfLines={1}>
              {insights.mostPopularFreePlace?.name ?? 'None'}
            </Text>
            <Text style={styles.insightSub}>
              ★ {insights.mostPopularFreePlace?.rating ?? 0} • {insights.freePlacesCount} free in city
            </Text>
          </View>

          {/* 3. Best Value Place */}
          <View style={styles.insightCard}>
            <View style={[styles.insightIcon, { backgroundColor: '#EDE9FE' }]}>
              <Ionicons name="ribbon" size={20} color="#7C3AED" />
            </View>
            <Text style={styles.insightLabel}>Best Rating / {currencySymbol}</Text>
            <Text style={styles.insightValue} numberOfLines={1}>
              {insights.bestValuePlace?.name ?? 'N/A'}
            </Text>
            <Text style={styles.insightSub}>
              ★ {insights.bestValuePlace?.rating} • {currencySymbol}{insights.bestValuePlace?.entryFee}
            </Text>
          </View>

          {/* 4. Average Visit Time */}
          <View style={styles.insightCard}>
            <View style={[styles.insightIcon, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="time" size={20} color="#0284C7" />
            </View>
            <Text style={styles.insightLabel}>Avg Visit Duration</Text>
            <Text style={styles.insightValue}>{insights.averageVisitTimeMins} mins</Text>
            <Text style={styles.insightSub}>
              {stops.length > 0 ? 'Across your stops' : 'City average'}
            </Text>
          </View>
        </View>

        {/* Chart 1: Places per Category (Bar) */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="grid-outline" size={18} color={Colors.light.primary} />
            <Text style={styles.chartTitle}>Attractions by Category</Text>
          </View>
          <Text style={styles.chartSub}>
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
              xAxisColor={Colors.light.border}
              yAxisColor={Colors.light.border}
              yAxisTextStyle={styles.axisText}
              xAxisLabelTextStyle={styles.axisText}
              noOfSections={4}
              maxValue={Math.max(...categoryBarData.map((d) => d.value), 4)}
              height={180}
              width={screenWidth - 84}
              isAnimated
            />
          </View>
        </View>

        {/* Chart 2: Cost Breakdown of Current Trip (Donut) */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="pie-chart-outline" size={18} color={Colors.light.primary} />
            <Text style={styles.chartTitle}>Trip Cost Breakdown</Text>
          </View>
          <Text style={styles.chartSub}>
            Estimated {currencySymbol}{tripSummary.totalCost} total expense for your {preferences.days}-day tour
          </Text>

          {tripSummary.totalCost === 0 ? (
            <View style={styles.emptyChartNotice}>
              <Ionicons name="wallet-outline" size={32} color={Colors.light.textMuted} />
              <Text style={styles.emptyNoticeText}>No costs calculated yet.</Text>
              <Text style={styles.emptyNoticeSub}>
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
                      <Text style={styles.donutCenterLabel}>Total</Text>
                      <Text style={styles.donutCenterValue}>{currencySymbol}{tripSummary.totalCost}</Text>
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
                      <Text style={styles.legendLabel}>{slice.label}</Text>
                      <Text style={styles.legendAmount}>
                        {currencySymbol}{slice.value} ({slice.percentage}%)
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Chart 3: Visit Time Per Place (Horizontal Bars) */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="hourglass-outline" size={18} color={Colors.light.primary} />
            <Text style={styles.chartTitle}>Visit Duration per Stop</Text>
          </View>
          <Text style={styles.chartSub}>
            Estimated time spent exploring each planned place (in minutes)
          </Text>

          {visitTimeBars.length === 0 ? (
            <View style={styles.emptyChartNotice}>
              <Ionicons name="list-outline" size={32} color={Colors.light.textMuted} />
              <Text style={styles.emptyNoticeText}>No stops in itinerary</Text>
              <Pressable
                style={styles.inlineActionBtn}
                onPress={() => router.push('/(tabs)/discover')}
              >
                <Text style={styles.inlineActionText}>Add Places from Discover</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.horizontalBarsContainer}>
              {visitTimeBars.map((bar, idx) => (
                <View key={`${bar.fullName}-${bar.day}-${idx}`} style={styles.barRow}>
                  <View style={styles.barLabelGroup}>
                    <Text style={styles.barPlaceName} numberOfLines={1}>
                      {bar.fullName}
                    </Text>
                    <Text style={styles.barPlaceDay}>Day {bar.day}</Text>
                  </View>

                  <View style={styles.barTrack}>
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

                  <Text style={styles.barValueText}>{bar.value}m</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Chart 4: Entry Fee vs Popularity (Scatter / Bubble Plot) */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Ionicons name="stats-chart-outline" size={18} color={Colors.light.primary} />
            <Text style={styles.chartTitle}>Entry Fee vs Popularity</Text>
          </View>
          <Text style={styles.chartSub}>
            Tap any bubble to inspect place ticket fees, popularity score (1-5), and rating
          </Text>

          {/* Scatter Plot Visualizer */}
          <View style={styles.scatterPlotBox}>
            {/* Y Axis Legend */}
            <View style={styles.scatterYAxis}>
              <Text style={styles.scatterAxisLabel}>5★</Text>
              <Text style={styles.scatterAxisLabel}>4★</Text>
              <Text style={styles.scatterAxisLabel}>3★</Text>
            </View>

            {/* Grid Area with Bubbles */}
            <View style={styles.scatterGridArea}>
              {/* Horizontal Grid lines */}
              <View style={[styles.gridLine, { top: '0%' }]} />
              <View style={[styles.gridLine, { top: '50%' }]} />
              <View style={[styles.gridLine, { top: '100%' }]} />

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
                        borderColor: isSelected ? Colors.light.text : '#FFFFFF',
                        borderWidth: isSelected ? 3 : 2,
                        transform: [{ scale: isSelected ? 1.25 : 1 }],
                      },
                    ]}
                    onPress={() => {
                      triggerHaptic('selection');
                      setSelectedScatterPoint(point);
                    }}
                  />
                );
              })}
            </View>
          </View>

          {/* X Axis Legend */}
          <View style={styles.scatterXAxis}>
            <Text style={styles.scatterAxisLabel}>{currencySymbol}0 (Free)</Text>
            <Text style={styles.scatterAxisLabel}>{currencySymbol}{Math.round(maxFee / 2)}</Text>
            <Text style={styles.scatterAxisLabel}>{currencySymbol}{maxFee}</Text>
          </View>

          {/* Selected Bubble Callout Banner */}
          {selectedScatterPoint ? (
            <View style={styles.calloutCard}>
              <View style={styles.calloutHeader}>
                <Text style={styles.calloutTitle}>{selectedScatterPoint.name}</Text>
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
              <Text style={styles.calloutMeta}>
                Entry Fee: {selectedScatterPoint.entryFee > 0 ? `${currencySymbol}${selectedScatterPoint.entryFee}` : 'Free'} •{' '}
                Popularity: {selectedScatterPoint.popularity}/5 • Rating: ★ {selectedScatterPoint.rating}
              </Text>
            </View>
          ) : (
            <Text style={styles.calloutHint}>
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
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  headerCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerCity: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  headerSub: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.light.primarySubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.primaryLight,
  },
  cityPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  insightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  insightCard: {
    width: (screenWidth - Spacing.lg * 2 - Spacing.md) / 2,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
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
    ...Typography.caption,
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
  insightValue: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.light.text,
  },
  insightSub: {
    fontSize: 11,
    color: Colors.light.textMuted,
    fontWeight: '500',
  },
  chartCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    gap: Spacing.sm,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  chartTitle: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  chartSub: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.sm,
  },
  chartWrapper: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  axisText: {
    fontSize: 10,
    color: Colors.light.textMuted,
    fontWeight: '500',
  },
  emptyChartNotice: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptyNoticeText: {
    ...Typography.bodyBold,
    color: Colors.light.textSecondary,
  },
  emptyNoticeSub: {
    ...Typography.caption,
    color: Colors.light.textMuted,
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
    color: Colors.light.textMuted,
    fontWeight: '500',
  },
  donutCenterValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.light.text,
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
    ...Typography.caption,
    fontSize: 12,
    color: Colors.light.text,
  },
  legendAmount: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.textSecondary,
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
    color: Colors.light.text,
  },
  barPlaceDay: {
    fontSize: 10,
    color: Colors.light.textMuted,
  },
  barTrack: {
    flex: 1,
    height: 14,
    backgroundColor: Colors.light.backgroundAlt,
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
    color: Colors.light.textSecondary,
  },
  inlineActionBtn: {
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.light.primarySubtle,
    borderRadius: Radius.full,
  },
  inlineActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  scatterPlotBox: {
    flexDirection: 'row',
    height: 160,
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
    borderColor: Colors.light.border,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(226, 232, 240, 0.7)',
  },
  scatterBubble: {
    position: 'absolute',
    borderRadius: Radius.full,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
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
    color: Colors.light.textMuted,
    fontWeight: '500',
  },
  calloutCard: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.light.backgroundAlt,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  calloutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  calloutTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.light.text,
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
    color: Colors.light.textSecondary,
  },
  calloutHint: {
    fontSize: 11,
    color: Colors.light.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
});
