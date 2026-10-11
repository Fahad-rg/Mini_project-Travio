import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  GestureResponderEvent,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AiInfoModal } from '@/components/AiInfoModal';
import { ReportModal } from '@/components/ReportModal';
import { Badge } from '@/components/ui/Badge';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { Category, Place } from '@/types';

interface PlaceCardProps {
  place: Place;
  matchPercent: number;
  isAdded: boolean;
  onPress: () => void;
  onToggleAdd: () => void;
}

const CATEGORY_GRADIENTS: Record<Category, [string, string]> = {
  historical: ['#78350F', '#B45309'],
  nature: ['#064E3B', '#059669'],
  religious: ['#4C1D95', '#7C3AED'],
  food: ['#881337', '#E11D48'],
  shopping: ['#701A75', '#C026D3'],
  adventure: ['#1E3A8A', '#2563EB'],
  museum: ['#0C4A6E', '#0284C7'],
};

const CATEGORY_ICONS: Record<Category, keyof typeof Ionicons.glyphMap> = {
  historical: 'business-outline',
  nature: 'leaf-outline',
  religious: 'sparkles-outline',
  food: 'restaurant-outline',
  shopping: 'bag-handle-outline',
  adventure: 'trail-sign-outline',
  museum: 'color-palette-outline',
};

const FULL_DAYS = [
  'Sundays',
  'Mondays',
  'Tuesdays',
  'Wednesdays',
  'Thursdays',
  'Fridays',
  'Saturdays',
];

export function PlaceCard({
  place,
  matchPercent,
  isAdded,
  onPress,
  onToggleAdd,
}: PlaceCardProps) {
  const colors = useThemeColors();
  const [imgError, setImgError] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const formattedFee =
    place.entryFee === 0 ? 'Free' : formatINR(place.entryFee);
  const isFree = place.entryFee === 0;

  const closedDaysText =
    place.closedDays && place.closedDays.length > 0
      ? `Closed on ${place.closedDays.map((d) => FULL_DAYS[d] || `Day ${d}`).join(', ')}`
      : null;

  const gradientColors =
    CATEGORY_GRADIENTS[place.category] || [colors.primaryDark, colors.primary];
  const categoryIcon = CATEGORY_ICONS[place.category] || 'location-outline';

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
      onPress={onPress}
      accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
      accessibilityLabel={`${place.name}, ${place.category}, ${formattedFee}, ${matchPercent}% match. Tap for details.`}
    >
      {/* Large Image Area with Overlays */}
      <View style={styles.imageContainer}>
        {place.imageUrl && !imgError ? (
          <Image
            source={{ uri: place.imageUrl }}
            style={styles.image}
            onError={() => setImgError(true)}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientPlaceholder}
          >
            <Ionicons name={categoryIcon} size={42} color="rgba(255,255,255,0.85)" />
            <Text style={styles.placeholderLabel}>{place.name}</Text>
          </LinearGradient>
        )}

        {/* Top-Left Category Badge */}
        <View style={styles.topLeftOverlay}>
          <Badge
            label={place.category.toUpperCase()}
            variant="neutral"
            size="sm"
            style={styles.categoryBadge}
          />
        </View>

        {/* Top-Right Rating Pill & Match % Pill */}
        <View style={styles.topRightOverlay}>
          <View style={[styles.ratingPill, Shadows.sm]}>
            <Ionicons name="star" size={13} color="#F59E0B" />
            <Text style={styles.ratingPillText}>{place.rating.toFixed(1)}</Text>
          </View>

          <View style={[styles.matchPill, Shadows.sm]}>
            <Ionicons name="sparkles" size={11} color="#FFFFFF" />
            <Text style={styles.matchPillText}>{matchPercent}%</Text>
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
              { color: colors.textPrimary, fontFamily: FontFamily.bold, flex: 1, marginRight: 8 },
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
                label="AI-estimated"
                variant="warning"
                size="sm"
                icon={<Ionicons name="sparkles" size={11} color="#B45309" />}
              />
            </TouchableOpacity>
          ) : (
            <Badge
              label="Verified"
              variant="success"
              size="sm"
              icon={<Ionicons name="checkmark-circle" size={11} color="#059669" />}
            />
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

        {/* Meta Chips: Fee, Duration, Hours */}
        <View style={styles.metaRow}>
          <View
            style={[
              styles.metaBadge,
              {
                backgroundColor: isFree ? colors.successLight : colors.surfaceAlt,
              },
            ]}
          >
            <Ionicons
              name={isFree ? 'gift-outline' : 'cash-outline'}
              size={13}
              color={isFree ? colors.success : colors.textSecondary}
            />
            <Text
              style={[
                styles.metaBadgeText,
                {
                  color: isFree ? colors.success : colors.textPrimary,
                  fontFamily: FontFamily.bold,
                },
              ]}
            >
              {formattedFee}
            </Text>
          </View>

          <View style={[styles.metaBadge, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.metaBadgeText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>
              {place.avgVisitMins} mins
            </Text>
          </View>

          <View style={[styles.metaBadge, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="business-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.metaBadgeText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>
              {place.city}
            </Text>
          </View>
        </View>

        {/* Closed Days & Seasonal Note */}
        {closedDaysText || place.seasonalNote ? (
          <View style={styles.noticesContainer}>
            {closedDaysText ? (
              <View style={[styles.noticeBadge, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="time-outline" size={12} color="#B45309" />
                <Text
                  style={[
                    Typography.tiny,
                    { color: '#B45309', fontFamily: FontFamily.medium },
                  ]}
                >
                  {closedDaysText}
                </Text>
              </View>
            ) : null}

            {place.seasonalNote ? (
              <View
                style={[
                  styles.noticeBadge,
                  { backgroundColor: colors.primarysoft },
                ]}
              >
                <Ionicons name="sunny-outline" size={12} color={colors.primary} />
                <Text
                  style={[
                    Typography.tiny,
                    { color: colors.primary, fontFamily: FontFamily.medium, flex: 1 },
                  ]}
                  numberOfLines={1}
                >
                  {place.seasonalNote}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Bottom Action Row: Timings & Round Add Button */}
        <View style={[styles.actionRow, { borderTopColor: colors.borderLight }]}>
          <View style={styles.timingsCol}>
            <Text style={[Typography.tiny, { color: colors.textMuted, fontFamily: FontFamily.medium }]}>
              Open {place.openTime} – {place.closeTime}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.roundAddBtn,
              {
                backgroundColor: isAdded ? colors.primary : colors.primarysoft,
                borderColor: isAdded ? colors.primary : colors.primaryLight,
              },
              Shadows.sm,
            ]}
            onPress={(e: GestureResponderEvent) => {
              e.stopPropagation();
              triggerHaptic(isAdded ? 'light' : 'success');
              onToggleAdd();
            }}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={
              isAdded ? `Remove ${place.name} from trip` : `Add ${place.name} to trip`
            }
          >
            <Ionicons
              name={isAdded ? 'checkmark' : 'add'}
              size={20}
              color={isAdded ? '#FFFFFF' : colors.primary}
            />
            <Text
              style={[
                Typography.caption,
                styles.addBtnLabel,
                {
                  color: isAdded ? '#FFFFFF' : colors.primary,
                  fontFamily: FontFamily.bold,
                },
              ]}
            >
              {isAdded ? 'Added' : 'Add'}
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
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  cardPressed: {
    transform: [{ scale: 0.99 }],
    opacity: 0.95,
  },
  imageContainer: {
    height: 160,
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
    color: 'rgba(255,255,255,0.9)',
    fontFamily: FontFamily.bold,
    marginTop: 4,
    textAlign: 'center',
  },
  topLeftOverlay: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
  },
  categoryBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  topRightOverlay: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    flexDirection: 'row',
    gap: 6,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  ratingPillText: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#0F766E',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  matchPillText: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    color: '#FFFFFF',
  },
  body: {
    padding: Spacing.md,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flex: 1,
  },
  description: {
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  metaBadgeText: {
    fontSize: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    marginTop: 4,
  },
  timingsCol: {
    flex: 1,
  },
  roundAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  addBtnLabel: {
    fontSize: 12,
  },
  noticesContainer: {
    gap: 4,
    marginTop: 2,
  },
  noticeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
});
