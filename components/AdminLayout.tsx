import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, useWindowDimensions, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  AlertOctagon, 
  Bell, 
  TrendingUp, 
  LogOut,
  ShieldCheck,
  Menu,
  X,
  ChevronRight
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useAdminAlerts } from '../context/AdminAlertContext';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
}

export default function AdminLayout({
  children,
  title = 'ADMIN COMMAND CENTER',
  subtitle = 'Municipal Management & Security',
  showBackButton = false,
  onBackPress,
}: AdminLayoutProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuth();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const { unacknowledgedIncidents, audioEnabled, enableAudio } = useAdminAlerts();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Dashboard', route: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Citizens', route: '/admin/citizens', icon: Users },
    { label: 'Complaints', route: '/admin/complaints', icon: FileText },
    { label: 'Critical Incidents', route: '/admin/critical-incidents', icon: AlertOctagon, badge: unacknowledgedIncidents.length },
    { label: 'Notifications', route: '/admin/notifications', icon: Bell },
    { label: 'Analytics', route: '/admin/analytics', icon: TrendingUp },
  ];

  const isActive = (route: string) => {
    if (route === '/admin/citizens' && pathname.startsWith('/admin/citizens')) return true;
    if (route === '/admin/complaints' && pathname.startsWith('/admin/complaints')) return true;
    return pathname === route;
  };

  const handleNavPress = (route: string) => {
    setMobileMenuOpen(false);
    router.push(route as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Global Top Emergency Alert Banner */}
      {unacknowledgedIncidents.length > 0 && (
        <View style={styles.topEmergencyBanner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <AlertOctagon size={18} color="#FFFFFF" />
            <Text style={styles.topBannerTitle} numberOfLines={1}>
              🚨 CRITICAL ALERT ({unacknowledgedIncidents.length} ACTIVE)
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity style={styles.audioToggleBtn} onPress={enableAudio}>
              <Text style={styles.audioToggleText}>
                {audioEnabled ? '🔊 ON' : '🔇 Enable'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.viewIncidentBtn}
              onPress={() => router.push('/admin/critical-incidents')}
            >
              <Text style={styles.viewIncidentBtnText}>Inspect</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Mobile Command Top Header */}
      {!isDesktop && (
        <View style={styles.mobileHeader}>
          <TouchableOpacity
            style={styles.hamburgerBtn}
            onPress={() => setMobileMenuOpen(true)}
            accessibilityLabel="Open Admin Navigation Menu"
            activeOpacity={0.7}
          >
            <Menu size={22} color={Colors.text} />
          </TouchableOpacity>

          <View style={styles.mobileBrandRow}>
            <ShieldCheck size={22} color={Colors.primaryLight} />
            <Text style={styles.mobileBrandText}>CivicCare Admin</Text>
          </View>

          <TouchableOpacity
            style={styles.mobileAudioIconBtn}
            onPress={enableAudio}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 16 }}>{audioEnabled ? '🔊' : '🔇'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Mobile Slide-Out Navigation Drawer */}
      {!isDesktop && (
        <Modal
          visible={mobileMenuOpen}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setMobileMenuOpen(false)}
        >
          <View style={styles.drawerOverlay}>
            <TouchableOpacity 
              style={styles.drawerBackdrop} 
              activeOpacity={1} 
              onPress={() => setMobileMenuOpen(false)} 
            />
            <View style={styles.drawerContainer}>
              <View style={styles.drawerHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ShieldCheck size={26} color={Colors.primaryLight} />
                  <View>
                    <Text style={styles.drawerBrand}>CivicCare</Text>
                    <Text style={styles.drawerSubBrand}>Admin Command Center</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.drawerCloseBtn} 
                  onPress={() => setMobileMenuOpen(false)}
                  activeOpacity={0.7}
                >
                  <X size={22} color={Colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.drawerBody} contentContainerStyle={{ gap: 6 }}>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.route);
                  return (
                    <TouchableOpacity
                      key={item.route}
                      style={[styles.drawerNavItem, active && styles.drawerNavItemActive]}
                      onPress={() => handleNavPress(item.route)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                        <Icon size={20} color={active ? Colors.primaryLight : Colors.secondaryText} />
                        <Text style={[styles.drawerNavText, active && styles.drawerNavTextActive]}>
                          {item.label}
                        </Text>
                      </View>
                      {item.badge && item.badge > 0 ? (
                        <View style={styles.drawerBadge}>
                          <Text style={styles.drawerBadgeText}>{item.badge}</Text>
                        </View>
                      ) : (
                        <ChevronRight size={16} color={Colors.secondaryText} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.drawerFooter}>
                <TouchableOpacity style={styles.drawerLogoutBtn} onPress={logout} activeOpacity={0.7}>
                  <LogOut size={18} color={Colors.error} />
                  <Text style={styles.drawerLogoutText}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <View style={styles.layoutWrapper}>
        {/* Sidebar for Desktop */}
        {isDesktop && (
          <View style={styles.sidebar}>
            <View style={styles.sidebarHeader}>
              <ShieldCheck size={28} color={Colors.primaryLight} />
              <View>
                <Text style={styles.sidebarBrand}>CivicCare</Text>
                <Text style={styles.sidebarSubBrand}>Admin Portal</Text>
              </View>
            </View>

            <View style={styles.navGroup}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.route);
                return (
                  <TouchableOpacity
                    key={item.route}
                    style={[styles.navItem, active && styles.navItemActive]}
                    onPress={() => router.push(item.route as any)}
                    activeOpacity={0.7}
                  >
                    <Icon size={18} color={active ? Colors.primaryLight : Colors.secondaryText} />
                    <Text style={[styles.navItemText, active && styles.navItemTextActive]}>
                      {item.label}
                    </Text>
                    {item.badge && item.badge > 0 ? (
                      <View style={styles.drawerBadge}>
                        <Text style={styles.drawerBadgeText}>{item.badge}</Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.sidebarFooter}>
              <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
                <LogOut size={18} color={Colors.error} />
                <Text style={styles.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Main Content Area */}
        <View style={styles.mainContent}>
          {children}
        </View>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  layoutWrapper: {
    flex: 1,
    flexDirection: 'row',
  },
  mobileHeader: {
    height: 56,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 10,
  },
  hamburgerBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  mobileBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobileBrandText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  mobileAudioIconBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  drawerContainer: {
    width: 280,
    backgroundColor: Colors.card,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    padding: 16,
    justifyContent: 'space-between',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 12,
  },
  drawerBrand: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  drawerSubBrand: {
    fontSize: 11,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  drawerCloseBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  drawerBody: {
    flex: 1,
  },
  drawerNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  drawerNavItemActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
  },
  drawerNavText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  drawerNavTextActive: {
    color: Colors.primaryLight,
    fontWeight: '800',
  },
  drawerBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  drawerBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 14,
  },
  drawerLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  drawerLogoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.error,
  },
  sidebar: {
    width: 240,
    backgroundColor: Colors.card,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    padding: 20,
    justifyContent: 'space-between',
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },
  sidebarBrand: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  sidebarSubBrand: {
    fontSize: 12,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  navGroup: {
    gap: 6,
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  navItemActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
  },
  navItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  navItemTextActive: {
    color: Colors.primaryLight,
    fontWeight: '800',
  },
  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 16,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.error,
  },
  mainContent: {
    flex: 1,
  },
  topEmergencyBanner: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 999,
  },
  topBannerTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  audioToggleBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    minHeight: 32,
    justifyContent: 'center',
  },
  audioToggleText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  viewIncidentBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    minHeight: 32,
    justifyContent: 'center',
  },
  viewIncidentBtnText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 12,
  },
});

