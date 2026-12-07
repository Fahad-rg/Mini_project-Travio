import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { FontFamily } from '@/constants/theme';

interface TravioEmblemProps {
  size?: number;
  tone?: 'dark' | 'light';
}

/**
 * Unboxed bespoke Travio emblem: three-facet folded origami travel glider
 * soaring across a warm golden horizon sun.
 */
export function TravioEmblem({ size = 48, tone = 'light' }: TravioEmblemProps) {
  const upperWingStart = tone === 'dark' ? '#5EEAD4' : '#14B8A6';
  const upperWingEnd = tone === 'dark' ? '#14B8A6' : '#0D9488';
  const lowerWingStart = tone === 'dark' ? '#2DD4BF' : '#0F968C';
  const lowerWingEnd = tone === 'dark' ? '#0D9488' : '#0A5C56';
  const keelShadow = tone === 'dark' ? '#084C47' : '#06403C';

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgLinearGradient id="travioSunDisc" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FDE68A" />
          <Stop offset="65%" stopColor="#FBBF24" />
          <Stop offset="100%" stopColor="#D97706" />
        </SvgLinearGradient>
        <SvgLinearGradient id="travioUpperWing" x1="0%" y1="40%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={upperWingStart} />
          <Stop offset="100%" stopColor={upperWingEnd} />
        </SvgLinearGradient>
        <SvgLinearGradient id="travioLowerWing" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={lowerWingStart} />
          <Stop offset="100%" stopColor={lowerWingEnd} />
        </SvgLinearGradient>
      </Defs>

      {/* Warm horizon sun softly tucked behind the soaring glider wing */}
      <Circle cx="23" cy="18" r="8.5" fill="url(#travioSunDisc)" />

      {/* Three-facet folded origami paper glider */}
      <G>
        {/* Top illuminated wing */}
        <Path
          d="M 7 26 L 56 12 L 26 34 Z"
          fill="url(#travioUpperWing)"
        />
        {/* Deep central keel shadow fold */}
        <Path
          d="M 26 34 L 56 12 L 33 40 L 25 50 Z"
          fill={keelShadow}
        />
        {/* Lower shaded wing */}
        <Path
          d="M 33 40 L 56 12 L 43 54 Z"
          fill="url(#travioLowerWing)"
        />
        {/* Crisp top leading-edge highlight */}
        <Path
          d="M 10 25.2 L 54 12.6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity={0.48}
        />
      </G>
    </Svg>
  );
}

interface TravioLogoProps {
  tone?: 'dark' | 'light';
  size?: 'compact' | 'regular';
  showTagline?: boolean;
}

/**
 * Horizontal brand lockup using the unboxed TravioEmblem + typography.
 */
export function TravioLogo({
  tone = 'light',
  size = 'compact',
  showTagline = false,
}: TravioLogoProps) {
  const iconSize = size === 'compact' ? 30 : 40;
  const titleSize = size === 'compact' ? 18 : 22;
  const titleColor = tone === 'dark' ? '#F8FAFC' : '#FFFFFF';
  const taglineColor = tone === 'dark' ? '#94A3B8' : 'rgba(255, 255, 255, 0.85)';

  return (
    <View style={styles.lockupRow}>
      <TravioEmblem size={iconSize} tone="dark" />
      <View style={styles.textBlock}>
        <Text
          style={[
            styles.wordmark,
            {
              fontSize: titleSize,
              lineHeight: titleSize + 4,
              color: titleColor,
            },
          ]}
        >
          Travio
        </Text>
        {showTagline ? (
          <Text style={[styles.tagline, { color: taglineColor }]}>
            Your places. Your budget. Your plan.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lockupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textBlock: {
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: FontFamily.extraBold,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    marginTop: 1,
  },
});
