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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TripMap, TripMapRef } from '@/components/TripMap';
import { Colors, Radius, Spacing, Typography, getDayColor } from '@/constants/theme';
import placesData from '@/data/places.json';
import { triggerHaptic } from '@/lib/haptics';
import { fetchTripDayRoutes } from '@/lib/routing';
import { calculateTrip, formatDurationMins } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { LegOverride, Place, RouteOverrides, Stop } from '@/types';

const allPlaces = placesData as Place[];

export default function MapScreen() {
  const router = useRouter();
  const mapRef = useRef<TripMapRef>(null);

  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const useRoadRoutes = useTripStore((state) => state.useRoadRoutes);
  const setRouteOverrides = useTripStore((state) => state.setRouteOverrides);

  // Selected day: null = All Days, 1..N = specific day
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [activeStopId, setActiveStopId] = useState<string | null>(null);

  // Routing state
  const [routeGeometry, setRouteGeometry] = useState<[number, number][]>([]);
  const [isApproximateRoute, setIsApproximateRoute] = useState(false);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  const placesMap = useMemo(
    () => new Map<string, Place>(allPlaces.map((p) => [p.id, p])),
    []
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
        // Compute routes for all days to feed store routeOverrides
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

            // Only include in visible geometry if this day is visible
            if (selectedDay === null || selectedDay === day) {
              combinedGeometry.push(...dayRoute.fullGeometry);
            }
          }
        }

        if (isCancelled) return;

        setRouteGeometry(combinedGeometry);
        setIsApproximateRoute(anyApproximate);

        // If useRoadRoutes is enabled, persist leg overrides into the store
        if (useRoadRoutes) {
          const overrides: RouteOverrides = { legs: allLegs };
          setRouteOverrides(overrides);
        }
      } catch (e) {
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

  // Compute live day summary for bottom card
  const daySummary = useMemo(() => {
    return calculateTrip(allPlaces, visibleStops, preferences);
  }, [visibleStops, preferences]);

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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header & Day Selector Chips */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Route Map</Text>
            <Text style={styles.subtitle}>{preferences.city} • OpenStreetMap</Text>
          </View>

          {/* Route Status Badge */}
          {stops.length > 1 && (
            <View
              style={[
                styles.badge,
                isApproximateRoute ? styles.badgeWarning : styles.badgeSuccess,
              ]}
            >
              {isLoadingRoute ? (
                <ActivityIndicator
                  size="small"
                  color={
                    isApproximateRoute
                      ? Colors.light.warning
                      : Colors.light.primary
                  }
                />
              ) : (
                <Ionicons
                  name={isApproximateRoute ? 'alert-circle' : 'checkmark-circle'}
                  size={14}
                  color={
                    isApproximateRoute
                      ? Colors.light.warning
                      : Colors.light.primary
                  }
                />
              )}
              <Text
                style={[
                  styles.badgeText,
                  isApproximateRoute
                    ? styles.badgeTextWarning
                    : styles.badgeTextSuccess,
                ]}
              >
                {isLoadingRoute
                  ? 'Routing...'
                  : isApproximateRoute
                  ? 'Approximate route'
                  : 'Road route (OSRM)'}
              </Text>
            </View>
          )}
        </View>

        {/* Day Selector Chips */}
        {preferences.days > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {dayTabs.map((tab) => {
              const isSelected = selectedDay === tab.value;
              return (
                <Pressable
                  key={tab.label}
                  onPress={() => {
                    triggerHaptic('selection');
                    setSelectedDay(tab.value);
                  }}
                  style={[
                    styles.chip,
                    isSelected && styles.chipActive,
                  ]}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Map View */}
      <View style={styles.mapContainer}>
        <TripMap
          ref={mapRef}
          stops={visibleStops}
          places={allPlaces}
          city={preferences.city}
          selectedDay={selectedDay}
          routeGeometry={routeGeometry}
          isApproximateRoute={isApproximateRoute}
          activeStopId={activeStopId}
          onSelectStop={handleMarkerTap}
        />

        {/* Empty State Overlay */}
        {stops.length === 0 && (
          <View style={styles.emptyOverlay}>
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="map-outline" size={32} color={Colors.light.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Stops Planned</Text>
              <Text style={styles.emptyDesc}>
                Add tourist places in {preferences.city} to view interactive pins,
                turn-by-turn road paths, and travel estimates.
              </Text>
              <Pressable
                style={styles.emptyButton}
                onPress={() => router.push('/(tabs)/discover')}
              >
                <Ionicons name="compass" size={18} color="#FFFFFF" />
                <Text style={styles.emptyButtonText}>Discover Places</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* Bottom Card for the Visible Day */}
      {visibleStops.length > 0 && (
        <View style={styles.bottomCardContainer}>
          <View style={styles.bottomCard}>
            {/* Summary Metrics Bar */}
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardTitle}>
                  {selectedDay === null ? 'All Days' : `Day ${selectedDay}`} Stops
                </Text>
                <Text style={styles.cardStats}>
                  {visibleStops.length} {visibleStops.length === 1 ? 'place' : 'places'} •{' '}
                  {daySummary.totalKm} km road •{' '}
                  {formatDurationMins(daySummary.travelMins)} travel
                </Text>
              </View>

              {isApproximateRoute && (
                <View style={styles.approxBadgePill}>
                  <Text style={styles.approxBadgePillText}>Dashed = straight-line</Text>
                </View>
              )}
            </View>

            {/* Horizontal Stops List */}
            <FlatList
              horizontal
              data={visibleStops}
              keyExtractor={(item) => `${item.placeId}-${item.day}-${item.order}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.stopsListContent}
              renderItem={({ item, index }) => {
                const place = placesMap.get(item.placeId);
                if (!place) return null;

                const isActive = activeStopId === item.placeId;
                const pinColor = getDayColor(item.day);

                return (
                  <Pressable
                    style={[
                      styles.stopChipCard,
                      isActive && styles.stopChipCardActive,
                    ]}
                    onPress={() => handleStopPress(item)}
                  >
                    <View
                      style={[styles.stopNumberBadge, { backgroundColor: pinColor }]}
                    >
                      <Text style={styles.stopNumberText}>{index + 1}</Text>
                    </View>

                    <View style={styles.stopTextGroup}>
                      <Text style={styles.stopName} numberOfLines={1}>
                        {place.name}
                      </Text>
                      <Text style={styles.stopMeta}>
                        Day {item.day} • {item.customVisitMins ?? place.avgVisitMins}m
                      </Text>
                    </View>
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    backgroundColor: Colors.light.surface,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  badgeSuccess: {
    backgroundColor: Colors.light.primarySubtle,
    borderColor: Colors.light.primaryLight,
  },
  badgeWarning: {
    backgroundColor: Colors.light.warningLight,
    borderColor: '#FDE68A',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  badgeTextSuccess: {
    color: Colors.light.primary,
  },
  badgeTextWarning: {
    color: Colors.light.warning,
  },
  chipsScroll: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  chipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  chipText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.light.textInverse,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  emptyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(248, 250, 252, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    gap: Spacing.md,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  emptyDesc: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.xs,
    minHeight: 44,
  },
  emptyButtonText: {
    ...Typography.bodyBold,
    color: Colors.light.textInverse,
  },
  bottomCardContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? Spacing.sm : Spacing.md,
  },
  bottomCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    gap: Spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  cardStats: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  approxBadgePill: {
    backgroundColor: Colors.light.backgroundAlt,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  approxBadgePillText: {
    fontSize: 10,
    color: Colors.light.textMuted,
    fontWeight: '500',
  },
  stopsListContent: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  stopChipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.backgroundAlt,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    gap: Spacing.sm,
    minWidth: 160,
    maxWidth: 220,
    minHeight: 44,
  },
  stopChipCardActive: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primarySubtle,
  },
  stopNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  stopTextGroup: {
    flex: 1,
  },
  stopName: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.light.text,
  },
  stopMeta: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
});
