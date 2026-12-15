import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import {
  Home,
  FilePlus2,
  ClipboardList,
  Bell,
  MessageSquare,
  User,
  LogOut,
  Menu,
  X,
  AlertTriangle,
  Settings,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import CivicCareLogo from '../CivicCareLogo';
import Avatar from '../Avatar';
import NotificationBell from '../NotificationBell';
import ConfirmDialog from '../ConfirmDialog';
import { Typography } from '../../constants/theme';
import { resolveImageUrl } from '../../utils/image';
import { WEB_CONTAINER_MAX_WIDTH, webFocusStyle, webShadow } from './WebUi';

interface WebUserShellProps {
  children: React.ReactNode;
}

interface NavItem {
  key: string;
  label: string;
  route: string;
  matchPaths: string[];
  icon: any;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    key: 'home',
    label: 'Home',
    route: '/',
    matchPaths: ['/', '/index', '/(tabs)', '/(tabs)/index'],
    icon: Home,
  },
  {
    key: 'report',
    label: 'Report a Complaint',
    route: '/report',
    matchPaths: ['/report', '/(tabs)/report', '/emergency-report', '/(tabs)/emergency-report'],
    icon: FilePlus2,
  },
  {
    key: 'history',
    label: 'My Complaints',
    route: '/history',
    matchPaths: ['/history', '/(tabs)/history', '/complaint-details', '/edit-complaint'],
    icon: ClipboardList,
  },
  {
    key: 'notifications',
    label: 'Notifications',
    route: '/(tabs)/notifications',
    matchPaths: ['/notifications', '/(tabs)/notifications'],
    icon: Bell,
  },
  {
    key: 'chatbot',
    label: 'Assistant',
    route: '/chatbot',
    matchPaths: ['/chatbot', '/(tabs)/chatbot'],
    icon: MessageSquare,
  },
  {
    key: 'profile',
    label: 'Profile',
    route: '/profile',
    matchPaths: ['/profile', '/(tabs)/profile', '/edit-profile', '/settings'],
    icon: User,
  },
];

export default function WebUserShell({ children }: WebUserShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { colors: Colors } = useTheme();
  const { width } = useWindowDimensions();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const isDesktopNav = width >= 1024;
  const horizontalPad = width >= 768 ? 24 : 16;

  const isPathActive = (matchPaths: string[]) =>
    matchPaths.some((p) => pathname === p || (p !== '/' && pathname.startsWith(`${p}?`)));

  const navigateTo = (route: string) => {
    setMobileMenuOpen(false);
    router.push(route as any);
  };

  const handleConfirmLogout = async () => {
    setLogoutVisible(false);
    setMobileMenuOpen(false);
    await logout();
    router.replace('/login');
  };

  const firstName = user?.name?.trim()?.split(/\s+/)[0] || 'Account';

  return (
    <View style={[styles.shell, { backgroundColor: Colors.background }]}>
      {/* Top Civic Website Navigation Bar */}
      <View
        style={[
          styles.headerOuter,
          {
            backgroundColor: Colors.surface,
            borderBottomColor: Colors.border,
          },
          webShadow,
        ]}
      >
        <View style={[styles.headerInner, { paddingHorizontal: horizontalPad }]}>
          {/* Left: Single CivicCare Brand */}
          <Pressable
            onPress={() => navigateTo('/')}
            onFocus={() => setFocusedKey('brand')}
            onBlur={() => setFocusedKey(null)}
            accessibilityRole="link"
            accessibilityLabel="CivicCare Home"
            style={[styles.brandBtn, webFocusStyle(focusedKey === 'brand', Colors.primary)]}
          >
            <CivicCareLogo size={28} wordmarkFontSize={19} showWordmark={true} />
          </Pressable>

          {/* Center: Desktop/Laptop Website Links */}
          {isDesktopNav ? (
            <View style={styles.desktopNav} accessibilityRole="tablist">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isPathActive(item.matchPaths);
                const Icon = item.icon;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => navigateTo(item.route)}
                    onFocus={() => setFocusedKey(item.key)}
                    onBlur={() => setFocusedKey(null)}
                    accessibilityRole="link"
                    accessibilityState={{ selected: active }}
                    style={({ hovered }: any) => [
                      styles.desktopNavLink,
                      active && styles.desktopNavLinkActive,
                      hovered && !active && { backgroundColor: Colors.background },
                      webFocusStyle(focusedKey === item.key, Colors.primary),
                    ]}
                  >
                    <Icon
                      size={16}
                      strokeWidth={active ? 2.2 : 1.85}
                      color={active ? Colors.primary : Colors.secondaryText}
                    />
                    <Text
                      style={[
                        styles.desktopNavText,
                        {
                          color: active ? Colors.primary : Colors.text,
                          fontFamily: active ? Typography.semiBold : Typography.medium,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {active ? (
                      <View style={[styles.activeBottomLine, { backgroundColor: Colors.primary }]} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Right: Utilities & Responsive Drawer Toggle */}
          <View style={styles.rightCluster}>
            <NotificationBell />

            {isDesktopNav ? (
              <>
                <Pressable
                  onPress={() => navigateTo('/profile')}
                  onFocus={() => setFocusedKey('account-chip')}
                  onBlur={() => setFocusedKey(null)}
                  accessibilityRole="link"
                  accessibilityLabel="Open profile and account"
                  style={({ hovered }: any) => [
                    styles.accountChip,
                    {
                      borderColor: Colors.border,
                      backgroundColor: hovered ? Colors.background : Colors.surface,
                    },
                    webFocusStyle(focusedKey === 'account-chip', Colors.primary),
                  ]}
                >
                  <Avatar
                    name={user?.name}
                    size={26}
                    imageUri={resolveImageUrl(user?.profileImage)}
                  />
                  <Text style={[styles.accountChipText, { color: Colors.text }]} numberOfLines={1}>
                    {firstName}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setLogoutVisible(true)}
                  onFocus={() => setFocusedKey('signout')}
                  onBlur={() => setFocusedKey(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Sign Out"
                  style={({ hovered }: any) => [
                    styles.signOutBtn,
                    {
                      borderColor: Colors.border,
                      backgroundColor: hovered ? 'rgba(198, 40, 40, 0.06)' : Colors.surface,
                    },
                    webFocusStyle(focusedKey === 'signout', Colors.primary),
                  ]}
                >
                  <LogOut size={15} color={Colors.secondaryText} />
                  <Text style={[styles.signOutText, { color: Colors.text }]}>Sign Out</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => setMobileMenuOpen((prev) => !prev)}
                onFocus={() => setFocusedKey('menu-toggle')}
                onBlur={() => setFocusedKey(null)}
                accessibilityRole="button"
                accessibilityLabel={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                style={[
                  styles.menuToggleBtn,
                  {
                    borderColor: Colors.border,
                    backgroundColor: mobileMenuOpen ? Colors.background : Colors.surface,
                  },
                  webFocusStyle(focusedKey === 'menu-toggle', Colors.primary),
                ]}
              >
                {mobileMenuOpen ? (
                  <X size={20} color={Colors.text} />
                ) : (
                  <Menu size={20} color={Colors.text} />
                )}
              </Pressable>
            )}
          </View>
        </View>

        {/* Responsive Dropdown Navigation for Tablet & Mobile Web (< 1024px) */}
        {!isDesktopNav && mobileMenuOpen ? (
          <View
            style={[
              styles.responsiveDrawer,
              {
                backgroundColor: Colors.surface,
                borderTopColor: Colors.border,
                paddingHorizontal: horizontalPad,
              },
            ]}
          >
            <View style={styles.responsiveNavList}>
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isPathActive(item.matchPaths);
                const Icon = item.icon;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => navigateTo(item.route)}
                    accessibilityRole="link"
                    style={({ hovered }: any) => [
                      styles.responsiveNavRow,
                      active && { backgroundColor: 'rgba(29, 78, 216, 0.08)' },
                      hovered && !active && { backgroundColor: Colors.background },
                    ]}
                  >
                    <Icon size={18} color={active ? Colors.primary : Colors.secondaryText} />
                    <Text
                      style={[
                        styles.responsiveNavText,
                        {
                          color: active ? Colors.primary : Colors.text,
                          fontFamily: active ? Typography.semiBold : Typography.medium,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}

              <View style={[styles.drawerDivider, { backgroundColor: Colors.border }]} />

              <Pressable
                onPress={() => navigateTo('/emergency-report')}
                accessibilityRole="link"
                style={({ hovered }: any) => [
                  styles.responsiveNavRow,
                  hovered && { backgroundColor: 'rgba(198, 40, 40, 0.06)' },
                ]}
              >
                <AlertTriangle size={18} color={Colors.error} />
                <Text style={[styles.responsiveNavText, { color: Colors.error, fontFamily: Typography.semiBold }]}>
                  Emergency Report
                </Text>
              </Pressable>

              <Pressable
                onPress={() => navigateTo('/settings')}
                accessibilityRole="link"
                style={({ hovered }: any) => [
                  styles.responsiveNavRow,
                  pathname === '/settings' && { backgroundColor: 'rgba(29, 78, 216, 0.08)' },
                  hovered && { backgroundColor: Colors.background },
                ]}
              >
                <Settings size={18} color={pathname === '/settings' ? Colors.primary : Colors.secondaryText} />
                <Text
                  style={[
                    styles.responsiveNavText,
                    {
                      color: pathname === '/settings' ? Colors.primary : Colors.text,
                      fontFamily: Typography.medium,
                    },
                  ]}
                >
                  Account Settings
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMobileMenuOpen(false);
                  setLogoutVisible(true);
                }}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.responsiveNavRow,
                  hovered && { backgroundColor: 'rgba(198, 40, 40, 0.06)' },
                ]}
              >
                <LogOut size={18} color={Colors.error} />
                <Text style={[styles.responsiveNavText, { color: Colors.error, fontFamily: Typography.semiBold }]}>
                  Sign Out
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      {/* Page Body */}
      <View style={styles.contentArea}>{children}</View>

      <ConfirmDialog
        visible={logoutVisible}
        title="Sign Out"
        message="Are you sure you want to sign out of CivicCare?"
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
  shell: {
    flex: 1,
    minHeight: Platform.OS === 'web' ? ('100vh' as any) : undefined,
  },
  headerOuter: {
    borderBottomWidth: 1,
    zIndex: 50,
  },
  headerInner: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  brandBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  desktopNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: '100%',
  },
  desktopNavLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    height: '100%',
    position: 'relative',
    borderRadius: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  desktopNavLinkActive: {
    backgroundColor: 'rgba(29, 78, 216, 0.05)',
  },
  desktopNavText: {
    fontSize: 13.5,
  },
  activeBottomLine: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 0,
    height: 2,
    borderRadius: 2,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  accountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 140,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  accountChipText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  signOutText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  menuToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  responsiveDrawer: {
    borderTopWidth: 1,
    paddingVertical: 12,
  },
  responsiveNavList: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 4,
  },
  responsiveNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 8,
    minHeight: 44,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  responsiveNavText: {
    fontSize: 14,
  },
  drawerDivider: {
    height: 1,
    marginVertical: 6,
  },
  contentArea: {
    flex: 1,
  },
});
