import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

export default function TabLayout() {
  const router = useRouter();

  const renderEditPreferencesBtn = () => (
    <TouchableOpacity
      style={styles.headerBtn}
      onPress={() => router.push('/preferences')}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel="Edit travel preferences"
    >
      <Ionicons name="options-outline" size={22} color={Colors.light.text} />
    </TouchableOpacity>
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
        headerRight: renderEditPreferencesBtn,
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
  headerBtn: {
    marginRight: Spacing.lg,
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
