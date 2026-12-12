import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  CATEGORY_META,
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  getDayColor,
  useThemeColors,
} from '@/constants/theme';
import { formatPlacePrimaryFact, formatTime12h } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { Place, Stop } from '@/types';

interface StopItemProps {
  stop: Stop;
  place: Place;
  orderNumber: number;
  scheduledArrival: string;
  scheduledDeparture: string;
  nextLegKm?: number;
  nextLegMins?: number;
  totalDays: number;
  drag: () => void;
  isActive: boolean;
  onPressPlace?: (placeId: string) => void;
  onRemove: (placeId: string, day: number) => void;
  onEditCustomMins: (placeId: string, day: number, customMins: number | undefined) => void;
  onMoveToDay: (placeId: string, fromDay: number, toDay: number) => void;
}

export const StopItem = React.memo(function StopItem({
  stop,
  place,
  orderNumber,
  scheduledArrival,
  scheduledDeparture,
  nextLegKm,
  nextLegMins,
  totalDays,
  drag,
  isActive,
  onPressPlace,
  onRemove,
  onEditCustomMins,
  onMoveToDay,
}: StopItemProps) {
  const colors = useThemeColors();
  const [showEditDurationModal, setShowEditDurationModal] = useState(false);
  const [showMoveDayModal, setShowMoveDayModal] = useState(false);
  const [customInputStr, setCustomInputStr] = useState(
    String(stop.customVisitMins ?? place.avgVisitMins)
  );

  const currentDuration = stop.customVisitMins ?? place.avgVisitMins;
  const isCustomized = stop.customVisitMins !== undefined;
  const primaryFact = formatPlacePrimaryFact(place);
  const primaryBadgeVariant =
    place.category === 'food'
      ? place.dietaryType === 'veg'
        ? 'success'
        : place.dietaryType === 'nonveg'
        ? 'danger'
        : 'neutral'
      : place.entryFee === 0
      ? 'success'
      : 'neutral';
  const dayColor = getDayColor(stop.day);
  const categoryLabel = CATEGORY_META[place.category]?.label ?? place.category;

  const handleSaveDuration = () => {
    const parsed = parseInt(customInputStr.trim(), 10);
    if (!isNaN(parsed) && parsed > 0) {
      onEditCustomMins(place.id, stop.day, parsed);
    } else {
      onEditCustomMins(place.id, stop.day, undefined);
    }
    setShowEditDurationModal(false);
  };

  const handleResetDuration = () => {
    onEditCustomMins(place.id, stop.day, undefined);
    setCustomInputStr(String(place.avgVisitMins));
    setShowEditDurationModal(false);
  };

  return (
    <View style={styles.outerContainer}>
      <View style={styles.timelineRow}>
        {/* Left Timeline Column */}
        <View style={styles.timelineCol}>
          <View
            style={[
              styles.timelineDot,
              {
                backgroundColor: dayColor,
                borderColor: colors.surface,
              },
              Shadows.sm,
            ]}
          >
            <Text style={styles.timelineOrderText}>{orderNumber}</Text>
          </View>
          <View style={[styles.timelineConnectorLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Stop Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: isActive ? dayColor : colors.border,
              borderWidth: isActive ? 2 : 1,
            },
            isActive ? Shadows.lg : Shadows.card,
            isActive && { transform: [{ scale: 1.015 }] },
          ]}
        >
          {/* Row 1: Time Slot + Title + Drag Grip */}
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.titleBlock}
              onPress={onPressPlace ? () => onPressPlace(place.id) : undefined}
              disabled={!onPressPlace}
              activeOpacity={0.75}
              accessibilityRole={onPressPlace ? 'button' : undefined}
              accessibilityLabel={`View details for ${place.name}`}
            >
              <View style={[styles.timeTag, { backgroundColor: colors.primarysoft }]}>
                <Ionicons name="time-outline" size={12} color={colors.primary} />
                <Text style={[styles.timeTagText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                  {formatTime12h(scheduledArrival)} – {formatTime12h(scheduledDeparture)}
                </Text>
              </View>

              <Text
                style={[
                  Typography.title3,
                  styles.placeName,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold },
                ]}
                numberOfLines={1}
              >
                {place.name}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dragHandle, { backgroundColor: colors.surfaceAlt }]}
              onPressIn={() => {
                triggerHaptic('selection');
                drag();
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.65}
              accessibilityRole="button"
              accessibilityLabel={`Drag to reorder stop ${orderNumber}`}
            >
              <Ionicons name="reorder-three" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Row 2: Meta Chips & Actions */}
          <View style={[styles.bottomRow, { borderTopColor: colors.borderLight }]}>
            <View style={styles.metaGroup}>
              <Badge
                label={primaryFact}
                variant={primaryBadgeVariant}
                size="sm"
              />
              <Badge label={categoryLabel} variant="outline" size="sm" />

              <TouchableOpacity
                style={[
                  styles.durationPill,
                  {
                    backgroundColor: isCustomized ? colors.accentLight : colors.surfaceAlt,
                    borderColor: isCustomized ? colors.accent : colors.border,
                  },
                ]}
                onPress={() => {
                  setCustomInputStr(String(currentDuration));
                  setShowEditDurationModal(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Avg spending time ${currentDuration} minutes. Tap to edit.`}
              >
                <Text
                  style={[
                    styles.durationPillText,
                    {
                      color: isCustomized ? colors.accentDark : colors.textPrimary,
                      fontFamily: FontFamily.bold,
                    },
                  ]}
                >
                  Avg Spending Time: {currentDuration}m
                </Text>
                <Ionicons
                  name="pencil"
                  size={10}
                  color={isCustomized ? colors.accentDark : colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.actions}>
              {totalDays > 1 ? (
                <TouchableOpacity
                  style={[styles.miniIconBtn, { backgroundColor: colors.surfaceAlt }]}
                  onPress={() => setShowMoveDayModal(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${place.name} to another day`}
                >
                  <Ionicons name="calendar-outline" size={15} color={colors.primary} />
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[styles.miniIconBtn, { backgroundColor: colors.dangerLight }]}
                onPress={() => {
                  triggerHaptic('light');
                  onRemove(place.id, stop.day);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${place.name} from itinerary`}
              >
                <Ionicons name="trash-outline" size={15} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Travel Leg Indicator */}
      {nextLegKm !== undefined && nextLegKm > 0 && nextLegMins !== undefined ? (
        <View style={styles.legConnectorRow}>
          <View style={styles.legLineCol}>
            <View style={[styles.dashedLine, { borderColor: colors.border }]} />
          </View>
          <View
            style={[
              styles.legChip,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="navigate-outline" size={11} color={dayColor} />
            <Text style={[styles.legText, { color: colors.textSecondary, fontFamily: FontFamily.semiBold }]}>
              {nextLegKm} km · ~{nextLegMins}m travel
            </Text>
          </View>
        </View>
      ) : null}

      {/* Modal: Edit Custom Visit Duration */}
      <Modal
        visible={showEditDurationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditDurationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[Typography.title2, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
              Avg Spending Time
            </Text>
            <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              Recommended avg spending time for {place.name} is {place.avgVisitMins} mins. Adjust for your pace:
            </Text>

            <View
              style={[
                styles.durationInputRow,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <TextInput
                style={[styles.durationInput, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}
                value={customInputStr}
                onChangeText={setCustomInputStr}
                keyboardType="numeric"
                selectTextOnFocus
              />
              <Text style={[styles.durationInputUnit, { color: colors.textMuted }]}>minutes</Text>
            </View>

            <View style={styles.quickDurationRow}>
              {[30, 45, 60, 90, 120, 150].map((mins) => (
                <TouchableOpacity
                  key={mins}
                  style={[
                    styles.quickPill,
                    {
                      backgroundColor:
                        customInputStr === String(mins) ? colors.primarysoft : colors.surfaceAlt,
                      borderColor:
                        customInputStr === String(mins) ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setCustomInputStr(String(mins))}
                >
                  <Text
                    style={[
                      styles.quickPillText,
                      {
                        color: customInputStr === String(mins) ? colors.primary : colors.textPrimary,
                        fontFamily: FontFamily.bold,
                      },
                    ]}
                  >
                    {mins}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <Button
                title="Reset"
                onPress={handleResetDuration}
                variant="ghost"
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                onPress={handleSaveDuration}
                variant="primary"
                style={{ flex: 1.5 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Move Stop to Another Day */}
      <Modal
        visible={showMoveDayModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMoveDayModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[Typography.title2, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
              Move Stop to Day
            </Text>
            <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              Move {place.name} to another day:
            </Text>

            <View style={styles.daysGrid}>
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => {
                const isCurrent = d === stop.day;
                const targetDayColor = getDayColor(d);
                return (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.daySelectBtn,
                      {
                        backgroundColor: isCurrent ? colors.primarysoft : colors.surfaceAlt,
                        borderColor: isCurrent ? targetDayColor : colors.border,
                      },
                    ]}
                    onPress={() => {
                      if (!isCurrent) {
                        onMoveToDay(place.id, stop.day, d);
                      }
                      setShowMoveDayModal(false);
                    }}
                    disabled={isCurrent}
                  >
                    <Text
                      style={[
                        Typography.bodyBold,
                        {
                          color: isCurrent ? targetDayColor : colors.textPrimary,
                          fontFamily: FontFamily.bold,
                        },
                      ]}
                    >
                      Day {d}
                    </Text>
                    {isCurrent ? (
                      <Text style={[Typography.tiny, { color: targetDayColor }]}>Current</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title="Cancel"
              onPress={() => setShowMoveDayModal(false)}
              variant="secondary"
              style={{ width: '100%', marginTop: Spacing.xs }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  outerContainer: {
    marginBottom: Spacing.xs + 2,
  },
  timelineRow: {
    flexDirection: 'row',
  },
  timelineCol: {
    width: 28,
    alignItems: 'center',
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    zIndex: 2,
    marginTop: 10,
  },
  timelineOrderText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  timelineConnectorLine: {
    width: 2,
    flex: 1,
    marginTop: 2,
  },
  card: {
    flex: 1,
    borderRadius: Radius.card,
    padding: Spacing.md,
    marginLeft: Spacing.sm,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  timeTagText: {
    fontSize: 11,
  },
  placeName: {
    marginTop: 2,
  },
  dragHandle: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  durationPillText: {
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniIconBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legConnectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  legLineCol: {
    width: 28,
    alignItems: 'center',
  },
  dashedLine: {
    width: 2,
    height: 20,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
  },
  legChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    marginLeft: Spacing.sm,
  },
  legText: {
    fontSize: 11,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadows.lg,
  },
  durationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
    width: '100%',
  },
  durationInput: {
    flex: 1,
    fontSize: 18,
    height: '100%',
  },
  durationInputUnit: {
    ...Typography.bodyMedium,
  },
  quickDurationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    justifyContent: 'center',
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  quickPillText: {
    fontSize: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
    marginTop: Spacing.xs,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    width: '100%',
    justifyContent: 'center',
  },
  daySelectBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    minWidth: 80,
  },
});
