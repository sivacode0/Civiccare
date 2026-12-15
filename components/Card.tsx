import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  variant?: 'primary' | 'secondary';
}

export default function Card({
  children,
  style,
  onPress,
  variant = 'primary',
}: CardProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const containerStyle = [
    styles.card,
    variant === 'secondary' ? styles.secondaryCard : styles.primaryCard,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} style={containerStyle as any} activeOpacity={0.8}>
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={containerStyle}>
      {children}
    </View>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  card: {
    borderRadius: 12, // Modest corner radius per Style 8
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  primaryCard: {
    backgroundColor: Colors.surface, // Clean white in light, secondary navy in dark
  },
  secondaryCard: {
    backgroundColor: Colors.secondaryCard,
  },
});
