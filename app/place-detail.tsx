import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AiInfoModal } from '@/components/AiInfoModal';
import { ReportModal } from '@/components/ReportModal';
import { Badge } from '@/components/ui/Badge';
import { Colors, Radius, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces } from '@/lib/hooks';
import { scorePlace } from '@/lib/scoring';
import { useTripStore } from '@/store/tripStore';
import { Place } from '@/types';

export default function PlaceDetailModal() {
  const router = useRouter();
  const colors = useThemeColors();
  const { placeId } = useLocalSearchParams<{ placeId?: string }>();
  const [imgError, setImgError] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const preferences = useTripStore((state) => state.preferences);
  const stops = useTripStore((state) => state.stops);
  const addStop = useTripStore((state) => state.addStop);
  const removeStop = useTripStore((state) => state.removeStop);
  const currentPlaces = useCurrentPlaces();

  const place = currentPlaces.find((p) => p.id === placeId);

  if (!place) {
    return (
      <SafeAreaView style={[styles.notFoundContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundTitle, { color: colors.textPrimary }]}>Place Not Found</Text>
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.closeBtnText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isAdded = stops.some((s) => s.placeId === place.id);
  const score = scorePlace(place, preferences);
  const matchPercent = Math.round(score * 100);
  const formattedFee =
    place.entryFee === 0 ? 'Free Entry' : formatINR(place.entryFee);

  const handleToggle = () => {
    triggerHaptic(isAdded ? 'light' : 'medium');
    if (isAdded) {
      removeStop(place.id, 1);
    } else {
      addStop(place.id, 1);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      {/* Modal Header */}
      <View style={[styles.headerBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          {place.name}
        </Text>
        <TouchableOpacity
          style={[styles.dismissBtn, { backgroundColor: colors.surfaceAlt }]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close place details"
        >
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image */}
        <View style={[styles.heroContainer, { backgroundColor: colors.surfaceAlt }]}>
          {place.imageUrl && !imgError ? (
            <Image
              source={{ uri: place.imageUrl }}
              style={styles.heroImage}
              onError={() => setImgError(true)}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.heroPlaceholder, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons
                name="image-outline"
                size={48}
                color={colors.textMuted}
              />
            </View>
          )}

          <View style={styles.badgeRow}>
            <View style={styles.categoryPill}>
              <Text style={styles.categoryPillText}>
                {place.category.toUpperCase()}
              </Text>
            </View>
            <View style={[styles.matchPill, { backgroundColor: colors.primary }]}>
              <Text style={styles.matchPillText}>{matchPercent}% Match</Text>
            </View>
            {place.source === 'ai' ? (
              <TouchableOpacity
                onPress={() => setShowAiModal(true)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="AI-estimated badge"
              >
                <Badge
                  label="AI-estimated"
                  variant="warning"
                  size="sm"
                  icon={<Ionicons name="sparkles" size={12} color="#B45309" />}
                />
              </TouchableOpacity>
            ) : (
              <Badge
                label="Verified"
                variant="success"
                size="sm"
                icon={<Ionicons name="checkmark-circle" size={12} color="#059669" />}
              />
            )}
          </View>
        </View>

        {/* Place Title & Rating */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.placeName, { color: colors.textPrimary }]}>{place.name}</Text>
          <Text style={[styles.placeLocation, { color: colors.primary }]}>
            <Ionicons name="location" size={14} color={colors.primary} />{' '}
            {place.city}
          </Text>

          <View style={styles.ratingRow}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.ratingValue}>{place.rating.toFixed(1)} / 5</Text>
            </View>
            <Text style={[styles.popularityText, { color: colors.textSecondary }]}>
              Popularity: {'★'.repeat(place.popularity)}
              {'☆'.repeat(5 - place.popularity)}
            </Text>
          </View>
        </View>

        {/* Essential Info Grid */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>Visit Details</Text>
          <View style={styles.infoGrid}>
            <View style={[styles.infoBox, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons
                name="cash-outline"
                size={22}
                color={colors.primary}
              />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Admission</Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{formattedFee}</Text>
              {place.foreignerFee !== undefined && place.foreignerFee !== null ? (
                <Text
                  style={[
                    Typography.tiny,
                    { color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
                  ]}
                >
                  Foreigners: {place.foreignerFee === 0 ? 'Free' : formatINR(place.foreignerFee)}
                </Text>
              ) : null}
            </View>

            <View style={[styles.infoBox, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons
                name="time-outline"
                size={22}
                color={colors.primary}
              />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Avg. Duration</Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{place.avgVisitMins} mins</Text>
            </View>

            <View style={[styles.infoBox, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons
                name="calendar-outline"
                size={22}
                color={colors.primary}
              />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Timings</Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                {place.openTime} – {place.closeTime}
              </Text>
            </View>
          </View>

          {/* Closed Days Warning */}
          {place.closedDays && place.closedDays.length > 0 ? (
            <View style={[styles.noticeBox, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="alert-circle-outline" size={18} color="#D97706" />
              <Text style={[styles.noticeText, { color: colors.textPrimary }]}>
                Closed on{' '}
                {place.closedDays
                  .map(
                    (d) =>
                      ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][d]
                  )
                  .join(', ')}
              </Text>
            </View>
          ) : null}

          {/* Seasonal Note */}
          {place.seasonalNote ? (
            <View style={[styles.noticeBox, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="sunny-outline" size={18} color={colors.primary} />
              <Text style={[styles.noticeText, { color: colors.textPrimary }]}>{place.seasonalNote}</Text>
            </View>
          ) : null}
        </View>

        {/* Description */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>About This Destination</Text>
          <Text style={[styles.descriptionText, { color: colors.textSecondary }]}>{place.description}</Text>

          {place.needsVerification ? (
            <View style={[styles.verificationAlert, { backgroundColor: colors.warningLight }]}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={colors.warning}
              />
              <Text style={[styles.verificationText, { color: colors.warning }]}>
                Entry fees or timings are provisional. Please confirm with official
                counters prior to visiting.
              </Text>
            </View>
          ) : null}

          {/* Report Wrong Info Action */}
          <TouchableOpacity
            style={styles.reportBtn}
            onPress={() => setShowReportModal(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Report wrong info"
          >
            <Ionicons name="flag-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.reportBtnText, { color: colors.textSecondary }]}>
              Report wrong info
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Floating Bottom Action Bar */}
      <View style={[styles.bottomBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primary }, isAdded && styles.actionBtnAdded]}
          onPress={handleToggle}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={
            isAdded ? `Remove ${place.name} from trip` : `Add ${place.name} to trip`
          }
        >
          <Ionicons
            name={isAdded ? 'checkmark-circle' : 'add-circle'}
            size={22}
            color="#FFFFFF"
          />
          <Text style={styles.actionBtnText}>
            {isAdded ? 'In Your Itinerary (Tap to Remove)' : 'Add to My Trip'}
          </Text>
        </TouchableOpacity>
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
    backgroundColor: Colors.light.background,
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
    color: Colors.light.text,
  },
  closeBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  closeBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  headerTitle: {
    ...Typography.title3,
    color: Colors.light.text,
    flex: 1,
  },
  dismissBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: 90,
  },
  heroContainer: {
    height: 200,
    borderRadius: Radius.card,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: Colors.light.backgroundAlt,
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
  badgeRow: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  categoryPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  categoryPillText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  matchPill: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  matchPillText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.sm,
  },
  placeName: {
    ...Typography.title1,
    color: Colors.light.text,
  },
  placeLocation: {
    ...Typography.bodyMedium,
    color: Colors.light.primaryDark,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  ratingValue: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#92400E',
  },
  popularityText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  sectionHeader: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  infoBox: {
    flex: 1,
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  infoLabel: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
  },
  infoValue: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.text,
    textAlign: 'center',
  },
  descriptionText: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    lineHeight: 22,
  },
  verificationAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.warningLight,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.xs,
  },
  verificationText: {
    ...Typography.caption,
    color: Colors.light.warning,
    flex: 1,
    lineHeight: 16,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.light.surface,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.card,
    height: 52, // Large touch target
  },
  actionBtnAdded: {
    backgroundColor: '#DC2626', // Red for remove
  },
  actionBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.surfaceAlt,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    marginTop: Spacing.xs,
  },
  noticeText: {
    ...Typography.caption,
    color: Colors.light.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.md,
  },
  reportBtnText: {
    ...Typography.caption,
    fontWeight: '600',
  },
});
