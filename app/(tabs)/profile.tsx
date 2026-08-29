import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  useWindowDimensions
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../../components/Avatar';
import ScreenContainer from '../../components/ScreenContainer';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { api, handleApiError } from '../../services/api';
import { Config } from '../../constants/config';
import { Settings, HelpCircle, LogOut, ChevronRight, Edit3 } from 'lucide-react-native';

import { Platform } from 'react-native';

export default function Profile() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  const { user, setUser, logout } = useAuth();
  const router = useRouter();

  // States
  const [stats, setStats] = useState({ reported: 0, resolved: 0, pending: 0, confirmed: 0 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [error, setError] = useState('');
  // Cache-bust key: refreshed every time profile tab is focused so Android never shows stale image
  const [imageCacheKey, setImageCacheKey] = useState(() => Date.now());

  const fetchProfileStats = async () => {
    setLoadingStats(true);
    setError('');
    try {
      // 1. Refetch authoritative user profile from backend on every focus
      try {
        const userRes = await api.get('/users/me');
        if (userRes && userRes.data) {
          setUser(userRes.data);
          // Always bump cache key so Avatar re-renders even if filename is same
          setImageCacheKey(Date.now());
        }
      } catch (e) {
        console.warn('Failed to refresh user profile:', e);
      }

      // 2. Fetch stats
      const statsData = await complaintService.getUserStats();
      setStats({
        reported: statsData.reported || 0,
        resolved: statsData.resolved || 0,
        pending: statsData.pending || 0,
        confirmed: statsData.confirmed || 0,
      });
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoadingStats(false);
    }
  };

  // Empty deps [] = runs on EVERY screen focus, not only when user.id changes.
  // This is critical: Web upload changes profileImage but NOT user.id,
  // so [user?.id] would never trigger a re-fetch.
  useFocusEffect(
    useCallback(() => {
      fetchProfileStats();
    }, [])
  );

  const handleLogout = async () => {
    setLogoutVisible(false);
    await logout();
    router.replace('/login');
  };

  return (
    <ScreenContainer scrollable={true} noBottomInset={false}>
      <Text style={styles.headerTitle}>{t('Profile')}</Text>

      {/* Profile Card */}
      <View style={styles.profileCard}>
        <Avatar 
          name={user?.name} 
          size={isDesktopWeb ? 80 : isMobileApp ? 60 : 60} 
          style={styles.avatar}
          imageUri={user?.profileImage ? (
            // Append cache-busting key so React Native Image never serves a stale cache
            // when the same path was used before but the file was replaced on the server
            (() => {
              const base = Config.API_URL.replace('/api', '').replace(/\/$/, '');
              const path = user.profileImage!.startsWith('http')
                ? user.profileImage!
                : `${base}${user.profileImage}`;
              return `${path}?v=${imageCacheKey}`;
            })()
          ) : undefined}
        />
        <Text style={styles.name}>{user?.name || 'Citizen'}</Text>
        <Text style={styles.roleLabel}>{user?.role === 'admin' ? 'Administrator' : 'Verified Citizen'}</Text>
        
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>{t('Email')}</Text>
            <Text style={styles.infoVal} numberOfLines={1}>{user?.email || 'N/A'}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>{t('Phone')}</Text>
            <Text style={styles.infoVal}>{user?.phone || 'N/A'}</Text>
          </View>
        </View>
      </View>

      {/* Statistics Section */}
      <View style={styles.statsSection}>
        <Text style={styles.sectionLabel}>My Civic Impact</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            {loadingStats ? (
              <ActivityIndicator size="small" color={Colors.primaryLight} />
            ) : (
              <Text style={styles.statVal}>{stats.reported}</Text>
            )}
            <Text style={styles.statLabel}>Reported</Text>
          </View>
          
          <View style={styles.statBox}>
            {loadingStats ? (
              <ActivityIndicator size="small" color={Colors.success} />
            ) : (
              <Text style={[styles.statVal, { color: Colors.success }]}>{stats.resolved}</Text>
            )}
            <Text style={styles.statLabel}>{t('Resolved')}</Text>
          </View>
          
          <View style={styles.statBox}>
            {loadingStats ? (
              <ActivityIndicator size="small" color={Colors.warning} />
            ) : (
              <Text style={[styles.statVal, { color: Colors.warning }]}>{stats.pending}</Text>
            )}
            <Text style={styles.statLabel}>{t('Pending')}</Text>
          </View>
          
          <View style={styles.statBox}>
            {loadingStats ? (
              <ActivityIndicator size="small" color={Colors.primaryLight} />
            ) : (
              <Text style={[styles.statVal, { color: Colors.primaryLight }]}>{stats.confirmed}</Text>
            )}
            <Text style={styles.statLabel}>Confirmed</Text>
          </View>
        </View>
      </View>

      {/* Actions List */}
      <View style={styles.actionsSection}>
        <Text style={styles.sectionLabel}>Account Options</Text>

        {/* Edit Profile */}
        <TouchableOpacity 
          style={[styles.actionRow, { borderColor: 'rgba(59, 130, 246, 0.15)', backgroundColor: 'rgba(59, 130, 246, 0.02)' }]} 
          onPress={() => router.push('/edit-profile')}
          activeOpacity={0.7}
        >
          <View style={styles.actionLeft}>
            <Edit3 size={20} color={Colors.primaryLight} />
            <Text style={[styles.actionText, { color: Colors.primaryLight }]}>{t('EditProfile')}</Text>
          </View>
          <ChevronRight size={18} color={Colors.primaryLight} />
        </TouchableOpacity>

        {/* Admin Panel Console */}
        {user?.role === 'admin' && (
          <TouchableOpacity 
            style={[styles.actionRow, { borderColor: 'rgba(59, 130, 246, 0.15)', backgroundColor: 'rgba(59, 130, 246, 0.02)' }]} 
            onPress={() => router.push('/admin/dashboard')}
            activeOpacity={0.7}
          >
            <View style={styles.actionLeft}>
              <Settings size={20} color={Colors.primaryLight} />
              <Text style={[styles.actionText, { color: Colors.primaryLight }]}>{t('AdminDashboard')}</Text>
            </View>
            <ChevronRight size={18} color={Colors.primaryLight} />
          </TouchableOpacity>
        )}

        {/* Settings Screen */}
        <TouchableOpacity 
          style={styles.actionRow} 
          onPress={() => router.push('/settings')}
          activeOpacity={0.7}
        >
          <View style={styles.actionLeft}>
            <Settings size={20} color={Colors.secondaryText} />
            <Text style={styles.actionText}>{t('Settings')}</Text>
          </View>
          <ChevronRight size={18} color={Colors.secondaryText} />
        </TouchableOpacity>

        {/* Help Screen */}
        <TouchableOpacity 
          style={styles.actionRow} 
          onPress={() => alert('Support portal: support@civiccare.com')}
          activeOpacity={0.7}
        >
          <View style={styles.actionLeft}>
            <HelpCircle size={20} color={Colors.secondaryText} />
            <Text style={styles.actionText}>Help & Support</Text>
          </View>
          <ChevronRight size={18} color={Colors.secondaryText} />
        </TouchableOpacity>

        {/* Logout Trigger */}
        <TouchableOpacity 
          style={[styles.actionRow, styles.logoutRow]} 
          onPress={() => setLogoutVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.actionLeft}>
            <LogOut size={20} color={Colors.error} />
            <Text style={[styles.actionText, { color: Colors.error }]}>{t('SignOut')}</Text>
          </View>
          <ChevronRight size={18} color={Colors.error} />
        </TouchableOpacity>
      </View>

      {/* Logout Confirmation */}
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
    </ScreenContainer>
  );
}

const getStyles = (Colors: any, isDesktop = false, isMobile = false) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: isDesktop ? 0 : isMobile ? 16 : 0,
    paddingVertical: isDesktop ? 16 : isMobile ? 12 : 16,
    paddingBottom: isDesktop ? 40 : isMobile ? 24 : 40,
  },
  headerTitle: {
    fontSize: isDesktop ? 26 : isMobile ? 22 : 26,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: isDesktop ? 20 : isMobile ? 16 : 20,
    marginTop: isDesktop ? 8 : isMobile ? 4 : 8,
  },
  profileCard: {
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 20 : isMobile ? 16 : 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 24 : isMobile ? 20 : 24,
    alignItems: 'center',
    marginBottom: isDesktop ? 24 : isMobile ? 20 : 24,
  },
  avatar: {
    marginBottom: isDesktop ? 16 : isMobile ? 12 : 16,
  },
  name: {
    fontSize: isDesktop ? 20 : isMobile ? 18 : 20,
    fontWeight: '800',
    color: Colors.text,
  },
  roleLabel: {
    fontSize: isDesktop ? 13 : isMobile ? 12 : 13,
    color: Colors.primaryLight,
    fontWeight: '700',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: isDesktop ? 24 : isMobile ? 20 : 24,
    paddingTop: isDesktop ? 16 : isMobile ? 12 : 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
  },
  infoDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  infoLabel: {
    fontSize: isDesktop ? 12 : isMobile ? 11 : 12,
    color: Colors.secondaryText,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  infoVal: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    color: Colors.text,
    fontWeight: '700',
  },
  statsSection: {
    marginBottom: isDesktop ? 24 : isMobile ? 20 : 24,
  },
  sectionLabel: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    fontWeight: '800',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: isDesktop ? 12 : isMobile ? 10 : 12,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: isDesktop ? 12 : isMobile ? 8 : 12,
  },
  statBox: {
    width: isDesktop ? '23.5%' : isMobile ? '48%' : '47.5%',
    flexGrow: 1,
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 16 : isMobile ? 12 : 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 16 : isMobile ? 12 : 16,
    alignItems: 'center',
    gap: isDesktop ? 4 : isMobile ? 2 : 4,
  },
  statVal: {
    fontSize: isDesktop ? 24 : isMobile ? 20 : 24,
    fontWeight: '900',
    color: Colors.primaryLight,
  },
  statLabel: {
    fontSize: isDesktop ? 12 : isMobile ? 10 : 12,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  actionsSection: {
    marginBottom: isDesktop ? 20 : isMobile ? 16 : 20,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 12 : isMobile ? 10 : 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: isDesktop ? 16 : isMobile ? 12 : 16,
    paddingVertical: isDesktop ? 16 : isMobile ? 12 : 16,
    marginBottom: isDesktop ? 10 : isMobile ? 8 : 10,
  },
  logoutRow: {
    borderColor: 'rgba(239, 68, 68, 0.15)',
    backgroundColor: 'rgba(239, 68, 68, 0.02)',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: isDesktop ? 12 : isMobile ? 10 : 12,
  },
  actionText: {
    fontSize: isDesktop ? 15 : isMobile ? 14 : 15,
    fontWeight: '700',
    color: Colors.text,
  },
});
