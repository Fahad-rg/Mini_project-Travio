import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FontFamily, Radius } from '@/constants/theme';
import { DietaryType } from '@/types';

interface DietaryBadgeProps {
  type: DietaryType;
}

function DietaryMark({ variant }: { variant: 'veg' | 'nonveg' }) {
  const color = variant === 'veg' ? '#16A34A' : '#DC2626';
  return (
    <View style={[styles.symbolBox, { borderColor: color }]}>
      <View style={[styles.symbolDot, { backgroundColor: color }]} />
    </View>
  );
}

/**
 * Compact Indian FSSAI-style dietary pill shown directly below the Food category tag.
 */
export function DietaryBadge({ type }: DietaryBadgeProps) {
  const label =
    type === 'veg' ? 'Veg' : type === 'nonveg' ? 'Non-Veg' : 'Veg & Non-Veg';

  return (
    <View
      style={styles.pill}
      accessibilityLabel={`Dietary option: ${label}`}
    >
      <View style={styles.symbolsRow}>
        {type !== 'nonveg' ? <DietaryMark variant="veg" /> : null}
        {type !== 'veg' ? <DietaryMark variant="nonveg" /> : null}
      </View>
      <Text style={styles.labelText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  symbolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  symbolBox: {
    width: 12,
    height: 12,
    borderRadius: 2.5,
    borderWidth: 1.4,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontFamily: FontFamily.bold,
  },
});
