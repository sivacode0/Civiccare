import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CivicPalette, CivicDarkPalette } from '../constants/theme';

export type Theme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  secondaryText: string;
  primary: string;
  primaryLight: string;
  secondary: string;
  secondaryCard: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  card: string;
  charcoal: string;
  navy: string;
  mutedBlue: string;
  secondaryBlue: string;
}

export const lightColors: ThemeColors = {
  ...CivicPalette,
};

export const darkColors: ThemeColors = {
  ...CivicDarkPalette,
};

interface ThemeContextType {
  theme: Theme;
  colors: ThemeColors;
  toggleTheme: () => void;
  setThemeMode: (mode: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [theme, setTheme] = useState<Theme>('light'); // Default to light mode for crisp Off-White + Charcoal
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem('civiccare_theme');
        if (storedTheme === 'light' || storedTheme === 'dark') {
          setTheme(storedTheme);
        } else if (systemColorScheme === 'light' || systemColorScheme === 'dark') {
          setTheme(systemColorScheme);
        }
      } catch (e) {
        // Fallback to light
      } finally {
        setIsLoaded(true);
      }
    };
    loadTheme();
  }, [systemColorScheme]);

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    try {
      await AsyncStorage.setItem('civiccare_theme', newTheme);
    } catch (e) {}
  };

  const setThemeMode = async (mode: Theme) => {
    setTheme(mode);
    try {
      await AsyncStorage.setItem('civiccare_theme', mode);
    } catch (e) {}
  };

  const colors = theme === 'light' ? lightColors : darkColors;

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
