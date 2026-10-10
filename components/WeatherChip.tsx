import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { DayWeather } from '@/types';

export interface WeatherChipProps {
  weather?: DayWeather;
  day: number;
}

export const WeatherChip: React.FC<WeatherChipProps> = ({ weather, day }) => {
  if (!weather) {
    return null;
  }

  const isRainy = weather.precipitationProbability >= 60;

  return (
    <View
      style={[
        styles.chipContainer,
        isRainy ? styles.chipRainy : styles.chipNormal,
      ]}
    >
      <Ionicons
        name={(weather.iconName as keyof typeof Ionicons.glyphMap) ?? 'partly-sunny'}
        size={14}
        color={isRainy ? '#0284C7' : Colors.light.primary}
      />
      <Text style={styles.tempText}>
        {weather.maxTemp}°C / {weather.minTemp}°C
      </Text>
      <Text style={styles.divider}>•</Text>
      <Text style={styles.conditionText} numberOfLines={1}>
        {weather.weatherCondition}
      </Text>
      {weather.precipitationProbability > 0 && (
        <View style={styles.rainBadge}>
          <Ionicons name="water" size={10} color="#0284C7" />
          <Text style={styles.rainText}>{weather.precipitationProbability}%</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  chipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  chipNormal: {
    backgroundColor: Colors.light.primarySubtle,
    borderColor: Colors.light.primaryLight,
  },
  chipRainy: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  tempText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.light.text,
  },
  divider: {
    fontSize: 10,
    color: Colors.light.textMuted,
  },
  conditionText: {
    fontSize: 11,
    color: Colors.light.textSecondary,
    fontWeight: '500',
  },
  rainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.full,
  },
  rainText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284C7',
  },
});
