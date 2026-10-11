import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';
import { useCurrentPlaces } from '@/lib/hooks';
import { calculateTrip, getCurrencySymbol } from '@/lib/tripCalc';
import { useTripStore } from '@/store/tripStore';
import { Place, Trip } from '@/types';

export default function SavedTripsScreen() {
  const router = useRouter();

  const savedTrips = useTripStore((state) => state.savedTrips);
  const loadTrip = useTripStore((state) => state.loadTrip);
  const deleteTrip = useTripStore((state) => state.deleteTrip);
  const renameTrip = useTripStore((state) => state.renameTrip);
  const duplicateTrip = useTripStore((state) => state.duplicateTrip);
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

  const handleOpenTrip = (trip: Trip) => {
    triggerHaptic('success');
    loadTrip(trip.id);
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
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {savedTrips.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="bookmark-outline" size={40} color={Colors.light.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Saved Trips Yet</Text>
            <Text style={styles.emptyDesc}>
              Save your customized itineraries from the Summary screen to review,
              duplicate, or share them at any time.
            </Text>
            <Pressable
              style={styles.emptyButton}
              onPress={() => router.push('/(tabs)/discover')}
              accessibilityRole="button"
            >
              <Ionicons name="compass" size={18} color="#FFFFFF" />
              <Text style={styles.emptyButtonText}>Start Planning</Text>
            </Pressable>
          </View>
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
              colors={[Colors.light.primary]}
              tintColor={Colors.light.primary}
            />
          }
          renderItem={({ item }) => {
            const summary = calculateTrip(allPlaces, item.stops, item.preferences);
            const dateStr = new Date(item.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <View style={styles.tripCard}>
                {/* Header Row */}
                <View style={styles.cardHeader}>
                  <View style={styles.headerLeft}>
                    <Text style={styles.tripTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.tripDate}>Saved on {dateStr}</Text>
                  </View>
                  <View style={styles.cityPill}>
                    <Ionicons name="location" size={12} color={Colors.light.primary} />
                    <Text style={styles.cityPillText}>{item.preferences.city}</Text>
                  </View>
                </View>

                {/* Metrics Badges Grid */}
                <View style={styles.metricsGrid}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Duration</Text>
                    <Text style={styles.metricValue}>
                      {item.preferences.days} {item.preferences.days === 1 ? 'Day' : 'Days'}
                    </Text>
                  </View>
                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Places</Text>
                    <Text style={styles.metricValue}>{item.stops.length} stops</Text>
                  </View>
                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Total Cost</Text>
                    <Text style={styles.metricValuePrimary}>
                      {getCurrencySymbol(item.preferences.currency)}{summary.totalCost}
                    </Text>
                  </View>
                </View>

                {/* Actions Toolbar */}
                <View style={styles.actionsRow}>
                  <Pressable
                    style={styles.actionBtnPrimary}
                    onPress={() => handleOpenTrip(item)}
                    accessibilityRole="button"
                  >
                    <Ionicons name="folder-open" size={16} color="#FFFFFF" />
                    <Text style={styles.actionBtnPrimaryText}>Open</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtnSecondary}
                    onPress={() => handleDuplicate(item)}
                    accessibilityRole="button"
                  >
                    <Ionicons name="copy-outline" size={16} color={Colors.light.textSecondary} />
                    <Text style={styles.actionBtnSecondaryText}>Copy</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtnSecondary}
                    onPress={() => handleStartRename(item)}
                    accessibilityRole="button"
                  >
                    <Ionicons name="create-outline" size={16} color={Colors.light.textSecondary} />
                    <Text style={styles.actionBtnSecondaryText}>Rename</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtnDelete}
                    onPress={() => setDeletingTrip(item)}
                    accessibilityRole="button"
                  >
                    <Ionicons name="trash-outline" size={16} color={Colors.light.danger} />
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
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rename Trip</Text>
            <Text style={styles.modalSub}>Enter a new title for this itinerary</Text>

            <TextInput
              style={styles.input}
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Trip title"
              placeholderTextColor={Colors.light.textMuted}
              autoFocus
              selectTextOnFocus
            />

            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setEditingTrip(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalSaveBtn}
                onPress={handleSaveRename}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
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
          <View style={styles.modalCard}>
            <View style={styles.deleteIconCircle}>
              <Ionicons name="alert-circle" size={32} color={Colors.light.danger} />
            </View>
            <Text style={styles.modalTitle}>Delete Trip?</Text>
            <Text style={styles.modalSub}>
              Are you sure you want to delete &ldquo;{deletingTrip?.title}&rdquo;?
              This action cannot be undone.
            </Text>

            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setDeletingTrip(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalDeleteBtn}
                onPress={handleConfirmDelete}
              >
                <Text style={styles.modalDeleteText}>Delete</Text>
              </Pressable>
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
    backgroundColor: Colors.light.background,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  tripCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  tripTitle: {
    ...Typography.title3,
    color: Colors.light.text,
  },
  tripDate: {
    ...Typography.caption,
    color: Colors.light.textMuted,
    marginTop: 2,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.light.primarySubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.light.primaryLight,
  },
  cityPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  metricsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.backgroundAlt,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.light.border,
  },
  metricLabel: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
  metricValue: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.light.text,
    marginTop: 2,
  },
  metricValuePrimary: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.light.primary,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.light.borderLight,
  },
  actionBtnPrimary: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.light.primary,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    minHeight: 40,
  },
  actionBtnPrimaryText: {
    ...Typography.bodyBold,
    color: Colors.light.textInverse,
    fontSize: 13,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.light.backgroundAlt,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    minHeight: 40,
  },
  actionBtnSecondaryText: {
    ...Typography.bodyMedium,
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  actionBtnDelete: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.dangerLight,
    borderRadius: Radius.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    gap: Spacing.md,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...Typography.title2,
    color: Colors.light.text,
  },
  emptyDesc: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.xs,
    minHeight: 44,
  },
  emptyButtonText: {
    ...Typography.bodyBold,
    color: Colors.light.textInverse,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    gap: Spacing.md,
    alignItems: 'center',
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  modalTitle: {
    ...Typography.title2,
    color: Colors.light.text,
    textAlign: 'center',
  },
  modalSub: {
    ...Typography.body,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    fontSize: 13,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.backgroundAlt,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
    marginTop: Spacing.sm,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  modalCancelText: {
    ...Typography.bodyBold,
    color: Colors.light.textSecondary,
  },
  modalSaveBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
  },
  modalSaveText: {
    ...Typography.bodyBold,
    color: Colors.light.textInverse,
  },
  deleteIconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDeleteBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.danger,
  },
  modalDeleteText: {
    ...Typography.bodyBold,
    color: Colors.light.textInverse,
  },
});
