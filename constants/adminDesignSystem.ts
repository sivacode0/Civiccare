import { StyleSheet } from 'react-native';

// Reference Image Extracted Design Tokens (Dark Theme with Vibrant Orange Accents)
export const AdminDesignTokens = {
  colors: {
    // Backgrounds & Surfaces (Reference exact match: Dark Charcoal / Black)
    background: '#121214',      // Deep Charcoal Base
    surface: '#1E1E22',         // Dark Card Surface
    surfaceSubtle: '#26262B',   // Dark Accent Card / Row
    surfaceBorder: '#2E2E34',   // Card Border
    
    // Text Hierarchy
    text: '#FFFFFF',            // Crisp White Headings & Titles
    textMuted: '#A1A1AA',       // Zinc 400 Light Gray Metadata
    textInverted: '#121214',    // Dark text for bright orange surfaces
    
    // Primary Brand & Action (Reference exact match: Warm Vibrant Orange #FF5500)
    primary: '#FF5500',         // Vibrant Orange Primary Accent & CTA
    primaryHover: '#E04B00',
    primarySoft: 'rgba(255, 85, 0, 0.15)', // Orange Soft Highlight Background
    
    // Featured Alert Card (Reference exact match: Solid Orange background with Dark button inside)
    featuredCardBg: '#FF5500',
    featuredCardText: '#FFFFFF',
    featuredCardBtnBg: '#121214',
    featuredCardBtnText: '#FFFFFF',

    // Secondary & Utility
    secondary: '#2A2A30',       // Dark Secondary Button
    secondaryText: '#E4E4E7',
    border: '#2A2A30',          // Subtle Border
    
    // Status Colors (Reference locked)
    success: '#10B981',         // Emerald
    successSoft: 'rgba(16, 185, 129, 0.15)',
    warning: '#F59E0B',         // Amber
    warningSoft: 'rgba(245, 158, 11, 0.15)',
    
    // Emergency / Critical (Orange-Red Accent)
    critical: '#FF5500',        // Emergency Orange Accent
    criticalSoft: 'rgba(255, 85, 0, 0.16)', // Light Orange Tint for Alert Banner
    criticalBorder: 'rgba(255, 85, 0, 0.4)',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 16, // Default mobile page padding
    lg: 24, // Desktop padding & section gap
    xl: 32,
  },
  
  radius: {
    sm: 8,
    md: 14,
    lg: 20,     // Card corner radius matching reference
    pill: 9999, // Pill shape buttons matching reference
  },
  
  touchHeight: 44, // Minimum 44px touch target height
};

export const AdminTypography = StyleSheet.create({
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: AdminDesignTokens.colors.text,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: AdminDesignTokens.colors.textMuted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: AdminDesignTokens.colors.text,
    letterSpacing: -0.3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AdminDesignTokens.colors.text,
  },
  numberAccent: {
    fontSize: 26,
    fontWeight: '900',
    color: AdminDesignTokens.colors.primary,
    letterSpacing: -0.5,
  },
  body: {
    fontSize: 14,
    fontWeight: '400',
    color: '#D4D4D8',
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500',
    color: AdminDesignTokens.colors.textMuted,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
  },
});

export const AdminButtons = StyleSheet.create({
  primary: {
    height: AdminDesignTokens.touchHeight,
    backgroundColor: AdminDesignTokens.colors.primary,
    paddingHorizontal: 20,
    borderRadius: AdminDesignTokens.radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  secondary: {
    height: AdminDesignTokens.touchHeight,
    backgroundColor: AdminDesignTokens.colors.secondary,
    borderWidth: 1,
    borderColor: AdminDesignTokens.colors.border,
    paddingHorizontal: 18,
    borderRadius: AdminDesignTokens.radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  danger: {
    height: AdminDesignTokens.touchHeight,
    backgroundColor: AdminDesignTokens.colors.primary,
    paddingHorizontal: 18,
    borderRadius: AdminDesignTokens.radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  dangerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  ghost: {
    height: AdminDesignTokens.touchHeight,
    paddingHorizontal: 14,
    borderRadius: AdminDesignTokens.radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  ghostText: {
    color: AdminDesignTokens.colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});
