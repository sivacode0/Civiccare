import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { LanguageCode } from '../utils/translations';
import Button from '../components/Button';
import { useRouter } from 'expo-router';
import { MapPin, Check, Sparkles } from 'lucide-react-native';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
] as const;

export default function LanguageSetup() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  
  const { completeLanguageSetup } = useLanguage();
  const router = useRouter();
  
  const [selectedLang, setSelectedLang] = useState<LanguageCode>('en');

  const handleContinue = async () => {
    // If they haven't selected anything, fallback to english
    const langToSave = selectedLang || 'en';
    await completeLanguageSetup(langToSave);
    router.replace('/login');
  };

  const handleSkip = async () => {
    await completeLanguageSetup('en');
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.logoWrapper}>
          <View style={styles.iconBg}>
            <MapPin size={40} color="#ffffff" />
            <View style={styles.sparkle}>
              <Sparkles size={20} color="#FACC15" />
            </View>
          </View>
        </View>

        <Text style={styles.title}>Choose Your Language</Text>
        <Text style={styles.subtitle}>
          Select your preferred language for CivicCare.
        </Text>

        <View style={styles.listContainer}>
          {LANGUAGES.map((item) => {
            const isSelected = selectedLang === item.code;
            return (
              <TouchableOpacity
                key={item.code}
                style={[
                  styles.langOption,
                  isSelected && styles.langOptionActive
                ]}
                onPress={() => setSelectedLang(item.code as LanguageCode)}
                activeOpacity={0.7}
              >
                <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
                <Text style={[
                  styles.langOptionText,
                  isSelected && styles.langOptionTextActive
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.actions}>
          <Button 
            title="Continue" 
            onPress={handleContinue} 
            style={styles.continueBtn}
          />
          <TouchableOpacity onPress={handleSkip} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={styles.skipText}>Skip / Use English</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  logoWrapper: {
    marginBottom: 32,
  },
  iconBg: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  sparkle: {
    position: 'absolute',
    top: -8,
    right: -8,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.secondaryText,
    textAlign: 'center',
    marginBottom: 40,
    maxWidth: '80%',
    lineHeight: 22,
  },
  listContainer: {
    width: '100%',
    maxWidth: 400,
    gap: 12,
    marginBottom: 40,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  langOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(37, 99, 235, 0.04)',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.secondaryText,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  radioOuterActive: {
    borderColor: Colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  langOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  langOptionTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  actions: {
    width: '100%',
    maxWidth: 400,
    gap: 16,
    alignItems: 'center',
  },
  continueBtn: {
    width: '100%',
  },
  skipBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.secondaryText,
  }
});
