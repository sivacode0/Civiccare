import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Rect, Path, Line } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { Typography } from '../constants/theme';

interface CivicCareLogoProps {
  size?: 'sm' | 'md' | 'lg' | number;
  wordmarkFontSize?: number;
  variant?: 'light' | 'dark' | 'auto';
  showWordmark?: boolean;
  showTagline?: boolean;
  layout?: 'horizontal' | 'vertical';
  style?: ViewStyle;
}

export default function CivicCareLogo({
  size = 'md',
  wordmarkFontSize,
  variant = 'auto',
  showWordmark = true,
  showTagline = false,
  layout = 'horizontal',
  style,
}: CivicCareLogoProps) {
  const { theme } = useTheme();
  const isDark = variant === 'auto' ? theme === 'dark' : variant === 'dark';

  // Base icon dimensions
  let iconSize = 40;
  if (typeof size === 'number') {
    iconSize = size;
  } else if (size === 'sm') {
    iconSize = 28;
  } else if (size === 'lg') {
    iconSize = 56;
  }

  // CivicCare refined palette
  const buildingPrimary = isDark ? '#F8FAFC' : '#101828';
  const buildingSecondary = isDark ? '#64748B' : '#1E293B';
  const windowColor = isDark ? '#1E293B' : '#FFFFFF';
  const roadColor = isDark ? '#334155' : '#E3E8EF';
  const checkColor = isDark ? '#3B82F6' : '#1D4ED8';
  const textPrimary = isDark ? '#F8FAFC' : '#101828';
  const textMuted = isDark ? '#94A3B8' : '#5B6577';

  const markHeight = iconSize;
  const markWidth = Math.round(iconSize * (160 / 120));

  const Mark = (
    <Svg
      width={markWidth}
      height={markHeight}
      viewBox="0 0 160 120"
      fill="none"
    >
      {/* 1. Curved Road Arc beneath buildings */}
      <Path
        d="M 16 106 Q 80 118 144 104"
        stroke={roadColor}
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* 2. Left Building (Medium height) */}
      <Rect
        x="30"
        y="46"
        width="26"
        height="58"
        rx="2"
        fill={buildingSecondary}
      />
      {/* Left building windows */}
      <Rect x="35" y="54" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="45" y="54" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="35" y="65" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="45" y="65" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="35" y="76" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="45" y="76" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />

      {/* 3. Center Building (Tallest geometric silhouette) */}
      <Rect
        x="62"
        y="22"
        width="36"
        height="82"
        rx="3"
        fill={buildingPrimary}
      />
      {/* Rooftop Spire / Antenna */}
      <Line
        x1="80"
        y1="22"
        x2="80"
        y2="10"
        stroke={checkColor}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Center building windows */}
      <Rect x="69" y="32" width="7" height="6" rx="1" fill={windowColor} opacity={0.9} />
      <Rect x="82" y="32" width="7" height="6" rx="1" fill={windowColor} opacity={0.9} />
      <Rect x="69" y="44" width="7" height="6" rx="1" fill={windowColor} opacity={0.9} />
      <Rect x="82" y="44" width="7" height="6" rx="1" fill={windowColor} opacity={0.9} />
      <Rect x="69" y="56" width="7" height="6" rx="1" fill={windowColor} opacity={0.9} />
      <Rect x="82" y="56" width="7" height="6" rx="1" fill={windowColor} opacity={0.9} />

      {/* 4. Right Building (Tiered) */}
      <Rect
        x="104"
        y="56"
        width="26"
        height="48"
        rx="2"
        fill={buildingSecondary}
      />
      {/* Right building windows */}
      <Rect x="109" y="64" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="119" y="64" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="109" y="75" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />
      <Rect x="119" y="75" width="6" height="5" rx="1" fill={windowColor} opacity={0.8} />

      {/* 5. Blue Checkmark integrated into the road curve */}
      <Path
        d="M 50 80 L 74 102 L 138 34"
        stroke={checkColor}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

  if (!showWordmark) {
    return <View style={[styles.markContainer, style]}>{Mark}</View>;
  }

  // Typography scale based on icon size unless explicitly overridden
  const titleFontSize = wordmarkFontSize ?? (iconSize >= 50 ? 28 : iconSize >= 36 ? 20 : 16);
  const taglineFontSize = Math.max(9, Math.round(titleFontSize * 0.44));

  if (layout === 'vertical') {
    return (
      <View style={[styles.verticalContainer, style]}>
        {Mark}
        <View style={styles.verticalTextWrapper}>
          <Text style={[styles.wordmarkTitle, { color: textPrimary, fontSize: titleFontSize }]}>
            Civic<Text style={{ color: checkColor }}>Care</Text>
          </Text>
          {showTagline && (
            <Text style={[styles.tagline, { color: textMuted, fontSize: taglineFontSize }]}>
              Report · Track · Resolve
            </Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.horizontalContainer, style]}>
      {Mark}
      <View style={styles.horizontalTextWrapper}>
        <Text style={[styles.wordmarkTitle, { color: textPrimary, fontSize: titleFontSize }]}>
          Civic<Text style={{ color: checkColor }}>Care</Text>
        </Text>
        {showTagline && (
          <Text style={[styles.tagline, { color: textMuted, fontSize: taglineFontSize }]}>
            Report · Track · Resolve
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  markContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  horizontalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  horizontalTextWrapper: {
    justifyContent: 'center',
  },
  verticalContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  verticalTextWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  wordmarkTitle: {
    fontFamily: Typography.logoBold,
    letterSpacing: -0.4,
    includeFontPadding: false,
  },
  tagline: {
    fontFamily: Typography.semiBold,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});

