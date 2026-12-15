import React from 'react';
import { Tabs, Slot, useRouter, usePathname } from 'expo-router';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { Home, ClipboardList, History, Bell, User, MessageSquare, LogOut } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import CivicCareLogo from '../../components/CivicCareLogo';
import WebUserShell from '../../components/web/WebUserShell';
import WebAdminShell from '../../components/web/admin/WebAdminShell';
import { Typography, Shadows } from '../../constants/theme';

function WebSidebar() {
  const { colors: Colors, theme } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuth();

  const navItems = [
    { name: 'index', title: t('Home'), icon: Home, path: '/', matchPaths: ['/', '/index', '/(tabs)', '/(tabs)/index'] },
    { name: 'report', title: t('reportIssue'), icon: ClipboardList, path: '/report', matchPaths: ['/report', '/(tabs)/report'] },
    { name: 'history', title: t('History'), icon: History, path: '/history', matchPaths: ['/history', '/(tabs)/history'] },
    { name: 'notifications', title: t('Notifications'), icon: Bell, path: '/(tabs)/notifications', matchPaths: ['/notifications', '/(tabs)/notifications'] },
    { name: 'chatbot', title: t('Chatbot'), icon: MessageSquare, path: '/chatbot', matchPaths: ['/chatbot', '/(tabs)/chatbot'] },
    { name: 'profile', title: t('Profile'), icon: User, path: '/profile', matchPaths: ['/profile', '/(tabs)/profile'] },
  ];

  const activeBg = theme === 'dark' ? 'rgba(59, 130, 246, 0.16)' : 'rgba(29, 78, 216, 0.08)';
  const errorHoverBg = theme === 'dark' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(198, 40, 40, 0.06)';

  return (
    <View style={[styles.sidebar, { backgroundColor: Colors.surface, borderRightColor: Colors.border }, Shadows.subtle]}>
      <View style={[styles.sidebarHeader, { borderBottomColor: Colors.border }]}>
        <CivicCareLogo size={30} showWordmark={true} showTagline={true} />
      </View>

      <View style={styles.sidebarNav}>
        {navItems.map((item) => {
          const isActive = item.matchPaths.includes(pathname);
          const IconComponent = item.icon;
          return (
            <TouchableOpacity
              key={item.name}
              style={[
                styles.navItem,
                isActive && {
                  backgroundColor: activeBg,
                },
              ]}
              onPress={() => router.push(item.path as any)}
              activeOpacity={0.75}
            >
              <View style={[styles.activeIndicator, { backgroundColor: isActive ? Colors.primary : 'transparent' }]} />
              <IconComponent
                size={18}
                strokeWidth={isActive ? 2.2 : 1.8}
                color={isActive ? Colors.primary : Colors.secondaryText}
              />
              <Text
                style={[
                  styles.navText,
                  {
                    color: isActive ? Colors.primary : Colors.secondaryText,
                    fontFamily: isActive ? Typography.semiBold : Typography.medium,
                  },
                ]}
              >
                {item.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.sidebarFooter, { borderTopColor: Colors.border }]}>
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: errorHoverBg }]}
          onPress={logout}
          activeOpacity={0.75}
        >
          <LogOut size={18} color={Colors.error} />
          <Text style={[styles.logoutText, { color: Colors.error }]}>{t('SignOut')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  if (Platform.OS === 'web') {
    if (user?.role?.toLowerCase() === 'admin') {
      return (
        <WebAdminShell>
          <Slot />
        </WebAdminShell>
      );
    }
    return (
      <WebUserShell>
        <Slot />
      </WebUserShell>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.secondaryText,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 68 + (insets.bottom || 0),
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom || 0, 8),
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarItemStyle: {
          minHeight: 54,
          paddingVertical: 4,
          paddingHorizontal: 2,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarIconStyle: {
          marginBottom: 2,
        },
        tabBarLabel: ({ focused, color, children }) => (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            allowFontScaling={false}
            style={{
              color,
              fontFamily: focused ? Typography.semiBold : Typography.medium,
              fontSize: 12,
              lineHeight: 15,
              textAlign: 'center',
              width: '100%',
            }}
          >
            {children}
          </Text>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('Home'),
          tabBarIcon: ({ color, focused }) => (
            <Home size={24} strokeWidth={focused ? 2.25 : 1.85} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: t('reportIssue'),
          tabBarIcon: ({ color, focused }) => (
            <ClipboardList size={24} strokeWidth={focused ? 2.25 : 1.85} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('History'),
          tabBarIcon: ({ color, focused }) => (
            <History size={24} strokeWidth={focused ? 2.25 : 1.85} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('Notifications'),
          tabBarIcon: ({ color, focused }) => (
            <Bell size={24} strokeWidth={focused ? 2.25 : 1.85} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{
          title: t('Chatbot'),
          tabBarIcon: ({ color, focused }) => (
            <MessageSquare size={24} strokeWidth={focused ? 2.25 : 1.85} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('Profile'),
          tabBarIcon: ({ color, focused }) => (
            <User size={24} strokeWidth={focused ? 2.25 : 1.85} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="emergency-report"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  webLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 248,
    borderRightWidth: 1,
    paddingTop: 20,
    paddingBottom: 16,
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarHeader: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    marginBottom: 16,
    borderBottomWidth: 1,
    alignItems: 'flex-start',
  },
  sidebarNav: {
    flex: 1,
    paddingHorizontal: 12,
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 12,
  },
  activeIndicator: {
    width: 3,
    height: 18,
    borderRadius: 999,
  },
  navText: {
    fontSize: 14,
  },
  sidebarFooter: {
    paddingHorizontal: 12,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 12,
  },
  logoutText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  webContent: {
    flex: 1,
    overflow: 'hidden',
  },
});
