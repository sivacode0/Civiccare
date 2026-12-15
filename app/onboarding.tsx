import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Button from '../components/Button';
import CivicCareLogo from '../components/CivicCareLogo';
import { useRouter } from 'expo-router';
import { FileText, MapPin, CheckCircle } from 'lucide-react-native';

export default function Onboarding() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const ONBOARDING_SCREENS = [
    {
      title: 'Report Civic Issues Easily',
      description: 'Capture photos, choose the appropriate category, and submit civic complaints such as road damage, garbage, or faulty street lights directly to municipal authorities.',
      icon: FileText,
      iconColor: Colors.primaryLight,
    },
    {
      title: 'GPS Location & Emergency Alerts',
      description: 'Attach photos, auto-detect GPS location, and report urgent municipal hazards directly to response teams.',
      icon: MapPin,
      iconColor: '#3B82F6',
    },
    {
      title: 'Track Until Resolved',
      description: 'Follow transparent complaint resolution timelines with live notifications and real status tracking from submission to sign-off.',
      icon: CheckCircle,
      iconColor: Colors.success,
    },
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const { completeOnboarding } = useAuth();
  const router = useRouter();

  const handleNext = async () => {
    if (currentIndex < ONBOARDING_SCREENS.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      await handleFinish();
    }
  };

  const handleSkip = async () => {
    await handleFinish();
  };

  const handleFinish = async () => {
    await completeOnboarding();
    router.replace('/login');
  };

  const currentScreen = ONBOARDING_SCREENS[currentIndex];
  const IconComponent = currentScreen.icon;

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header Row with Logo */}
      <View style={styles.header}>
        <CivicCareLogo size={32} showWordmark={true} />
        {currentIndex < ONBOARDING_SCREENS.length - 1 ? (
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <IconComponent size={48} color={currentScreen.iconColor} />
        </View>

        <Text style={styles.title}>{currentScreen.title}</Text>
        <Text style={styles.description}>{currentScreen.description}</Text>
      </View>

      {/* Footer Navigation Area */}
      <View style={styles.footer}>
        {/* Progress Indicator Dots */}
        <View style={styles.dotsRow}>
          {ONBOARDING_SCREENS.map((_, index) => (
            <View 
              key={index} 
              style={[
                styles.dot, 
                index === currentIndex ? styles.activeDot : null
              ]} 
            />
          ))}
        </View>

        {/* Action Button */}
        <Button 
          title={currentIndex === ONBOARDING_SCREENS.length - 1 ? 'Get Started' : 'Continue'} 
          onPress={handleNext} 
          style={styles.actionBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  skipText: {
    color: Colors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 14,
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    gap: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  activeDot: {
    width: 24,
    backgroundColor: Colors.primaryLight,
  },
  actionBtn: {
    width: '100%',
  },
});
