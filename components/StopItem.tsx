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

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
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
  const [showEditDurationModal, setShowEditDurationModal] = useState(false);
  const [showMoveDayModal, setShowMoveDayModal] = useState(false);
  const [customInputStr, setCustomInputStr] = useState(
    String(stop.customVisitMins ?? place.avgVisitMins)
  );

  const currentDuration = stop.customVisitMins ?? place.avgVisitMins;
  const isCustomized = stop.customVisitMins !== undefined;
  const formattedFee = place.entryFee === 0 ? 'Free' : `₹${place.entryFee}`;

  const handleSaveDuration = () => {
    const parsed = parseInt(customInputStr.trim(), 10);
    if (!isNaN(parsed) && parsed > 0) {
      onEditCustomMins(parsed);
    } else {
      onEditCustomMins(undefined); // Reset to default
    }
    setShowEditDurationModal(false);
  };

  const handleResetDuration = () => {
    onEditCustomMins(undefined);
    setCustomInputStr(String(place.avgVisitMins));
    setShowEditDurationModal(false);
  };

  return (
    <View style={[styles.wrapper, isActive && styles.wrapperActive]}>
      <View style={styles.card}>
        {/* Left: Drag Handle & Order */}
        <TouchableOpacity
          style={styles.dragHandle}
          onLongPress={drag}
          delayLongPress={100}
          accessibilityRole="button"
          accessibilityLabel={`Drag to reorder stop ${orderNumber}`}
        >
          <Ionicons name="reorder-two" size={24} color={Colors.light.textMuted} />
          <View style={styles.orderBadge}>
            <Text style={styles.orderText}>{orderNumber}</Text>
          </View>
        </TouchableOpacity>

        {/* Center: Stop Info */}
        <View style={styles.centerInfo}>
          <Text style={styles.placeName} numberOfLines={1}>
            {place.name}
          </Text>

          {/* Time & Duration Row */}
          <View style={styles.timeRow}>
            <View style={styles.clockTag}>
              <Ionicons
                name="time-outline"
                size={13}
                color={Colors.light.primary}
              />
              <Text style={styles.clockText}>
                {scheduledArrival} – {scheduledDeparture}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.durationPill, isCustomized && styles.durationPillCustom]}
              onPress={() => setShowEditDurationModal(true)}
              accessibilityRole="button"
              accessibilityLabel={`Visit duration ${currentDuration} minutes. Tap to edit.`}
            >
              <Text style={styles.durationPillText}>{currentDuration}m visit</Text>
              <Ionicons
                name="pencil"
                size={11}
                color={Colors.light.primaryDark}
              />
            </TouchableOpacity>
          </View>

          {/* Meta: Fee */}
          <View style={styles.metaRow}>
            <Text style={styles.feeText}>{formattedFee}</Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.categoryText}>{place.category}</Text>
          </View>
        </View>

        {/* Right: Actions */}
        <View style={styles.actionsGroup}>
          {totalDays > 1 ? (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setShowMoveDayModal(true)}
              accessibilityRole="button"
              accessibilityLabel={`Move ${place.name} to another day`}
            >
              <Ionicons
                name="calendar-outline"
                size={18}
                color={Colors.light.primary}
              />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[styles.iconBtn, styles.deleteBtn]}
            onPress={() => {
              triggerHaptic('light');
              onRemove();
            }}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${place.name} from itinerary`}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={Colors.light.danger}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Next Leg Travel Indicator (between consecutive stops) */}
      {nextLegKm !== undefined && nextLegKm > 0 && nextLegMins !== undefined ? (
        <View style={styles.legConnector}>
          <View style={styles.connectorLine} />
          <View style={styles.legChip}>
            <Ionicons
              name="arrow-down"
              size={12}
              color={Colors.light.primaryDark}
            />
            <Text style={styles.legText}>
              {nextLegKm} km • {nextLegMins}m travel
            </Text>
          </View>
          <View style={styles.connectorLine} />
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
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Visit Duration</Text>
            <Text style={styles.modalSubtitle}>
              Default for {place.name} is {place.avgVisitMins} mins. Set custom
              duration for your pace:
            </Text>

            <View style={styles.durationInputRow}>
              <TextInput
                style={styles.durationInput}
                value={customInputStr}
                onChangeText={setCustomInputStr}
                keyboardType="numeric"
                selectTextOnFocus
              />
              <Text style={styles.durationInputUnit}>minutes</Text>
            </View>

            <View style={styles.quickDurationRow}>
              {[30, 45, 60, 90, 120].map((mins) => (
                <TouchableOpacity
                  key={mins}
                  style={styles.quickPill}
                  onPress={() => setCustomInputStr(String(mins))}
                >
                  <Text style={styles.quickPillText}>{mins}m</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={handleResetDuration}
              >
                <Text style={styles.modalSecondaryText}>Reset Default</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleSaveDuration}
              >
                <Text style={styles.modalPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Move to Another Day */}
      <Modal
        visible={showMoveDayModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMoveDayModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Move to Day</Text>
            <Text style={styles.modalSubtitle}>
              Select target day for {place.name}:
            </Text>

            <View style={styles.daysList}>
              {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => {
                const isCurrent = d === stop.day;
                return (
                  <TouchableOpacity
                    key={d}
                    style={[styles.dayChoiceBtn, isCurrent && styles.dayChoiceCurrent]}
                    onPress={() => {
                      if (!isCurrent) {
                        triggerHaptic('light');
                        onMoveToDay(d);
                      }
                      setShowMoveDayModal(false);
                    }}
                    disabled={isCurrent}
                  >
                    <Text
                      style={[
                        styles.dayChoiceText,
                        isCurrent && styles.dayChoiceTextCurrent,
                      ]}
                    >
                      Day {d} {isCurrent ? '(Current)' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setShowMoveDayModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.xs,
  },
  wrapperActive: {
    opacity: 0.9,
    transform: [{ scale: 1.02 }],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderRadius: Radius.card,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: Spacing.sm,
  },
  dragHandle: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 4,
  },
  orderBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.light.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderText: {
    ...Typography.tiny,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  centerInfo: {
    flex: 1,
    gap: 4,
  },
  placeName: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  clockTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  clockText: {
    ...Typography.caption,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.light.backgroundAlt,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  durationPillCustom: {
    backgroundColor: Colors.light.primarySubtle,
    borderColor: Colors.light.primary,
  },
  durationPillText: {
    ...Typography.tiny,
    color: Colors.light.primaryDark,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feeText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.light.text,
  },
  dot: {
    color: Colors.light.textMuted,
    fontSize: 10,
  },
  categoryText: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    textTransform: 'capitalize',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtn: {
    backgroundColor: Colors.light.dangerLight,
  },
  legConnector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xs,
  },
  connectorLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.light.border,
  },
  legChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.light.backgroundAlt,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  legText: {
    ...Typography.tiny,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  modalSubtitle: {
    ...Typography.body,
    color: Colors.light.textSecondary,
  },
  durationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    paddingHorizontal: Spacing.md,
    height: 48,
  },
  durationInput: {
    flex: 1,
    ...Typography.title3,
    color: Colors.light.text,
  },
  durationInputUnit: {
    ...Typography.bodyBold,
    color: Colors.light.textSecondary,
  },
  quickDurationRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  quickPill: {
    flex: 1,
    backgroundColor: Colors.light.backgroundAlt,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  quickPillText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.light.text,
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  modalSecondaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
  },
  modalSecondaryText: {
    ...Typography.bodyBold,
    color: Colors.light.textSecondary,
  },
  modalPrimaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 10,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
  },
  modalPrimaryText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
  daysList: {
    gap: Spacing.xs,
  },
  dayChoiceBtn: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  dayChoiceCurrent: {
    opacity: 0.5,
  },
  dayChoiceText: {
    ...Typography.bodyBold,
    color: Colors.light.text,
  },
  dayChoiceTextCurrent: {
    color: Colors.light.textMuted,
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    marginTop: Spacing.xs,
  },
  modalCancelText: {
    ...Typography.bodyBold,
    color: Colors.light.textSecondary,
  },
});
