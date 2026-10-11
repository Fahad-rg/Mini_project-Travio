import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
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
import { useCurrentPlaces } from '@/lib/hooks';
import { getSavedTripOverview } from '@/lib/savedTrips';
import { useTripStore } from '@/store/tripStore';
import { Trip } from '@/types';

export default function SavedTripsScreen() {
  const router = useRouter();
  const colors = useThemeColors();

  const savedTrips = useTripStore((state) => state.savedTrips);
  const loadTrip = useTripStore((state) => state.loadTrip);
  const deleteTrip = useTripStore((state) => state.deleteTrip);
  const renameTrip = useTripStore((state) => state.renameTrip);
  const duplicateTrip = useTripStore((state) => state.duplicateTrip);
  const setPlaces = useTripStore((state) => state.setPlaces);
  const allPlaces = useCurrentPlaces();

  // Rename modal state
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [newTitle, setNewTitle] = useState('');

  // Delete confirmation modal state
  const [deletingTrip, setDeletingTrip] = useState<Trip | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 400);
  };

  const handleOpenTrip = async (trip: Trip) => {
    triggerHaptic('success');
    loadTrip(trip.id);

    // If this saved trip has a city with an ID, fetch fresh places asynchronously in the background
    const targetCityId = trip.city?.id ?? trip.preferences.cityId;
    if (targetCityId) {
      placesRepository
        .getPlaces(targetCityId)
        .then((remotePlaces) => {
          if (remotePlaces && remotePlaces.length > 0) {
            setPlaces(remotePlaces);
          }
        })
        .catch(() => {
          // Graceful offline fallback: uses the snapshot already loaded by loadTrip
        });
    }

    router.push('/(tabs)/itinerary');
  };

  const handleDuplicate = (trip: Trip) => {
    triggerHaptic('medium');
    duplicateTrip(trip.id);
  };

  const handleStartRename = (trip: Trip) => {
    triggerHaptic('selection');
    setEditingTrip(trip);
    setNewTitle(trip.title);
  };

  const handleSaveRename = () => {
    if (editingTrip && newTitle.trim()) {
      triggerHaptic('success');
      renameTrip(editingTrip.id, newTitle.trim());
      setEditingTrip(null);
      setNewTitle('');
    }
  };

  const handleConfirmDelete = () => {
    if (deletingTrip) {
      triggerHaptic('warning');
      deleteTrip(deletingTrip.id);
      setDeletingTrip(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      {savedTrips.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon="bookmark-outline"
            title="No Saved Trips Yet"
            description="Save your customized itineraries from the Summary screen to review, duplicate, or share them at any time."
            actionTitle="Start Planning"
            onActionPress={() => router.push('/(tabs)/discover')}
          />
        </View>
      ) : (
        <FlatList
          data={savedTrips}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => {
            const overview = getSavedTripOverview(item, allPlaces);
            const dateStr = new Date(overview.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <View
                style={[
                  styles.tripCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    shadowColor: colors.shadow,
                  },
                ]}
              >
                {/* Header Row */}
                <View style={styles.cardHeader}>
                  <View style={styles.headerLeft}>
                    <Text
                      style={[
                        Typography.title3,
                        styles.tripTitle,
                        { color: colors.textPrimary, fontFamily: FontFamily.bold },
                      ]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        Typography.caption,
                        styles.tripDate,
                        { color: colors.textMuted },
                      ]}
                    >
                      Saved on {dateStr}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.cityPill,
                      {
                        backgroundColor: colors.primarysoft,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons name="location" size={12} color={colors.primary} />
                    <Text
                      style={[
                        styles.cityPillText,
                        { color: colors.primary, fontFamily: FontFamily.semiBold },
                      ]}
                      numberOfLines={1}
                    >
                      {overview.cityLabel}
                    </Text>
                  </View>
                </View>

                {/* Metrics Badges Grid */}
                <View
                  style={[
                    styles.metricsGrid,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Duration</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                      {overview.days} {overview.days === 1 ? 'Day' : 'Days'}
                    </Text>
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />

                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Places</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                      {overview.placeCount} stops
                    </Text>
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />

                  <View style={styles.metricItem}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Cost</Text>
                    <Text
                      style={[
                        styles.metricValuePrimary,
                        { color: colors.primary, fontFamily: FontFamily.bold },
                      ]}
                    >
                      {formatINR(overview.totalCost)}
                    </Text>
                  </View>
                </View>

                {/* Actions Toolbar */}
                <View style={styles.actionsRow}>
                  <Pressable
                    style={[styles.actionBtnPrimary, { backgroundColor: colors.primary }]}
                    onPress={() => handleOpenTrip(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.title}`}
                  >
                    <Ionicons name="folder-open" size={16} color="#FFFFFF" />
                    <Text style={[styles.actionBtnPrimaryText, { fontFamily: FontFamily.semiBold }]}>Open</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionBtnSecondary, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                    onPress={() => handleDuplicate(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Duplicate ${item.title}`}
                  >
                    <Ionicons name="copy-outline" size={16} color={colors.textSecondary} />
                    <Text style={[styles.actionBtnSecondaryText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>Copy</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionBtnSecondary, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                    onPress={() => handleStartRename(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Rename ${item.title}`}
                  >
                    <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
                    <Text style={[styles.actionBtnSecondaryText, { color: colors.textSecondary, fontFamily: FontFamily.medium }]}>Rename</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionBtnDelete, { backgroundColor: colors.dangerLight, borderColor: colors.danger }]}
                    onPress={() => setDeletingTrip(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${item.title}`}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Rename Modal */}
      <Modal
        visible={editingTrip !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingTrip(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.lg,
              },
            ]}
          >
            <Text style={[Typography.title2, styles.modalTitle, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
              Rename Trip
            </Text>
            <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
              Enter a new title for this itinerary
            </Text>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Trip title"
              placeholderTextColor={colors.textMuted}
              autoFocus
              selectTextOnFocus
              accessibilityLabel="Trip title"
            />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setEditingTrip(null)}
                style={styles.modalBtnFlex}
              />
              <Button
                title="Save"
                variant="primary"
                onPress={handleSaveRename}
                disabled={!newTitle.trim()}
                style={styles.modalBtnFlex}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deletingTrip !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeletingTrip(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...Shadows.lg,
              },
            ]}
          >
            <View style={[styles.deleteIconCircle, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="alert-circle" size={32} color={colors.danger} />
            </View>
            <Text style={[Typography.title2, styles.modalTitle, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
              Delete Trip?
            </Text>
            <Text style={[Typography.body, styles.modalSub, { color: colors.textSecondary }]}>
              Are you sure you want to delete &ldquo;{deletingTrip?.title}&rdquo;?
              This action cannot be undone.
            </Text>

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setDeletingTrip(null)}
                style={styles.modalBtnFlex}
              />
              <Button
                title="Delete"
                variant="danger"
                onPress={handleConfirmDelete}
                style={styles.modalBtnFlex}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  tripCard: {
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    ...Shadows.sm,
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  headerLeft: {
    flex: 1,
  },
  tripTitle: {
    fontSize: 17,
  },
  tripDate: {
    marginTop: 2,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    maxWidth: 160,
  },
  cityPillText: {
    fontSize: 11,
  },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
  },
  metricValuePrimary: {
    fontSize: 14,
  },
  metricDivider: {
    width: 1,
    height: 24,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 4,
  },
  actionBtnPrimary: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: Radius.md,
  },
  actionBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  actionBtnSecondary: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  actionBtnSecondaryText: {
    fontSize: 12,
  },
  actionBtnDelete: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalTitle: {
    textAlign: 'center',
    marginBottom: 6,
  },
  modalSub: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  deleteIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  input: {
    width: '100%',
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 15,
    marginBottom: Spacing.lg,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  modalBtnFlex: {
    flex: 1,
  },
});
