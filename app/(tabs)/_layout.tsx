import React from 'react';
import { Tabs, Slot, useRouter, usePathname } from 'expo-router';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { Home, ClipboardList, History, Bell, User, MessageSquare, LogOut, Map, Activity } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '../../context/AuthContext';

function WebSidebar() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuth();

  const navItems = [
    { name: 'index', title: t('Home'), icon: Home, path: '/' },
    { name: 'report', title: t('reportIssue'), icon: ClipboardList, path: '/report' },
    { name: 'history', title: t('History'), icon: History, path: '/history' },
    { name: 'notifications', title: t('Notifications'), icon: Bell, path: '/notifications' },
    { name: 'chatbot', title: t('Chatbot'), icon: MessageSquare, path: '/chatbot' },
    { name: 'profile', title: t('Profile'), icon: User, path: '/profile' },
  ];

  return (
    <View style={[styles.sidebar, { backgroundColor: Colors.card, borderRightColor: Colors.border }]}>
      <View style={styles.sidebarHeader}>
        <View style={styles.logoCircle}>
          <Activity color="#fff" size={20} />
        </View>
        <Text style={[styles.sidebarLogoText, { color: Colors.text }]}>CivicCare</Text>
      </View>

      <View style={styles.sidebarNav}>
        {navItems.map((item) => {
          const isActive = pathname === item.path || (pathname === '/' && item.path === '/');
          return (
            <TouchableOpacity
              key={item.name}
              style={[
                styles.navItem,
                isActive && { backgroundColor: Colors.primaryLight + '1A', borderRightColor: Colors.primary, borderRightWidth: 3 }
              ]}
              onPress={() => router.push(item.path as any)}
            >
              <item.icon size={20} color={isActive ? Colors.primary : Colors.secondaryText} />
              <Text style={[styles.navText, { color: isActive ? Colors.primary : Colors.secondaryText, fontWeight: isActive ? '700' : '500' }]}>
                {item.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <LogOut size={20} color={Colors.error} />
        <Text style={[styles.navText, { color: Colors.error }]}>{t('SignOut')}</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function TabLayout() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;

  if (isDesktopWeb) {
    return (
      <View style={[styles.webLayout, { backgroundColor: Colors.background }]}>
        <WebSidebar />
        <View style={styles.webContent}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.secondaryText,
        tabBarStyle: {
          backgroundColor: Colors.card,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 60 + (insets.bottom || 0),
          paddingBottom: insets.bottom || 8,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('Home'),
          tabBarIcon: ({ color }) => <Home size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: t('reportIssue'),
          tabBarIcon: ({ color }) => <ClipboardList size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('History'),
          tabBarIcon: ({ color }) => <History size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('Notifications'),
          tabBarIcon: ({ color }) => <Bell size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="chatbot"
        options={{
          title: t('Chatbot'),
          tabBarIcon: ({ color }) => <MessageSquare size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('Profile'),
          tabBarIcon: ({ color }) => <User size={22} color={color} />,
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
    width: 260,
    borderRightWidth: 1,
    paddingTop: 24,
    paddingBottom: 24,
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarHeader: {
    paddingHorizontal: 24,
    marginBottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoCircle: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#0F766E', // Civic Teal
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarLogoText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  sidebarNav: {
    flex: 1,
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 16,
  },
  navText: {
    fontSize: 15,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 16,
    marginTop: 'auto',
  },
  webContent: {
    flex: 1,
    overflow: 'hidden',
  },
});
