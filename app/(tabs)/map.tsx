import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useTripStore } from '@/store/tripStore';

export default function MapScreen() {
  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="map" size={44} color={Colors.light.primary} />
          </View>
          <Text style={styles.title}>Interactive Route Map</Text>
          <Text style={styles.subtitle}>
            Visual route pins for your {stops.length} planned stops in{' '}
            {preferences.city} will appear here.
          </Text>

          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>0 Paid APIs • Offline Ready</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    flex: 1,
    padding: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    gap: Spacing.md,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.primarySubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...Typography.title2,
    color: Colors.light.text,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  statusPill: {
    backgroundColor: Colors.light.backgroundAlt,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginTop: Spacing.xs,
  },
  statusPillText: {
    ...Typography.tiny,
    color: Colors.light.primaryDark,
    fontWeight: '700',
  },
});
