import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import placesData from '@/data/places.json';
import { useTripSummary } from '@/lib/hooks';
import { useTripStore } from '@/store/tripStore';
import { Place, TravelMode } from '@/types';

const allPlaces = placesData as Place[];

export default function HomeScreen() {
  const preferences = useTripStore((state) => state.preferences);
  const stops = useTripStore((state) => state.stops);
  const setPreferences = useTripStore((state) => state.setPreferences);

  const summary = useTripSummary();

  const travelModes: { mode: TravelMode; label: string; icon: string }[] = [
    { mode: 'auto', label: 'Auto', icon: '🛺' },
    { mode: 'cab', label: 'Cab', icon: '🚕' },
    { mode: 'bike', label: 'Bike', icon: '🛵' },
    { mode: 'walk', label: 'Walk', icon: '🚶' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Hero */}
        <View style={styles.heroCard}>
          <View style={styles.badgeRow}>
            <View style={styles.pillBadge}>
              <Text style={styles.pillText}>College Mini Project</Text>
            </View>
            <View style={[styles.pillBadge, styles.activePill]}>
              <Text style={styles.activePillText}>Live Calculation Active</Text>
            </View>
          </View>

          <Text style={styles.appTitle}>Trip Planner</Text>
          <Text style={styles.appSubtitle}>
            Customizable Tourism Trip Planner for Mysuru & Vicinity
          </Text>

          <Text style={styles.heroDescription}>
            Choose your favorite places. The app calculates cost, time, distance,
            and remaining budget live while you stay in full control.
          </Text>
        </View>

        {/* Live Calculation Bar */}
        <View style={styles.metricsContainer}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Total Cost</Text>
            <Text style={styles.metricValue}>₹{summary.totalCost}</Text>
            <Text style={styles.metricSub}>Entry + Travel + Food</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Remaining</Text>
            <Text
              style={[
                styles.metricValue,
                summary.remainingBudget < 0 && styles.negativeBudget,
              ]}
            >
              ₹{summary.remainingBudget}
            </Text>
            <Text style={styles.metricSub}>Budget: ₹{preferences.budget}</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Distance</Text>
            <Text style={styles.metricValue}>{summary.totalKm} km</Text>
            <Text style={styles.metricSub}>{summary.travelMins} mins travel</Text>
          </View>
        </View>

        {/* Live Transport Mode Selector */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Travel Mode</Text>
          <Text style={styles.sectionSubtitle}>
            Switch transport to watch cost and travel time recalculate instantly:
          </Text>
          <View style={styles.modeRow}>
            {travelModes.map((item) => {
              const isSelected = preferences.travelMode === item.mode;
              return (
                <TouchableOpacity
                  key={item.mode}
                  style={[
                    styles.modeButton,
                    isSelected && styles.modeButtonSelected,
                  ]}
                  onPress={() => setPreferences({ travelMode: item.mode })}
                  activeOpacity={0.7}
                >
                  <Text style={styles.modeIcon}>{item.icon}</Text>
                  <Text
                    style={[
                      styles.modeText,
                      isSelected && styles.modeTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Selected Stops Preview */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Current Planned Stops</Text>
            <Text style={styles.countBadge}>{stops.length} Selected</Text>
          </View>

          {stops.map((stop, index) => {
            const place = allPlaces.find((p) => p.id === stop.placeId);
            if (!place) return null;
            return (
              <View key={`${stop.placeId}-${index}`} style={styles.stopCard}>
                <View style={styles.stopOrder}>
                  <Text style={styles.stopOrderText}>{index + 1}</Text>
                </View>
                <View style={styles.stopInfo}>
                  <Text style={styles.stopName}>{place.name}</Text>
                  <Text style={styles.stopCategory}>
                    {place.category.toUpperCase()} • ₹{place.entryFee} entry fee
                  </Text>
                </View>
                <View style={styles.stopTiming}>
                  <Text style={styles.stopMins}>{place.avgVisitMins}m</Text>
                  <Text style={styles.stopTimingSub}>visit</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* System Architecture & Status Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Project Architecture</Text>
          <View style={styles.techList}>
            <View style={styles.techItem}>
              <Text style={styles.techBullet}>✓</Text>
              <Text style={styles.techText}>
                <Text style={styles.techBold}>Places Dataset:</Text>{' '}
                {allPlaces.length} real Mysuru attractions in data/places.json
              </Text>
            </View>
            <View style={styles.techItem}>
              <Text style={styles.techBullet}>✓</Text>
              <Text style={styles.techText}>
                <Text style={styles.techBold}>Calculation Engine:</Text> Pure
                isolated functions in lib/calc.ts (Haversine + road factor)
              </Text>
            </View>
            <View style={styles.techItem}>
              <Text style={styles.techBullet}>✓</Text>
              <Text style={styles.techText}>
                <Text style={styles.techBold}>State Management:</Text> Zustand
                with AsyncStorage persist
              </Text>
            </View>
            <View style={styles.techItem}>
              <Text style={styles.techBullet}>✓</Text>
              <Text style={styles.techText}>
                <Text style={styles.techBold}>Guaranteed Rule:</Text> Never changes
                the user's plan without explicit user action
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  heroCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  pillBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pillText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  activePill: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  activePillText: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '600',
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  appSubtitle: {
    color: '#38BDF8',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  heroDescription: {
    color: '#94A3B8',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },
  metricsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  metricLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metricValue: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginVertical: 4,
  },
  negativeBudget: {
    color: '#F87171',
  },
  metricSub: {
    color: '#64748B',
    fontSize: 10,
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 17,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 12,
  },
  countBadge: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  modeButtonSelected: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  modeIcon: {
    fontSize: 20,
  },
  modeText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  modeTextSelected: {
    color: '#FFFFFF',
  },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  stopOrder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#38BDF8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stopOrderText: {
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 13,
  },
  stopInfo: {
    flex: 1,
  },
  stopName: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '600',
  },
  stopCategory: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 2,
  },
  stopTiming: {
    alignItems: 'flex-end',
  },
  stopMins: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  stopTimingSub: {
    color: '#64748B',
    fontSize: 10,
  },
  techList: {
    marginTop: 10,
    gap: 8,
  },
  techItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  techBullet: {
    color: '#34D399',
    fontWeight: '700',
    fontSize: 14,
  },
  techText: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  techBold: {
    fontWeight: '700',
    color: '#F8FAFC',
  },
});
