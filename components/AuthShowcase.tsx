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
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';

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

const SLIDE_DURATION_MS = 4400;
const STAGE_W = 288;
const STAGE_H = 126;
const BUDGET_BAR_W = 236;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const ROUTE_P0: Point2D = { x: 26, y: 86 };
const ROUTE_P1: Point2D = { x: 98, y: 16 };
const ROUTE_P2: Point2D = { x: 186, y: 102 };
const ROUTE_P3: Point2D = { x: 260, y: 34 };
const ROUTE_D = `M ${ROUTE_P0.x} ${ROUTE_P0.y} C ${ROUTE_P1.x} ${ROUTE_P1.y}, ${ROUTE_P2.x} ${ROUTE_P2.y}, ${ROUTE_P3.x} ${ROUTE_P3.y}`;

const FEATURE_TABS: readonly FeatureTab[] = [
  { key: 'discover', tabLabel: 'Discover', icon: 'compass-outline' },
  { key: 'budget', tabLabel: 'Budget', icon: 'wallet-outline' },
  { key: 'routes', tabLabel: 'Routes', icon: 'trail-sign-outline' },
  { key: 'offline', tabLabel: 'Offline', icon: 'shield-checkmark-outline' },
];

/**
 * Richly animated visual showcase tabs previewing Travio's core workflow above auth.
 */
export function AuthShowcase() {
  const colors = useThemeColors();
  const isDark = useColorScheme() === 'dark';

  const [activeIndex, setActiveIndex] = useState(0);
  const [trackWidth, setTrackWidth] = useState(320);

  // Slide-level transitions & progress
  const [stageOpacity] = useState(() => new Animated.Value(1));
  const [stageScale] = useState(() => new Animated.Value(1));
  const [progressAnim] = useState(() => new Animated.Value(0));

  // Resets to 0 on every slide switch so each scene plays its choreography cleanly from frame 1
  const [sceneAnim] = useState(() => new Animated.Value(0));

  // Continuous ambient motion loops
  const [bobAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [shimmerAnim] = useState(() => new Animated.Value(0));

  const flightKeyframes = useMemo(
    () =>
      buildCubicBezierKeyframes(
        ROUTE_P0,
        ROUTE_P1,
        ROUTE_P2,
        ROUTE_P3,
        16,
        { x: -13, y: -13 },
        0
      ),
    []
  );

  // Pixel-synced horizontal clip mask for progressive glowing trail reveal behind the glider
  const trailMaskOutputs = useMemo(() => {
    const outerX: number[] = [];
    const innerX: number[] = [];
    flightKeyframes.xOutput.forEach((planeLeft, idx) => {
      const tipX =
        idx === flightKeyframes.xOutput.length - 1
          ? STAGE_W
          : Math.max(0, Math.min(STAGE_W, planeLeft + 13));
      outerX.push(Number((tipX - STAGE_W).toFixed(2)));
      innerX.push(Number((STAGE_W - tipX).toFixed(2)));
    });
    return { outerX, innerX };
  }, [flightKeyframes]);

  // Continuous ambient hover, ripple & light shimmer loops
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
          duration: 1700,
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

    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(600),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    bobLoop.start();
    pulseLoop.start();
    shimmerLoop.start();

    return () => {
      bobLoop.stop();
      pulseLoop.stop();
      shimmerLoop.stop();
    };
  }, [bobAnim, pulseAnim, shimmerAnim]);

  // Per-tab synced choreography + progress bar + auto-advance
  useEffect(() => {
    stageOpacity.setValue(0.15);
    stageScale.setValue(0.95);
    progressAnim.setValue(0);
    sceneAnim.setValue(0);

    const enterAnim = Animated.parallel([
      Animated.timing(stageOpacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(stageScale, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.back(1.25)),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: SLIDE_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(sceneAnim, {
        toValue: 1,
        duration: 2600,
        easing: Easing.out(Easing.cubic),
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
  }, [activeIndex, progressAnim, sceneAnim, stageOpacity, stageScale]);

  const handleSelectTab = (index: number) => {
    if (index === activeIndex) return;
    triggerHaptic('selection');
    setActiveIndex(index);
  };

  // Ambient interpolations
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
    outputRange: [0.65, 1.9],
  });
  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.6, 0.35, 0],
  });
  const secondaryPulseScale = pulseAnim.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0.6, 0.8, 1.6],
  });
  const secondaryPulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0, 0.45, 0],
  });
  const shimmerX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-140, 360],
  });

  // Discover scene choreography
  const discoverLeftX = sceneAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [-22, 0, 0],
  });
  const discoverRightX = sceneAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [22, 0, 0],
  });
  const checkPopScale = sceneAnim.interpolate({
    inputRange: [0, 0.35, 0.55, 0.7, 1],
    outputRange: [0.2, 0.2, 1.18, 1, 1],
  });
  const checkPopOpacity = sceneAnim.interpolate({
    inputRange: [0, 0.35, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  // Budget scene choreography (multi-segment sweep + bouncing left chip + staggered pills)
  const budgetSweepX = sceneAnim.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [-BUDGET_BAR_W, -42, -42],
  });
  const leftPillScale = sceneAnim.interpolate({
    inputRange: [0, 0.55, 0.75, 0.9, 1],
    outputRange: [0.75, 0.85, 1.14, 1, 1],
  });
  const chip1Y = sceneAnim.interpolate({
    inputRange: [0, 0.28, 1],
    outputRange: [12, 0, 0],
  });
  const chip1Opacity = sceneAnim.interpolate({
    inputRange: [0, 0.28, 1],
    outputRange: [0, 1, 1],
  });
  const chip2Y = sceneAnim.interpolate({
    inputRange: [0, 0.18, 0.48, 1],
    outputRange: [12, 12, 0, 0],
  });
  const chip2Opacity = sceneAnim.interpolate({
    inputRange: [0, 0.18, 0.48, 1],
    outputRange: [0, 0, 1, 1],
  });
  const chip3Y = sceneAnim.interpolate({
    inputRange: [0, 0.36, 0.68, 1],
    outputRange: [12, 12, 0, 0],
  });
  const chip3Opacity = sceneAnim.interpolate({
    inputRange: [0, 0.36, 0.68, 1],
    outputRange: [0, 0, 1, 1],
  });

  // Routes scene choreography (progressive trail mask + flying glider + waypoint pops)
  const planeX = sceneAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.xOutput,
  });
  const planeY = sceneAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.yOutput,
  });
  const planeRotate = sceneAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.angleDegOutput,
  });
  const trailMaskOuterX = sceneAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: trailMaskOutputs.outerX,
  });
  const trailMaskInnerX = sceneAnim.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: trailMaskOutputs.innerX,
  });
  const midWaypointScale = sceneAnim.interpolate({
    inputRange: [0, 0.38, 0.55, 0.7, 1],
    outputRange: [0.5, 0.5, 1.2, 1, 1],
  });
  const endWaypointScale = sceneAnim.interpolate({
    inputRange: [0, 0.72, 0.88, 1],
    outputRange: [0.5, 0.5, 1.2, 1],
  });

  // Offline scene choreography (growing day bars + shield pop)
  const bar1Y = sceneAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [48, 16, 16],
  });
  const bar2Y = sceneAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [48, 6, 6],
  });
  const bar3Y = sceneAnim.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: [48, 22, 22],
  });
  const shieldScale = sceneAnim.interpolate({
    inputRange: [0, 0.35, 0.6, 1],
    outputRange: [0.6, 1.15, 1, 1],
  });

  const gradientColors: [string, string] = isDark
    ? ['#0C2524', '#131B2E']
    : ['#ECFDF5', '#F0FDFA'];

  const renderAnimatedScene = (key: FeatureKey) => {
    switch (key) {
      case 'discover':
        return (
          <View style={styles.sceneCanvas}>
            {/* Topographic guide arcs */}
            <Svg width={STAGE_W} height={STAGE_H} style={StyleSheet.absoluteFill}>
              <Path
                d="M -12 96 Q 144 38 300 84"
                fill="none"
                stroke={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 122, 114, 0.14)'}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <Path
                d="M 14 26 Q 148 72 276 20"
                fill="none"
                stroke={isDark ? 'rgba(251, 191, 36, 0.16)' : 'rgba(245, 158, 11, 0.16)'}
                strokeWidth="1.2"
              />
            </Svg>

            <View style={styles.cardsCluster}>
              {/* Left Heritage Card */}
              <Animated.View
                style={[
                  styles.miniPlaceCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    transform: [
                      { translateX: discoverLeftX },
                      { translateY: bobDownY },
                      { rotate: '-4deg' },
                    ],
                  },
                ]}
              >
                <View style={[styles.miniIconBadge, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="business" size={13} color={colors.primary} />
                </View>
                <Text style={[styles.miniCardTitle, { color: colors.textPrimary }]}>
                  Palace
                </Text>
                <View style={[styles.miniPillGreen, { backgroundColor: colors.successLight }]}>
                  <Text style={[styles.miniPillGreenText, { color: colors.success }]}>
                    ₹100
                  </Text>
                </View>
              </Animated.View>

              {/* Center Featured Card with double sonar ripple & animated Day 1 pop */}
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
                    styles.centerRipple,
                    {
                      borderColor: colors.accent,
                      opacity: secondaryPulseOpacity,
                      transform: [{ scale: secondaryPulseScale }],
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
                  <Text style={[styles.featuredSub, { color: colors.textSecondary }]}>
                    190+ Spots
                  </Text>
                  <View style={styles.featuredMetaRow}>
                    <View style={[styles.starChip, { backgroundColor: colors.accentLight }]}>
                      <Ionicons name="star" size={9} color={colors.accentDark} />
                      <Text style={[styles.starText, { color: colors.accentDark }]}>
                        4.8
                      </Text>
                    </View>
                    <Animated.View
                      style={[
                        styles.addedChip,
                        {
                          backgroundColor: colors.primary,
                          opacity: checkPopOpacity,
                          transform: [{ scale: checkPopScale }],
                        },
                      ]}
                    >
                      <Ionicons name="checkmark" size={9} color="#FFFFFF" />
                      <Text style={styles.addedChipText}>Day 1</Text>
                    </Animated.View>
                  </View>
                </Animated.View>
              </View>

              {/* Right Food Spot Card */}
              <Animated.View
                style={[
                  styles.miniPlaceCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    transform: [
                      { translateX: discoverRightX },
                      { translateY: bobDownY },
                      { rotate: '4deg' },
                    ],
                  },
                ]}
              >
                <View style={[styles.miniIconBadge, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="restaurant" size={13} color={colors.accentDark} />
                </View>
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
            <Animated.View
              style={[
                styles.budgetMockCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ translateY: bobUpY }],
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
                      transform: [{ scale: leftPillScale }],
                    },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                  <Text style={[styles.budgetLeftText, { color: colors.success }]}>
                    ₹550 left
                  </Text>
                </Animated.View>
              </View>

              {/* Animated multi-segment stacked meter */}
              <View style={[styles.budgetTrack, { backgroundColor: colors.surfaceAlt }]}>
                <Animated.View
                  style={[
                    styles.budgetMultiFill,
                    { transform: [{ translateX: budgetSweepX }] },
                  ]}
                >
                  <View style={[styles.segEntry, { backgroundColor: colors.primary }]} />
                  <View style={[styles.segTravel, { backgroundColor: colors.info }]} />
                  <View style={[styles.segFood, { backgroundColor: colors.accent }]} />
                </Animated.View>
              </View>

              {/* Staggered expense breakdown pills */}
              <View style={styles.expenseChipsRow}>
                <Animated.View
                  style={[
                    styles.expenseChip,
                    {
                      backgroundColor: colors.primarySoft,
                      opacity: chip1Opacity,
                      transform: [{ translateY: chip1Y }],
                    },
                  ]}
                >
                  <Ionicons name="ticket-outline" size={11} color={colors.primary} />
                  <Text style={[styles.expenseChipText, { color: colors.primary }]}>
                    ₹350
                  </Text>
                </Animated.View>

                <Animated.View
                  style={[
                    styles.expenseChip,
                    {
                      backgroundColor: colors.infoLight,
                      opacity: chip2Opacity,
                      transform: [{ translateY: chip2Y }],
                    },
                  ]}
                >
                  <Ionicons name="car-outline" size={11} color={colors.info} />
                  <Text style={[styles.expenseChipText, { color: colors.info }]}>
                    ₹650
                  </Text>
                </Animated.View>

                <Animated.View
                  style={[
                    styles.expenseChip,
                    {
                      backgroundColor: colors.accentLight,
                      opacity: chip3Opacity,
                      transform: [{ translateY: chip3Y }],
                    },
                  ]}
                >
                  <Ionicons name="cafe-outline" size={11} color={colors.accentDark} />
                  <Text style={[styles.expenseChipText, { color: colors.accentDark }]}>
                    ₹1,450
                  </Text>
                </Animated.View>
              </View>
            </Animated.View>
          </View>
        );

      case 'routes':
        return (
          <View style={styles.sceneCanvas}>
            {/* Muted dashed guide route + pins */}
            <Svg width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
              <Path
                d={ROUTE_D}
                fill="none"
                stroke={isDark ? 'rgba(45, 212, 191, 0.25)' : 'rgba(13, 122, 114, 0.2)'}
                strokeWidth="2.5"
                strokeDasharray="5 5"
                strokeLinecap="round"
              />
              <Circle cx={ROUTE_P0.x} cy={ROUTE_P0.y} r="5.5" fill={colors.accent} />
            </Svg>

            {/* Progressive glowing solid trail revealed cleanly behind the flying glider */}
            <Animated.View
              style={[
                styles.trailClipOuter,
                { transform: [{ translateX: trailMaskOuterX }] },
              ]}
            >
              <Animated.View
                style={[
                  styles.trailClipInner,
                  { transform: [{ translateX: trailMaskInnerX }] },
                ]}
              >
                <Svg width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
                  <Defs>
                    <SvgLinearGradient id="authRouteTrail" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor={colors.accent} />
                      <Stop offset="55%" stopColor={colors.primaryHover} />
                      <Stop offset="100%" stopColor={colors.primary} />
                    </SvgLinearGradient>
                  </Defs>
                  <Path
                    d={ROUTE_D}
                    fill="none"
                    stroke="url(#authRouteTrail)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </Svg>
              </Animated.View>
            </Animated.View>

            {/* Animated popping middle & destination pins */}
            <Animated.View
              style={[
                styles.routeWaypointDot,
                {
                  left: 136,
                  top: 52,
                  backgroundColor: colors.info,
                  borderColor: colors.surface,
                  transform: [{ scale: midWaypointScale }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.routeWaypointDot,
                {
                  left: ROUTE_P3.x - 6,
                  top: ROUTE_P3.y - 6,
                  backgroundColor: colors.primary,
                  borderColor: colors.surface,
                  transform: [{ scale: endWaypointScale }],
                },
              ]}
            />

            {/* Sonar ripple at destination */}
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

            {/* Minimal floating time tags */}
            <View
              style={[
                styles.timeTag,
                { left: 8, top: 96, backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.timeTagText, { color: colors.textPrimary }]}>10:00 AM</Text>
            </View>
            <Animated.View
              style={[
                styles.timeTag,
                {
                  left: 112,
                  top: 72,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  transform: [{ scale: midWaypointScale }],
                },
              ]}
            >
              <Text style={[styles.timeTagText, { color: colors.textPrimary }]}>1:30 PM</Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.timeTag,
                {
                  right: 8,
                  top: 6,
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryLight,
                  transform: [{ scale: endWaypointScale }],
                },
              ]}
            >
              <Text style={[styles.timeTagText, { color: colors.primary }]}>Nearest Route ✓</Text>
            </Animated.View>

            {/* Flying origami glider synced along Bezier curve */}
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
              <TravioEmblem size={26} tone="light" />
            </Animated.View>
          </View>
        );

      case 'offline':
        return (
          <View style={styles.sceneCanvas}>
            <View style={styles.offlineRow}>
              {/* Animated rising multi-day bars */}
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
                  D1 · D2 · D3
                </Text>
              </View>

              {/* Center animated double-ring pulse shield */}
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
                    styles.centerRipple,
                    {
                      borderColor: colors.primary,
                      opacity: secondaryPulseOpacity,
                      transform: [{ scale: secondaryPulseScale }],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.offlineBadgeCircle,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.success,
                      transform: [{ translateY: bobUpY }, { scale: shieldScale }],
                    },
                  ]}
                >
                  <Ionicons name="shield-checkmark" size={26} color={colors.success} />
                </Animated.View>
              </View>

              {/* Right floating status pills */}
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
                    Auto-Saved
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
      {/* Ambient subtle diagonal light shimmer across backdrop */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerBeam,
          {
            backgroundColor: isDark
              ? 'rgba(45, 212, 191, 0.05)'
              : 'rgba(255, 255, 255, 0.42)',
            transform: [{ translateX: shimmerX }, { rotate: '18deg' }],
          },
        ]}
      />

      {/* Top interactive animation tabs */}
      <View
        style={[
          styles.tabRow,
          {
            backgroundColor: isDark
              ? 'rgba(15, 23, 42, 0.58)'
              : 'rgba(255, 255, 255, 0.78)',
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
                      ...Shadows.sm,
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

      {/* Visual animated scene stage */}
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
    position: 'relative',
  },
  shimmerBeam: {
    position: 'absolute',
    top: -40,
    left: 0,
    width: 68,
    height: 260,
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
    width: 74,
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
  miniIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1.5,
  },
  featuredPlaceCard: {
    width: 100,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#0D7A72',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  featuredTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 13,
  },
  featuredSub: {
    fontFamily: FontFamily.medium,
    fontSize: 9.5,
  },
  featuredMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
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
    width: 260,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: 9,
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
    fontSize: 16.5,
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
    paddingVertical: 3.5,
    borderRadius: Radius.full,
  },
  budgetLeftText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
  },
  budgetTrack: {
    width: BUDGET_BAR_W,
    height: 9,
    borderRadius: 5,
    overflow: 'hidden',
  },
  budgetMultiFill: {
    width: BUDGET_BAR_W,
    height: 9,
    flexDirection: 'row',
    borderRadius: 5,
    overflow: 'hidden',
  },
  segEntry: {
    flex: 2,
    height: '100%',
  },
  segTravel: {
    flex: 3,
    height: '100%',
  },
  segFood: {
    flex: 5,
    height: '100%',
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
  trailClipOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: STAGE_W,
    height: STAGE_H,
    overflow: 'hidden',
  },
  trailClipInner: {
    width: STAGE_W,
    height: STAGE_H,
  },
  routeWaypointDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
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
    width: 26,
    height: 26,
  },
  offlineRow: {
    width: STAGE_W,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  miniChartCard: {
    width: 82,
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
    height: 48,
  },
  barColumnWrap: {
    width: 13,
    height: 48,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barColumnFill: {
    width: 13,
    height: 48,
    borderRadius: 4,
  },
  chartMiniLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 9,
  },
  offlineShieldStage: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  offlineBadgeCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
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
    paddingHorizontal: 9,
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
