import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AiInfoModal } from '@/components/AiInfoModal';
import { DietaryBadge } from '@/components/DietaryBadge';
import { ReportModal } from '@/components/ReportModal';
import { Badge } from '@/components/ui/Badge';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import {
  CATEGORY_META,
  FontFamily,
  Layout,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { CURATED_PLACES_BY_CITY_ID } from '@/lib/data/curatedDestinations';
import { PLACE_IMAGES } from '@/lib/data/placeImages';
import { formatDietaryLabel, formatINR, formatTime12h } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces } from '@/lib/hooks';
import { useTripStore } from '@/store/tripStore';

const ALL_CURATED_PLACES = Object.values(CURATED_PLACES_BY_CITY_ID).flat();

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function PlaceDetailModal() {
  const router = useRouter();
  const colors = useThemeColors();
  const { placeId } = useLocalSearchParams<{ placeId?: string }>();
  const [imgError, setImgError] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [timeLimitNotice, setTimeLimitNotice] = useState<string | null>(null);

  const stops = useTripStore((state) => state.stops);
  const toggleSmartPlace = useTripStore((state) => state.toggleSmartPlace);
  const currentPlaces = useCurrentPlaces();

  const place =
    currentPlaces.find((p) => p.id === placeId) ??
    ALL_CURATED_PLACES.find((p) => p.id === placeId);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/discover');
    }
  };

  if (!place) {
    return (
      <SafeAreaView style={[styles.notFoundContainer, { backgroundColor: colors.background }]}>
        <Ionicons name="location-outline" size={44} color={colors.textMuted} />
        <Text style={[styles.notFoundTitle, { color: colors.textPrimary }]}>
          Place Not Found
        </Text>
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.primary }]}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.closeBtnText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isAdded = stops.some((s) => s.placeId === place.id);
  const isFood = place.category === 'food';
  const formattedFee = place.entryFee === 0 ? 'Free' : formatINR(place.entryFee);
  const is24Hours =
    place.openTime === '00:00' &&
    (place.closeTime === '23:59' || place.closeTime === '24:00' || place.closeTime === '00:00');
  const formattedHours = is24Hours
    ? 'Open for 24 hrs'
    : place.openTime && place.closeTime
    ? `${formatTime12h(place.openTime)} to ${formatTime12h(place.closeTime)}`
    : place.openTime
    ? `Opens ${formatTime12h(place.openTime)}`
    : 'Varies';
  const rawPop = Number.isFinite(place.popularity) ? place.popularity : 0;
  const popularityStars =
    rawPop > 5
      ? Math.max(1, Math.min(5, Math.round(rawPop / 20)))
      : Math.max(0, Math.min(5, Math.round(rawPop)));
  const catMeta = CATEGORY_META[place.category];
  const gradientColors = catMeta?.gradient ?? [colors.primaryDark, colors.primary];
  const categoryIcon = catMeta?.icon ?? 'location-outline';

  const localPhoto = PLACE_IMAGES[place.id];
  const heroSource =
    localPhoto ??
    (place.imageUrl
      ? {
          uri: place.imageUrl,
          ...(Platform.OS !== 'web' ? { headers: { 'User-Agent': 'TravioApp/1.0' } } : {}),
        }
      : null);

  const handleToggle = () => {
    const result = toggleSmartPlace(place.id, currentPlaces);
    if (!result.added && result.reason) {
      triggerHaptic('warning');
      setTimeLimitNotice(result.reason);
    } else {
      triggerHaptic(isAdded ? 'light' : 'medium');
      setTimeLimitNotice(null);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/* Modal Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <ResponsiveContainer style={styles.headerInner}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {place.name}
          </Text>
          <TouchableOpacity
            style={[styles.dismissBtn, { backgroundColor: colors.surfaceAlt }]}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Close place details"
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.contentStack}>
          {/* Hero Image / Gradient */}
          <View style={[styles.heroContainer, { backgroundColor: colors.surfaceAlt }]}>
            {heroSource && !imgError ? (
              <Image
                source={heroSource}
                style={styles.heroImage}
                onError={() => setImgError(true)}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
              />
            ) : (
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroPlaceholder}
              >
                <Ionicons name={categoryIcon} size={52} color="rgba(255,255,255,0.88)" />
              </LinearGradient>
            )}

            <LinearGradient
              colors={['transparent', 'rgba(15, 23, 42, 0.55)']}
              style={styles.heroScrim}
            />

            <View style={styles.badgeRow}>
              <View style={styles.leftPills}>
                <View style={styles.categoryPill}>
                  <Ionicons name={categoryIcon} size={12} color="#FFFFFF" />
                  <Text style={styles.categoryPillText}>
                    {catMeta?.label ?? place.category}
                  </Text>
                </View>
                {place.category === 'food' && place.dietaryType ? (
                  <DietaryBadge type={place.dietaryType} />
                ) : null}
              </View>

              <View style={styles.rightPills}>
                {place.source === 'ai' ? (
                  <TouchableOpacity
                    onPress={() => setShowAiModal(true)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="AI-estimated badge"
                  >
                    <Badge
                      label="AI est."
                      variant="warning"
                      size="sm"
                      icon={<Ionicons name="sparkles" size={11} color={colors.warning} />}
                    />
                  </TouchableOpacity>
                ) : (
                  <Badge
                    label="Verified"
                    variant="success"
                    size="sm"
                    icon={<Ionicons name="checkmark-circle" size={11} color={colors.success} />}
                  />
                )}
              </View>
            </View>
          </View>

          {/* Title & Rating */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <Text style={[styles.placeName, { color: colors.textPrimary }]}>{place.name}</Text>

            <View style={styles.metaHeaderRow}>
              <View style={styles.locationRow}>
                <Ionicons name="location" size={14} color={colors.primary} />
                <Text style={[styles.placeLocation, { color: colors.primary }]}>
                  {place.city}
                </Text>
              </View>

              <View style={[styles.ratingBox, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="star" size={14} color={colors.accentDark} />
                <Text style={[styles.ratingValue, { color: colors.accentDark }]}>
                  {place.rating.toFixed(1)}
                </Text>
              </View>

              <Text style={[styles.popularityText, { color: colors.textSecondary }]}>
                Popularity {'★'.repeat(popularityStars)}
                {'☆'.repeat(5 - popularityStars)}
              </Text>
            </View>
          </View>

          {/* Essential Visit Details */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>
              Visit Essentials
            </Text>

            <View style={styles.infoGrid}>
              <View style={[styles.infoBox, { backgroundColor: colors.surfaceAlt }]}>
                <Ionicons
                  name={isFood ? 'restaurant-outline' : 'cash-outline'}
                  size={20}
                  color={colors.primary}
                />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  {isFood ? 'Menu' : 'Entry'}
                </Text>
                <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                  {isFood ? formatDietaryLabel(place.dietaryType) : formattedFee}
                </Text>
                {!isFood && place.foreignerFee !== undefined && place.foreignerFee !== null ? (
                  <Text
                    style={[
                      Typography.tiny,
                      { color: colors.textMuted, textAlign: 'center' },
                    ]}
                  >
                    Foreign: {place.foreignerFee === 0 ? 'Free' : formatINR(place.foreignerFee)}
                  </Text>
                ) : null}
              </View>

              <View style={[styles.infoBox, { backgroundColor: colors.surfaceAlt }]}>
                <Ionicons name="sunny-outline" size={20} color={colors.primary} />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  Opening &amp; Closing Time
                </Text>
                <Text style={[styles.infoValue, styles.hoursValue, { color: colors.textPrimary }]}>
                  {formattedHours}
                </Text>
              </View>

              <View style={[styles.infoBox, { backgroundColor: colors.surfaceAlt }]}>
                <Ionicons name="time-outline" size={20} color={colors.primary} />
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  Avg Spending Time
                </Text>
                <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                  {place.avgVisitMins} mins
                </Text>
              </View>
            </View>
          </View>

          {/* Holidays & Seasons */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>
              Holidays &amp; Seasons
            </Text>

            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor:
                    place.closedDays && place.closedDays.length > 0
                      ? colors.warningLight
                      : colors.successLight,
                },
              ]}
            >
              <Ionicons
                name={
                  place.closedDays && place.closedDays.length > 0
                    ? 'calendar-outline'
                    : 'checkmark-circle-outline'
                }
                size={18}
                color={
                  place.closedDays && place.closedDays.length > 0
                    ? colors.warning
                    : colors.success
                }
              />
              <Text
                style={[
                  styles.noticeText,
                  {
                    color:
                      place.closedDays && place.closedDays.length > 0
                        ? colors.warning
                        : colors.success,
                  },
                ]}
              >
                {place.closedDays && place.closedDays.length > 0
                  ? `This place is closed on ${place.closedDays
                      .map((d) => DAY_NAMES[d] ?? `Day ${d}`)
                      .join(', ')}.`
                  : 'Open all week — you can visit any day!'}
              </Text>
            </View>

            <View style={[styles.noticeBox, { backgroundColor: colors.primarysoft }]}>
              <Ionicons name="sunny-outline" size={18} color={colors.primary} />
              <Text style={[styles.noticeText, { color: colors.primary }]}>
                {place.seasonalNote ||
                  'Pleasant to visit across most seasons; check local weather.'}
              </Text>
            </View>
          </View>

          {/* Description */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
              Shadows.card,
            ]}
          >
            <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>
              About This Place
            </Text>
            <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>
              {place.description}
            </Text>

            {place.needsVerification ? (
              <View style={[styles.verificationAlert, { backgroundColor: colors.warningLight }]}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={colors.warning}
                />
                <Text style={[styles.verificationText, { color: colors.warning }]}>
                  Entry fees or timings are provisional. Confirm at the ticket counter.
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.reportBtn, { borderTopColor: colors.borderLight }]}
              onPress={() => setShowReportModal(true)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Report wrong info"
            >
              <Ionicons name="flag-outline" size={15} color={colors.textMuted} />
              <Text style={[styles.reportBtnText, { color: colors.textSecondary }]}>
                Spot outdated fees or timings? Report info
              </Text>
            </TouchableOpacity>
          </View>
        </ResponsiveContainer>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
          Shadows.lg,
        ]}
      >
        <ResponsiveContainer style={styles.bottomBarInner}>
          {timeLimitNotice ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: colors.warningLight,
                  marginBottom: Spacing.xs,
                  alignItems: 'center',
                },
              ]}
            >
              <Ionicons name="time-outline" size={16} color={colors.warning} />
              <Text style={[styles.noticeText, { color: colors.warning }]}>
                {timeLimitNotice}
              </Text>
            </View>
          ) : null}
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: isAdded ? colors.danger : colors.primary },
            ]}
            onPress={handleToggle}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel={
              isAdded
                ? `Remove ${place.name} from Itinerary`
                : `Add ${place.name} to Itinerary`
            }
          >
            <Ionicons
              name={isAdded ? 'trash-outline' : 'add-circle'}
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.actionBtnText}>
              {isAdded ? 'Remove from Itinerary' : 'Add to Itinerary'}
            </Text>
          </TouchableOpacity>
        </ResponsiveContainer>
      </View>

      <AiInfoModal
        visible={showAiModal}
        onClose={() => setShowAiModal(false)}
        onReport={() => setShowReportModal(true)}
      />

      <ReportModal
        visible={showReportModal}
        place={place}
        onClose={() => setShowReportModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  notFoundTitle: {
    ...Typography.title1,
    fontFamily: FontFamily.bold,
  },
  closeBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  closeBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  headerBar: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
  },
  headerInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerTitle: {
    ...Typography.title3,
    fontFamily: FontFamily.bold,
    flex: 1,
  },
  dismissBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 140,
  },
  contentStack: {
    gap: Spacing.md,
  },
  heroContainer: {
    height: 220,
    borderRadius: Radius.card,
    overflow: 'hidden',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
  },
  badgeRow: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: Spacing.xs,
  },
  leftPills: {
    gap: 5,
    alignItems: 'flex-start',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  categoryPillText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
  },
  rightPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  card: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  placeName: {
    ...Typography.title1,
    fontFamily: FontFamily.extraBold,
  },
  metaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  placeLocation: {
    ...Typography.bodyMedium,
    fontFamily: FontFamily.bold,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  ratingValue: {
    ...Typography.caption,
    fontFamily: FontFamily.bold,
  },
  popularityText: {
    ...Typography.caption,
    fontFamily: FontFamily.medium,
  },
  sectionHeader: {
    ...Typography.title3,
    fontFamily: FontFamily.bold,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  infoBox: {
    flex: 1,
    minWidth: 92,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  infoLabel: {
    ...Typography.tiny,
    textAlign: 'center',
  },
  infoValue: {
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
    textAlign: 'center',
  },
  hoursValue: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  descriptionText: {
    ...Typography.body,
    lineHeight: 22,
  },
  verificationAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.xs,
  },
  verificationText: {
    ...Typography.caption,
    flex: 1,
    lineHeight: 17,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    marginTop: 2,
  },
  noticeText: {
    ...Typography.caption,
    fontFamily: FontFamily.semiBold,
    flex: 1,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingTop: Spacing.md,
    marginTop: Spacing.xs,
    borderTopWidth: 1,
  },
  reportBtnText: {
    ...Typography.caption,
    fontFamily: FontFamily.semiBold,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm + 2,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xl : Spacing.md,
    borderTopWidth: 1,
  },
  bottomBarInner: {
    gap: Spacing.sm,
  },
  dayChooserRow: {
    gap: Spacing.xs,
  },
  dayPickChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  dayPickText: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    height: 50,
    maxWidth: Layout.maxContentWidth,
    width: '100%',
  },
  actionBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
  },
});
