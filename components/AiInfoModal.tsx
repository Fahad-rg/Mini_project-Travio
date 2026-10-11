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
          {/* Header */}
          <View style={styles.header}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.warningLight },
              ]}
            >
              <Ionicons name="sparkles" size={24} color={colors.warning} />
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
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
            This destination was compiled with AI using real-time Google Search grounding.
          </Text>

          {/* Bullet Points */}
          <View style={[styles.bulletsBox, { backgroundColor: colors.surfaceAlt }]}>
            <View style={styles.bulletItem}>
              <Ionicons name="time-outline" size={16} color={colors.primary} />
              <Text style={[styles.bulletText, { color: colors.textPrimary }]}>
                Operating hours and seasonal closed days may change.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="cash-outline" size={16} color={colors.primary} />
              <Text style={[styles.bulletText, { color: colors.textPrimary }]}>
                Entry fees and camera tickets should be verified at the counter.
              </Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
              <Text style={[styles.bulletText, { color: colors.textPrimary }]}>
                Verified places have been reviewed and marked as authoritative.
              </Text>
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actionRow}>
            {onReport ? (
              <Button
                label="Report Wrong Info"
                onPress={() => {
                  onClose();
                  onReport();
                }}
                variant="outline"
                style={{ flex: 1, marginRight: Spacing.sm }}
              />
            ) : null}
            <Button
              label="Understood"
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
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
    padding: Spacing.xs,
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
    gap: Spacing.xs,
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
    marginTop: Spacing.sm,
  },
});
