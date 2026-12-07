import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Button, Chip } from '@/components/ui';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { placesRepository } from '@/lib/data/placesRepository';
import { triggerHaptic } from '@/lib/haptics';
import { Place } from '@/types';

interface ReportModalProps {
  visible: boolean;
  place: Place | null;
  onClose: () => void;
}

const REPORT_FIELDS = [
  'Entry Fee',
  'Operating Hours',
  'Closed Days',
  'Location / Map',
  'Description',
  'Other',
];

export function ReportModal({ visible, place, onClose }: ReportModalProps) {
  const colors = useThemeColors();

  const [selectedField, setSelectedField] = useState(REPORT_FIELDS[0]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = () => {
    setSelectedField(REPORT_FIELDS[0]);
    setNote('');
    setSubmitting(false);
    setSubmitted(false);
    setError(null);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async () => {
    if (!place) return;
    if (!note.trim()) {
      setError('Please describe what needs correction.');
      return;
    }

    setSubmitting(true);
    setError(null);
    triggerHaptic('medium');

    const result = await placesRepository.submitPlaceReport({
      placeId: place.id,
      field: selectedField,
      note: note.trim(),
    });

    setSubmitting(false);
    if (result.success) {
      triggerHaptic('success');
      setSubmitted(true);
    } else {
      triggerHaptic('warning');
      setError(result.error ?? 'Failed to submit report. Please try again.');
    }
  };

  if (!place) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.container,
            { backgroundColor: colors.surface, borderColor: colors.border },
            Shadows.lg,
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="flag-outline" size={20} color={colors.warning} />
              <Text
                style={[
                  Typography.title3,
                  { color: colors.textPrimary, fontFamily: FontFamily.bold, marginLeft: 8 },
                ]}
              >
                Report Info
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text
            style={[
              Typography.caption,
              { color: colors.textSecondary, marginBottom: Spacing.md },
            ]}
          >
            Help keep details accurate for {place.name}.
          </Text>

          {submitted ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={48} color={colors.success} />
              <Text
                style={[
                  Typography.title3,
                  {
                    color: colors.textPrimary,
                    fontFamily: FontFamily.bold,
                    marginTop: Spacing.sm,
                  },
                ]}
              >
                Thank You!
              </Text>
              <Text
                style={[
                  Typography.body,
                  {
                    color: colors.textSecondary,
                    textAlign: 'center',
                    marginTop: Spacing.xs,
                    marginBottom: Spacing.lg,
                  },
                ]}
              >
                Your report for {place.name} has been submitted for review.
              </Text>
              <Button label="Done" onPress={handleClose} variant="primary" style={{ width: '100%' }} />
            </View>
          ) : (
            <>
              <Text
                style={[
                  Typography.tiny,
                  {
                    color: colors.textSecondary,
                    fontFamily: FontFamily.bold,
                    marginBottom: Spacing.xs,
                    letterSpacing: 0.5,
                  },
                ]}
              >
                WHAT IS INACCURATE?
              </Text>
              <View style={styles.chipRow}>
                {REPORT_FIELDS.map((f) => (
                  <Chip
                    key={f}
                    label={f}
                    selected={selectedField === f}
                    onPress={() => setSelectedField(f)}
                    size="sm"
                  />
                ))}
              </View>

              <Text
                style={[
                  Typography.tiny,
                  {
                    color: colors.textSecondary,
                    fontFamily: FontFamily.bold,
                    marginTop: Spacing.md,
                    marginBottom: Spacing.xs,
                    letterSpacing: 0.5,
                  },
                ]}
              >
                CORRECTION DETAILS
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: error ? colors.danger : colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                placeholder="e.g. Entry fee is now ₹150 for adults, or open until 7 PM"
                placeholderTextColor={colors.textMuted}
                value={note}
                onChangeText={(t) => {
                  setNote(t);
                  setError(null);
                }}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              {error ? (
                <Text style={[Typography.caption, { color: colors.danger, marginTop: Spacing.xs }]}>
                  {error}
                </Text>
              ) : null}

              <View style={styles.actionRow}>
                <Button
                  label="Cancel"
                  onPress={handleClose}
                  variant="outline"
                  style={{ flex: 1, marginRight: Spacing.sm }}
                />
                <Button
                  label={submitting ? 'Submitting...' : 'Submit'}
                  onPress={handleSubmit}
                  variant="primary"
                  disabled={submitting}
                  style={{ flex: 1.5 }}
                />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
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
    marginBottom: Spacing.xs,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  textInput: {
    minHeight: 84,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.sm + 2,
    fontFamily: FontFamily.regular,
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  successBox: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
});
