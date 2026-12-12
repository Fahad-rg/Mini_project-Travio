import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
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
 * Unboxed bespoke Travio emblem: three-facet folded origami travel glider.
 */
export function TravioEmblem({ size = 48, tone = 'light' }: TravioEmblemProps) {
  const upperWingStart = tone === 'dark' ? '#FFFFFF' : '#14B8A6';
  const upperWingEnd = tone === 'dark' ? '#CCFBF1' : '#0D9488';
  const lowerWingStart = tone === 'dark' ? '#99F6E4' : '#0F968C';
  const lowerWingEnd = tone === 'dark' ? '#5EEAD4' : '#0A5C56';
  const keelShadow = tone === 'dark' ? '#0D9488' : '#06403C';
  const outerBorderColor = tone === 'dark' ? '#042F2E' : '#FFFFFF';
  const innerStrokeColor = tone === 'dark' ? '#0F766E' : '#FFFFFF';

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgLinearGradient id="travioUpperWing" x1="0%" y1="40%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={upperWingStart} />
          <Stop offset="100%" stopColor={upperWingEnd} />
        </SvgLinearGradient>
        <SvgLinearGradient id="travioLowerWing" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={lowerWingStart} />
          <Stop offset="100%" stopColor={lowerWingEnd} />
        </SvgLinearGradient>
      </Defs>

      {/* Outer crisp silhouette border separating logo cleanly from background */}
      <G>
        <Path
          d="M 7 26 L 56 12 L 43 54 L 33 40 L 25 50 L 26 34 Z"
          fill={outerBorderColor}
          stroke={outerBorderColor}
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
      </G>

      {/* Three-facet folded origami paper glider */}
      <G>
        {/* Top illuminated wing */}
        <Path
          d="M 7 26 L 56 12 L 26 34 Z"
          fill="url(#travioUpperWing)"
          stroke={innerStrokeColor}
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        {/* Deep central keel shadow fold */}
        <Path
          d="M 26 34 L 56 12 L 33 40 L 25 50 Z"
          fill={keelShadow}
          stroke={innerStrokeColor}
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
        {/* Lower shaded wing */}
        <Path
          d="M 33 40 L 56 12 L 43 54 Z"
          fill="url(#travioLowerWing)"
          stroke={innerStrokeColor}
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        {/* Crisp top leading-edge highlight */}
        <Path
          d="M 10 25.2 L 54 12.6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity={0.55}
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
