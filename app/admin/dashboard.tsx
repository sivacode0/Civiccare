import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { adminService, AdminStats, AdminComplaintSummary } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'expo-router';
import { 
  Users, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  LogOut, 
  ArrowRight,
  TrendingUp,
  Tag,
  AlertOctagon,
  XCircle,
  HelpCircle
} from 'lucide-react-native';

export default function AdminDashboard() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { logout, user } = useAuth();
  const router = useRouter();

  // States
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentComplaints, setRecentComplaints] = useState<AdminComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [statsData, complaintsData] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getComplaints()
      ]);
      setStats(statsData);
      setRecentComplaints(complaintsData.slice(0, 5));
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return Colors.success;
      case 'IN_PROGRESS':
        return Colors.primaryLight;
      case 'ASSIGNED':
      case 'UNDER_REVIEW':
        return Colors.warning;
      case 'REJECTED':
        return Colors.error;
      case 'SUBMITTED':
      default:
        return Colors.secondaryText;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical':
      case 'High':
        return Colors.error;
      case 'Medium':
        return Colors.warning;
      case 'Low':
      default:
        return Colors.success;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primaryLight} />
        <Text style={styles.loadingText}>Loading Admin Console...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Admin Console</Text>
          <Text style={styles.headerSubtitle}>Welcome back, {user?.name || 'Admin'}</Text>
        </View>
        <TouchableOpacity 
          onPress={logout} 
          style={styles.logoutBtn}
          activeOpacity={0.7}
        >
          <LogOut size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryLight} />
        }
      >
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => fetchData()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : stats ? (
          <>
            {/* Quick Stats Grid */}
            <View style={styles.statsGrid}>
              <View style={styles.statsCard}>
                <View style={[styles.iconWrapper, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                  <FileText size={20} color={Colors.primaryLight} />
                </View>
                <Text style={styles.statsVal}>{stats.totalComplaints}</Text>
                <Text style={styles.statsLabel}>Total Tickets</Text>
              </View>

              <View style={styles.statsCard}>
                <View style={[styles.iconWrapper, { backgroundColor: 'rgba(34, 197, 94, 0.15)' }]}>
                  <CheckCircle size={20} color={Colors.success} />
                </View>
                <Text style={styles.statsVal}>{stats.byStatus.resolved}</Text>
                <Text style={styles.statsLabel}>{t('resolved')}</Text>
              </View>

              <View style={styles.statsCard}>
                <View style={[styles.iconWrapper, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                  <Clock size={20} color={Colors.warning} />
                </View>
                <Text style={styles.statsVal}>
                  {stats.byStatus.inProgress + (stats.byStatus.pending || 0)}
                </Text>
                <Text style={styles.statsLabel}>Active / Open</Text>
              </View>

              <View style={styles.statsCard}>
                <View style={[styles.iconWrapper, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                  <Users size={20} color={Colors.error} />
                </View>
                <Text style={styles.statsVal}>{stats.totalUsers}</Text>
                <Text style={styles.statsLabel}>Citizens Registered</Text>
              </View>
            </View>

            {/* Quick Actions */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Quick Navigation</Text>
            </View>
            <View style={styles.navRow}>
              <TouchableOpacity 
                style={styles.navCard}
                onPress={() => router.push('/admin/complaints')}
                activeOpacity={0.7}
              >
                <FileText size={24} color={Colors.primaryLight} />
                <Text style={styles.navCardTitle}>Manage Tickets</Text>
                <Text style={styles.navCardDesc}>Filter, assign, & resolve</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.navCard}
                onPress={() => router.push('/admin/users')}
                activeOpacity={0.7}
              >
                <Users size={24} color={Colors.success} />
                <Text style={styles.navCardTitle}>Citizens Directory</Text>
                <Text style={styles.navCardDesc}>View profiles & cities</Text>
              </TouchableOpacity>
            </View>

            {/* Recent Complaints */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Tickets</Text>
              <TouchableOpacity 
                onPress={() => router.push('/admin/complaints')}
                style={styles.seeAllBtn}
              >
                <Text style={styles.seeAllText}>See All</Text>
                <ArrowRight size={14} color={Colors.primaryLight} />
              </TouchableOpacity>
            </View>

            <View style={styles.listCard}>
              {recentComplaints.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <HelpCircle size={32} color={Colors.secondaryText} />
                  <Text style={styles.emptyText}>No tickets logged yet.</Text>
                </View>
              ) : (
                recentComplaints.map((item, idx) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.complaintRow,
                      idx === recentComplaints.length - 1 && { borderBottomWidth: 0 }
                    ]}
                    onPress={() => router.push({
                      pathname: '/complaint-details',
                      params: { id: item.id }
                    })}
                    activeOpacity={0.7}
                  >
                    <View style={styles.rowTop}>
                      <Text style={styles.complaintNum}>{item.complaint_number}</Text>
                      <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
                        <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>
                          {item.status.replace('_', ' ')}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.complaintTitle} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.rowBottom}>
                      <Text style={styles.complaintCategory}>{item.category}</Text>
                      <View style={styles.prioDotRow}>
                        <View style={[styles.prioDot, { backgroundColor: getPriorityColor(item.priority) }]} />
                        <Text style={styles.prioText}>{item.priority}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>

            {/* Category Analysis */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Category Breakdowns</Text>
            </View>
            <View style={styles.analysisCard}>
              {Object.keys(stats.byCategory).length === 0 ? (
                <Text style={styles.emptyText}>No data available.</Text>
              ) : (
                Object.entries(stats.byCategory).map(([cat, val]) => {
                  const percentage = Math.round((val / stats.totalComplaints) * 100) || 0;
                  return (
                    <View key={cat} style={styles.progressRow}>
                      <View style={styles.progressLabelRow}>
                        <Text style={styles.progressLabel}>{cat}</Text>
                        <Text style={styles.progressVal}>{val} ({percentage}%)</Text>
                      </View>
                      <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${percentage}%` }]} />
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* Priority Breakdowns */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Priority Distribution</Text>
            </View>
            <View style={styles.analysisCard}>
              {Object.keys(stats.byPriority).length === 0 ? (
                <Text style={styles.emptyText}>No data available.</Text>
              ) : (
                Object.entries(stats.byPriority).map(([prio, val]) => {
                  const percentage = Math.round((val / stats.totalComplaints) * 100) || 0;
                  return (
                    <View key={prio} style={styles.progressRow}>
                      <View style={styles.progressLabelRow}>
                        <Text style={[styles.progressLabel, { color: getPriorityColor(prio) }]}>{prio}</Text>
                        <Text style={styles.progressVal}>{val} ({percentage}%)</Text>
                      </View>
                      <View style={styles.progressBarBg}>
                        <View style={[
                          styles.progressBarFill, 
                          { width: `${percentage}%`, backgroundColor: getPriorityColor(prio) }
                        ]} />
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    height: 70,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: Colors.secondaryText,
    marginTop: 2,
  },
  logoutBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  errorContainer: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorText: {
    fontSize: 14,
    color: Colors.error,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statsCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsVal: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text,
  },
  statsLabel: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginTop: 4,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: 13,
    color: Colors.primaryLight,
    fontWeight: '700',
  },
  navRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  navCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  navCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 4,
  },
  navCardDesc: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  listCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: 24,
  },
  complaintRow: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  complaintNum: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  complaintTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  complaintCategory: {
    fontSize: 12,
    color: Colors.primaryLight,
    fontWeight: '600',
  },
  prioDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  prioText: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.secondaryText,
    textAlign: 'center',
  },
  analysisCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    marginBottom: 24,
    gap: 16,
  },
  progressRow: {
    gap: 8,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  progressVal: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.secondaryCard,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.primaryLight,
  },
});
