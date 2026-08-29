import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, LanguageCode } from '../utils/translations';

interface LanguageContextType {
  lang: LanguageCode;
  t: (key: keyof typeof translations['en']) => string;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  isLanguageLoaded: boolean;
  languageInitialized: boolean;
  completeLanguageSetup: (lang: LanguageCode) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>('en');
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);
  const [languageInitialized, setLanguageInitialized] = useState(false);

  useEffect(() => {
    const initLanguage = async () => {
      try {
        const migrated = await AsyncStorage.getItem('civiccare_language_migrated_v3');
        if (!migrated) {
          // Clear legacy language to enforce the new first-launch setup
          await AsyncStorage.removeItem('civiccare_language');
          await AsyncStorage.setItem('civiccare_language_migrated_v3', 'true');
          setIsLanguageLoaded(true);
          return;
        }

        const storedLang = await AsyncStorage.getItem('civiccare_language');
        if (storedLang) {
          setLanguageInitialized(true);
          if (Object.keys(translations).includes(storedLang)) {
            setLangState(storedLang as LanguageCode);
          }
        }
      } catch (err) {
        console.error('Failed to initialize language:', err);
      } finally {
        setIsLanguageLoaded(true);
      }
    };
    
    initLanguage();
  }, []);

  const setLanguage = async (newLang: LanguageCode) => {
    setLangState(newLang);
    await AsyncStorage.setItem('civiccare_language', String(newLang));
  };

  const completeLanguageSetup = async (newLang: LanguageCode) => {
    setLangState(newLang);
    setLanguageInitialized(true);
    await AsyncStorage.setItem('civiccare_language', String(newLang));
  };

  const t = (key: keyof typeof translations['en']): string => {
    return (translations[lang] as any)[key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, t, setLanguage, isLanguageLoaded, languageInitialized, completeLanguageSetup }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
