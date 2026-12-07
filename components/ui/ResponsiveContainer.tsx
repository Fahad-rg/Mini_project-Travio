import React from 'react';
import { DimensionValue, StyleSheet, View, ViewStyle } from 'react-native';

import { Layout } from '@/constants/theme';

export interface ResponsiveContainerProps {
  children: React.ReactNode;
  maxWidth?: DimensionValue;
  style?: ViewStyle;
}

/**
 * Centers content comfortably on wide tablet/web screens while filling phones edge-to-edge.
 */
export function ResponsiveContainer({
  children,
  maxWidth = Layout.maxContentWidth,
  style,
}: ResponsiveContainerProps) {
  return <View style={[styles.container, { maxWidth }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
  },
});
