import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import placesData from '@/data/places.json';
import { timeStringToMinutes } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Category, Place, TravelMode } from '@/types';

const allPlaces = placesData as Place[];
// Extract unique cities from dataset
const AVAILABLE_CITIES = Array.from(new Set(allPlaces.map((p) => p.city))).sort();

const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: 'historical', label: 'Historical', icon: '🏛️' },
  { id: 'nature', label: 'Nature', icon: '🌿' },
  { id: 'religious', label: 'Religious', icon: '🛕' },
  { id: 'food', label: 'Food', icon: '🍛' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️' },
  { id: 'adventure', label: 'Adventure', icon: '🧗' },
  { id: 'museum', label: 'Museum', icon: '🖼️' },
];

const TRAVEL_MODES: { id: TravelMode; label: string; icon: string }[] = [
  { id: 'walk', label: 'Walk', icon: '🚶' },
  { id: 'bike', label: 'Bike', icon: '🛵' },
  { id: 'auto', label: 'Auto', icon: '🛺' },
  { id: 'cab', label: 'Cab', icon: '🚕' },
];

const START_TIMES = ['08:00', '09:00', '10:00', '11:00'];
const END_TIMES = ['17:00', '18:00', '19:00', '20:00', '21:00'];

export default function PreferencesScreen() {
  const router = useRouter();
  const currentPrefs = useTripStore((state) => state.preferences);
  const setPreferences = useTripStore((state) => state.setPreferences);
  const setHasConfiguredPreferences = useTripStore(
    (state) => state.setHasConfiguredPreferences
  );

  // Form State
  const [city, setCity] = useState(currentPrefs.city);
  const [budgetStr, setBudgetStr] = useState(String(currentPrefs.budget));
  const [days, setDays] = useState(currentPrefs.days);
  const [interests, setInterests] = useState<Category[]>(currentPrefs.interests);
  const [travelMode, setTravelMode] = useState<TravelMode>(currentPrefs.travelMode);
  const [dayStart, setDayStart] = useState(currentPrefs.dayStart);
  const [dayEnd, setDayEnd] = useState(currentPrefs.dayEnd);
  const [foodStr, setFoodStr] = useState(String(currentPrefs.foodPerDay));

  // Validation Errors
  const [errors, setErrors] = useState<{
    budget?: string;
    interests?: string;
    timing?: string;
    food?: string;
  }>({});

  const toggleInterest = (category: Category) => {
    setInterests((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
    // Clear error
    setErrors((e) => ({ ...e, interests: undefined }));
  };

  const handleDaysChange = (delta: number) => {
    setDays((prev) => Math.max(1, Math.min(7, prev + delta)));
  };

  const handleStartPlanning = () => {
    const budgetNum = parseInt(budgetStr.trim(), 10);
    const foodNum = parseInt(foodStr.trim(), 10);
    const newErrors: typeof errors = {};

    if (isNaN(budgetNum) || budgetNum <= 0) {
      newErrors.budget = 'Please enter a valid trip budget greater than ₹0.';
    }

    if (interests.length === 0) {
      newErrors.interests = 'Please select at least one interest category.';
    }

    if (isNaN(foodNum) || foodNum < 0) {
      newErrors.food = 'Food allowance must be ₹0 or more per day.';
    }

    const startMins = timeStringToMinutes(dayStart);
    const endMins = timeStringToMinutes(dayEnd);
    if (startMins >= endMins) {
      newErrors.timing = 'Day start time must be before day end time.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Save to Zustand store
    setPreferences({
      city,
      budget: budgetNum,
      days,
      interests,
      travelMode,
      dayStart,
      dayEnd,
      foodPerDay: foodNum,
    });
    setHasConfiguredPreferences(true);

    // Navigate to Discover
    router.replace('/(tabs)/discover');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header intro */}
          <View style={styles.headerBox}>
            <Text style={styles.headerTitle}>Plan Your Trip</Text>
            <Text style={styles.headerSubtitle}>
              Configure your preferences. The trip calculator optimizes costs,
              schedules, and remaining budget live.
            </Text>
          </View>

          {/* 1. Destination City (Data-driven) */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>1. Destination City</Text>
            <Text style={styles.cardHelper}>
              Select where you want to explore:
            </Text>
            <View style={styles.chipsContainer}>
              {AVAILABLE_CITIES.map((c) => {
                const isSelected = city === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.cityChip, isSelected && styles.chipSelected]}
                    onPress={() => setCity(c)}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${c}`}
                  >
                    <Ionicons
                      name="location"
                      size={14}
                      color={isSelected ? '#FFFFFF' : Colors.light.primary}
                    />
                    <Text
                      style={[
                        styles.cityChipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 2. Budget & Days */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>2. Budget & Duration</Text>

            {/* Total Budget Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Total Budget (INR)</Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.budget ? styles.inputError : null,
                ]}
              >
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  style={styles.textInput}
                  value={budgetStr}
                  onChangeText={(val) => {
                    setBudgetStr(val);
                    setErrors((e) => ({ ...e, budget: undefined }));
                  }}
                  keyboardType="numeric"
                  placeholder="e.g. 3000"
                  placeholderTextColor={Colors.light.textMuted}
                  accessibilityLabel="Trip Budget in INR"
                />
              </View>
              {errors.budget ? (
                <Text style={styles.errorText}>{errors.budget}</Text>
              ) : null}
            </View>

            {/* Days Stepper */}
            <View style={styles.stepperGroup}>
              <View style={styles.stepperInfo}>
                <Text style={styles.inputLabel}>Trip Duration</Text>
                <Text style={styles.stepperSub}>Between 1 and 7 days</Text>
              </View>

              <View style={styles.stepperControls}>
                <TouchableOpacity
                  style={[styles.stepperBtn, days <= 1 && styles.stepperBtnDisabled]}
                  onPress={() => handleDaysChange(-1)}
                  disabled={days <= 1}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease days"
                >
                  <Ionicons
                    name="remove"
                    size={20}
                    color={days <= 1 ? Colors.light.textMuted : Colors.light.text}
                  />
                </TouchableOpacity>

                <View style={styles.stepperValueBox}>
                  <Text style={styles.stepperValueText}>
                    {days} {days === 1 ? 'Day' : 'Days'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.stepperBtn, days >= 7 && styles.stepperBtnDisabled]}
                  onPress={() => handleDaysChange(1)}
                  disabled={days >= 7}
                  accessibilityRole="button"
                  accessibilityLabel="Increase days"
                >
                  <Ionicons
                    name="add"
                    size={20}
                    color={days >= 7 ? Colors.light.textMuted : Colors.light.text}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Food Allowance */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Food Allowance (₹ / Day)</Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.food ? styles.inputError : null,
                ]}
              >
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  style={styles.textInput}
                  value={foodStr}
                  onChangeText={(val) => {
                    setFoodStr(val);
                    setErrors((e) => ({ ...e, food: undefined }));
                  }}
                  keyboardType="numeric"
                  placeholder="300"
                  placeholderTextColor={Colors.light.textMuted}
                  accessibilityLabel="Food allowance per day in INR"
                />
              </View>
              {errors.food ? (
                <Text style={styles.errorText}>{errors.food}</Text>
              ) : null}
            </View>
          </View>

          {/* 3. Interest Chips */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>3. Interests</Text>
              <Text style={styles.selectionCount}>
                {interests.length} selected
              </Text>
            </View>
            <Text style={styles.cardHelper}>
              Tap to select what you enjoy visiting:
            </Text>

            <View style={styles.chipsContainer}>
              {CATEGORIES.map((cat) => {
                const isSelected = interests.includes(cat.id);
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.interestChip,
                      isSelected && styles.chipSelected,
                    ]}
                    onPress={() => toggleInterest(cat.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Interest: ${cat.label}`}
                  >
                    <Text style={styles.chipIcon}>{cat.icon}</Text>
                    <Text
                      style={[
                        styles.chipLabel,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.interests ? (
              <Text style={styles.errorText}>{errors.interests}</Text>
            ) : null}
          </View>

          {/* 4. Travel Mode Segmented Control */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>4. Travel Mode</Text>
            <Text style={styles.cardHelper}>
              Estimates travel speed and road fare:
            </Text>

            <View style={styles.segmentedContainer}>
              {TRAVEL_MODES.map((mode) => {
                const isSelected = travelMode === mode.id;
                return (
                  <TouchableOpacity
                    key={mode.id}
                    style={[
                      styles.segmentItem,
                      isSelected && styles.segmentItemSelected,
                    ]}
                    onPress={() => setTravelMode(mode.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Travel mode ${mode.label}`}
                  >
                    <Text style={styles.segmentIcon}>{mode.icon}</Text>
                    <Text
                      style={[
                        styles.segmentLabel,
                        isSelected && styles.segmentLabelSelected,
                      ]}
                    >
                      {mode.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 5. Daily Operating Hours */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>5. Daily Schedule Window</Text>
            <Text style={styles.cardHelper}>
              Active touring hours each day:
            </Text>

            <View style={styles.timingSection}>
              <Text style={styles.inputLabel}>Day Start Time</Text>
              <View style={styles.timePillsRow}>
                {START_TIMES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.timePill,
                      dayStart === t && styles.chipSelected,
                    ]}
                    onPress={() => setDayStart(t)}
                  >
                    <Text
                      style={[
                        styles.timePillText,
                        dayStart === t && styles.chipTextSelected,
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.timingSection, { marginTop: Spacing.md }]}>
              <Text style={styles.inputLabel}>Day End Time</Text>
              <View style={styles.timePillsRow}>
                {END_TIMES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.timePill,
                      dayEnd === t && styles.chipSelected,
                    ]}
                    onPress={() => setDayEnd(t)}
                  >
                    <Text
                      style={[
                        styles.timePillText,
                        dayEnd === t && styles.chipTextSelected,
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {errors.timing ? (
              <Text style={styles.errorText}>{errors.timing}</Text>
            ) : null}
          </View>

          {/* Submit Action */}
          <TouchableOpacity
            style={styles.startBtn}
            onPress={handleStartPlanning}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Start planning trip"
          >
            <Text style={styles.startBtnText}>Start Planning</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  headerBox: {
    gap: Spacing.xs,
  },
  headerTitle: {
    ...Typography.hero,
    color: Colors.light.primaryDark,
  },
  headerSubtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    gap: Spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  cardHelper: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    marginBottom: Spacing.xs,
  },
  selectionCount: {
    ...Typography.caption,
    color: Colors.light.primary,
    fontWeight: '700',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.backgroundAlt,
    minHeight: 44, // Large touch target
  },
  cityChipText: {
    ...Typography.bodyMedium,
    color: Colors.light.text,
  },
  interestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    minHeight: 44,
  },
  chipIcon: {
    fontSize: 16,
  },
  chipLabel: {
    ...Typography.bodyMedium,
    color: Colors.light.text,
  },
  chipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  inputGroup: {
    gap: 6,
    marginTop: Spacing.xs,
  },
  inputLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.textSecondary,
    textTransform: 'uppercase',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundAlt,
    paddingHorizontal: Spacing.md,
    height: 48,
  },
  inputError: {
    borderColor: Colors.light.danger,
    backgroundColor: Colors.light.dangerLight,
  },
  currencyPrefix: {
    ...Typography.title3,
    color: Colors.light.primary,
    marginRight: 6,
  },
  textInput: {
    flex: 1,
    ...Typography.bodyBold,
    color: Colors.light.text,
    height: '100%',
  },
  stepperGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    marginTop: Spacing.xs,
  },
  stepperInfo: {
    gap: 2,
  },
  stepperSub: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperBtnDisabled: {
    opacity: 0.4,
  },
  stepperValueBox: {
    minWidth: 80,
    alignItems: 'center',
  },
  stepperValueText: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radius.sm,
    minHeight: 44,
  },
  segmentItemSelected: {
    backgroundColor: Colors.light.primary,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentIcon: {
    fontSize: 18,
  },
  segmentLabel: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  segmentLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  timingSection: {
    gap: 6,
  },
  timePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  timePill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timePillText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.light.text,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.light.danger,
    marginTop: 2,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.card,
    height: 54, // Large touch target
    shadowColor: Colors.light.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  startBtnText: {
    ...Typography.title3,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
