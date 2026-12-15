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
  Menu,
  X,
  ChevronRight,
  Volume2,
  VolumeX,
  UserCheck,
  UserCircle,
  Settings as SettingsIcon
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useAdminAlerts } from '../context/AdminAlertContext';
import CivicCareLogo from './CivicCareLogo';
import { Radius, Shadows, Typography } from '../constants/theme';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
}

export default function AdminLayout({
  children,
  title = 'ADMIN PORTAL',
  subtitle = 'Municipal Operations & Oversight',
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
    { label: 'Notifications', route: '/(tabs)/notifications', icon: Bell },
    { label: 'Analytics', route: '/admin/analytics', icon: TrendingUp },
  ];

  const mobileNavItems = [
    { label: 'Dashboard', route: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Complaints', route: '/admin/complaints', icon: FileText },
    { label: 'Critical Incidents', route: '/admin/critical-incidents', icon: AlertOctagon, badge: unacknowledgedIncidents.length },
    { label: 'Citizens', route: '/admin/citizens', icon: Users },
    { label: 'Users', route: '/admin/users', icon: UserCheck },
    { label: 'Analytics', route: '/admin/analytics', icon: TrendingUp },
    { label: 'Notifications', route: '/(tabs)/notifications', icon: Bell },
    { label: 'Profile', route: '/(tabs)/profile', icon: UserCircle },
    { label: 'Settings', route: '/settings', icon: SettingsIcon },
  ];

  const isActive = (route: string) => {
    if (route === '/admin/citizens' && pathname.startsWith('/admin/citizens')) return true;
    if (route === '/admin/users' && (pathname === '/admin/users' || pathname.startsWith('/admin/user/'))) return true;
    if (route === '/admin/complaints' && pathname.startsWith('/admin/complaints')) return true;
    if (route === '/(tabs)/notifications' && (pathname === '/notifications' || pathname === '/(tabs)/notifications')) return true;
    if (route === '/(tabs)/profile' && (pathname === '/profile' || pathname === '/(tabs)/profile')) return true;
    return pathname === route;
  };

  const handleNavPress = (route: string) => {
    const alreadyOnRoute = isActive(route);
    setMobileMenuOpen(false);
    if (alreadyOnRoute) return;
    setTimeout(() => {
      router.push(route as any);
    }, 60);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Global Top Emergency Alert Banner */}
      {unacknowledgedIncidents.length > 0 && (
        <View style={styles.topEmergencyBanner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <AlertOctagon size={16} color="#FFFFFF" />
            <Text style={styles.topBannerTitle} numberOfLines={1}>
              CRITICAL ALERT ({unacknowledgedIncidents.length} ACTIVE)
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity style={styles.audioToggleBtn} onPress={enableAudio} activeOpacity={0.75}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {audioEnabled ? (
                  <Volume2 size={13} color="#FFFFFF" />
                ) : (
                  <VolumeX size={13} color="#FFFFFF" />
                )}
                <Text style={styles.audioToggleText}>
                  {audioEnabled ? 'Audio ON' : 'Muted'}
                </Text>
              </View>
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

      {/* Mobile Top Header */}
      {!isDesktop && (
        <View style={styles.mobileHeader}>
          <TouchableOpacity
            style={styles.hamburgerBtn}
            onPress={() => setMobileMenuOpen(true)}
            accessibilityLabel="Open Admin Navigation Menu"
            activeOpacity={0.7}
          >
            <Menu size={24} color={Colors.text} />
          </TouchableOpacity>

          <CivicCareLogo size={30} wordmarkFontSize={19} showWordmark={true} />

          <TouchableOpacity
            style={[
              styles.mobileAudioIconBtn,
              {
                borderColor: audioEnabled ? 'rgba(21, 128, 61, 0.25)' : Colors.border,
                backgroundColor: audioEnabled ? 'rgba(21, 128, 61, 0.08)' : Colors.background,
              },
            ]}
            onPress={enableAudio}
            accessibilityLabel={audioEnabled ? 'Emergency audio enabled' : 'Enable emergency audio'}
            activeOpacity={0.7}
          >
            {audioEnabled ? (
              <Volume2 size={20} color={Colors.success} />
            ) : (
              <VolumeX size={20} color={Colors.error} />
            )}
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
            <View style={styles.drawerContainer}>
              <View style={styles.drawerHeader}>
                <View>
                  <Text style={styles.drawerHeaderTitle}>Admin Menu</Text>
                  <Text style={styles.drawerHeaderSubtitle}>Municipal Operations</Text>
                </View>
                <TouchableOpacity 
                  style={styles.drawerCloseBtn} 
                  onPress={() => setMobileMenuOpen(false)}
                  accessibilityLabel="Close Admin Navigation Menu"
                  activeOpacity={0.7}
                >
                  <X size={20} color={Colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.drawerBody} contentContainerStyle={{ gap: 6 }}>
                {mobileNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.route);
                  return (
                    <TouchableOpacity
                      key={item.route}
                      style={[styles.drawerNavItem, active && styles.drawerNavItemActive]}
                      onPress={() => handleNavPress(item.route)}
                      activeOpacity={0.75}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                        <View style={[styles.drawerActiveBar, { backgroundColor: active ? Colors.primary : 'transparent' }]} />
                        <Icon
                          size={20}
                          strokeWidth={active ? 2.2 : 1.85}
                          color={active ? Colors.primary : Colors.secondaryText}
                        />
                        <Text style={[styles.drawerNavText, active && styles.drawerNavTextActive]}>
                          {item.label}
                        </Text>
                      </View>
                      {item.badge && item.badge > 0 ? (
                        <View style={styles.drawerBadge}>
                          <Text style={styles.drawerBadgeText}>{item.badge}</Text>
                        </View>
                      ) : (
                        <ChevronRight size={16} color={active ? Colors.primary : Colors.secondaryText} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.drawerFooter}>
                <TouchableOpacity style={styles.drawerLogoutBtn} onPress={logout} activeOpacity={0.75}>
                  <LogOut size={18} color={Colors.error} />
                  <Text style={styles.drawerLogoutText}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.drawerBackdrop} 
              activeOpacity={1} 
              onPress={() => setMobileMenuOpen(false)} 
            />
          </View>
        </Modal>
      )}

      <View style={styles.layoutWrapper}>
        {/* Sidebar for Desktop */}
        {isDesktop && (
          <View style={styles.sidebar}>
            <View style={styles.sidebarHeader}>
              <CivicCareLogo size={32} showWordmark={true} showTagline={true} />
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
                    <Icon size={17} color={active ? Colors.primaryLight : Colors.secondaryText} />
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
                <LogOut size={16} color={Colors.error} />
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
    height: 60,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    zIndex: 10,
  },
  hamburgerBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.md,
  },
  mobileAudioIconBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.45)',
  },
  drawerContainer: {
    width: 280,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 14,
  },
  drawerHeaderTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
    color: Colors.text,
  },
  drawerHeaderSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: Colors.secondaryText,
    marginTop: 2,
  },
  drawerCloseBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
  },
  drawerBody: {
    flex: 1,
  },
  drawerNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: Radius.md,
    minHeight: 48,
  },
  drawerNavItemActive: {
    backgroundColor: 'rgba(29, 78, 216, 0.08)',
  },
  drawerActiveBar: {
    width: 3,
    height: 20,
    borderRadius: 999,
  },
  drawerNavText: {
    fontFamily: Typography.medium,
    fontSize: 14,
    color: Colors.secondaryText,
  },
  drawerNavTextActive: {
    fontFamily: Typography.semiBold,
    color: Colors.primary,
  },
  drawerBadge: {
    backgroundColor: Colors.error,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  drawerBadgeText: {
    fontFamily: Typography.bold,
    color: '#FFFFFF',
    fontSize: 11,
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
    borderRadius: Radius.md,
    backgroundColor: 'rgba(198, 40, 40, 0.08)',
  },
  drawerLogoutText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.error,
  },
  sidebar: {
    width: 240,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    padding: 20,
    justifyContent: 'space-between',
  },
  sidebarHeader: {
    marginBottom: 28,
  },
  navGroup: {
    gap: 4,
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  navItemActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
  },
  navItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  navItemTextActive: {
    color: Colors.primaryLight,
    fontWeight: '700',
  },
  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 14,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.error,
  },
  mainContent: {
    flex: 1,
  },
  topEmergencyBanner: {
    backgroundColor: Colors.error,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 999,
  },
  topBannerTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  audioToggleBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    minHeight: 28,
    justifyContent: 'center',
  },
  audioToggleText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 11,
  },
  viewIncidentBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    minHeight: 28,
    justifyContent: 'center',
  },
  viewIncidentBtnText: {
    color: Colors.error,
    fontWeight: '700',
    fontSize: 11,
  },
});
