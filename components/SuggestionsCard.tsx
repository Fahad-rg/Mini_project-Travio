import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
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
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <View style={styles.iconCircle}>
            <Ionicons name="sparkles" size={16} color={Colors.light.primary} />
          </View>
          <Text style={styles.headerTitle}>Trip Assist Suggestions</Text>
        </View>
        <Text style={styles.badge}>{suggestions.length} active</Text>
      </View>

      <View style={styles.suggestionsList}>
        {suggestions.map((suggestion) => {
          const isOverBudget = suggestion.type === 'REMOVE_LOW_VALUE';
          const isRain = suggestion.type === 'RAIN_INDOOR';

          let iconName: keyof typeof Ionicons.glyphMap = 'bulb-outline';
          let accentColor: string = Colors.light.primary;

          if (isOverBudget) {
            iconName = 'wallet-outline';
            accentColor = Colors.light.danger;
          } else if (isRain) {
            iconName = 'rainy-outline';
            accentColor = '#0284C7';
          } else if (suggestion.type === 'SWAP_ORDER') {
            iconName = 'swap-vertical-outline';
            accentColor = Colors.light.warning;
          }

          return (
            <View key={suggestion.id} style={styles.suggestionItem}>
              <View style={styles.itemTopRow}>
                <View style={styles.iconAndTitle}>
                  <Ionicons name={iconName} size={18} color={accentColor} />
                  <Text style={styles.itemTitle} numberOfLines={1}>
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
                  <Ionicons name="close" size={16} color={Colors.light.textMuted} />
                </Pressable>
              </View>

              <Text style={styles.itemDesc}>{suggestion.description}</Text>

              <View style={styles.actionRow}>
                {suggestion.savingsOrCost !== undefined && (
                  <View style={styles.savingsPill}>
                    <Text style={styles.savingsText}>
                      {isOverBudget ? `Save ₹${suggestion.savingsOrCost}` : `₹${suggestion.savingsOrCost}`}
                    </Text>
                  </View>
                )}

                <Pressable
                  style={[
                    styles.applyBtn,
                    { backgroundColor: accentColor },
                  ]}
                  onPress={() => onApplySuggestion(suggestion)}
                  accessibilityRole="button"
                >
                  <Text style={styles.applyBtnText}>
                    {suggestion.actionText}
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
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
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.primaryLight,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.borderLight,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.title3,
    fontSize: 14,
    color: Colors.light.text,
  },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.primary,
    backgroundColor: Colors.light.primarySubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  suggestionsList: {
    gap: Spacing.sm,
  },
  suggestionItem: {
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.xs,
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconAndTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: Spacing.xs,
  },
  itemTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.light.text,
  },
  dismissBtn: {
    padding: 2,
  },
  itemDesc: {
    ...Typography.body,
    fontSize: 12,
    color: Colors.light.textSecondary,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  savingsPill: {
    backgroundColor: Colors.light.surface,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  savingsText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.md,
    minHeight: 36,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
