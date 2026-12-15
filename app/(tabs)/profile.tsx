import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, useWindowDimensions, ScrollView, Platform } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../../components/Avatar';
import ScreenContainer from '../../components/ScreenContainer';
import ConfirmDialog from '../../components/ConfirmDialog';
import { WebProfileView } from '../../components/web/WebAccountViews';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { api, handleApiError } from '../../services/api';
import { Config } from '../../constants/config';
import { Settings, HelpCircle, LogOut, ChevronRight, Edit3, UserCircle, Activity } from 'lucide-react-native';
import { MotiView } from 'moti';

// --------------------------------------------------------
// WEB PROFILE
// --------------------------------------------------------
const WebProfile = ({ user, stats, loadingStats, setLogoutVisible, Colors, t, router, imageCacheKey }: any) => (
  <ScrollView style={[styles.webContainer, { backgroundColor: Colors.background }]}>
    <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }}>
      <Text style={[styles.webTitle, { color: Colors.text }]}>My Profile</Text>
    </MotiView>

    <View style={styles.webProfileLayout}>
      <View style={styles.webProfileLeft}>
        <MotiView from={{ opacity: 0, translateX: -15 }} animate={{ opacity: 1, translateX: 0 }} transition={{ type: 'timing', duration: 400, delay: 100 }} style={[styles.webCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <Avatar 
            name={user?.name} 
            size={120} 
            imageUri={user?.profileImage ? (() => {
              const base = Config.API_URL.replace('/api', '').replace(/\/$/, '');
              const path = user.profileImage.startsWith('http') ? user.profileImage : `${base}${user.profileImage}`;
              return `${path}?v=${imageCacheKey}`;
            })() : undefined}
          />
          <Text style={[styles.webName, { color: Colors.text }]}>{user?.name || 'Citizen'}</Text>
          <Text style={[styles.webRole, { color: Colors.primary }]}>{user?.role === 'admin' ? 'ADMINISTRATOR' : 'VERIFIED CITIZEN'}</Text>
          
          <View style={styles.webInfoBox}>
            <View style={styles.webInfoRow}>
              <Text style={[styles.webInfoLabel, { color: Colors.secondaryText }]}>EMAIL</Text>
              <Text style={[styles.webInfoVal, { color: Colors.text }]}>{user?.email || 'N/A'}</Text>
            </View>
            <View style={[styles.webInfoDivider, { backgroundColor: Colors.border }]} />
            <View style={styles.webInfoRow}>
              <Text style={[styles.webInfoLabel, { color: Colors.secondaryText }]}>PHONE</Text>
              <Text style={[styles.webInfoVal, { color: Colors.text }]}>{user?.phone || 'N/A'}</Text>
            </View>
          </View>
        </MotiView>

        <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400, delay: 200 }} style={styles.webActionsGroup}>
          <TouchableOpacity 
            style={[styles.webActionBtn, { backgroundColor: Colors.card, borderColor: Colors.border }]}
            onPress={() => router.push('/edit-profile')}
            activeOpacity={0.7}
          >
            <Edit3 size={18} color={Colors.primary} />
            <Text style={[styles.webActionText, { color: Colors.text }]}>Edit Profile Details</Text>
            <ChevronRight size={18} color={Colors.secondaryText} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.webActionBtn, { backgroundColor: Colors.card, borderColor: Colors.border }]}
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <Settings size={18} color={Colors.primary} />
            <Text style={[styles.webActionText, { color: Colors.text }]}>Account Settings</Text>
            <ChevronRight size={18} color={Colors.secondaryText} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.webActionBtn, { backgroundColor: Colors.card, borderColor: Colors.error + '40' }]}
            onPress={() => setLogoutVisible(true)}
            activeOpacity={0.7}
          >
            <LogOut size={18} color={Colors.error} />
            <Text style={[styles.webActionText, { color: Colors.error }]}>Sign Out</Text>
          </TouchableOpacity>
        </MotiView>
      </View>

      <View style={styles.webProfileRight}>
        <MotiView from={{ opacity: 0, translateX: 15 }} animate={{ opacity: 1, translateX: 0 }} transition={{ type: 'timing', duration: 400, delay: 300 }}>
          <Text style={[styles.webSectionTitle, { color: Colors.text }]}>Civic Impact</Text>
          <View style={styles.webStatsGrid}>
            {[
              { label: 'Reported', val: stats.reported, icon: Activity, color: Colors.primary },
              { label: 'Resolved', val: stats.resolved, icon: Activity, color: Colors.success },
              { label: 'Pending', val: stats.pending, icon: Activity, color: Colors.warning },
              { label: 'Confirmed', val: stats.confirmed, icon: Activity, color: Colors.primaryLight }
            ].map((s, i) => (
              <MotiView key={i} from={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', delay: 350 + (i * 100) }} style={[styles.webStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
                <View style={[styles.webStatIconBox, { backgroundColor: s.color + '1A' }]}>
                  <s.icon color={s.color} size={24} />
                </View>
                <View>
                  {loadingStats ? <ActivityIndicator size="small" color={s.color} /> : <Text style={[styles.webStatVal, { color: Colors.text }]}>{s.val}</Text>}
                  <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>{s.label}</Text>
                </View>
              </MotiView>
            ))}
          </View>
        </MotiView>
      </View>
    </View>
  </ScrollView>
);

// --------------------------------------------------------
// MOBILE PROFILE
// --------------------------------------------------------
const MobileProfile = ({ user, stats, loadingStats, setLogoutVisible, Colors, t, router, imageCacheKey }: any) => (
  <ScreenContainer scrollable={true} noBottomInset={false}>
    <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.mobHeader}>
      <Text style={[styles.mobTitle, { color: Colors.text }]}>My Profile</Text>
    </MotiView>

    <View style={styles.mobContent}>
      <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', damping: 15, delay: 100 }} style={[styles.mobCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
        <Avatar 
          name={user?.name} 
          size={72} 
          style={{ marginBottom: 12 }}
          imageUri={user?.profileImage ? (() => {
            const base = Config.API_URL.replace('/api', '').replace(/\/$/, '');
            const path = user.profileImage.startsWith('http') ? user.profileImage : `${base}${user.profileImage}`;
            return `${path}?v=${imageCacheKey}`;
          })() : undefined}
        />
        <Text style={[styles.mobName, { color: Colors.text }]}>{user?.name || 'Citizen'}</Text>
        <Text style={[styles.mobRole, { color: Colors.primary }]}>{user?.role === 'admin' ? 'ADMINISTRATOR' : 'VERIFIED CITIZEN'}</Text>
        
        <View style={[styles.mobInfoRow, { borderTopColor: Colors.border }]}>
          <View style={styles.mobInfoCol}>
            <Text style={[styles.mobInfoLabel, { color: Colors.secondaryText }]}>Email</Text>
            <Text style={[styles.mobInfoVal, { color: Colors.text }]} numberOfLines={1}>{user?.email || 'N/A'}</Text>
          </View>
          <View style={[styles.mobInfoDivider, { backgroundColor: Colors.border }]} />
          <View style={styles.mobInfoCol}>
            <Text style={[styles.mobInfoLabel, { color: Colors.secondaryText }]}>Phone</Text>
            <Text style={[styles.mobInfoVal, { color: Colors.text }]} numberOfLines={1}>{user?.phone || 'N/A'}</Text>
          </View>
        </View>
      </MotiView>

      <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 200 }}>
        <Text style={[styles.mobSectionTitle, { color: Colors.text }]}>Civic Impact</Text>
        <View style={styles.mobStatsGrid}>
          {[
            { label: 'Reported', val: stats.reported, color: Colors.primary },
            { label: 'Resolved', val: stats.resolved, color: Colors.success },
            { label: 'Pending', val: stats.pending, color: Colors.warning },
            { label: 'Confirmed', val: stats.confirmed, color: Colors.primaryLight }
          ].map((s, i) => (
            <MotiView key={i} from={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', delay: 250 + (i * 100) }} style={[styles.mobStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
              {loadingStats ? <ActivityIndicator size="small" color={s.color} /> : <Text style={[styles.mobStatVal, { color: s.color }]}>{s.val}</Text>}
              <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>{s.label}</Text>
            </MotiView>
          ))}
        </View>
      </MotiView>

      <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 300 }}>
        <Text style={[styles.mobSectionTitle, { color: Colors.text }]}>Account Options</Text>
        <View style={styles.mobActionsList}>
          <TouchableOpacity style={[styles.mobActionRow, { backgroundColor: Colors.card, borderColor: Colors.border }]} onPress={() => router.push('/edit-profile')} activeOpacity={0.7}>
            <View style={[styles.mobActionIconBox, { backgroundColor: Colors.primary + '1A' }]}><Edit3 size={18} color={Colors.primary} /></View>
            <Text style={[styles.mobActionText, { color: Colors.text }]}>Edit Profile Details</Text>
            <ChevronRight size={18} color={Colors.secondaryText} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.mobActionRow, { backgroundColor: Colors.card, borderColor: Colors.border }]} onPress={() => router.push('/settings')} activeOpacity={0.7}>
            <View style={[styles.mobActionIconBox, { backgroundColor: Colors.secondaryText + '1A' }]}><Settings size={18} color={Colors.secondaryText} /></View>
            <Text style={[styles.mobActionText, { color: Colors.text }]}>Settings</Text>
            <ChevronRight size={18} color={Colors.secondaryText} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.mobActionRow, { backgroundColor: Colors.card, borderColor: Colors.error + '40' }]} onPress={() => setLogoutVisible(true)} activeOpacity={0.7}>
            <View style={[styles.mobActionIconBox, { backgroundColor: Colors.error + '1A' }]}><LogOut size={18} color={Colors.error} /></View>
            <Text style={[styles.mobActionText, { color: Colors.error }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </MotiView>
    </View>
  </ScreenContainer>
);

// --------------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------------
export default function Profile() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;

  const { user, setUser, logout } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState({ reported: 0, resolved: 0, pending: 0, confirmed: 0 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [error, setError] = useState('');
  const [imageCacheKey, setImageCacheKey] = useState(() => Date.now());

  const fetchProfileStats = async () => {
    setLoadingStats(true);
    setError('');
    try {
      try {
        const userRes = await api.get('/users/me');
        if (userRes && userRes.data) {
          setUser(userRes.data);
          setImageCacheKey(Date.now());
        }
      } catch (e) {
        console.warn('Failed to refresh user profile:', e);
      }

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

  if (Platform.OS === 'web') {
    return (
      <>
        <WebProfileView
          user={user}
          stats={stats}
          loadingStats={loadingStats}
          setLogoutVisible={setLogoutVisible}
          Colors={Colors}
          t={t}
          router={router}
          imageCacheKey={imageCacheKey}
        />
        <ConfirmDialog visible={logoutVisible} title="Sign Out" message="Are you sure you want to sign out?" confirmText="Sign Out" cancelText="Cancel" isDestructive onConfirm={handleLogout} onCancel={() => setLogoutVisible(false)} />
      </>
    );
  }

  return (
    <>
      <MobileProfile user={user} stats={stats} loadingStats={loadingStats} setLogoutVisible={setLogoutVisible} Colors={Colors} t={t} router={router} imageCacheKey={imageCacheKey} />
      <ConfirmDialog visible={logoutVisible} title="Sign Out" message="Are you sure you want to sign out?" confirmText="Sign Out" cancelText="Cancel" isDestructive onConfirm={handleLogout} onCancel={() => setLogoutVisible(false)} />
    </>
  );
}

// --------------------------------------------------------
// STYLES
// --------------------------------------------------------
const styles = StyleSheet.create({
  // WEB STYLES
  webContainer: {
    flex: 1,
    padding: 32,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 32,
  },
  webProfileLayout: {
    flexDirection: 'row',
    gap: 32,
  },
  webProfileLeft: {
    width: 320,
    gap: 24,
  },
  webCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  webName: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 16,
    marginBottom: 4,
    textAlign: 'center',
  },
  webRole: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  webInfoBox: {
    width: '100%',
    marginTop: 24,
    gap: 16,
  },
  webInfoRow: {
    alignItems: 'center',
  },
  webInfoDivider: {
    height: 1,
    width: '100%',
  },
  webInfoLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  webInfoVal: {
    fontSize: 14,
    fontWeight: '600',
  },
  webActionsGroup: {
    gap: 12,
  },
  webActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    gap: 12,
  },
  webActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  webProfileRight: {
    flex: 1,
  },
  webSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  webStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  webStatCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  webStatIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webStatVal: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  webStatLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },

  // MOBILE STYLES
  mobHeader: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
  },
  mobTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  mobContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  mobCard: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 0,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
    overflow: 'hidden',
  },
  mobName: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  mobRole: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 20,
  },
  mobInfoRow: {
    flexDirection: 'row',
    width: '100%',
    borderTopWidth: 1,
  },
  mobInfoCol: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  mobInfoDivider: {
    width: 1,
    height: '100%',
  },
  mobInfoLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  mobInfoVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  mobSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  mobStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  mobStatCard: {
    width: '48%',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
  },
  mobStatVal: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  mobStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  mobActionsList: {
    gap: 12,
  },
  mobActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: 12,
    gap: 12,
  },
  mobActionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
