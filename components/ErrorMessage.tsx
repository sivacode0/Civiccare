import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { AlertCircle } from 'lucide-react-native';
import Button from './Button';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <AlertCircle size={24} color={Colors.error} />
        <Text style={styles.text}>{message}</Text>
      </View>
      {onRetry && (
        <Button 
          title="Retry" 
          onPress={onRetry} 
          variant="outline" 
          style={styles.retryBtn} 
          textStyle={styles.retryTxt}
        />
      )}
    </View>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.15)',
    marginVertical: 12,
    alignItems: 'center',
    gap: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  text: {
    flex: 1,
    color: Colors.error,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  retryBtn: {
    height: 36,
    paddingHorizontal: 16,
    borderColor: Colors.error,
    borderRadius: 8,
  },
  retryTxt: {
    fontSize: 13,
    color: Colors.error,
  },
});
