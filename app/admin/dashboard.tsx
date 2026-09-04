import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Platform,
  Modal,
  Image,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Users,
  FileText,
  Clock,
  CheckCircle,
  AlertOctagon,
  TrendingUp,
  ArrowRight,
  ShieldAlert,
  X,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
} from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import AdminLayout from '../../components/AdminLayout';
import Avatar from '../../components/Avatar';
import { adminService, AdminStats, AdminComplaintSummary, CriticalIncident, CriticalIncidentDetails } from '../../services/adminService';
import { useAdminAlerts } from '../../context/AdminAlertContext';

const { width } = Dimensions.get('window');
const isDesktop = Platform.OS === 'web' && width >= 768;

export default function AdminDashboard() {
  const router = useRouter();
  const { unacknowledgedIncidents, audioEnabled, audioBlocked, audioStatusText, enableAudio, acknowledgeIncident, refreshIncidents } = useAdminAlerts();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentComplaints, setRecentComplaints] = useState<AdminComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const [incidentDetails, setIncidentDetails] = useState<CriticalIncidentDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [statsData, complaintsData] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getComplaints(),
      ]);
      setStats(statsData);
      const list = Array.isArray(complaintsData) ? complaintsData : (complaintsData?.complaints || []);
      setRecentComplaints(list.slice(0, 5));
      setError('');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load dashboard statistics.');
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
    refreshIncidents();
  };

  const handleOpenDetails = async (id: number) => {
    setSelectedIncidentId(id);
    setLoadingDetails(true);
    try {
      const details = await adminService.getCriticalIncidentDetails(id);
      setIncidentDetails(details);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || 'Failed to load incident details.');
      setSelectedIncidentId(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleAcknowledge = async (id: number) => {
    try {
      await acknowledgeIncident(id);
      fetchData(true);
      if (selectedIncidentId === id) {
        handleOpenDetails(id);
      }
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || 'Failed to acknowledge incident.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return { bg: '#D1FAE5', text: '#059669', label: 'Resolved' };
      case 'IN_PROGRESS':
        return { bg: '#DBEAFE', text: '#2563EB', label: 'In Progress' };
      case 'SUBMITTED':
      case 'PENDING':
        return { bg: '#FEF3C7', text: '#D97706', label: 'Pending' };
      default:
        return { bg: '#F3F4F6', text: '#4B5563', label: status };
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading Admin Command Center...</Text>
        </View>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentPadding}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Header Title Bar */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.pageTitle}>Admin Dashboard</Text>
            <Text style={styles.pageSubtitle}>
              Municipal Command & Operation Center
            </Text>
          </View>
          <View style={styles.headerAudioCol}>
            <TouchableOpacity
              style={[
                styles.audioBtn,
                audioEnabled ? styles.audioBtnActive : (audioBlocked ? styles.audioBtnBlocked : styles.audioBtnInactive)
              ]}
              onPress={enableAudio}
              activeOpacity={0.7}
            >
              <Text style={audioEnabled ? styles.audioTextActive : (audioBlocked ? styles.audioTextBlocked : styles.audioTextInactive)}>
                {audioEnabled ? '🔊 Audio ON' : (audioBlocked ? '⚠️ Audio Blocked' : '🔊 ENABLE AUDIO')}
              </Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: audioEnabled ? '#15803D' : (audioBlocked ? '#DC2626' : '#6B7280'), fontWeight: '600', marginTop: 2 }}>
              {audioStatusText}
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* 1. CRITICAL EMERGENCY ALERT SECTION (Top Priority Placement) */}
        {unacknowledgedIncidents.length > 0 ? (
          <View style={styles.criticalSection}>
            <View style={styles.criticalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <AlertOctagon size={24} color="#FFFFFF" />
                <Text style={styles.criticalTitle}>🚨 CRITICAL EMERGENCY ALERT</Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/admin/critical-incidents')}
                style={styles.viewAllCriticalBtn}
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllCriticalText}>View All ({unacknowledgedIncidents.length})</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.criticalList}>
              {unacknowledgedIncidents.slice(0, 3).map((incident) => (
                <View key={incident.id} style={styles.incidentCard}>
                  <View style={styles.incidentMain}>
                    <View style={styles.incidentHeaderRow}>
                      <Text style={styles.incidentReportNum}>
                        Report #{incident.complaint_number || incident.id}
                      </Text>
                      <View style={styles.urgentBadge}>
                        <Text style={styles.urgentBadgeText}>URGENT</Text>
                      </View>
                    </View>

                    <Text style={styles.incidentTitle}>
                      {incident.title || `Emergency Alert #${incident.complaint_number}`}
                    </Text>

                    {incident.description ? (
                      <Text style={styles.incidentDesc} numberOfLines={2}>
                        {incident.description}
                      </Text>
                    ) : null}

                    <View style={styles.incidentMetaGrid}>
                      <View style={styles.metaPair}>
                        <MapPin size={13} color="#DC2626" />
                        <Text style={styles.metaVal}>{incident.location || 'Location Not Specified'}</Text>
                      </View>
                      <View style={styles.metaPair}>
                        <Layers size={13} color="#6B7280" />
                        <Text style={styles.metaVal}>{incident.category}</Text>
                      </View>
                      <View style={styles.metaPair}>
                        <Calendar size={13} color="#6B7280" />
                        <Text style={styles.metaVal}>
                          {incident.timestamp ? new Date(incident.timestamp).toLocaleTimeString() : ''}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.incidentActions}>
                    <TouchableOpacity
                      style={styles.viewBtn}
                      onPress={() => handleOpenDetails(incident.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.viewBtnText}>DETAILS</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.ackBtn}
                      onPress={() => handleAcknowledge(incident.id)}
                      activeOpacity={0.7}
                    >
                      <CheckCircle size={16} color="#FFFFFF" />
                      <Text style={styles.ackBtnText}>ACKNOWLEDGE</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : (
          /* Compact No Emergencies Banner */
          <View style={styles.compactNormalBanner}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <CheckCircle size={20} color="#059669" />
              <View>
                <Text style={styles.normalBannerTitle}>No Active Emergency Alerts</Text>
                <Text style={styles.normalBannerSubtitle}>All municipal monitoring channels are operating normally.</Text>
              </View>
            </View>
          </View>
        )}

        {/* 2. IMPORTANT KPI CARDS (2-Column Grid on Mobile) */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <View style={styles.kpiCardHeader}>
              <Text style={styles.kpiLabel}>Total Citizens</Text>
              <Users size={18} color="#2563EB" />
            </View>
            <Text style={styles.kpiValue}>{stats?.totalUsers ?? '--'}</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiCardHeader}>
              <Text style={styles.kpiLabel}>Total Reports</Text>
              <FileText size={18} color="#4F46E5" />
            </View>
            <Text style={styles.kpiValue}>{stats?.totalComplaints ?? '--'}</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiCardHeader}>
              <Text style={styles.kpiLabel}>Pending</Text>
              <Clock size={18} color="#D97706" />
            </View>
            <Text style={styles.kpiValue}>{stats?.byStatus?.pending ?? 0}</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiCardHeader}>
              <Text style={styles.kpiLabel}>In Progress</Text>
              <TrendingUp size={18} color="#2563EB" />
            </View>
            <Text style={styles.kpiValue}>{stats?.byStatus?.inProgress ?? 0}</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiCardHeader}>
              <Text style={styles.kpiLabel}>Resolved</Text>
              <CheckCircle size={18} color="#059669" />
            </View>
            <Text style={styles.kpiValue}>{stats?.byStatus?.resolved ?? 0}</Text>
          </View>

          <View style={[styles.kpiCard, unacknowledgedIncidents.length > 0 && styles.kpiCardCritical]}>
            <View style={styles.kpiCardHeader}>
              <Text style={[styles.kpiLabel, unacknowledgedIncidents.length > 0 && { color: '#DC2626' }]}>Critical Alerts</Text>
              <AlertOctagon size={18} color="#DC2626" />
            </View>
            <Text style={[styles.kpiValue, { color: '#DC2626' }]}>
              {unacknowledgedIncidents.length > 0 ? unacknowledgedIncidents.length : (stats?.byPriority?.critical ?? 0)}
            </Text>
          </View>
        </View>

        {/* 3. RECENT ACTIVITY SECTION */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Complaints</Text>
            <TouchableOpacity
              style={styles.viewAllLink}
              onPress={() => router.push('/admin/complaints')}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllLinkText}>VIEW ALL</Text>
              <ArrowRight size={14} color="#2563EB" />
            </TouchableOpacity>
          </View>

          <View style={styles.recentList}>
            {recentComplaints.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No recent activity found.</Text>
              </View>
            ) : (
              recentComplaints.map((item) => {
                const badge = getStatusBadge(item.status);
                return (
                  <TouchableOpacity 
                    key={item.id} 
                    style={styles.recentCard}
                    onPress={() => router.push('/admin/complaints')}
                    activeOpacity={0.7}
                  >
                    <View style={styles.recentCardLeft}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.complaintNum}>{item.complaint_number}</Text>
                        <Text style={styles.dateText}>
                          • {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                        </Text>
                      </View>
                      <Text style={styles.complaintTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.complaintCategory}>{item.category} • {item.citizen?.full_name || item.citizen?.name || 'Citizen'}</Text>
                    </View>

                    <View style={styles.recentCardRight}>
                      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.statusText, { color: badge.text }]}>{badge.label}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      {/* Incident Detail Modal */}
      <Modal
        visible={selectedIncidentId !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedIncidentId(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AlertOctagon size={22} color="#DC2626" />
                <Text style={styles.modalTitle}>Critical Incident Details</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedIncidentId(null)} style={styles.closeBtn}>
                <X size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {loadingDetails || !incidentDetails ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Fetching details...</Text>
              </View>
            ) : (
              <ScrollView style={styles.modalBody}>
                {/* Status Indicator */}
                <View
                  style={[
                    styles.modalStatusBanner,
                    incidentDetails.complaint.critical_alert_acknowledged
                      ? styles.modalBannerAck
                      : styles.modalBannerUnack,
                  ]}
                >
                  <Text style={styles.modalBannerText}>
                    {incidentDetails.complaint.critical_alert_acknowledged
                      ? '✓ INCIDENT ACKNOWLEDGED BY ADMIN'
                      : '🚨 UNACKNOWLEDGED EMERGENCY ALARM ACTIVE'}
                  </Text>
                </View>

                {/* Citizen Information Card */}
                <View style={styles.sectionBox}>
                  <Text style={styles.sectionBoxTitle}>CITIZEN INFORMATION</Text>
                  <View style={styles.citizenProfileRow}>
                    <Avatar
                      imageUri={incidentDetails.citizen?.profile_image}
                      name={incidentDetails.citizen?.full_name || 'Citizen'}
                      size={48}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.citizenProfileName}>
                        {incidentDetails.citizen?.full_name || 'Anonymous Citizen'}
                      </Text>
                      <View style={styles.infoLine}>
                        <Mail size={12} color="#6B7280" />
                        <Text style={styles.infoLineText}>{incidentDetails.citizen?.email || 'N/A'}</Text>
                      </View>
                      <View style={styles.infoLine}>
                        <Phone size={12} color="#6B7280" />
                        <Text style={styles.infoLineText}>{incidentDetails.citizen?.phone || 'N/A'}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Incident Information Card */}
                <View style={styles.sectionBox}>
                  <Text style={styles.sectionBoxTitle}>REPORT DATA</Text>
                  <Text style={styles.modalIncidentTitle}>{incidentDetails.complaint.title}</Text>
                  <Text style={styles.modalIncidentNum}>
                    Report #{incidentDetails.complaint.complaint_number}
                  </Text>
                  <Text style={styles.modalIncidentDesc}>{incidentDetails.complaint.description}</Text>

                  <View style={styles.detailsGrid}>
                    <View style={styles.detailGridCell}>
                      <Text style={styles.detailLabel}>Category</Text>
                      <Text style={styles.detailVal}>{incidentDetails.complaint.category}</Text>
                    </View>
                    <View style={styles.detailGridCell}>
                      <Text style={styles.detailLabel}>Priority</Text>
                      <Text style={[styles.detailVal, { color: Colors.error, fontWeight: '700' }]}>
                        {incidentDetails.complaint.priority}
                      </Text>
                    </View>
                    <View style={styles.detailGridCell}>
                      <Text style={styles.detailLabel}>Location</Text>
                      <Text style={styles.detailVal}>{incidentDetails.complaint.location || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailGridCell}>
                      <Text style={styles.detailLabel}>Submitted At</Text>
                      <Text style={styles.detailVal}>
                        {incidentDetails.complaint.timestamp
                          ? new Date(incidentDetails.complaint.timestamp).toLocaleString()
                          : 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Media Image Attachment */}
                {incidentDetails.complaint.imageUri ? (
                  <View style={styles.sectionBox}>
                    <Text style={styles.sectionBoxTitle}>ATTACHED MEDIA</Text>
                    <Image
                      source={{ uri: incidentDetails.complaint.imageUri }}
                      style={styles.attachedImage}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}
              </ScrollView>
            )}

            {/* Modal Actions Footer */}
            {incidentDetails && (
              <View style={styles.modalFooter}>
                {!incidentDetails.complaint.critical_alert_acknowledged ? (
                  <TouchableOpacity
                    style={styles.modalAckBtn}
                    onPress={() => handleAcknowledge(incidentDetails.complaint.id)}
                  >
                    <CheckCircle size={18} color="#FFFFFF" />
                    <Text style={styles.modalAckBtnText}>Acknowledge & Disarm Buzzer</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.modalAckDone}>
                    <CheckCircle size={18} color="#059669" />
                    <Text style={styles.modalAckDoneText}>Incident Acknowledged</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </AdminLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  contentPadding: {
    padding: isDesktop ? 24 : 16,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  headerRow: {
    flexDirection: isDesktop ? 'row' : 'column',
    justifyContent: 'space-between',
    alignItems: isDesktop ? 'center' : 'flex-start',
    gap: 12,
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  headerAudioCol: {
    alignItems: isDesktop ? 'flex-end' : 'flex-start',
  },
  audioBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  audioBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  audioBtnInactive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  audioBtnBlocked: {
    backgroundColor: '#FFF1F2',
    borderColor: '#E11D48',
  },
  audioTextActive: {
    color: '#059669',
    fontWeight: '700',
    fontSize: 13,
  },
  audioTextInactive: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 13,
  },
  audioTextBlocked: {
    color: '#E11D48',
    fontWeight: '800',
    fontSize: 13,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginBottom: 16,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
  },
  compactNormalBanner: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  normalBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  normalBannerSubtitle: {
    fontSize: 12,
    color: '#047857',
    marginTop: 2,
  },
  criticalSection: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  criticalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  criticalTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  viewAllCriticalBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 6,
  },
  viewAllCriticalText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  criticalList: {
    gap: 12,
  },
  incidentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 16,
    flexDirection: isDesktop ? 'row' : 'column',
    justifyContent: 'space-between',
    alignItems: isDesktop ? 'center' : 'stretch',
    gap: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  incidentMain: {
    flex: 1,
  },
  incidentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  incidentReportNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
  urgentBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  urgentBadgeText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 10,
  },
  incidentTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  incidentDesc: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
    marginBottom: 8,
  },
  incidentMetaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  metaPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  incidentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  viewBtn: {
    flex: isDesktop ? undefined : 1,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  ackBtn: {
    flex: isDesktop ? undefined : 2,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  ackBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  kpiCard: {
    width: isDesktop ? 'auto' : '48%',
    flex: isDesktop ? 1 : undefined,
    minWidth: isDesktop ? 150 : '47%',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  kpiCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiCardCritical: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFF5F5',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginTop: 8,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  recentSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  viewAllLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllLinkText: {
    color: '#2563EB',
    fontWeight: '700',
    fontSize: 12,
  },
  recentList: {
    gap: 12,
  },
  emptyCard: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#6B7280',
    fontSize: 14,
  },
  recentCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  recentCardLeft: {
    flex: 1,
    paddingRight: 12,
  },
  complaintNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  complaintTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 2,
  },
  complaintCategory: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  recentCardRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: isDesktop ? 600 : '100%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  closeBtn: {
    padding: 4,
  },
  modalLoading: {
    padding: 60,
    alignItems: 'center',
  },
  modalBody: {
    padding: 16,
  },
  modalStatusBanner: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  modalBannerUnack: {
    backgroundColor: '#FEE2E2',
  },
  modalBannerAck: {
    backgroundColor: '#D1FAE5',
  },
  modalBannerText: {
    fontWeight: '800',
    fontSize: 13,
    color: '#111827',
  },
  sectionBox: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  sectionBoxTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  citizenProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  citizenProfileName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  infoLineText: {
    fontSize: 12,
    color: '#4B5563',
  },
  modalIncidentTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  modalIncidentNum: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  modalIncidentDesc: {
    fontSize: 13,
    color: '#374151',
    marginBottom: 14,
    lineHeight: 18,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailGridCell: {
    width: '47%',
  },
  detailLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  attachedImage: {
    width: '100%',
    height: 180,
    borderRadius: 8,
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  modalAckBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    borderRadius: 8,
  },
  modalAckBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalAckDone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  modalAckDoneText: {
    color: '#059669',
    fontSize: 14,
    fontWeight: '700',
  },
});
