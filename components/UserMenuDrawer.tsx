import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { SUPABASE_AUTH_ENABLED } from '@/constants/config';
import {
  FontFamily,
  Radius,
  Shadows,
  Spacing,
  Typography,
  useThemeColors,
} from '@/constants/theme';
import { signOutSupabase, updatePassword, updateProfileName } from '@/lib/auth';
import { triggerHaptic } from '@/lib/haptics';
import { useAuthStore } from '@/store/authStore';

interface UserMenuDrawerProps {
  visible: boolean;
  onClose: () => void;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function UserMenuDrawer({ visible, onClose }: UserMenuDrawerProps) {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const updateDisplayName = useAuthStore((state) => state.updateDisplayName);
  const signOut = useAuthStore((state) => state.signOut);

  const [activeSection, setActiveSection] = useState<'none' | 'name' | 'password'>('none');
  const [nameInput, setNameInput] = useState(user?.fullName ?? 'Guest Traveler');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [slideAnim] = useState(() => new Animated.Value(-16));
  const [scaleAnim] = useState(() => new Animated.Value(0.94));
  const [backdropAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    slideAnim.setValue(-16);
    scaleAnim.setValue(0.94);
    backdropAnim.setValue(0);
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 120,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 120,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [visible, slideAnim, scaleAnim, backdropAnim]);

  const dismissWithAnimation = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -14,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 140,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 140,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      setActiveSection('none');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback(null);
      onClose();
    });
  };

  const handleSaveName = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFeedback(null);
    triggerHaptic('selection');
    try {
      const res = await updateProfileName(nameInput, user);
      if (res.ok && res.user?.fullName) {
        updateDisplayName(res.user.fullName);
        triggerHaptic('success');
        setFeedback({ type: 'success', message: `Name updated to "${res.user.fullName}".` });
        setActiveSection('none');
      } else {
        triggerHaptic('warning');
        setFeedback({
          type: 'error',
          message: res.error ?? 'Could not update name.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavePassword = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFeedback(null);
    triggerHaptic('selection');
    try {
      const res = await updatePassword(newPassword, confirmPassword, user);
      if (res.ok) {
        triggerHaptic('success');
        setNewPassword('');
        setConfirmPassword('');
        setActiveSection('none');
        setFeedback({ type: 'success', message: 'Password updated successfully.' });
      } else {
        triggerHaptic('warning');
        setFeedback({
          type: res.locked ? 'info' : 'error',
          message: res.error ?? 'Could not update password.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    triggerHaptic('medium');
    await signOutSupabase();
    signOut();
    onClose();
    router.replace('/auth');
  };

  const displayName = user?.fullName?.trim() || 'Guest Traveler';
  const emailLabel = user?.email || 'guest@travio.app';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={dismissWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropAnim },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={dismissWithAnimation} />
        </Animated.View>

        <Animated.View
          style={[
            styles.dropdownCard,
            {
              top: insets.top + 54,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: backdropAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
              ...Shadows.lg,
            },
          ]}
        >
          <View
            style={[
              styles.arrowCaret,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                borderLeftColor: colors.border,
              },
            ]}
          />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetScrollContent}
          >
            {/* Profile Header */}
            <View style={styles.profileHeader}>
              <View style={[styles.avatarCircle, { backgroundColor: colors.primarysoft }]}>
                <Text style={[styles.avatarInitial, { color: colors.primary }]}>
                  {initial}
                </Text>
              </View>

              <View style={styles.profileInfo}>
                <View style={styles.nameBadgeRow}>
                  <Text
                    style={[Typography.title3, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}
                    numberOfLines={1}
                  >
                    {displayName}
                  </Text>
                  <View
                    style={[
                      styles.rolePill,
                      { backgroundColor: isGuest ? colors.surfaceAlt : colors.successLight },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rolePillText,
                        { color: isGuest ? colors.textSecondary : colors.success },
                      ]}
                    >
                      {isGuest || !user ? 'Guest' : 'Account'}
                    </Text>
                  </View>
                </View>
                <Text style={[Typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                  {emailLabel}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={dismissWithAnimation}
                accessibilityRole="button"
                accessibilityLabel="Close profile menu"
              >
                <Ionicons name="close" size={18} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {feedback ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor:
                      feedback.type === 'success'
                        ? colors.successLight
                        : feedback.type === 'info'
                        ? colors.warningLight
                        : colors.dangerLight,
                  },
                ]}
              >
                <Ionicons
                  name={
                    feedback.type === 'success'
                      ? 'checkmark-circle'
                      : feedback.type === 'info'
                      ? 'lock-closed'
                      : 'alert-circle'
                  }
                  size={16}
                  color={
                    feedback.type === 'success'
                      ? colors.success
                      : feedback.type === 'info'
                      ? colors.warning
                      : colors.danger
                  }
                />
                <Text
                  style={[
                    Typography.caption,
                    {
                      flex: 1,
                      color:
                        feedback.type === 'success'
                          ? colors.success
                          : feedback.type === 'info'
                          ? colors.warning
                          : colors.danger,
                      fontFamily: FontFamily.semiBold,
                    },
                  ]}
                >
                  {feedback.message}
                </Text>
              </View>
            ) : null}

            {/* Action 1: Change Name */}
            <TouchableOpacity
              style={[
                styles.menuRow,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
              onPress={() => {
                triggerHaptic('selection');
                setFeedback(null);
                setNameInput(user?.fullName ?? 'Guest Traveler');
                setActiveSection((prev) => (prev === 'name' ? 'none' : 'name'));
              }}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Change name"
            >
              <View style={[styles.menuIconWrap, { backgroundColor: colors.primarysoft }]}>
                <Ionicons name="person-outline" size={16} color={colors.primary} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[Typography.bodyMedium, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                  Change Name
                </Text>
                <Text style={[Typography.tiny, { color: colors.textSecondary }]}>
                  Update your traveler display name
                </Text>
              </View>
              <Ionicons
                name={activeSection === 'name' ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {activeSection === 'name' ? (
              <View
                style={[
                  styles.formCard,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Full Name
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={nameInput}
                  onChangeText={setNameInput}
                  placeholder="Enter your name"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                />
                <Button
                  title={submitting ? 'Saving...' : 'Save Name'}
                  variant="primary"
                  onPress={handleSaveName}
                  disabled={submitting}
                />
              </View>
            ) : null}

            {/* Action 2: Change Password */}
            <TouchableOpacity
              style={[
                styles.menuRow,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
              onPress={() => {
                triggerHaptic('selection');
                setFeedback(null);
                setActiveSection((prev) => (prev === 'password' ? 'none' : 'password'));
              }}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Change password"
            >
              <View style={[styles.menuIconWrap, { backgroundColor: colors.infoLight }]}>
                <Ionicons name="key-outline" size={16} color={colors.info} />
              </View>
              <View style={styles.menuRowText}>
                <Text style={[Typography.bodyMedium, { color: colors.textPrimary, fontFamily: FontFamily.bold }]}>
                  Change Password
                </Text>
                <Text style={[Typography.tiny, { color: colors.textSecondary }]}>
                  {SUPABASE_AUTH_ENABLED
                    ? 'Set a new account password'
                    : 'Locked until Supabase Auth is enabled'}
                </Text>
              </View>
              <Ionicons
                name={activeSection === 'password' ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {activeSection === 'password' ? (
              <View
                style={[
                  styles.formCard,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                {!SUPABASE_AUTH_ENABLED ? (
                  <View style={[styles.lockedNote, { backgroundColor: colors.warningLight }]}>
                    <Ionicons name="lock-closed-outline" size={14} color={colors.warning} />
                    <Text style={[Typography.tiny, { color: colors.warning, flex: 1 }]}>
                      Supabase Cloud Auth is currently paused to save credits. Password updates unlock automatically when enabled.
                    </Text>
                  </View>
                ) : null}

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  New Password
                </Text>
                <View
                  style={[
                    styles.passwordWrap,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    style={[styles.passwordInput, { color: colors.textPrimary }]}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showPasswords}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPasswords((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={showPasswords ? 'eye-off-outline' : 'eye-outline'}
                      size={17}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Confirm Password
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPasswords}
                  autoCapitalize="none"
                />

                <Button
                  title={submitting ? 'Updating...' : 'Update Password'}
                  variant={SUPABASE_AUTH_ENABLED ? 'primary' : 'outline'}
                  onPress={handleSavePassword}
                  disabled={submitting}
                />
              </View>
            ) : null}

            {/* Action 3: Logout */}
            <TouchableOpacity
              style={[
                styles.logoutBtn,
                { backgroundColor: colors.dangerLight, borderColor: colors.danger + '33' },
              ]}
              onPress={handleLogout}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Ionicons name="log-out-outline" size={18} color={colors.danger} />
              <Text style={[styles.logoutText, { color: colors.danger }]}>Log Out</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.22)',
  },
  dropdownCard: {
    position: 'absolute',
    right: Spacing.sm,
    width: 300,
    maxWidth: '92%',
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    maxHeight: '78%',
  },
  arrowCaret: {
    position: 'absolute',
    top: -6,
    right: 12,
    width: 11,
    height: 11,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
  sheetScrollContent: {
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 18,
    fontFamily: FontFamily.extraBold,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rolePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  rolePillText: {
    fontSize: 10,
    fontFamily: FontFamily.bold,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  menuIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowText: {
    flex: 1,
    gap: 1,
  },
  formCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.xs + 2,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
  },
  textInput: {
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    fontFamily: FontFamily.medium,
  },
  passwordWrap: {
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: FontFamily.medium,
  },
  lockedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: Spacing.xs,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
  },
});
