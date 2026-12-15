import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import {
  LayoutDashboard,
  FileText,
  AlertOctagon,
  Users,
  UserCheck,
  TrendingUp,
  Bell,
  UserCircle,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  X,
  Volume2,
  VolumeX,
  ChevronRight,
} from 'lucide-react-native';
import { useTheme } from '../../../context/ThemeContext';
import { useAuth } from '../../../context/AuthContext';
import { useAdminAlerts } from '../../../context/AdminAlertContext';
import CivicCareLogo from '../../CivicCareLogo';
import ConfirmDialog from '../../ConfirmDialog';
import { Typography } from '../../../constants/theme';
import { webFocusStyle, webRaisedShadow, webShadow } from '../WebUi';

interface WebAdminShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

interface AdminNavItem {
  label: string;
  route: string;
  icon: any;
  group: 'operations' | 'account';
  badge?: number;
}

function resolveAdminRouteMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname === '/admin/dashboard') {
    return {
      title: 'Operations Dashboard',
      subtitle: 'Live civic service metrics, emergency dispatches, and recent complaints',
    };
  }
  if (pathname.startsWith('/admin/complaints')) {
    return {
      title: 'Complaints Management',
      subtitle: 'Search, filter, inspect details, and update municipal complaint statuses',
    };
  }
  if (pathname.startsWith('/admin/critical-incidents')) {
    return {
      title: 'Critical Incidents',
      subtitle: 'Emergency dispatch triage, inspection, and alert acknowledgement',
    };
  }
  if (pathname.startsWith('/admin/citizens')) {
    return {
      title: 'Citizens Directory',
      subtitle: 'Registered citizen accounts, contact records, and complaint history',
    };
  }
  if (pathname === '/admin/users' || pathname.startsWith('/admin/user/')) {
    return {
      title: 'User Accounts',
      subtitle: 'Review citizen and staff directory accounts, verification, and status controls',
    };
  }
  if (pathname.startsWith('/admin/analytics')) {
    return {
      title: 'Analytics & Reports',
      subtitle: 'Operational metrics, resolution rates, category distribution, and CSV export',
    };
  }
  if (pathname.includes('/notifications')) {
    return {
      title: 'Admin Notifications',
      subtitle: 'Real-time operational broadcasts, emergency alerts, and status notices',
    };
  }
  if (pathname.includes('/profile') || pathname.includes('/edit-profile')) {
    return {
      title: 'Administrator Profile',
      subtitle: 'View and maintain administrator account credentials and summary',
    };
  }
  if (pathname.includes('/settings')) {
    return {
      title: 'Portal Settings',
      subtitle: 'Configure language, alert notifications, and system preferences',
    };
  }
  if (pathname.includes('/complaint-details')) {
    return {
      title: 'Complaint Record',
      subtitle: 'Full case history, citizen details, SLA status, and administrator controls',
    };
  }
  return {
    title: 'Admin Portal',
    subtitle: 'CivicCare Municipal Operations & Oversight',
  };
}

export default function WebAdminShell({
  children,
  title,
  subtitle,
}: WebAdminShellProps) {
  const { colors: Colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname() || '/admin/dashboard';
  const { user, logout } = useAuth();
  const { unacknowledgedIncidents, audioEnabled, enableAudio } = useAdminAlerts();
  const { width } = useWindowDimensions();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const isDesktop = width >= 1024;
  const isCompact = width < 640;

  const routeMeta = resolveAdminRouteMeta(pathname);
  const displayTitle = title || routeMeta.title;
  const displaySubtitle = subtitle || routeMeta.subtitle;

  const navItems: AdminNavItem[] = [
    { label: 'Dashboard', route: '/admin/dashboard', icon: LayoutDashboard, group: 'operations' },
    { label: 'Complaints', route: '/admin/complaints', icon: FileText, group: 'operations' },
    {
      label: 'Critical Incidents',
      route: '/admin/critical-incidents',
      icon: AlertOctagon,
      group: 'operations',
      badge: unacknowledgedIncidents.length,
    },
    { label: 'Citizens', route: '/admin/citizens', icon: Users, group: 'operations' },
    { label: 'Users', route: '/admin/users', icon: UserCheck, group: 'operations' },
    { label: 'Analytics', route: '/admin/analytics', icon: TrendingUp, group: 'operations' },
    { label: 'Notifications', route: '/(tabs)/notifications', icon: Bell, group: 'account' },
    { label: 'Profile', route: '/(tabs)/profile', icon: UserCircle, group: 'account' },
    { label: 'Settings', route: '/settings', icon: SettingsIcon, group: 'account' },
  ];

  const isRouteActive = (route: string) => {
    if (route === '/admin/citizens' && pathname.startsWith('/admin/citizens')) return true;
    if (route === '/admin/users' && (pathname === '/admin/users' || pathname.startsWith('/admin/user/'))) {
      return true;
    }
    if (route === '/admin/complaints' && pathname.startsWith('/admin/complaints')) return true;
    if (
      route === '/(tabs)/notifications' &&
      (pathname === '/notifications' || pathname === '/(tabs)/notifications')
    ) {
      return true;
    }
    if (
      route === '/(tabs)/profile' &&
      (pathname === '/profile' ||
        pathname === '/(tabs)/profile' ||
        pathname === '/edit-profile')
    ) {
      return true;
    }
    return pathname === route;
  };

  const navigateTo = (route: string) => {
    setDrawerOpen(false);
    if (!isRouteActive(route) || pathname === '/edit-profile' || pathname.includes('[')) {
      router.push(route as any);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutVisible(false);
    await logout();
    router.replace('/login');
  };

  const renderSidebarContent = (inDrawer: boolean) => {
    const opsItems = navItems.filter((n) => n.group === 'operations');
    const acctItems = navItems.filter((n) => n.group === 'account');

    const renderGroup = (heading: string, items: AdminNavItem[]) => (
      <View style={styles.navGroup}>
        <Text style={[styles.navGroupLabel, { color: Colors.secondaryText }]}>
          {heading}
        </Text>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.route);
          const focusId = `${inDrawer ? 'drawer' : 'side'}-${item.route}`;
          const isCriticalItem = item.route === '/admin/critical-incidents';
          const hasCritical = isCriticalItem && (item.badge || 0) > 0;

          return (
            <Pressable
              key={item.route}
              onPress={() => navigateTo(item.route)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
              onFocus={() => setFocusedKey(focusId)}
              onBlur={() => setFocusedKey(null)}
              style={({ hovered }: any) => [
                styles.navItem,
                {
                  backgroundColor: active
                    ? Colors.primaryLight
                    : hovered
                    ? '#F8FAFC'
                    : 'transparent',
                },
                webFocusStyle(focusedKey === focusId, Colors.primary),
              ]}
            >
              <View
                style={[
                  styles.activeBar,
                  { backgroundColor: active ? Colors.primary : 'transparent' },
                ]}
              />
              <Icon
                size={18}
                strokeWidth={active ? 2.2 : 1.85}
                color={
                  hasCritical
                    ? Colors.error
                    : active
                    ? Colors.primary
                    : Colors.secondaryText
                }
              />
              <Text
                style={[
                  styles.navItemText,
                  {
                    color: active ? Colors.primary : Colors.text,
                    fontFamily: active ? Typography.semiBold : Typography.medium,
                  },
                ]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              {hasCritical ? (
                <View style={[styles.alertBadge, { backgroundColor: Colors.error }]}>
                  <Text style={styles.alertBadgeText}>{item.badge}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    );

    return (
      <View style={styles.sidebarInner}>
        <View style={[styles.brandArea, { borderBottomColor: Colors.border }]}>
          <CivicCareLogo size={30} showWordmark={true} />
          <View style={[styles.portalTag, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }]}>
            <Text style={[styles.portalTagText, { color: Colors.primary }]}>
              OPERATIONS PORTAL
            </Text>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.sidebarNavScroll}
          showsVerticalScrollIndicator={false}
        >
          {renderGroup('OPERATIONS', opsItems)}
          {renderGroup('ADMINISTRATION', acctItems)}
        </ScrollView>

        <View style={[styles.sidebarFooter, { borderTopColor: Colors.border }]}>
          <Pressable
            onPress={() => {
              setDrawerOpen(false);
              setLogoutVisible(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Sign Out"
            onFocus={() => setFocusedKey('side-logout')}
            onBlur={() => setFocusedKey(null)}
            style={({ hovered }: any) => [
              styles.logoutBtn,
              {
                backgroundColor: hovered ? '#FEF2F2' : Colors.card,
                borderColor: hovered ? '#FECACA' : Colors.border,
              },
              webFocusStyle(focusedKey === 'side-logout', Colors.error),
            ]}
          >
            <LogOut size={16} color={Colors.error} />
            <Text style={[styles.logoutText, { color: Colors.error }]}>Sign Out</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: Colors.background }]}>
      {/* Desktop Left Sidebar */}
      {isDesktop && (
        <View
          style={[
            styles.desktopSidebar,
            webShadow,
            { backgroundColor: Colors.surface, borderRightColor: Colors.border },
          ]}
        >
          {renderSidebarContent(false)}
        </View>
      )}

      {/* Right Main Column */}
      <View style={styles.mainColumn}>
        {/* Top Application Header Bar */}
        <View
          style={[
            styles.topHeader,
            {
              backgroundColor: Colors.surface,
              borderBottomColor: Colors.border,
              paddingHorizontal: isCompact ? 16 : 24,
            },
          ]}
        >
          <View style={styles.topHeaderLeft}>
            {!isDesktop && (
              <Pressable
                onPress={() => setDrawerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Open Admin Menu"
                style={({ hovered }: any) => [
                  styles.menuBtn,
                  {
                    backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                    borderColor: Colors.border,
                  },
                ]}
              >
                <Menu size={20} color={Colors.text} />
              </Pressable>
            )}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.topTitle, { color: Colors.text }]} numberOfLines={1}>
                {displayTitle}
              </Text>
              {!isCompact && (
                <Text
                  style={[styles.topSubtitle, { color: Colors.secondaryText }]}
                  numberOfLines={1}
                >
                  {displaySubtitle}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.topHeaderRight}>
            {unacknowledgedIncidents.length > 0 && (
              <Pressable
                onPress={() => router.push('/admin/critical-incidents')}
                accessibilityRole="button"
                accessibilityLabel="Inspect unacknowledged critical incidents"
                style={({ hovered }: any) => [
                  styles.criticalHeaderPill,
                  {
                    backgroundColor: hovered ? '#FEE2E2' : '#FEF2F2',
                    borderColor: '#FECACA',
                  },
                ]}
              >
                <AlertOctagon size={15} color={Colors.error} />
                <Text style={[styles.criticalHeaderPillText, { color: Colors.error }]}>
                  {isCompact
                    ? `${unacknowledgedIncidents.length}`
                    : `${unacknowledgedIncidents.length} Critical Alert${
                        unacknowledgedIncidents.length === 1 ? '' : 's'
                      }`}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={enableAudio}
              accessibilityRole="button"
              accessibilityLabel={audioEnabled ? 'Emergency audio enabled' : 'Enable emergency audio'}
              style={({ hovered }: any) => [
                styles.audioHeaderBtn,
                {
                  backgroundColor: audioEnabled
                    ? '#F0FDF4'
                    : hovered
                    ? '#F8FAFC'
                    : Colors.card,
                  borderColor: audioEnabled ? '#BBF7D0' : Colors.border,
                },
              ]}
            >
              {audioEnabled ? (
                <Volume2 size={15} color="#15803D" />
              ) : (
                <VolumeX size={15} color={Colors.secondaryText} />
              )}
              {!isCompact && (
                <Text
                  style={[
                    styles.audioHeaderText,
                    { color: audioEnabled ? '#15803D' : Colors.secondaryText },
                  ]}
                >
                  {audioEnabled ? 'Audio Ready' : 'Enable Audio'}
                </Text>
              )}
            </Pressable>

            {!isCompact && (
              <Pressable
                onPress={() => navigateTo('/(tabs)/profile')}
                accessibilityRole="button"
                accessibilityLabel="Administrator profile"
                style={({ hovered }: any) => [
                  styles.accountPill,
                  {
                    backgroundColor: hovered ? '#F8FAFC' : Colors.background,
                    borderColor: Colors.border,
                  },
                ]}
              >
                <UserCircle size={16} color={Colors.primary} />
                <Text style={[styles.accountPillText, { color: Colors.text }]} numberOfLines={1}>
                  {user?.name || 'Administrator'}
                </Text>
                <ChevronRight size={14} color={Colors.secondaryText} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Page Content */}
        <View style={styles.contentHost}>{children}</View>
      </View>

      {/* Tablet / Mobile Browser Slide-Out Drawer */}
      {!isDesktop && (
        <Modal
          visible={drawerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View style={styles.drawerOverlay}>
            <View
              style={[
                styles.drawerPanel,
                webRaisedShadow,
                { backgroundColor: Colors.surface, borderRightColor: Colors.border },
              ]}
            >
              <Pressable
                onPress={() => setDrawerOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close Admin Menu"
                style={[
                  styles.drawerCloseBtn,
                  { backgroundColor: Colors.background, borderColor: Colors.border },
                ]}
              >
                <X size={18} color={Colors.text} />
              </Pressable>
              {renderSidebarContent(true)}
            </View>
            <Pressable style={styles.drawerBackdrop} onPress={() => setDrawerOpen(false)} />
          </View>
        </Modal>
      )}

      {/* Sign Out Confirmation */}
      <ConfirmDialog
        visible={logoutVisible}
        title="Sign Out"
        message="Are you sure you want to sign out of the CivicCare Admin Portal?"
        confirmText="Sign Out"
        cancelText="Cancel"
        isDestructive
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    minHeight: '100%' as any,
  },
  desktopSidebar: {
    width: 248,
    borderRightWidth: 1,
  },
  sidebarInner: {
    flex: 1,
    justifyContent: 'space-between',
  },
  brandArea: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  portalTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  portalTagText: {
    fontFamily: Typography.semiBold,
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  sidebarNavScroll: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    gap: 18,
  },
  navGroup: {
    gap: 4,
  },
  navGroupLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.6,
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingRight: 10,
    paddingLeft: 6,
    borderRadius: 8,
  },
  activeBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
  },
  navItemText: {
    flex: 1,
    fontSize: 13.5,
  },
  alertBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBadgeText: {
    fontFamily: Typography.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  sidebarFooter: {
    padding: 14,
    borderTopWidth: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  logoutText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  topHeader: {
    minHeight: 64,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 17,
  },
  topSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
    marginTop: 1,
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  criticalHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  criticalHeaderPillText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
  },
  audioHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  audioHeaderText: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 175,
  },
  accountPillText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  contentHost: {
    flex: 1,
    minWidth: 0,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerPanel: {
    width: 268,
    borderRightWidth: 1,
    position: 'relative',
  },
  drawerCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 12,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.45)',
  },
});
