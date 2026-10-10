import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import placesData from '@/data/places.json';
import { useTripStore } from '@/store/tripStore';
import { Place } from '@/types';

const allPlaces = placesData as Place[];

export default function ItineraryScreen() {
  const router = useRouter();
  const stops = useTripStore((state) => state.stops);
  const preferences = useTripStore((state) => state.preferences);
  const removeStop = useTripStore((state) => state.removeStop);

  const placesMap = new Map(allPlaces.map((p) => [p.id, p]));

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerBox}>
          <Text style={styles.title}>Your Planned Itinerary</Text>
          <Text style={styles.subtitle}>
            {stops.length} stops planned for {preferences.days}{' '}
            {preferences.days === 1 ? 'day' : 'days'} in {preferences.city}
          </Text>
        </View>

        {stops.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="map-outline"
              size={48}
              color={Colors.light.textMuted}
            />
            <Text style={styles.emptyTitle}>No Stops Selected</Text>
            <Text style={styles.emptyText}>
              Explore attractions in Discover and add your favorite places to
              build your personalized schedule.
            </Text>
            <TouchableOpacity
              style={styles.discoverBtn}
              onPress={() => router.push('/(tabs)/discover')}
              accessibilityRole="button"
              accessibilityLabel="Browse attractions"
            >
              <Text style={styles.discoverBtnText}>Browse Attractions</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.stopsList}>
            {stops.map((stop, index) => {
              const place = placesMap.get(stop.placeId);
              if (!place) return null;
              return (
                <View key={`${stop.placeId}-${index}`} style={styles.stopCard}>
                  <View style={styles.orderBadge}>
                    <Text style={styles.orderText}>{index + 1}</Text>
                  </View>

                  <View style={styles.stopInfo}>
                    <Text style={styles.stopName}>{place.name}</Text>
                    <Text style={styles.stopMeta}>
                      Day {stop.day} • {place.avgVisitMins} mins •{' '}
                      {place.entryFee === 0 ? 'Free' : `₹${place.entryFee}`}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => removeStop(place.id, stop.day)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${place.name}`}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={Colors.light.danger}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  headerBox: {
    gap: 4,
  },
  title: {
    ...Typography.title1,
    color: Colors.light.text,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  emptyCard: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  emptyTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  discoverBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  discoverBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  stopsList: {
    gap: Spacing.sm,
  },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.md,
  },
  orderBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.primarySubtle,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderText: {
    ...Typography.bodyBold,
    color: Colors.light.primary,
  },
  stopInfo: {
    flex: 1,
    gap: 2,
  },
  stopName: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  stopMeta: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.dangerLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
