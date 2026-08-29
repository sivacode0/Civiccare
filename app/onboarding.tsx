import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Button from '../components/Button';
import { useRouter } from 'expo-router';
import { AlertCircle, BrainCircuit, ShieldAlert } from 'lucide-react-native';

export default function Onboarding() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const ONBOARDING_SCREENS = [
    {
      title: 'Report Problems Easily',
      description: 'Capture and submit civic complaints such as road damage, water leaks, or overflowing garbage directly to authorities in seconds.',
      icon: ShieldAlert,
      iconColor: Colors.primaryLight,
    },
    {
      title: 'Smart AI Analysis',
      description: 'Our advanced AI automatically analyzes complaints to determine categories, priority levels, and routes them to the correct department.',
      icon: BrainCircuit,
      iconColor: Colors.success,
    },
    {
      title: 'Track Until Resolved',
      description: 'Receive real-time notifications on status updates, inspector allocations, and track the progress on a timeline until resolution.',
      icon: AlertCircle,
      iconColor: Colors.warning,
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
      {/* Top Header Row */}
      <View style={styles.header}>
        {currentIndex < ONBOARDING_SCREENS.length - 1 ? (
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: 'rgba(255, 255, 255, 0.03)', borderColor: Colors.border }]}>
          <IconComponent size={64} color={currentScreen.iconColor} />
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
          title={currentIndex === ONBOARDING_SCREENS.length - 1 ? 'Get Started' : 'Next'} 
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
    height: 60,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 24,
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 16,
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 32,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.secondaryCard,
  },
  activeDot: {
    width: 24,
    backgroundColor: Colors.primaryLight,
  },
  actionBtn: {
    width: '100%',
  },
});
