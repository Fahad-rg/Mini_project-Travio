import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayRouteSegment, TripMap, TripMapRef } from '@/components/TripMap';
import { EmptyState } from '@/components/ui/EmptyState';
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

  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [activeStopId, setActiveStopId] = useState<string | null>(null);
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);

  const [allDayRoutes, setAllDayRoutes] = useState<DayRouteSegment[]>([]);
  const [isApproximateRoute, setIsApproximateRoute] = useState(false);

  const dayRoutes = useMemo(() => {
    if (selectedDay === null) return allDayRoutes;
    return allDayRoutes.filter((seg) => seg.day === selectedDay);
  }, [allDayRoutes, selectedDay]);

  const placesMap = useMemo(
    () => new Map<string, Place>(allPlaces.map((p) => [p.id, p])),
    [allPlaces]
  );

  const visibleStops = useMemo(() => {
    if (selectedDay === null) {
      return stops;
    }
    return stops.filter((s) => s.day === selectedDay);
  }, [stops, selectedDay]);

  useEffect(() => {
    let isCancelled = false;

    async function loadRoutes() {
      if (stops.length <= 1) {
        setAllDayRoutes([]);
        setIsApproximateRoute(false);
        setRouteOverrides(undefined);
        return;
      }

      try {
        const allLegs: Record<string, LegOverride> = {};
        const days = Array.from(new Set(stops.map((s) => s.day))).sort((a, b) => a - b);

        const routeResults = await Promise.all(
          days.map(async (day) => {
            const dayStops = stops
              .filter((s) => s.day === day)
              .sort((a, b) => a.order - b.order);

            if (dayStops.length <= 1) {
              return null;
            }

            const dayRoute = await fetchTripDayRoutes(
              dayStops,
              placesMap,
              preferences.travelMode
            );
            return { day, dayRoute };
          })
        );

        if (isCancelled) return;

        const collectedSegments: DayRouteSegment[] = [];
        let anyApproximate = false;

        for (const item of routeResults) {
          if (!item) continue;
          Object.assign(allLegs, item.dayRoute.legs);
          if (item.dayRoute.isApproximate) {
            anyApproximate = true;
          }
          collectedSegments.push({
            day: item.day,
            color: getDayColor(item.day),
            geometry: item.dayRoute.fullGeometry,
            isApproximate: item.dayRoute.isApproximate,
          });
        }

        setAllDayRoutes(collectedSegments);
        setIsApproximateRoute(anyApproximate);

        if (useRoadRoutes) {
          const overrides: RouteOverrides = { legs: allLegs };
          setRouteOverrides(overrides);
        }
      } catch {
        if (!isCancelled) {
          setIsApproximateRoute(true);
        }
      }
    }

    loadRoutes();

    return () => {
      isCancelled = true;
    };
  }, [stops, preferences.travelMode, useRoadRoutes, placesMap, setRouteOverrides]);

  const daySummary = useMemo(() => {
    return calculateTrip(
      allPlaces,
      visibleStops,
      preferences,
      useRoadRoutes ? routeOverrides : undefined
    );
  }, [allPlaces, visibleStops, preferences, useRoadRoutes, routeOverrides]);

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
      <TripMap
        ref={mapRef}
        stops={visibleStops}
        places={allPlaces}
        city={preferences.city}
        center={mapCenter}
        selectedDay={selectedDay}
        dayRoutes={dayRoutes}
        isApproximateRoute={isApproximateRoute}
        activeStopId={activeStopId}
        onSelectStop={handleMarkerTap}
        style={StyleSheet.absoluteFill}
      />

      {/* Single Clean Floating Top Filter & Status Row */}
      <View style={styles.floatingTopContainer} pointerEvents="box-none">
        <View style={styles.topRow} pointerEvents="box-none">
          {preferences.days > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
              style={styles.chipsScrollWrap}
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
                        ...Shadows.md,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Filter by ${tab.label}`}
                  >
                    {tab.value !== null ? (
                      <View
                        style={[
                          styles.dayDot,
                          { backgroundColor: isSelected ? '#FFFFFF' : tabColor },
                        ]}
                      />
                    ) : null}
                    <Text
                      style={[
                        styles.dayChipText,
                        {
                          color: isSelected ? '#FFFFFF' : colors.textPrimary,
                          fontFamily: isSelected ? FontFamily.bold : FontFamily.semiBold,
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <View />
          )}
        </View>
      </View>

      {/* Empty State Overlay */}
      {stops.length === 0 ? (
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
              title="Map is Empty"
              description={`Add attractions in ${preferences.city} to see numbered pins, road routes, and travel estimates here.`}
              actionTitle="Discover Places"
              onActionPress={() => router.push('/(tabs)/discover')}
            />
          </View>
        </View>
      ) : null}

      {/* Floating Bottom Stops Dock */}
      {visibleStops.length > 0 ? (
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
              <View style={[styles.sheetHandleBar, { backgroundColor: colors.border }]} />
            </TouchableOpacity>

            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderTextGroup}>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                  {selectedDay === null ? 'All Days' : `Day ${selectedDay}`} · {visibleStops.length}{' '}
                  {visibleStops.length === 1 ? 'stop' : 'stops'}
                </Text>
                <Text style={[styles.sheetStats, { color: colors.textSecondary }]}>
                  {daySummary.totalKm} km · {formatDurationMins(daySummary.travelMins)} travel
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.viewItineraryBtn,
                  {
                    backgroundColor: colors.primarysoft,
                    borderColor: colors.primaryLight,
                  },
                ]}
                onPress={() => router.push('/(tabs)/itinerary')}
                accessibilityRole="button"
                accessibilityLabel="Open itinerary"
              >
                <Ionicons name="list" size={14} color={colors.primary} />
                <Text style={[styles.viewItineraryBtnText, { color: colors.primary }]}>
                  Itinerary
                </Text>
              </TouchableOpacity>
            </View>

            {!isSheetCollapsed ? (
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
                    <TouchableOpacity
                      style={[
                        styles.stopChipCard,
                        {
                          backgroundColor: isActive ? colors.primarysoft : colors.surfaceAlt,
                          borderColor: isActive ? pinColor : colors.border,
                        },
                      ]}
                      onPress={() => handleStopPress(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Focus ${place.name}`}
                    >
                      <View style={[styles.stopNumberBadge, { backgroundColor: pinColor }]}>
                        <Text style={styles.stopNumberText}>{index + 1}</Text>
                      </View>

                      <View style={styles.stopTextGroup}>
                        <Text
                          style={[styles.stopName, { color: colors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {place.name}
                        </Text>
                        <Text style={[styles.stopMeta, { color: colors.textSecondary }]}>
                          Day {item.day} · {item.customVisitMins ?? place.avgVisitMins}m
                        </Text>
                      </View>

                      {isActive ? (
                        <TouchableOpacity
                          onPress={() =>
                            router.push({
                              pathname: '/place-detail',
                              params: { placeId: place.id },
                            })
                          }
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel={`View details for ${place.name}`}
                        >
                          <Ionicons name="information-circle-outline" size={18} color={pinColor} />
                        </TouchableOpacity>
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
              />
            ) : null}
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  floatingTopContainer: {
    position: 'absolute',
    top: Spacing.sm,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  chipsScrollWrap: {
    flex: 1,
  },
  chipsScroll: {
    gap: Spacing.xs,
    paddingVertical: 2,
  },
  dayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  dayDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dayChipText: {
    fontSize: 12,
  },
  emptyOverlay: {
    position: 'absolute',
    top: 72,
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 15,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radius.card,
    padding: Spacing.md,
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
    maxWidth: Layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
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
    gap: Spacing.sm,
  },
  sheetHeaderTextGroup: {
    flex: 1,
  },
  sheetTitle: {
    ...Typography.title3,
    fontFamily: FontFamily.bold,
  },
  sheetStats: {
    ...Typography.caption,
    marginTop: 1,
  },
  viewItineraryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  viewItineraryBtnText: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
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
    minWidth: 168,
    maxWidth: 230,
    minHeight: 48,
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
    ...Typography.caption,
    fontFamily: FontFamily.bold,
    fontSize: 13,
  },
  stopMeta: {
    ...Typography.tiny,
    marginTop: 1,
  },
});
