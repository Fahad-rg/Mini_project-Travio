import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { TravioEmblem } from '@/components/TravioLogo';
import { FontFamily, Radius, Shadows, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { triggerHaptic } from '@/lib/haptics';

type FeatureKey = 'explore' | 'budget' | 'route' | 'offline';

interface FeatureSlide {
  key: FeatureKey;
  tabLabel: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  eyebrow: string;
  title: string;
  description: string;
  statLabel: string;
}

const SLIDE_DURATION_MS = 3800;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const FEATURE_SLIDES: readonly FeatureSlide[] = [
  {
    key: 'explore',
    tabLabel: 'Explore',
    icon: 'compass-outline',
    eyebrow: '8 CURATED CITIES',
    title: 'Discover Iconic & Hidden Spots',
    description:
      'Browse 190+ Karnataka attractions & verified local food joints with real hours and holidays.',
    statLabel: '190+ curated places',
  },
  {
    key: 'budget',
    tabLabel: 'Budget',
    icon: 'wallet-outline',
    eyebrow: 'LIVE COST ENGINE',
    title: 'Real-Time Budget & Time Math',
    description:
      'Tickets, transit fare, food, and travel minutes recalculate live—you stay in full control.',
    statLabel: 'Zero hidden fees',
  },
  {
    key: 'route',
    tabLabel: 'Routes',
    icon: 'trail-sign-outline',
    eyebrow: 'SMART ITINERARY',
    title: 'Drag, Optimize & Avoid Closures',
    description:
      'Reorder stops across days, arrange nearest routes, and get instant holiday alerts.',
    statLabel: 'Nearest-stop routing',
  },
  {
    key: 'offline',
    tabLabel: 'Offline',
    icon: 'shield-checkmark-outline',
    eyebrow: 'ALWAYS AVAILABLE',
    title: 'Offline-Ready Trip Companion',
    description:
      'Save trips locally without cloud lock-in and review clean visual summaries anywhere.',
    statLabel: 'Works without internet',
  },
];

/**
 * Animated interactive showcase tabs placed above the auth card to preview Travio's core workflow.
 */
export function AuthShowcase() {
  const colors = useThemeColors();
  const isDark = useColorScheme() === 'dark';

  const [activeIndex, setActiveIndex] = useState(0);
  const [trackWidth, setTrackWidth] = useState(320);

  const [contentOpacity] = useState(() => new Animated.Value(1));
  const [contentSlideY] = useState(() => new Animated.Value(0));
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [progressAnim] = useState(() => new Animated.Value(0));

  // Continuous ambient float and pulse loops for the mini visual stage
  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    floatLoop.start();
    pulseLoop.start();

    return () => {
      floatLoop.stop();
      pulseLoop.stop();
    };
  }, [floatAnim, pulseAnim]);

  // Slide entrance + progress bar + auto-advance every SLIDE_DURATION_MS
  useEffect(() => {
    contentOpacity.setValue(0.15);
    contentSlideY.setValue(8);
    progressAnim.setValue(0);

    const enterAnim = Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(contentSlideY, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: SLIDE_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    enterAnim.start();

    const advanceTimer = setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % FEATURE_SLIDES.length);
    }, SLIDE_DURATION_MS);

    return () => {
      enterAnim.stop();
      clearTimeout(advanceTimer);
    };
  }, [activeIndex, contentOpacity, contentSlideY, progressAnim]);

  const handleSelectTab = (index: number) => {
    if (index === activeIndex) return;
    triggerHaptic('selection');
    setActiveIndex(index);
  };

  const activeSlide = FEATURE_SLIDES[activeIndex];

  const floatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -4],
  });

  const secondaryFloatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-2, 4],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.55],
  });

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.55, 0.4, 0],
  });

  const gradientColors: [string, string] = isDark
    ? ['#0F2928', '#131B2E']
    : ['#ECFDF5', '#F0FDFA'];

  const renderStageVisual = (key: FeatureKey) => {
    switch (key) {
      case 'explore':
        return (
          <View style={styles.stageGraphic}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  borderColor: colors.primary,
                  opacity: pulseOpacity,
                  transform: [{ scale: pulseScale }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.miniBadgeCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ translateY: floatY }],
                },
              ]}
            >
              <Ionicons name="location" size={14} color={colors.primary} />
              <Text style={[styles.miniBadgeText, { color: colors.textPrimary }]}>
                Mysuru
              </Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.miniFloatingChip,
                {
                  backgroundColor: colors.accentLight,
                  borderColor: isDark ? colors.accentDark : '#FDE68A',
                  transform: [{ translateY: secondaryFloatY }],
                },
              ]}
            >
              <Ionicons name="star" size={10} color={colors.accentDark} />
              <Text style={[styles.miniChipLabel, { color: colors.accentDark }]}>
                4.8 Top
              </Text>
            </Animated.View>
          </View>
        );

      case 'budget':
        return (
          <View style={styles.stageGraphic}>
            <Animated.View
              style={[
                styles.miniBudgetCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ translateY: floatY }],
                },
              ]}
            >
              <Text style={[styles.miniBudgetLabel, { color: colors.textMuted }]}>
                SPENT
              </Text>
              <Text style={[styles.miniBudgetValue, { color: colors.primary }]}>
                ₹2,450
              </Text>
              <View style={[styles.miniBarTrack, { backgroundColor: colors.surfaceAlt }]}>
                <View style={[styles.miniBarFill, { backgroundColor: colors.primary }]} />
              </View>
            </Animated.View>
            <Animated.View
              style={[
                styles.miniFloatingChip,
                {
                  backgroundColor: colors.successLight,
                  borderColor: isDark ? colors.success : '#BBF7D0',
                  transform: [{ translateY: secondaryFloatY }],
                },
              ]}
            >
              <Text style={[styles.miniChipLabel, { color: colors.success }]}>
                ₹550 left
              </Text>
            </Animated.View>
          </View>
        );

      case 'route':
        return (
          <View style={styles.stageGraphic}>
            <Svg width={86} height={64} viewBox="0 0 86 64">
              <Path
                d="M 14 48 C 28 16, 54 48, 72 18"
                fill="none"
                stroke={colors.primary}
                strokeWidth="2.4"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
              <Circle cx="14" cy="48" r="4.5" fill={colors.accent} />
              <Circle cx="72" cy="18" r="4.5" fill={colors.primary} />
            </Svg>
            <Animated.View
              style={[
                styles.gliderFloatWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ translateY: floatY }],
                },
              ]}
            >
              <TravioEmblem size={20} tone="light" />
            </Animated.View>
          </View>
        );

      case 'offline':
        return (
          <View style={styles.stageGraphic}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  borderColor: colors.success,
                  opacity: pulseOpacity,
                  transform: [{ scale: pulseScale }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.offlineShieldBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ translateY: floatY }],
                },
              ]}
            >
              <Ionicons name="shield-checkmark" size={24} color={colors.success} />
            </Animated.View>
            <Animated.View
              style={[
                styles.miniFloatingChip,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryLight,
                  transform: [{ translateY: secondaryFloatY }],
                },
              ]}
            >
              <Text style={[styles.miniChipLabel, { color: colors.primary }]}>
                No Wi-Fi needed
              </Text>
            </Animated.View>
          </View>
        );
    }
  };

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.container,
        { borderColor: isDark ? '#1E3A38' : '#CCFBF1' },
        Shadows.sm,
      ]}
    >
      {/* Top interactive feature tabs */}
      <View
        style={[
          styles.tabRow,
          {
            backgroundColor: isDark
              ? 'rgba(15, 23, 42, 0.55)'
              : 'rgba(255, 255, 255, 0.72)',
            borderColor: isDark
              ? 'rgba(45, 212, 191, 0.16)'
              : 'rgba(13, 122, 114, 0.12)',
          },
        ]}
      >
        {FEATURE_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <TouchableOpacity
              key={slide.key}
              onPress={() => handleSelectTab(idx)}
              activeOpacity={0.85}
              style={[
                styles.tabPill,
                isActive
                  ? {
                      backgroundColor: colors.surface,
                      borderColor: colors.primaryLight,
                    }
                  : null,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${slide.tabLabel} feature preview`}
            >
              <Ionicons
                name={slide.icon}
                size={12}
                color={isActive ? colors.primary : colors.textSecondary}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.tabPillLabel,
                  {
                    color: isActive ? colors.primary : colors.textSecondary,
                    fontFamily: isActive ? FontFamily.bold : FontFamily.medium,
                  },
                ]}
              >
                {slide.tabLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Animated Slide Content + Visual Stage */}
      <Animated.View
        style={[
          styles.slideBody,
          {
            opacity: contentOpacity,
            transform: [{ translateY: contentSlideY }],
          },
        ]}
      >
        <View style={styles.copyColumn}>
          <View style={styles.eyebrowRow}>
            <View style={[styles.eyebrowDot, { backgroundColor: colors.accent }]} />
            <Text style={[styles.eyebrowText, { color: colors.primary }]}>
              {activeSlide.eyebrow}
            </Text>
          </View>
          <Text
            style={[styles.slideTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {activeSlide.title}
          </Text>
          <Text
            style={[styles.slideDesc, { color: colors.textSecondary }]}
            numberOfLines={2}
          >
            {activeSlide.description}
          </Text>
          <View style={styles.statBadgeRow}>
            <View
              style={[
                styles.statBadge,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="checkmark-circle" size={12} color={colors.success} />
              <Text style={[styles.statText, { color: colors.textPrimary }]}>
                {activeSlide.statLabel}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.visualColumn}>{renderStageVisual(activeSlide.key)}</View>
      </Animated.View>

      {/* Smooth Slide Auto-Progress Indicator */}
      <View
        onLayout={(e) => {
          const width = Math.round(e.nativeEvent.layout.width);
          if (width > 0 && width !== trackWidth) {
            setTrackWidth(width);
          }
        }}
        style={[
          styles.progressTrack,
          {
            backgroundColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(13, 122, 114, 0.12)',
          },
        ]}
      >
        <Animated.View
          style={[
            styles.progressBarFill,
            {
              backgroundColor: colors.primary,
              transform: [
                {
                  translateX: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-trackWidth, 0],
                  }),
                },
              ],
            },
          ]}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.sm + 4,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    borderWidth: 1,
    padding: 3,
    gap: 3,
    marginBottom: Spacing.sm + 2,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabPillLabel: {
    fontSize: 11,
  },
  slideBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 84,
  },
  copyColumn: {
    flex: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  slideTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 14.5,
    lineHeight: 19,
  },
  slideDesc: {
    ...Typography.tiny,
    fontFamily: FontFamily.medium,
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  statBadgeRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statText: {
    fontFamily: FontFamily.bold,
    fontSize: 10.5,
  },
  visualColumn: {
    width: 92,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageGraphic: {
    width: 90,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  miniBadgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  miniBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
  },
  miniFloatingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    marginTop: 6,
  },
  miniChipLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 9.5,
  },
  miniBudgetCard: {
    width: 78,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  miniBudgetLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 8.5,
    letterSpacing: 0.5,
  },
  miniBudgetValue: {
    fontFamily: FontFamily.extraBold,
    fontSize: 13,
    marginVertical: 1,
  },
  miniBarTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 2,
  },
  miniBarFill: {
    width: '78%',
    height: '100%',
    borderRadius: 2,
  },
  gliderFloatWrap: {
    position: 'absolute',
    top: 14,
    left: 29,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  offlineShieldBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    marginTop: Spacing.sm + 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
  },
});
