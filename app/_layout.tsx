import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Slot, ErrorBoundary as ExpoErrorBoundary, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { MapPin, Sparkles } from 'lucide-react-native';
import type * as NotificationsType from 'expo-notifications';

function SplashScreenView() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <View style={styles.splashContainer}>
      <View style={styles.glow1} />
      <View style={styles.glow2} />
      
      <View style={styles.logoWrapper}>
        <View style={styles.iconBg}>
          <MapPin size={48} color="#ffffff" />
          <View style={styles.sparkle}>
            <Sparkles size={24} color="#FACC15" />
          </View>
        </View>
        <Text style={styles.title}>CivicCare</Text>
        <Text style={styles.tagline}>Smart AI-Powered Civic Complaint Management</Text>
      </View>
      
      <ActivityIndicator size="large" color={Colors.primaryLight} style={styles.loader} />
    </View>
  );
}

function NavigationHandler() {
  const router = useRouter();
  const segments = useSegments();
  const { isLanguageLoaded, languageInitialized } = useLanguage();
  
  useEffect(() => {
    if (isLanguageLoaded && !languageInitialized && segments[0] !== 'language-setup') {
      router.replace('/language-setup');
    }
  }, [isLanguageLoaded, languageInitialized, segments]);

  useEffect(() => {
    const isExpoGoAndroid =
      Platform.OS === 'android' &&
      require('expo-constants').default.executionEnvironment === 'storeClient';

    if (isExpoGoAndroid) {
      return;
    }

    let responseListener: any;
    try {
      const Notifications = require('expo-notifications') as typeof NotificationsType;
      responseListener = Notifications.addNotificationResponseReceivedListener(response => {
        const data = response.notification.request.content.data;
        if (data && data.complaint_id) {
          try {
            router.push({
              pathname: '/complaint-details',
              params: { id: String(data.complaint_id) }
            });
          } catch (e) {
            router.push('/history');
          }
        }
      });
    } catch (e) {
      console.warn('Failed to register notification response listener:', e);
    }

    return () => {
      if (responseListener) {
        responseListener.remove();
      }
    };
  }, [router]);

  return <Slot />;
}

function MainLayout() {
  const { loading } = useAuth();
  const { isLanguageLoaded } = useLanguage();

  if (loading || !isLanguageLoaded) {
    return <SplashScreenView />;
  }

  return <NavigationHandler />;
}

import { SafeAreaProvider } from 'react-native-safe-area-context';

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', color: 'red', marginBottom: 10 }}>Startup Error</Text>
      <Text style={{ fontSize: 14, color: '#333', textAlign: 'center', marginBottom: 20 }}>{error.message}</Text>
      <Text style={{ color: 'blue', textDecorationLine: 'underline' }} onPress={retry}>Try Again</Text>
    </View>
  );
}

import { AdminAlertProvider } from '../context/AdminAlertContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AdminAlertProvider>
              <MainLayout />
            </AdminAlertProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  glow1: {
    position: 'absolute',
    top: -100,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.primary,
    opacity: 0.15,
  },
  glow2: {
    position: 'absolute',
    bottom: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.primaryLight,
    opacity: 0.1,
  },
  logoWrapper: {
    alignItems: 'center',
    gap: 16,
  },
  iconBg: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  sparkle: {
    position: 'absolute',
    top: -10,
    right: -10,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.secondaryText,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 20,
  },
  loader: {
    position: 'absolute',
    bottom: 85,
  },
});
