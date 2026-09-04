import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ComplaintStatus } from '../types/complaint';

interface StatusBadgeProps {
  status: ComplaintStatus | string;
  style?: ViewStyle;
}

export default function StatusBadge({ status, style }: StatusBadgeProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const getBadgeColors = () => {
    const norm = status ? status.toString().toUpperCase().replace(/ /g, '_') : '';
    switch (norm) {
      case 'SUBMITTED':
        return { bg: 'rgba(59, 130, 246, 0.15)', text: Colors.primaryLight };
      case 'UNDER_REVIEW':
        return { bg: 'rgba(139, 92, 246, 0.15)', text: '#A78BFA' };
      case 'ASSIGNED':
        return { bg: 'rgba(99, 102, 241, 0.15)', text: '#818CF8' };
      case 'IN_PROGRESS':
        return { bg: 'rgba(245, 158, 11, 0.15)', text: Colors.warning };
      case 'RESOLVED':
        return { bg: 'rgba(34, 197, 94, 0.15)', text: Colors.success };
      case 'REJECTED':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: Colors.error };
      default:
        return { bg: 'rgba(148, 163, 184, 0.15)', text: Colors.secondaryText };
    }
  };

  const { bg, text } = getBadgeColors();
  const displayLabel = status ? status.toString().replace(/_/g, ' ') : '';

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: text }]}>
        {displayLabel}
      </Text>
    </View>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
