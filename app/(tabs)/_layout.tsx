import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';
import { useTripStore } from '@/store/tripStore';

export default function TabLayout() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 8);
  const currentCityStore = useTripStore((state) => state.currentCity);
  const preferences = useTripStore((state) => state.preferences);
  const savedCount = useTripStore((state) => state.savedTrips.length);

  const cityName = currentCityStore?.name || preferences.city || 'Mysuru';

  const renderCityPill = () => (
    <TouchableOpacity
      style={[
        styles.cityHeaderBtn,
        {
          backgroundColor: colors.primarysoft,
          borderColor: colors.primaryLight,
        },
      ]}
      onPress={() => {
        triggerHaptic('selection');
        router.push('/preferences');
      }}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`Edit trip setup: ${cityName}, ${preferences.days} days`}
    >
      <Ionicons name="location" size={13} color={colors.primary} />
      <Text
        style={[
          Typography.caption,
          styles.cityHeaderBtnText,
          { color: colors.primary, fontFamily: FontFamily.bold },
        ]}
        numberOfLines={1}
      >
        {cityName} · {preferences.days}d
      </Text>
      <Ionicons name="chevron-down" size={12} color={colors.primary} />
    </TouchableOpacity>
  );

  const renderHeaderRightBtns = (includeCityPill = true) => (
    <View style={styles.headerBtnGroup}>
      {includeCityPill ? renderCityPill() : null}

      <TouchableOpacity
        style={[
          styles.headerBtn,
          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        ]}
        onPress={() => {
          triggerHaptic('selection');
          router.push('/analytics');
        }}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="View trip insights"
      >
        <Ionicons name="bar-chart-outline" size={18} color={colors.textPrimary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.headerBtn,
          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        ]}
        onPress={() => {
          triggerHaptic('selection');
          router.push('/saved');
        }}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={`View saved trips (${savedCount})`}
      >
        <Ionicons name="bookmark-outline" size={18} color={colors.textPrimary} />
        {savedCount > 0 ? (
          <View style={[styles.savedDot, { backgroundColor: colors.primary }]} />
        ) : null}
      </TouchableOpacity>
    </View>
  );

  return (
    <Tabs
      screenOptions={{
        lazy: true,
        headerStyle: {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
        },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleContainerStyle: {
          flexShrink: 1,
          marginStart: Spacing.md,
          marginEnd: Spacing.xs,
        },
        headerRightContainerStyle: {
          flexBasis: 'auto',
          flexGrow: 1,
          flexShrink: 0,
        },
        headerTitleStyle: {
          fontWeight: '800',
          color: colors.textPrimary,
          fontFamily: FontFamily.extraBold,
          fontSize: 18,
        },
        headerTintColor: colors.primary,
        headerRight: () => renderHeaderRightBtns(true),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 58 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
          ...Shadows.sm,
        },
        tabBarLabelStyle: {
          fontFamily: FontFamily.bold,
          fontSize: 11,
          marginTop: 1,
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          header: () => (
            <View
              style={[
                styles.customDiscoverHeader,
                {
                  backgroundColor: colors.surface,
                  borderBottomColor: colors.border,
                  paddingTop: insets.top,
                  height: 56 + insets.top,
                },
              ]}
            >
              <View style={styles.discoverHeaderLeft}>
                <TouchableOpacity
                  style={[
                    styles.undoSetupBtn,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                  onPress={() => {
                    triggerHaptic('selection');
                    router.push('/preferences');
                  }}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel="Back to Trip Setup"
                >
                  <Ionicons name="arrow-undo" size={14} color={colors.textPrimary} />
                </TouchableOpacity>
                {renderCityPill()}
              </View>

              <Text
                style={[styles.discoverCenterTitle, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                Discover
              </Text>

              {renderHeaderRightBtns(false)}
            </View>
          ),
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'compass' : 'compass-outline'}
                size={21}
                color={typeof color === 'number' ? undefined : (color ?? undefined)}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="itinerary"
        options={{
          title: 'Itinerary',
          headerTitle: 'Itinerary',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                size={20}
                color={typeof color === 'number' ? undefined : (color ?? undefined)}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          headerTitle: 'Route Map',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'map' : 'map-outline'}
                size={20}
                color={typeof color === 'number' ? undefined : (color ?? undefined)}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Summary',
          headerTitle: 'Summary',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'wallet' : 'wallet-outline'}
                size={20}
                color={typeof color === 'number' ? undefined : (color ?? undefined)}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.md,
    gap: 6,
  },
  cityHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  cityHeaderBtnText: {
    fontWeight: '700',
    maxWidth: 120,
    fontSize: 12,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  savedDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  tabIconBox: {
    width: 44,
    height: 28,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customDiscoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    paddingHorizontal: Spacing.sm,
    gap: 6,
  },
  discoverHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  discoverCenterTitle: {
    fontWeight: '800',
    fontFamily: FontFamily.extraBold,
    fontSize: 17,
    marginHorizontal: 4,
    flexShrink: 0,
  },
  undoSetupBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
