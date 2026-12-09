import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { TravioLogo } from '@/components/TravioLogo';
import { Badge } from '@/components/ui/Badge';
import { Button, Card, Chip, ResponsiveContainer, SectionHeader } from '@/components/ui';
import { COST_PER_KM, DEFAULT_FOOD_PER_DAY, SPEED_KMH } from '@/constants/config';
import {
  CATEGORY_LIST,
  FontFamily,
  Layout,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import {
  BUDGET_TIER_LABELS,
  BUDGET_TIER_OPTIONS,
  calculateBudgetTiers,
  parseBudgetTierLabel,
  resolveBudgetInputValue,
} from '@/lib/budget';
import { MYSURU_CITY, placesRepository } from '@/lib/data/placesRepository';
import { formatINR, formatTime12h } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { timeStringToMinutes } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { BudgetTier, Category, City, DestinationOption, TravelMode } from '@/types';

export const POPULAR_INDIA_STARTERS: {
  name: string;
  state: string;
  slug: string;
  isVerified?: boolean;
}[] = [
  { name: 'Mysuru', state: 'Karnataka', slug: 'mysuru-karnataka', isVerified: true },
  { name: 'Bengaluru', state: 'Karnataka', slug: 'bengaluru-karnataka', isVerified: true },
  { name: 'Coorg', state: 'Karnataka', slug: 'coorg-karnataka', isVerified: true },
  { name: 'Chikkamagaluru', state: 'Karnataka', slug: 'chikkamagaluru-karnataka', isVerified: true },
  { name: 'Mangaluru', state: 'Karnataka', slug: 'mangaluru-karnataka', isVerified: true },
  { name: 'Udupi', state: 'Karnataka', slug: 'udupi-karnataka', isVerified: true },
  { name: 'Hampi', state: 'Karnataka', slug: 'hampi-karnataka', isVerified: true },
];

const TRAVEL_MODES: {
  id: TravelMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'own_vehicle', label: 'Own Vehicle', icon: 'car-sport-outline' },
  { id: 'bike', label: 'Bike', icon: 'bicycle-outline' },
  { id: 'auto', label: 'Auto', icon: 'flash-outline' },
  { id: 'cab', label: 'Cab', icon: 'car-outline' },
];

const START_TIMES = ['08:00', '09:00', '10:00', '11:00'];
const END_TIMES = ['17:00', '18:00', '19:00', '20:00', '21:00'];

export default function PreferencesScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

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
  const storePlaces = useTripStore((state) => state.places);
  const clearTrip = useTripStore((state) => state.clearTrip);

  const isEditMode = hasConfiguredPreferences;

  // Destination Search & Chips State
  const [selectedCity, setSelectedCity] = useState<City>(
    currentCityStore ?? MYSURU_CITY
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [recentCities, setRecentCities] = useState<City[]>([]);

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
  const budgetInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [selectedBudgetTier, setSelectedBudgetTier] = useState<BudgetTier | null>(
    currentPrefs.budgetTier ?? null
  );
  const [budgetStr, setBudgetStr] = useState(
    currentPrefs.budgetTier
      ? BUDGET_TIER_LABELS[currentPrefs.budgetTier]
      : String(currentPrefs.budget)
  );
  const [days, setDays] = useState(currentPrefs.days);
  const [membersStr, setMembersStr] = useState(String(currentPrefs.members ?? 1));
  const [startDate, setStartDate] = useState(currentPrefs.startDate ?? '');
  const [interests, setInterests] = useState<Category[]>(currentPrefs.interests);
  const [travelMode, setTravelMode] = useState<TravelMode>(currentPrefs.travelMode);
  const [dayStart, setDayStart] = useState(currentPrefs.dayStart);
  const [dayEnd, setDayEnd] = useState(currentPrefs.dayEnd);
  const [foodStr, setFoodStr] = useState(String(currentPrefs.foodPerDay));
  const [showScheduleAdvanced, setShowScheduleAdvanced] = useState(false);

  // Confirmation Modals
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showNewTripModal, setShowNewTripModal] = useState(false);

  // Errors
  const [errors, setErrors] = useState<{
    members?: string;
    budget?: string;
    interests?: string;
    timing?: string;
    food?: string;
    startDate?: string;
  }>({});

  // Load Recent Destinations
  useEffect(() => {
    let mounted = true;
    const loadDestinations = async () => {
      try {
        const recent = await placesRepository.getRecentCities();
        if (mounted) {
          setRecentCities(recent);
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
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (currentCityStore) {
        setSelectedCity(currentCityStore);
      }
      setSelectedBudgetTier(currentPrefs.budgetTier ?? null);
      setBudgetStr(
        currentPrefs.budgetTier
          ? BUDGET_TIER_LABELS[currentPrefs.budgetTier]
          : String(currentPrefs.budget)
      );
      setDays(currentPrefs.days);
      setMembersStr(String(currentPrefs.members ?? 1));
      setStartDate(currentPrefs.startDate ?? '');
      setInterests(currentPrefs.interests);
      setTravelMode(currentPrefs.travelMode);
      setDayStart(currentPrefs.dayStart);
      setDayEnd(currentPrefs.dayEnd);
      setFoodStr(String(currentPrefs.foodPerDay));
      setErrors({});
    });
    return () => {
      cancelled = true;
    };
  }, [currentPrefs, currentCityStore]);

  const handleCancel = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/discover');
    }
  }, [router]);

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
  }, [isEditMode, isResolving, showConfirmModal, showNewTripModal, handleCancel]);

  const applyResolvedCity = useCallback(async (cityToApply: City) => {
    setSelectedCity(cityToApply);
    setSearchQuery('');
    setIsResolving(false);
    setResolutionStatus('idle');
    triggerHaptic('success');

    try {
      const cityPlaces = await placesRepository.getPlaces(cityToApply.id);
      setPlaces(cityPlaces);
      setCurrentCity(cityToApply);
    } catch (err) {
      console.warn('Failed to load places for city:', err);
    }
  }, [setPlaces, setCurrentCity]);

  const pollCityUntilReady = useCallback((slugOrId: string, cityName: string) => {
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
  }, [applyResolvedCity]);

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
    if (item.name === 'Mysuru') {
      await applyResolvedCity(MYSURU_CITY);
      return;
    }

    if (item.isVerified) {
      const resolved = await placesRepository.resolveDestination(item.name);
      if (resolved.status === 'ready' && resolved.city) {
        await applyResolvedCity(resolved.city);
        return;
      }
    }

    const cached =
      (await placesRepository.getCityBySlug(item.slug)) ??
      (await placesRepository.getCityBySlug(item.name.toLowerCase()));

    if (cached && cached.status === 'ready') {
      await applyResolvedCity(cached);
      return;
    }

    setSearchQuery(`${item.name}, ${item.state}`);
    await handleSelectAmbiguousOption({
      name: item.name,
      state: item.state,
      lat: 0,
      lng: 0,
    });
  };

  const toggleInterest = (category: Category) => {
    triggerHaptic('selection');
    setInterests((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
    setErrors((e) => ({ ...e, interests: undefined }));
  };

  const handleDaysChange = (delta: number) => {
    triggerHaptic('selection');
    setDays((prev) => Math.max(1, Math.min(7, prev + delta)));
  };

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

  const parsedMembersRaw = parseInt(membersStr.trim(), 10);
  const members = Number.isNaN(parsedMembersRaw)
    ? 1
    : Math.max(1, Math.min(50, parsedMembersRaw));

  const availableTravelModes = useMemo(
    () => (members > 1 ? TRAVEL_MODES.filter((m) => m.id !== 'bike') : TRAVEL_MODES),
    [members]
  );

  const effectiveTravelMode: TravelMode =
    members > 1 && travelMode === 'bike' ? 'auto' : travelMode;

  const handleMembersChange = (delta: number) => {
    triggerHaptic('selection');
    const next = Math.max(1, Math.min(50, members + delta));
    setMembersStr(String(next));
    if (next > 1 && travelMode === 'bike') {
      setTravelMode('auto');
    }
    if (errors.members) {
      setErrors((e) => ({ ...e, members: undefined }));
    }
  };

  const handleMembersInput = (val: string) => {
    const digitsOnly = val.replace(/[^0-9]/g, '');
    setMembersStr(digitsOnly);
    const nextParsed = parseInt(digitsOnly, 10);
    if (!Number.isNaN(nextParsed) && nextParsed > 1 && travelMode === 'bike') {
      setTravelMode('auto');
    }
    if (errors.members) {
      setErrors((e) => ({ ...e, members: undefined }));
    }
  };

  const parsedFoodForTiers = parseInt(foodStr.trim(), 10);
  const budgetTiers = useMemo(
    () =>
      calculateBudgetTiers({
        places: storePlaces,
        days,
        members,
        travelMode: effectiveTravelMode,
        foodPerDay: Number.isNaN(parsedFoodForTiers)
          ? DEFAULT_FOOD_PER_DAY
          : parsedFoodForTiers,
      }),
    [storePlaces, days, members, effectiveTravelMode, parsedFoodForTiers]
  );

  const handleSelectBudgetTier = (tier: BudgetTier) => {
    triggerHaptic('selection');
    setSelectedBudgetTier(tier);
    setBudgetStr(BUDGET_TIER_LABELS[tier]);
    setErrors((e) => ({ ...e, budget: undefined }));
  };

  const handleBudgetInputChange = (val: string) => {
    const matchedTier = parseBudgetTierLabel(val);
    if (matchedTier) {
      setSelectedBudgetTier(matchedTier);
      setBudgetStr(val);
    } else if (selectedBudgetTier !== null) {
      // Transition cleanly from a named tier preset ("Lowest") back to numeric entry
      const digitsOnly = val.replace(/[^\d]/g, '');
      setSelectedBudgetTier(null);
      setBudgetStr(digitsOnly);
    } else {
      setSelectedBudgetTier(null);
      setBudgetStr(val);
    }
    setErrors((e) => ({ ...e, budget: undefined }));
  };

  const handleClearBudget = () => {
    triggerHaptic('light');
    setSelectedBudgetTier(null);
    setBudgetStr('');
    setErrors((e) => ({ ...e, budget: undefined }));
    budgetInputRef.current?.focus();
  };

  const savePreferencesAndNavigate = (shouldClearStops: boolean) => {
    const budgetNum = resolveBudgetInputValue(
      budgetStr,
      selectedBudgetTier,
      budgetTiers
    );
    const tierToSave =
      selectedBudgetTier ?? parseBudgetTierLabel(budgetStr) ?? undefined;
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
      budgetTier: tierToSave,
      days,
      members,
      interests,
      travelMode: effectiveTravelMode,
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
    const budgetNum = resolveBudgetInputValue(
      budgetStr,
      selectedBudgetTier,
      budgetTiers
    );
    const foodNum = parseInt(foodStr.trim(), 10);
    const newErrors: typeof errors = {};

    if (Number.isNaN(parsedMembersRaw) || parsedMembersRaw < 1 || parsedMembersRaw > 50) {
      newErrors.members = 'Please enter 1 to 50 members.';
    }

    if (!budgetNum || budgetNum <= 0) {
      newErrors.budget = 'Please enter a valid trip budget greater than ₹0.';
    }

    if (interests.length === 0) {
      newErrors.interests = 'Please select at least one interest.';
    }

    if (isNaN(foodNum) || foodNum < 0) {
      newErrors.food = 'Meal allowance must be ₹0 or more per day.';
    }

    const startMins = timeStringToMinutes(dayStart);
    const endMins = timeStringToMinutes(dayEnd);
    if (startMins >= endMins) {
      newErrors.timing = 'Start time must be before end time.';
    }

    if (startDate.trim()) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(startDate.trim())) {
        newErrors.startDate = 'Please enter a valid date in YYYY-MM-DD format.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      if (newErrors.food || newErrors.timing || newErrors.startDate) {
        setShowScheduleAdvanced(true);
      }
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

  const activeBudgetTier = selectedBudgetTier ?? parseBudgetTierLabel(budgetStr);
  const currentBudgetNum = resolveBudgetInputValue(
    budgetStr,
    selectedBudgetTier,
    budgetTiers
  );
  const formattedBudgetPreview =
    currentBudgetNum > 0
      ? activeBudgetTier
        ? BUDGET_TIER_LABELS[activeBudgetTier]
        : formatINR(currentBudgetNum)
      : '₹0';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      <Stack.Screen
        options={{
          title: isEditMode ? 'Trip Setup' : 'Plan Your Trip',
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
                  <Ionicons name="arrow-back" size={22} color={colors.primary} />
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
          <ResponsiveContainer style={styles.contentStack}>
            {/* Friendly Hero Banner */}
            <LinearGradient
              colors={[colors.primaryDark, colors.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroBanner}
            >
              <View style={styles.heroTopRow}>
                <View style={styles.heroLogoBadge}>
                  <TravioLogo size="compact" tone="light" />
                </View>
                <View style={styles.heroTagPill}>
                  <Text style={styles.heroTagText}>India Planner</Text>
                </View>
              </View>

              <Text style={styles.heroTitle}>
                {isEditMode ? 'Update your trip basics' : 'Where would you like to go?'}
              </Text>
              <Text style={styles.heroSubtitle}>
                Pick a city, set your budget, and choose what you love. You stay in complete control of every stop.
              </Text>
            </LinearGradient>

            {/* Step 1: Destination & Members */}
            <Card>
              <SectionHeader
                title="1. Destination & Members"
                subtitle="Search any Indian city, pick a popular spot, and set group size"
                icon={<Ionicons name="location-outline" size={20} color={colors.primary} />}
              />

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
                  <Ionicons name="search" size={18} color={colors.textMuted} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.textPrimary }]}
                    placeholder="Try Mysore, Kashmir, Mangalore, Goa..."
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
                    {
                      backgroundColor: searchQuery.trim() ? colors.primary : colors.surfaceAlt,
                      borderColor: searchQuery.trim() ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => handleSearchDestination(searchQuery)}
                  disabled={!searchQuery.trim() || isResolving}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Submit search"
                >
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={searchQuery.trim() ? '#FFFFFF' : colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              {/* Selected Destination Card */}
              <View
                style={[
                  styles.selectedCityBanner,
                  {
                    backgroundColor: colors.primarysoft,
                    borderColor: colors.primaryLight,
                  },
                ]}
              >
                <View style={[styles.selectedCityIconBox, { backgroundColor: colors.surface }]}>
                  <Ionicons name="navigate" size={18} color={colors.primary} />
                </View>

                <View style={styles.selectedCityInfo}>
                  <View style={styles.selectedCityHeader}>
                    <Text
                      style={[
                        Typography.title3,
                        { color: colors.textPrimary, fontFamily: FontFamily.bold, flex: 1 },
                      ]}
                      numberOfLines={1}
                    >
                      {[selectedCity.name, selectedCity.region].filter(Boolean).join(', ')}
                    </Text>

                    {selectedCity.source === 'ai' ? (
                      <Badge
                        label="AI est."
                        variant="warning"
                        size="sm"
                        icon={<Ionicons name="sparkles" size={10} color={colors.warning} />}
                      />
                    ) : (
                      <Badge
                        label="Verified"
                        variant="success"
                        size="sm"
                        icon={<Ionicons name="checkmark-circle" size={10} color={colors.success} />}
                      />
                    )}
                  </View>

                  {selectedCity.bestTimeToVisit ? (
                    <Text
                      style={[
                        Typography.caption,
                        { color: colors.textSecondary, marginTop: 2 },
                      ]}
                    >
                      Best time: {selectedCity.bestTimeToVisit}
                    </Text>
                  ) : null}
                </View>
              </View>

              {/* Popular in India */}
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                POPULAR DESTINATIONS
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChips}
              >
                {POPULAR_INDIA_STARTERS.map((item) => {
                  const isSelected =
                    selectedCity.name.toLowerCase() === item.name.toLowerCase() ||
                    selectedCity.slug === item.slug;
                  return (
                    <Chip
                      key={`pop-india-${item.slug}`}
                      label={item.name}
                      selected={isSelected}
                      onPress={() => handleSelectStarterChip(item)}
                      size="sm"
                      icon={
                        <Ionicons
                          name={item.isVerified ? 'checkmark-circle' : 'location-outline'}
                          size={12}
                          color={
                            isSelected
                              ? '#FFFFFF'
                              : item.isVerified
                              ? colors.success
                              : colors.primary
                          }
                        />
                      }
                    />
                  );
                })}
              </ScrollView>

              {/* Recent Destinations */}
              {recentCities.length > 0 ? (
                <View style={styles.recentSection}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    RECENT
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalChips}
                  >
                    {recentCities.map((rc) => {
                      const isSelected = selectedCity.id === rc.id;
                      return (
                        <Chip
                          key={`recent-${rc.id}`}
                          label={rc.name}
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
                  </ScrollView>
                </View>
              ) : null}

              {/* Members Input & Stepper */}
              <View
                style={[
                  styles.membersCard,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: errors.members ? colors.danger : colors.border,
                  },
                ]}
              >
                <View style={styles.stepperInfo}>
                  <Text
                    style={[
                      Typography.bodyBold,
                      { color: colors.textPrimary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    Members
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                    How many people (1 to 50)
                  </Text>
                </View>

                <View style={styles.stepperControls}>
                  <TouchableOpacity
                    style={[
                      styles.stepperBtn,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: members <= 1 ? 0.4 : 1,
                      },
                    ]}
                    onPress={() => handleMembersChange(-1)}
                    disabled={members <= 1}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease members"
                  >
                    <Ionicons name="remove" size={18} color={colors.textPrimary} />
                  </TouchableOpacity>

                  <View
                    style={[
                      styles.membersInputBox,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <TextInput
                      style={[
                        styles.membersInputText,
                        { color: colors.primary, fontFamily: FontFamily.extraBold },
                      ]}
                      value={membersStr}
                      onChangeText={handleMembersInput}
                      keyboardType="number-pad"
                      maxLength={2}
                      selectTextOnFocus
                      accessibilityLabel="Number of members"
                    />
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.stepperBtn,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: members >= 50 ? 0.4 : 1,
                      },
                    ]}
                    onPress={() => handleMembersChange(1)}
                    disabled={members >= 50}
                    accessibilityRole="button"
                    accessibilityLabel="Increase members"
                  >
                    <Ionicons name="add" size={18} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>
              </View>
              {errors.members ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {errors.members}
                </Text>
              ) : null}
            </Card>

            {/* Step 2: Budget & Days */}
            <Card>
              <SectionHeader
                title="2. Budget & Days"
                subtitle="How much you plan to spend and how long you are staying"
                icon={<Ionicons name="wallet-outline" size={20} color={colors.primary} />}
              />

              {/* Days Stepper */}
              <View
                style={[
                  styles.stepperCard,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <View style={styles.stepperInfo}>
                  <Text
                    style={[
                      Typography.bodyBold,
                      { color: colors.textPrimary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    Trip Length
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                    1 to 7 days
                  </Text>
                </View>

                <View style={styles.stepperControls}>
                  <TouchableOpacity
                    style={[
                      styles.stepperBtn,
                      {
                        backgroundColor: colors.surface,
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
                        { color: colors.primary, fontFamily: FontFamily.extraBold },
                      ]}
                    >
                      {days} {days === 1 ? 'Day' : 'Days'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.stepperBtn,
                      {
                        backgroundColor: colors.surface,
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

              {/* Budget Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  TOTAL TRIP BUDGET (INR)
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
                  {activeBudgetTier ? (
                    <Ionicons
                      name="pricetag-outline"
                      size={18}
                      color={colors.primary}
                      style={styles.budgetTierIcon}
                    />
                  ) : (
                    <Text style={[styles.currencyPrefix, { color: colors.primary }]}>₹</Text>
                  )}
                  <TextInput
                    ref={budgetInputRef}
                    style={[styles.textInput, { color: colors.textPrimary }]}
                    value={budgetStr}
                    onChangeText={handleBudgetInputChange}
                    keyboardType="numeric"
                    placeholder="Enter price in ₹ or pick a tier"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Trip Budget in INR"
                  />
                  {activeBudgetTier !== null || budgetStr.length > 0 ? (
                    <TouchableOpacity
                      onPress={handleClearBudget}
                      style={styles.clearBudgetBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel="Clear budget and enter price"
                    >
                      <Ionicons name="close-circle" size={19} color={colors.textMuted} />
                    </TouchableOpacity>
                  ) : null}
                </View>
                {errors.budget ? (
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {errors.budget}
                  </Text>
                ) : null}
              </View>

              {/* Budget Style Pills: Lowest / Feasible / Best */}
              <View style={styles.quickBudgetsRow}>
                {BUDGET_TIER_OPTIONS.map((tier) => {
                  const isSelected = activeBudgetTier === tier;
                  return (
                    <Chip
                      key={tier}
                      label={BUDGET_TIER_LABELS[tier]}
                      selected={isSelected}
                      onPress={() => handleSelectBudgetTier(tier)}
                      size="sm"
                      style={styles.budgetTierChip}
                    />
                  );
                })}
              </View>
            </Card>

            {/* Step 3: Interests & Travel Mode */}
            <Card>
              <SectionHeader
                title="3. Interests & Ride"
                subtitle="Helps rank the best places and compute travel fares"
                icon={<Ionicons name="compass-outline" size={20} color={colors.primary} />}
                actionText={`${interests.length} picked`}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 8 }]}>
                WHAT DO YOU ENJOY?
              </Text>
              <View style={styles.chipsContainer}>
                {CATEGORY_LIST.map((cat) => {
                  const isSelected = interests.includes(cat.id);
                  return (
                    <Chip
                      key={cat.id}
                      label={cat.label}
                      selected={isSelected}
                      onPress={() => toggleInterest(cat.id)}
                      style={styles.interestChip}
                      icon={
                        <Ionicons
                          name={cat.icon}
                          size={16}
                          color={isSelected ? '#FFFFFF' : cat.tint}
                        />
                      }
                    />
                  );
                })}
              </View>
              {errors.interests ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {errors.interests}
                </Text>
              ) : null}

              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.textSecondary, marginTop: Spacing.lg, marginBottom: 8 },
                ]}
              >
                HOW WILL YOU GET AROUND?
              </Text>
              <View style={styles.travelTilesRow}>
                {availableTravelModes.map((mode) => {
                  const isSelected = effectiveTravelMode === mode.id;
                  const costPerKm = COST_PER_KM[mode.id];
                  const speed = SPEED_KMH[mode.id];
                  return (
                    <TouchableOpacity
                      key={mode.id}
                      style={[
                        styles.travelTile,
                        {
                          backgroundColor: isSelected ? colors.primarysoft : colors.surfaceAlt,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        triggerHaptic('selection');
                        setTravelMode(mode.id);
                      }}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`Mode ${mode.label}`}
                    >
                      <Ionicons
                        name={mode.icon}
                        size={22}
                        color={isSelected ? colors.primary : colors.textSecondary}
                      />
                      <Text
                        style={[
                          Typography.caption,
                          {
                            fontFamily: FontFamily.bold,
                            color: isSelected ? colors.primary : colors.textPrimary,
                            marginTop: 4,
                            fontSize: 11.5,
                            textAlign: 'center',
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {mode.label}
                      </Text>
                      <Text style={[Typography.tiny, { color: colors.textMuted }]}>
                        {costPerKm === 0 ? 'Free' : `₹${costPerKm}/km`} · {speed}k
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Card>

            {/* Optional Schedule & Meals (Progressive Disclosure) */}
            <Card>
              <TouchableOpacity
                style={styles.advancedToggleHeader}
                onPress={() => {
                  triggerHaptic('light');
                  setShowScheduleAdvanced((prev) => !prev);
                }}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Toggle daily hours, start date, and food allowance"
              >
                <View style={styles.advancedLeft}>
                  <View style={[styles.advancedIconBox, { backgroundColor: colors.primarysoft }]}>
                    <Ionicons name="options-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        Typography.bodyBold,
                        { color: colors.textPrimary, fontFamily: FontFamily.bold },
                      ]}
                    >
                      Daily Hours, Meals & Dates
                    </Text>
                    <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                      {formatTime12h(dayStart)}–{formatTime12h(dayEnd)} · ₹{foodStr || '0'}/day food
                      {startDate ? ` · ${startDate}` : ''}
                    </Text>
                  </View>
                </View>

                <View style={[styles.customizePill, { backgroundColor: colors.surfaceAlt }]}>
                  <Text
                    style={[
                      Typography.tiny,
                      { color: colors.primary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    {showScheduleAdvanced ? 'Hide' : 'Edit'}
                  </Text>
                  <Ionicons
                    name={showScheduleAdvanced ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={colors.primary}
                  />
                </View>
              </TouchableOpacity>

              {showScheduleAdvanced ? (
                <View style={[styles.advancedBody, { borderTopColor: colors.borderLight }]}>
                  {/* Food Allowance */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      DAILY MEAL ALLOWANCE (₹ / DAY)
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
                      <Text style={[styles.errorText, { color: colors.danger }]}>
                        {errors.food}
                      </Text>
                    ) : null}
                  </View>

                  {/* Optional Trip Start Date */}
                  <View style={styles.inputGroup}>
                    <View style={styles.dateLabelRow}>
                      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                        START DATE (OPTIONAL)
                      </Text>
                      <View style={styles.dateQuickRow}>
                        <TouchableOpacity onPress={setDateToday} style={styles.dateQuickBtn}>
                          <Text
                            style={[
                              Typography.tiny,
                              { color: colors.primary, fontFamily: FontFamily.bold },
                            ]}
                          >
                            Today
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={setDateTomorrow} style={styles.dateQuickBtn}>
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
                          <TouchableOpacity onPress={clearDate} style={styles.dateQuickBtn}>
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
                        size={17}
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
                        placeholder="YYYY-MM-DD (e.g. 2026-12-20)"
                        placeholderTextColor={colors.textMuted}
                        accessibilityLabel="Trip start date"
                      />
                    </View>
                    {errors.startDate ? (
                      <Text style={[styles.errorText, { color: colors.danger }]}>
                        {errors.startDate}
                      </Text>
                    ) : null}
                  </View>

                  {/* Day Start & End */}
                  <View style={styles.timingSection}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 6 }]}>
                      DAY START TIME
                    </Text>
                    <View style={styles.timePillsRow}>
                      {START_TIMES.map((time) => (
                        <Chip
                          key={`start-${time}`}
                          label={formatTime12h(time)}
                          selected={dayStart === time}
                          onPress={() => {
                            setDayStart(time);
                            setErrors((e) => ({ ...e, timing: undefined }));
                          }}
                          size="sm"
                        />
                      ))}
                    </View>
                  </View>

                  <View style={[styles.timingSection, { marginTop: Spacing.md }]}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 6 }]}>
                      DAY END TIME
                    </Text>
                    <View style={styles.timePillsRow}>
                      {END_TIMES.map((time) => (
                        <Chip
                          key={`end-${time}`}
                          label={formatTime12h(time)}
                          selected={dayEnd === time}
                          onPress={() => {
                            setDayEnd(time);
                            setErrors((e) => ({ ...e, timing: undefined }));
                          }}
                          size="sm"
                        />
                      ))}
                    </View>
                  </View>

                  {errors.timing ? (
                    <Text style={[styles.errorText, { color: colors.danger }]}>
                      {errors.timing}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </Card>
          </ResponsiveContainer>

          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Sticky Bottom Action Bar */}
      <View
        style={[
          styles.stickyBottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom + Spacing.sm, Platform.OS === 'ios' ? Spacing.xl : Spacing.md),
          },
          Shadows.lg,
        ]}
      >
        <ResponsiveContainer style={styles.actionButtonsContainer}>
          <View style={styles.livePreviewLine}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
              {selectedCity.name} · {members} {members === 1 ? 'Member' : 'Members'} · {days}{' '}
              {days === 1 ? 'Day' : 'Days'} · {formattedBudgetPreview} budget
            </Text>
            {isEditMode ? (
              <TouchableOpacity
                onPress={handleStartNewTrip}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Start completely new trip"
              >
                <Text style={[Typography.caption, { color: colors.danger, fontFamily: FontFamily.bold }]}>
                  Clear Stops
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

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
              label={isEditMode ? 'Save Changes' : `Explore ${selectedCity.name}`}
              icon="arrow-forward"
              iconPosition="right"
              variant="primary"
              onPress={handleSave}
              style={{ flex: isEditMode ? 2 : 1 }}
            />
          </View>
        </ResponsiveContainer>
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
              <View style={[styles.bottomSheetIconCircle, { backgroundColor: colors.primarysoft }]}>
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
                <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  Multiple places match &quot;{searchQuery.trim()}&quot;. Pick one:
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
                    <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      India
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.primary} />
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

      {/* Generation & Resolution Progress / Error Modal */}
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
                <Text style={[Typography.title3, styles.modalTitle, { color: colors.textPrimary }]}>
                  Finding Destination...
                </Text>
                <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
                  Checking destination data and local attractions.
                </Text>
              </>
            ) : resolutionStatus === 'generating' ? (
              <>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[Typography.title3, styles.modalTitle, { color: colors.textPrimary }]}>
                  Building Destination
                </Text>
                <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
                  {generationMessage}
                </Text>
                <View style={[styles.progressTimerBox, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name="hourglass-outline" size={16} color={colors.primary} />
                  <Text style={[Typography.caption, { color: colors.primary, fontFamily: FontFamily.bold }]}>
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
                    size={30}
                    color={
                      resolutionStatus === 'not_found' ? colors.warning : colors.danger
                    }
                  />
                </View>
                <Text style={[Typography.title3, styles.modalTitle, { color: colors.textPrimary }]}>
                  {resolutionStatus === 'not_found'
                    ? 'Destination Not Found'
                    : resolutionStatus === 'rate_limited'
                    ? 'Quota Reached'
                    : 'Destination Unavailable'}
                </Text>
                <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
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
            <View style={[styles.modalIconCircle, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="alert-circle" size={30} color={colors.warning} />
            </View>
            <Text style={[Typography.title3, styles.modalTitle, { color: colors.textPrimary }]}>
              Destination or Days Changed
            </Text>
            <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
              You have {stops.length} planned stop{stops.length > 1 ? 's' : ''}. Would you like to clear them and start fresh?
            </Text>

            <View style={styles.modalButtons}>
              <Button
                label="Keep Stops"
                variant="outline"
                onPress={() => {
                  setShowConfirmModal(false);
                  savePreferencesAndNavigate(false);
                }}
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
            <View style={[styles.modalIconCircle, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="trash-outline" size={30} color={colors.danger} />
            </View>
            <Text style={[Typography.title3, styles.modalTitle, { color: colors.textPrimary }]}>
              Clear Current Stops?
            </Text>
            <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
              This removes all {stops.length} planned stops from your active itinerary. Saved trips remain untouched.
            </Text>

            <View style={styles.modalButtons}>
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => setShowNewTripModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Clear"
                variant="danger"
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
  },
  contentStack: {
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
    padding: Spacing.lg + 2,
    gap: Spacing.xs,
    ...Shadows.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  heroLogoBadge: {
    backgroundColor: 'rgba(4, 24, 28, 0.36)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  heroTagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  heroTagText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
  },
  heroTitle: {
    ...Typography.title1,
    fontFamily: FontFamily.extraBold,
    color: '#FFFFFF',
  },
  heroSubtitle: {
    ...Typography.caption,
    fontFamily: FontFamily.regular,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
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
    paddingHorizontal: Spacing.md,
    height: 46,
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    height: '100%',
  },
  clearSearchBtn: {
    padding: 4,
  },
  searchSubmitBtn: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedCityBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  selectedCityIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.sm,
  },
  selectedCityInfo: {
    flex: 1,
    gap: 2,
  },
  selectedCityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  fieldLabel: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    letterSpacing: 0.5,
  },
  horizontalChips: {
    gap: Spacing.xs,
    paddingTop: 6,
    paddingBottom: 2,
  },
  recentSection: {
    marginTop: Spacing.sm + 2,
  },
  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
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
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperValueBox: {
    minWidth: 74,
    alignItems: 'center',
  },
  membersCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  membersInputBox: {
    width: 56,
    height: 38,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
  },
  membersInputText: {
    ...Typography.title3,
    textAlign: 'center',
    width: '100%',
    paddingVertical: 0,
  },
  inputGroup: {
    marginBottom: Spacing.sm + 2,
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
    ...Typography.title2,
    fontFamily: FontFamily.bold,
    marginRight: 6,
  },
  budgetTierIcon: {
    marginRight: 8,
  },
  clearBudgetBtn: {
    padding: 4,
    marginLeft: Spacing.xs,
  },
  textInput: {
    flex: 1,
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
    height: '100%',
  },
  quickBudgetsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  budgetTierChip: {
    flex: 1,
    justifyContent: 'center',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  interestChip: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 44,
    borderRadius: Radius.md,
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
    paddingHorizontal: 4,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: 78,
  },
  advancedToggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  advancedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    flex: 1,
  },
  advancedIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customizePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  advancedBody: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm + 2,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xl : Spacing.md,
    borderTopWidth: 1,
  },
  actionButtonsContainer: {
    gap: Spacing.sm,
  },
  livePreviewLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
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
    borderWidth: 1,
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
    maxWidth: Layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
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
