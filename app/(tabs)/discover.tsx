import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlaceCard } from '@/components/PlaceCard';
import { SummaryBar } from '@/components/SummaryBar';
import { Chip, EmptyState } from '@/components/ui';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { useCurrentPlaces } from '@/lib/hooks';
import { rankPlaces, SortOption, sortRankedPlaces } from '@/lib/scoring';
import { useTripStore } from '@/store/tripStore';
import { Category, Place, ScoredPlace } from '@/types';

const CATEGORIES: { id: Category | 'all'; label: string; icon: string }[] = [
  { id: 'all', label: 'All', icon: '✨' },
  { id: 'historical', label: 'Historical', icon: '🏛️' },
  { id: 'nature', label: 'Nature', icon: '🌿' },
  { id: 'religious', label: 'Religious', icon: '🛕' },
  { id: 'food', label: 'Food', icon: '🍛' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️' },
  { id: 'adventure', label: 'Adventure', icon: '🧗' },
  { id: 'museum', label: 'Museum', icon: '🖼️' },
];

const SORT_OPTIONS: { id: SortOption; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'match', label: 'Best match', icon: 'sparkles' },
  { id: 'cheapest', label: 'Cheapest', icon: 'pricetag-outline' },
  { id: 'nearest', label: 'Nearest', icon: 'navigate-outline' },
  { id: 'rated', label: 'Top rated', icon: 'star-outline' },
];

export default function DiscoverScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const preferences = useTripStore((state) => state.preferences);
  const stops = useTripStore((state) => state.stops);
  const addStop = useTripStore((state) => state.addStop);
  const removeStop = useTripStore((state) => state.removeStop);
  const allPlaces = useCurrentPlaces();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('match');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 400);
  };

  // Filter and rank places
  const displayedPlaces: ScoredPlace[] = useMemo(() => {
    const cityPlaces = allPlaces.filter((p) =>
      preferences.city ? p.city.toLowerCase() === preferences.city.toLowerCase() : true
    );
    const candidatePlaces = cityPlaces.length > 0 ? cityPlaces : allPlaces;

    const ranked = rankPlaces(candidatePlaces, preferences);

    const query = searchQuery.trim().toLowerCase();
    const searched = query
      ? ranked.filter(
          (item) =>
            item.place.name.toLowerCase().includes(query) ||
            item.place.description.toLowerCase().includes(query) ||
            item.place.category.toLowerCase().includes(query)
        )
      : ranked;

    const categorized =
      selectedCategory === 'all'
        ? searched
        : searched.filter((item) => item.place.category === selectedCategory);

    const refPoint =
      candidatePlaces.length > 0
        ? { lat: candidatePlaces[0].lat, lng: candidatePlaces[0].lng }
        : undefined;

    return sortRankedPlaces(categorized, sortBy, refPoint);
  }, [allPlaces, preferences, searchQuery, selectedCategory, sortBy]);

  const handleToggleAdd = (placeId: string) => {
    const isAdded = stops.some((s) => s.placeId === placeId);
    if (isAdded) {
      removeStop(placeId, 1);
    } else {
      addStop(placeId, 1);
    }
  };

  const handleOpenDetail = (placeId: string) => {
    router.push({
      pathname: '/place-detail',
      params: { placeId },
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      {/* Search & Filter Header Bar */}
      <View
        style={[
          styles.headerContainer,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
          Shadows.sm,
        ]}
      >
        {/* Search Input */}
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
            placeholder={`Search ${preferences.city || 'all'} places...`}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Search attractions"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search text"
              style={styles.clearBtn}
            >
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Category Horizontal Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <Chip
                key={cat.id}
                label={cat.label}
                selected={isSelected}
                onPress={() => setSelectedCategory(cat.id)}
                icon={<Text style={styles.catEmoji}>{cat.icon}</Text>}
                size="sm"
              />
            );
          })}
        </ScrollView>

        {/* Sort Options Bar & Results Count */}
        <View style={styles.sortBar}>
          <View style={styles.countBadge}>
            <Text style={[Typography.tiny, { color: colors.textSecondary, fontFamily: FontFamily.bold }]}>
              {displayedPlaces.length} Places
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortPillsScroll}
          >
            {SORT_OPTIONS.map((opt) => {
              const isSelected = sortBy === opt.id;
              return (
                <Chip
                  key={opt.id}
                  label={opt.label}
                  selected={isSelected}
                  onPress={() => setSortBy(opt.id)}
                  icon={
                    <Ionicons
                      name={opt.icon}
                      size={12}
                      color={isSelected ? '#FFFFFF' : colors.textSecondary}
                    />
                  }
                  size="sm"
                />
              );
            })}
          </ScrollView>
        </View>
      </View>

      {/* Main Places List */}
      <FlatList
        data={displayedPlaces}
        keyExtractor={(item) => item.place.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const isAdded = stops.some((s) => s.placeId === item.place.id);
          return (
            <PlaceCard
              place={item.place}
              matchPercent={item.matchPercent}
              isAdded={isAdded}
              onPress={() => handleOpenDetail(item.place.id)}
              onToggleAdd={() => handleToggleAdd(item.place.id)}
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No Places Found"
            description="Try clearing your search query or selecting a different interest category."
            actionTitle="Reset filters"
            onActionPress={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            style={{ marginTop: Spacing.xl }}
          />
        }
      />

      {/* Sticky Bottom Floating Summary Bar */}
      <View style={styles.summaryBarWrapper}>
        <SummaryBar />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerContainer: {
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    ...Typography.bodyMedium,
    fontFamily: FontFamily.medium,
    marginLeft: Spacing.sm,
    height: '100%',
  },
  clearBtn: {
    padding: 4,
  },
  categoriesScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  catEmoji: {
    fontSize: 14,
  },
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  countBadge: {
    paddingRight: 4,
  },
  sortPillsScroll: {
    gap: Spacing.xs,
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: 110, // Avoid overlapping floating summary bar
  },
  summaryBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
