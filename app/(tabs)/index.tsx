import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator, useWindowDimensions, ScrollView, Platform } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../../components/Avatar';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { Complaint } from '../../types/complaint';
import { handleApiError } from '../../services/api';
import { Config } from '../../constants/config';
import { FilePlus2, AlertTriangle, ArrowRight, MapPin, Activity, CheckCircle2, Clock } from 'lucide-react-native';
import * as Location from 'expo-location';
import { resolveImageUrl } from '../../utils/image';
import NotificationBell from '../../components/NotificationBell';

import { MotiView } from 'moti';

// --------------------------------------------------------
// WEB DESKTOP DASHBOARD
// --------------------------------------------------------
const WebDashboard = ({ user, stats, complaints, loading, error, Colors, t, router }: any) => {
  return (
    <ScrollView style={[styles.webContainer, { backgroundColor: Colors.background }]}>
      <MotiView from={{ opacity: 0, translateY: 10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.webHeader}>
        <View>
          <Text style={[styles.webTitle, { color: Colors.text }]}>CivicCare Command Center</Text>
          <Text style={[styles.webSubtitle, { color: Colors.secondaryText }]}>Welcome back, {user?.name || 'Citizen'}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <NotificationBell />
          <Avatar 
            name={user?.name} 
            size={44}
            imageUri={resolveImageUrl(user?.profileImage)}
          />
        </View>
      </MotiView>

      {/* Main Action Banner */}
      <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400 }} style={styles.webActionBannerRow}>
        <TouchableOpacity 
          style={[styles.webEmergencyBanner, { backgroundColor: '#DC2626' }]} 
          onPress={() => router.push('/emergency-report')}
          activeOpacity={0.88}
        >
          <View style={styles.webActionBannerContent}>
            <View style={styles.webEmergencyIconBadge}>
              <AlertTriangle color="#FFFFFF" size={28} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.webEmergencyTitle}>🚨 EMERGENCY REPORT</Text>
              <Text style={styles.webEmergencySubtitle}>Get immediate attention for dangerous situations (Gas leaks, Accidents, Fires, Floods)</Text>
            </View>
          </View>
          <View style={styles.webActionBtnArrow}>
            <ArrowRight color="#FFFFFF" size={20} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.webStandardReportBanner, { backgroundColor: Colors.card, borderColor: Colors.border }]} 
          onPress={() => router.push('/report')}
          activeOpacity={0.88}
        >
          <View style={styles.webActionBannerContent}>
            <View style={[styles.webIconBox, { backgroundColor: Colors.primary + '1A' }]}>
              <FilePlus2 color={Colors.primary} size={28} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.webStandardTitle, { color: Colors.text }]}>Report a Problem</Text>
              <Text style={[styles.webStandardSubtitle, { color: Colors.secondaryText }]}>Submit standard civic complaints (Potholes, Sanitation, Street Lights)</Text>
            </View>
          </View>
          <View style={[styles.webActionBtnArrow, { backgroundColor: Colors.primary + '1A' }]}>
            <ArrowRight color={Colors.primary} size={20} />
          </View>
        </TouchableOpacity>
      </MotiView>

      <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400, delay: 100 }} style={styles.webStatsRow}>
        <View style={[styles.webStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <View style={[styles.webIconBox, { backgroundColor: Colors.primary + '1A' }]}>
            <Activity color={Colors.primary} size={24} />
          </View>
          <View>
            <Text style={[styles.webStatValue, { color: Colors.text }]}>{stats.totalComplaints}</Text>
            <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>Total Reports</Text>
          </View>
        </View>

        <View style={[styles.webStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <View style={[styles.webIconBox, { backgroundColor: Colors.warning + '1A' }]}>
            <AlertTriangle color={Colors.warning} size={24} />
          </View>
          <View>
            <Text style={[styles.webStatValue, { color: Colors.text }]}>{stats.pending}</Text>
            <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>Pending</Text>
          </View>
        </View>

        <View style={[styles.webStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <View style={[styles.webIconBox, { backgroundColor: '#3B82F61A' }]}>
            <Clock color="#3B82F6" size={24} />
          </View>
          <View>
            <Text style={[styles.webStatValue, { color: Colors.text }]}>{stats.inProgress}</Text>
            <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>In Progress</Text>
          </View>
        </View>

        <View style={[styles.webStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <View style={[styles.webIconBox, { backgroundColor: Colors.success + '1A' }]}>
            <CheckCircle2 color={Colors.success} size={24} />
          </View>
          <View>
            <Text style={[styles.webStatValue, { color: Colors.text }]}>{stats.resolved}</Text>
            <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>Resolved</Text>
          </View>
        </View>
      </MotiView>

      <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400, delay: 200 }} style={styles.webContentGrid}>
        <View style={[styles.webTableCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <View style={styles.webTableHeader}>
            <Text style={[styles.webTableTitle, { color: Colors.text }]}>Recent Reports</Text>
            <TouchableOpacity onPress={() => router.push('/history')} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>View All</Text>
            </TouchableOpacity>
          </View>
          
          {loading ? (
             <ActivityIndicator size="large" color={Colors.primary} style={{ padding: 40 }} />
          ) : complaints.length === 0 ? (
             <Text style={{ padding: 40, textAlign: 'center', color: Colors.secondaryText }}>No reports found.</Text>
          ) : (
            <View style={styles.webTable}>
              <View style={[styles.webTableRow, { borderBottomColor: Colors.border }]}>
                <Text style={[styles.webTableHead, { flex: 2, color: Colors.secondaryText }]}>ISSUE</Text>
                <Text style={[styles.webTableHead, { flex: 1.5, color: Colors.secondaryText }]}>CATEGORY</Text>
                <Text style={[styles.webTableHead, { flex: 2, color: Colors.secondaryText }]}>LOCATION</Text>
                <Text style={[styles.webTableHead, { flex: 1, color: Colors.secondaryText }]}>STATUS</Text>
              </View>
              {complaints.slice(0, 5).map((c: any) => (
                <TouchableOpacity 
                  key={c.id} 
                  style={[styles.webTableRow, styles.webTableRowHover, { borderBottomColor: Colors.border }]}
                  onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                >
                  <Text style={[styles.webTableCell, { flex: 2, fontWeight: '600', color: Colors.text }]} numberOfLines={1}>{c.title}</Text>
                  <Text style={[styles.webTableCell, { flex: 1.5, color: Colors.secondaryText }]} numberOfLines={1}>{c.category}</Text>
                  <Text style={[styles.webTableCell, { flex: 2, color: Colors.secondaryText }]} numberOfLines={1}>{c.location}</Text>
                  <View style={{ flex: 1, alignItems: 'flex-start' }}>
                    <View style={[
                      styles.statusBadge, 
                      { backgroundColor: c.status === 'resolved' ? Colors.success + '1A' : c.status === 'in_progress' ? '#3B82F61A' : Colors.warning + '1A' }
                    ]}>
                      <Text style={[
                        styles.statusText,
                        { color: c.status === 'resolved' ? Colors.success : c.status === 'in_progress' ? '#3B82F6' : Colors.warning }
                      ]}>{c.status.toUpperCase()}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </MotiView>
    </ScrollView>
  );
};

// --------------------------------------------------------
// MOBILE DASHBOARD
// --------------------------------------------------------
const MobileDashboard = ({ user, stats, complaints, loading, onRefresh, refreshing, error, Colors, t, router }: any) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ScreenContainer noBottomInset={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}>
      <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.mobHeader}>
        <View style={styles.mobHeaderTop}>
          <View style={styles.logoCircleSmall}>
            <Activity color="#fff" size={16} />
          </View>
          <Text style={[styles.mobLogoText, { color: Colors.text }]}>CivicCare</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <NotificationBell />
          <Avatar 
            name={user?.name} 
            size={36}
            imageUri={resolveImageUrl(user?.profileImage)}
          />
        </View>
      </MotiView>

      <View style={styles.mobContent}>
        <MotiView from={{ opacity: 0, translateX: -15 }} animate={{ opacity: 1, translateX: 0 }} transition={{ type: 'timing', duration: 300, delay: 100 }}>
          <Text style={[styles.mobGreeting, { color: Colors.secondaryText }]}>{getGreeting()}, {user?.name?.split(' ')[0]}</Text>
          <Text style={[styles.mobQuestion, { color: Colors.text }]}>What can we help you with?</Text>
        </MotiView>

        <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', damping: 15, delay: 200 }}>
          <TouchableOpacity 
            style={[styles.reportBtn, { backgroundColor: Colors.primary }]} 
            onPress={() => router.push('/report')} 
            activeOpacity={0.85} 
          >
            <FilePlus2 color="#fff" size={24} />
            <Text style={styles.reportBtnText}>REPORT AN ISSUE</Text>
          </TouchableOpacity>
          {/* Emergency Quick Report CTA */}
          <TouchableOpacity 
            style={[styles.reportBtn, { backgroundColor: Colors.warning, marginTop: 12 }]} 
            onPress={() => router.push('/emergency-report')} 
            activeOpacity={0.85} 
          >
            <AlertTriangle color="#fff" size={24} />
            <Text style={styles.reportBtnText}>EMERGENCY QUICK REPORT</Text>
          </TouchableOpacity>
        </MotiView>

        <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 300 }}>
          <Text style={[styles.mobSectionTitle, { color: Colors.text }]}>My Activity</Text>
          <View style={styles.mobStatsGrid}>
            <View style={[styles.mobStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
              <Text style={[styles.mobStatVal, { color: Colors.warning }]}>{stats.pending}</Text>
              <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>Pending</Text>
            </View>
            <View style={[styles.mobStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
              <Text style={[styles.mobStatVal, { color: '#3B82F6' }]}>{stats.inProgress}</Text>
              <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>In Progress</Text>
            </View>
            <View style={[styles.mobStatCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
              <Text style={[styles.mobStatVal, { color: Colors.success }]}>{stats.resolved}</Text>
              <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>Resolved</Text>
            </View>
          </View>
        </MotiView>

        <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 400 }}>
          <View style={styles.mobRecentHeader}>
            <Text style={[styles.mobSectionTitle, { color: Colors.text, marginTop: 0 }]}>Recent Reports</Text>
            {complaints.length > 0 && (
              <TouchableOpacity onPress={() => router.push('/history')} activeOpacity={0.7}>
                <Text style={[styles.mobViewAll, { color: Colors.primary }]}>View All</Text>
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 20 }} />
          ) : complaints.length === 0 ? (
            <View style={[styles.mobEmptyState, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
              <Text style={[styles.mobEmptyText, { color: Colors.secondaryText }]}>You haven't reported any issues yet.</Text>
            </View>
          ) : (
            <View style={styles.mobList}>
              {complaints.slice(0, 4).map((c: any, index: number) => (
                <MotiView key={c.id} from={{ opacity: 0, translateX: -10 }} animate={{ opacity: 1, translateX: 0 }} transition={{ type: 'timing', duration: 300, delay: 450 + (index * 50) }}>
                  <TouchableOpacity 
                    style={[styles.mobListCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}
                    onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.mobListCardContent}>
                      <Text style={[styles.mobCardTitle, { color: Colors.text }]} numberOfLines={1}>{c.title}</Text>
                      <Text style={[styles.mobCardCategory, { color: Colors.secondaryText }]}>{c.category}</Text>
                      <View style={styles.mobCardLocRow}>
                        <MapPin size={12} color={Colors.secondaryText} />
                        <Text style={[styles.mobCardLocText, { color: Colors.secondaryText }]} numberOfLines={1}>{c.location}</Text>
                      </View>
                    </View>
                    <View style={[
                      styles.statusBadgeSmall, 
                      { backgroundColor: c.status === 'resolved' ? Colors.success + '1A' : c.status === 'in_progress' ? '#3B82F61A' : Colors.warning + '1A' }
                    ]}>
                      <Text style={[
                        styles.statusTextSmall,
                        { color: c.status === 'resolved' ? Colors.success : c.status === 'in_progress' ? '#3B82F6' : Colors.warning }
                      ]}>{c.status === 'in_progress' ? 'WIP' : c.status.toUpperCase()}</Text>
                    </View>
                  </TouchableOpacity>
                </MotiView>
              ))}
            </View>
          )}
        </MotiView>
      </View>
    </ScreenContainer>
  );
};


// --------------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------------
export default function HomeDashboard() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;

  const { user } = useAuth();
  const router = useRouter();
  
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({ totalComplaints: 0, resolved: 0, inProgress: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboardData = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError('');
    try {
      const statsData = await complaintService.getStats();
      setStats(statsData);
      const complaintsData = await complaintService.getComplaints(user?.id);
      setComplaints(complaintsData);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData(true);
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData(false);
  };

  if (isDesktopWeb) {
    return <WebDashboard user={user} stats={stats} complaints={complaints} loading={loading} error={error} Colors={Colors} t={t} router={router} />;
  }

  return <MobileDashboard user={user} stats={stats} complaints={complaints} loading={loading} refreshing={refreshing} onRefresh={onRefresh} error={error} Colors={Colors} t={t} router={router} />;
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
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  webSubtitle: {
    fontSize: 15,
  },
  webActionBannerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginBottom: 32,
  },
  webEmergencyBanner: {
    flex: 1,
    minWidth: 320,
    padding: 24,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  webStandardReportBanner: {
    flex: 1,
    minWidth: 320,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
  },
  webActionBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  webEmergencyIconBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webEmergencyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  webEmergencySubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  webStandardTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  webStandardSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  webActionBtnArrow: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  webStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginBottom: 32,
  },
  webStatCard: {
    flex: 1,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  webIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webStatValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
  },
  webStatLabel: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  webContentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
  },
  webTableCard: {
    flex: 1,
    minWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  webTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
  },
  webTableTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  primaryButton: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  webTable: {
    width: '100%',
  },
  webTableRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  webTableRowHover: {
    cursor: 'pointer',
  },
  webTableHead: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  webTableCell: {
    fontSize: 14,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // MOBILE STYLES
  mobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  mobHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoCircleSmall: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobLogoText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  mobContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 16,
  },
  mobGreeting: {
    fontSize: 14,
    marginBottom: 4,
  },
  mobQuestion: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 24,
    lineHeight: 32,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 18,
    borderRadius: 16,
    marginBottom: 32,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  reportBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  mobSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  mobStatsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  mobStatCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  mobStatVal: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  mobStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  mobRecentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mobViewAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  mobList: {
    gap: 12,
  },
  mobListCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  mobListCardContent: {
    flex: 1,
  },
  mobCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  mobCardCategory: {
    fontSize: 12,
    marginBottom: 6,
  },
  mobCardLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobCardLocText: {
    fontSize: 12,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusTextSmall: {
    fontSize: 10,
    fontWeight: '800',
  },
  mobEmptyState: {
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  mobEmptyText: {
    fontSize: 14,
  },
});
