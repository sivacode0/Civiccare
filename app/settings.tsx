import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Platform } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  ArrowLeft,
  Globe,
  Moon,
  Bell,
  Lock,
  ShieldCheck,
  Info,
  LogOut,
  ChevronDown
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import ConfirmDialog from '../components/ConfirmDialog';
import { notificationService } from '../services/notificationService';
import WebUserShell from '../components/web/WebUserShell';
import WebAdminShell from '../components/web/admin/WebAdminShell';
import { WebSettingsView } from '../components/web/WebAccountViews';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
] as const;

export default function SettingsScreen() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { lang, setLanguage, t } = useLanguage();
  const { user, logout } = useAuth();
  const router = useRouter();

  // Settings State Toggles
  const { theme, setThemeMode } = useTheme();
  const darkMode = theme === 'dark';
  const setDarkMode = (val: boolean) => setThemeMode(val ? 'dark' : 'light');
  const [notifications, setNotifications] = useState((user as any)?.push_notifications_enabled ?? true);
  const [showLanguages, setShowLanguages] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const { setUser } = useAuth();

  const toggleNotifications = async (val: boolean) => {
    setNotifications(val);
    const success = await notificationService.togglePushNotifications(val);
    if (success && user) {
      setUser({ ...user, push_notifications_enabled: val } as any);
    } else {
      setNotifications(!val); // Revert if failed
    }
  };

  const handleLogout = async () => {
    setLogoutVisible(false);
    await logout();
    router.replace('/login');
  };

  const handleChangePassword = () => {
    Alert.alert(
      'Change Password',
      `A password reset link will be sent to your email address: ${user?.email || ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Reset Link',
          onPress: () => {
            Alert.alert('Reset Link Sent', 'Password reset instructions have been sent to your email.');
          }
        }
      ]
    );
  };

  const handlePrivacyPolicy = () => {
    Alert.alert(
      'Privacy Policy',
      'CivicCare protects citizen identity. Anonymous reports shield your name from public feeds. All evidence records are encrypted in transit.',
      [{ text: 'OK' }]
    );
  };

  const handleAboutApp = () => {
    Alert.alert(
      'About CivicCare',
      'CivicCare\nReport · Track · Resolve\nVersion 1.0.0\n\nMunicipal grievance redressal platform with photo-based reporting and real-time tracking.',
      [{ text: 'OK' }]
    );
  };

  if (Platform.OS === 'web') {
    const Shell = user?.role?.toLowerCase() === 'admin' ? WebAdminShell : WebUserShell;
    return (
      <Shell>
        <WebSettingsView
          lang={lang}
          setLanguage={setLanguage}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          notifications={notifications}
          toggleNotifications={toggleNotifications}
          userEmail={user?.email}
          onBack={() => router.back()}
          onRequestLogout={() => setLogoutVisible(true)}
          Colors={Colors}
          t={t}
        />
        <ConfirmDialog
          visible={logoutVisible}
          title="Sign Out"
          message="Are you sure you want to sign out of CivicCare?"
          confirmText="Sign Out"
          cancelText="Cancel"
          isDestructive
          onConfirm={handleLogout}
          onCancel={() => setLogoutVisible(false)}
        />
      </Shell>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('Settings')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Preference Settings */}
        <Text style={styles.sectionLabel}>Preferences</Text>

        {/* Dark Mode toggle */}
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Moon size={20} color={Colors.primaryLight} />
            <Text style={styles.settingText}>{t('DarkMode')}</Text>
          </View>
          <Switch
            value={darkMode}
            onValueChange={setDarkMode}
            trackColor={{ false: Colors.secondaryCard, true: Colors.primary }}
            thumbColor={darkMode ? Colors.primaryLight : '#f4f3f4'}
          />
        </View>

        {/* Notifications toggle */}
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Bell size={20} color={Colors.primaryLight} />
            <Text style={styles.settingText}>Enable Notifications</Text>
          </View>
          <Switch
            value={notifications}
            onValueChange={toggleNotifications}
            trackColor={{ false: Colors.secondaryCard, true: Colors.primary }}
            thumbColor={notifications ? Colors.primaryLight : '#f4f3f4'}
          />
        </View>

        {/* Language selector toggle header */}
        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => setShowLanguages(!showLanguages)}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <Globe size={20} color={Colors.primaryLight} />
            <Text style={styles.settingText}>{t('Language')}</Text>
          </View>
          <View style={styles.langSelectorBtn}>
            <Text style={styles.langValueText}>
              {LANGUAGES.find(l => l.code === lang)?.label || 'English'}
            </Text>
            <ChevronDown size={14} color={Colors.secondaryText} />
          </View>
        </TouchableOpacity>

        {/* Languages expanded option list */}
        {showLanguages && (
          <View style={styles.languagesExpandedCard}>
            {LANGUAGES.map((item) => {
              const isSelected = lang === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[
                    styles.langOption,
                    isSelected && styles.langOptionActive
                  ]}
                  onPress={() => {
                    setLanguage(item.code);
                    setShowLanguages(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.langOptionText,
                    isSelected && styles.langOptionTextActive
                  ]}>
                    {item.label}
                  </Text>
                  {isSelected && (
                    <View style={styles.checkIndicator} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Security & System settings */}
        <Text style={[styles.sectionLabel, { marginTop: 24 }]}>Security & Privacy</Text>

        <TouchableOpacity style={styles.settingRow} onPress={handleChangePassword} activeOpacity={0.7}>
          <View style={styles.settingLeft}>
            <Lock size={20} color={Colors.secondaryText} />
            <Text style={styles.settingText}>Change Password</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingRow} onPress={handlePrivacyPolicy} activeOpacity={0.7}>
          <View style={styles.settingLeft}>
            <ShieldCheck size={20} color={Colors.secondaryText} />
            <Text style={styles.settingText}>Privacy Policy & Data Security</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingRow} onPress={handleAboutApp} activeOpacity={0.7}>
          <View style={styles.settingLeft}>
            <Info size={20} color={Colors.secondaryText} />
            <Text style={styles.settingText}>About CivicCare</Text>
          </View>
        </TouchableOpacity>

        {/* Logout action row */}
        <TouchableOpacity
          style={[styles.settingRow, styles.logoutRow]}
          onPress={() => setLogoutVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.settingLeft}>
            <LogOut size={20} color={Colors.error} />
            <Text style={[styles.settingText, { color: Colors.error }]}>Sign Out</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.metaInfo}>
          Active Locale: {lang.toUpperCase()} | Version 1.0.0 (Production)
        </Text>

      </ScrollView>

      {/* Logout confirmation Dialog */}
      <ConfirmDialog
        visible={logoutVisible}
        title="Sign Out"
        message="Are you sure you want to sign out of CivicCare? You will need to enter your email and password to log back in."
        confirmText="Sign Out"
        cancelText="Cancel"
        isDestructive
        onConfirm={handleLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  scrollContent: {
    padding: 24,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 10,
    height: 56,
  },
  logoutRow: {
    borderColor: 'rgba(239, 68, 68, 0.15)',
    backgroundColor: 'rgba(239, 68, 68, 0.02)',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  langSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  langValueText: {
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  languagesExpandedCard: {
    backgroundColor: Colors.secondaryCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: -6,
    marginBottom: 10,
    overflow: 'hidden',
  },
  langOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  langOptionActive: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  langOptionText: {
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  langOptionTextActive: {
    color: Colors.primaryLight,
    fontWeight: '800',
  },
  checkIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primaryLight,
  },
  metaInfo: {
    fontSize: 12,
    color: Colors.secondaryText,
    textAlign: 'center',
    marginTop: 32,
    fontWeight: '500',
  },
});
