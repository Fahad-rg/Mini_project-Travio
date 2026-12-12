import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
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
import { FontFamily, Radius, Shadows, Spacing, useThemeColors } from '@/constants/theme';
import { buildCubicBezierKeyframes, Point2D } from '@/lib/bezier';
import { triggerHaptic } from '@/lib/haptics';

type FeatureKey = 'discover' | 'budget' | 'routes' | 'offline';

interface FeatureTab {
  key: FeatureKey;
  tabLabel: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

const SLIDE_DURATION_MS = 3800;
const STAGE_W = 276;
const STAGE_H = 114;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const ROUTE_P0: Point2D = { x: 26, y: 74 };
const ROUTE_P1: Point2D = { x: 96, y: 18 };
const ROUTE_P2: Point2D = { x: 178, y: 94 };
const ROUTE_P3: Point2D = { x: 248, y: 34 };
const ROUTE_D = `M ${ROUTE_P0.x} ${ROUTE_P0.y} C ${ROUTE_P1.x} ${ROUTE_P1.y}, ${ROUTE_P2.x} ${ROUTE_P2.y}, ${ROUTE_P3.x} ${ROUTE_P3.y}`;

const FEATURE_TABS: readonly FeatureTab[] = [
  { key: 'discover', tabLabel: 'Discover', icon: 'compass-outline' },
  { key: 'budget', tabLabel: 'Budget', icon: 'wallet-outline' },
  { key: 'routes', tabLabel: 'Routes', icon: 'trail-sign-outline' },
  { key: 'offline', tabLabel: 'Offline', icon: 'shield-checkmark-outline' },
];

/**
 * Purely visual animated showcase tabs previewing Travio's core features above auth.
 */
export function AuthShowcase() {
  const colors = useThemeColors();
  const isDark = useColorScheme() === 'dark';

  const [activeIndex, setActiveIndex] = useState(0);
  const [trackWidth, setTrackWidth] = useState(320);

  const [stageOpacity] = useState(() => new Animated.Value(1));
  const [stageScale] = useState(() => new Animated.Value(1));
  const [progressAnim] = useState(() => new Animated.Value(0));

  // Continuous ambient motion drivers (0 -> 1 looping)
  const [bobAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [sceneLoopAnim] = useState(() => new Animated.Value(0));

  const flightKeyframes = useMemo(
    () =>
      buildCubicBezierKeyframes(
        ROUTE_P0,
        ROUTE_P1,
        ROUTE_P2,
        ROUTE_P3,
        14,
        { x: -12, y: -12 },
        0
      ),
    []
  );

  // Ambient float + pulse + 3.2s continuous scene cycle
  useEffect(() => {
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bobAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(bobAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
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

    const sceneLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sceneLoopAnim, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(400),
        Animated.timing(sceneLoopAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    bobLoop.start();
    pulseLoop.start();
    sceneLoop.start();

    return () => {
      bobLoop.stop();
      pulseLoop.stop();
      sceneLoop.stop();
    };
  }, [bobAnim, pulseAnim, sceneLoopAnim]);

  // Slide entrance + bottom progress indicator + auto-advance
  useEffect(() => {
    stageOpacity.setValue(0.15);
    stageScale.setValue(0.96);
    progressAnim.setValue(0);

    const enterAnim = Animated.parallel([
      Animated.timing(stageOpacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(stageScale, {
        toValue: 1,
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
      setActiveIndex((prev) => (prev + 1) % FEATURE_TABS.length);
    }, SLIDE_DURATION_MS);

    return () => {
      enterAnim.stop();
      clearTimeout(advanceTimer);
    };
  }, [activeIndex, progressAnim, stageOpacity, stageScale]);

  const handleSelectTab = (index: number) => {
    if (index === activeIndex) return;
    triggerHaptic('selection');
    setActiveIndex(index);
  };

  const bobUpY = bobAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [4, -4],
  });

  const bobDownY = bobAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-4, 4],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 1.8],
  });

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.55, 0.38, 0],
  });

  const budgetFillX = sceneLoopAnim.interpolate({
    inputRange: [0, 0.75, 1],
    outputRange: [-224, -46, -46],
  });

  const chip1Y = sceneLoopAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [10, 0, 0],
  });
  const chip1Opacity = sceneLoopAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.2, 1, 1],
  });

  const chip2Y = sceneLoopAnim.interpolate({
    inputRange: [0, 0.15, 0.45, 1],
    outputRange: [10, 10, 0, 0],
  });
  const chip2Opacity = sceneLoopAnim.interpolate({
    inputRange: [0, 0.15, 0.45, 1],
    outputRange: [0.2, 0.2, 1, 1],
  });

  const chip3Y = sceneLoopAnim.interpolate({
    inputRange: [0, 0.3, 0.65, 1],
    outputRange: [10, 10, 0, 0],
  });
  const chip3Opacity = sceneLoopAnim.interpolate({
    inputRange: [0, 0.3, 0.65, 1],
    outputRange: [0.2, 0.2, 1, 1],
  });

  const planeX = sceneLoopAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.xOutput,
  });
  const planeY = sceneLoopAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.yOutput,
  });
  const planeRotate = sceneLoopAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.angleDegOutput,
  });

  const bar1Y = sceneLoopAnim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [44, 14, 14],
  });
  const bar2Y = sceneLoopAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [44, 6, 6],
  });
  const bar3Y = sceneLoopAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [44, 20, 20],
  });

  const gradientColors: [string, string] = isDark
    ? ['#0F2928', '#131B2E']
    : ['#ECFDF5', '#F0FDFA'];

  const renderAnimatedScene = (key: FeatureKey) => {
    switch (key) {
      case 'discover':
        return (
          <View style={styles.sceneCanvas}>
            {/* Subtle contour arcs */}
            <Svg width={STAGE_W} height={STAGE_H} style={StyleSheet.absoluteFill}>
              <Path
                d="M -10 88 Q 138 36 286 78"
                fill="none"
                stroke={isDark ? 'rgba(45, 212, 191, 0.14)' : 'rgba(13, 122, 114, 0.12)'}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <Path
                d="M 18 28 Q 145 70 272 22"
                fill="none"
                stroke={isDark ? 'rgba(251, 191, 36, 0.14)' : 'rgba(245, 158, 11, 0.14)'}
                strokeWidth="1.2"
              />
            </Svg>

            <View style={styles.cardsCluster}>
              {/* Left floating card */}
              <Animated.View
                style={[
                  styles.miniPlaceCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    transform: [{ translateY: bobDownY }, { rotate: '-3deg' }],
                  },
                ]}
              >
                <Ionicons name="business" size={14} color={colors.primary} />
                <Text style={[styles.miniCardTitle, { color: colors.textPrimary }]}>
                  Palace
                </Text>
                <View style={[styles.miniPillGreen, { backgroundColor: colors.successLight }]}>
                  <Text style={[styles.miniPillGreenText, { color: colors.success }]}>
                    ₹100
                  </Text>
                </View>
              </Animated.View>

              {/* Center featured card with ripple */}
              <View style={styles.centerCardWrap}>
                <Animated.View
                  style={[
                    styles.centerRipple,
                    {
                      borderColor: colors.primary,
                      opacity: pulseOpacity,
                      transform: [{ scale: pulseScale }],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.featuredPlaceCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.primary,
                      transform: [{ translateY: bobUpY }],
                    },
                  ]}
                >
                  <View style={styles.featuredTopRow}>
                    <Ionicons name="location" size={14} color={colors.primary} />
                    <Text style={[styles.featuredTitle, { color: colors.textPrimary }]}>
                      Hampi
                    </Text>
                  </View>
                  <View style={styles.featuredMetaRow}>
                    <View style={[styles.starChip, { backgroundColor: colors.accentLight }]}>
                      <Ionicons name="star" size={9} color={colors.accentDark} />
                      <Text style={[styles.starText, { color: colors.accentDark }]}>
                        4.8
                      </Text>
                    </View>
                    <View style={[styles.addedChip, { backgroundColor: colors.primary }]}>
                      <Ionicons name="checkmark" size={9} color="#FFFFFF" />
                      <Text style={styles.addedChipText}>Day 1</Text>
                    </View>
                  </View>
                </Animated.View>
              </View>

              {/* Right floating food card */}
              <Animated.View
                style={[
                  styles.miniPlaceCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    transform: [{ translateY: bobDownY }, { rotate: '3deg' }],
                  },
                ]}
              >
                <Ionicons name="restaurant" size={14} color={colors.accentDark} />
                <Text style={[styles.miniCardTitle, { color: colors.textPrimary }]}>
                  Food
                </Text>
                <View style={[styles.miniPillGreen, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.miniPillGreenText, { color: colors.accentDark }]}>
                    Pure Veg
                  </Text>
                </View>
              </Animated.View>
            </View>
          </View>
        );

      case 'budget':
        return (
          <View style={styles.sceneCanvas}>
            <View
              style={[
                styles.budgetMockCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.budgetMockHeader}>
                <View style={styles.budgetAmountRow}>
                  <Text style={[styles.budgetAmountBold, { color: colors.textPrimary }]}>
                    ₹2,450
                  </Text>
                  <Text style={[styles.budgetCapText, { color: colors.textMuted }]}>
                    {' '}
                    / ₹3,000
                  </Text>
                </View>
                <Animated.View
                  style={[
                    styles.budgetLeftBadge,
                    {
                      backgroundColor: colors.successLight,
                      transform: [{ translateY: bobUpY }],
                    },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={11} color={colors.success} />
                  <Text style={[styles.budgetLeftText, { color: colors.success }]}>
                    ₹550 left
                  </Text>
                </Animated.View>
              </View>

              <View
                style={[
                  styles.budgetTrack,
                  { backgroundColor: colors.surfaceAlt },
                ]}
              >
                <Animated.View
                  style={[
                    styles.budgetTrackFill,
                    {
                      backgroundColor: colors.primary,
                      transform: [{ translateX: budgetFillX }],
                    },
                  ]}
                />
              </View>

              <View style={styles.expenseChipsRow}>
                <Animated.View
                  style={[
                    styles.expenseChip,
                    {
                      backgroundColor: colors.surfaceAlt,
                      opacity: chip1Opacity,
                      transform: [{ translateY: chip1Y }],
                    },
                  ]}
                >
                  <Ionicons name="ticket-outline" size={11} color={colors.primary} />
                  <Text style={[styles.expenseChipText, { color: colors.textPrimary }]}>
                    ₹350
                  </Text>
                </Animated.View>

                <Animated.View
                  style={[
                    styles.expenseChip,
                    {
                      backgroundColor: colors.surfaceAlt,
                      opacity: chip2Opacity,
                      transform: [{ translateY: chip2Y }],
                    },
                  ]}
                >
                  <Ionicons name="car-outline" size={11} color={colors.info} />
                  <Text style={[styles.expenseChipText, { color: colors.textPrimary }]}>
                    ₹650
                  </Text>
                </Animated.View>

                <Animated.View
                  style={[
                    styles.expenseChip,
                    {
                      backgroundColor: colors.surfaceAlt,
                      opacity: chip3Opacity,
                      transform: [{ translateY: chip3Y }],
                    },
                  ]}
                >
                  <Ionicons name="cafe-outline" size={11} color={colors.accentDark} />
                  <Text style={[styles.expenseChipText, { color: colors.textPrimary }]}>
                    ₹1,450
                  </Text>
                </Animated.View>
              </View>
            </View>
          </View>
        );

      case 'routes':
        return (
          <View style={styles.sceneCanvas}>
            <Svg width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
              <Path
                d={ROUTE_D}
                fill="none"
                stroke={isDark ? 'rgba(45, 212, 191, 0.35)' : 'rgba(13, 122, 114, 0.28)'}
                strokeWidth="2.5"
                strokeDasharray="5 5"
                strokeLinecap="round"
              />
              {/* Start & End Pins */}
              <Circle cx={ROUTE_P0.x} cy={ROUTE_P0.y} r="5.5" fill={colors.accent} />
              <Circle cx={136} cy={56} r="4.5" fill={colors.info} />
              <Circle cx={ROUTE_P3.x} cy={ROUTE_P3.y} r="6" fill={colors.primary} />
            </Svg>

            {/* Pulse ring at destination */}
            <Animated.View
              style={[
                styles.routeDestPulse,
                {
                  left: ROUTE_P3.x - 16,
                  top: ROUTE_P3.y - 16,
                  borderColor: colors.primary,
                  opacity: pulseOpacity,
                  transform: [{ scale: pulseScale }],
                },
              ]}
            />

            {/* Floating time labels */}
            <View style={[styles.timeTag, { left: 10, top: 82, backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.timeTagText, { color: colors.textPrimary }]}>10:00 AM</Text>
            </View>
            <View style={[styles.timeTag, { left: 112, top: 68, backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.timeTagText, { color: colors.textPrimary }]}>1:30 PM</Text>
            </View>
            <View style={[styles.timeTag, { right: 8, top: 6, backgroundColor: colors.primarySoft, borderColor: colors.primaryLight }]}>
              <Text style={[styles.timeTagText, { color: colors.primary }]}>Optimized ✓</Text>
            </View>

            {/* Flying origami glider along Bezier curve */}
            <Animated.View
              style={[
                styles.flyingGlider,
                {
                  transform: [
                    { translateX: planeX },
                    { translateY: planeY },
                    { rotate: planeRotate },
                  ],
                },
              ]}
            >
              <TravioEmblem size={24} tone="light" />
            </Animated.View>
          </View>
        );

      case 'offline':
        return (
          <View style={styles.sceneCanvas}>
            <View style={styles.offlineRow}>
              {/* Animated bar chart summary */}
              <View
                style={[
                  styles.miniChartCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.barsFrame}>
                  <View style={styles.barColumnWrap}>
                    <Animated.View
                      style={[
                        styles.barColumnFill,
                        { backgroundColor: colors.primary, transform: [{ translateY: bar1Y }] },
                      ]}
                    />
                  </View>
                  <View style={styles.barColumnWrap}>
                    <Animated.View
                      style={[
                        styles.barColumnFill,
                        { backgroundColor: colors.accent, transform: [{ translateY: bar2Y }] },
                      ]}
                    />
                  </View>
                  <View style={styles.barColumnWrap}>
                    <Animated.View
                      style={[
                        styles.barColumnFill,
                        { backgroundColor: colors.success, transform: [{ translateY: bar3Y }] },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[styles.chartMiniLabel, { color: colors.textSecondary }]}>
                  Summary
                </Text>
              </View>

              {/* Center animated pulse shield */}
              <View style={styles.offlineShieldStage}>
                <Animated.View
                  style={[
                    styles.centerRipple,
                    {
                      borderColor: colors.success,
                      opacity: pulseOpacity,
                      transform: [{ scale: pulseScale }],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.offlineBadgeCircle,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.success,
                      transform: [{ translateY: bobUpY }],
                    },
                  ]}
                >
                  <Ionicons name="shield-checkmark" size={24} color={colors.success} />
                </Animated.View>
              </View>

              {/* Right floating status chips */}
              <View style={styles.offlineChipsStack}>
                <Animated.View
                  style={[
                    styles.offlineMiniPill,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      transform: [{ translateY: bobDownY }],
                    },
                  ]}
                >
                  <Ionicons name="cloud-offline-outline" size={12} color={colors.primary} />
                  <Text style={[styles.offlineMiniText, { color: colors.textPrimary }]}>
                    No Wi-Fi
                  </Text>
                </Animated.View>
                <Animated.View
                  style={[
                    styles.offlineMiniPill,
                    {
                      backgroundColor: colors.successLight,
                      borderColor: isDark ? colors.success : '#BBF7D0',
                      transform: [{ translateY: bobUpY }],
                    },
                  ]}
                >
                  <Ionicons name="flash" size={11} color={colors.success} />
                  <Text style={[styles.offlineMiniText, { color: colors.success }]}>
                    Instant Plan
                  </Text>
                </Animated.View>
              </View>
            </View>
          </View>
        );
    }
  };

  const activeTab = FEATURE_TABS[activeIndex];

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
      {/* Top interactive animation tabs */}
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
        {FEATURE_TABS.map((tab, idx) => {
          const isActive = idx === activeIndex;
          return (
            <TouchableOpacity
              key={tab.key}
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
              accessibilityLabel={`${tab.tabLabel} preview`}
            >
              <Ionicons
                name={tab.icon}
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
                {tab.tabLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Pure visual animated scene stage */}
      <Animated.View
        style={[
          styles.stageWrapper,
          {
            opacity: stageOpacity,
            transform: [{ scale: stageScale }],
          },
        ]}
      >
        {renderAnimatedScene(activeTab.key)}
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
    marginBottom: Spacing.xs + 2,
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
  stageWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneCanvas: {
    width: STAGE_W,
    height: STAGE_H,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cardsCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  miniPlaceCard: {
    width: 72,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  miniCardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 10.5,
  },
  miniPillGreen: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  miniPillGreenText: {
    fontFamily: FontFamily.bold,
    fontSize: 9,
  },
  centerCardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerRipple: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
  },
  featuredPlaceCard: {
    width: 96,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 6,
    shadowColor: '#0D7A72',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },
  featuredTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 12.5,
  },
  featuredMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  starText: {
    fontFamily: FontFamily.bold,
    fontSize: 9,
  },
  addedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  addedChipText: {
    fontFamily: FontFamily.bold,
    fontSize: 9,
    color: '#FFFFFF',
  },
  budgetMockCard: {
    width: 248,
    padding: 10,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  budgetMockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  budgetAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  budgetAmountBold: {
    fontFamily: FontFamily.extraBold,
    fontSize: 16,
  },
  budgetCapText: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
  },
  budgetLeftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  budgetLeftText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
  },
  budgetTrack: {
    width: 224,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  budgetTrackFill: {
    width: 224,
    height: 8,
    borderRadius: 4,
  },
  expenseChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  expenseChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 5,
    borderRadius: Radius.md,
  },
  expenseChipText: {
    fontFamily: FontFamily.bold,
    fontSize: 10.5,
  },
  routeDestPulse: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  timeTag: {
    position: 'absolute',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  timeTagText: {
    fontFamily: FontFamily.bold,
    fontSize: 9.5,
  },
  flyingGlider: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 24,
    height: 24,
  },
  offlineRow: {
    width: STAGE_W,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  miniChartCard: {
    width: 78,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 5,
  },
  barsFrame: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    height: 44,
  },
  barColumnWrap: {
    width: 12,
    height: 44,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barColumnFill: {
    width: 12,
    height: 44,
    borderRadius: 4,
  },
  chartMiniLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 9.5,
  },
  offlineShieldStage: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  offlineBadgeCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  offlineChipsStack: {
    gap: 8,
    alignItems: 'flex-end',
  },
  offlineMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  offlineMiniText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    marginTop: Spacing.xs + 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
  },
});
