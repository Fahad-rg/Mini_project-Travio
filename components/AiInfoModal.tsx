import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Button } from '@/components/ui';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';

interface AiInfoModalProps {
  visible: boolean;
  onClose: () => void;
  onReport?: () => void;
}

export function AiInfoModal({ visible, onClose, onReport }: AiInfoModalProps) {
  const colors = useThemeColors();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            { backgroundColor: colors.surface, borderColor: colors.border },
            Shadows.lg,
          ]}
        >
          <View style={styles.header}>
            <View style={[styles.iconBadge, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="sparkles" size={22} color={colors.warning} />
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text
            style={[
              Typography.title2,
              { color: colors.textPrimary, fontFamily: FontFamily.bold, marginTop: Spacing.sm },
            ]}
          >
            AI-Estimated Information
          </Text>

          <Text
            style={[
              Typography.body,
              { color: colors.textSecondary, marginTop: Spacing.xs, lineHeight: 20 },
            ]}
          >
            This place was compiled automatically using search-grounded AI so you can plan anywhere in India.
          </Text>

          <View style={[styles.bulletsBox, { backgroundColor: colors.surfaceAlt }]}>
            <View style={styles.bulletItem}>
              <Ionicons name="time-outline" size={16} color={colors.primary} />
              <Text style={[styles.bulletText, { color: colors.textPrimary }]}>
                Opening hours and weekly closed days can change seasonally.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="cash-outline" size={16} color={colors.primary} />
              <Text style={[styles.bulletText, { color: colors.textPrimary }]}>
                Confirm ticket fees and camera charges at the venue counter.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
              <Text style={[styles.bulletText, { color: colors.textPrimary }]}>
                Verified places have been manually checked for accuracy.
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            {onReport ? (
              <Button
                label="Report Issue"
                onPress={() => {
                  onClose();
                  onReport();
                }}
                variant="outline"
                style={{ flex: 1, marginRight: Spacing.sm }}
              />
            ) : null}
            <Button
              label="Got It"
              onPress={onClose}
              variant="primary"
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bulletsBox: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginVertical: Spacing.md,
    gap: Spacing.sm,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs + 2,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    fontFamily: FontFamily.medium,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
});
