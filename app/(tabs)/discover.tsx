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
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import placesData from '@/data/places.json';
import { rankPlaces, SortOption, sortRankedPlaces } from '@/lib/scoring';
import { useTripStore } from '@/store/tripStore';
import { Category, Place, ScoredPlace } from '@/types';

const allPlaces = placesData as Place[];

const CATEGORIES: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'historical', label: 'Historical' },
  { id: 'nature', label: 'Nature' },
  { id: 'religious', label: 'Religious' },
  { id: 'food', label: 'Food' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'museum', label: 'Museum' },
];

const SORT_OPTIONS: { id: SortOption; label: string; icon: string }[] = [
  { id: 'match', label: 'Best match', icon: 'sparkles' },
  { id: 'cheapest', label: 'Cheapest', icon: 'pricetag-outline' },
  { id: 'nearest', label: 'Nearest', icon: 'navigate-outline' },
  { id: 'rated', label: 'Top rated', icon: 'star-outline' },
];

export default function DiscoverScreen() {
  const router = useRouter();
  const preferences = useTripStore((state) => state.preferences);
  const stops = useTripStore((state) => state.stops);
  const addStop = useTripStore((state) => state.addStop);
  const removeStop = useTripStore((state) => state.removeStop);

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
    // 1. Filter by city: Prefer places in the selected city, or all if none
    const cityPlaces = allPlaces.filter((p) =>
      preferences.city ? p.city.toLowerCase() === preferences.city.toLowerCase() : true
    );
    const candidatePlaces = cityPlaces.length > 0 ? cityPlaces : allPlaces;

    // 2. Rank using multi-factor scoring
    const ranked = rankPlaces(candidatePlaces, preferences);

    // 3. Search text filter
    const query = searchQuery.trim().toLowerCase();
    const searched = query
      ? ranked.filter(
          (item) =>
            item.place.name.toLowerCase().includes(query) ||
            item.place.description.toLowerCase().includes(query) ||
            item.place.category.toLowerCase().includes(query)
        )
      : ranked;

    // 4. Category filter
    const categorized =
      selectedCategory === 'all'
        ? searched
        : searched.filter((item) => item.place.category === selectedCategory);

    // 5. Reference coordinate for "nearest" sort (center around first stop if available)
    const refPoint =
      candidatePlaces.length > 0
        ? { lat: candidatePlaces[0].lat, lng: candidatePlaces[0].lng }
        : undefined;

    // 6. Sort according to user preference
    return sortRankedPlaces(categorized, sortBy, refPoint);
  }, [preferences, searchQuery, selectedCategory, sortBy]);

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
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Search & Filter Header Bar */}
      <View style={styles.headerContainer}>
        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.light.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search ${preferences.city} attractions...`}
            placeholderTextColor={Colors.light.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Search attractions"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search text"
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={Colors.light.textMuted}
              />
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
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipSelected,
                ]}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={`Filter by ${cat.label}`}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sort Options Bar */}
        <View style={styles.sortBar}>
          <Text style={styles.sortLabel}>Sort by:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortPillsScroll}
          >
            {SORT_OPTIONS.map((opt) => {
              const isSelected = sortBy === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.sortPill,
                    isSelected && styles.sortPillSelected,
                  ]}
                  onPress={() => setSortBy(opt.id)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`Sort by ${opt.label}`}
                >
                  <Ionicons
                    name={opt.icon as keyof typeof Ionicons.glyphMap}
                    size={13}
                    color={isSelected ? '#FFFFFF' : Colors.light.textSecondary}
                  />
                  <Text
                    style={[
                      styles.sortPillText,
                      isSelected && styles.sortPillTextSelected,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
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
            colors={[Colors.light.primary]}
            tintColor={Colors.light.primary}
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
          <View style={styles.emptyContainer}>
            <Ionicons
              name="search-outline"
              size={48}
              color={Colors.light.textMuted}
            />
            <Text style={styles.emptyTitle}>No Attractions Found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search query, city, or category filter.
            </Text>
          </View>
        }
      />

      {/* Sticky Bottom Summary Bar */}
      <View style={styles.summaryBarWrapper}>
        <SummaryBar />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  headerContainer: {
    backgroundColor: Colors.light.surface,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    gap: Spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    marginHorizontal: Spacing.lg,
    height: 44, // Large touch target
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...Typography.bodyMedium,
    color: Colors.light.text,
    height: '100%',
  },
  categoriesScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  categoryChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  categoryChipText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  sortLabel: {
    ...Typography.tiny,
    color: Colors.light.textMuted,
    textTransform: 'uppercase',
  },
  sortPillsScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.light.backgroundAlt,
    minHeight: 32,
  },
  sortPillSelected: {
    backgroundColor: Colors.light.primary,
  },
  sortPillText: {
    ...Typography.tiny,
    color: Colors.light.textSecondary,
  },
  sortPillTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: 110, // Avoid overlapping sticky summary bar
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
  },
  summaryBarWrapper: {
    position: 'absolute',
    bottom: Spacing.sm,
    left: Spacing.md,
    right: Spacing.md,
  },
});
