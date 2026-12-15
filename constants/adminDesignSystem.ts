import { StyleSheet } from 'react-native';

// Style 8 Admin Design System: Black + Off-White + Muted Blue
export const AdminDesignTokens = {
  colors: {
    // Backgrounds & Surfaces
    background: '#F3F4F6',        // Main Off-White background
    surface: '#FFFFFF',           // Crisp White card surface
    surfaceSubtle: '#F9FAFB',     // Subtle table row / card background
    surfaceBorder: '#E2E6EB',     // Subtle thin border
    
    // Text Hierarchy
    text: '#111827',              // Primary Charcoal
    textMuted: '#4E6B8A',         // Secondary Blue Muted metadata
    textInverted: '#FFFFFF',      // White text for dark surfaces
    
    // Primary Brand & Action (Style 8: Muted Blue #3B82F6 & Primary Charcoal #111827)
    primary: '#111827',           // Primary Charcoal
    primaryHover: '#1F2A44',      // Secondary Navy
    primaryAccent: '#3B82F6',     // Muted Blue Accent
    primarySoft: 'rgba(59, 130, 246, 0.10)', // Muted blue soft highlight
    
    // Featured Alert Card
    featuredCardBg: '#1F2A44',
    featuredCardText: '#FFFFFF',
    featuredCardBtnBg: '#3B82F6',
    featuredCardBtnText: '#FFFFFF',

    // Secondary & Utility
    secondary: '#FFFFFF',
    secondaryText: '#111827',
    border: '#E2E6EB',            // Thin border
    
    // Status Colors (Style 8 restrained palette)
    success: '#2E7D5B',           // Success
    successSoft: 'rgba(46, 125, 91, 0.12)',
    warning: '#D69E36',           // Warning
    warningSoft: 'rgba(214, 158, 54, 0.12)',
    
    // Critical / Emergency
    critical: '#B54747',          // Error / Critical Red
    criticalSoft: 'rgba(181, 71, 71, 0.12)',
    criticalBorder: 'rgba(181, 71, 71, 0.35)',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 16, // Default mobile page padding
    lg: 24, // Desktop padding & section gap
    xl: 32,
  },
  
  radius: {
    xs: 4,
    sm: 6,
    md: 10,     // Modest corner radius per Style 8
    lg: 14,     // Card corner radius
    pill: 20,   // Modest pill for status badges only
  },
  
  touchHeight: 44, // Minimum 44px touch target height
};

export const AdminTypography = StyleSheet.create({
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: AdminDesignTokens.colors.text,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: AdminDesignTokens.colors.textMuted,
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: AdminDesignTokens.colors.text,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AdminDesignTokens.colors.text,
  },
  numberAccent: {
    fontSize: 26,
    fontWeight: '800',
    color: AdminDesignTokens.colors.primaryAccent,
    letterSpacing: -0.5,
  },
  body: {
    fontSize: 13,
    fontWeight: '400',
    color: '#374151',
    lineHeight: 19,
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
    paddingHorizontal: 18,
    borderRadius: AdminDesignTokens.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondary: {
    height: AdminDesignTokens.touchHeight,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: AdminDesignTokens.colors.border,
    paddingHorizontal: 16,
    borderRadius: AdminDesignTokens.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryText: {
    color: AdminDesignTokens.colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  danger: {
    height: AdminDesignTokens.touchHeight,
    backgroundColor: AdminDesignTokens.colors.critical,
    paddingHorizontal: 16,
    borderRadius: AdminDesignTokens.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  dangerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  ghost: {
    height: AdminDesignTokens.touchHeight,
    paddingHorizontal: 12,
    borderRadius: AdminDesignTokens.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  ghostText: {
    color: AdminDesignTokens.colors.primaryAccent,
    fontSize: 13,
    fontWeight: '700',
  },
});
