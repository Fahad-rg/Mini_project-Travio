import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from 'react-native-draggable-flatlist';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StopItem } from '@/components/StopItem';
import { SuggestionsCard } from '@/components/SuggestionsCard';
import { SummaryBar } from '@/components/SummaryBar';
import { WarningBanner } from '@/components/WarningBanner';
import { WeatherChip } from '@/components/WeatherChip';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import placesData from '@/data/places.json';
import { roadKm, travelMins } from '@/lib/distance';
import { triggerHaptic } from '@/lib/haptics';
import { useTripSummary } from '@/lib/hooks';
import { nearestNeighbourOrder } from '@/lib/optimize';
import { generateSuggestions } from '@/lib/suggestions';
import { fetchCityWeather } from '@/lib/weather';
import { useTripStore } from '@/store/tripStore';
import {
  DayWeather,
  OptimizationResult,
  Place,
  Stop,
  TripSuggestion,
} from '@/types';

const allPlaces = placesData as Place[];
const placesMap = new Map<string, Place>(allPlaces.map((p) => [p.id, p]));

export default function ItineraryScreen() {
  const router = useRouter();
  const summary = useTripSummary();

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const addStop = useTripStore((state) => state.addStop);
  const reorderStops = useTripStore((state) => state.reorderStops);
  const removeStop = useTripStore((state) => state.removeStop);
  const moveStopToDay = useTripStore((state) => state.moveStopToDay);
  const setCustomVisitMins = useTripStore((state) => state.setCustomVisitMins);
  const applyOptimizedOrder = useTripStore(
    (state) => state.applyOptimizedOrder
  );

  const [activeDay, setActiveDay] = useState(1);
  const [optimizationResult, setOptimizationResult] =
    useState<OptimizationResult | null>(null);
  const [weatherByDay, setWeatherByDay] = useState<Record<number, DayWeather>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [dismissedSuggestionIds, setDismissedSuggestionIds] = useState<string[]>([]);

  // Total days in trip
  const totalDays = Math.max(
    preferences.days,
    stops.reduce((max, s) => Math.max(max, s.day), 1)
  );

  // Stops for active day sorted by order
  const activeDayStops = useMemo(() => {
    return stops
      .filter((s) => s.day === activeDay)
      .sort((a, b) => a.order - b.order);
  }, [stops, activeDay]);

  // Day summary for active day
  const activeDaySummary = useMemo(() => {
    return summary.perDay.find((d) => d.day === activeDay);
  }, [summary, activeDay]);

  useEffect(() => {
    let isMounted = true;
    fetchCityWeather(preferences.city, totalDays)
      .then((data) => {
        if (isMounted) {
          setWeatherByDay(data);
        }
      })
      .catch(() => {
        // Fail silently per requirements
      });
    return () => {
      isMounted = false;
    };
  }, [preferences.city, totalDays]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await fetchCityWeather(preferences.city, totalDays, true);
      setWeatherByDay(data);
    } catch {
      // Fail silently
    } finally {
      setRefreshing(false);
    }
  }, [preferences.city, totalDays]);

  // Generate rule-based assist suggestions live from trip summary
  const allSuggestions = useMemo(() => {
    return generateSuggestions(
      allPlaces,
      stops,
      preferences,
      summary,
      weatherByDay
    );
  }, [stops, preferences, summary, weatherByDay]);

  const visibleSuggestions = useMemo(() => {
    return allSuggestions.filter((s) => !dismissedSuggestionIds.includes(s.id));
  }, [allSuggestions, dismissedSuggestionIds]);

  const handleApplySuggestion = useCallback(
    (suggestion: TripSuggestion) => {
      triggerHaptic('success');
      if (suggestion.type === 'REMOVE_LOW_VALUE') {
        const placeId = suggestion.placeId ?? suggestion.targetPlaceId;
        if (placeId) {
          removeStop(placeId, suggestion.day ?? activeDay);
        }
      } else if (suggestion.type === 'ADD_RECOMMENDED_PLACE') {
        const placeId = suggestion.targetPlaceId ?? suggestion.placeId;
        if (placeId) {
          addStop(placeId, suggestion.day ?? activeDay);
        }
      } else if (suggestion.type === 'SWAP_ORDER') {
        const day = suggestion.day ?? activeDay;
        const placeId = suggestion.placeId ?? suggestion.targetPlaceId;
        const dayStops = stops
          .filter((s) => s.day === day)
          .sort((a, b) => a.order - b.order);
        const idx = dayStops.findIndex((s) => s.placeId === placeId);
        if (idx > 0) {
          const reordered = [...dayStops];
          const temp = reordered[idx];
          reordered[idx] = reordered[idx - 1];
          reordered[idx - 1] = temp;
          reorderStops(day, reordered);
        }
      } else if (suggestion.type === 'RAIN_INDOOR') {
        router.push('/(tabs)/discover');
      }

      setDismissedSuggestionIds((prev) => [...prev, suggestion.id]);
    },
    [activeDay, addStop, removeStop, reorderStops, router, stops]
  );

  const handleDismissSuggestion = useCallback((id: string) => {
    triggerHaptic('light');
    setDismissedSuggestionIds((prev) => [...prev, id]);
  }, []);

  // Compute optimization recommendation
  const handleOpenOptimization = () => {
    if (activeDayStops.length <= 1) return;
    const result = nearestNeighbourOrder(activeDayStops, allPlaces);
    setOptimizationResult(result);
  };

  const handleApplyOptimization = () => {
    if (!optimizationResult) return;
    triggerHaptic('success');
    applyOptimizedOrder(activeDay, optimizationResult.suggestedStops);
    setOptimizationResult(null);
  };

  const renderStopItem = ({
    item,
    drag,
    isActive,
    getIndex,
  }: RenderItemParams<Stop>) => {
    const place = placesMap.get(item.placeId);
    if (!place) return null;

    const index = getIndex() ?? 0;
    const scheduled = activeDaySummary?.stops[index];
    const arrivalStr = scheduled?.arrival ?? '09:00';
    const departureStr = scheduled?.departure ?? '10:00';

    // Next leg distance & duration
    let nextLegKm: number | undefined;
    let nextLegMins: number | undefined;
    if (index < activeDayStops.length - 1) {
      const nextStop = activeDayStops[index + 1];
      const nextPlace = placesMap.get(nextStop.placeId);
      if (nextPlace) {
        nextLegKm = roadKm(place, nextPlace);
        nextLegMins = travelMins(nextLegKm, preferences.travelMode);
      }
    }

    return (
      <ScaleDecorator>
        <StopItem
          stop={item}
          place={place}
          orderNumber={index + 1}
          scheduledArrival={arrivalStr}
          scheduledDeparture={departureStr}
          nextLegKm={nextLegKm}
          nextLegMins={nextLegMins}
          totalDays={totalDays}
          drag={drag}
          isActive={isActive}
          onRemove={() => removeStop(place.id, activeDay)}
          onEditCustomMins={(customMins) =>
            setCustomVisitMins(place.id, activeDay, customMins)
          }
          onMoveToDay={(toDay) => moveStopToDay(place.id, activeDay, toDay)}
        />
      </ScaleDecorator>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Day Tabs Bar (Day 1..N) */}
      <View style={styles.daysTabBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daysScroll}
        >
          {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => {
            const isSelected = activeDay === d;
            const dayStopCount = stops.filter((s) => s.day === d).length;
            return (
              <TouchableOpacity
                key={d}
                style={[
                  styles.dayTabPill,
                  isSelected && styles.dayTabPillSelected,
                ]}
                onPress={() => {
                  triggerHaptic('light');
                  setActiveDay(d);
                }}
                accessibilityRole="button"
                accessibilityLabel={`View Day ${d}, ${dayStopCount} stops`}
              >
                <Text
                  style={[
                    styles.dayTabTitle,
                    isSelected && styles.dayTabTitleSelected,
                  ]}
                >
                  Day {d}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    isSelected && styles.countBadgeSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      isSelected && styles.countBadgeTextSelected,
                    ]}
                  >
                    {dayStopCount}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Warning Banner */}
      <View style={styles.bannerWrapper}>
        <WarningBanner warnings={summary.warnings} />
      </View>

      {/* Main Draggable List / Empty View */}
      {stops.length === 0 ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.emptyScrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.light.primary]}
              tintColor={Colors.light.primary}
            />
          }
        >
          {visibleSuggestions.length > 0 && (
            <View style={styles.suggestionsWrapper}>
              <SuggestionsCard
                suggestions={visibleSuggestions}
                onApplySuggestion={handleApplySuggestion}
                onDismissSuggestion={handleDismissSuggestion}
              />
            </View>
          )}
          <View style={styles.emptyContainer}>
            <Ionicons
              name="map-outline"
              size={56}
              color={Colors.light.textMuted}
            />
            <Text style={styles.emptyTitle}>No Stops Planned</Text>
            <Text style={styles.emptyText}>
              You haven't added any attractions to your itinerary yet. Explore
              places and add your favorites to build your custom schedule.
            </Text>
            <TouchableOpacity
              style={styles.discoverBtn}
              onPress={() => router.push('/(tabs)/discover')}
              accessibilityRole="button"
              accessibilityLabel="Discover attractions"
            >
              <Ionicons name="compass" size={18} color="#FFFFFF" />
              <Text style={styles.discoverBtnText}>Explore Places</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : activeDayStops.length === 0 ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.emptyScrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.light.primary]}
              tintColor={Colors.light.primary}
            />
          }
        >
          {visibleSuggestions.length > 0 && (
            <View style={styles.suggestionsWrapper}>
              <SuggestionsCard
                suggestions={visibleSuggestions}
                onApplySuggestion={handleApplySuggestion}
                onDismissSuggestion={handleDismissSuggestion}
              />
            </View>
          )}
          <View style={styles.emptyDayContainer}>
            <WeatherChip weather={weatherByDay[activeDay]} day={activeDay} />
            <Ionicons
              name="calendar-outline"
              size={48}
              color={Colors.light.textMuted}
            />
            <Text style={styles.emptyTitle}>Day {activeDay} is Empty</Text>
            <Text style={styles.emptyText}>
              Add places from Discover or move stops from other days to schedule
              Day {activeDay}.
            </Text>
            <TouchableOpacity
              style={styles.discoverBtn}
              onPress={() => router.push('/(tabs)/discover')}
              accessibilityRole="button"
              accessibilityLabel="Add places to Day"
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.discoverBtnText}>Add Stops</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <DraggableFlatList
          data={activeDayStops}
          keyExtractor={(item) => item.placeId}
          onDragEnd={({ data }) => {
            triggerHaptic('medium');
            reorderStops(activeDay, data);
          }}
          renderItem={renderStopItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.light.primary]}
              tintColor={Colors.light.primary}
            />
          }
          ListHeaderComponent={
            <View>
              {visibleSuggestions.length > 0 && (
                <View style={styles.suggestionsWrapper}>
                  <SuggestionsCard
                    suggestions={visibleSuggestions}
                    onApplySuggestion={handleApplySuggestion}
                    onDismissSuggestion={handleDismissSuggestion}
                  />
                </View>
              )}

              <View style={styles.dayHeaderRow}>
                <View style={styles.dayTitleGroup}>
                  <View style={styles.dayHeadingWithChip}>
                    <Text style={styles.dayHeading}>Day {activeDay} Route</Text>
                    <WeatherChip weather={weatherByDay[activeDay]} day={activeDay} />
                  </View>
                  <Text style={styles.daySubheading}>
                    Drag handle to reorder stops •{' '}
                    {activeDaySummary ? `${activeDaySummary.km} km total` : ''}
                  </Text>
                </View>

                {activeDayStops.length > 1 ? (
                  <TouchableOpacity
                    style={styles.optimizeBtn}
                    onPress={handleOpenOptimization}
                    accessibilityRole="button"
                    accessibilityLabel="Optimize stops route order"
                  >
                    <Ionicons
                      name="sparkles"
                      size={15}
                      color={Colors.light.primary}
                    />
                    <Text style={styles.optimizeBtnText}>Optimize</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          }
        />
      )}

      {/* Sticky Bottom Summary Bar */}
      <View style={styles.summaryBarWrapper}>
        <SummaryBar />
      </View>

      {/* Optimization Modal */}
      <Modal
        visible={Boolean(optimizationResult)}
        transparent
        animationType="fade"
        onRequestClose={() => setOptimizationResult(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.sparkleIcon}>
                <Ionicons
                  name="sparkles"
                  size={22}
                  color={Colors.light.primary}
                />
              </View>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>Route Optimization</Text>
                <Text style={styles.modalSubtitle}>
                  Nearest-neighbour route comparison for Day {activeDay}
                </Text>
              </View>
            </View>

            {optimizationResult ? (
              <View style={styles.metricsComparison}>
                <View style={styles.compareBox}>
                  <Text style={styles.compareLabel}>Current Distance</Text>
                  <Text style={styles.compareValue}>
                    {optimizationResult.originalDistanceKm} km
                  </Text>
                </View>

                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color={Colors.light.textMuted}
                />

                <View style={[styles.compareBox, styles.compareBoxOptimized]}>
                  <Text style={styles.compareLabel}>Optimized</Text>
                  <Text
                    style={[
                      styles.compareValue,
                      { color: Colors.light.primaryDark },
                    ]}
                  >
                    {optimizationResult.optimizedDistanceKm} km
                  </Text>
                </View>
              </View>
            ) : null}

            {optimizationResult && optimizationResult.savingsKm > 0 ? (
              <View style={styles.savingsPill}>
                <Ionicons
                  name="trending-down"
                  size={16}
                  color={Colors.light.success}
                />
                <Text style={styles.savingsText}>
                  Saves {optimizationResult.savingsKm} km of road travel!
                </Text>
              </View>
            ) : (
              <Text style={styles.optimalNotice}>
                Your current stop order is already optimal or near-optimal.
              </Text>
            )}

            {/* Suggested Order Preview */}
            <View style={styles.previewOrderContainer}>
              <Text style={styles.previewTitle}>Suggested Stop Sequence:</Text>
              <ScrollView style={styles.previewScroll}>
                {optimizationResult?.suggestedStops.map((stop, idx) => {
                  const place = placesMap.get(stop.placeId);
                  return (
                    <View key={stop.placeId} style={styles.previewItem}>
                      <View style={styles.previewBadge}>
                        <Text style={styles.previewBadgeText}>{idx + 1}</Text>
                      </View>
                      <Text style={styles.previewName} numberOfLines={1}>
                        {place?.name ?? stop.placeId}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* Action Buttons */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setOptimizationResult(null)}
                accessibilityRole="button"
                accessibilityLabel="Cancel optimization"
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyBtn}
                onPress={handleApplyOptimization}
                accessibilityRole="button"
                accessibilityLabel="Apply optimized stop order"
              >
                <Text style={styles.applyBtnText}>Apply Order</Text>
              </TouchableOpacity>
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
    backgroundColor: Colors.light.background,
  },
  daysTabBar: {
    backgroundColor: Colors.light.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    paddingVertical: Spacing.sm,
  },
  daysScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  dayTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
    minHeight: 40,
  },
  dayTabPillSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  dayTabTitle: {
    ...Typography.bodyMedium,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  dayTabTitleSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.border,
  },
  countBadgeSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  countBadgeText: {
    ...Typography.tiny,
    color: Colors.light.textSecondary,
  },
  countBadgeTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bannerWrapper: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 120,
    gap: Spacing.xs,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  dayTitleGroup: {
    flex: 1,
    marginRight: Spacing.sm,
    gap: 2,
  },
  dayHeadingWithChip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  suggestionsWrapper: {
    marginBottom: Spacing.sm,
  },
  emptyScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: 120,
  },
  dayHeading: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  daySubheading: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  optimizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.light.primarySubtle,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    minHeight: 38,
  },
  optimizeBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.primaryDark,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  emptyDayContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  emptyTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  discoverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    minHeight: 46,
  },
  discoverBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  summaryBarWrapper: {
    position: 'absolute',
    bottom: Spacing.sm,
    left: Spacing.md,
    right: Spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    gap: Spacing.md,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  sparkleIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.primarySubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalHeaderText: {
    flex: 1,
    gap: 2,
  },
  modalTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  metricsComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  compareBox: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  compareBoxOptimized: {
    backgroundColor: Colors.light.primarySubtle,
    borderRadius: Radius.sm,
    paddingVertical: 4,
  },
  compareLabel: {
    ...Typography.tiny,
    color: Colors.light.textSecondary,
  },
  compareValue: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  savingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.light.successLight,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
  },
  savingsText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.success,
  },
  optimalNotice: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  previewOrderContainer: {
    gap: Spacing.xs,
  },
  previewTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.textSecondary,
    textTransform: 'uppercase',
  },
  previewScroll: {
    maxHeight: 140,
  },
  previewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 4,
  },
  previewBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewBadgeText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  previewName: {
    ...Typography.bodyMedium,
    color: Colors.light.text,
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.md,
    paddingTop: Spacing.xs,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    ...Typography.bodyBold,
    color: Colors.light.textSecondary,
  },
  applyBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 10,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
});
