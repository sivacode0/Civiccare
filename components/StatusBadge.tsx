import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ComplaintStatus } from '../types/complaint';

interface StatusBadgeProps {
  status: ComplaintStatus;
  style?: ViewStyle;
}

export default function StatusBadge({ status, style }: StatusBadgeProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const getBadgeColors = () => {
    switch (status) {
      case 'Submitted':
        return { bg: 'rgba(59, 130, 246, 0.1)', text: Colors.primaryLight };
      case 'Under Review':
        return { bg: 'rgba(245, 158, 11, 0.1)', text: Colors.warning };
      case 'Assigned':
        return { bg: 'rgba(139, 92, 246, 0.1)', text: '#A78BFA' };
      case 'In Progress':
        return { bg: 'rgba(59, 130, 246, 0.2)', text: '#60A5FA' };
      case 'Resolved':
        return { bg: 'rgba(34, 197, 94, 0.1)', text: Colors.success };
      case 'Rejected':
        return { bg: 'rgba(239, 68, 68, 0.1)', text: Colors.error };
      default:
        return { bg: 'rgba(148, 163, 184, 0.1)', text: Colors.secondaryText };
    }
  };

  const { bg, text } = getBadgeColors();

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: text }]}>
        {status}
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
