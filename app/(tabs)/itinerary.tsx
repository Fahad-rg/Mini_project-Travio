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

import { AiPlanModal } from '@/components/AiPlanModal';
import { StopItem } from '@/components/StopItem';
import { SuggestionsCard } from '@/components/SuggestionsCard';
import { SummaryBar } from '@/components/SummaryBar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { WarningBanner } from '@/components/WarningBanner';
import { WeatherChip } from '@/components/WeatherChip';
import { Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { roadKm, travelMins } from '@/lib/distance';
import { formatINR } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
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

export default function ItineraryScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const summary = useTripSummary();
  const allPlaces = useCurrentPlaces();
  const placesMap = useMemo(
    () => new Map<string, Place>(allPlaces.map((p) => [p.id, p])),
    [allPlaces]
  );

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const addStop = useTripStore((state) => state.addStop);
  const reorderStops = useTripStore((state) => state.reorderStops);
  const removeStop = useTripStore((state) => state.removeStop);
  const moveStopToDay = useTripStore((state) => state.moveStopToDay);
  const setCustomVisitMins = useTripStore((state) => state.setCustomVisitMins);
  const setStops = useTripStore((state) => state.setStops);
  const applyOptimizedOrder = useTripStore(
    (state) => state.applyOptimizedOrder
  );

  const [activeDay, setActiveDay] = useState(1);
  const [optimizationResult, setOptimizationResult] =
    useState<OptimizationResult | null>(null);
  const [aiPlanModalVisible, setAiPlanModalVisible] = useState(false);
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

  const currentCity = useTripStore((state) => state.currentCity);

  useEffect(() => {
    let isMounted = true;
    const cityCoords =
      currentCity?.lat && currentCity?.lng
        ? { lat: currentCity.lat, lng: currentCity.lng }
        : undefined;

    fetchCityWeather(preferences.city, totalDays, false, cityCoords)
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
  }, [preferences.city, totalDays, currentCity]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const cityCoords =
        currentCity?.lat && currentCity?.lng
          ? { lat: currentCity.lat, lng: currentCity.lng }
          : undefined;

      const data = await fetchCityWeather(preferences.city, totalDays, true, cityCoords);
      setWeatherByDay(data);
    } catch {
      // Fail silently
    } finally {
      setRefreshing(false);
    }
  }, [preferences.city, totalDays, currentCity]);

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

  const handleApplyAiPlan = useCallback(
    (newStops: Stop[], mode: 'replace' | 'add') => {
      triggerHaptic('success');
      if (mode === 'replace') {
        setStops(newStops);
      } else {
        // Add to current itinerary: merge & deduplicate by (placeId, day)
        const combined = [...stops];
        for (const s of newStops) {
          if (!combined.some((c) => c.placeId === s.placeId && c.day === s.day)) {
            combined.push(s);
          }
        }
        setStops(combined);
      }
    },
    [setStops, stops]
  );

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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      {/* Day Tabs Bar (Day 1..N) with per-day mini summary */}
      <View
        style={[
          styles.daysTabBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daysScroll}
        >
          {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => {
            const isSelected = activeDay === d;
            const dayStopCount = stops.filter((s) => s.day === d).length;
            const daySummaryItem = summary.perDay.find((p) => p.day === d);
            const dayHours = daySummaryItem
              ? ((daySummaryItem.visitMins + daySummaryItem.travelMins) / 60).toFixed(1)
              : '0';

            return (
              <TouchableOpacity
                key={d}
                style={[
                  styles.dayTabPill,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerHaptic('light');
                  setActiveDay(d);
                }}
                accessibilityRole="button"
                accessibilityLabel={`View Day ${d}, ${dayStopCount} stops, ${formatINR(daySummaryItem?.cost ?? 0)}`}
              >
                <View style={styles.dayTabContent}>
                  <View style={styles.dayTabMainRow}>
                    <Text
                      style={[
                        styles.dayTabTitle,
                        { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                      ]}
                    >
                      Day {d}
                    </Text>
                    <View
                      style={[
                        styles.countBadge,
                        {
                          backgroundColor: isSelected
                            ? 'rgba(255, 255, 255, 0.25)'
                            : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.countBadgeText,
                          { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                        ]}
                      >
                        {dayStopCount}
                      </Text>
                    </View>
                  </View>

                  {dayStopCount > 0 && (
                    <Text
                      style={[
                        styles.dayTabMiniMeta,
                        {
                          color: isSelected
                            ? 'rgba(255, 255, 255, 0.85)'
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {formatINR(daySummaryItem?.cost ?? 0)} • {dayHours}h
                    </Text>
                  )}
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
              colors={[colors.primary]}
              tintColor={colors.primary}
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

          {/* AI Quick Generator Banner */}
          <TouchableOpacity
            style={[
              styles.emptyAiPlanCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.card,
              },
            ]}
            onPress={() => {
              triggerHaptic('light');
              setAiPlanModalVisible(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Plan your trip with AI in one sentence"
          >
            <View style={[styles.emptyAiIcon, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="sparkles" size={20} color={colors.accentDark} />
            </View>
            <View style={styles.emptyAiTextGroup}>
              <Text style={[Typography.bodyBold, { color: colors.textPrimary }]}>
                Plan with AI in One Sentence
              </Text>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                Describe your dream itinerary and let AI organize the best schedule
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <EmptyState
            icon="map-outline"
            title="No Stops Planned"
            description="You haven't added any attractions to your itinerary yet. Explore places or generate a full custom plan above."
            actionTitle="Explore Places"
            onActionPress={() => router.push('/(tabs)/discover')}
          />
        </ScrollView>
      ) : activeDayStops.length === 0 ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.emptyScrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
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
          <View style={styles.emptyWeatherContainer}>
            <WeatherChip weather={weatherByDay[activeDay]} day={activeDay} />
          </View>
          <EmptyState
            icon="calendar-outline"
            title={`Day ${activeDay} is Empty`}
            description={`Add places from Discover or move stops from other days to schedule Day ${activeDay}.`}
            actionTitle="Add Stops"
            onActionPress={() => router.push('/(tabs)/discover')}
          />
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
              colors={[colors.primary]}
              tintColor={colors.primary}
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
                    <Text style={[styles.dayHeading, { color: colors.textPrimary }]}>
                      Day {activeDay} Route
                    </Text>
                    <WeatherChip weather={weatherByDay[activeDay]} day={activeDay} />
                  </View>
                  <Text style={[styles.daySubheading, { color: colors.textSecondary }]}>
                    Drag handle to reorder stops •{' '}
                    {activeDaySummary ? `${activeDaySummary.km} km total` : ''}
                  </Text>
                </View>

                <View style={styles.dayActionsGroup}>
                  <TouchableOpacity
                    style={[
                      styles.aiPlanBtn,
                      {
                        backgroundColor: colors.surfaceAlt,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => {
                      triggerHaptic('light');
                      setAiPlanModalVisible(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Open AI Itinerary Planner"
                  >
                    <Ionicons
                      name="sparkles"
                      size={14}
                      color={colors.accentDark}
                    />
                    <Text style={[styles.aiPlanBtnText, { color: colors.textPrimary }]}>
                      AI Plan
                    </Text>
                  </TouchableOpacity>

                  {activeDayStops.length > 1 ? (
                    <TouchableOpacity
                      style={[
                        styles.optimizeBtn,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={handleOpenOptimization}
                      accessibilityRole="button"
                      accessibilityLabel="Optimize stops route order"
                    >
                      <Ionicons
                        name="swap-vertical"
                        size={15}
                        color={colors.primary}
                      />
                      <Text style={[styles.optimizeBtnText, { color: colors.primary }]}>
                        Optimize
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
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
            <View style={styles.modalHeader}>
              <View
                style={[
                  styles.sparkleIcon,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Ionicons
                  name="sparkles"
                  size={22}
                  color={colors.primary}
                />
              </View>
              <View style={styles.modalHeaderText}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                  Route Optimization
                </Text>
                <Text
                  style={[styles.modalSubtitle, { color: colors.textSecondary }]}
                >
                  Nearest-neighbour route comparison for Day {activeDay}
                </Text>
              </View>
            </View>

            {optimizationResult ? (
              <View
                style={[
                  styles.metricsComparison,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.compareBox}>
                  <Text
                    style={[styles.compareLabel, { color: colors.textSecondary }]}
                  >
                    Current Distance
                  </Text>
                  <Text
                    style={[styles.compareValue, { color: colors.textPrimary }]}
                  >
                    {optimizationResult.originalDistanceKm} km
                  </Text>
                </View>

                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color={colors.textSecondary}
                />

                <View
                  style={[
                    styles.compareBox,
                    styles.compareBoxOptimized,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[styles.compareLabel, { color: colors.primary }]}
                  >
                    Optimized
                  </Text>
                  <Text
                    style={[
                      styles.compareValue,
                      { color: colors.primary, fontWeight: '800' },
                    ]}
                  >
                    {optimizationResult.optimizedDistanceKm} km
                  </Text>
                </View>
              </View>
            ) : null}

            {optimizationResult && optimizationResult.savingsKm > 0 ? (
              <View
                style={[
                  styles.savingsPill,
                  { backgroundColor: colors.successLight },
                ]}
              >
                <Ionicons
                  name="trending-down"
                  size={16}
                  color={colors.success}
                />
                <Text style={[styles.savingsText, { color: colors.success }]}>
                  Saves {optimizationResult.savingsKm} km of road travel!
                </Text>
              </View>
            ) : (
              <Text
                style={[styles.optimalNotice, { color: colors.textSecondary }]}
              >
                Your current stop order is already optimal or near-optimal.
              </Text>
            )}

            {/* Suggested Order Preview */}
            <View style={styles.previewOrderContainer}>
              <Text
                style={[styles.previewTitle, { color: colors.textSecondary }]}
              >
                Suggested Stop Sequence:
              </Text>
              <ScrollView style={styles.previewScroll}>
                {optimizationResult?.suggestedStops.map((stop, idx) => {
                  const place = placesMap.get(stop.placeId);
                  return (
                    <View
                      key={stop.placeId}
                      style={[
                        styles.previewItem,
                        { borderBottomColor: colors.border },
                      ]}
                    >
                      <View
                        style={[
                          styles.previewBadge,
                          { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text style={styles.previewBadgeText}>{idx + 1}</Text>
                      </View>
                      <Text
                        style={[
                          styles.previewName,
                          { color: colors.textPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {place?.name ?? stop.placeId}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* Action Buttons */}
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setOptimizationResult(null)}
                style={{ flex: 1 }}
              />
              <Button
                title="Apply Order"
                variant="primary"
                icon="checkmark"
                onPress={handleApplyOptimization}
                style={{ flex: 1.5 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* AI Itinerary Planner Modal */}
      <AiPlanModal
        visible={aiPlanModalVisible}
        onClose={() => setAiPlanModalVisible(false)}
        onApplyPlan={handleApplyAiPlan}
        city={preferences.city}
        cityId={preferences.cityId}
        preferences={preferences}
        allPlaces={allPlaces}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  daysTabBar: {
    borderBottomWidth: 1,
    paddingVertical: Spacing.sm,
  },
  daysScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  dayTabPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.lg,
    borderWidth: 1,
    minHeight: 46,
    justifyContent: 'center',
  },
  dayTabContent: {
    gap: 2,
  },
  dayTabMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dayTabTitle: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  dayTabMiniMeta: {
    ...Typography.tiny,
    fontWeight: '500',
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.full,
  },
  countBadgeText: {
    ...Typography.tiny,
    fontWeight: '700',
  },
  bannerWrapper: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 130,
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
  dayHeading: {
    ...Typography.title,
  },
  daySubheading: {
    ...Typography.caption,
  },
  dayActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  aiPlanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    minHeight: 44,
  },
  aiPlanBtnText: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  optimizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    minHeight: 44,
  },
  optimizeBtnText: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  emptyScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: 130,
  },
  emptyAiPlanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  emptyAiIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAiTextGroup: {
    flex: 1,
    gap: 2,
  },
  emptyWeatherContainer: {
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  suggestionsWrapper: {
    marginBottom: Spacing.sm,
  },
  summaryBarWrapper: {
    position: 'absolute',
    bottom: Spacing.sm,
    left: Spacing.md,
    right: Spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.md,
    maxHeight: '85%',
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalHeaderText: {
    flex: 1,
    gap: 2,
  },
  modalTitle: {
    ...Typography.title,
  },
  modalSubtitle: {
    ...Typography.caption,
  },
  metricsComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
  },
  compareBox: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  compareBoxOptimized: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  compareLabel: {
    ...Typography.tiny,
    fontWeight: '600',
  },
  compareValue: {
    ...Typography.title,
  },
  savingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
  },
  savingsText: {
    ...Typography.caption,
    fontWeight: '700',
  },
  optimalNotice: {
    ...Typography.caption,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  previewOrderContainer: {
    gap: Spacing.xs,
  },
  previewTitle: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewScroll: {
    maxHeight: 150,
  },
  previewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  previewBadge: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewBadgeText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  previewName: {
    ...Typography.bodyMedium,
    fontWeight: '600',
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
});
