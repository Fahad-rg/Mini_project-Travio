import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FontFamily, Radius, Spacing, useThemeColors } from '@/constants/theme';
import { DayWeather } from '@/types';

export interface WeatherChipProps {
  weather?: DayWeather;
  day: number;
}

export const WeatherChip: React.FC<WeatherChipProps> = ({ weather }) => {
  const colors = useThemeColors();

  if (!weather) {
    return null;
  }

  const isRainy = weather.precipitationProbability >= 60;

  return (
    <View
      style={[
        styles.chipContainer,
        {
          backgroundColor: isRainy ? colors.infoLight : colors.primarysoft,
          borderColor: isRainy ? colors.info : colors.primaryLight,
        },
      ]}
    >
      <Ionicons
        name={(weather.iconName as keyof typeof Ionicons.glyphMap) ?? 'partly-sunny'}
        size={14}
        color={isRainy ? colors.info : colors.primary}
      />
      <Text style={[styles.tempText, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
        {weather.maxTemp}° / {weather.minTemp}°
      </Text>
      <Text style={[styles.divider, { color: colors.textMuted }]}>·</Text>
      <Text
        style={[styles.conditionText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}
        numberOfLines={1}
      >
        {weather.weatherCondition}
      </Text>
      {weather.precipitationProbability > 0 ? (
        <View style={[styles.rainBadge, { backgroundColor: colors.surface }]}>
          <Ionicons name="water" size={10} color={colors.info} />
          <Text style={[styles.rainText, { color: colors.info, fontFamily: FontFamily.bold }]}>
            {weather.precipitationProbability}%
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  chipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  tempText: {
    fontSize: 11,
  },
  divider: {
    fontSize: 11,
  },
  conditionText: {
    fontSize: 11,
    maxWidth: 110,
  },
  rainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radius.full,
  },
  rainText: {
    fontSize: 10,
  },
});
