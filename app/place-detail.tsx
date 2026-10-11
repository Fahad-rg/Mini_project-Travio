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
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces } from '@/lib/hooks';
import { scorePlace } from '@/lib/scoring';
import { formatCurrency } from '@/lib/tripCalc';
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
      <SafeAreaView style={styles.notFoundContainer}>
        <Text style={styles.notFoundTitle}>Place Not Found</Text>
        <TouchableOpacity
          style={styles.closeBtn}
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
    place.entryFee === 0
      ? 'Free Entry'
      : formatCurrency(place.entryFee, preferences.currency);

  const handleToggle = () => {
    triggerHaptic(isAdded ? 'light' : 'medium');
    if (isAdded) {
      removeStop(place.id, 1);
    } else {
      addStop(place.id, 1);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Modal Header */}
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {place.name}
        </Text>
        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close place details"
        >
          <Ionicons name="close" size={24} color={Colors.light.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          {place.imageUrl && !imgError ? (
            <Image
              source={{ uri: place.imageUrl }}
              style={styles.heroImage}
              onError={() => setImgError(true)}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons
                name="image-outline"
                size={48}
                color={Colors.light.textMuted}
              />
            </View>
          )}

          <View style={styles.badgeRow}>
            <View style={styles.categoryPill}>
              <Text style={styles.categoryPillText}>
                {place.category.toUpperCase()}
              </Text>
            </View>
            <View style={styles.matchPill}>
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
        <View style={styles.card}>
          <Text style={styles.placeName}>{place.name}</Text>
          <Text style={styles.placeLocation}>
            <Ionicons name="location" size={14} color={Colors.light.primary} />{' '}
            {place.city}
          </Text>

          <View style={styles.ratingRow}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.ratingValue}>{place.rating.toFixed(1)} / 5</Text>
            </View>
            <Text style={styles.popularityText}>
              Popularity: {'★'.repeat(place.popularity)}
              {'☆'.repeat(5 - place.popularity)}
            </Text>
          </View>
        </View>

        {/* Essential Info Grid */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Visit Details</Text>
          <View style={styles.infoGrid}>
            <View style={styles.infoBox}>
              <Ionicons
                name="cash-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.infoLabel}>Indian Citizens</Text>
              <Text style={styles.infoValue}>{formattedFee}</Text>
            </View>

            {place.foreignerFee !== undefined && place.foreignerFee !== null ? (
              <View style={styles.infoBox}>
                <Ionicons
                  name="globe-outline"
                  size={22}
                  color={Colors.light.primary}
                />
                <Text style={styles.infoLabel}>Foreign Tourists</Text>
                <Text style={styles.infoValue}>
                  {place.foreignerFee === 0
                    ? 'Free Entry'
                    : formatCurrency(place.foreignerFee, 'INR')}
                </Text>
              </View>
            ) : null}

            <View style={styles.infoBox}>
              <Ionicons
                name="time-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.infoLabel}>Avg. Duration</Text>
              <Text style={styles.infoValue}>{place.avgVisitMins} mins</Text>
            </View>

            <View style={styles.infoBox}>
              <Ionicons
                name="calendar-outline"
                size={22}
                color={Colors.light.primary}
              />
              <Text style={styles.infoLabel}>Timings</Text>
              <Text style={styles.infoValue}>
                {place.openTime} – {place.closeTime}
              </Text>
            </View>
          </View>

          {/* Closed Days Warning */}
          {place.closedDays && place.closedDays.length > 0 ? (
            <View style={styles.noticeBox}>
              <Ionicons name="alert-circle-outline" size={18} color="#D97706" />
              <Text style={styles.noticeText}>
                Closed every{' '}
                {place.closedDays
                  .map(
                    (d) =>
                      ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d]
                  )
                  .join(', ')}
              </Text>
            </View>
          ) : null}

          {/* Seasonal Note */}
          {place.seasonalNote ? (
            <View style={styles.noticeBox}>
              <Ionicons name="sunny-outline" size={18} color={Colors.light.primary} />
              <Text style={styles.noticeText}>{place.seasonalNote}</Text>
            </View>
          ) : null}
        </View>

        {/* Description */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>About This Destination</Text>
          <Text style={styles.descriptionText}>{place.description}</Text>

          {place.needsVerification ? (
            <View style={styles.verificationAlert}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={Colors.light.warning}
              />
              <Text style={styles.verificationText}>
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
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.actionBtn, isAdded && styles.actionBtnAdded]}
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
