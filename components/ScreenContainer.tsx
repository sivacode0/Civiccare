import React from 'react';
import { View, StyleSheet, ScrollView, Platform, KeyboardAvoidingView, ViewStyle, ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWindowDimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  contentContainerStyle?: ViewStyle;
  style?: ViewStyle;
  noBottomInset?: boolean;
  refreshControl?: ScrollViewProps['refreshControl'];
}

export default function ScreenContainer({ 
  children, 
  scrollable = true, 
  contentContainerStyle, 
  style,
  noBottomInset = false,
  refreshControl,
}: ScreenContainerProps) {
  let insets = { top: 0, bottom: 0, left: 0, right: 0 };
  try {
    insets = useSafeAreaInsets();
  } catch (e) {
    // SafeAreaProvider not available - use defaults
  }
  const { width } = useWindowDimensions();
  const { colors: Colors } = useTheme();

  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const isTabletWeb = isWeb && width >= 600 && width < 768;
  const horizontalPadding = isDesktopWeb ? 32 : isTabletWeb ? 24 : 16;
  const maxWidth = 1100;

  const containerStyles = [
    styles.container,
    { backgroundColor: Colors.background },
    { paddingTop: insets.top },
    !noBottomInset && { paddingBottom: insets.bottom },
    style
  ];

  const contentStyles: ViewStyle[] = [
    styles.content,
    { paddingHorizontal: isMobileApp ? 16 : horizontalPadding },
    isDesktopWeb ? { alignSelf: 'center' as const, width: '100%' as const, maxWidth } : { width: '100%' as const },
    contentContainerStyle || {},
  ];

  if (scrollable) {
    return (
      <View style={containerStyles}>
        <KeyboardAvoidingView 
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        >
          <ScrollView 
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={contentStyles}
            refreshControl={refreshControl}
            style={{ width: '100%' }}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={containerStyles}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        <View style={[
          ...contentStyles, 
          { flex: 1 },
          isDesktopWeb ? { width: '100%', maxWidth, alignSelf: 'center' } : { width: '100%' }
        ]}>
          {children}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  keyboardView: {
    flex: 1,
    width: '100%',
  },
  content: {
    paddingVertical: 16,
  }
});
