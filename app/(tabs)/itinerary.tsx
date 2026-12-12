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
import { TravelAdvisoriesCard } from '@/components/TravelAdvisoriesCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { WarningBanner } from '@/components/WarningBanner';
import { WeatherChip } from '@/components/WeatherChip';
import {
  FontFamily,
  Layout,
  Radius,
  Shadows,
  Spacing,
  Typography,
  getDayColor,
  useThemeColors,
} from '@/constants/theme';
import {
  buildTripAdvisories,
  fetchIndianPublicHolidays,
  PublicHoliday,
  TripAdvisory,
} from '@/lib/advisories';
import { roadKm, travelMins } from '@/lib/distance';
import {
  applyMoveStopToDaySlot,
  buildItineraryRows,
  buildRearrangePlan,
  ItineraryRow,
  resolveStopsAfterDrag,
} from '@/lib/dragDrop';
import { formatINR, formatTime12h } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces, useTripSummary } from '@/lib/hooks';
import { nearestNeighbourOrder } from '@/lib/optimize';
import { generateSuggestions } from '@/lib/suggestions';
import { formatDurationMins } from '@/lib/tripCalc';
import { fetchCityWeather } from '@/lib/weather';
import { useTripStore } from '@/store/tripStore';
import {
  DayWeather,
  OptimizationResult,
  Place,
  Stop,
  TripSuggestion,
} from '@/types';

const DRAG_SPRING_CONFIG = {
  damping: 24,
  mass: 0.3,
  stiffness: 250,
  overshootClamping: true,
};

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
  const currentCity = useTripStore((state) => state.currentCity);
  const addStop = useTripStore((state) => state.addStop);
  const reorderStops = useTripStore((state) => state.reorderStops);
  const removeStop = useTripStore((state) => state.removeStop);
  const moveStopToDay = useTripStore((state) => state.moveStopToDay);
  const setCustomVisitMins = useTripStore((state) => state.setCustomVisitMins);
  const setStops = useTripStore((state) => state.setStops);
  const applyOptimizedOrder = useTripStore(
    (state) => state.applyOptimizedOrder
  );

  const [optimizeTargetDay, setOptimizeTargetDay] = useState(1);
  const [optimizationResult, setOptimizationResult] =
    useState<OptimizationResult | null>(null);
  const [activeAdvisory, setActiveAdvisory] = useState<TripAdvisory | null>(null);
  const [aiPlanModalVisible, setAiPlanModalVisible] = useState(false);
  const [weatherByDay, setWeatherByDay] = useState<Record<number, DayWeather>>({});
  const [holidays, setHolidays] = useState<PublicHoliday[] | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);
  const [dismissedSuggestionIds, setDismissedSuggestionIds] = useState<string[]>([]);

  const totalDays = Math.max(
    preferences.days,
    stops.reduce((max, s) => Math.max(max, s.day), 1)
  );

  const allOrderedStops = useMemo(() => {
    return [...stops].sort((a, b) => a.day - b.day || a.order - b.order);
  }, [stops]);

  const distinctStopDays = useMemo(() => {
    return Array.from(new Set(allOrderedStops.map((s) => s.day)));
  }, [allOrderedStops]);

  const primaryDay = distinctStopDays[0] ?? 1;
  const showDaySectionHeaders = distinctStopDays.length > 1 || (allOrderedStops[0]?.day ?? 1) > 1;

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
        // Fail silently
      });

    const tripYear = preferences.startDate
      ? new Date(preferences.startDate).getFullYear()
      : new Date().getFullYear();
    const safeYear = Number.isFinite(tripYear) ? tripYear : new Date().getFullYear();

    fetchIndianPublicHolidays(safeYear)
      .then((list) => {
        if (isMounted) {
          setHolidays(list);
        }
      })
      .catch(() => {
        // Fail silently with built-in fallback
      });

    return () => {
      isMounted = false;
    };
  }, [preferences.city, totalDays, currentCity, preferences.startDate]);

  const advisories = useMemo(
    () =>
      buildTripAdvisories({
        stops: allOrderedStops,
        placesMap,
        preferences,
        weatherByDay,
        holidays,
        warnings: summary.warnings,
      }),
    [allOrderedStops, placesMap, preferences, weatherByDay, holidays, summary.warnings]
  );

  const rearrangePlan = useMemo(() => {
    if (!activeAdvisory || activeAdvisory.day === undefined) return null;
    return buildRearrangePlan({
      stops: allOrderedStops,
      sourceDay: activeAdvisory.day,
      targetPlaceId: activeAdvisory.placeId,
      placesMap,
      preferences,
    });
  }, [activeAdvisory, allOrderedStops, placesMap, preferences]);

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

  const allSuggestions = useMemo(() => {
    return generateSuggestions(
      allPlaces,
      stops,
      preferences,
      summary,
      weatherByDay
    );
  }, [allPlaces, stops, preferences, summary, weatherByDay]);

  const visibleSuggestions = useMemo(() => {
    return allSuggestions.filter((s) => !dismissedSuggestionIds.includes(s.id));
  }, [allSuggestions, dismissedSuggestionIds]);

  const handleApplySuggestion = useCallback(
    (suggestion: TripSuggestion) => {
      triggerHaptic('success');
      if (suggestion.type === 'REMOVE_LOW_VALUE') {
        const placeId = suggestion.placeId ?? suggestion.targetPlaceId;
        if (placeId) {
          removeStop(placeId, suggestion.day ?? primaryDay);
        }
      } else if (suggestion.type === 'ADD_RECOMMENDED_PLACE') {
        const placeId = suggestion.targetPlaceId ?? suggestion.placeId;
        if (placeId) {
          addStop(placeId, suggestion.day ?? primaryDay);
        }
      } else if (suggestion.type === 'SWAP_ORDER') {
        const day = suggestion.day ?? primaryDay;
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
    [primaryDay, addStop, removeStop, reorderStops, router, stops]
  );

  const handleDismissSuggestion = useCallback((id: string) => {
    triggerHaptic('light');
    setDismissedSuggestionIds((prev) => [...prev, id]);
  }, []);

  const handleOpenOptimization = useCallback(
    (dayToOptimize: number) => {
      const dayStops = allOrderedStops.filter((s) => s.day === dayToOptimize);
      if (dayStops.length <= 1) return;
      setOptimizeTargetDay(dayToOptimize);
      const result = nearestNeighbourOrder(dayStops, allPlaces);
      setOptimizationResult(result);
    },
    [allOrderedStops, allPlaces]
  );

  const handleOpenRearrange = useCallback((advisory: TripAdvisory) => {
    triggerHaptic('selection');
    setActiveAdvisory(advisory);
  }, []);

  const handleApplySameDayRearrange = useCallback(() => {
    if (!rearrangePlan) return;
    triggerHaptic('success');
    reorderStops(rearrangePlan.sourceDay, rearrangePlan.reorderedSameDayStops);
    setActiveAdvisory(null);
  }, [rearrangePlan, reorderStops]);

  const handleApplyMoveRearrange = useCallback(
    (targetDay: number, resultingDayStops: Stop[]) => {
      if (!rearrangePlan?.targetPlace) return;
      triggerHaptic('success');
      const nextStops = applyMoveStopToDaySlot(
        stops,
        rearrangePlan.targetPlace.id,
        rearrangePlan.sourceDay,
        targetDay,
        resultingDayStops
      );
      setStops(nextStops);
      setActiveAdvisory(null);
    },
    [rearrangePlan, setStops, stops]
  );

  const handlePressPlace = useCallback(
    (placeId: string) => {
      router.push({
        pathname: '/place-detail',
        params: { placeId },
      });
    },
    [router]
  );

  const handleApplyOptimization = () => {
    if (!optimizationResult) return;
    triggerHaptic('success');
    applyOptimizedOrder(optimizeTargetDay, optimizationResult.suggestedStops);
    setOptimizationResult(null);
  };

  const handleApplyAiPlan = useCallback(
    (newStops: Stop[], mode: 'replace' | 'add') => {
      triggerHaptic('success');
      if (mode === 'replace') {
        setStops(newStops);
      } else {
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

  const dayStopsByDay = useMemo(() => {
    const map = new Map<number, Stop[]>();
    for (const s of allOrderedStops) {
      const list = map.get(s.day);
      if (list) {
        list.push(s);
      } else {
        map.set(s.day, [s]);
      }
    }
    return map;
  }, [allOrderedStops]);

  const perDaySummary = summary.perDay;
  const daySummaryByDay = useMemo(() => {
    const map = new Map<number, (typeof perDaySummary)[number]>();
    for (const d of perDaySummary) {
      map.set(d.day, d);
    }
    return map;
  }, [perDaySummary]);

  const { rows: itineraryRows } = useMemo(
    () => buildItineraryRows(allOrderedStops, totalDays),
    [allOrderedStops, totalDays]
  );

  const renderItineraryRow = useCallback(
    ({ item, drag, isActive }: RenderItemParams<ItineraryRow>) => {
      if (item.kind === 'day_header') {
        const dayStops = dayStopsByDay.get(item.day) ?? [];
        const daySummary = daySummaryByDay.get(item.day);
        const dayColor = getDayColor(item.day);
        const dayTimeStr = daySummary
          ? formatDurationMins(daySummary.visitMins + daySummary.travelMins)
          : '0m';

        return (
          <View style={styles.constrainedItem}>
            <View
              style={[
                styles.sectionDayBar,
                { borderBottomColor: colors.borderLight },
              ]}
            >
              <View style={styles.sectionDayLeft}>
                <View style={[styles.sectionDayPill, { backgroundColor: dayColor }]}>
                  <Text style={styles.sectionDayPillText}>Day {item.day}</Text>
                </View>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {dayStops.length} {dayStops.length === 1 ? 'stop' : 'stops'} ·{' '}
                  {formatINR(daySummary?.cost ?? 0)} · {dayTimeStr}
                </Text>
              </View>
              <View style={styles.sectionDayRight}>
                <WeatherChip weather={weatherByDay[item.day]} day={item.day} />
                {dayStops.length > 1 ? (
                  <TouchableOpacity
                    style={[
                      styles.miniOptimizeBtn,
                      { backgroundColor: colors.primarysoft, borderColor: colors.primaryLight },
                    ]}
                    onPress={() => handleOpenOptimization(item.day)}
                    accessibilityRole="button"
                    accessibilityLabel={`Optimize Day ${item.day} route`}
                  >
                    <Ionicons name="swap-vertical" size={13} color={colors.primary} />
                    <Text style={[Typography.tiny, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                      Optimize
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {dayStops.length === 0 ? (
              <View
                style={[
                  styles.emptyDayDropZone,
                  {
                    borderColor: dayColor + '55',
                    backgroundColor: colors.surfaceAlt,
                  },
                ]}
              >
                <Ionicons name="move-outline" size={14} color={dayColor} />
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  Drag any place below this header to add it to Day {item.day}
                </Text>
              </View>
            ) : null}
          </View>
        );
      }

      const stop = item.stop;
      const place = placesMap.get(stop.placeId);
      if (!place) return null;

      const dayStops = dayStopsByDay.get(stop.day) ?? [];
      const dayIndex = dayStops.findIndex((s) => s.placeId === stop.placeId);
      const daySummary = daySummaryByDay.get(stop.day);
      const scheduled = daySummary?.stops[dayIndex];
      const arrivalStr = scheduled?.arrival ?? '09:00';
      const departureStr = scheduled?.departure ?? '10:00';

      let nextLegKm: number | undefined;
      let nextLegMins: number | undefined;
      if (dayIndex >= 0 && dayIndex < dayStops.length - 1) {
        const nextStop = dayStops[dayIndex + 1];
        const nextPlace = placesMap.get(nextStop.placeId);
        const nextScheduled = daySummary?.stops[dayIndex + 1];
        if (nextPlace) {
          nextLegKm = nextScheduled?.distanceKmFromPrev ?? roadKm(place, nextPlace);
          nextLegMins =
            nextScheduled?.travelMinsFromPrev ??
            travelMins(nextLegKm, preferences.travelMode);
        }
      }

      return (
        <ScaleDecorator activeScale={1.02}>
          <View style={styles.constrainedItem}>
            <StopItem
              stop={stop}
              place={place}
              orderNumber={dayIndex + 1}
              scheduledArrival={arrivalStr}
              scheduledDeparture={departureStr}
              nextLegKm={nextLegKm}
              nextLegMins={nextLegMins}
              totalDays={totalDays}
              drag={drag}
              isActive={isActive}
              onPressPlace={handlePressPlace}
              onRemove={removeStop}
              onEditCustomMins={setCustomVisitMins}
              onMoveToDay={moveStopToDay}
            />
          </View>
        </ScaleDecorator>
      );
    },
    [
      colors.borderLight,
      colors.primary,
      colors.primaryLight,
      colors.primarysoft,
      colors.surfaceAlt,
      colors.textSecondary,
      dayStopsByDay,
      daySummaryByDay,
      handleOpenOptimization,
      handlePressPlace,
      moveStopToDay,
      placesMap,
      preferences.travelMode,
      removeStop,
      setCustomVisitMins,
      totalDays,
      weatherByDay,
    ]
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      {/* Main Content (all stops unified in Itinerary without top day-tabs bar) */}
      {allOrderedStops.length === 0 ? (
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
          <View style={styles.constrainedItem}>
            <WarningBanner warnings={summary.warnings} />

            {visibleSuggestions.length > 0 ? (
              <SuggestionsCard
                suggestions={visibleSuggestions}
                onApplySuggestion={handleApplySuggestion}
                onDismissSuggestion={handleDismissSuggestion}
              />
            ) : null}

            {/* AI Quick Generator Card */}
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
                <Text style={[Typography.bodyBold, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                  Generate with AI
                </Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  Describe your ideal trip in one sentence and preview live costs
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </TouchableOpacity>

            <EmptyState
              icon="map-outline"
              title="No Stops Yet"
              description="Add places you'd like to visit from Discover, or let AI draft a starter plan for you to customize."
              actionTitle="Browse Places"
              onActionPress={() => router.push('/(tabs)/discover')}
            />
          </View>
        </ScrollView>
      ) : (
        <DraggableFlatList
          data={itineraryRows}
          keyExtractor={(item) => item.key}
          containerStyle={styles.listContainer}
          style={styles.listContainer}
          activationDistance={6}
          autoscrollSpeed={220}
          autoscrollThreshold={64}
          dragItemOverflow
          animationConfig={DRAG_SPRING_CONFIG}
          removeClippedSubviews={false}
          onDragEnd={({ data, from, to }) => {
            triggerHaptic('medium');
            const nextStops = resolveStopsAfterDrag(data, from, to);
            setStops(nextStops);
          }}
          renderItem={renderItineraryRow}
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
            <View style={styles.constrainedItem}>
              <WarningBanner warnings={summary.warnings} />

              {visibleSuggestions.length > 0 ? (
                <SuggestionsCard
                  suggestions={visibleSuggestions}
                  onApplySuggestion={handleApplySuggestion}
                  onDismissSuggestion={handleDismissSuggestion}
                />
              ) : null}

              <TravelAdvisoriesCard
                advisories={advisories}
                onPressRearrange={handleOpenRearrange}
              />

              {/* Clean Unified Itinerary Header + Actions */}
              <View style={styles.dayHeaderCard}>
                <View style={styles.dayTitleTopRow}>
                  <View style={styles.dayTitleLeft}>
                    <Text style={[styles.dayHeading, { color: colors.textPrimary }]}>
                      Your Itinerary
                    </Text>
                    <Text style={[styles.daySubheading, { color: colors.textSecondary }]}>
                      {allOrderedStops.length} {allOrderedStops.length === 1 ? 'stop' : 'stops'} ·{' '}
                      {summary.totalKm} km · Drag ≡ to reorder
                    </Text>
                  </View>

                  {!showDaySectionHeaders ? (
                    <WeatherChip weather={weatherByDay[primaryDay]} day={primaryDay} />
                  ) : null}
                </View>

                <View style={styles.dayActionsRow}>
                  <TouchableOpacity
                    style={[
                      styles.actionPill,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => {
                      triggerHaptic('light');
                      setAiPlanModalVisible(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Open Smart Trip Builder"
                  >
                    <Ionicons name="compass-outline" size={14} color={colors.primary} />
                    <Text style={[styles.actionPillText, { color: colors.textPrimary }]}>
                      Smart Plan
                    </Text>
                  </TouchableOpacity>

                  {!showDaySectionHeaders && allOrderedStops.length > 1 ? (
                    <TouchableOpacity
                      style={[
                        styles.actionPill,
                        {
                          backgroundColor: colors.primarysoft,
                          borderColor: colors.primaryLight,
                        },
                      ]}
                      onPress={() => handleOpenOptimization(primaryDay)}
                      accessibilityRole="button"
                      accessibilityLabel="Optimize stops route order"
                    >
                      <Ionicons name="swap-vertical" size={14} color={colors.primary} />
                      <Text style={[styles.actionPillText, { color: colors.primary }]}>
                        Optimize Route
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          }
        />
      )}

      {/* Compact Sticky Summary Bar */}
      <View style={styles.summaryBarWrapper} pointerEvents="box-none">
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
                ...Shadows.lg,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={[styles.sparkleIcon, { backgroundColor: colors.primarysoft }]}>
                <Ionicons name="swap-vertical" size={20} color={colors.primary} />
              </View>
              <View style={styles.modalHeaderText}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                  Optimize Day {optimizeTargetDay} Route
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  Nearest-neighbour travel comparison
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
                  <Text style={[styles.compareLabel, { color: colors.textSecondary }]}>
                    Current
                  </Text>
                  <Text style={[styles.compareValue, { color: colors.textPrimary }]}>
                    {optimizationResult.originalDistanceKm} km
                  </Text>
                </View>

                <Ionicons name="arrow-forward" size={18} color={colors.textMuted} />

                <View
                  style={[
                    styles.compareBox,
                    styles.compareBoxOptimized,
                    {
                      backgroundColor: colors.primarysoft,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.compareLabel, { color: colors.primary }]}>
                    Suggested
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
              <View style={[styles.savingsPill, { backgroundColor: colors.successLight }]}>
                <Ionicons name="trending-down" size={16} color={colors.success} />
                <Text style={[styles.savingsText, { color: colors.success }]}>
                  Saves {optimizationResult.savingsKm} km of road travel
                </Text>
              </View>
            ) : (
              <Text style={[styles.optimalNotice, { color: colors.textSecondary }]}>
                Your current stop order is already optimal.
              </Text>
            )}

            <View style={styles.previewOrderContainer}>
              <Text style={[styles.previewTitle, { color: colors.textSecondary }]}>
                Suggested Sequence
              </Text>
              <ScrollView style={styles.previewScroll}>
                {optimizationResult?.suggestedStops.map((stop, idx) => {
                  const place = placesMap.get(stop.placeId);
                  return (
                    <View
                      key={stop.placeId}
                      style={[
                        styles.previewItem,
                        { borderBottomColor: colors.borderLight },
                      ]}
                    >
                      <View
                        style={[
                          styles.previewBadge,
                          { backgroundColor: getDayColor(optimizeTargetDay) },
                        ]}
                      >
                        <Text style={styles.previewBadgeText}>{idx + 1}</Text>
                      </View>
                      <Text
                        style={[styles.previewName, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {place?.name ?? stop.placeId}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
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

      <AiPlanModal
        visible={aiPlanModalVisible}
        onClose={() => setAiPlanModalVisible(false)}
        onApplyPlan={handleApplyAiPlan}
        city={preferences.city}
        cityId={preferences.cityId}
        preferences={preferences}
        allPlaces={allPlaces}
      />

      {/* Live Advisory Rearrange Modal */}
      <Modal
        visible={Boolean(activeAdvisory && rearrangePlan)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveAdvisory(null)}
      >
        <View style={styles.modalOverlay}>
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
            <View style={styles.modalHeader}>
              <View style={[styles.sparkleIcon, { backgroundColor: colors.warningLight }]}>
                <Ionicons name="swap-horizontal" size={20} color={colors.warning} />
              </View>
              <View style={styles.modalHeaderText}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                  Rearrange Stop
                </Text>
                <Text
                  style={[styles.modalSubtitle, { color: colors.textSecondary }]}
                  numberOfLines={2}
                >
                  {activeAdvisory?.title}
                </Text>
              </View>
            </View>

            {activeAdvisory ? (
              <View
                style={[
                  styles.advisorySummaryBox,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {activeAdvisory.description}
                </Text>
              </View>
            ) : null}

            {rearrangePlan ? (
              <ScrollView style={styles.rearrangeScroll} contentContainerStyle={styles.rearrangeStack}>
                {rearrangePlan.sameDayImproves ? (
                  <View
                    style={[
                      styles.rearrangeOptionCard,
                      {
                        backgroundColor: colors.primarysoft,
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <View style={styles.rearrangeOptionHeader}>
                      <Text style={[Typography.bodyBold, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                        Reorder Day {rearrangePlan.sourceDay} by Opening Hours
                      </Text>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                        Fixes timing order inside Day {rearrangePlan.sourceDay} without changing other days.
                        Finish by {formatTime12h(
                          `${String(Math.floor(rearrangePlan.reorderedSameDayScore.finishMins / 60) % 24).padStart(2, '0')}:${String(rearrangePlan.reorderedSameDayScore.finishMins % 60).padStart(2, '0')}`
                        )}.
                      </Text>
                    </View>
                    <Button
                      title={`Apply Day ${rearrangePlan.sourceDay} Order`}
                      variant="primary"
                      icon="checkmark"
                      onPress={handleApplySameDayRearrange}
                    />
                  </View>
                ) : null}

                {rearrangePlan.targetPlace && rearrangePlan.moveOptions.length > 0 ? (
                  <View style={styles.moveSection}>
                    <Text style={[styles.previewTitle, { color: colors.textSecondary }]}>
                      Move {rearrangePlan.targetPlace.name} to another day (other days stay untouched)
                    </Text>
                    {rearrangePlan.moveOptions.map((opt) => {
                      const statusLabel = !opt.isOpenOnDay
                        ? `Closed (${opt.weekdayName})`
                        : opt.fitsTiming
                        ? `${opt.weekdayName} · Open & fits schedule`
                        : `${opt.weekdayName} · Open`;
                      const isRecommended = opt.isOpenOnDay && opt.fitsTiming;
                      return (
                        <TouchableOpacity
                          key={opt.targetDay}
                          style={[
                            styles.moveOptionBtn,
                            {
                              backgroundColor: isRecommended
                                ? colors.successLight
                                : colors.surfaceAlt,
                              borderColor: isRecommended ? colors.success : colors.border,
                            },
                          ]}
                          onPress={() =>
                            handleApplyMoveRearrange(opt.targetDay, opt.resultingDayStops)
                          }
                          activeOpacity={0.75}
                          accessibilityRole="button"
                          accessibilityLabel={`Move ${rearrangePlan.targetPlace?.name ?? 'stop'} to Day ${opt.targetDay}`}
                        >
                          <View
                            style={[
                              styles.previewBadge,
                              { backgroundColor: getDayColor(opt.targetDay) },
                            ]}
                          >
                            <Text style={styles.previewBadgeText}>{opt.targetDay}</Text>
                          </View>
                          <View style={styles.moveOptionText}>
                            <Text style={[Typography.bodyMedium, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                              Move to Day {opt.targetDay}
                            </Text>
                            <Text style={[Typography.caption, { color: isRecommended ? colors.success : colors.textSecondary }]}>
                              {statusLabel}
                            </Text>
                          </View>
                          <Ionicons name="arrow-forward" size={16} color={colors.primary} />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : null}

                {!rearrangePlan.sameDayImproves && rearrangePlan.moveOptions.length === 0 ? (
                  <Text style={[styles.optimalNotice, { color: colors.textSecondary }]}>
                    You can edit a stop&apos;s visit duration or remove a stop on Day {rearrangePlan.sourceDay} to create extra time.
                  </Text>
                ) : null}
              </ScrollView>
            ) : null}

            <Button
              title="Keep As Is"
              variant="outline"
              onPress={() => setActiveAdvisory(null)}
            />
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
  sectionDayBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    paddingBottom: Spacing.xs + 2,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
    borderBottomWidth: 1,
  },
  sectionDayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sectionDayPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  sectionDayPillText: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    color: '#FFFFFF',
  },
  sectionDayRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  miniOptimizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  constrainedItem: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
  },
  listContainer: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 112,
  },
  dayHeaderCard: {
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  dayTitleTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  dayTitleLeft: {
    gap: 2,
    flex: 1,
    minWidth: 180,
  },
  dayHeading: {
    ...Typography.title,
    fontFamily: FontFamily.extraBold,
  },
  daySubheading: {
    ...Typography.caption,
  },
  dayActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 36,
  },
  actionPillText: {
    ...Typography.caption,
    fontFamily: FontFamily.bold,
  },
  emptyScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 112,
  },
  emptyAiPlanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.card,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  emptyAiIcon: {
    width: 42,
    height: 42,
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
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  summaryBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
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
    maxWidth: 420,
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
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalHeaderText: {
    flex: 1,
    gap: 2,
  },
  modalTitle: {
    ...Typography.title2,
    fontFamily: FontFamily.bold,
  },
  modalSubtitle: {
    ...Typography.caption,
  },
  metricsComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
  },
  compareBox: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  compareBoxOptimized: {
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  compareLabel: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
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
    fontFamily: FontFamily.bold,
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
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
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
    fontFamily: FontFamily.semiBold,
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  emptyDayDropZone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  advisorySummaryBox: {
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  rearrangeScroll: {
    maxHeight: 260,
  },
  rearrangeStack: {
    gap: Spacing.sm,
  },
  rearrangeOptionCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  rearrangeOptionHeader: {
    gap: 3,
  },
  moveSection: {
    gap: Spacing.xs + 2,
  },
  moveOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  moveOptionText: {
    flex: 1,
    gap: 1,
  },
});
