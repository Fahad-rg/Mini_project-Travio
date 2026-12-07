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
            <Ionicons name="bulb-outline" size={16} color={colors.accentDark} />
          </View>
          <Text
            style={[
              Typography.bodyBold,
              styles.headerTitle,
              { color: colors.textPrimary, fontFamily: FontFamily.bold },
            ]}
          >
            Smart Suggestions
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.primarysoft }]}>
          <Text style={[styles.badgeText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
            {suggestions.length} tip{suggestions.length > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View style={styles.suggestionsList}>
        {suggestions.map((suggestion) => {
          const isOverBudget = suggestion.type === 'REMOVE_LOW_VALUE';
          const isRain = suggestion.type === 'RAIN_INDOOR';

          let iconName: keyof typeof Ionicons.glyphMap = 'sparkles-outline';
          let accentColor: string = colors.primary;

          if (isOverBudget) {
            iconName = 'wallet-outline';
            accentColor = colors.danger;
          } else if (isRain) {
            iconName = 'rainy-outline';
            accentColor = colors.info;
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
                  <Ionicons name={iconName} size={16} color={accentColor} />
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
                        { color: colors.success, fontFamily: FontFamily.bold },
                      ]}
                    >
                      {isOverBudget
                        ? `Saves ${formatINR(suggestion.savingsOrCost)}`
                        : formatINR(suggestion.savingsOrCost)}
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
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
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
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 14,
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
    gap: 6,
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
    fontSize: 13,
  },
  dismissBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
    marginTop: -8,
  },
  itemDesc: {
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: 4,
  },
  savingsPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    marginRight: 'auto',
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    minHeight: 38,
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
});
