import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

import { Badge } from '@/components/ui/Badge';
import { Button, Card, Chip, SectionHeader } from '@/components/ui';
import {
  Colors,
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { MYSURU_CITY, placesRepository } from '@/lib/data/placesRepository';
import { triggerHaptic } from '@/lib/haptics';
import { formatINR } from '@/lib/format';
import { timeStringToMinutes } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Category, City, DestinationOption, TravelMode } from '@/types';

const QUICK_BUDGETS = [500, 1000, 1500, 3000];

export const POPULAR_INDIA_STARTERS: {
  name: string;
  state: string;
  slug: string;
  isVerified?: boolean;
}[] = [
  { name: 'Mysuru', state: 'Karnataka', slug: 'mysuru-karnataka', isVerified: true },
  { name: 'Goa', state: 'Goa', slug: 'goa-goa' },
  { name: 'Jaipur', state: 'Rajasthan', slug: 'jaipur-rajasthan' },
  { name: 'Manali', state: 'Himachal Pradesh', slug: 'manali-himachal-pradesh' },
  { name: 'Hampi', state: 'Karnataka', slug: 'hampi-karnataka' },
  { name: 'Kochi', state: 'Kerala', slug: 'kochi-kerala' },
  { name: 'Varanasi', state: 'Uttar Pradesh', slug: 'varanasi-uttar-pradesh' },
  { name: 'Udaipur', state: 'Rajasthan', slug: 'udaipur-rajasthan' },
];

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
  const currentCityStore = useTripStore((state) => state.currentCity);
  const setPreferences = useTripStore((state) => state.setPreferences);
  const setPlaces = useTripStore((state) => state.setPlaces);
  const setCurrentCity = useTripStore((state) => state.setCurrentCity);
  const setHasConfiguredPreferences = useTripStore(
    (state) => state.setHasConfiguredPreferences
  );
  const hasConfiguredPreferences = useTripStore(
    (state) => state.hasConfiguredPreferences
  );
  const stops = useTripStore((state) => state.stops);
  const clearTrip = useTripStore((state) => state.clearTrip);

  const isEditMode = hasConfiguredPreferences;

  // Destination Search & Chips State
  const [selectedCity, setSelectedCity] = useState<City>(
    currentCityStore ?? MYSURU_CITY
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [recentCities, setRecentCities] = useState<City[]>([]);
  const [popularCities, setPopularCities] = useState<City[]>([MYSURU_CITY]);

  // Destination Resolution & Polling State
  const [isResolving, setIsResolving] = useState(false);
  const [resolutionStatus, setResolutionStatus] = useState<
    'idle' | 'resolving' | 'generating' | 'not_found' | 'rate_limited' | 'failed' | 'ambiguous'
  >('idle');
  const [ambiguousOptions, setAmbiguousOptions] = useState<DestinationOption[]>([]);
  const [generationMessage, setGenerationMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [pollElapsedSec, setPollElapsedSec] = useState(0);

  // Form State
  const [budgetStr, setBudgetStr] = useState(String(currentPrefs.budget));
  const [days, setDays] = useState(currentPrefs.days);
  const [startDate, setStartDate] = useState(currentPrefs.startDate ?? '');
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
    startDate?: string;
  }>({});

  // Load Recent & Popular Destinations
  useEffect(() => {
    let mounted = true;
    const loadDestinations = async () => {
      try {
        const [recent, popular] = await Promise.all([
          placesRepository.getRecentCities(),
          placesRepository.getPopularCities(),
        ]);
        if (mounted) {
          setRecentCities(recent);
          setPopularCities(popular);
        }
      } catch (err) {
        console.warn('Failed loading destination suggestions:', err);
      }
    };
    loadDestinations();
    return () => {
      mounted = false;
    };
  }, []);

  // Prefill on change
  useEffect(() => {
    if (currentCityStore) {
      setSelectedCity(currentCityStore);
    }
    setBudgetStr(String(currentPrefs.budget));
    setDays(currentPrefs.days);
    setStartDate(currentPrefs.startDate ?? '');
    setInterests(currentPrefs.interests);
    setTravelMode(currentPrefs.travelMode);
    setDayStart(currentPrefs.dayStart);
    setDayEnd(currentPrefs.dayEnd);
    setFoodStr(String(currentPrefs.foodPerDay));
    setErrors({});
  }, [currentPrefs, currentCityStore]);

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
      if (isResolving) {
        setIsResolving(false);
        setResolutionStatus('idle');
        return true;
      }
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
  }, [isEditMode, isResolving, showConfirmModal, showNewTripModal]);

  // Destination Search Submission & Polling Flow
  const handleSearchDestination = async (queryToSearch: string) => {
    const trimmed = queryToSearch.trim();
    if (!trimmed) return;

    triggerHaptic('medium');
    setIsResolving(true);
    setResolutionStatus('resolving');
    setErrorMessage('');
    setPollElapsedSec(0);

    try {
      const result = await placesRepository.resolveDestination(trimmed);

      if (result.status === 'ready' && result.city) {
        await applyResolvedCity(result.city);
        return;
      }

      if (result.status === 'ambiguous' && result.options && result.options.length > 0) {
        setResolutionStatus('ambiguous');
        setAmbiguousOptions(result.options);
        return;
      }

      if (result.status === 'generating') {
        setResolutionStatus('generating');
        const cityName = result.name || trimmed;
        setGenerationMessage(
          `Building ${cityName} for the first time, this takes about 20 seconds`
        );
        pollCityUntilReady(result.slug || result.cityId || trimmed, cityName);
        return;
      }

      if (result.status === 'not_found') {
        setResolutionStatus('not_found');
        setErrorMessage("We couldn't find that place, check the spelling");
        return;
      }

      if (result.status === 'rate_limited') {
        setResolutionStatus('rate_limited');
        setErrorMessage(
          result.error ||
            'Daily generation limit reached. Please try again tomorrow or pick a cached destination.'
        );
        return;
      }

      // 'failed'
      setResolutionStatus('failed');
      setErrorMessage(
        result.error || 'Failed to generate destination. Please try again.'
      );
    } catch (err: unknown) {
      setResolutionStatus('failed');
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg || 'An error occurred while connecting to the server.');
    }
  };

  const handleSelectAmbiguousOption = async (option: DestinationOption) => {
    triggerHaptic('medium');
    setIsResolving(true);
    setResolutionStatus('resolving');
    setErrorMessage('');
    setPollElapsedSec(0);

    try {
      const result = await placesRepository.resolveDestination({
        query: option.name,
        state: option.state,
        lat: option.lat,
        lng: option.lng,
      });

      if (result.status === 'ready' && result.city) {
        await applyResolvedCity(result.city);
        return;
      }

      if (result.status === 'generating') {
        setResolutionStatus('generating');
        const cityName = `${option.name}, ${option.state}`;
        setGenerationMessage(
          `Building ${cityName} for the first time, this takes about 20 seconds`
        );
        pollCityUntilReady(result.slug || result.cityId || option.name, cityName);
        return;
      }

      if (result.status === 'rate_limited') {
        setResolutionStatus('rate_limited');
        setErrorMessage(
          result.error ||
            'Daily generation limit reached. Maximum 5 destination generations per IP per day.'
        );
        return;
      }

      setResolutionStatus('failed');
      setErrorMessage(
        result.error || 'Failed to generate destination. Please try again.'
      );
    } catch (err: unknown) {
      setResolutionStatus('failed');
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg || 'An error occurred while connecting to the server.');
    }
  };

  const handleSelectStarterChip = async (item: (typeof POPULAR_INDIA_STARTERS)[0]) => {
    triggerHaptic('selection');
    // If Mysuru, instant offline bundled fallback
    if (item.name === 'Mysuru') {
      await applyResolvedCity(MYSURU_CITY);
      return;
    }

    // Check if city is cached already in repository
    const cached =
      (await placesRepository.getCityBySlug(item.slug)) ??
      (await placesRepository.getCityBySlug(item.name.toLowerCase()));

    if (cached && cached.status === 'ready') {
      await applyResolvedCity(cached);
      return;
    }

    // Unseen: trigger resolution with state
    setSearchQuery(`${item.name}, ${item.state}`);
    await handleSelectAmbiguousOption({
      name: item.name,
      state: item.state,
      lat: 0,
      lng: 0,
    });
  };

  const applyResolvedCity = async (cityToApply: City) => {
    setSelectedCity(cityToApply);
    setSearchQuery('');
    setIsResolving(false);
    setResolutionStatus('idle');
    triggerHaptic('success');

    // Fetch places for this city and update store
    try {
      const cityPlaces = await placesRepository.getPlaces(cityToApply.id);
      setPlaces(cityPlaces);
      setCurrentCity(cityToApply);
    } catch (err) {
      console.warn('Failed to load places for city:', err);
    }
  };

  const pollCityUntilReady = (slugOrId: string, cityName: string) => {
    const startTime = Date.now();
    const interval = setInterval(async () => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setPollElapsedSec(elapsed);

      if (elapsed > 90) {
        clearInterval(interval);
        setResolutionStatus('failed');
        setErrorMessage(
          `Building ${cityName} is taking longer than expected. Please retry in a few moments.`
        );
        return;
      }

      try {
        const city =
          (await placesRepository.getCityById(slugOrId)) ??
          (await placesRepository.getCityBySlug(slugOrId));

        if (city) {
          if (city.status === 'ready') {
            clearInterval(interval);
            await applyResolvedCity(city);
          } else if (city.status === 'failed') {
            clearInterval(interval);
            setResolutionStatus('failed');
            setErrorMessage(
              city.errorMessage ||
                `Failed to build ${cityName}. Please try searching again.`
            );
          }
        }
      } catch (err) {
        console.warn('Polling error:', err);
      }
    }, 3000);
  };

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

  // Helper date buttons
  const setDateToday = () => {
    const today = new Date().toISOString().split('T')[0];
    setStartDate(today);
    setErrors((e) => ({ ...e, startDate: undefined }));
  };

  const setDateTomorrow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setStartDate(tomorrow.toISOString().split('T')[0]);
    setErrors((e) => ({ ...e, startDate: undefined }));
  };

  const clearDate = () => {
    setStartDate('');
    setErrors((e) => ({ ...e, startDate: undefined }));
  };

  const savePreferencesAndNavigate = (shouldClearStops: boolean) => {
    const budgetNum = parseInt(budgetStr.trim(), 10);
    const foodNum = parseInt(foodStr.trim(), 10);

    if (shouldClearStops) {
      clearTrip();
    } else if (!isEditMode && selectedCity.name !== currentPrefs.city) {
      clearTrip();
    }

    setPreferences({
      city: selectedCity.name,
      cityId: selectedCity.id,
      startDate: startDate.trim() || undefined,
      budget: budgetNum,
      days,
      interests,
      travelMode,
      dayStart,
      dayEnd,
      foodPerDay: foodNum,
    });
    setCurrentCity(selectedCity);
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

    if (startDate.trim()) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(startDate.trim())) {
        newErrors.startDate = 'Please enter a valid date in YYYY-MM-DD format.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (isEditMode && stops.length > 0) {
      const cityChanged = selectedCity.name !== currentPrefs.city;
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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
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
              Your places. Your budget. Your plan. Travio balances travel time,
              costs and attractions dynamically.
            </Text>
          </LinearGradient>

          {/* 1. Destination Search & Selection */}
          <Card>
            <SectionHeader
              title="1. Destination"
              subtitle="Search any destination in India or pick below:"
              icon={
                <Ionicons name="location-outline" size={20} color={colors.primary} />
              }
            />

            {/* Destination Search Input */}
            <View style={styles.searchRow}>
              <View
                style={[
                  styles.searchBar,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="search"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.searchIcon}
                />
                <TextInput
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                  placeholder="e.g. Manali, Ooty, Goa, Mysuru..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                  onSubmitEditing={() => handleSearchDestination(searchQuery)}
                  accessibilityLabel="Search destination"
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => setSearchQuery('')}
                    style={styles.clearSearchBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Clear query"
                  >
                    <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <TouchableOpacity
                style={[
                  styles.searchSubmitBtn,
                  { backgroundColor: colors.primary },
                  Shadows.sm,
                ]}
                onPress={() => handleSearchDestination(searchQuery)}
                disabled={!searchQuery.trim() || isResolving}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Submit search"
              >
                <Text style={styles.searchSubmitText}>Search</Text>
              </TouchableOpacity>
            </View>

            {/* Active Destination Card */}
            <View
              style={[
                styles.selectedCityBanner,
                {
                  backgroundColor: colors.primarysoft,
                  borderColor: colors.primary,
                },
              ]}
            >
              <View style={styles.selectedCityIconBox}>
                <Ionicons name="navigate" size={20} color={colors.primary} />
              </View>
              <View style={styles.selectedCityInfo}>
                <View style={styles.selectedCityHeader}>
                  <Text
                    style={[
                      Typography.title3,
                      { color: colors.textPrimary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    {[selectedCity.name, selectedCity.region].filter(Boolean).join(', ')}
                  </Text>
                  {selectedCity.source === 'ai' ? (
                    <Badge
                      label="AI-estimated"
                      variant="warning"
                      size="sm"
                      icon={<Ionicons name="sparkles" size={10} color="#B45309" />}
                    />
                  ) : (
                    <Badge
                      label="Verified"
                      variant="success"
                      size="sm"
                      icon={<Ionicons name="checkmark-circle" size={10} color="#059669" />}
                    />
                  )}
                </View>
                <Text
                  style={[Typography.caption, { color: colors.textSecondary }]}
                >
                  {[selectedCity.region, 'India'].filter(Boolean).join(', ')}
                </Text>

                {/* Best Time To Visit Banner */}
                {selectedCity.bestTimeToVisit ? (
                  <View
                    style={[
                      styles.bestTimeBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons name="calendar-outline" size={15} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          Typography.tiny,
                          { color: colors.primaryDark, fontFamily: FontFamily.bold },
                        ]}
                      >
                        BEST TIME TO VISIT
                      </Text>
                      <Text
                        style={[
                          Typography.caption,
                          { color: colors.textPrimary, fontFamily: FontFamily.medium, marginTop: 1 },
                        ]}
                      >
                        {selectedCity.bestTimeToVisit}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {selectedCity.typicalDailyBudgetHint ? (
                  <View style={styles.cityDetailRow}>
                    <Ionicons name="bulb-outline" size={13} color={colors.accent} />
                    <Text
                      style={[
                        Typography.tiny,
                        { color: colors.textSecondary, flex: 1, marginLeft: 4 },
                      ]}
                    >
                      Daily budget hint: {formatINR(selectedCity.typicalDailyBudgetHint)}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Popular in India Starter Chips */}
            <View style={styles.chipsSection}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textSecondary, marginBottom: Spacing.xs },
                ]}
              >
                POPULAR IN INDIA
              </Text>
              <View style={styles.chipsContainer}>
                {POPULAR_INDIA_STARTERS.map((item) => {
                  const isSelected =
                    selectedCity.name.toLowerCase() === item.name.toLowerCase() ||
                    selectedCity.slug === item.slug;
                  const label = `${item.name}, ${item.state}`;
                  return (
                    <Chip
                      key={`pop-india-${item.slug}`}
                      label={label}
                      selected={isSelected}
                      onPress={() => handleSelectStarterChip(item)}
                      size="sm"
                      icon={
                        item.isVerified ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={12}
                            color={isSelected ? '#FFFFFF' : '#059669'}
                          />
                        ) : (
                          <Ionicons
                            name="location-outline"
                            size={12}
                            color={isSelected ? '#FFFFFF' : colors.primary}
                          />
                        )
                      }
                    />
                  );
                })}
              </View>
            </View>

            {/* Recently Used Destinations */}
            {recentCities.length > 0 ? (
              <View style={styles.chipsSection}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: colors.textSecondary, marginBottom: Spacing.xs },
                  ]}
                >
                  RECENT DESTINATIONS
                </Text>
                <View style={styles.chipsContainer}>
                  {recentCities.map((rc) => {
                    const isSelected = selectedCity.id === rc.id;
                    const label = rc.region ? `${rc.name}, ${rc.region}` : rc.name;
                    return (
                      <Chip
                        key={`recent-${rc.id}`}
                        label={label}
                        selected={isSelected}
                        onPress={() => applyResolvedCity(rc)}
                        size="sm"
                        icon={
                          <Ionicons
                            name="time-outline"
                            size={12}
                            color={isSelected ? '#FFFFFF' : colors.primary}
                          />
                        }
                      />
                    );
                  })}
                </View>
              </View>
            ) : null}
          </Card>

          {/* 2. Budget & Duration */}
          <Card>
            <SectionHeader
              title="2. Budget & Duration"
              subtitle="Set your spending limit and length of stay:"
              icon={
                <Ionicons name="wallet-outline" size={20} color={colors.primary} />
              }
            />

            {/* Quick Pick Chips */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              QUICK BUDGET PRESETS
            </Text>
            <View style={styles.quickBudgetsRow}>
              {QUICK_BUDGETS.map((amount) => {
                const isSelected = currentBudgetNum === amount;
                return (
                  <Chip
                    key={amount}
                    label={formatINR(amount)}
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
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                TOTAL BUDGET (INR)
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: errors.budget ? colors.danger : colors.border,
                  },
                ]}
              >
                <Text style={[styles.currencyPrefix, { color: colors.primary }]}>
                  ₹
                </Text>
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
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {errors.budget}
                </Text>
              ) : null}
            </View>

            {/* Duration Stepper */}
            <View style={styles.stepperGroup}>
              <View style={styles.stepperInfo}>
                <Text
                  style={[
                    Typography.bodyBold,
                    { color: colors.textPrimary, fontFamily: FontFamily.bold },
                  ]}
                >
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
                  <Text
                    style={[
                      Typography.title2,
                      { color: colors.primary, fontFamily: FontFamily.bold },
                    ]}
                  >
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

            {/* Optional Trip Start Date */}
            <View style={styles.inputGroup}>
              <View style={styles.dateLabelRow}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  TRIP START DATE (OPTIONAL)
                </Text>
                <View style={styles.dateQuickRow}>
                  <TouchableOpacity
                    onPress={setDateToday}
                    style={styles.dateQuickBtn}
                  >
                    <Text
                      style={[
                        Typography.tiny,
                        { color: colors.primary, fontFamily: FontFamily.bold },
                      ]}
                    >
                      Today
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={setDateTomorrow}
                    style={styles.dateQuickBtn}
                  >
                    <Text
                      style={[
                        Typography.tiny,
                        { color: colors.primary, fontFamily: FontFamily.bold },
                      ]}
                    >
                      Tomorrow
                    </Text>
                  </TouchableOpacity>
                  {startDate ? (
                    <TouchableOpacity
                      onPress={clearDate}
                      style={styles.dateQuickBtn}
                    >
                      <Text
                        style={[
                          Typography.tiny,
                          { color: colors.danger, fontFamily: FontFamily.bold },
                        ]}
                      >
                        Clear
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: errors.startDate ? colors.danger : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={colors.primary}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={startDate}
                  onChangeText={(val) => {
                    setStartDate(val);
                    setErrors((e) => ({ ...e, startDate: undefined }));
                  }}
                  placeholder="YYYY-MM-DD (e.g. 2026-10-15)"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Trip start date"
                />
              </View>
              {errors.startDate ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {errors.startDate}
                </Text>
              ) : null}
              <Text
                style={[
                  Typography.tiny,
                  { color: colors.textMuted, marginTop: 4 },
                ]}
              >
                Used to warn if places are closed on specific days of your trip.
              </Text>
            </View>

            {/* Food Allowance */}
            <View style={styles.inputGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                FOOD ALLOWANCE (₹ / DAY)
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: errors.food ? colors.danger : colors.border,
                  },
                ]}
              >
                <Text style={[styles.currencyPrefix, { color: colors.primary }]}>
                  ₹
                </Text>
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
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {errors.food}
                </Text>
              ) : null}
            </View>
          </Card>

          {/* 3. Interests */}
          <Card>
            <SectionHeader
              title="3. Travel Interests"
              subtitle="Pick the experiences you want in your plan:"
              icon={
                <Ionicons name="heart-outline" size={20} color={colors.primary} />
              }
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
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {errors.interests}
              </Text>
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
                        backgroundColor: isSelected
                          ? colors.primarysoft
                          : colors.surfaceAlt,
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
                        },
                      ]}
                    >
                      {mode.label}
                    </Text>
                    <Text
                      style={[
                        Typography.tiny,
                        {
                          color: isSelected
                            ? colors.primaryDark
                            : colors.textMuted,
                        },
                      ]}
                    >
                      {mode.speed}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* 5. Daily Timing */}
          <Card>
            <SectionHeader
              title="5. Daily Schedule"
              subtitle="Set your preferred start and wrap-up times:"
              icon={<Ionicons name="time-outline" size={20} color={colors.primary} />}
            />

            <View style={styles.timingSection}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textSecondary, marginBottom: 8 },
                ]}
              >
                DAY START TIME
              </Text>
              <View style={styles.timePillsRow}>
                {START_TIMES.map((time) => {
                  const isSelected = dayStart === time;
                  return (
                    <Chip
                      key={`start-${time}`}
                      label={time}
                      selected={isSelected}
                      onPress={() => {
                        setDayStart(time);
                        setErrors((e) => ({ ...e, timing: undefined }));
                      }}
                      size="sm"
                    />
                  );
                })}
              </View>
            </View>

            <View style={[styles.timingSection, { marginTop: Spacing.md }]}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textSecondary, marginBottom: 8 },
                ]}
              >
                DAY END TIME
              </Text>
              <View style={styles.timePillsRow}>
                {END_TIMES.map((time) => {
                  const isSelected = dayEnd === time;
                  return (
                    <Chip
                      key={`end-${time}`}
                      label={time}
                      selected={isSelected}
                      onPress={() => {
                        setDayEnd(time);
                        setErrors((e) => ({ ...e, timing: undefined }));
                      }}
                      size="sm"
                    />
                  );
                })}
              </View>
            </View>

            {errors.timing ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {errors.timing}
              </Text>
            ) : null}
          </Card>

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Sticky Bottom Action Bar */}
      <View
        style={[
          styles.stickyBottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          Shadows.md,
        ]}
      >
        <View style={styles.actionButtonsContainer}>
          <View style={styles.btnRow}>
            {isEditMode ? (
              <Button
                label="Cancel"
                variant="outline"
                onPress={handleCancel}
                style={{ flex: 1 }}
              />
            ) : null}
            <Button
              label={isEditMode ? 'Save changes' : 'Start planning'}
              variant="primary"
              onPress={handleSave}
              style={{ flex: isEditMode ? 2 : 1 }}
            />
          </View>

          {isEditMode ? (
            <TouchableOpacity
              style={styles.newTripBtn}
              onPress={handleStartNewTrip}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Start completely new trip"
            >
              <Ionicons name="refresh-outline" size={15} color={colors.textSecondary} />
              <Text
                style={[Typography.caption, { color: colors.textSecondary }]}
              >
                Start New Trip (Clear Current Stops)
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Bottom Sheet for Ambiguous Destination Options */}
      <Modal
        visible={isResolving && resolutionStatus === 'ambiguous'}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setIsResolving(false);
          setResolutionStatus('idle');
        }}
      >
        <View style={styles.bottomSheetBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={() => {
              setIsResolving(false);
              setResolutionStatus('idle');
            }}
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Close selection sheet"
          />
          <View
            style={[
              styles.bottomSheetCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.lg,
            ]}
          >
            <View style={[styles.bottomSheetDragHandle, { backgroundColor: colors.border }]} />

            <View style={styles.bottomSheetHeaderRow}>
              <View
                style={[
                  styles.bottomSheetIconCircle,
                  { backgroundColor: colors.primarysoft },
                ]}
              >
                <Ionicons name="map" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    Typography.title3,
                    { color: colors.textPrimary, fontFamily: FontFamily.bold },
                  ]}
                >
                  Select Destination
                </Text>
                <Text
                  style={[
                    Typography.caption,
                    { color: colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  Multiple places match &quot;{searchQuery.trim()}&quot;. Please pick your destination:
                </Text>
              </View>
            </View>

            <View style={styles.bottomSheetList}>
              {ambiguousOptions.map((opt, idx) => (
                <TouchableOpacity
                  key={`ambig-${idx}-${opt.name}-${opt.state}`}
                  style={[
                    styles.bottomSheetItem,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleSelectAmbiguousOption(opt)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${opt.name}, ${opt.state}`}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        Typography.body,
                        { fontFamily: FontFamily.bold, color: colors.textPrimary },
                      ]}
                    >
                      {opt.name}, {opt.state}
                    </Text>
                    <Text
                      style={[
                        Typography.caption,
                        { color: colors.textSecondary, marginTop: 2 },
                      ]}
                    >
                      India
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.primary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Button
              label="Cancel"
              variant="outline"
              onPress={() => {
                setIsResolving(false);
                setResolutionStatus('idle');
              }}
              style={{ width: '100%', marginTop: Spacing.sm }}
            />
          </View>
        </View>
      </Modal>

      {/* Generation & Resolution Progress / Error Modal (Centered) */}
      <Modal
        visible={isResolving && resolutionStatus !== 'ambiguous'}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (resolutionStatus !== 'generating') {
            setIsResolving(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {resolutionStatus === 'resolving' ? (
              <>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text
                  style={[
                    Typography.title3,
                    styles.modalTitle,
                    { color: colors.textPrimary },
                  ]}
                >
                  Finding Destination...
                </Text>
                <Text
                  style={[
                    Typography.body,
                    styles.modalSub,
                    { color: colors.textSecondary },
                  ]}
                >
                  Checking destination data and local attractions.
                </Text>
              </>
            ) : resolutionStatus === 'generating' ? (
              <>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text
                  style={[
                    Typography.title3,
                    styles.modalTitle,
                    { color: colors.textPrimary },
                  ]}
                >
                  Building Destination
                </Text>
                <Text
                  style={[
                    Typography.body,
                    styles.modalSub,
                    { color: colors.textSecondary },
                  ]}
                >
                  {generationMessage}
                </Text>
                <View
                  style={[
                    styles.progressTimerBox,
                    { backgroundColor: colors.surfaceAlt },
                  ]}
                >
                  <Ionicons name="hourglass-outline" size={16} color={colors.primary} />
                  <Text
                    style={[
                      Typography.caption,
                      { color: colors.primary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    {pollElapsedSec}s elapsed (max 90s)
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View
                  style={[
                    styles.modalIconCircle,
                    {
                      backgroundColor:
                        resolutionStatus === 'not_found'
                          ? colors.warningLight
                          : colors.dangerLight,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      resolutionStatus === 'not_found'
                        ? 'search-outline'
                        : 'alert-circle-outline'
                    }
                    size={32}
                    color={
                      resolutionStatus === 'not_found'
                        ? colors.warning
                        : colors.danger
                    }
                  />
                </View>
                <Text
                  style={[
                    Typography.title3,
                    styles.modalTitle,
                    { color: colors.textPrimary },
                  ]}
                >
                  {resolutionStatus === 'not_found'
                    ? 'Destination Not Found'
                    : resolutionStatus === 'rate_limited'
                    ? 'Quota Reached'
                    : 'Destination Unavailable'}
                </Text>
                <Text
                  style={[
                    Typography.body,
                    styles.modalSub,
                    { color: colors.textSecondary },
                  ]}
                >
                  {errorMessage}
                </Text>

                <View style={styles.modalButtons}>
                  <Button
                    label="Dismiss"
                    variant="outline"
                    onPress={() => setIsResolving(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Retry"
                    variant="primary"
                    onPress={() => handleSearchDestination(searchQuery)}
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal: City/Days Changed */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.modalIconCircle,
                { backgroundColor: colors.warningLight },
              ]}
            >
              <Ionicons name="alert-circle" size={32} color={colors.warning} />
            </View>
            <Text
              style={[
                Typography.title3,
                styles.modalTitle,
                { color: colors.textPrimary },
              ]}
            >
              Destination Changed
            </Text>
            <Text
              style={[
                Typography.body,
                styles.modalSub,
                { color: colors.textSecondary },
              ]}
            >
              You have {stops.length} planned stop{stops.length > 1 ? 's' : ''}.
              Changing your destination requires clearing your current stops to
              build a new itinerary.
            </Text>

            <View style={styles.modalButtons}>
              <Button
                label="Keep Stops"
                variant="outline"
                onPress={() => setShowConfirmModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Clear & Save"
                variant="primary"
                onPress={handleConfirmClearAndSave}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal: Start New Trip */}
      <Modal
        visible={showNewTripModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewTripModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.modalIconCircle,
                { backgroundColor: colors.dangerLight },
              ]}
            >
              <Ionicons name="trash-outline" size={32} color={colors.danger} />
            </View>
            <Text
              style={[
                Typography.title3,
                styles.modalTitle,
                { color: colors.textPrimary },
              ]}
            >
              Clear Current Trip?
            </Text>
            <Text
              style={[
                Typography.body,
                styles.modalSub,
                { color: colors.textSecondary },
              ]}
            >
              This will remove all {stops.length} planned stops from your current
              itinerary. Saved trips will not be affected.
            </Text>

            <View style={styles.modalButtons}>
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => setShowNewTripModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Clear Trip"
                variant="primary"
                onPress={handleConfirmNewTrip}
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  headerBackBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBanner: {
    borderRadius: Radius.card,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.md,
  },
  heroLogoBadge: {
    backgroundColor: '#F8FAF9',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  heroLogo: {
    width: 140,
    height: 34,
  },
  heroTitle: {
    ...Typography.title1,
    fontFamily: FontFamily.bold,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  heroSubtitle: {
    ...Typography.caption,
    fontFamily: FontFamily.regular,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 320,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    height: 46,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    height: '100%',
  },
  clearSearchBtn: {
    padding: 4,
  },
  searchSubmitBtn: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchSubmitText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
  },
  selectedCityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  selectedCityIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.sm,
  },
  selectedCityInfo: {
    flex: 1,
  },
  selectedCityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  chipsSection: {
    marginTop: Spacing.xs,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  fieldLabel: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    letterSpacing: 0.5,
  },
  quickBudgetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.md,
    marginTop: 6,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.md,
  },
  stepperInfo: {
    flex: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperValueBox: {
    minWidth: 70,
    alignItems: 'center',
  },
  dateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateQuickRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  dateQuickBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  emojiIcon: {
    fontSize: 16,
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
  progressTimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    marginTop: Spacing.sm,
  },
  cityDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  bestTimeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginTop: 6,
  },
  bottomSheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  bottomSheetCard: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xl : Spacing.lg,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  bottomSheetDragHandle: {
    width: 38,
    height: 4,
    borderRadius: Radius.full,
    alignSelf: 'center',
    marginBottom: Spacing.xs,
  },
  bottomSheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  bottomSheetIconCircle: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomSheetList: {
    width: '100%',
    gap: Spacing.xs,
    marginVertical: Spacing.xs,
  },
  bottomSheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});
