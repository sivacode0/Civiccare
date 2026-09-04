import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark';

interface ThemeColors {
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
}

const lightColors: ThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  secondaryText: '#475569',
  primary: '#0F766E', // Teal 700
  primaryLight: '#14B8A6', // Teal 500
  secondary: '#0F172A',
  secondaryCard: '#F1F5F9',
  border: '#E2E8F0',
  success: '#10B981', // Emerald 500
  warning: '#F59E0B', // Amber 500
  error: '#EF4444', // Red 500
  card: '#FFFFFF',
};

const darkColors: ThemeColors = {
  background: '#0B1120',
  surface: '#1E293B',
  text: '#F8FAFC',
  secondaryText: '#94A3B8',
  primary: '#14B8A6', // Teal 500
  primaryLight: '#2DD4BF', // Teal 400
  secondary: '#38BDF8', // Light Blue 400
  secondaryCard: '#1E293B',
  border: 'rgba(255, 255, 255, 0.1)',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#F87171',
  card: '#1E293B',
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
  const [theme, setTheme] = useState<Theme>('dark'); // Defaulting to Dark Mode per request
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem('civiccare_theme');
        if (storedTheme === 'light' || storedTheme === 'dark') {
          setTheme(storedTheme);
        } else if (systemColorScheme) {
          setTheme(systemColorScheme);
        }
      } catch (e) {
        // Fallback to dark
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
