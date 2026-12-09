import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Defs,
  Ellipse,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { TravioEmblem } from '@/components/TravioLogo';
import { FontFamily, Radius, Spacing, Typography, useThemeColors } from '@/constants/theme';
import { buildCubicBezierKeyframes, Point2D } from '@/lib/bezier';
import { triggerHaptic } from '@/lib/haptics';

const STAGE_W = 280;
const STAGE_H = 180;
const LOADER_W = 200;

// Smooth left-to-right flight route beneath/through the map stage
const ROUTE_P0: Point2D = { x: 34, y: 126 };
const ROUTE_P1: Point2D = { x: 96, y: 158 };
const ROUTE_P2: Point2D = { x: 178, y: 92 };
const ROUTE_P3: Point2D = { x: 246, y: 118 };
const ROUTE_D = `M ${ROUTE_P0.x} ${ROUTE_P0.y} C ${ROUTE_P1.x} ${ROUTE_P1.y}, ${ROUTE_P2.x} ${ROUTE_P2.y}, ${ROUTE_P3.x} ${ROUTE_P3.y}`;

const LOADING_MESSAGES = [
  'Preparing destinations & routes...',
  'Ready to plan your trip',
] as const;

export default function Index() {
  const router = useRouter();
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const [readyToStart, setReadyToStart] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [statusStep, setStatusStep] = useState(0);

  // Sample exact points along the route so the plane glides and banks smoothly
  const flightKeyframes = useMemo(
    () =>
      buildCubicBezierKeyframes(
        ROUTE_P0,
        ROUTE_P1,
        ROUTE_P2,
        ROUTE_P3,
        14,
        { x: -13, y: -13 },
        0
      ),
    []
  );

  // Double-transform horizontal clip mask synced pixel-for-pixel to the airplane tip
  const maskOutputs = useMemo(() => {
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

  // Animation values (100% GPU useNativeDriver: true)
  const [screenOpacity] = useState(() => new Animated.Value(1));

  // Map backdrop & route preview
  const [mapOpacity] = useState(() => new Animated.Value(0));
  const [mapScale] = useState(() => new Animated.Value(0.96));
  const [routeGuideOpacity] = useState(() => new Animated.Value(0));

  // Flight progress (0 -> 1) & airplane visibility
  const [flightProgress] = useState(() => new Animated.Value(0));
  const [planeOpacity] = useState(() => new Animated.Value(0));

  // Waypoint markers & subtle map ripples
  const [originPop] = useState(() => new Animated.Value(0));
  const [originRipple] = useState(() => new Animated.Value(0));
  const [destPop] = useState(() => new Animated.Value(0));
  const [destRipple] = useState(() => new Animated.Value(0));

  // Center unboxed Travio destination pin drop + gentle physical settle hover
  const [pinOpacity] = useState(() => new Animated.Value(0));
  const [pinDropY] = useState(() => new Animated.Value(-24));
  const [pinScale] = useState(() => new Animated.Value(0.75));
  const [pinShadowOpacity] = useState(() => new Animated.Value(0));
  const [pinShadowScale] = useState(() => new Animated.Value(0.45));
  const [pinFloatY] = useState(() => new Animated.Value(0));

  // Calm editorial wordmark & tagline
  const [titleOpacity] = useState(() => new Animated.Value(0));
  const [titleTranslateY] = useState(() => new Animated.Value(14));
  const [taglineOpacity] = useState(() => new Animated.Value(0));
  const [taglineTranslateY] = useState(() => new Animated.Value(10));

  // Clean progress bar
  const [loaderOpacity] = useState(() => new Animated.Value(0));
  const [loaderFillX] = useState(() => new Animated.Value(-LOADER_W));

  // Start Planning button
  const [ctaOpacity] = useState(() => new Animated.Value(0));
  const [ctaTranslateY] = useState(() => new Animated.Value(16));

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pinFloatY, {
          toValue: -3,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pinFloatY, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const statusTimer = setTimeout(() => setStatusStep(1), 400);

    // Ultra-snappy ~0.6s editorial travel launch choreography
    const choreography = Animated.sequence([
      // 1. Topographic map canvas & dotted planned route open smoothly
      Animated.parallel([
        Animated.timing(mapOpacity, {
          toValue: 1,
          duration: 140,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(mapScale, {
          toValue: 1,
          duration: 150,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(30),
          Animated.parallel([
            Animated.timing(routeGuideOpacity, {
              toValue: 1,
              duration: 110,
              useNativeDriver: true,
            }),
            Animated.spring(originPop, {
              toValue: 1,
              friction: 6,
              tension: 120,
              useNativeDriver: true,
            }),
            Animated.timing(originRipple, {
              toValue: 1,
              duration: 180,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),

      // 2. Airplane traces scenic route; central Travio pin drops cleanly mid-flight
      Animated.parallel([
        Animated.sequence([
          Animated.timing(planeOpacity, {
            toValue: 1,
            duration: 60,
            useNativeDriver: true,
          }),
          Animated.delay(180),
          Animated.timing(planeOpacity, {
            toValue: 0,
            duration: 60,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(flightProgress, {
          toValue: 1,
          duration: 280,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        // Drop main Travio pin cleanly above center route as flight passes midpoint
        Animated.sequence([
          Animated.delay(90),
          Animated.parallel([
            Animated.timing(pinOpacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.spring(pinDropY, {
              toValue: 0,
              friction: 6.5,
              tension: 110,
              useNativeDriver: true,
            }),
            Animated.spring(pinScale, {
              toValue: 1,
              friction: 6.5,
              tension: 110,
              useNativeDriver: true,
            }),
            Animated.timing(pinShadowOpacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.spring(pinShadowScale, {
              toValue: 1,
              friction: 7,
              tension: 100,
              useNativeDriver: true,
            }),
          ]),
        ]),
        // Pop destination beacon + subtle map arrival ripple at end of flight
        Animated.sequence([
          Animated.delay(220),
          Animated.parallel([
            Animated.spring(destPop, {
              toValue: 1,
              friction: 6,
              tension: 120,
              useNativeDriver: true,
            }),
            Animated.timing(destRipple, {
              toValue: 1,
              duration: 160,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
        ]),
        // Editorial brand typography glides cleanly into place
        Animated.sequence([
          Animated.delay(100),
          Animated.parallel([
            Animated.timing(titleOpacity, {
              toValue: 1,
              duration: 140,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(titleTranslateY, {
              toValue: 0,
              duration: 140,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.delay(30),
              Animated.parallel([
                Animated.timing(taglineOpacity, {
                  toValue: 1,
                  duration: 120,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
                Animated.timing(taglineTranslateY, {
                  toValue: 0,
                  duration: 120,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }),
              ]),
            ]),
          ]),
        ]),
      ]),

      // 3. Quick travel preparation progress track (~140ms)
      Animated.parallel([
        Animated.timing(loaderOpacity, {
          toValue: 1,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(loaderFillX, {
          toValue: 0,
          duration: 140,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // 4. Cross-fade loader cleanly into primary Start button
      Animated.parallel([
        Animated.timing(loaderOpacity, {
          toValue: 0,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(20),
          Animated.parallel([
            Animated.timing(ctaOpacity, {
              toValue: 1,
              duration: 100,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(ctaTranslateY, {
              toValue: 0,
              duration: 100,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]),
    ]);

    const safetyTimer = setTimeout(() => {
      mapOpacity.setValue(1);
      mapScale.setValue(1);
      routeGuideOpacity.setValue(1);
      flightProgress.setValue(1);
      planeOpacity.setValue(0);
      originPop.setValue(1);
      destPop.setValue(1);
      pinOpacity.setValue(1);
      pinDropY.setValue(0);
      pinScale.setValue(1);
      pinShadowOpacity.setValue(1);
      pinShadowScale.setValue(1);
      titleOpacity.setValue(1);
      titleTranslateY.setValue(0);
      taglineOpacity.setValue(1);
      taglineTranslateY.setValue(0);
      loaderOpacity.setValue(0);
      ctaOpacity.setValue(1);
      ctaTranslateY.setValue(0);
      setStatusStep(1);
      setReadyToStart(true);
      floatLoop.start();
    }, 750);

    choreography.start(({ finished }) => {
      if (finished) {
        clearTimeout(safetyTimer);
        setReadyToStart(true);
        floatLoop.start();
      }
    });

    return () => {
      clearTimeout(safetyTimer);
      clearTimeout(statusTimer);
      choreography.stop();
      floatLoop.stop();
    };
  }, [
    mapOpacity,
    mapScale,
    routeGuideOpacity,
    flightProgress,
    planeOpacity,
    originPop,
    originRipple,
    destPop,
    destRipple,
    pinOpacity,
    pinDropY,
    pinScale,
    pinShadowOpacity,
    pinShadowScale,
    pinFloatY,
    titleOpacity,
    titleTranslateY,
    taglineOpacity,
    taglineTranslateY,
    loaderOpacity,
    loaderFillX,
    ctaOpacity,
    ctaTranslateY,
  ]);

  const handleStartPress = () => {
    if (!readyToStart || navigating) return;
    setNavigating(true);
    triggerHaptic('medium');

    Animated.timing(screenOpacity, {
      toValue: 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      router.replace('/preferences');
    });
  };

  // Interpolations
  const maskOuterX = flightProgress.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: maskOutputs.outerX,
  });
  const maskInnerX = flightProgress.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: maskOutputs.innerX,
  });
  const planeX = flightProgress.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.xOutput,
  });
  const planeY = flightProgress.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.yOutput,
  });
  const planeRotate = flightProgress.interpolate({
    inputRange: flightKeyframes.inputRange,
    outputRange: flightKeyframes.angleDegOutput,
  });

  const contourStroke = isDark ? '#25324C' : '#CBD5E1';
  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const shadowColorFill = isDark ? '#000000' : '#0F172A';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <Animated.View style={[styles.container, { opacity: screenOpacity }]}>
        {/* Editorial Travel Map Illustration Stage */}
        <Animated.View
          style={[
            styles.mapStage,
            {
              opacity: mapOpacity,
              transform: [{ scale: mapScale }],
            },
          ]}
        >
          {/* Subtle Topographic Contours & Map Meridian Hairlines */}
          <Svg width={STAGE_W} height={STAGE_H} viewBox="0 0 280 180">
            {/* Soft coordinate meridian lines */}
            <Line x1="70" y1="16" x2="70" y2="164" stroke={gridStroke} strokeWidth="1" strokeDasharray="3 5" opacity={0.55} />
            <Line x1="140" y1="12" x2="140" y2="168" stroke={gridStroke} strokeWidth="1" strokeDasharray="3 5" opacity={0.55} />
            <Line x1="210" y1="16" x2="210" y2="164" stroke={gridStroke} strokeWidth="1" strokeDasharray="3 5" opacity={0.55} />
            <Line x1="20" y1="62" x2="260" y2="62" stroke={gridStroke} strokeWidth="1" strokeDasharray="3 5" opacity={0.45} />
            <Line x1="20" y1="122" x2="260" y2="122" stroke={gridStroke} strokeWidth="1" strokeDasharray="3 5" opacity={0.45} />

            {/* Subtle organic topographic ridge/coast contour curves */}
            <Path
              d="M 16 86 C 46 62, 74 44, 108 54 C 142 64, 152 30, 186 26"
              fill="none"
              stroke={contourStroke}
              strokeWidth="1.2"
              opacity={0.55}
            />
            <Path
              d="M 20 104 C 54 78, 80 62, 114 72 C 148 82, 166 46, 206 42"
              fill="none"
              stroke={contourStroke}
              strokeWidth="1.1"
              opacity={0.4}
            />
            <Path
              d="M 156 164 C 194 148, 224 152, 262 128"
              fill="none"
              stroke={contourStroke}
              strokeWidth="1.2"
              opacity={0.5}
            />
            <Path
              d="M 178 172 C 210 158, 236 160, 266 142"
              fill="none"
              stroke={contourStroke}
              strokeWidth="1"
              opacity={0.35}
            />
          </Svg>

          {/* Planned Dashed Route Preview + Solid Progressive Inked Trail */}
          <Animated.View style={[styles.stageFill, { opacity: routeGuideOpacity }]}>
            <Svg width={STAGE_W} height={STAGE_H} viewBox="0 0 280 180">
              <Path
                d={ROUTE_D}
                fill="none"
                stroke={isDark ? '#475569' : '#94A3B8'}
                strokeWidth="2.2"
                strokeDasharray="4 6"
                strokeLinecap="round"
                opacity={0.65}
              />
            </Svg>

            {/* Clipped solid travel route revealed cleanly behind the flying airplane */}
            <Animated.View
              style={[
                styles.stageFill,
                styles.clipHidden,
                { transform: [{ translateX: maskOuterX }] },
              ]}
            >
              <Animated.View
                style={[styles.stageFill, { transform: [{ translateX: maskInnerX }] }]}
              >
                <Svg width={STAGE_W} height={STAGE_H} viewBox="0 0 280 180">
                  <Defs>
                    <SvgLinearGradient id="travelRouteInk" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor={colors.primary} />
                      <Stop offset="70%" stopColor={isDark ? '#2DD4BF' : '#0F968C'} />
                      <Stop offset="100%" stopColor={colors.accent} />
                    </SvgLinearGradient>
                  </Defs>
                  <Path
                    d={ROUTE_D}
                    fill="none"
                    stroke="url(#travelRouteInk)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </Svg>
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* Origin Marker & Soft Map Ring */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mapRipple,
              {
                left: ROUTE_P0.x - 16,
                top: ROUTE_P0.y - 16,
                borderColor: colors.primary,
                opacity: originRipple.interpolate({
                  inputRange: [0, 0.25, 1],
                  outputRange: [0, 0.5, 0],
                }),
                transform: [
                  {
                    scale: originRipple.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.35, 1.35],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.originDotWrap,
              {
                left: ROUTE_P0.x - 8,
                top: ROUTE_P0.y - 8,
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                transform: [{ scale: originPop }],
              },
            ]}
          >
            <View style={[styles.originDotInner, { backgroundColor: colors.primary }]} />
          </Animated.View>

          {/* Destination Beacon & Map Arrival Ripple */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mapRipple,
              {
                left: ROUTE_P3.x - 16,
                top: ROUTE_P3.y - 16,
                borderColor: colors.accent,
                opacity: destRipple.interpolate({
                  inputRange: [0, 0.25, 1],
                  outputRange: [0, 0.6, 0],
                }),
                transform: [
                  {
                    scale: destRipple.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.35, 1.45],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.destDotWrap,
              {
                left: ROUTE_P3.x - 9,
                top: ROUTE_P3.y - 9,
                backgroundColor: colors.surface,
                borderColor: colors.accent,
                transform: [{ scale: destPop }],
              },
            ]}
          >
            <View style={[styles.destDotInner, { backgroundColor: colors.accent }]} />
          </Animated.View>

          {/* Crisp Travel Airplane Gliding & Banking Along the Scenic Route */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.airplaneSprite,
              {
                opacity: planeOpacity,
                transform: [
                  { translateX: planeX },
                  { translateY: planeY },
                  { rotate: planeRotate },
                ],
              },
            ]}
          >
            <Svg width={26} height={26} viewBox="0 0 26 26">
              {/* Clean minimalist top-down airplane pointing right (+X) */}
              <Path
                d="M 24 13 C 24 11.9, 21.8 11.1, 18.8 11.1 L 15.2 11.1 L 9.8 3.6 L 7.6 3.6 L 10.6 11.1 L 5.8 11.1 L 3.8 8.3 L 2.2 8.3 L 3.5 13 L 2.2 17.7 L 3.8 17.7 L 5.8 14.9 L 10.6 14.9 L 7.6 22.4 L 9.8 22.4 L 15.2 14.9 L 18.8 14.9 C 21.8 14.9, 24 14.1, 24 13 Z"
                fill={colors.primary}
              />
            </Svg>
          </Animated.View>

          {/* Grounded Shadow Under Floating Origami Emblem */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pinShadowWrap,
              {
                opacity: pinShadowOpacity,
                transform: [{ scaleX: pinShadowScale }, { scaleY: pinShadowScale }],
              },
            ]}
          >
            <Svg width={44} height={14} viewBox="0 0 44 14">
              <Ellipse cx="22" cy="7" rx="16" ry="4.5" fill={shadowColorFill} opacity={0.12} />
            </Svg>
          </Animated.View>

          {/* Bespoke Origami Paper Glider & Horizon Sun Mark */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.heroPinWrap,
              {
                opacity: pinOpacity,
                transform: [
                  { translateY: pinDropY },
                  { translateY: pinFloatY },
                  { scale: pinScale },
                ],
              },
            ]}
          >
            <TravioEmblem size={80} tone={isDark ? 'dark' : 'light'} />
          </Animated.View>
        </Animated.View>

        {/* Crisp Editorial Wordmark & Structured 3-Beat Tagline */}
        <Animated.View
          style={[
            styles.brandBlock,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
            },
          ]}
        >
          <Text style={[styles.brandWordmark, { color: colors.textPrimary }]}>
            Travio
            <Text style={{ color: colors.accent }}>.</Text>
          </Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.taglineBlock,
            {
              opacity: taglineOpacity,
              transform: [{ translateY: taglineTranslateY }],
            },
          ]}
        >
          <View style={styles.taglinePillsRow}>
            <Text style={[styles.taglineText, { color: colors.textSecondary }]}>
              Your{' '}
              <Text style={[styles.taglineStrong, { color: colors.textPrimary }]}>
                places
              </Text>
            </Text>
            <View style={[styles.taglineSeparator, { backgroundColor: colors.accent }]} />
            <Text style={[styles.taglineText, { color: colors.textSecondary }]}>
              Your{' '}
              <Text style={[styles.taglineStrong, { color: colors.textPrimary }]}>
                budget
              </Text>
            </Text>
            <View style={[styles.taglineSeparator, { backgroundColor: colors.accent }]} />
            <Text style={[styles.taglineText, { color: colors.textSecondary }]}>
              Your{' '}
              <Text style={[styles.taglineStrong, { color: colors.primary }]}>
                plan
              </Text>
            </Text>
          </View>
        </Animated.View>

        {/* Footer Slot: Calm Loading Progress -> Tailored Primary Start Button */}
        <View style={styles.footerSlot}>
          <Animated.View
            pointerEvents="none"
            style={[styles.loaderWrapper, { opacity: loaderOpacity }]}
          >
            <View
              style={[
                styles.loaderTrack,
                { backgroundColor: colors.border },
              ]}
            >
              <Animated.View
                style={[
                  styles.loaderFill,
                  {
                    backgroundColor: colors.primary,
                    transform: [{ translateX: loaderFillX }],
                  },
                ]}
              />
            </View>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              {LOADING_MESSAGES[statusStep]}
            </Text>
          </Animated.View>

          <Animated.View
            pointerEvents={readyToStart ? 'auto' : 'none'}
            style={[
              styles.ctaWrapper,
              {
                opacity: ctaOpacity,
                transform: [{ translateY: ctaTranslateY }],
              },
            ]}
          >
            <TouchableOpacity
              onPress={handleStartPress}
              activeOpacity={0.88}
              disabled={!readyToStart || navigating}
              accessibilityRole="button"
              accessibilityLabel="Start Planning"
              style={[
                styles.startButtonShadow,
                { shadowColor: colors.primary },
              ]}
            >
              <LinearGradient
                colors={isDark ? ['#2DD4BF', '#0D9488'] : ['#0F968C', '#0A5C56']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.startButtonGradient}
              >
                <Text style={styles.startButtonText}>Start Planning</Text>
                <View style={styles.startButtonArrowCircle}>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={isDark ? '#064E3B' : '#0A5C56'}
                  />
                </View>
              </LinearGradient>
            </TouchableOpacity>
            <Text style={[styles.ctaCaption, { color: colors.textMuted }]}>
              Set your destination, budget & pace
            </Text>
          </Animated.View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  mapStage: {
    width: STAGE_W,
    height: STAGE_H,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: STAGE_W,
    height: STAGE_H,
  },
  clipHidden: {
    overflow: 'hidden',
  },
  mapRipple: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.8,
  },
  originDotWrap: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  originDotInner: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  destDotWrap: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  airplaneSprite: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinShadowWrap: {
    position: 'absolute',
    left: 140 - 22,
    top: 105,
    width: 44,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPinWrap: {
    position: 'absolute',
    left: 140 - 40,
    top: 28,
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    marginTop: Spacing.sm,
    alignItems: 'center',
  },
  brandWordmark: {
    fontFamily: FontFamily.extraBold,
    fontWeight: '800',
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -1.1,
    textAlign: 'center',
  },
  taglineBlock: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    maxWidth: 340,
    alignItems: 'center',
  },
  taglinePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  taglineText: {
    fontFamily: FontFamily.medium,
    fontSize: 14.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  taglineStrong: {
    fontFamily: FontFamily.bold,
    fontWeight: '700',
  },
  taglineSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  footerSlot: {
    width: '100%',
    maxWidth: 320,
    minHeight: 96,
    marginTop: Spacing.xxl + 4,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  loaderWrapper: {
    position: 'absolute',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  loaderTrack: {
    width: LOADER_W,
    height: 4.5,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  loaderFill: {
    width: LOADER_W,
    height: '100%',
    borderRadius: Radius.full,
  },
  loadingText: {
    ...Typography.caption,
    fontFamily: FontFamily.medium,
  },
  ctaWrapper: {
    width: '100%',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  startButtonShadow: {
    borderRadius: Radius.full,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
  startButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    height: 58,
    minWidth: 226,
    paddingLeft: 26,
    paddingRight: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  startButtonText: {
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    fontSize: 17,
    letterSpacing: 0.2,
    color: '#FFFFFF',
  },
  startButtonArrowCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaCaption: {
    ...Typography.caption,
    fontFamily: FontFamily.medium,
  },
});
