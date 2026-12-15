import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { ComplaintStatus } from '../types/complaint';
import { Typography } from '../constants/theme';
import { getStatusPresentation } from '../utils/complaintPresentation';

interface StatusBadgeProps {
  status?: ComplaintStatus | string | null;
  style?: ViewStyle;
  variant?: 'default' | 'web';
}

export default function StatusBadge({ status, style, variant = 'default' }: StatusBadgeProps) {
  const { label, bg, text, border } = getStatusPresentation(status, variant);

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bg, borderColor: border },
        style,
      ]}
    >
      <Text style={[styles.text, { color: text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  text: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
