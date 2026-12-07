import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { Skeleton } from '@/components/ui/Skeleton';
import { Radius, Spacing, useThemeColors } from '@/constants/theme';

export { Skeleton };

/**
 * Skeleton card matching PlaceCard layout, theme-aware.
 */
export const CardSkeleton: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.cardSkeletonContainer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <Skeleton height={156} borderRadius={Radius.md} />
      <View style={styles.cardBody}>
        <Skeleton width="62%" height={18} />
        <Skeleton width="42%" height={14} />
        <Skeleton width="90%" height={12} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardSkeletonContainer: {
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  cardBody: {
    gap: Spacing.xs,
  },
});
