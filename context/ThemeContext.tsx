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
  background: '#f8fafc',
  surface: '#ffffff',
  text: '#0f172a',
  secondaryText: '#64748b',
  primary: '#2563eb',
  primaryLight: '#3B82F6',
  secondary: '#0f172a',
  secondaryCard: '#f1f5f9',
  border: '#e2e8f0',
  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
  card: '#ffffff',
};

const darkColors: ThemeColors = {
  background: '#020617',
  surface: '#0F172A',
  text: '#F8FAFC',
  secondaryText: '#94A3B8',
  primary: '#2563EB',
  primaryLight: '#3B82F6',
  secondary: '#3B82F6',
  secondaryCard: '#1E293B',
  border: 'rgba(255, 255, 255, 0.08)',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  card: '#0F172A',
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
