import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { useTripStore } from '@/store/tripStore';

export default function TabLayout() {
  const router = useRouter();
  const colors = useThemeColors();
  const currentCityStore = useTripStore((state) => state.currentCity);
  const cityPref = useTripStore((state) => state.preferences.city);

  const headerCityLabel = React.useMemo(() => {
    if (currentCityStore?.name && currentCityStore?.region) {
      return `${currentCityStore.name}, ${currentCityStore.region}`;
    }
    if (currentCityStore?.name) {
      return currentCityStore.name;
    }
    if (cityPref) {
      if (cityPref.toLowerCase().includes('mysuru') || cityPref.toLowerCase().includes('mysore')) {
        return 'Mysuru, Karnataka';
      }
      return cityPref;
    }
    return 'Mysuru, Karnataka';
  }, [currentCityStore, cityPref]);

  const renderHeaderRightBtns = () => (
    <View style={styles.headerBtnGroup}>
      <TouchableOpacity
        style={[
          styles.cityHeaderBtn,
          {
            backgroundColor: colors.primarysoft,
            borderColor: colors.border,
          },
        ]}
        onPress={() => router.push('/preferences')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Edit trip preferences"
      >
        <Ionicons name="location-sharp" size={14} color={colors.primary} />
        <Text
          style={[
            Typography.caption,
            styles.cityHeaderBtnText,
            { color: colors.primary, fontFamily: FontFamily.bold },
          ]}
          numberOfLines={1}
        >
          {headerCityLabel}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.headerBtn, { backgroundColor: colors.surfaceAlt }]}
        onPress={() => router.push('/analytics')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="View trip analytics"
      >
        <Ionicons name="bar-chart-outline" size={18} color={colors.textPrimary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.headerBtn, { backgroundColor: colors.surfaceAlt }]}
        onPress={() => router.push('/saved')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="View saved trips"
      >
        <Ionicons name="bookmark-outline" size={18} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
          shadowColor: colors.shadow,
          elevation: 2,
        },
        headerTitleStyle: {
          fontWeight: '700',
          color: colors.textPrimary,
          fontFamily: FontFamily.bold,
          fontSize: 18,
        },
        headerTintColor: colors.primary,
        headerRight: renderHeaderRightBtns,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 84 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 6,
          ...Shadows.sm,
        },
        tabBarLabelStyle: {
          fontFamily: FontFamily.semiBold,
          fontSize: 11,
          marginTop: -2,
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          headerTitle: 'Discover Places',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'compass' : 'compass-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="itinerary"
        options={{
          title: 'Itinerary',
          headerTitle: 'My Itinerary',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                size={21}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          headerTitle: 'Tour Map',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'map' : 'map-outline'}
                size={21}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Summary',
          headerTitle: 'Trip Summary',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconBox, focused && { backgroundColor: colors.primarysoft }]}>
              <Ionicons
                name={focused ? 'pie-chart' : 'pie-chart-outline'}
                size={21}
                color={color}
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
    gap: 8,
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
    maxWidth: 150,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabIconBox: {
    width: 38,
    height: 28,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
