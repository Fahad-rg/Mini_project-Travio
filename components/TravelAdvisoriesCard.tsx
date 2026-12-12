import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { INDIA_EMERGENCY_HELPLINES, TripAdvisory } from '@/lib/advisories';
import { triggerHaptic } from '@/lib/haptics';

interface TravelAdvisoriesCardProps {
  advisories: TripAdvisory[];
  onPressRearrange?: (advisory: TripAdvisory) => void;
}

export const TravelAdvisoriesCard = React.memo(function TravelAdvisoriesCard({
  advisories,
  onPressRearrange,
}: TravelAdvisoriesCardProps) {
  const colors = useThemeColors();
  const [showEmergency, setShowEmergency] = useState(false);

  const handleDial = (number: string) => {
    triggerHaptic('selection');
    Linking.openURL(`tel:${number}`).catch(() => {
      /* ignore on web/unsupported */
    });
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          ...Shadows.sm,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons
            name={advisories.some((a) => a.severity === 'emergency') ? 'warning' : 'shield-checkmark'}
            size={15}
            color={
              advisories.some((a) => a.severity === 'emergency')
                ? colors.danger
                : colors.primary
            }
          />
          <Text
            style={[
              Typography.caption,
              { color: colors.textPrimary, fontFamily: FontFamily.bold },
            ]}
          >
            Live Advisories & Emergency
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('selection');
            setShowEmergency((prev) => !prev);
          }}
          style={[
            styles.sosToggleBtn,
            {
              backgroundColor: colors.dangerLight,
              borderColor: colors.danger + '33',
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Toggle emergency helpline numbers"
        >
          <Ionicons name="call" size={12} color={colors.danger} />
          <Text style={[styles.sosToggleText, { color: colors.danger }]}>
            SOS · 112
          </Text>
          <Ionicons
            name={showEmergency ? 'chevron-up' : 'chevron-down'}
            size={12}
            color={colors.danger}
          />
        </TouchableOpacity>
      </View>

      {advisories.length === 0 ? (
        <Text style={[styles.clearText, { color: colors.textSecondary }]}>
          No holidays, place closures, or severe weather alerts for your trip dates.
        </Text>
      ) : (
        <View style={styles.advisoryList}>
          {advisories.map((adv) => {
            const isEmergency = adv.severity === 'emergency';
            const accent = isEmergency ? colors.danger : colors.warning;
            const bg = isEmergency ? colors.dangerLight : colors.warningLight;
            return (
              <View
                key={adv.id}
                style={[styles.advisoryItem, { backgroundColor: bg, borderColor: accent + '33' }]}
              >
                <Ionicons
                  name={isEmergency ? 'alert-circle' : 'calendar-outline'}
                  size={15}
                  color={accent}
                  style={styles.advIcon}
                />
                <View style={styles.advTextCol}>
                  <Text style={[styles.advTitle, { color: colors.textPrimary }]}>
                    {adv.title}
                  </Text>
                  <Text style={[styles.advDesc, { color: colors.textSecondary }]}>
                    {adv.description}
                  </Text>
                  {adv.actionLabel && onPressRearrange ? (
                    <TouchableOpacity
                      style={[
                        styles.rearrangeBtn,
                        {
                          backgroundColor: colors.surface,
                          borderColor: accent + '55',
                        },
                      ]}
                      onPress={() => {
                        triggerHaptic('selection');
                        onPressRearrange(adv);
                      }}
                      activeOpacity={0.75}
                      accessibilityRole="button"
                      accessibilityLabel={`${adv.actionLabel} for ${adv.title}`}
                    >
                      <Ionicons name="swap-horizontal-outline" size={12} color={colors.primary} />
                      <Text style={[styles.rearrangeBtnText, { color: colors.primary }]}>
                        {adv.actionLabel}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      {showEmergency ? (
        <View style={[styles.helplineRow, { borderTopColor: colors.border }]}>
          {INDIA_EMERGENCY_HELPLINES.map((item) => (
            <TouchableOpacity
              key={item.number}
              style={[
                styles.helplineChip,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
              onPress={() => handleDial(item.number)}
              accessibilityRole="button"
              accessibilityLabel={`Call ${item.label} ${item.number}`}
            >
              <Ionicons name={item.icon} size={13} color={colors.danger} />
              <Text style={[styles.helplineLabel, { color: colors.textPrimary }]}>
                {item.label} · {item.number}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sosToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  sosToggleText: {
    fontSize: 11,
    fontFamily: FontFamily.bold,
  },
  clearText: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    lineHeight: 17,
  },
  advisoryList: {
    gap: 6,
  },
  advisoryItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  advIcon: {
    marginTop: 2,
  },
  advTextCol: {
    flex: 1,
    gap: 2,
  },
  advTitle: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
  },
  advDesc: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    lineHeight: 15,
  },
  rearrangeBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  rearrangeBtnText: {
    fontSize: 11,
    fontFamily: FontFamily.bold,
  },
  helplineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  helplineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  helplineLabel: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
  },
});
