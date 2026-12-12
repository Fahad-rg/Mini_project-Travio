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
            {/* Compact Profile Identity Header */}
            <View style={styles.profileHeader}>
              <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarInitial}>{initial}</Text>
              </View>

              <View style={styles.profileInfo}>
                <Text
                  style={[styles.displayNameText, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {displayName}
                </Text>
                <Text style={[styles.subIdentityText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {emailLabel} · {isGuest || !user ? 'Guest' : 'Account'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeBtn}
                onPress={dismissWithAnimation}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close profile menu"
              >
                <Ionicons name="close" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={[styles.hairline, { backgroundColor: colors.borderLight }]} />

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
                  size={15}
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
                    styles.feedbackText,
                    {
                      color:
                        feedback.type === 'success'
                          ? colors.success
                          : feedback.type === 'info'
                          ? colors.warning
                          : colors.danger,
                    },
                  ]}
                >
                  {feedback.message}
                </Text>
              </View>
            ) : null}

            {/* Menu Row 1: Change Name */}
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                triggerHaptic('selection');
                setFeedback(null);
                setNameInput(user?.fullName ?? 'Guest Traveler');
                setActiveSection((prev) => (prev === 'name' ? 'none' : 'name'));
              }}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel="Change name"
            >
              <Ionicons name="person-outline" size={17} color={colors.textPrimary} />
              <Text style={[styles.menuLabel, { color: colors.textPrimary }]}>
                Change Name
              </Text>
              <Ionicons
                name={activeSection === 'name' ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {activeSection === 'name' ? (
              <View style={[styles.inlineEditor, { backgroundColor: colors.surfaceAlt }]}>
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
                  placeholder="Enter display name"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                />
                <Button
                  title={submitting ? 'Saving...' : 'Save Name'}
                  variant="primary"
                  size="sm"
                  onPress={handleSaveName}
                  disabled={submitting}
                />
              </View>
            ) : null}

            <View style={[styles.hairline, { backgroundColor: colors.borderLight }]} />

            {/* Menu Row 2: Change Password */}
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                triggerHaptic('selection');
                setFeedback(null);
                setActiveSection((prev) => (prev === 'password' ? 'none' : 'password'));
              }}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel="Change password"
            >
              <Ionicons name="key-outline" size={17} color={colors.textPrimary} />
              <Text style={[styles.menuLabel, { color: colors.textPrimary }]}>
                Change Password
              </Text>
              {!SUPABASE_AUTH_ENABLED ? (
                <View style={[styles.lockTag, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name="lock-closed" size={10} color={colors.textMuted} />
                  <Text style={[styles.lockTagText, { color: colors.textMuted }]}>Locked</Text>
                </View>
              ) : null}
              <Ionicons
                name={activeSection === 'password' ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {activeSection === 'password' ? (
              <View style={[styles.inlineEditor, { backgroundColor: colors.surfaceAlt }]}>
                {!SUPABASE_AUTH_ENABLED ? (
                  <Text style={[styles.lockedHintText, { color: colors.textSecondary }]}>
                    Password updates unlock once Supabase Auth is enabled.
                  </Text>
                ) : null}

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
                    placeholder="New password (6+ chars)"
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
                      size={16}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>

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
                  placeholder="Confirm new password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPasswords}
                  autoCapitalize="none"
                />

                <Button
                  title={submitting ? 'Updating...' : 'Update Password'}
                  variant={SUPABASE_AUTH_ENABLED ? 'primary' : 'outline'}
                  size="sm"
                  onPress={handleSavePassword}
                  disabled={submitting}
                />
              </View>
            ) : null}

            <View style={[styles.hairline, { backgroundColor: colors.borderLight }]} />

            {/* Menu Row 3: Log Out */}
            <TouchableOpacity
              style={styles.logoutRow}
              onPress={handleLogout}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Ionicons name="log-out-outline" size={17} color={colors.danger} />
              <Text style={[styles.logoutLabel, { color: colors.danger }]}>Log Out</Text>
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
    width: 268,
    maxWidth: '88%',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 4,
    maxHeight: '78%',
  },
  arrowCaret: {
    position: 'absolute',
    top: -6,
    right: 13,
    width: 11,
    height: 11,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
  sheetScrollContent: {
    paddingBottom: 2,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
    fontFamily: FontFamily.extraBold,
    color: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  displayNameText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
  },
  subIdentityText: {
    fontSize: 11.5,
    fontFamily: FontFamily.regular,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuLabel: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: FontFamily.semiBold,
  },
  lockTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  lockTagText: {
    fontSize: 10,
    fontFamily: FontFamily.semiBold,
  },
  inlineEditor: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  textInput: {
    height: 38,
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13,
    fontFamily: FontFamily.medium,
  },
  passwordWrap: {
    height: 38,
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: FontFamily.medium,
  },
  lockedHintText: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    lineHeight: 15,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  logoutLabel: {
    fontSize: 13.5,
    fontFamily: FontFamily.bold,
  },
});
