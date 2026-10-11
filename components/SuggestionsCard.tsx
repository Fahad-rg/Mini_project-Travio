import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { formatINR } from '@/lib/format';
import { TripSuggestion } from '@/types';

export interface SuggestionsCardProps {
  suggestions: TripSuggestion[];
  onApplySuggestion: (suggestion: TripSuggestion) => void;
  onDismissSuggestion: (suggestionId: string) => void;
}

export const SuggestionsCard: React.FC<SuggestionsCardProps> = ({
  suggestions,
  onApplySuggestion,
  onDismissSuggestion,
}) => {
  const colors = useThemeColors();

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        Shadows.card,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="sparkles" size={16} color={colors.accentDark} />
          </View>
          <Text
            style={[
              Typography.title3,
              styles.headerTitle,
              { color: colors.textPrimary, fontFamily: FontFamily.bold },
            ]}
          >
            Smart Suggestions
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.primarysoft }]}>
          <Text style={[styles.badgeText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
            {suggestions.length} active
          </Text>
        </View>
      </View>

      <View style={styles.suggestionsList}>
        {suggestions.map((suggestion) => {
          const isOverBudget = suggestion.type === 'REMOVE_LOW_VALUE';
          const isRain = suggestion.type === 'RAIN_INDOOR';

          let iconName: keyof typeof Ionicons.glyphMap = 'bulb-outline';
          let accentColor: string = colors.primary;

          if (isOverBudget) {
            iconName = 'wallet-outline';
            accentColor = colors.danger;
          } else if (isRain) {
            iconName = 'rainy-outline';
            accentColor = '#0284C7';
          } else if (suggestion.type === 'SWAP_ORDER') {
            iconName = 'swap-vertical-outline';
            accentColor = colors.warning;
          }

          return (
            <View
              key={suggestion.id}
              style={[
                styles.suggestionItem,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.borderLight,
                },
              ]}
            >
              <View style={styles.itemTopRow}>
                <View style={styles.iconAndTitle}>
                  <Ionicons name={iconName} size={18} color={accentColor} />
                  <Text
                    style={[
                      Typography.bodyBold,
                      styles.itemTitle,
                      { color: colors.textPrimary, fontFamily: FontFamily.bold },
                    ]}
                    numberOfLines={1}
                  >
                    {suggestion.title}
                  </Text>
                </View>

                <Pressable
                  style={styles.dismissBtn}
                  onPress={() => onDismissSuggestion(suggestion.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss suggestion"
                >
                  <Ionicons name="close" size={16} color={colors.textMuted} />
                </Pressable>
              </View>

              <Text
                style={[
                  Typography.caption,
                  styles.itemDesc,
                  { color: colors.textSecondary, fontFamily: FontFamily.regular },
                ]}
              >
                {suggestion.description}
              </Text>

              <View style={styles.actionRow}>
                {suggestion.savingsOrCost !== undefined ? (
                  <View style={[styles.savingsPill, { backgroundColor: colors.successLight }]}>
                    <Text
                      style={[
                        Typography.tiny,
                        styles.savingsText,
                        { color: colors.success, fontFamily: FontFamily.bold },
                      ]}
                    >
                      {isOverBudget ? `Save ${formatINR(suggestion.savingsOrCost)}` : formatINR(suggestion.savingsOrCost)}
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  style={[styles.applyBtn, { backgroundColor: accentColor }]}
                  onPress={() => onApplySuggestion(suggestion)}
                  accessibilityRole="button"
                  accessibilityLabel={suggestion.actionText}
                >
                  <Text style={[styles.applyBtnText, { fontFamily: FontFamily.bold }]}>
                    {suggestion.actionText}
                  </Text>
                  <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  badgeText: {
    fontSize: 11,
  },
  suggestionsList: {
    gap: Spacing.sm,
  },
  suggestionItem: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 8,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconAndTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  itemTitle: {
    flex: 1,
  },
  dismissBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
    marginTop: -10,
  },
  itemDesc: {
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: 2,
  },
  savingsPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    marginRight: 'auto',
  },
  savingsText: {
    fontWeight: '700',
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    minHeight: 44,
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
});
