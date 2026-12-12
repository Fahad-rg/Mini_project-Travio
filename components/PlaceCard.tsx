import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  GestureResponderEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AiInfoModal } from '@/components/AiInfoModal';
import { DietaryBadge } from '@/components/DietaryBadge';
import { ReportModal } from '@/components/ReportModal';
import { Badge } from '@/components/ui/Badge';
import {
  CATEGORY_META,
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { PLACE_IMAGES } from '@/lib/data/placeImages';
import { formatPlacePrimaryFact } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { Place } from '@/types';

interface PlaceCardProps {
  place: Place;
  matchPercent: number;
  isAdded: boolean;
  addedDays?: number[];
  onPress: (placeId: string) => void;
  onToggleAdd: (placeId: string) => void;
}

const FULL_DAYS = [
  'Sundays',
  'Mondays',
  'Tuesdays',
  'Wednesdays',
  'Thursdays',
  'Fridays',
  'Saturdays',
];

export const PlaceCard = React.memo(function PlaceCard({
  place,
  matchPercent,
  isAdded,
  addedDays,
  onPress,
  onToggleAdd,
}: PlaceCardProps) {
  const colors = useThemeColors();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [place.id, place.imageUrl]);

  const localPhoto = PLACE_IMAGES[place.id];
  const imageSource =
    localPhoto ??
    (place.imageUrl
      ? {
          uri: place.imageUrl,
          ...(Platform.OS !== 'web' ? { headers: { 'User-Agent': 'TravioApp/1.0' } } : {}),
        }
      : null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const isFood = place.category === 'food';
  const primaryFact = formatPlacePrimaryFact(place);
  const badgeColors = isFood
    ? place.dietaryType === 'veg'
      ? { bg: colors.successLight, text: colors.success }
      : place.dietaryType === 'nonveg'
      ? { bg: colors.dangerLight, text: colors.danger }
      : { bg: colors.surfaceAlt, text: colors.textPrimary }
    : place.entryFee === 0
    ? { bg: colors.successLight, text: colors.success }
    : { bg: colors.surfaceAlt, text: colors.textPrimary };

  const closedDaysText =
    place.closedDays && place.closedDays.length > 0
      ? `Closed ${place.closedDays.map((d) => FULL_DAYS[d] || `Day ${d}`).join(', ')}`
      : null;

  const catMeta = CATEGORY_META[place.category];
  const gradientColors = catMeta?.gradient ?? [colors.primaryDark, colors.primary];
  const categoryIcon = catMeta?.icon ?? 'location-outline';

  const addedLabel =
    isAdded && addedDays && addedDays.length > 0
      ? addedDays.length === 1
        ? `Day ${addedDays[0]}`
        : `${addedDays.length} Days`
      : isAdded
      ? 'Added'
      : 'Add';

  return (
    <>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: isAdded ? colors.primary : colors.border,
            borderWidth: isAdded ? 1.5 : 1,
          },
          Shadows.card,
          pressed && styles.cardPressed,
        ]}
        onPress={() => onPress(place.id)}
        accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
        accessibilityLabel={`${place.name}, ${place.category}, ${primaryFact}. Tap for details.`}
      >
        {/* Photo Header */}
        <View style={styles.imageContainer}>
          {imageSource && !imgError ? (
            <Image
              source={imageSource}
              style={styles.image}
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
              style={styles.gradientPlaceholder}
            >
              <Ionicons name={categoryIcon} size={40} color="rgba(255,255,255,0.88)" />
              <Text style={styles.placeholderLabel} numberOfLines={1}>
                {place.name}
              </Text>
            </LinearGradient>
          )}

          {/* Subtle bottom scrim */}
          <LinearGradient
            colors={['transparent', 'rgba(15, 23, 42, 0.42)']}
            style={styles.bottomScrim}
          />

          {/* Top-Left Category Glass Pill */}
          <View style={styles.topLeftOverlay}>
            <View style={styles.categoryGlassPill}>
              <Ionicons name={categoryIcon} size={11} color="#FFFFFF" />
              <Text style={styles.categoryGlassText}>{catMeta?.label ?? place.category}</Text>
            </View>
            {place.category === 'food' && place.dietaryType ? (
              <DietaryBadge type={place.dietaryType} />
            ) : null}
          </View>

          {/* Top-Right Rating */}
          <View style={styles.topRightOverlay}>
            <View style={[styles.ratingPill, Shadows.sm]}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.ratingPillText}>{place.rating.toFixed(1)}</Text>
            </View>
          </View>
        </View>

        {/* Card Body */}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text
              style={[
                Typography.title3,
                styles.name,
                { color: colors.textPrimary, fontFamily: FontFamily.bold },
              ]}
              numberOfLines={1}
            >
              {place.name}
            </Text>

            {place.source === 'ai' ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setShowAiModal(true);
                }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="AI-estimated, verify before you travel. Tap for information."
              >
                <Badge
                  label="AI est."
                  variant="warning"
                  size="sm"
                  icon={<Ionicons name="sparkles" size={10} color={colors.warning} />}
                />
              </TouchableOpacity>
            ) : (
              <View style={[styles.verifiedChip, { backgroundColor: colors.successLight }]}>
                <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                <Text style={[styles.verifiedText, { color: colors.success, fontFamily: FontFamily.bold }]}>
                  Verified
                </Text>
              </View>
            )}
          </View>

          <Text
            style={[
              Typography.body,
              styles.description,
              { color: colors.textSecondary, fontFamily: FontFamily.regular },
            ]}
            numberOfLines={2}
          >
            {place.description}
          </Text>

          {closedDaysText || place.seasonalNote ? (
            <View style={styles.noticesRow}>
              {closedDaysText ? (
                <View style={[styles.noticePill, { backgroundColor: colors.warningLight }]}>
                  <Ionicons name="alert-circle-outline" size={12} color={colors.warning} />
                  <Text
                    style={[styles.noticeText, { color: colors.warning, fontFamily: FontFamily.semiBold }]}
                    numberOfLines={1}
                  >
                    {closedDaysText}
                  </Text>
                </View>
              ) : null}
              {place.seasonalNote ? (
                <View style={[styles.noticePill, { backgroundColor: colors.primarysoft }]}>
                  <Ionicons name="sunny-outline" size={12} color={colors.primary} />
                  <Text
                    style={[styles.noticeText, { color: colors.primary, fontFamily: FontFamily.medium }]}
                    numberOfLines={1}
                  >
                    {place.seasonalNote}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Clean Fact Strip + Add Toggle */}
          <View style={[styles.footerRow, { borderTopColor: colors.borderLight }]}>
            <View style={styles.factsGroup}>
              <View
                style={[
                  styles.feeBadge,
                  { backgroundColor: badgeColors.bg },
                ]}
              >
                <Text
                  style={[
                    styles.feeText,
                    {
                      color: badgeColors.text,
                      fontFamily: FontFamily.bold,
                    },
                  ]}
                >
                  {primaryFact}
                </Text>
              </View>

              <Text style={[styles.factDot, { color: colors.textMuted }]}>·</Text>
              <Text style={[styles.factText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>
                Avg Spending Time: {place.avgVisitMins}m
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.addBtn,
                {
                  backgroundColor: isAdded ? colors.primary : colors.primarysoft,
                  borderColor: isAdded ? colors.primary : colors.primaryLight,
                },
              ]}
              onPress={(e: GestureResponderEvent) => {
                e.stopPropagation();
                triggerHaptic(isAdded ? 'light' : 'success');
                onToggleAdd(place.id);
              }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                isAdded ? `Remove ${place.name} from trip` : `Add ${place.name} to trip`
              }
            >
              <Ionicons
                name={isAdded ? 'checkmark' : 'add'}
                size={18}
                color={isAdded ? '#FFFFFF' : colors.primary}
              />
              <Text
                style={[
                  styles.addBtnLabel,
                  {
                    color: isAdded ? '#FFFFFF' : colors.primary,
                    fontFamily: FontFamily.bold,
                  },
                ]}
              >
                {addedLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Pressable>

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
    </>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    overflow: 'hidden',
    marginBottom: Spacing.md + 2,
  },
  cardPressed: {
    transform: [{ scale: 0.99 }],
    opacity: 0.96,
  },
  imageContainer: {
    height: 164,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradientPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  placeholderLabel: {
    ...Typography.caption,
    color: 'rgba(255,255,255,0.92)',
    fontFamily: FontFamily.bold,
    marginTop: 6,
    textAlign: 'center',
  },
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 52,
  },
  topLeftOverlay: {
    position: 'absolute',
    top: Spacing.sm + 2,
    left: Spacing.sm + 2,
    gap: 5,
    alignItems: 'flex-start',
  },
  categoryGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  categoryGlassText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: FontFamily.bold,
  },
  topRightOverlay: {
    position: 'absolute',
    top: Spacing.sm + 2,
    right: Spacing.sm + 2,
    flexDirection: 'row',
    gap: 6,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  ratingPillText: {
    fontSize: 11,
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  body: {
    padding: Spacing.md + 2,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  name: {
    flex: 1,
  },
  verifiedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  verifiedText: {
    fontSize: 10,
  },
  description: {
    lineHeight: 19,
  },
  noticesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  noticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    maxWidth: '100%',
  },
  noticeText: {
    fontSize: 11,
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm + 2,
    borderTopWidth: 1,
    marginTop: 2,
    gap: Spacing.sm,
  },
  factsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  feeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  feeText: {
    fontSize: 12,
  },
  factDot: {
    fontSize: 12,
  },
  factText: {
    fontSize: 12,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  addBtnLabel: {
    fontSize: 13,
  },
});
