import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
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
import { Chip, EmptyState, ResponsiveContainer } from '@/components/ui';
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
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces } from '@/lib/hooks';
import { rankPlaces, SortOption, sortRankedPlaces } from '@/lib/scoring';
import { useTripStore } from '@/store/tripStore';
import { Category, ScoredPlace } from '@/types';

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
  const toggleSmartPlace = useTripStore((state) => state.toggleSmartPlace);
  const allPlaces = useCurrentPlaces();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('match');
  const [refreshing, setRefreshing] = useState(false);
  const [timeLimitNotice, setTimeLimitNotice] = useState<string | null>(null);
  const noticeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 400);
  };

  const { rankedPlaces, refPoint } = useMemo(() => {
    const cityPlaces = allPlaces.filter((p) =>
      preferences.city ? p.city.toLowerCase() === preferences.city.toLowerCase() : true
    );
    const candidatePlaces = cityPlaces.length > 0 ? cityPlaces : allPlaces;
    const ranked = rankPlaces(candidatePlaces, preferences);
    const ref =
      candidatePlaces.length > 0
        ? { lat: candidatePlaces[0].lat, lng: candidatePlaces[0].lng }
        : undefined;
    return { rankedPlaces: ranked, refPoint: ref };
  }, [allPlaces, preferences]);

  const displayedPlaces: ScoredPlace[] = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const searched = query
      ? rankedPlaces.filter(
          (item) =>
            item.place.name.toLowerCase().includes(query) ||
            item.place.description.toLowerCase().includes(query) ||
            item.place.category.toLowerCase().includes(query)
        )
      : rankedPlaces;

    const categorized =
      selectedCategory === 'all'
        ? searched
        : searched.filter((item) => item.place.category === selectedCategory);

    return sortRankedPlaces(categorized, sortBy, refPoint);
  }, [rankedPlaces, refPoint, searchQuery, selectedCategory, sortBy]);

  const daysByPlaceId = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const s of stops) {
      const existing = map.get(s.placeId);
      if (existing) {
        if (!existing.includes(s.day)) {
          existing.push(s.day);
        }
      } else {
        map.set(s.placeId, [s.day]);
      }
    }
    for (const days of map.values()) {
      days.sort((a, b) => a - b);
    }
    return map;
  }, [stops]);

  const handleToggleAdd = useCallback(
    (placeId: string) => {
      const result = toggleSmartPlace(placeId, allPlaces);
      if (!result.added && result.reason) {
        triggerHaptic('warning');
        setTimeLimitNotice(result.reason);
        if (noticeTimerRef.current) {
          clearTimeout(noticeTimerRef.current);
        }
        noticeTimerRef.current = setTimeout(() => {
          setTimeLimitNotice(null);
        }, 4500);
      } else {
        triggerHaptic('selection');
        setTimeLimitNotice(null);
      }
    },
    [toggleSmartPlace, allPlaces]
  );

  const handleOpenDetail = useCallback(
    (placeId: string) => {
      router.push({
        pathname: '/place-detail',
        params: { placeId },
      });
    },
    [router]
  );

  const renderPlaceItem = useCallback(
    ({ item }: { item: ScoredPlace }) => {
      const addedDays = daysByPlaceId.get(item.place.id);
      const isAdded = addedDays !== undefined && addedDays.length > 0;

      return (
        <View style={styles.cardWrap}>
          <PlaceCard
            place={item.place}
            matchPercent={item.matchPercent}
            isAdded={isAdded}
            addedDays={addedDays}
            onPress={handleOpenDetail}
            onToggleAdd={handleToggleAdd}
          />
        </View>
      );
    },
    [daysByPlaceId, handleOpenDetail, handleToggleAdd]
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      {/* Compact Search & Filter Bar */}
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
        <ResponsiveContainer style={styles.headerInner}>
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
            <Ionicons name="search" size={17} color={colors.textMuted} />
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
            <Chip
              label="All"
              selected={selectedCategory === 'all'}
              onPress={() => {
                triggerHaptic('selection');
                setSelectedCategory('all');
              }}
              icon={
                <Ionicons
                  name="apps-outline"
                  size={14}
                  color={selectedCategory === 'all' ? '#FFFFFF' : colors.primary}
                />
              }
              size="sm"
            />
            {CATEGORY_LIST.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <Chip
                  key={cat.id}
                  label={cat.label}
                  selected={isSelected}
                  onPress={() => {
                    triggerHaptic('selection');
                    setSelectedCategory(cat.id);
                  }}
                  icon={
                    <Ionicons
                      name={cat.icon}
                      size={14}
                      color={isSelected ? '#FFFFFF' : cat.tint}
                    />
                  }
                  size="sm"
                />
              );
            })}
          </ScrollView>

          {/* Sort & Results Count Strip */}
          <View style={styles.sortBar}>
            <Text style={[Typography.tiny, { color: colors.textSecondary, fontFamily: FontFamily.bold }]}>
              {displayedPlaces.length} places
            </Text>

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
                      {
                        backgroundColor: isSelected ? colors.primarysoft : 'transparent',
                        borderColor: isSelected ? colors.primaryLight : 'transparent',
                      },
                    ]}
                    onPress={() => {
                      triggerHaptic('selection');
                      setSortBy(opt.id);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Sort by ${opt.label}`}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={12}
                      color={isSelected ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.sortPillText,
                        {
                          color: isSelected ? colors.primary : colors.textSecondary,
                          fontFamily: isSelected ? FontFamily.bold : FontFamily.medium,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </ResponsiveContainer>
      </View>

      {/* Places Feed */}
      <FlatList
        data={displayedPlaces}
        keyExtractor={(item) => item.place.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={7}
        removeClippedSubviews={Platform.OS !== 'web'}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        renderItem={renderPlaceItem}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No Places Found"
            description="Try clearing your search or switching to a different category."
            actionTitle="Show All Places"
            onActionPress={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            style={{ marginTop: Spacing.xl }}
          />
        }
      />

      {/* Compact Sticky Bottom Summary Bar */}
      <View style={styles.summaryBarWrapper} pointerEvents="box-none">
        {timeLimitNotice ? (
          <View
            style={[
              styles.timeLimitBanner,
              {
                backgroundColor: colors.warningLight,
                borderColor: colors.warning,
              },
              Shadows.sm,
            ]}
          >
            <Ionicons name="time-outline" size={16} color={colors.warning} />
            <Text
              style={[
                Typography.caption,
                { color: colors.warning, fontFamily: FontFamily.bold, flex: 1 },
              ]}
            >
              {timeLimitNotice}
            </Text>
            <TouchableOpacity
              onPress={() => setTimeLimitNotice(null)}
              accessibilityRole="button"
              accessibilityLabel="Dismiss schedule limit notice"
            >
              <Ionicons name="close" size={16} color={colors.warning} />
            </TouchableOpacity>
          </View>
        ) : null}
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
  },
  headerInner: {
    gap: Spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    paddingHorizontal: Spacing.md,
    height: 42,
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
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  sortPillsScroll: {
    gap: Spacing.xs,
    paddingLeft: 4,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  sortPillText: {
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 104,
  },
  cardWrap: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
  },
  summaryBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  timeLimitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});
