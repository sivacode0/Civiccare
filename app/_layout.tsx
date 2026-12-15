import '../services/expoNotificationsPolyfill';
import React, { useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform, LogBox } from 'react-native';

LogBox.ignoreLogs([
  'SafeAreaView has been deprecated and will be removed in a future release',
]);
import { Slot, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { AdminAlertProvider } from '../context/AdminAlertContext';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CivicCareLogo from '../components/CivicCareLogo';
import { getExpoNotifications } from '../services/notificationService';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';

function SplashScreenView() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <View style={styles.splashContainer}>
      <View style={styles.logoWrapper}>
        <CivicCareLogo 
          size={68}
          layout="vertical"
          showWordmark={true}
          showTagline={true}
        />
      </View>
      <ActivityIndicator size="small" color={Colors.primaryLight} style={styles.loader} />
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
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'CivicCare';
    }
  }, [segments]);

  useEffect(() => {
    let responseListener: any;
    try {
      const Notifications = getExpoNotifications();
      if (Notifications && typeof Notifications.addNotificationResponseReceivedListener === 'function') {
        responseListener = Notifications.addNotificationResponseReceivedListener(response => {
          const data = response?.notification?.request?.content?.data;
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
      }
    } catch (e) {
      console.warn('[NOTIF LISTENER] Failed to register notification response listener:', e);
    }

    return () => {
      if (responseListener && typeof responseListener.remove === 'function') {
        responseListener.remove();
      }
    };
  }, [router]);

  return <Slot />;
}

function MainLayout({ fontsReady }: { fontsReady: boolean }) {
  const { loading } = useAuth();
  const { isLanguageLoaded } = useLanguage();

  if (loading || !isLanguageLoaded || !fontsReady) {
    return <SplashScreenView />;
  }

  return <NavigationHandler />;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlusJakartaSans_700Bold,
  });

  const fontsReady = Boolean(fontsLoaded || fontError);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AdminAlertProvider>
              <MainLayout fontsReady={fontsReady} />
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
  logoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    position: 'absolute',
    bottom: 80,
  },
});
