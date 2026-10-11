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
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';
import { formatCurrency } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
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
  onRemove: () => void;
  onEditCustomMins: (customMins: number | undefined) => void;
  onMoveToDay: (toDay: number) => void;
}

export function StopItem({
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
  const currency = useTripStore((state) => state.preferences.currency);
  const formattedFee = place.entryFee === 0 ? 'Free' : formatCurrency(place.entryFee, currency);

  const handleSaveDuration = () => {
    const parsed = parseInt(customInputStr.trim(), 10);
    if (!isNaN(parsed) && parsed > 0) {
      onEditCustomMins(parsed);
    } else {
      onEditCustomMins(undefined);
    }
    setShowEditDurationModal(false);
  };

  const handleResetDuration = () => {
    onEditCustomMins(undefined);
    setCustomInputStr(String(place.avgVisitMins));
    setShowEditDurationModal(false);
  };

  return (
    <View style={styles.outerContainer}>
      {/* Timeline Row */}
      <View style={styles.timelineRow}>
        {/* Timeline Indicator Column */}
        <View style={styles.timelineCol}>
          <View
            style={[
              styles.timelineDot,
              {
                backgroundColor: colors.primary,
                borderColor: colors.surface,
              },
              Shadows.sm,
            ]}
          >
            <Text style={styles.timelineOrderText}>{orderNumber}</Text>
          </View>
          <View style={[styles.timelineConnectorLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Card on Right */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: isActive ? colors.primary : colors.border,
              borderWidth: isActive ? 2 : 1,
            },
            isActive ? Shadows.lg : Shadows.card,
            isActive && { transform: [{ scale: 1.02 }] },
          ]}
        >
          {/* Card Header: Drag Handle & Times */}
          <View style={styles.cardHeader}>
            <TouchableOpacity
              style={styles.dragHandle}
              onLongPress={() => {
                triggerHaptic('medium');
                drag();
              }}
              delayLongPress={80}
              accessibilityRole="button"
              accessibilityLabel={`Long press and drag to reorder stop ${orderNumber}`}
            >
              <Ionicons name="reorder-two" size={22} color={colors.textMuted} />
            </TouchableOpacity>

            <View style={styles.timeTag}>
              <Ionicons name="time-outline" size={13} color={colors.primary} />
              <Text style={[styles.timeTagText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                {scheduledArrival} – {scheduledDeparture}
              </Text>
            </View>

            {/* Duration pill button */}
            <TouchableOpacity
              style={[
                styles.durationPill,
                {
                  backgroundColor: isCustomized ? colors.accentLight : colors.surfaceAlt,
                  borderColor: isCustomized ? colors.accent : colors.border,
                },
              ]}
              onPress={() => setShowEditDurationModal(true)}
              accessibilityRole="button"
              accessibilityLabel={`Visit duration ${currentDuration} minutes. Tap to edit.`}
            >
              <Text
                style={[
                  styles.durationPillText,
                  {
                    color: isCustomized ? colors.accentDark : colors.textSecondary,
                    fontFamily: FontFamily.bold,
                  },
                ]}
              >
                {currentDuration}m
              </Text>
              <Ionicons
                name="pencil"
                size={11}
                color={isCustomized ? colors.accentDark : colors.textMuted}
              />
            </TouchableOpacity>

            {/* Actions: Move Day & Remove */}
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
                  onRemove();
                }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${place.name} from itinerary`}
              >
                <Ionicons name="trash-outline" size={15} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Place Name and Meta */}
          <View style={styles.placeInfo}>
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

            <View style={styles.metaRow}>
              <Badge label={formattedFee} variant={place.entryFee === 0 ? 'success' : 'neutral'} size="sm" />
              <Badge label={place.category} variant="outline" size="sm" />
              <Text style={[Typography.tiny, { color: colors.textMuted, fontFamily: FontFamily.medium }]}>
                {place.city}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Leg Travel Indicator between consecutive stops */}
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
            <Ionicons name="navigate-outline" size={12} color={colors.primary} />
            <Text style={[styles.legText, { color: colors.textSecondary, fontFamily: FontFamily.semiBold }]}>
              {nextLegKm} km • ~{nextLegMins} mins travel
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
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[Typography.title2, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
              Visit Duration
            </Text>
            <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              Default for {place.name} is {place.avgVisitMins} mins. Set custom duration for your pace:
            </Text>

            <View style={[styles.durationInputRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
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
              {[30, 45, 60, 90, 120].map((mins) => (
                <TouchableOpacity
                  key={mins}
                  style={[styles.quickPill, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                  onPress={() => setCustomInputStr(String(mins))}
                >
                  <Text style={[styles.quickPillText, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                    {mins}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <Button
                title="Reset to default"
                onPress={handleResetDuration}
                variant="ghost"
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                onPress={handleSaveDuration}
                variant="primary"
                style={{ flex: 1 }}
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
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[Typography.title2, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
              Move Stop to Day
            </Text>
            <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              Move {place.name} to another day of your itinerary:
            </Text>

            <View style={styles.daysGrid}>
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => {
                const isCurrent = d === stop.day;
                return (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.daySelectBtn,
                      {
                        backgroundColor: isCurrent ? colors.primarysoft : colors.surfaceAlt,
                        borderColor: isCurrent ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      if (!isCurrent) {
                        onMoveToDay(d);
                      }
                      setShowMoveDayModal(false);
                    }}
                    disabled={isCurrent}
                  >
                    <Text
                      style={[
                        Typography.bodyBold,
                        {
                          color: isCurrent ? colors.primary : colors.textPrimary,
                          fontFamily: FontFamily.bold,
                        },
                      ]}
                    >
                      Day {d}
                    </Text>
                    {isCurrent ? (
                      <Text style={[Typography.tiny, { color: colors.primary }]}>Current</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Button
              title="Cancel"
              onPress={() => setShowMoveDayModal(false)}
              variant="secondary"
              style={{ width: '100%', marginTop: Spacing.sm }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    marginBottom: Spacing.sm,
  },
  timelineRow: {
    flexDirection: 'row',
  },
  timelineCol: {
    width: 32,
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
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dragHandle: {
    padding: 2,
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  timeTagText: {
    fontSize: 12,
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
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeInfo: {
    gap: 4,
  },
  placeName: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legConnectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  legLineCol: {
    width: 32,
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
    paddingHorizontal: 8,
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
    paddingVertical: 6,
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
