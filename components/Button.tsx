import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  ActivityIndicator, 
  StyleSheet, 
  ViewStyle, 
  TextStyle 
} from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  loadingLabel,
  disabled = false,
  style,
  textStyle,
}: ButtonProps) {
  const { colors: Colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const styles = React.useMemo(() => getStyles(Colors, isDark), [Colors, isDark]);

  const getButtonStyles = () => {
    switch (variant) {
      case 'secondary':
        return styles.secondaryButton;
      case 'danger':
        return styles.dangerButton;
      case 'outline':
        return styles.outlineButton;
      case 'primary':
      default:
        return styles.primaryButton;
    }
  };

  const getTextStyles = () => {
    switch (variant) {
      case 'outline':
        return styles.outlineText;
      case 'secondary':
        return styles.secondaryText;
      default:
        return styles.whiteText;
    }
  };

  const isButtonDisabled = disabled || loading;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isButtonDisabled}
      activeOpacity={0.85}
      style={[
        styles.button, 
        getButtonStyles(), 
        isButtonDisabled && styles.disabledButton, 
        style
      ]}
    >
      {loading ? (
        <>
          <ActivityIndicator 
            color={variant === 'outline' ? Colors.primaryLight : '#ffffff'} 
            size="small" 
            style={{ marginRight: loadingLabel ? 8 : 0 }} 
          />
          {loadingLabel ? (
            <Text style={[styles.text, getTextStyles(), textStyle]}>{loadingLabel}</Text>
          ) : null}
        </>
      ) : (
        <Text style={[styles.text, getTextStyles(), textStyle]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const getStyles = (Colors: any, isDark: boolean) => StyleSheet.create({
  button: {
    height: 48,
    borderRadius: 10, // Clean modest corner radius per Style 8
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  primaryButton: {
    backgroundColor: isDark ? Colors.primaryLight : Colors.primary, // #111827 in light, #3B82F6 in dark
  },
  secondaryButton: {
    backgroundColor: isDark ? Colors.surface : Colors.secondaryCard,
    borderColor: Colors.border,
  },
  dangerButton: {
    backgroundColor: Colors.error, // #B54747
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
  },
  disabledButton: {
    opacity: 0.5,
  },
  text: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  whiteText: {
    color: '#ffffff',
  },
  secondaryText: {
    color: Colors.text,
  },
  outlineText: {
    color: Colors.primaryLight,
  },
});
