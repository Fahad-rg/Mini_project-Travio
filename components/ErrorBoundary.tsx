import { Ionicons } from '@expo/vector-icons';
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Appearance, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, FontFamily, Radius, Shadows, Spacing, Typography } from '@/constants/theme';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
  }

  handleReset = (): void => {
    const msg = this.state.error?.message?.toLowerCase() ?? '';
    if (
      Platform.OS === 'web' &&
      (msg.includes('fetch') || msg.includes('loading chunk')) &&
      typeof window !== 'undefined'
    ) {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      const palette = Appearance.getColorScheme() === 'dark' ? Colors.dark : Colors.light;

      return (
        <View style={[styles.container, { backgroundColor: palette.background }]}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
              Shadows.md,
            ]}
          >
            <View style={[styles.iconCircle, { backgroundColor: palette.dangerLight }]}>
              <Ionicons name="warning-outline" size={32} color={palette.danger} />
            </View>
            <Text style={[styles.title, { color: palette.textPrimary }]}>Something went wrong</Text>
            <Text style={[styles.message, { color: palette.textSecondary }]}>
              An unexpected error occurred on this screen. Your saved trips and current plan remain safe.
            </Text>

            {this.state.error?.message ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.errorText, { color: palette.danger }]} numberOfLines={3}>
                  {this.state.error.message}
                </Text>
              </View>
            ) : null}

            <Pressable
              style={[styles.retryBtn, { backgroundColor: palette.primary }]}
              onPress={this.handleReset}
              accessibilityRole="button"
              accessibilityLabel="Try Again"
            >
              <Ionicons name="refresh" size={18} color="#FFFFFF" />
              <Text style={styles.retryBtnText}>Try Again</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.card,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    gap: Spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Typography.title2,
    fontFamily: FontFamily.bold,
    textAlign: 'center',
  },
  message: {
    ...Typography.body,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorBox: {
    width: '100%',
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorText: {
    ...Typography.caption,
    fontSize: 11,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    minHeight: 44,
    marginTop: Spacing.xs,
  },
  retryBtnText: {
    ...Typography.bodyBold,
    color: '#FFFFFF',
  },
});
