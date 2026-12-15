import { ViewStyle } from 'react-native';

export const Typography = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  logoBold: 'PlusJakartaSans_700Bold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 6,
  md: 8,
  card: 12,
  lg: 12,
  pill: 999,
} as const;

export const Shadows: { card: ViewStyle; subtle: ViewStyle } = {
  card: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  subtle: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
};

export const CivicPalette = {
  background: '#F6F8FB',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  border: '#E3E8EF',
  text: '#101828',
  secondaryText: '#5B6577',
  primary: '#1D4ED8',
  primaryLight: '#1D4ED8',
  primarySoft: 'rgba(29, 78, 216, 0.08)',
  secondary: '#1E293B',
  secondaryCard: '#EEF2F7',
  success: '#15803D',
  warning: '#B45309',
  error: '#C62828',
  errorSoft: 'rgba(198, 40, 40, 0.08)',
  charcoal: '#101828',
  navy: '#1E293B',
  mutedBlue: '#1D4ED8',
  secondaryBlue: '#5B6577',
} as const;

export const CivicDarkPalette = {
  background: '#0F172A',
  surface: '#1E293B',
  card: '#1E293B',
  border: '#334155',
  text: '#F8FAFC',
  secondaryText: '#94A3B8',
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primarySoft: 'rgba(59, 130, 246, 0.14)',
  secondary: '#475569',
  secondaryCard: '#172033',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  errorSoft: 'rgba(239, 68, 68, 0.14)',
  charcoal: '#0F172A',
  navy: '#1E293B',
  mutedBlue: '#3B82F6',
  secondaryBlue: '#94A3B8',
} as const;
