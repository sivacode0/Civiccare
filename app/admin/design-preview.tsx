import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ShieldCheck, 
  Menu, 
  Bell, 
  AlertOctagon, 
  Users, 
  FileText, 
  Clock, 
  CheckCircle, 
  TrendingUp, 
  ArrowRight, 
  MapPin, 
  Calendar, 
  Layers, 
  X, 
  LogOut, 
  LayoutDashboard, 
  Volume2
} from 'lucide-react-native';
import { AdminDesignTokens, AdminTypography, AdminButtons } from '../../constants/adminDesignSystem';

// Realistic CivicCare Data Structure
const mockIncidents = [
  {
    id: 19,
    complaint_number: 'EC-2026-000019',
    title: 'Water Main Burst Near Civic Hospital',
    category: 'Infrastructure',
    location: '4th Avenue & Main Street',
    description: 'High pressure water leak flooding lower road. Immediate municipal repair required.',
    priority: 'CRITICAL',
    timestamp: new Date().toISOString(),
    critical_alert_acknowledged: false,
    citizen: {
      id: 102,
      full_name: 'Super Admin',
      phone: '0000000000',
      email: 'admin@civiccare.org',
    },
  },
  {
    id: 18,
    complaint_number: 'EC-2026-000018',
    title: 'Traffic Signal Power Failure',
    category: 'Public Safety',
    location: 'Central Plaza Intersection',
    description: 'Major junction signals inactive causing gridlock.',
    priority: 'CRITICAL',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    critical_alert_acknowledged: true,
    critical_alert_acknowledged_at: new Date(Date.now() - 1800000).toISOString(),
    citizen: {
      id: 105,
      full_name: 'Sarah Connor',
      phone: '+1 555-0199',
      email: 'sarah.c@city.org',
    },
  },
];

export default function DesignPreviewScreen() {
  const [activeTab, setActiveTab] = useState<'mobile-dash' | 'mobile-incidents' | 'mobile-drawer' | 'desktop-dash' | 'desktop-incidents'>('mobile-dash');
  const [filterMode, setFilterMode] = useState<'ALL' | 'UNACKNOWLEDGED' | 'ACKNOWLEDGED'>('UNACKNOWLEDGED');

  return (
    <SafeAreaView style={styles.container}>
      {/* Design System Reference Selector */}
      <View style={styles.controlHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={20} color={AdminDesignTokens.colors.primary} />
          <Text style={styles.controlTitle}>CivicCare Reference-Locked Design Preview</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'mobile-dash' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('mobile-dash')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'mobile-dash' && styles.tabBtnTextActive]}>A. Mobile Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'mobile-incidents' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('mobile-incidents')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'mobile-incidents' && styles.tabBtnTextActive]}>B. Mobile Critical Incidents</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'mobile-drawer' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('mobile-drawer')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'mobile-drawer' && styles.tabBtnTextActive]}>C. Mobile Navigation Drawer</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'desktop-dash' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('desktop-dash')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'desktop-dash' && styles.tabBtnTextActive]}>D. Desktop Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'desktop-incidents' && styles.tabBtnActive]} 
            onPress={() => setActiveTab('desktop-incidents')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'desktop-incidents' && styles.tabBtnTextActive]}>E. Desktop Critical Incidents</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Main Reference Canvas */}
      <View style={styles.previewCanvas}>
        {activeTab === 'mobile-dash' && <MobileDashboardView />}
        {activeTab === 'mobile-incidents' && <MobileCriticalIncidentsView filterMode={filterMode} setFilterMode={setFilterMode} />}
        {activeTab === 'mobile-drawer' && <MobileDrawerView />}
        {activeTab === 'desktop-dash' && <DesktopDashboardView />}
        {activeTab === 'desktop-incidents' && <DesktopCriticalIncidentsView />}
      </View>
    </SafeAreaView>
  );
}

// ----------------------------------------------------
// A. MOBILE DASHBOARD VIEW (Reference Match)
// ----------------------------------------------------
function MobileDashboardView() {
  return (
    <View style={styles.phoneFrame}>
      {/* Mobile Sticky Header matching Reference Header Pill */}
      <View style={styles.mobileHeader}>
        <TouchableOpacity style={styles.iconTouchBtn}>
          <Menu size={20} color={AdminDesignTokens.colors.text} />
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={18} color={AdminDesignTokens.colors.primary} />
          <Text style={styles.mobileHeaderBrand}>CivicCare</Text>
        </View>
        <TouchableOpacity style={styles.iconTouchBtn}>
          <Bell size={18} color={AdminDesignTokens.colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: AdminDesignTokens.spacing.md, gap: 20 }}>
        {/* Hero Section Title matching Reference Headline */}
        <View>
          <Text style={AdminTypography.pageTitle}>Municipal Command</Text>
          <Text style={AdminTypography.pageSubtitle}>Real-Time City Operations & Emergency Status</Text>
        </View>

        {/* Featured Alert Card (Reference Solid Orange Card with Dark Button) */}
        <View style={styles.featuredAlertCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.featuredBadgeText}>CRITICAL EMERGENCY</Text>
            <View style={styles.featuredPillDot} />
          </View>

          <Text style={styles.featuredCardTitle}>Water Main Burst Near Civic Hospital</Text>
          <Text style={styles.featuredCardDesc}>High pressure leak on 4th Avenue. Immediate municipal dispatch required.</Text>

          <TouchableOpacity style={styles.featuredCardBtn}>
            <Text style={styles.featuredCardBtnText}>Dispatch & Acknowledge</Text>
            <ArrowRight size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* 2x2 Metric Grid (Reference Numbered Stats Style) */}
        <View style={styles.grid2x2}>
          <View style={styles.referenceKpiCard}>
            <Text style={AdminTypography.caption}>Total Complaints</Text>
            <Text style={styles.statNumber}>1,248</Text>
          </View>
          <View style={styles.referenceKpiCard}>
            <Text style={AdminTypography.caption}>In Progress</Text>
            <Text style={styles.statNumber}>432</Text>
          </View>
          <View style={styles.referenceKpiCard}>
            <Text style={AdminTypography.caption}>Resolved</Text>
            <Text style={styles.statNumber}>816</Text>
          </View>
          <View style={styles.referenceKpiCard}>
            <Text style={AdminTypography.caption}>Citizens</Text>
            <Text style={styles.statNumber}>2,356</Text>
          </View>
        </View>

        {/* Numbered Incidents List (Reference 01, 02 Card Style) */}
        <View style={{ gap: 12 }}>
          <Text style={AdminTypography.sectionTitle}>Recent Incidents</Text>

          <View style={styles.numberedCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={AdminTypography.numberAccent}>01</Text>
              <Text style={styles.cardCodeText}>EC-2026-000019</Text>
            </View>
            <Text style={AdminTypography.cardTitle}>Water Main Burst Near Hospital</Text>
            <View style={styles.metaRow}>
              <MapPin size={13} color={AdminDesignTokens.colors.textMuted} />
              <Text style={AdminTypography.caption}>4th Avenue & Main Street</Text>
            </View>
          </View>

          <View style={styles.numberedCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={AdminTypography.numberAccent}>02</Text>
              <Text style={styles.cardCodeText}>EC-2026-000018</Text>
            </View>
            <Text style={AdminTypography.cardTitle}>Traffic Signal Power Failure</Text>
            <View style={styles.metaRow}>
              <MapPin size={13} color={AdminDesignTokens.colors.textMuted} />
              <Text style={AdminTypography.caption}>Central Plaza Intersection</Text>
            </View>
          </View>
        </View>

        {/* View All Button matching Reference Orange Pill CTA */}
        <TouchableOpacity style={AdminButtons.primary}>
          <Text style={AdminButtons.primaryText}>View All Incidents</Text>
          <ArrowRight size={16} color="#FFF" />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// ----------------------------------------------------
// B. MOBILE CRITICAL INCIDENTS VIEW (Reference Match)
// ----------------------------------------------------
function MobileCriticalIncidentsView({ filterMode, setFilterMode }: any) {
  return (
    <View style={styles.phoneFrame}>
      <View style={styles.mobileHeader}>
        <TouchableOpacity style={styles.iconTouchBtn}>
          <Menu size={20} color={AdminDesignTokens.colors.text} />
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={18} color={AdminDesignTokens.colors.primary} />
          <Text style={styles.mobileHeaderBrand}>CivicCare</Text>
        </View>
        <TouchableOpacity style={styles.iconTouchBtn}>
          <Bell size={18} color={AdminDesignTokens.colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: AdminDesignTokens.spacing.md, gap: 16 }}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={AdminTypography.pageTitle}>Critical Incidents</Text>
            <View style={styles.orangeBadge}>
              <Text style={styles.orangeBadgeText}>1 Active</Text>
            </View>
          </View>
          <Text style={AdminTypography.pageSubtitle}>Emergency Monitoring & Response</Text>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterPillRow}>
          <TouchableOpacity 
            style={[styles.filterPill, filterMode === 'UNACKNOWLEDGED' && styles.filterPillActive]}
            onPress={() => setFilterMode('UNACKNOWLEDGED')}
          >
            <Text style={[styles.filterPillText, filterMode === 'UNACKNOWLEDGED' && styles.filterPillTextActive]}>Active (1)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.filterPill, filterMode === 'ACKNOWLEDGED' && styles.filterPillActive]}
            onPress={() => setFilterMode('ACKNOWLEDGED')}
          >
            <Text style={[styles.filterPillText, filterMode === 'ACKNOWLEDGED' && styles.filterPillTextActive]}>Acknowledged (1)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.filterPill, filterMode === 'ALL' && styles.filterPillActive]}
            onPress={() => setFilterMode('ALL')}
          >
            <Text style={[styles.filterPillText, filterMode === 'ALL' && styles.filterPillTextActive]}>All (2)</Text>
          </TouchableOpacity>
        </View>

        {/* Reference Incident Card */}
        <View style={styles.referenceIncidentCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.cardCodeText}>EC-2026-000019</Text>
            <View style={styles.orangeBadge}>
              <Text style={styles.orangeBadgeText}>🚨 CRITICAL</Text>
            </View>
          </View>

          <Text style={AdminTypography.cardTitle}>Water Main Burst Near Civic Hospital</Text>

          <View style={styles.metaBlock}>
            <View style={styles.metaRow}>
              <MapPin size={14} color={AdminDesignTokens.colors.textMuted} />
              <Text style={AdminTypography.caption}>4th Avenue & Main Street</Text>
            </View>
            <View style={styles.metaRow}>
              <Layers size={14} color={AdminDesignTokens.colors.textMuted} />
              <Text style={AdminTypography.caption}>Infrastructure</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.citizenSummaryBox}>
            <Text style={styles.citizenLabel}>Citizen Reporter</Text>
            <Text style={styles.citizenNameText}>Super Admin</Text>
            <Text style={styles.citizenContactText}>0000000000</Text>
          </View>

          <View style={styles.actionButtonRow}>
            <TouchableOpacity style={[AdminButtons.secondary, { flex: 1 }]}>
              <Text style={AdminButtons.secondaryText}>Details</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[AdminButtons.primary, { flex: 2 }]}>
              <CheckCircle size={16} color="#FFF" />
              <Text style={AdminButtons.primaryText}>Acknowledge</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ----------------------------------------------------
// C. MOBILE NAVIGATION DRAWER VIEW (Reference Match)
// ----------------------------------------------------
function MobileDrawerView() {
  return (
    <View style={styles.phoneFrame}>
      <View style={styles.drawerOverlay}>
        <View style={styles.drawerSheet}>
          <View style={styles.drawerHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={24} color={AdminDesignTokens.colors.primary} />
              <View>
                <Text style={styles.drawerBrandText}>CivicCare</Text>
                <Text style={styles.drawerSubBrandText}>Admin Command</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.iconTouchBtn}>
              <X size={20} color={AdminDesignTokens.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.drawerNavList}>
            <TouchableOpacity style={[styles.drawerNavItem, styles.drawerNavItemActive]}>
              <LayoutDashboard size={18} color={AdminDesignTokens.colors.primary} />
              <Text style={[styles.drawerNavText, styles.drawerNavTextActive]}>Dashboard</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.drawerNavItem}>
              <AlertOctagon size={18} color={AdminDesignTokens.colors.primary} />
              <Text style={styles.drawerNavText}>Critical Incidents</Text>
              <View style={styles.drawerBadge}>
                <Text style={styles.drawerBadgeText}>1</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.drawerNavItem}>
              <FileText size={18} color={AdminDesignTokens.colors.textMuted} />
              <Text style={styles.drawerNavText}>Complaints</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.drawerNavItem}>
              <Users size={18} color={AdminDesignTokens.colors.textMuted} />
              <Text style={styles.drawerNavText}>Citizens</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.drawerNavItem}>
              <Bell size={18} color={AdminDesignTokens.colors.textMuted} />
              <Text style={styles.drawerNavText}>Notifications</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.drawerNavItem}>
              <TrendingUp size={18} color={AdminDesignTokens.colors.textMuted} />
              <Text style={styles.drawerNavText}>Analytics</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.drawerFooter}>
            <TouchableOpacity style={styles.drawerLogoutBtn}>
              <LogOut size={18} color={AdminDesignTokens.colors.primary} />
              <Text style={styles.drawerLogoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

// ----------------------------------------------------
// D. DESKTOP DASHBOARD VIEW (Reference Match)
// ----------------------------------------------------
function DesktopDashboardView() {
  return (
    <View style={styles.desktopFrame}>
      <View style={styles.desktopSidebar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: AdminDesignTokens.colors.border }}>
          <ShieldCheck size={26} color={AdminDesignTokens.colors.primary} />
          <View>
            <Text style={styles.drawerBrandText}>CivicCare</Text>
            <Text style={styles.drawerSubBrandText}>Admin Command</Text>
          </View>
        </View>

        <View style={{ gap: 6, marginTop: 16 }}>
          <TouchableOpacity style={[styles.drawerNavItem, styles.drawerNavItemActive]}>
            <LayoutDashboard size={18} color={AdminDesignTokens.colors.primary} />
            <Text style={[styles.drawerNavText, styles.drawerNavTextActive]}>Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.drawerNavItem}>
            <AlertOctagon size={18} color={AdminDesignTokens.colors.textMuted} />
            <Text style={styles.drawerNavText}>Critical Incidents</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.drawerNavItem}>
            <FileText size={18} color={AdminDesignTokens.colors.textMuted} />
            <Text style={styles.drawerNavText}>Complaints</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.drawerNavItem}>
            <Users size={18} color={AdminDesignTokens.colors.textMuted} />
            <Text style={styles.drawerNavText}>Citizens</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ flex: 1, padding: AdminDesignTokens.spacing.lg, gap: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={AdminTypography.pageTitle}>Dashboard</Text>
            <Text style={AdminTypography.pageSubtitle}>Municipal Operations Command Center</Text>
          </View>
          <TouchableOpacity style={AdminButtons.secondary}>
            <Volume2 size={16} color={AdminDesignTokens.colors.primary} />
            <Text style={AdminButtons.secondaryText}>Audio Alerts: ON</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.featuredAlertCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.featuredBadgeText}>CRITICAL EMERGENCY</Text>
            <Text style={styles.featuredCardDesc}>Report # EC-2026-000019</Text>
          </View>

          <Text style={styles.featuredCardTitle}>Water Main Burst Near Civic Hospital</Text>
          <Text style={styles.featuredCardDesc}>High pressure leak on 4th Avenue. Immediate municipal dispatch required.</Text>

          <TouchableOpacity style={styles.featuredCardBtn}>
            <Text style={styles.featuredCardBtnText}>Dispatch & Acknowledge</Text>
            <ArrowRight size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View style={[styles.referenceKpiCard, { flex: 1 }]}>
            <Text style={AdminTypography.caption}>Total Complaints</Text>
            <Text style={styles.statNumber}>1,248</Text>
          </View>
          <View style={[styles.referenceKpiCard, { flex: 1 }]}>
            <Text style={AdminTypography.caption}>In Progress</Text>
            <Text style={styles.statNumber}>432</Text>
          </View>
          <View style={[styles.referenceKpiCard, { flex: 1 }]}>
            <Text style={AdminTypography.caption}>Resolved</Text>
            <Text style={styles.statNumber}>816</Text>
          </View>
          <View style={[styles.referenceKpiCard, { flex: 1 }]}>
            <Text style={AdminTypography.caption}>Registered Citizens</Text>
            <Text style={styles.statNumber}>2,356</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ----------------------------------------------------
// E. DESKTOP CRITICAL INCIDENTS VIEW (Reference Match)
// ----------------------------------------------------
function DesktopCriticalIncidentsView() {
  return (
    <View style={styles.desktopFrame}>
      <View style={styles.desktopSidebar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: AdminDesignTokens.colors.border }}>
          <ShieldCheck size={26} color={AdminDesignTokens.colors.primary} />
          <View>
            <Text style={styles.drawerBrandText}>CivicCare</Text>
            <Text style={styles.drawerSubBrandText}>Admin Command</Text>
          </View>
        </View>

        <View style={{ gap: 6, marginTop: 16 }}>
          <TouchableOpacity style={styles.drawerNavItem}>
            <LayoutDashboard size={18} color={AdminDesignTokens.colors.textMuted} />
            <Text style={styles.drawerNavText}>Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.drawerNavItem, styles.drawerNavItemActive]}>
            <AlertOctagon size={18} color={AdminDesignTokens.colors.primary} />
            <Text style={[styles.drawerNavText, styles.drawerNavTextActive]}>Critical Incidents</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ flex: 1, padding: AdminDesignTokens.spacing.lg, gap: 20 }}>
        <View>
          <Text style={AdminTypography.pageTitle}>Critical Incidents Command</Text>
          <Text style={AdminTypography.pageSubtitle}>Real-time emergency monitoring and dispatch response</Text>
        </View>

        <View style={styles.desktopCardTable}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colHeader, { width: 140 }]}>Report ID</Text>
            <Text style={[styles.colHeader, { flex: 1 }]}>Incident Details</Text>
            <Text style={[styles.colHeader, { width: 160 }]}>Location</Text>
            <Text style={[styles.colHeader, { width: 160 }]}>Reporter</Text>
            <Text style={[styles.colHeader, { width: 150 }]}>Action</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={[styles.cardCodeText, { width: 140 }]}>EC-2026-000019</Text>
            <View style={{ flex: 1 }}>
              <Text style={AdminTypography.cardTitle}>Water Main Burst Near Civic Hospital</Text>
              <Text style={AdminTypography.caption}>Infrastructure • Today 02:15 PM</Text>
            </View>
            <Text style={[AdminTypography.caption, { width: 160 }]}>4th Ave & Main St</Text>
            <Text style={[AdminTypography.caption, { width: 160 }]}>Super Admin</Text>
            <TouchableOpacity style={[AdminButtons.primary, { height: 36, width: 140 }]}>
              <Text style={AdminButtons.primaryText}>Acknowledge</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

// ----------------------------------------------------
// STYLES & LAYOUT SYSTEM (Reference Exact Match)
// ----------------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AdminDesignTokens.colors.background,
  },
  controlHeader: {
    backgroundColor: AdminDesignTokens.colors.surface,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: AdminDesignTokens.colors.border,
    gap: 10,
  },
  controlTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: AdminDesignTokens.colors.text,
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: AdminDesignTokens.radius.pill,
    backgroundColor: AdminDesignTokens.colors.secondary,
  },
  tabBtnActive: {
    backgroundColor: AdminDesignTokens.colors.primary,
  },
  tabBtnText: {
    color: AdminDesignTokens.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
  },
  previewCanvas: {
    flex: 1,
    backgroundColor: AdminDesignTokens.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  phoneFrame: {
    width: 375,
    height: 680,
    backgroundColor: AdminDesignTokens.colors.background,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: AdminDesignTokens.colors.surfaceSubtle,
  },
  desktopFrame: {
    width: '100%',
    height: 600,
    backgroundColor: AdminDesignTokens.colors.background,
    borderRadius: 16,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  desktopSidebar: {
    width: 240,
    backgroundColor: AdminDesignTokens.colors.surface,
    borderRightWidth: 1,
    borderRightColor: AdminDesignTokens.colors.border,
    padding: 20,
  },
  mobileHeader: {
    height: 56,
    backgroundColor: AdminDesignTokens.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: AdminDesignTokens.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  iconTouchBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mobileHeaderBrand: {
    fontSize: 16,
    fontWeight: '900',
    color: AdminDesignTokens.colors.text,
    letterSpacing: -0.3,
  },
  featuredAlertCard: {
    backgroundColor: AdminDesignTokens.colors.featuredCardBg,
    borderRadius: AdminDesignTokens.radius.lg,
    padding: 18,
    gap: 10,
  },
  featuredBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  featuredPillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  featuredCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  featuredCardDesc: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 18,
  },
  featuredCardBtn: {
    height: 42,
    backgroundColor: AdminDesignTokens.colors.featuredCardBtnBg,
    borderRadius: AdminDesignTokens.radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  featuredCardBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  grid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  referenceKpiCard: {
    width: '48%',
    backgroundColor: AdminDesignTokens.colors.surface,
    borderWidth: 1,
    borderColor: AdminDesignTokens.colors.border,
    borderRadius: AdminDesignTokens.radius.lg,
    padding: 16,
  },
  statNumber: {
    fontSize: 26,
    fontWeight: '900',
    color: AdminDesignTokens.colors.primary,
    marginTop: 6,
  },
  numberedCard: {
    backgroundColor: AdminDesignTokens.colors.surface,
    borderRadius: AdminDesignTokens.radius.lg,
    borderWidth: 1,
    borderColor: AdminDesignTokens.colors.border,
    padding: 16,
    gap: 8,
  },
  cardCodeText: {
    fontSize: 13,
    fontWeight: '800',
    color: AdminDesignTokens.colors.primary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orangeBadge: {
    backgroundColor: AdminDesignTokens.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AdminDesignTokens.radius.pill,
  },
  orangeBadgeText: {
    color: AdminDesignTokens.colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  filterPillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: AdminDesignTokens.radius.pill,
    backgroundColor: AdminDesignTokens.colors.surface,
    minHeight: AdminDesignTokens.touchHeight,
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: AdminDesignTokens.colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: AdminDesignTokens.colors.textMuted,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  referenceIncidentCard: {
    backgroundColor: AdminDesignTokens.colors.surface,
    borderRadius: AdminDesignTokens.radius.lg,
    borderWidth: 1,
    borderColor: AdminDesignTokens.colors.border,
    padding: 18,
    gap: 12,
  },
  metaBlock: {
    gap: 6,
  },
  divider: {
    height: 1,
    backgroundColor: AdminDesignTokens.colors.border,
  },
  citizenSummaryBox: {
    backgroundColor: AdminDesignTokens.colors.surfaceSubtle,
    borderRadius: AdminDesignTokens.radius.md,
    padding: 12,
  },
  citizenLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: AdminDesignTokens.colors.textMuted,
    textTransform: 'uppercase',
  },
  citizenNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: AdminDesignTokens.colors.text,
    marginTop: 2,
  },
  citizenContactText: {
    fontSize: 12,
    color: AdminDesignTokens.colors.textMuted,
  },
  actionButtonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  drawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  drawerSheet: {
    width: '82%',
    height: '100%',
    backgroundColor: AdminDesignTokens.colors.surface,
    padding: 18,
    justifyContent: 'space-between',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: AdminDesignTokens.colors.border,
  },
  drawerBrandText: {
    fontSize: 18,
    fontWeight: '900',
    color: AdminDesignTokens.colors.text,
  },
  drawerSubBrandText: {
    fontSize: 11,
    color: AdminDesignTokens.colors.textMuted,
    fontWeight: '600',
  },
  drawerNavList: {
    flex: 1,
    gap: 6,
    marginTop: 16,
  },
  drawerNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: AdminDesignTokens.radius.pill,
    minHeight: AdminDesignTokens.touchHeight,
  },
  drawerNavItemActive: {
    backgroundColor: AdminDesignTokens.colors.primarySoft,
  },
  drawerNavText: {
    fontSize: 14,
    fontWeight: '600',
    color: AdminDesignTokens.colors.textMuted,
    flex: 1,
  },
  drawerNavTextActive: {
    color: AdminDesignTokens.colors.primary,
    fontWeight: '800',
  },
  drawerBadge: {
    backgroundColor: AdminDesignTokens.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: AdminDesignTokens.radius.pill,
  },
  drawerBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: AdminDesignTokens.colors.border,
    paddingTop: 12,
  },
  drawerLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: AdminDesignTokens.radius.pill,
    backgroundColor: AdminDesignTokens.colors.primarySoft,
  },
  drawerLogoutText: {
    color: AdminDesignTokens.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  desktopCardTable: {
    backgroundColor: AdminDesignTokens.colors.surface,
    borderRadius: AdminDesignTokens.radius.lg,
    borderWidth: 1,
    borderColor: AdminDesignTokens.colors.border,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: AdminDesignTokens.colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: AdminDesignTokens.colors.border,
  },
  colHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: AdminDesignTokens.colors.textMuted,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
});
