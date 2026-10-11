import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  Card,
  Chip,
  SectionHeader,
} from '@/components/ui';
import {
  Colors,
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import placesData from '@/data/places.json';
import { timeStringToMinutes } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Category, Place, TravelMode } from '@/types';

const allPlaces = placesData as Place[];
const AVAILABLE_CITIES = Array.from(new Set(allPlaces.map((p) => p.city))).sort();

const QUICK_BUDGETS = [500, 1000, 1500, 3000];

const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: 'historical', label: 'Historical', icon: '🏛️' },
  { id: 'nature', label: 'Nature', icon: '🌿' },
  { id: 'religious', label: 'Religious', icon: '🛕' },
  { id: 'food', label: 'Food', icon: '🍛' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️' },
  { id: 'adventure', label: 'Adventure', icon: '🧗' },
  { id: 'museum', label: 'Museum', icon: '🖼️' },
];

const TRAVEL_MODES: {
  id: TravelMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  speed: string;
}[] = [
  { id: 'walk', label: 'Walk', icon: 'walk-outline', speed: '4 km/h' },
  { id: 'bike', label: 'Bike', icon: 'bicycle-outline', speed: '18 km/h' },
  { id: 'auto', label: 'Auto', icon: 'flash-outline', speed: '25 km/h' },
  { id: 'cab', label: 'Cab', icon: 'car-outline', speed: '32 km/h' },
];

const START_TIMES = ['08:00', '09:00', '10:00', '11:00'];
const END_TIMES = ['17:00', '18:00', '19:00', '20:00', '21:00'];

export default function PreferencesScreen() {
  const router = useRouter();
  const colors = useThemeColors();

  const currentPrefs = useTripStore((state) => state.preferences);
  const setPreferences = useTripStore((state) => state.setPreferences);
  const setHasConfiguredPreferences = useTripStore(
    (state) => state.setHasConfiguredPreferences
  );
  const hasConfiguredPreferences = useTripStore(
    (state) => state.hasConfiguredPreferences
  );
  const stops = useTripStore((state) => state.stops);
  const clearTrip = useTripStore((state) => state.clearTrip);

  const isEditMode = hasConfiguredPreferences;

  // Form State
  const [city, setCity] = useState(currentPrefs.city);
  const [budgetStr, setBudgetStr] = useState(String(currentPrefs.budget));
  const [days, setDays] = useState(currentPrefs.days);
  const [interests, setInterests] = useState<Category[]>(currentPrefs.interests);
  const [travelMode, setTravelMode] = useState<TravelMode>(currentPrefs.travelMode);
  const [dayStart, setDayStart] = useState(currentPrefs.dayStart);
  const [dayEnd, setDayEnd] = useState(currentPrefs.dayEnd);
  const [foodStr, setFoodStr] = useState(String(currentPrefs.foodPerDay));

  // Confirmation Modals
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showNewTripModal, setShowNewTripModal] = useState(false);

  // Errors
  const [errors, setErrors] = useState<{
    budget?: string;
    interests?: string;
    timing?: string;
    food?: string;
  }>({});

  // Prefill on change
  useEffect(() => {
    setCity(currentPrefs.city);
    setBudgetStr(String(currentPrefs.budget));
    setDays(currentPrefs.days);
    setInterests(currentPrefs.interests);
    setTravelMode(currentPrefs.travelMode);
    setDayStart(currentPrefs.dayStart);
    setDayEnd(currentPrefs.dayEnd);
    setFoodStr(String(currentPrefs.foodPerDay));
    setErrors({});
  }, [currentPrefs]);

  const handleCancel = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/discover');
    }
  };

  // Android hardware back button
  useEffect(() => {
    if (!isEditMode) return;

    const onBackPress = () => {
      if (showConfirmModal) {
        setShowConfirmModal(false);
        return true;
      }
      if (showNewTripModal) {
        setShowNewTripModal(false);
        return true;
      }
      handleCancel();
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [isEditMode, showConfirmModal, showNewTripModal]);

  const toggleInterest = (category: Category) => {
    setInterests((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
    setErrors((e) => ({ ...e, interests: undefined }));
  };

  const handleDaysChange = (delta: number) => {
    setDays((prev) => Math.max(1, Math.min(7, prev + delta)));
  };

  const savePreferencesAndNavigate = (shouldClearStops: boolean) => {
    const budgetNum = parseInt(budgetStr.trim(), 10);
    const foodNum = parseInt(foodStr.trim(), 10);

    if (shouldClearStops) {
      clearTrip();
    } else if (!isEditMode && city !== currentPrefs.city) {
      clearTrip();
    }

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

    if (isEditMode) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/discover');
      }
    } else {
      router.replace('/(tabs)/discover');
    }
  };

  const handleSave = () => {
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

    if (isEditMode && stops.length > 0) {
      const cityChanged = city !== currentPrefs.city;
      const daysChanged = days !== currentPrefs.days;
      if (cityChanged || daysChanged) {
        setShowConfirmModal(true);
        return;
      }
    }

    savePreferencesAndNavigate(false);
  };

  const handleConfirmClearAndSave = () => {
    setShowConfirmModal(false);
    savePreferencesAndNavigate(true);
  };

  const handleStartNewTrip = () => {
    if (stops.length > 0) {
      setShowNewTripModal(true);
    } else {
      clearTrip();
    }
  };

  const handleConfirmNewTrip = () => {
    setShowNewTripModal(false);
    clearTrip();
  };

  const currentBudgetNum = parseInt(budgetStr.trim(), 10);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: isEditMode ? 'Edit Preferences' : 'Trip Preferences',
          headerBackVisible: false,
          headerLeft: isEditMode
            ? () => (
                <TouchableOpacity
                  style={styles.headerBackBtn}
                  onPress={handleCancel}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                >
                  <Ionicons name="arrow-back" size={24} color={colors.primary} />
                </TouchableOpacity>
              )
            : () => null,
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Gradient Hero Header */}
          <LinearGradient
            colors={[colors.primaryDark, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBanner}
          >
            <View style={styles.heroLogoBadge}>
              <Image
                source={require('@/assets/images/travio-logo-horizontal.png')}
                style={styles.heroLogo}
                resizeMode="contain"
                accessibilityLabel="Travio - Your places. Your budget. Your plan."
              />
            </View>
            <Text style={styles.heroTitle}>
              {isEditMode ? 'Tailor Your Journey' : 'Plan Your Journey'}
            </Text>
            <Text style={styles.heroSubtitle}>
              Customize your itinerary live. Travio balances travel time, budget and attractions automatically.
            </Text>
          </LinearGradient>

          {/* 1. Destination City */}
          <Card>
            <SectionHeader
              title="1. Destination"
              subtitle="Choose the city you wish to explore:"
              icon={<Ionicons name="location-outline" size={20} color={colors.primary} />}
            />
            <View style={styles.chipsContainer}>
              {AVAILABLE_CITIES.map((c) => {
                const isSelected = city === c;
                return (
                  <Chip
                    key={c}
                    label={c}
                    selected={isSelected}
                    onPress={() => setCity(c)}
                    icon={
                      <Ionicons
                        name="location"
                        size={14}
                        color={isSelected ? '#FFFFFF' : colors.primary}
                      />
                    }
                  />
                );
              })}
            </View>
          </Card>

          {/* 2. Budget & Duration */}
          <Card>
            <SectionHeader
              title="2. Budget & Duration"
              subtitle="Set your spending limit and length of stay:"
              icon={<Ionicons name="wallet-outline" size={20} color={colors.primary} />}
            />

            {/* Quick Pick Chips */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>QUICK BUDGET PRESETS</Text>
            <View style={styles.quickBudgetsRow}>
              {QUICK_BUDGETS.map((amount) => {
                const isSelected = currentBudgetNum === amount;
                return (
                  <Chip
                    key={amount}
                    label={`₹${amount}`}
                    selected={isSelected}
                    onPress={() => {
                      setBudgetStr(String(amount));
                      setErrors((e) => ({ ...e, budget: undefined }));
                    }}
                    size="sm"
                  />
                );
              })}
            </View>

            {/* Custom Budget Input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>TOTAL BUDGET (INR)</Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: errors.budget ? colors.danger : colors.border,
                  },
                ]}
              >
                <Text style={[styles.currencyPrefix, { color: colors.primary }]}>₹</Text>
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={budgetStr}
                  onChangeText={(val) => {
                    setBudgetStr(val);
                    setErrors((e) => ({ ...e, budget: undefined }));
                  }}
                  keyboardType="numeric"
                  placeholder="e.g. 3000"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Trip Budget in INR"
                />
              </View>
              {errors.budget ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errors.budget}</Text>
              ) : null}
            </View>

            {/* Duration Stepper */}
            <View style={styles.stepperGroup}>
              <View style={styles.stepperInfo}>
                <Text style={[Typography.bodyBold, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                  Trip Duration
                </Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Select 1 to 7 days
                </Text>
              </View>

              <View style={styles.stepperControls}>
                <TouchableOpacity
                  style={[
                    styles.stepperBtn,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                      opacity: days <= 1 ? 0.4 : 1,
                    },
                  ]}
                  onPress={() => handleDaysChange(-1)}
                  disabled={days <= 1}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease days"
                >
                  <Ionicons name="remove" size={18} color={colors.textPrimary} />
                </TouchableOpacity>

                <View style={styles.stepperValueBox}>
                  <Text style={[Typography.title2, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                    {days} {days === 1 ? 'Day' : 'Days'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.stepperBtn,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                      opacity: days >= 7 ? 0.4 : 1,
                    },
                  ]}
                  onPress={() => handleDaysChange(1)}
                  disabled={days >= 7}
                  accessibilityRole="button"
                  accessibilityLabel="Increase days"
                >
                  <Ionicons name="add" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Food Allowance */}
            <View style={styles.inputGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>FOOD ALLOWANCE (₹ / DAY)</Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: errors.food ? colors.danger : colors.border,
                  },
                ]}
              >
                <Text style={[styles.currencyPrefix, { color: colors.primary }]}>₹</Text>
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={foodStr}
                  onChangeText={(val) => {
                    setFoodStr(val);
                    setErrors((e) => ({ ...e, food: undefined }));
                  }}
                  keyboardType="numeric"
                  placeholder="300"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Food allowance per day in INR"
                />
              </View>
              {errors.food ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errors.food}</Text>
              ) : null}
            </View>
          </Card>

          {/* 3. Interests */}
          <Card>
            <SectionHeader
              title="3. Travel Interests"
              subtitle="Pick the experiences you want in your plan:"
              icon={<Ionicons name="heart-outline" size={20} color={colors.primary} />}
              actionText={`${interests.length} selected`}
            />

            <View style={styles.chipsContainer}>
              {CATEGORIES.map((cat) => {
                const isSelected = interests.includes(cat.id);
                return (
                  <Chip
                    key={cat.id}
                    label={cat.label}
                    selected={isSelected}
                    onPress={() => toggleInterest(cat.id)}
                    icon={<Text style={styles.emojiIcon}>{cat.icon}</Text>}
                  />
                );
              })}
            </View>
            {errors.interests ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{errors.interests}</Text>
            ) : null}
          </Card>

          {/* 4. Travel Mode Tiles */}
          <Card>
            <SectionHeader
              title="4. Travel Mode"
              subtitle="Select how you plan to navigate the city:"
              icon={<Ionicons name="car-outline" size={20} color={colors.primary} />}
            />

            <View style={styles.travelTilesRow}>
              {TRAVEL_MODES.map((mode) => {
                const isSelected = travelMode === mode.id;
                return (
                  <TouchableOpacity
                    key={mode.id}
                    style={[
                      styles.travelTile,
                      {
                        backgroundColor: isSelected ? colors.primarysoft : colors.surfaceAlt,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                      isSelected ? Shadows.sm : null,
                    ]}
                    onPress={() => setTravelMode(mode.id)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Mode ${mode.label}`}
                  >
                    <Ionicons
                      name={mode.icon}
                      size={24}
                      color={isSelected ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        Typography.caption,
                        {
                          fontFamily: FontFamily.bold,
                          color: isSelected ? colors.primary : colors.textPrimary,
                          marginTop: 4,
                        },
                      ]}
                    >
                      {mode.label}
                    </Text>
                    <Text style={[Typography.tiny, { color: colors.textMuted }]}>
                      {mode.speed}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* 5. Daily Operating Hours */}
          <Card>
            <SectionHeader
              title="5. Daily Schedule Window"
              subtitle="Active touring hours for each day:"
              icon={<Ionicons name="time-outline" size={20} color={colors.primary} />}
            />

            <View style={styles.timingSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>DAY START TIME</Text>
              <View style={styles.timePillsRow}>
                {START_TIMES.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    selected={dayStart === t}
                    onPress={() => setDayStart(t)}
                    size="sm"
                  />
                ))}
              </View>
            </View>

            <View style={[styles.timingSection, { marginTop: Spacing.md }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>DAY END TIME</Text>
              <View style={styles.timePillsRow}>
                {END_TIMES.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    selected={dayEnd === t}
                    onPress={() => setDayEnd(t)}
                    size="sm"
                  />
                ))}
              </View>
            </View>

            {errors.timing ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{errors.timing}</Text>
            ) : null}
          </Card>

          {/* Bottom Space for sticky action bar */}
          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Sticky Bottom Action Bar */}
        <View
          style={[
            styles.stickyBottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
            Shadows.lg,
          ]}
        >
          {isEditMode ? (
            <View style={styles.actionButtonsContainer}>
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  onPress={handleCancel}
                  variant="secondary"
                  style={{ flex: 1 }}
                />
                <Button
                  title="Save changes"
                  onPress={handleSave}
                  variant="primary"
                  icon={<Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />}
                  style={{ flex: 1.6 }}
                />
              </View>

              {stops.length > 0 ? (
                <TouchableOpacity
                  style={styles.newTripBtn}
                  onPress={handleStartNewTrip}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Start a new trip"
                >
                  <Ionicons name="sparkles-outline" size={15} color={colors.primary} />
                  <Text style={[Typography.caption, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                    Start a new trip
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <Button
              title="Start planning"
              onPress={handleSave}
              variant="primary"
              size="lg"
              icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
              iconPosition="right"
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Destination / Days Change Confirmation Modal */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.modalIconCircle, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="alert-circle" size={32} color={colors.warning} />
            </View>
            <Text style={[Typography.title2, styles.modalTitle, { color: colors.textPrimary }]}>
              Change Destination?
            </Text>
            <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
              Changing the destination will clear your current stops. Continue?
            </Text>

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                onPress={() => setShowConfirmModal(false)}
                variant="secondary"
                style={{ flex: 1 }}
              />
              <Button
                title="Continue"
                onPress={handleConfirmClearAndSave}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Start New Trip Confirmation Modal */}
      <Modal
        visible={showNewTripModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewTripModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.modalIconCircle, { backgroundColor: colors.primarysoft }]}>
              <Ionicons name="refresh" size={32} color={colors.primary} />
            </View>
            <Text style={[Typography.title2, styles.modalTitle, { color: colors.textPrimary }]}>
              Start a New Trip?
            </Text>
            <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
              Starting a new trip will clear your current stops. Saved trips will not be affected. Continue?
            </Text>

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                onPress={() => setShowNewTripModal(false)}
                variant="secondary"
                style={{ flex: 1 }}
              />
              <Button
                title="Continue"
                onPress={handleConfirmNewTrip}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerBackBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  heroBanner: {
    borderRadius: Radius.card,
    padding: Spacing.xl,
    gap: Spacing.xs,
    overflow: 'hidden',
  },
  heroLogoBadge: {
    backgroundColor: '#F8FAF9',
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    alignSelf: 'flex-start',
    marginBottom: Spacing.xs,
    ...Shadows.sm,
  },
  heroLogo: {
    width: 176,
    height: 57,
  },
  heroTitle: {
    ...Typography.hero,
    color: '#FFFFFF',
    fontFamily: FontFamily.extraBold,
  },
  heroTagline: {
    ...Typography.subtitle,
    color: '#FDE68A',
    fontFamily: FontFamily.bold,
    marginTop: -2,
    marginBottom: 4,
  },
  heroSubtitle: {
    ...Typography.body,
    color: 'rgba(255, 255, 255, 0.9)',
    fontFamily: FontFamily.regular,
    lineHeight: 20,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  quickBudgetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  emojiIcon: {
    fontSize: 16,
  },
  fieldLabel: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  inputGroup: {
    marginTop: Spacing.sm,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
  },
  currencyPrefix: {
    ...Typography.title3,
    fontFamily: FontFamily.bold,
    marginRight: 6,
  },
  textInput: {
    flex: 1,
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
    height: '100%',
  },
  stepperGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    marginVertical: Spacing.sm,
  },
  stepperInfo: {
    gap: 2,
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
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperValueBox: {
    minWidth: 80,
    alignItems: 'center',
  },
  travelTilesRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  travelTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: 80,
  },
  timingSection: {
    gap: 4,
  },
  timePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  errorText: {
    ...Typography.caption,
    marginTop: 4,
  },
  stickyBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
    borderTopWidth: 1,
  },
  actionButtonsContainer: {
    gap: 6,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  newTripBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadows.lg,
  },
  modalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  modalTitle: {
    textAlign: 'center',
    fontFamily: FontFamily.bold,
  },
  modalSub: {
    textAlign: 'center',
    marginBottom: Spacing.sm,
    lineHeight: 20,
    fontFamily: FontFamily.regular,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
});
