import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Image,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertOctagon,
  Volume2,
  VolumeX,
  CheckCircle,
  Clock,
  MapPin,
  Phone,
  Mail,
  User as UserIcon,
  X,
  ShieldAlert,
  Calendar,
  Layers,
  Search,
  Filter,
} from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import AdminLayout from '../../components/AdminLayout';
import Avatar from '../../components/Avatar';
import { adminService, CriticalIncident, CriticalIncidentDetails } from '../../services/adminService';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

import { useAdminAlerts } from '../../context/AdminAlertContext';

const { width } = Dimensions.get('window');
const isDesktop = Platform.OS === 'web' && width >= 768;

export default function AdminCriticalIncidentsScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const {
    incidents,
    unacknowledgedIncidents,
    audioEnabled,
    enableAudio,
    acknowledgeIncident,
    refreshIncidents,
  } = useAdminAlerts();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'UNACKNOWLEDGED' | 'ACKNOWLEDGED'>('UNACKNOWLEDGED');

  // Modal Detail
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const [incidentDetails, setIncidentDetails] = useState<CriticalIncidentDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const unacknowledgedCount = unacknowledgedIncidents.length;

  const handleAcknowledge = async (id: number) => {
    try {
      await acknowledgeIncident(id);
      if (selectedIncidentId === id) {
        handleOpenDetails(id);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Failed to acknowledge incident');
    }
  };

  const handleOpenDetails = async (id: number) => {
    setSelectedIncidentId(id);
    setLoadingDetails(true);
    try {
      const details = await adminService.getCriticalIncidentDetails(id);
      setIncidentDetails(details);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to fetch incident details');
      setSelectedIncidentId(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  // Filtered List
  const filteredIncidents = incidents.filter(item => {
    if (filterMode === 'UNACKNOWLEDGED') return !item.critical_alert_acknowledged;
    if (filterMode === 'ACKNOWLEDGED') return item.critical_alert_acknowledged;
    return true;
  });

  return (
    <AdminLayout>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentPadding}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <View style={styles.titleWithBadge}>
              <AlertOctagon size={28} color={Colors.error} />
              <Text style={styles.pageTitle}>Critical Incidents</Text>
              {unacknowledgedCount > 0 && (
                <View style={styles.alertBadge}>
                  <Text style={styles.alertBadgeText}>{unacknowledgedCount} ACTIVE</Text>
                </View>
              )}
            </View>
            <Text style={styles.pageSubtitle}>
              Real-time emergency monitoring and administrative acknowledgment dispatch center.
            </Text>
          </View>

          {/* Audio Alert Button */}
          <TouchableOpacity
            style={[
              styles.audioButton,
              audioEnabled ? styles.audioButtonActive : styles.audioButtonInactive,
            ]}
            onPress={enableAudio}
          >
            {audioEnabled ? (
              <>
                <Volume2 size={18} color="#059669" />
                <Text style={styles.audioButtonTextActive}>Audio Alerts ON</Text>
              </>
            ) : (
              <>
                <VolumeX size={18} color="#DC2626" />
                <Text style={styles.audioButtonTextInactive}>Enable Audio Alerts</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Filter Bar */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, filterMode === 'UNACKNOWLEDGED' && styles.filterChipActive]}
            onPress={() => setFilterMode('UNACKNOWLEDGED')}
          >
            <Text style={[styles.filterChipText, filterMode === 'UNACKNOWLEDGED' && styles.filterChipTextActive]}>
              Active Alerts ({incidents.filter(i => !i.critical_alert_acknowledged).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filterMode === 'ACKNOWLEDGED' && styles.filterChipActive]}
            onPress={() => setFilterMode('ACKNOWLEDGED')}
          >
            <Text style={[styles.filterChipText, filterMode === 'ACKNOWLEDGED' && styles.filterChipTextActive]}>
              Acknowledged ({incidents.filter(i => i.critical_alert_acknowledged).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filterMode === 'ALL' && styles.filterChipActive]}
            onPress={() => setFilterMode('ALL')}
          >
            <Text style={[styles.filterChipText, filterMode === 'ALL' && styles.filterChipTextActive]}>
              All Incidents ({incidents.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading critical incidents...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : filteredIncidents.length === 0 ? (
          <View style={styles.emptyCard}>
            <ShieldAlert size={48} color="#9CA3AF" />
            <Text style={styles.emptyTitle}>No Critical Incidents</Text>
            <Text style={styles.emptySubtitle}>
              {filterMode === 'UNACKNOWLEDGED'
                ? 'All emergency incidents have been acknowledged.'
                : 'No critical incidents match the selected filter.'}
            </Text>
          </View>
        ) : (
          <View style={styles.incidentsList}>
            {filteredIncidents.map((incident) => {
              const isAck = incident.critical_alert_acknowledged;
              const citizen = incident.citizen;

              return (
                <View
                  key={incident.id}
                  style={[
                    styles.incidentCard,
                    !isAck && styles.unackCardBorder,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <View style={[styles.typeBadge, isAck ? styles.ackBadge : styles.criticalBadge]}>
                        <Text style={styles.typeBadgeText}>
                          {isAck ? 'ACKNOWLEDGED' : '🚨 CRITICAL ALERT'}
                        </Text>
                      </View>
                      <Text style={styles.complaintNum}>{incident.complaint_number}</Text>
                    </View>
                    <Text style={styles.timestampText}>
                      {incident.timestamp ? new Date(incident.timestamp).toLocaleString() : ''}
                    </Text>
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.mainInfoCol}>
                      <Text style={styles.incidentTitle}>
                        {incident.title || `Emergency Incident #${incident.id}`}
                      </Text>
                      {incident.description ? (
                        <Text style={styles.incidentDesc} numberOfLines={2}>
                          {incident.description}
                        </Text>
                      ) : null}

                      <View style={styles.metaGrid}>
                        <View style={styles.metaItem}>
                          <MapPin size={14} color="#6B7280" />
                          <Text style={styles.metaText}>{incident.location || 'Location Not Specified'}</Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Layers size={14} color="#6B7280" />
                          <Text style={styles.metaText}>Category: {incident.category}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Citizen Details Summary */}
                    <View style={styles.citizenBox}>
                      <Avatar
                        imageUri={citizen?.profile_image}
                        name={citizen?.full_name || 'Citizen'}
                        size={40}
                      />
                      <View style={styles.citizenDetailsCol}>
                        <Text style={styles.citizenName}>{citizen?.full_name || 'Anonymous Citizen'}</Text>
                        {citizen?.phone ? (
                          <View style={styles.citizenMetaRow}>
                            <Phone size={12} color="#6B7280" />
                            <Text style={styles.citizenMetaText}>{citizen.phone}</Text>
                          </View>
                        ) : null}
                        {citizen?.email ? (
                          <View style={styles.citizenMetaRow}>
                            <Mail size={12} color="#6B7280" />
                            <Text style={styles.citizenMetaText}>{citizen.email}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  {/* Card Actions */}
                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={styles.detailsBtn}
                      onPress={() => handleOpenDetails(incident.id)}
                    >
                      <Text style={styles.detailsBtnText}>Inspect Details</Text>
                    </TouchableOpacity>

                    {!isAck ? (
                      <TouchableOpacity
                        style={styles.ackBtn}
                        onPress={() => handleAcknowledge(incident.id)}
                      >
                        <CheckCircle size={16} color="#FFFFFF" />
                        <Text style={styles.ackBtnText}>Acknowledge Incident</Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.ackedIndicator}>
                        <CheckCircle size={16} color="#059669" />
                        <Text style={styles.ackedText}>
                          Acknowledged {incident.critical_alert_acknowledged_at ? new Date(incident.critical_alert_acknowledged_at).toLocaleTimeString() : ''}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Control Modal */}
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
                <AlertOctagon size={24} color={Colors.error} />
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
                      size={54}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.citizenProfileName}>
                        {incidentDetails.citizen?.full_name || 'Anonymous Citizen'}
                      </Text>
                      <View style={styles.infoLine}>
                        <Mail size={14} color="#6B7280" />
                        <Text style={styles.infoLineText}>{incidentDetails.citizen?.email || 'N/A'}</Text>
                      </View>
                      <View style={styles.infoLine}>
                        <Phone size={14} color="#6B7280" />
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
                    <CheckCircle size={20} color="#059669" />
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
  headerRow: {
    flexDirection: isDesktop ? 'row' : 'column',
    justifyContent: 'space-between',
    alignItems: isDesktop ? 'center' : 'flex-start',
    gap: 16,
    marginBottom: 20,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  alertBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  alertBadgeText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 11,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  audioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
  },
  audioButtonActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  audioButtonInactive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  audioButtonTextActive: {
    color: '#059669',
    fontWeight: '700',
    fontSize: 13,
  },
  audioButtonTextInactive: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 13,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: '#E5E7EB',
  },
  filterChipActive: {
    backgroundColor: '#1F2937',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  centerContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 14,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  incidentsList: {
    gap: 16,
  },
  incidentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  unackCardBorder: {
    borderColor: '#EF4444',
    borderWidth: 2,
    backgroundColor: '#FFF5F5',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  criticalBadge: {
    backgroundColor: '#DC2626',
  },
  ackBadge: {
    backgroundColor: '#059669',
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  complaintNum: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
  },
  timestampText: {
    fontSize: 12,
    color: '#6B7280',
  },
  cardBody: {
    flexDirection: isDesktop ? 'row' : 'column',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 16,
  },
  mainInfoCol: {
    flex: 1,
  },
  incidentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  incidentDesc: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 10,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#6B7280',
  },
  citizenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    minWidth: isDesktop ? 260 : undefined,
  },
  citizenDetailsCol: {
    gap: 2,
  },
  citizenName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
  },
  citizenMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  citizenMetaText: {
    fontSize: 12,
    color: '#4B5563',
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: isDesktop ? 'flex-end' : 'space-between',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 14,
  },
  detailsBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    flex: isDesktop ? undefined : 1,
  },
  detailsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 8,
    flex: isDesktop ? undefined : 2,
  },
  ackBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  ackedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ackedText: {
    color: '#059669',
    fontSize: 13,
    fontWeight: '600',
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
    width: isDesktop ? 650 : '100%',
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
    gap: 16,
  },
  citizenProfileName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  infoLineText: {
    fontSize: 13,
    color: '#4B5563',
  },
  modalIncidentTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  modalIncidentNum: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  modalIncidentDesc: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 16,
    lineHeight: 20,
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
    height: 200,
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
    fontSize: 15,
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
    fontSize: 15,
    fontWeight: '700',
  },
});
