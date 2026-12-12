import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TravioEmblem } from '@/components/TravioLogo';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { SUPABASE_AUTH_ENABLED } from '@/constants/config';
import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';
import {
  resetSupabasePassword,
  signInWithSupabase,
  signUpWithSupabase,
} from '@/lib/auth';
import { triggerHaptic } from '@/lib/haptics';
import { useAuthStore } from '@/store/authStore';
import { useTripStore } from '@/store/tripStore';

type AuthMode = 'signin' | 'signup';

export default function AuthScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const setUser = useAuthStore((state) => state.setUser);
  const continueAsGuest = useAuthStore((state) => state.continueAsGuest);
  const hasConfiguredPreferences = useTripStore(
    (state) => state.hasConfiguredPreferences
  );

  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'locked' | 'error' | 'info';
    message: string;
  } | null>(null);

  const isLocked = !SUPABASE_AUTH_ENABLED;

  const navigateNext = () => {
    router.replace(hasConfiguredPreferences ? '/(tabs)/discover' : '/preferences');
  };

  const handleModeSwitch = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    triggerHaptic('selection');
    setMode(nextMode);
    setStatusNotice(null);
  };

  const handleAuthSubmit = async () => {
    if (submitting) return;
    triggerHaptic('selection');
    setSubmitting(true);
    setStatusNotice(null);

    try {
      const result =
        mode === 'signin'
          ? await signInWithSupabase(email, password)
          : await signUpWithSupabase(fullName, email, password);

      if (result.ok && result.user) {
        triggerHaptic('success');
        setUser(result.user);
        navigateNext();
        return;
      }

      triggerHaptic('warning');
      setStatusNotice({
        type: result.locked ? 'locked' : 'error',
        message:
          result.error ?? 'Unable to complete authentication right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    triggerHaptic('selection');
    const result = await resetSupabasePassword(email);
    if (result.ok) {
      setStatusNotice({
        type: 'info',
        message: 'Password reset email sent. Check your inbox.',
      });
    } else {
      setStatusNotice({
        type: result.locked ? 'locked' : 'error',
        message:
          result.error ?? 'Enter your email above to reset your password.',
      });
    }
  };

  const handleContinueAsGuest = () => {
    triggerHaptic('medium');
    continueAsGuest();
    navigateNext();
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ResponsiveContainer style={styles.innerContainer}>
            {/* Brand Header */}
            <View style={styles.brandHeader}>
              <LinearGradient
                colors={isDark ? ['#134E4A', '#064E3B'] : ['#0F968C', '#0A5C56']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoBadge}
              >
                <View style={styles.logoBadgeInner}>
                  <TravioEmblem size={42} tone="dark" />
                </View>
              </LinearGradient>

              <Text style={[styles.brandWordmark, { color: colors.textPrimary }]}>
                Travio<Text style={{ color: colors.accent }}>.</Text>
              </Text>
              <Text style={[styles.brandSubtitle, { color: colors.textSecondary }]}>
                Your places. Your budget. Your plan.
              </Text>
            </View>

            {/* Auth Card */}
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                Shadows.card,
              ]}
            >
              {/* Segmented Sign In / Create Account Switcher */}
              <View
                style={[
                  styles.segmentTrack,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    mode === 'signin'
                      ? { backgroundColor: colors.surface, ...Shadows.sm }
                      : null,
                  ]}
                  onPress={() => handleModeSwitch('signin')}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'signin' }}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color:
                          mode === 'signin' ? colors.primary : colors.textSecondary,
                        fontFamily:
                          mode === 'signin' ? FontFamily.bold : FontFamily.medium,
                      },
                    ]}
                  >
                    Sign In
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    mode === 'signup'
                      ? { backgroundColor: colors.surface, ...Shadows.sm }
                      : null,
                  ]}
                  onPress={() => handleModeSwitch('signup')}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'signup' }}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color:
                          mode === 'signup' ? colors.primary : colors.textSecondary,
                        fontFamily:
                          mode === 'signup' ? FontFamily.bold : FontFamily.medium,
                      },
                    ]}
                  >
                    Create Account
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Supabase Lock Status Pill */}
              {isLocked ? (
                <View
                  style={[
                    styles.lockBanner,
                    {
                      backgroundColor: colors.warningLight,
                      borderColor: colors.warning,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.lockIconBadge,
                      { backgroundColor: colors.surface },
                    ]}
                  >
                    <Ionicons name="lock-closed" size={14} color={colors.warning} />
                  </View>
                  <View style={styles.lockTextWrap}>
                    <Text
                      style={[
                        Typography.caption,
                        { color: colors.textPrimary, fontFamily: FontFamily.bold },
                      ]}
                    >
                      Supabase Cloud Login Locked
                    </Text>
                    <Text
                      style={[
                        Typography.tiny,
                        { color: colors.textSecondary, marginTop: 2, lineHeight: 16 },
                      ]}
                    >
                      Paused to conserve Supabase credits until enabled. Continue as Guest below for full trip planning.
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Full Name (Create Account only) */}
              {mode === 'signup' ? (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Full Name
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.surfaceAlt,
                        borderColor: colors.border,
                        opacity: isLocked ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={colors.textMuted}
                    />
                    <TextInput
                      style={[styles.inputText, { color: colors.textPrimary }]}
                      placeholder="e.g. Rohan Sharma"
                      placeholderTextColor={colors.textMuted}
                      value={fullName}
                      onChangeText={setFullName}
                      editable={!isLocked}
                      autoCapitalize="words"
                      accessibilityLabel="Full name"
                    />
                  </View>
                </View>
              ) : null}

              {/* Email */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  Email Address
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                      opacity: isLocked ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
                  <TextInput
                    style={[styles.inputText, { color: colors.textPrimary }]}
                    placeholder="you@example.com"
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    editable={!isLocked}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    accessibilityLabel="Email address"
                  />
                </View>
              </View>

              {/* Password */}
              <View style={styles.fieldGroup}>
                <View style={styles.passwordLabelRow}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Password
                  </Text>
                  {mode === 'signin' ? (
                    <TouchableOpacity
                      onPress={handleForgotPassword}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel="Forgot password"
                    >
                      <Text
                        style={[
                          Typography.tiny,
                          { color: colors.primary, fontFamily: FontFamily.bold },
                        ]}
                      >
                        Forgot password?
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                      opacity: isLocked ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="key-outline"
                    size={18}
                    color={colors.textMuted}
                  />
                  <TextInput
                    style={[styles.inputText, { color: colors.textPrimary }]}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor={colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    editable={!isLocked}
                    secureTextEntry={!showPassword}
                    accessibilityLabel="Password"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Inline Status / Locked Notice */}
              {statusNotice ? (
                <View
                  style={[
                    styles.statusAlert,
                    {
                      backgroundColor:
                        statusNotice.type === 'error'
                          ? colors.dangerLight
                          : statusNotice.type === 'locked'
                          ? colors.warningLight
                          : colors.primarysoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      statusNotice.type === 'error'
                        ? 'alert-circle-outline'
                        : statusNotice.type === 'locked'
                        ? 'lock-closed-outline'
                        : 'checkmark-circle-outline'
                    }
                    size={16}
                    color={
                      statusNotice.type === 'error'
                        ? colors.danger
                        : statusNotice.type === 'locked'
                        ? colors.warning
                        : colors.primary
                    }
                  />
                  <Text
                    style={[
                      Typography.caption,
                      {
                        flex: 1,
                        color:
                          statusNotice.type === 'error'
                            ? colors.danger
                            : statusNotice.type === 'locked'
                            ? colors.textPrimary
                            : colors.primary,
                      },
                    ]}
                  >
                    {statusNotice.message}
                  </Text>
                </View>
              ) : null}

              {/* Primary Supabase Submit Button (shows locked state cleanly) */}
              <TouchableOpacity
                onPress={handleAuthSubmit}
                disabled={submitting}
                activeOpacity={0.85}
                style={[
                  styles.authSubmitBtn,
                  {
                    backgroundColor: isLocked
                      ? colors.surfaceAlt
                      : colors.primary,
                    borderColor: isLocked ? colors.border : colors.primary,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  mode === 'signin' ? 'Sign In with Supabase' : 'Create Account with Supabase'
                }
              >
                <Ionicons
                  name={isLocked ? 'lock-closed-outline' : 'log-in-outline'}
                  size={18}
                  color={isLocked ? colors.textSecondary : '#FFFFFF'}
                />
                <Text
                  style={[
                    styles.authSubmitText,
                    { color: isLocked ? colors.textSecondary : '#FFFFFF' },
                  ]}
                >
                  {isLocked
                    ? mode === 'signin'
                      ? 'Sign In (Locked)'
                      : 'Create Account (Locked)'
                    : submitting
                    ? 'Please wait...'
                    : mode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
                </Text>
              </TouchableOpacity>

              {/* Divider */}
              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>
                  OR
                </Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              {/* Primary Immediate Action: Continue as Guest */}
              <TouchableOpacity
                onPress={handleContinueAsGuest}
                activeOpacity={0.9}
                style={[styles.guestShadow, { shadowColor: colors.primary }]}
                accessibilityRole="button"
                accessibilityLabel="Continue as Guest"
              >
                <LinearGradient
                  colors={
                    isDark ? ['#2DD4BF', '#0D9488'] : ['#0F968C', '#0A5C56']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.guestBtnGradient}
                >
                  <Text style={styles.guestBtnText}>Continue as Guest</Text>
                  <View style={styles.guestArrowCircle}>
                    <Ionicons
                      name="arrow-forward"
                      size={17}
                      color={isDark ? '#064E3B' : '#0A5C56'}
                    />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Footer Privacy & Offline Guarantee */}
            <View style={styles.footerRow}>
              <Ionicons
                name="shield-checkmark-outline"
                size={14}
                color={colors.textMuted}
              />
              <Text style={[styles.footerText, { color: colors.textMuted }]}>
                Offline-ready · No account required to plan &amp; export trips
              </Text>
            </View>
          </ResponsiveContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  logoBadge: {
    width: 74,
    height: 74,
    borderRadius: Radius.xl,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.35)',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 6,
  },
  logoBadgeInner: {
    width: '100%',
    height: '100%',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWordmark: {
    fontFamily: FontFamily.extraBold,
    fontWeight: '800',
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  brandSubtitle: {
    ...Typography.caption,
    fontFamily: FontFamily.medium,
    marginTop: 4,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  segmentTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    ...Typography.bodyMedium,
    fontSize: 13.5,
  },
  lockBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  lockIconBadge: {
    width: 26,
    height: 26,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  lockTextWrap: {
    flex: 1,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    ...Typography.caption,
    fontFamily: FontFamily.bold,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  inputText: {
    flex: 1,
    ...Typography.body,
    fontFamily: FontFamily.medium,
    height: '100%',
  },
  statusAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
  authSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  authSubmitText: {
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    ...Typography.tiny,
    fontFamily: FontFamily.bold,
    letterSpacing: 0.8,
  },
  guestShadow: {
    borderRadius: Radius.full,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 5,
  },
  guestBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    borderRadius: Radius.full,
    paddingLeft: Spacing.lg,
    paddingRight: 7,
  },
  guestBtnText: {
    ...Typography.bodyBold,
    fontFamily: FontFamily.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  guestArrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.lg,
  },
  footerText: {
    ...Typography.caption,
    fontFamily: FontFamily.medium,
  },
});
