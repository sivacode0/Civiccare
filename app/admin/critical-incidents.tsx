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
  useWindowDimensions,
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
import { CivicPalette, Radius, Shadows, Typography } from '../../constants/theme';
import AdminLayout from '../../components/AdminLayout';
import Avatar from '../../components/Avatar';
import { formatReadableLocation } from '../../utils/complaintPresentation';
import { adminService, CriticalIncident, CriticalIncidentDetails } from '../../services/adminService';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

import { useAdminAlerts } from '../../context/AdminAlertContext';
import WebAdminShell from '../../components/web/admin/WebAdminShell';
import WebAdminCriticalIncidentsView from '../../components/web/admin/WebAdminCriticalIncidentsView';

const { width } = Dimensions.get('window');
const isDesktop = Platform.OS === 'web' && width >= 768;

export default function AdminCriticalIncidentsScreen() {
  const router = useRouter();
  const { width: viewportWidth } = useWindowDimensions();
  const isDesktopView = Platform.OS === 'web' && viewportWidth >= 768;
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

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminCriticalIncidentsView
          incidents={incidents}
          filteredIncidents={filteredIncidents}
          unacknowledgedCount={unacknowledgedCount}
          filterMode={filterMode}
          setFilterMode={setFilterMode}
          audioEnabled={audioEnabled}
          enableAudio={enableAudio}
          onRefresh={refreshIncidents}
          onAcknowledge={handleAcknowledge}
          onOpenDetails={handleOpenDetails}
          selectedIncidentId={selectedIncidentId}
          onCloseDetails={() => setSelectedIncidentId(null)}
          incidentDetails={incidentDetails}
          loadingDetails={loadingDetails}
          Colors={Colors}
          router={router}
        />
      </WebAdminShell>
    );
  }

  return (
    <AdminLayout>
      <ScrollView
        style={[styles.container, !isDesktopView && { backgroundColor: CivicPalette.background }]}
        contentContainerStyle={[styles.contentPadding, !isDesktopView && { padding: 16, paddingBottom: 36 }]}
      >
        {/* Header */}
        <View style={[styles.headerRow, !isDesktopView && mobStyles.headerCard]}>
          <View>
            <View style={styles.titleWithBadge}>
              <AlertOctagon size={isDesktopView ? 28 : 22} color={CivicPalette.error} />
              <Text style={[styles.pageTitle, !isDesktopView && mobStyles.pageTitle]}>Critical Incidents</Text>
              {unacknowledgedCount > 0 && (
                <View style={[styles.alertBadge, !isDesktopView && mobStyles.alertBadge]}>
                  <Text style={[styles.alertBadgeText, !isDesktopView && mobStyles.alertBadgeText]}>
                    {unacknowledgedCount} ACTIVE
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.pageSubtitle, !isDesktopView && mobStyles.pageSubtitle]}>
              Real-time emergency monitoring and administrative acknowledgment dispatch center.
            </Text>
          </View>

          {/* Audio Alert Button */}
          <TouchableOpacity
            style={[
              styles.audioButton,
              audioEnabled ? styles.audioButtonActive : styles.audioButtonInactive,
              !isDesktopView && mobStyles.audioButton,
            ]}
            onPress={enableAudio}
          >
            {audioEnabled ? (
              <>
                <Volume2 size={18} color={CivicPalette.success} />
                <Text style={[styles.audioButtonTextActive, !isDesktopView && mobStyles.audioText]}>Audio Alerts ON</Text>
              </>
            ) : (
              <>
                <VolumeX size={18} color={CivicPalette.error} />
                <Text style={[styles.audioButtonTextInactive, !isDesktopView && mobStyles.audioText]}>Enable Audio Alerts</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Filter Bar */}
        <ScrollView
          horizontal={!isDesktopView}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterRow, !isDesktopView && mobStyles.filterRow]}
          style={!isDesktopView ? { marginBottom: 16 } : undefined}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              !isDesktopView && mobStyles.filterChip,
              filterMode === 'UNACKNOWLEDGED' && (isDesktopView ? styles.filterChipActive : mobStyles.filterChipActive),
            ]}
            onPress={() => setFilterMode('UNACKNOWLEDGED')}
          >
            <Text
              style={[
                styles.filterChipText,
                !isDesktopView && mobStyles.filterChipText,
                filterMode === 'UNACKNOWLEDGED' && (isDesktopView ? styles.filterChipTextActive : mobStyles.filterChipTextActive),
              ]}
            >
              Active Alerts ({incidents.filter(i => !i.critical_alert_acknowledged).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              !isDesktopView && mobStyles.filterChip,
              filterMode === 'ACKNOWLEDGED' && (isDesktopView ? styles.filterChipActive : mobStyles.filterChipActive),
            ]}
            onPress={() => setFilterMode('ACKNOWLEDGED')}
          >
            <Text
              style={[
                styles.filterChipText,
                !isDesktopView && mobStyles.filterChipText,
                filterMode === 'ACKNOWLEDGED' && (isDesktopView ? styles.filterChipTextActive : mobStyles.filterChipTextActive),
              ]}
            >
              Acknowledged ({incidents.filter(i => i.critical_alert_acknowledged).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              !isDesktopView && mobStyles.filterChip,
              filterMode === 'ALL' && (isDesktopView ? styles.filterChipActive : mobStyles.filterChipActive),
            ]}
            onPress={() => setFilterMode('ALL')}
          >
            <Text
              style={[
                styles.filterChipText,
                !isDesktopView && mobStyles.filterChipText,
                filterMode === 'ALL' && (isDesktopView ? styles.filterChipTextActive : mobStyles.filterChipTextActive),
              ]}
            >
              All Incidents ({incidents.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>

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
                    !isDesktopView && mobStyles.incidentCard,
                    !isAck && (isDesktopView ? styles.unackCardBorder : mobStyles.unackCardBorder),
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <View
                        style={[
                          styles.typeBadge,
                          isAck
                            ? isDesktopView
                              ? styles.ackBadge
                              : mobStyles.ackBadge
                            : isDesktopView
                            ? styles.criticalBadge
                            : mobStyles.criticalBadge,
                        ]}
                      >
                        <Text style={styles.typeBadgeText}>
                          {isAck ? 'ACKNOWLEDGED' : isDesktopView ? '🚨 CRITICAL ALERT' : 'CRITICAL ALERT'}
                        </Text>
                      </View>
                      <Text style={[styles.complaintNum, !isDesktopView && mobStyles.complaintNum]}>
                        {incident.complaint_number}
                      </Text>
                    </View>
                    <Text style={[styles.timestampText, !isDesktopView && mobStyles.timestampText]}>
                      {incident.timestamp ? new Date(incident.timestamp).toLocaleDateString() : ''}
                    </Text>
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.mainInfoCol}>
                      <Text style={[styles.incidentTitle, !isDesktopView && mobStyles.incidentTitle]}>
                        {incident.title || `Emergency Incident #${incident.id}`}
                      </Text>
                      {incident.description ? (
                        <Text style={[styles.incidentDesc, !isDesktopView && mobStyles.incidentDesc]} numberOfLines={2}>
                          {incident.description}
                        </Text>
                      ) : null}

                      <View style={styles.metaGrid}>
                        <View style={styles.metaItem}>
                          <MapPin size={14} color={CivicPalette.secondaryText} />
                          <Text style={[styles.metaText, !isDesktopView && mobStyles.metaText]} numberOfLines={1}>
                            {isDesktopView
                              ? incident.location || 'Location Not Specified'
                              : formatReadableLocation(incident.location)}
                          </Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Layers size={14} color={CivicPalette.secondaryText} />
                          <Text style={[styles.metaText, !isDesktopView && mobStyles.metaText]}>
                            Category: {incident.category}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Citizen Details Summary */}
                    <View style={[styles.citizenBox, !isDesktopView && mobStyles.citizenBox]}>
                      <Avatar
                        imageUri={citizen?.profile_image}
                        name={citizen?.full_name || 'Citizen'}
                        size={40}
                      />
                      <View style={styles.citizenDetailsCol}>
                        <Text style={[styles.citizenName, !isDesktopView && mobStyles.citizenName]}>
                          {citizen?.full_name || 'Anonymous Citizen'}
                        </Text>
                        {citizen?.phone ? (
                          <View style={styles.citizenMetaRow}>
                            <Phone size={12} color={CivicPalette.secondaryText} />
                            <Text style={styles.citizenMetaText}>{citizen.phone}</Text>
                          </View>
                        ) : null}
                        {citizen?.email ? (
                          <View style={styles.citizenMetaRow}>
                            <Mail size={12} color={CivicPalette.secondaryText} />
                            <Text style={styles.citizenMetaText}>{citizen.email}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  {/* Card Actions */}
                  <View style={[styles.cardActionsRow, !isDesktopView && mobStyles.cardActionsRow]}>
                    <TouchableOpacity
                      style={[styles.detailsBtn, !isDesktopView && mobStyles.detailsBtn]}
                      onPress={() => handleOpenDetails(incident.id)}
                    >
                      <Text style={[styles.detailsBtnText, !isDesktopView && mobStyles.detailsBtnText]}>
                        Inspect Details
                      </Text>
                    </TouchableOpacity>

                    {!isAck ? (
                      <TouchableOpacity
                        style={[styles.ackBtn, !isDesktopView && mobStyles.ackBtn]}
                        onPress={() => handleAcknowledge(incident.id)}
                      >
                        <CheckCircle size={16} color="#FFFFFF" />
                        <Text style={[styles.ackBtnText, !isDesktopView && mobStyles.ackBtnText]}>
                          Acknowledge
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.ackedIndicator}>
                        <CheckCircle size={16} color={CivicPalette.success} />
                        <Text style={[styles.ackedText, !isDesktopView && { fontFamily: Typography.semiBold, color: CivicPalette.success }]}>
                          Acknowledged{' '}
                          {incident.critical_alert_acknowledged_at
                            ? new Date(incident.critical_alert_acknowledged_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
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

const mobStyles = StyleSheet.create({
  headerCard: {
    backgroundColor: CivicPalette.surface,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: CivicPalette.border,
    padding: 16,
    marginBottom: 14,
    gap: 12,
    ...Shadows.card,
  },
  pageTitle: {
    fontFamily: Typography.bold,
    fontSize: 20,
    color: CivicPalette.text,
  },
  pageSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: CivicPalette.secondaryText,
    lineHeight: 18,
  },
  alertBadge: {
    backgroundColor: CivicPalette.errorSoft,
    borderColor: 'rgba(198, 40, 40, 0.30)',
    borderRadius: Radius.pill,
  },
  alertBadgeText: {
    fontFamily: Typography.bold,
    color: CivicPalette.error,
    fontSize: 11,
  },
  audioButton: {
    alignSelf: 'flex-start',
    borderRadius: Radius.md,
  },
  audioText: {
    fontFamily: Typography.semiBold,
  },
  filterRow: {
    marginBottom: 0,
    gap: 8,
    paddingRight: 8,
  },
  filterChip: {
    backgroundColor: CivicPalette.surface,
    borderWidth: 1,
    borderColor: CivicPalette.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 38,
  },
  filterChipActive: {
    backgroundColor: CivicPalette.primary,
    borderColor: CivicPalette.primary,
  },
  filterChipText: {
    fontFamily: Typography.medium,
    fontSize: 13,
    color: CivicPalette.secondaryText,
  },
  filterChipTextActive: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
  },
  incidentCard: {
    backgroundColor: CivicPalette.surface,
    borderRadius: Radius.card,
    borderColor: CivicPalette.border,
    padding: 16,
    ...Shadows.card,
  },
  unackCardBorder: {
    borderColor: CivicPalette.error,
    borderWidth: 1.5,
    backgroundColor: '#FFFBFB',
  },
  criticalBadge: {
    backgroundColor: CivicPalette.error,
  },
  ackBadge: {
    backgroundColor: CivicPalette.success,
  },
  complaintNum: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: CivicPalette.secondaryText,
  },
  timestampText: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: CivicPalette.secondaryText,
  },
  incidentTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: CivicPalette.text,
  },
  incidentDesc: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: CivicPalette.secondaryText,
    lineHeight: 19,
  },
  metaText: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: CivicPalette.secondaryText,
    flexShrink: 1,
  },
  citizenBox: {
    backgroundColor: CivicPalette.background,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: CivicPalette.border,
  },
  citizenName: {
    fontFamily: Typography.semiBold,
    color: CivicPalette.text,
  },
  cardActionsRow: {
    borderTopColor: CivicPalette.border,
    gap: 10,
  },
  detailsBtn: {
    borderColor: CivicPalette.border,
    backgroundColor: CivicPalette.surface,
    borderRadius: Radius.md,
  },
  detailsBtnText: {
    fontFamily: Typography.semiBold,
    color: CivicPalette.text,
  },
  ackBtn: {
    backgroundColor: CivicPalette.error,
    borderRadius: Radius.md,
  },
  ackBtnText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
  },
});
