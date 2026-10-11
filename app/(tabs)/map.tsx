import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TripMap, TripMapRef } from '@/components/TripMap';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  DAY_COLORS,
  Radius,
  Shadows,
  Spacing,
  Typography,
  getDayColor,
  useThemeColors,
} from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces } from '@/lib/hooks';
import { fetchTripDayRoutes } from '@/lib/routing';
import { calculateTrip, formatDurationMins } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { LegOverride, Place, RouteOverrides, Stop } from '@/types';

export default function MapScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const mapRef = useRef<TripMapRef>(null);
  const allPlaces = useCurrentPlaces();

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const useRoadRoutes = useTripStore((state) => state.useRoadRoutes);
  const setRouteOverrides = useTripStore((state) => state.setRouteOverrides);
  const routeOverrides = useTripStore((state) => state.routeOverrides);
  const currentCity = useTripStore((state) => state.currentCity);
  const mapCenter = useMemo(
    () =>
      currentCity && currentCity.lat && currentCity.lng
        ? { lat: currentCity.lat, lng: currentCity.lng }
        : undefined,
    [currentCity]
  );

  // Selected day: null = All Days, 1..N = specific day
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [activeStopId, setActiveStopId] = useState<string | null>(null);
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);

  // Routing state
  const [routeGeometry, setRouteGeometry] = useState<[number, number][]>([]);
  const [isApproximateRoute, setIsApproximateRoute] = useState(false);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  const placesMap = useMemo(
    () => new Map<string, Place>(allPlaces.map((p) => [p.id, p])),
    [allPlaces]
  );

  // Filter stops by selected day
  const visibleStops = useMemo(() => {
    if (selectedDay === null) {
      return stops;
    }
    return stops.filter((s) => s.day === selectedDay);
  }, [stops, selectedDay]);

  // Asynchronously fetch routes whenever stops, preferences, or selected day changes
  useEffect(() => {
    let isCancelled = false;

    async function loadRoutes() {
      if (stops.length <= 1) {
        setRouteGeometry([]);
        setIsApproximateRoute(false);
        setRouteOverrides(undefined);
        return;
      }

      setIsLoadingRoute(true);

      try {
        const allLegs: Record<string, LegOverride> = {};
        const days = Array.from(new Set(stops.map((s) => s.day))).sort((a, b) => a - b);
        let combinedGeometry: [number, number][] = [];
        let anyApproximate = false;

        for (const day of days) {
          const dayStops = stops
            .filter((s) => s.day === day)
            .sort((a, b) => a.order - b.order);

          if (dayStops.length > 1) {
            const dayRoute = await fetchTripDayRoutes(
              dayStops,
              placesMap,
              preferences.travelMode
            );

            Object.assign(allLegs, dayRoute.legs);
            if (dayRoute.isApproximate) {
              anyApproximate = true;
            }

            if (selectedDay === null || selectedDay === day) {
              combinedGeometry.push(...dayRoute.fullGeometry);
            }
          }
        }

        if (isCancelled) return;

        setRouteGeometry(combinedGeometry);
        setIsApproximateRoute(anyApproximate);

        if (useRoadRoutes) {
          const overrides: RouteOverrides = { legs: allLegs };
          setRouteOverrides(overrides);
        }
      } catch {
        if (!isCancelled) {
          setIsApproximateRoute(true);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingRoute(false);
        }
      }
    }

    loadRoutes();

    return () => {
      isCancelled = true;
    };
  }, [stops, preferences.travelMode, selectedDay, useRoadRoutes, placesMap, setRouteOverrides]);

  // Compute live day summary for bottom sheet
  const daySummary = useMemo(() => {
    return calculateTrip(
      allPlaces,
      visibleStops,
      preferences,
      useRoadRoutes ? routeOverrides : undefined
    );
  }, [allPlaces, visibleStops, preferences, useRoadRoutes, routeOverrides]);

  // Days list for filter chips (1..days)
  const dayTabs = useMemo(() => {
    const list: Array<{ label: string; value: number | null }> = [
      { label: 'All Days', value: null },
    ];
    for (let d = 1; d <= preferences.days; d++) {
      list.push({ label: `Day ${d}`, value: d });
    }
    return list;
  }, [preferences.days]);

  const handleStopPress = (stop: Stop) => {
    triggerHaptic('selection');
    setActiveStopId(stop.placeId);
    mapRef.current?.focusStop(stop.placeId, stop.day);
  };

  const handleMarkerTap = (placeId: string, day: number) => {
    triggerHaptic('selection');
    setActiveStopId(placeId);
    if (selectedDay !== null && selectedDay !== day) {
      setSelectedDay(day);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Full-bleed Map */}
      <TripMap
        ref={mapRef}
        stops={visibleStops}
        places={allPlaces}
        city={preferences.city}
        center={mapCenter}
        selectedDay={selectedDay}
        routeGeometry={routeGeometry}
        isApproximateRoute={isApproximateRoute}
        activeStopId={activeStopId}
        onSelectStop={handleMarkerTap}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating Top Controls (Day Chips & Status) */}
      <SafeAreaView edges={['top']} style={styles.floatingTopContainer} pointerEvents="box-none">
        <View style={styles.topBarRow} pointerEvents="box-none">
          {/* City / Map Badge */}
          <View
            style={[
              styles.floatingHeaderPill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.md,
              },
            ]}
          >
            <Ionicons name="map" size={15} color={colors.primary} />
            <Text style={[styles.floatingHeaderTitle, { color: colors.textPrimary }]}>
              {preferences.city} Map
            </Text>
          </View>

          {/* Route Status Badge */}
          {stops.length > 1 && (
            <View
              style={[
                styles.routeStatusPill,
                {
                  backgroundColor: isApproximateRoute
                    ? colors.warningLight
                    : colors.primarySoft,
                  borderColor: isApproximateRoute
                    ? colors.warning
                    : colors.primary,
                  ...Shadows.sm,
                },
              ]}
            >
              {isLoadingRoute ? (
                <ActivityIndicator
                  size="small"
                  color={isApproximateRoute ? colors.warning : colors.primary}
                />
              ) : (
                <Ionicons
                  name={isApproximateRoute ? 'git-commit-outline' : 'navigate'}
                  size={14}
                  color={isApproximateRoute ? colors.warning : colors.primary}
                />
              )}
              <Text
                style={[
                  styles.routeStatusText,
                  {
                    color: isApproximateRoute ? colors.warning : colors.primary,
                  },
                ]}
              >
                {isLoadingRoute
                  ? 'Calculating...'
                  : isApproximateRoute
                  ? 'Approximate route'
                  : 'OSRM road route'}
              </Text>
            </View>
          )}
        </View>

        {/* Floating Day Selector Chips */}
        {preferences.days > 1 && (
          <View style={styles.chipsWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {dayTabs.map((tab) => {
                const isSelected = selectedDay === tab.value;
                const tabColor =
                  tab.value !== null ? getDayColor(tab.value) : colors.primary;

                return (
                  <TouchableOpacity
                    key={tab.label}
                    onPress={() => {
                      triggerHaptic('selection');
                      setSelectedDay(tab.value);
                    }}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: isSelected ? tabColor : colors.surface,
                        borderColor: isSelected ? tabColor : colors.border,
                        ...Shadows.sm,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Filter by ${tab.label}`}
                  >
                    {tab.value !== null && (
                      <View
                        style={[
                          styles.dayDot,
                          {
                            backgroundColor: isSelected ? '#FFFFFF' : tabColor,
                          },
                        ]}
                      />
                    )}
                    <Text
                      style={[
                        styles.dayChipText,
                        {
                          color: isSelected ? '#FFFFFF' : colors.textPrimary,
                          fontWeight: isSelected ? '700' : '600',
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </SafeAreaView>

      {/* Empty State Overlay */}
      {stops.length === 0 && (
        <View style={styles.emptyOverlay}>
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.lg,
              },
            ]}
          >
            <EmptyState
              icon="map-outline"
              title="No Stops Planned"
              description={`Add tourist places in ${preferences.city} to view interactive numbered pins, turn-by-turn road paths, and live travel estimates.`}
              actionTitle="Discover Places"
              onActionPress={() => router.push('/(tabs)/discover')}
            />
          </View>
        </View>
      )}

      {/* Floating Draggable Bottom Sheet with Stops List & Day Stats */}
      {visibleStops.length > 0 && (
        <SafeAreaView
          edges={['bottom']}
          style={styles.floatingBottomContainer}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.bottomSheetCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.lg,
              },
            ]}
          >
            {/* Collapse / Expand Handle */}
            <TouchableOpacity
              style={styles.sheetHandleArea}
              onPress={() => {
                triggerHaptic('light');
                setIsSheetCollapsed((prev) => !prev);
              }}
              accessibilityRole="button"
              accessibilityLabel={
                isSheetCollapsed ? 'Expand stops list' : 'Collapse stops list'
              }
            >
              <View
                style={[
                  styles.sheetHandleBar,
                  { backgroundColor: colors.border },
                ]}
              />
            </TouchableOpacity>

            {/* Sheet Header: Stats & Route Legend */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderTextGroup}>
                <Text
                  style={[
                    styles.sheetTitle,
                    { color: colors.textPrimary },
                  ]}
                >
                  {selectedDay === null ? 'All Days' : `Day ${selectedDay}`} Route
                </Text>
                <Text
                  style={[
                    styles.sheetStats,
                    { color: colors.textSecondary },
                  ]}
                >
                  {visibleStops.length} {visibleStops.length === 1 ? 'stop' : 'stops'} •{' '}
                  {daySummary.totalKm} km •{' '}
                  {formatDurationMins(daySummary.travelMins)} travel
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.viewItineraryBtn,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => router.push('/(tabs)/itinerary')}
                accessibilityRole="button"
                accessibilityLabel="View itinerary"
              >
                <Ionicons name="list" size={14} color={colors.primary} />
                <Text
                  style={[
                    styles.viewItineraryBtnText,
                    { color: colors.primary },
                  ]}
                >
                  Itinerary
                </Text>
              </TouchableOpacity>
            </View>

            {/* Horizontal Stops Sequence (hidden when collapsed) */}
            {!isSheetCollapsed && (
              <FlatList
                horizontal
                data={visibleStops}
                keyExtractor={(item) =>
                  `${item.placeId}-${item.day}-${item.order}`
                }
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.stopsListContent}
                renderItem={({ item, index }) => {
                  const place = placesMap.get(item.placeId);
                  if (!place) return null;

                  const isActive = activeStopId === item.placeId;
                  const pinColor = getDayColor(item.day);

                  return (
                    <TouchableOpacity
                      style={[
                        styles.stopChipCard,
                        {
                          backgroundColor: isActive
                            ? colors.primarySoft
                            : colors.surfaceAlt,
                          borderColor: isActive
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                      onPress={() => handleStopPress(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Focus ${place.name}`}
                    >
                      <View
                        style={[
                          styles.stopNumberBadge,
                          { backgroundColor: pinColor },
                        ]}
                      >
                        <Text style={styles.stopNumberText}>{index + 1}</Text>
                      </View>

                      <View style={styles.stopTextGroup}>
                        <Text
                          style={[
                            styles.stopName,
                            { color: colors.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {place.name}
                        </Text>
                        <Text
                          style={[
                            styles.stopMeta,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Day {item.day} •{' '}
                          {item.customVisitMins ?? place.avgVisitMins}m visit
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  floatingTopContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  topBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.xs,
  },
  floatingHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: 40,
  },
  floatingHeaderTitle: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  routeStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: 40,
  },
  routeStatusText: {
    ...Typography.tiny,
    fontWeight: '700',
  },
  chipsWrapper: {
    marginTop: 4,
  },
  chipsScroll: {
    gap: Spacing.xs,
    paddingVertical: 4,
  },
  dayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: 40,
  },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
  },
  dayChipText: {
    ...Typography.caption,
  },
  emptyOverlay: {
    position: 'absolute',
    top: 100,
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 15,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
  },
  floatingBottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  bottomSheetCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    paddingTop: 4,
    gap: Spacing.xs,
  },
  sheetHandleArea: {
    alignItems: 'center',
    paddingVertical: 6,
    width: '100%',
  },
  sheetHandleBar: {
    width: 36,
    height: 4,
    borderRadius: Radius.full,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 2,
  },
  sheetHeaderTextGroup: {
    flex: 1,
  },
  sheetTitle: {
    ...Typography.title2,
    fontWeight: '700',
  },
  sheetStats: {
    ...Typography.caption,
    marginTop: 1,
  },
  viewItineraryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: 34,
  },
  viewItineraryBtnText: {
    ...Typography.tiny,
    fontWeight: '700',
  },
  stopsListContent: {
    gap: Spacing.sm,
    paddingVertical: 4,
  },
  stopChipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minWidth: 160,
    maxWidth: 220,
    minHeight: 46,
  },
  stopNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  stopTextGroup: {
    flex: 1,
  },
  stopName: {
    ...Typography.bodyMedium,
    fontWeight: '700',
  },
  stopMeta: {
    ...Typography.tiny,
    marginTop: 1,
  },
});
