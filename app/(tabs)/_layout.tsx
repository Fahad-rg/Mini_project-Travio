import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

export default function TabLayout() {
  const router = useRouter();

  const renderHeaderRightBtns = () => (
    <View style={styles.headerBtnGroup}>
      <TouchableOpacity
        style={styles.headerBtn}
        onPress={() => router.push('/analytics')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="View trip analytics"
      >
        <Ionicons name="bar-chart-outline" size={19} color={Colors.light.text} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.headerBtn}
        onPress={() => router.push('/saved')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="View saved trips"
      >
        <Ionicons name="bookmark-outline" size={19} color={Colors.light.text} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.headerBtn}
        onPress={() => router.push('/preferences')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Edit travel preferences"
      >
        <Ionicons name="options-outline" size={19} color={Colors.light.text} />
      </TouchableOpacity>
    </View>
  );

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: Colors.light.surface,
          shadowColor: Colors.light.shadow,
          elevation: 2,
        },
        headerTitleStyle: {
          fontWeight: '700',
          color: Colors.light.text,
          fontSize: 18,
        },
        headerTintColor: Colors.light.primary,
        headerRight: renderHeaderRightBtns,
        tabBarActiveTintColor: Colors.light.primary,
        tabBarInactiveTintColor: Colors.light.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.light.surface,
          borderTopColor: Colors.light.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontWeight: '600',
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          headerTitle: 'Discover Places',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="compass-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="itinerary"
        options={{
          title: 'Itinerary',
          headerTitle: 'My Itinerary',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          headerTitle: 'Tour Map',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Summary',
          headerTitle: 'Trip Summary',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="pie-chart-outline" size={size} color={color} />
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
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
