import React from 'react';
import {
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

import { Radius, useThemeColors } from '@/constants/theme';

export interface ProgressBarProps {
  progress: number; // 0 to 1
  color?: string;
  trackColor?: string;
  height?: number;
  style?: ViewStyle;
}

export function ProgressBar({
  progress,
  color,
  trackColor,
  height = 8,
  style,
}: ProgressBarProps) {
  const colors = useThemeColors();
  const clampedProgress = Math.max(0, Math.min(1, isNaN(progress) ? 0 : progress));

  const barColor = color || colors.primary;
  const bgColor = trackColor || colors.surfaceAlt;

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: bgColor,
          borderRadius: height / 2,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clampedProgress * 100}%`,
            backgroundColor: barColor,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
