import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { placesRepository } from '@/lib/data/placesRepository';
import { formatINR } from '@/lib/format';
import { triggerHaptic } from '@/lib/haptics';
import { calculateTrip, formatDurationMins } from '@/lib/tripCalc';
import { AiPlanResult, Place, Preferences, Stop } from '@/types';

export interface AiPlanModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyPlan: (stops: Stop[], mode: 'replace' | 'add') => void;
  city: string;
  cityId?: string;
  preferences: Preferences;
  allPlaces: Place[];
}

const EXAMPLE_PROMPTS = [
  '🏛️ Heritage & Royal History Tour',
  '🌿 Relaxed Nature & Scenic Gardens',
  '⚡ Fast-paced Top Highlights',
  '💰 Budget-friendly Explorer',
  '🛍️ Culture, Temples & Local Markets',
];

export function AiPlanModal({
  visible,
  onClose,
  onApplyPlan,
  city,
  cityId,
  preferences,
  allPlaces,
}: AiPlanModalProps) {
  const colors = useThemeColors();

  const [promptText, setPromptText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedPlan, setGeneratedPlan] = useState<AiPlanResult | null>(null);
  const [confirmingApply, setConfirmingApply] = useState(false);

  const placesMap = useMemo(
    () => new Map<string, Place>(allPlaces.map((p) => [p.id, p])),
    [allPlaces]
  );

  // Convert generated AI plan stops into domain Stop items
  const previewStops: Stop[] = useMemo(() => {
    if (!generatedPlan || !generatedPlan.stops) return [];
    return generatedPlan.stops.map((s, idx) => ({
      placeId: s.placeId,
      day: s.day,
      order: idx,
    }));
  }, [generatedPlan]);

  // Compute live trip stats strictly using calculateTrip (never model numbers)
  const previewSummary = useMemo(() => {
    if (previewStops.length === 0) return null;
    return calculateTrip(allPlaces, previewStops, preferences);
  }, [allPlaces, previewStops, preferences]);

  const handleGenerate = async (customPrompt?: string) => {
    const textToUse = (customPrompt ?? promptText).trim();
    if (!textToUse) return;

    triggerHaptic('medium');
    setLoading(true);
    setErrorMessage(null);
    setConfirmingApply(false);

    try {
      const plan = await placesRepository.generatePlanFromText({
        userText: textToUse,
        cityId: cityId || city.toLowerCase(),
        preferences,
      });

      setGeneratedPlan(plan);
      triggerHaptic('success');
    } catch (err: unknown) {
      triggerHaptic('warning');
      const msg = err instanceof Error ? err.message : 'Could not generate plan. Please try again.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectExample = (example: string) => {
    triggerHaptic('selection');
    // Strip emoji prefix
    const cleanText = example.replace(/^[^\w]+/, '').trim();
    setPromptText(cleanText);
    handleGenerate(cleanText);
  };

  const handleReset = () => {
    setGeneratedPlan(null);
    setErrorMessage(null);
    setConfirmingApply(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.modalBackdrop}>
        <View
          style={[
            styles.modalContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              ...Shadows.lg,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
            <View style={styles.headerTitleGroup}>
              <View style={[styles.sparkleIcon, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="sparkles" size={18} color={colors.accentDark} />
              </View>
              <View>
                <Text
                  style={[
                    Typography.title3,
                    styles.headerTitle,
                    { color: colors.textPrimary, fontFamily: FontFamily.bold },
                  ]}
                >
                  AI Itinerary Planner
                </Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {city} • {preferences.days} {preferences.days === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.closeBtn}
              onPress={handleClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close planner"
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* View 1: Prompt Input & Examples */}
            {!generatedPlan && !loading && (
              <View style={styles.inputSection}>
                <Text style={[Typography.body, styles.inputLabel, { color: colors.textPrimary }]}>
                  Describe your ideal trip in one sentence:
                </Text>

                <View
                  style={[
                    styles.inputContainer,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: colors.textPrimary, fontFamily: FontFamily.regular },
                    ]}
                    value={promptText}
                    onChangeText={setPromptText}
                    placeholder="e.g. Relaxed heritage walk with local markets and temples"
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={3}
                    accessibilityLabel="Trip description"
                  />
                  {promptText.length > 0 && (
                    <Pressable
                      style={styles.clearInputBtn}
                      onPress={() => setPromptText('')}
                      hitSlop={6}
                    >
                      <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                    </Pressable>
                  )}
                </View>

                {errorMessage ? (
                  <View style={[styles.errorBox, { backgroundColor: colors.dangerLight }]}>
                    <Ionicons name="alert-circle" size={16} color={colors.danger} />
                    <Text style={[styles.errorText, { color: colors.danger }]}>
                      {errorMessage}
                    </Text>
                  </View>
                ) : null}

                {/* Example Chips */}
                <Text style={[Typography.caption, styles.examplesTitle, { color: colors.textSecondary }]}>
                  OR PICK AN INSPIRATION:
                </Text>
                <View style={styles.chipsWrap}>
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <Pressable
                      key={ex}
                      style={[
                        styles.exampleChip,
                        {
                          backgroundColor: colors.surfaceAlt,
                          borderColor: colors.border,
                        },
                      ]}
                      onPress={() => handleSelectExample(ex)}
                      accessibilityRole="button"
                      accessibilityLabel={ex}
                    >
                      <Text
                        style={[
                          styles.exampleChipText,
                          { color: colors.textPrimary, fontFamily: FontFamily.medium },
                        ]}
                      >
                        {ex}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.generateBtnWrapper}>
                  <Button
                    title="Generate Itinerary"
                    variant="primary"
                    icon="sparkles"
                    onPress={() => handleGenerate()}
                    disabled={!promptText.trim()}
                    style={styles.fullWidthBtn}
                  />
                </View>
              </View>
            )}

            {/* View 2: Loading State */}
            {loading && (
              <View style={styles.loadingSection}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text
                  style={[
                    Typography.title3,
                    styles.loadingTitle,
                    { color: colors.textPrimary, fontFamily: FontFamily.bold },
                  ]}
                >
                  Designing Your Trip...
                </Text>
                <Text
                  style={[
                    Typography.caption,
                    styles.loadingSub,
                    { color: colors.textSecondary },
                  ]}
                >
                  Selecting best attractions in {city} and calculating route times
                </Text>
              </View>
            )}

            {/* View 3: Generated Plan Preview */}
            {generatedPlan && !loading && (
              <View style={styles.previewSection}>
                {/* Plan Header */}
                <View style={styles.planHeader}>
                  <View style={[styles.aiBadge, { backgroundColor: colors.primarysoft, borderColor: colors.primary }]}>
                    <Ionicons name="sparkles" size={12} color={colors.primary} />
                    <Text style={[styles.aiBadgeText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                      AI suggested
                    </Text>
                  </View>

                  <Text
                    style={[
                      Typography.title2,
                      styles.planTitle,
                      { color: colors.textPrimary, fontFamily: FontFamily.bold },
                    ]}
                  >
                    {generatedPlan.title}
                  </Text>

                  {generatedPlan.notes ? (
                    <Text
                      style={[
                        Typography.caption,
                        styles.planNotes,
                        { color: colors.textSecondary, fontFamily: FontFamily.regular },
                      ]}
                    >
                      {generatedPlan.notes}
                    </Text>
                  ) : null}
                </View>

                {/* Recomputed Metrics Summary Card */}
                {previewSummary ? (
                  <View
                    style={[
                      styles.statsCard,
                      {
                        backgroundColor: colors.surfaceAlt,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.statCol}>
                      <Text style={[styles.statLabel, { color: colors.textMuted }]}>Est. Cost</Text>
                      <Text style={[styles.statValue, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                        {formatINR(previewSummary.totalCost)}
                      </Text>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

                    <View style={styles.statCol}>
                      <Text style={[styles.statLabel, { color: colors.textMuted }]}>Remaining</Text>
                      <Text
                        style={[
                          styles.statValue,
                          {
                            color: previewSummary.remainingBudget >= 0 ? colors.success : colors.danger,
                            fontFamily: FontFamily.bold,
                          },
                        ]}
                      >
                        {formatINR(previewSummary.remainingBudget)}
                      </Text>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

                    <View style={styles.statCol}>
                      <Text style={[styles.statLabel, { color: colors.textMuted }]}>Time</Text>
                      <Text style={[styles.statValue, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                        {formatDurationMins(previewSummary.totalMins)}
                      </Text>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

                    <View style={styles.statCol}>
                      <Text style={[styles.statLabel, { color: colors.textMuted }]}>Distance</Text>
                      <Text style={[styles.statValue, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                        {previewSummary.totalKm} km
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* Stops by Day */}
                <View style={styles.stopsList}>
                  {generatedPlan.stops.map((stopItem, index) => {
                    const place = placesMap.get(stopItem.placeId);
                    return (
                      <View
                        key={`${stopItem.placeId}_${index}`}
                        style={[
                          styles.previewStopCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <View style={styles.stopCardHeader}>
                          <View style={[styles.dayPill, { backgroundColor: colors.primarysoft }]}>
                            <Text style={[styles.dayPillText, { color: colors.primary, fontFamily: FontFamily.bold }]}>
                              Day {stopItem.day}
                            </Text>
                          </View>
                          <Text
                            style={[
                              Typography.bodyBold,
                              styles.stopPlaceName,
                              { color: colors.textPrimary, fontFamily: FontFamily.bold },
                            ]}
                            numberOfLines={1}
                          >
                            {place?.name ?? stopItem.placeId}
                          </Text>
                        </View>

                        <Text
                          style={[
                            Typography.caption,
                            styles.stopReason,
                            { color: colors.textSecondary },
                          ]}
                        >
                          &ldquo;{stopItem.reason}&rdquo;
                        </Text>

                        {place ? (
                          <View style={styles.stopMetaRow}>
                            <Text style={[styles.metaText, { color: colors.textMuted }]}>
                              Fee: {place.entryFee > 0 ? formatINR(place.entryFee) : 'Free'}
                            </Text>
                            <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
                            <Text style={[styles.metaText, { color: colors.textMuted }]}>
                              Visit: {place.avgVisitMins}m
                            </Text>
                            <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
                            <Text style={[styles.metaText, { color: colors.textMuted }]}>
                              Open: {place.openTime}-{place.closeTime}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>

                {/* Confirmation apply buttons or choice */}
                {confirmingApply ? (
                  <View style={styles.applyChoiceCard}>
                    <Text style={[Typography.bodyBold, styles.applyChoiceTitle, { color: colors.textPrimary }]}>
                      How would you like to apply this plan?
                    </Text>
                    <View style={styles.choiceButtonsRow}>
                      <Button
                        title="Replace current itinerary"
                        variant="primary"
                        onPress={() => {
                          onApplyPlan(previewStops, 'replace');
                          handleClose();
                        }}
                        style={styles.choiceBtn}
                      />
                      <Button
                        title="Add to current itinerary"
                        variant="secondary"
                        onPress={() => {
                          onApplyPlan(previewStops, 'add');
                          handleClose();
                        }}
                        style={styles.choiceBtn}
                      />
                    </View>
                  </View>
                ) : (
                  <View style={styles.previewActionsRow}>
                    <Button
                      title="Try another prompt"
                      variant="ghost"
                      onPress={handleReset}
                      style={styles.actionBtnFlex}
                    />
                    <Button
                      title="Apply to my trip"
                      variant="primary"
                      icon="checkmark-circle"
                      onPress={() => setConfirmingApply(true)}
                      style={styles.actionBtnFlex}
                    />
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    width: '100%',
    maxHeight: '90%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sparkleIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  inputSection: {
    gap: Spacing.md,
  },
  inputLabel: {
    fontSize: 14,
  },
  inputContainer: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    position: 'relative',
    minHeight: 90,
  },
  textInput: {
    fontSize: 14,
    lineHeight: 20,
    textAlignVertical: 'top',
    paddingRight: 24,
  },
  clearInputBtn: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    padding: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  examplesTitle: {
    fontSize: 11,
    marginTop: Spacing.xs,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  exampleChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exampleChipText: {
    fontSize: 12,
  },
  generateBtnWrapper: {
    marginTop: Spacing.md,
  },
  fullWidthBtn: {
    width: '100%',
  },
  loadingSection: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  loadingTitle: {
    fontSize: 18,
    marginTop: Spacing.sm,
  },
  loadingSub: {
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  previewSection: {
    gap: Spacing.md,
  },
  planHeader: {
    gap: Spacing.xs,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  aiBadgeText: {
    fontSize: 11,
  },
  planTitle: {
    fontSize: 20,
  },
  planNotes: {
    fontSize: 13,
    lineHeight: 18,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
  },
  statDivider: {
    width: 1,
    height: 24,
  },
  stopsList: {
    gap: Spacing.sm,
  },
  previewStopCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  stopCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dayPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  dayPillText: {
    fontSize: 11,
  },
  stopPlaceName: {
    fontSize: 14,
    flex: 1,
  },
  stopReason: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  stopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: 11,
  },
  metaDot: {
    fontSize: 10,
  },
  previewActionsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  actionBtnFlex: {
    flex: 1,
  },
  applyChoiceCard: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  applyChoiceTitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  choiceButtonsRow: {
    gap: Spacing.sm,
  },
  choiceBtn: {
    width: '100%',
  },
});
