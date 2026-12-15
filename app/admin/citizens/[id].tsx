import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  RefreshControl,
  Image,
  Platform,
  useWindowDimensions
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  AlertOctagon, 
  ShieldAlert,
  Building,
  TrendingUp
} from 'lucide-react-native';
import { useTheme } from '../../../context/ThemeContext';
import { adminService, AdminUserDetails } from '../../../services/adminService';
import Avatar from '../../../components/Avatar';
import AdminLayout from '../../../components/AdminLayout';
import StatusBadge from '../../../components/StatusBadge';
import { resolveImageUrl } from '../../../utils/image';
import { formatReadableLocation } from '../../../utils/complaintPresentation';
import { Radius, Shadows, Typography } from '../../../constants/theme';
import WebAdminShell from '../../../components/web/admin/WebAdminShell';
import { WebAdminCitizenDetailView } from '../../../components/web/admin/WebAdminPeopleViews';

export default function AdminCitizenDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: Colors } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktop), [Colors, isDesktop]);
  const router = useRouter();

  // States
  const [citizen, setCitizen] = useState<AdminUserDetails | null>(null);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = async (silent = false) => {
    if (!id) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const [citizenData, complaintsData] = await Promise.all([
        adminService.getCitizen(id),
        adminService.getCitizenComplaints(id)
      ]);
      setCitizen(citizenData);
      setComplaints(complaintsData || []);
    } catch (err: any) {
      console.error('Failed to load citizen profile:', err);
      setError(err?.response?.data?.detail || 'Failed to load citizen profile details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'N/A';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'N/A';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RESOLVED': return Colors.success;
      case 'IN_PROGRESS': return Colors.primaryLight;
      case 'ASSIGNED': case 'UNDER_REVIEW': return Colors.warning;
      case 'REJECTED': return Colors.error;
      default: return Colors.secondaryText;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': case 'High': return Colors.error;
      case 'Medium': return Colors.warning;
      default: return Colors.success;
    }
  };

  // Calculate statistics from citizen detail / complaints
  const stats = citizen?.stats || {
    total_reports: complaints.length,
    pending_reports: complaints.filter(c => ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED'].includes(c.status)).length,
    in_progress_reports: complaints.filter(c => c.status === 'IN_PROGRESS').length,
    resolved_reports: complaints.filter(c => c.status === 'RESOLVED').length,
    emergency_reports: complaints.filter(c => c.is_emergency).length,
    critical_reports: complaints.filter(c => c.is_critical).length,
  };

  const citizenName = citizen?.name || (citizen as any)?.full_name || 'Citizen Profile';
  const citizenImage = citizen?.profileImage || (citizen as any)?.profile_image;
  const citizenActive = citizen?.isActive ?? (citizen as any)?.is_active ?? true;
  const citizenJoined = citizen?.createdAt || (citizen as any)?.created_at;

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminCitizenDetailView
          citizen={citizen}
          complaints={complaints}
          loading={loading}
          error={error}
          onRetry={() => loadData()}
          Colors={Colors}
          router={router}
        />
      </WebAdminShell>
    );
  }

  return (
    <AdminLayout title="CITIZEN PROFILE">
      <View style={styles.container}>
        {/* Header Bar with Back to Citizens button */}
        <View style={styles.topBar}>
          <TouchableOpacity 
            onPress={() => router.push('/admin/citizens')} 
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <ArrowLeft size={20} color={Colors.text} />
            <Text style={styles.backBtnText}>Back to Citizens</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primaryLight} />
            <Text style={styles.loadingText}>Loading Citizen Profile...</Text>
          </View>
        ) : error || !citizen ? (
          <View style={styles.centerContainer}>
            <ShieldAlert size={48} color={Colors.error} />
            <Text style={styles.errorText}>{error || 'Citizen profile not found.'}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => loadData()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backLink} onPress={() => router.push('/admin/citizens')}>
              <Text style={styles.backLinkText}>Return to Citizens Directory</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryLight} />}
          >
            {/* Citizen Profile Header Card */}
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <Avatar 
                  name={citizenName} 
                  imageUri={citizenImage} 
                  size={64} 
                />
                <View style={styles.profileMainInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.fullName}>{citizenName}</Text>
                    <View style={[
                      styles.statusBadge, 
                      citizenActive ? styles.statusActive : styles.statusInactive
                    ]}>
                      <Text style={[
                        styles.statusBadgeText,
                        citizenActive ? styles.statusActiveText : styles.statusInactiveText
                      ]}>
                        {citizenActive ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.roleTag}>Role: {(citizen.role || 'citizen').toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.contactDetailsGrid}>
                <View style={styles.detailItem}>
                  <Mail size={16} color={Colors.secondaryText} />
                  <Text style={styles.detailText}>{citizen.email}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Phone size={16} color={Colors.secondaryText} />
                  <Text style={styles.detailText}>{citizen.phone || 'No phone provided'}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Building size={16} color={Colors.secondaryText} />
                  <Text style={styles.detailText}>City: {citizen.city || 'N/A'}</Text>
                </View>

                <View style={styles.detailItem}>
                  <MapPin size={16} color={Colors.secondaryText} />
                  <Text style={styles.detailText}>Address: {citizen.address || 'N/A'}</Text>
                </View>

                <View style={styles.detailItem}>
                  <Calendar size={16} color={Colors.secondaryText} />
                  <Text style={styles.detailText}>Joined on {formatDate(citizenJoined)}</Text>
                </View>
              </View>
            </View>

            {/* Statistics Section */}
            <Text style={styles.sectionTitle}>REPORT STATISTICS</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <FileText size={18} color={Colors.primaryLight} />
                <Text style={styles.statVal}>{stats.total_reports}</Text>
                <Text style={styles.statLabel}>TOTAL REPORTS</Text>
              </View>

              <View style={styles.statCard}>
                <Clock size={18} color={Colors.warning} />
                <Text style={styles.statVal}>{stats.pending_reports}</Text>
                <Text style={styles.statLabel}>PENDING</Text>
              </View>

              <View style={styles.statCard}>
                {isDesktop ? (
                  <ActivityIndicator size="small" color={Colors.primaryLight} style={{ height: 18 }} />
                ) : (
                  <TrendingUp size={18} color="#0F766E" />
                )}
                <Text style={styles.statVal}>{stats.in_progress_reports}</Text>
                <Text style={styles.statLabel}>IN PROGRESS</Text>
              </View>

              <View style={styles.statCard}>
                <CheckCircle size={18} color={Colors.success} />
                <Text style={styles.statVal}>{stats.resolved_reports}</Text>
                <Text style={styles.statLabel}>RESOLVED</Text>
              </View>

              <View style={styles.statCard}>
                <AlertTriangle size={18} color={Colors.error} />
                <Text style={styles.statVal}>{stats.emergency_reports}</Text>
                <Text style={styles.statLabel}>EMERGENCY</Text>
              </View>

              <View style={styles.statCard}>
                <AlertOctagon size={18} color={Colors.error} />
                <Text style={styles.statVal}>{stats.critical_reports}</Text>
                <Text style={styles.statLabel}>CRITICAL</Text>
              </View>
            </View>

            {/* Complete Report History */}
            <Text style={styles.sectionTitle}>REPORT HISTORY ({complaints.length})</Text>

            {complaints.length === 0 ? (
              <View style={styles.emptyHistory}>
                <FileText size={40} color={Colors.secondaryText} />
                <Text style={styles.emptyHistoryText}>This citizen has not submitted any reports yet.</Text>
              </View>
            ) : (
              <View style={styles.historyList}>
                {complaints.map((item) => {
                  const imgUrl = resolveImageUrl(item.image_url || item.imageUri);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.historyCard}
                      activeOpacity={0.7}
                      onPress={() => router.push({
                        pathname: '/complaint-details',
                        params: { id: item.id }
                      })}
                    >
                      <View style={styles.historyCardHeader}>
                        <Text style={styles.complaintNum}>#{item.complaint_number || item.id}</Text>
                        <StatusBadge status={item.status} />
                      </View>

                      <Text style={styles.historyTitle}>{item.title}</Text>
                      
                      {item.description ? (
                        <Text style={styles.historyDesc} numberOfLines={2}>{item.description}</Text>
                      ) : null}

                      {imgUrl ? (
                        <Image source={{ uri: imgUrl }} style={styles.complaintImage} resizeMode="cover" />
                      ) : null}

                      <View style={styles.historyMetaRow}>
                        <View style={styles.metaBadge}>
                          <Text style={styles.metaCategoryText}>{item.category || 'General'}</Text>
                        </View>
                        <View style={styles.prioBadge}>
                          <AlertTriangle size={12} color={getPriorityColor(item.priority)} />
                          <Text style={[styles.prioText, { color: getPriorityColor(item.priority) }]}>
                            {item.priority || 'Medium'}
                          </Text>
                        </View>
                        {item.is_emergency && (
                          <View style={[styles.flagBadge, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                            <Text style={styles.flagTextRed}>EMERGENCY</Text>
                          </View>
                        )}
                        {item.is_critical && (
                          <View style={[styles.flagBadge, { backgroundColor: 'rgba(239, 68, 68, 0.25)' }]}>
                            <Text style={styles.flagTextRed}>CRITICAL</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.historyFooter}>
                        <View style={styles.locationRow}>
                          <MapPin size={12} color={Colors.secondaryText} />
                          <Text style={styles.locationText} numberOfLines={1}>
                            {isDesktop ? (item.address || item.location || 'No location provided') : formatReadableLocation(item.address, item.location)}
                          </Text>
                        </View>
                        <Text style={styles.dateText}>{formatDate(item.created_at || item.createdAt)}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </AdminLayout>
  );
}

const getStyles = (Colors: any, isDesktop: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: isDesktop ? 20 : 16,
    paddingVertical: 12,
    backgroundColor: isDesktop ? 'transparent' : Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: isDesktop ? Colors.card : Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    borderRadius: Radius.md,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: isDesktop ? undefined : Typography.semiBold,
    color: Colors.text,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: Colors.error,
    textAlign: 'center',
    marginTop: 12,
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
  },
  backLink: {
    marginTop: 12,
    padding: 8,
  },
  backLinkText: {
    color: Colors.primaryLight,
    fontWeight: '600',
  },
  scrollContent: {
    padding: isDesktop ? 20 : 16,
    paddingBottom: 32,
    gap: 16,
  },
  profileCard: {
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 16 : Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 20 : 16,
    gap: 16,
    ...(isDesktop ? {} : Shadows.card),
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  profileMainInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fullName: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
    flex: 1,
  },
  roleTag: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryLight,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusActive: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  statusInactive: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusActiveText: {
    color: Colors.success,
  },
  statusInactiveText: {
    color: Colors.error,
  },
  contactDetailsGrid: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 14,
    gap: 10,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.secondaryText,
    letterSpacing: 0.8,
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: isDesktop ? '31%' : '48.4%',
    backgroundColor: Colors.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 12 : 14,
    alignItems: 'center',
    gap: 6,
    ...(isDesktop ? {} : Shadows.card),
  },
  statVal: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.secondaryText,
    textAlign: 'center',
  },
  emptyHistory: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyHistoryText: {
    fontSize: 14,
    color: Colors.secondaryText,
    textAlign: 'center',
  },
  historyList: {
    gap: 12,
  },
  historyCard: {
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 14 : Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 10,
    ...(isDesktop ? {} : Shadows.card),
  },
  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  complaintNum: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.secondaryText,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  historyDesc: {
    fontSize: 13,
    color: Colors.secondaryText,
    lineHeight: 18,
  },
  complaintImage: {
    width: '100%',
    height: 160,
    borderRadius: 10,
    marginTop: 4,
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  metaBadge: {
    backgroundColor: Colors.secondaryCard,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metaCategoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
  prioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  prioText: {
    fontSize: 11,
    fontWeight: '800',
  },
  flagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  flagTextRed: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.error,
  },
  historyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    marginTop: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    marginRight: 8,
  },
  locationText: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  dateText: {
    fontSize: 12,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
});
