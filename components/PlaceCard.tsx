import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  GestureResponderEvent,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';
import { Place } from '@/types';

interface PlaceCardProps {
  place: Place;
  matchPercent: number;
  isAdded: boolean;
  onPress: () => void;
  onToggleAdd: () => void;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  historical: { bg: '#FEF3C7', text: '#B45309' },
  nature: { bg: '#D1FAE5', text: '#047857' },
  religious: { bg: '#EDE9FE', text: '#6D28D9' },
  food: { bg: '#FEE2E2', text: '#B91C1C' },
  shopping: { bg: '#FCE7F3', text: '#BE185D' },
  adventure: { bg: '#E0E7FF', text: '#4338CA' },
  museum: { bg: '#E0F2FE', text: '#0369A1' },
};

export function PlaceCard({
  place,
  matchPercent,
  isAdded,
  onPress,
  onToggleAdd,
}: PlaceCardProps) {
  const [imgError, setImgError] = useState(false);
  const catStyle = CATEGORY_COLORS[place.category] ?? {
    bg: Colors.light.backgroundAlt,
    text: Colors.light.textSecondary,
  };

  const formattedFee = place.entryFee === 0 ? 'Free' : `₹${place.entryFee}`;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
      accessibilityRole="none"
      accessibilityLabel={`${place.name}, ${place.category}, ${formattedFee}, ${matchPercent}% match. Tap for details.`}
    >
      {/* Top Image & Overlays */}
      <View style={styles.imageContainer}>
        {place.imageUrl && !imgError ? (
          <Image
            source={{ uri: place.imageUrl }}
            style={styles.image}
            onError={() => setImgError(true)}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons
              name="image-outline"
              size={32}
              color={Colors.light.textMuted}
            />
          </View>
        )}

        {/* Match Percentage Pill */}
        <View style={styles.matchPill}>
          <Text style={styles.matchPillText}>{matchPercent}% Match</Text>
        </View>

        {/* Category Pill */}
        <View style={[styles.categoryPill, { backgroundColor: catStyle.bg }]}>
          <Text style={[styles.categoryPillText, { color: catStyle.text }]}>
            {place.category.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Card Body */}
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>
            {place.name}
          </Text>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={13} color="#F59E0B" />
            <Text style={styles.ratingText}>{place.rating.toFixed(1)}</Text>
          </View>
        </View>

        <Text style={styles.description} numberOfLines={2}>
          {place.description}
        </Text>

        {/* Meta Row: Fee, Duration, Hours */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons
              name="cash-outline"
              size={14}
              color={Colors.light.textSecondary}
            />
            <Text style={styles.metaText}>{formattedFee}</Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons
              name="time-outline"
              size={14}
              color={Colors.light.textSecondary}
            />
            <Text style={styles.metaText}>{place.avgVisitMins}m visit</Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons
              name="business-outline"
              size={14}
              color={Colors.light.textSecondary}
            />
            <Text style={styles.metaText}>{place.city}</Text>
          </View>
        </View>

        {/* Bottom Action Row */}
        <View style={styles.actionRow}>
          <Text style={styles.timingsText}>
            Open {place.openTime} – {place.closeTime}
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              isAdded && styles.addedButton,
              pressed && styles.addButtonPressed,
            ]}
            onPress={(e: GestureResponderEvent) => {
              e.stopPropagation();
              triggerHaptic(isAdded ? 'light' : 'medium');
              onToggleAdd();
            }}
            accessibilityRole="button"
            accessibilityLabel={
              isAdded
                ? `Remove ${place.name} from trip`
                : `Add ${place.name} to trip`
            }
          >
            <Ionicons
              name={isAdded ? 'checkmark-circle' : 'add-circle-outline'}
              size={18}
              color={isAdded ? Colors.light.success : Colors.light.primary}
            />
            <Text style={[styles.addButtonText, isAdded && styles.addedButtonText]}>
              {isAdded ? 'Added' : 'Add to Trip'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: Spacing.md,
  },
  cardPressed: {
    opacity: 0.95,
  },
  addButtonPressed: {
    opacity: 0.8,
  },
  imageContainer: {
    height: 140,
    width: '100%',
    backgroundColor: Colors.light.backgroundAlt,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.backgroundAlt,
  },
  matchPill: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: 'rgba(15, 118, 110, 0.92)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  matchPillText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  categoryPill: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  categoryPillText: {
    ...Typography.tiny,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  name: {
    ...Typography.title3,
    color: Colors.light.text,
    flex: 1,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  ratingText: {
    ...Typography.caption,
    fontWeight: '700',
    color: '#92400E',
  },
  description: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingVertical: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  timingsText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primarySubtle,
    minHeight: 44, // Large touch target
  },
  addedButton: {
    borderColor: Colors.light.success,
    backgroundColor: Colors.light.successLight,
  },
  addButtonText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.primary,
  },
  addedButtonText: {
    color: Colors.light.success,
  },
});
