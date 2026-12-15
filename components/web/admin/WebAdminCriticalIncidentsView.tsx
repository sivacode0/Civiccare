import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  Image,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {
  AlertOctagon,
  Volume2,
  VolumeX,
  CheckCircle,
  MapPin,
  Layers,
  Phone,
  Mail,
  RefreshCw,
  X,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react-native';
import Avatar from '../../Avatar';
import ConfirmDialog from '../../ConfirmDialog';
import {
  CriticalIncident,
  CriticalIncidentDetails,
} from '../../../services/adminService';
import { Typography } from '../../../constants/theme';
import { formatReadableLocation } from '../../../utils/complaintPresentation';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDateTime,
  webRaisedShadow,
  webShadow,
} from '../WebUi';

interface WebAdminCriticalIncidentsViewProps {
  incidents: CriticalIncident[];
  filteredIncidents: CriticalIncident[];
  unacknowledgedCount: number;
  filterMode: 'ALL' | 'UNACKNOWLEDGED' | 'ACKNOWLEDGED';
  setFilterMode: (m: 'ALL' | 'UNACKNOWLEDGED' | 'ACKNOWLEDGED') => void;
  audioEnabled: boolean;
  enableAudio: () => void;
  onRefresh: () => void;
  onAcknowledge: (id: number) => Promise<void> | void;
  onOpenDetails: (id: number) => void;
  selectedIncidentId: number | null;
  onCloseDetails: () => void;
  incidentDetails: CriticalIncidentDetails | null;
  loadingDetails: boolean;
  Colors: any;
  router: any;
}

export default function WebAdminCriticalIncidentsView({
  incidents,
  filteredIncidents,
  unacknowledgedCount,
  filterMode,
  setFilterMode,
  audioEnabled,
  enableAudio,
  onRefresh,
  onAcknowledge,
  onOpenDetails,
  selectedIncidentId,
  onCloseDetails,
  incidentDetails,
  loadingDetails,
  Colors,
  router,
}: WebAdminCriticalIncidentsViewProps) {
  const { width } = useWindowDimensions();
  const [ackTargetId, setAckTargetId] = useState<number | null>(null);
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        {/* Top Control Strip */}
        <View
          style={[
            styles.controlCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.controlTop, isCompact && styles.stack]}>
            <View style={styles.filterTabs}>
              {(
                [
                  { key: 'UNACKNOWLEDGED', label: `Unacknowledged (${unacknowledgedCount})` },
                  { key: 'ALL', label: `All Incidents (${incidents.length})` },
                  {
                    key: 'ACKNOWLEDGED',
                    label: `Acknowledged (${Math.max(0, incidents.length - unacknowledgedCount)})`,
                  },
                ] as const
              ).map((tab) => {
                const active = filterMode === tab.key;
                const isAlertTab = tab.key === 'UNACKNOWLEDGED' && unacknowledgedCount > 0;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setFilterMode(tab.key)}
                    accessibilityRole="button"
                    style={[
                      styles.tabPill,
                      {
                        backgroundColor: active
                          ? isAlertTab
                            ? Colors.error
                            : Colors.primary
                          : Colors.background,
                        borderColor: active
                          ? isAlertTab
                            ? Colors.error
                            : Colors.primary
                          : Colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        { color: active ? '#FFFFFF' : Colors.secondaryText },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={enableAudio}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: audioEnabled ? '#F0FDF4' : Colors.card,
                    borderColor: audioEnabled ? '#BBF7D0' : Colors.border,
                  },
                ]}
              >
                {audioEnabled ? (
                  <Volume2 size={15} color="#15803D" />
                ) : (
                  <VolumeX size={15} color={Colors.error} />
                )}
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: audioEnabled ? '#15803D' : Colors.text },
                  ]}
                >
                  {audioEnabled ? 'Alert Audio ON' : 'Enable Alert Audio'}
                </Text>
              </Pressable>

              <Pressable
                onPress={onRefresh}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <RefreshCw size={14} color={Colors.secondaryText} />
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                  Refresh
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Incidents Feed */}
        {filteredIncidents.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <View style={[styles.emptyIconBox, { backgroundColor: '#DCFCE7' }]}>
              <CheckCircle size={24} color="#15803D" />
            </View>
            <Text style={[styles.emptyTitle, { color: Colors.text }]}>
              {filterMode === 'UNACKNOWLEDGED'
                ? 'All critical incidents acknowledged'
                : 'No critical incidents in this view'}
            </Text>
            <Text style={[styles.emptySub, { color: Colors.secondaryText }]}>
              Live WebSocket and polling listeners remain active for incoming emergencies.
            </Text>
          </View>
        ) : (
          <View style={styles.cardsGrid}>
            {filteredIncidents.map((inc) => {
              const isAck = Boolean(inc.critical_alert_acknowledged);
              const citizen = inc.citizen;
              return (
                <View
                  key={inc.id}
                  style={[
                    styles.incidentCard,
                    webShadow,
                    {
                      backgroundColor: Colors.card,
                      borderColor: isAck ? Colors.border : '#FECACA',
                      borderLeftWidth: isAck ? 1 : 4,
                      borderLeftColor: isAck ? Colors.border : Colors.error,
                    },
                  ]}
                >
                  <View style={[styles.cardTopRow, isCompact && styles.stack]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View
                        style={[
                          styles.statusTag,
                          {
                            backgroundColor: isAck ? '#DCFCE7' : '#FEE2E2',
                            borderColor: isAck ? '#BBF7D0' : '#FECACA',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            { color: isAck ? '#15803D' : Colors.error },
                          ]}
                        >
                          {isAck ? 'ACKNOWLEDGED' : 'CRITICAL ALERT'}
                        </Text>
                      </View>
                      <Text style={[styles.cidText, { color: Colors.primary }]}>
                        {inc.complaint_number || `#${inc.id}`}
                      </Text>
                    </View>
                    <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                      {formatWebDateTime(inc.timestamp || inc.created_at)}
                    </Text>
                  </View>

                  <View style={[styles.cardBodyRow, isCompact && styles.stack]}>
                    <View style={{ flex: 1.5, minWidth: 0, gap: 6 }}>
                      <Text style={[styles.incTitle, { color: Colors.text }]}>
                        {inc.title || `Emergency Incident #${inc.id}`}
                      </Text>
                      {inc.description ? (
                        <Text
                          style={[styles.incDesc, { color: Colors.secondaryText }]}
                          numberOfLines={2}
                        >
                          {inc.description}
                        </Text>
                      ) : null}
                      <View style={styles.metaLine}>
                        <View style={styles.metaItem}>
                          <MapPin size={14} color={Colors.secondaryText} />
                          <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                            {formatReadableLocation(inc.address, inc.location)}
                          </Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Layers size={14} color={Colors.secondaryText} />
                          <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                            {inc.category}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.citizenBox,
                        { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                      ]}
                    >
                      <Avatar
                        imageUri={citizen?.profile_image}
                        name={citizen?.full_name || citizen?.name || 'Citizen'}
                        size={38}
                      />
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Text style={[styles.citizenName, { color: Colors.text }]} numberOfLines={1}>
                          {citizen?.full_name || citizen?.name || 'Citizen Reporter'}
                        </Text>
                        {citizen?.phone ? (
                          <View style={styles.metaItem}>
                            <Phone size={12} color={Colors.secondaryText} />
                            <Text style={[styles.metaSmall, { color: Colors.secondaryText }]}>
                              {citizen.phone}
                            </Text>
                          </View>
                        ) : null}
                        {citizen?.email ? (
                          <View style={styles.metaItem}>
                            <Mail size={12} color={Colors.secondaryText} />
                            <Text
                              style={[styles.metaSmall, { color: Colors.secondaryText }]}
                              numberOfLines={1}
                            >
                              {citizen.email}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </View>

                  <View style={[styles.cardFooterRow, { borderTopColor: Colors.border }]}>
                    <View style={styles.actionsRow}>
                      <Pressable
                        onPress={() => onOpenDetails(inc.id)}
                        accessibilityRole="button"
                        style={({ hovered }: any) => [
                          styles.secondaryBtn,
                          {
                            backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                            borderColor: Colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                          Inspect Incident
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/complaint-details',
                            params: { id: inc.id },
                          })
                        }
                        accessibilityRole="button"
                        style={({ hovered }: any) => [
                          styles.secondaryBtn,
                          {
                            backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                            borderColor: Colors.border,
                          },
                        ]}
                      >
                        <ExternalLink size={13} color={Colors.primary} />
                        <Text style={[styles.secondaryBtnText, { color: Colors.primary }]}>
                          Manage Case
                        </Text>
                      </Pressable>
                    </View>

                    {!isAck && (
                      <Pressable
                        onPress={() => setAckTargetId(inc.id)}
                        accessibilityRole="button"
                        style={({ hovered }: any) => [
                          styles.dangerBtn,
                          { backgroundColor: hovered ? '#B91C1C' : Colors.error },
                        ]}
                      >
                        <CheckCircle size={15} color="#FFFFFF" />
                        <Text style={styles.dangerBtnText}>Acknowledge & Disarm</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Inspect Incident Modal */}
      <Modal
        visible={selectedIncidentId !== null}
        transparent
        animationType="fade"
        onRequestClose={onCloseDetails}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              webRaisedShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: Colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={18} color={Colors.error} />
                <Text style={[styles.modalTitle, { color: Colors.text }]}>
                  Critical Incident Dossier
                </Text>
              </View>
              <Pressable onPress={onCloseDetails} accessibilityRole="button">
                <X size={20} color={Colors.secondaryText} />
              </Pressable>
            </View>

            {loadingDetails || !incidentDetails ? (
              <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                  Loading incident dossier...
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 500 }} contentContainerStyle={{ padding: 20, gap: 14 }}>
                <View
                  style={[
                    styles.ackBanner,
                    {
                      backgroundColor: incidentDetails.complaint.critical_alert_acknowledged
                        ? '#DCFCE7'
                        : '#FEF2F2',
                      borderColor: incidentDetails.complaint.critical_alert_acknowledged
                        ? '#BBF7D0'
                        : '#FECACA',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: Typography.semiBold,
                      fontSize: 12.5,
                      color: incidentDetails.complaint.critical_alert_acknowledged
                        ? '#15803D'
                        : Colors.error,
                    }}
                  >
                    {incidentDetails.complaint.critical_alert_acknowledged
                      ? 'ACKNOWLEDGED BY MUNICIPAL ADMIN'
                      : 'ACTIVE UNACKNOWLEDGED EMERGENCY'}
                  </Text>
                </View>

                <View style={{ gap: 4 }}>
                  <Text style={[styles.cidText, { color: Colors.primary }]}>
                    {incidentDetails.complaint.complaint_number}
                  </Text>
                  <Text style={[styles.incTitle, { color: Colors.text }]}>
                    {incidentDetails.complaint.title}
                  </Text>
                  <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                    {incidentDetails.complaint.category} ·{' '}
                    {formatReadableLocation(incidentDetails.complaint.location)}
                  </Text>
                  <Text style={[styles.incDesc, { color: Colors.text, marginTop: 6 }]}>
                    {incidentDetails.complaint.description}
                  </Text>
                </View>

                {incidentDetails.complaint.imageUri ? (
                  <Image
                    source={{ uri: incidentDetails.complaint.imageUri }}
                    style={[styles.modalImg, { borderColor: Colors.border }]}
                    resizeMode="cover"
                  />
                ) : null}
              </ScrollView>
            )}

            {incidentDetails && !incidentDetails.complaint.critical_alert_acknowledged && (
              <View style={[styles.modalFooter, { borderTopColor: Colors.border }]}>
                <Pressable
                  onPress={() => setAckTargetId(incidentDetails.complaint.id)}
                  accessibilityRole="button"
                  style={[styles.dangerBtn, { backgroundColor: Colors.error }]}
                >
                  <CheckCircle size={15} color="#FFFFFF" />
                  <Text style={styles.dangerBtnText}>Acknowledge & Disarm</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={ackTargetId !== null}
        title="Acknowledge Critical Incident"
        message="Confirm that emergency response teams have noted this alert and stop the active emergency buzzer?"
        confirmText="Acknowledge Incident"
        cancelText="Cancel"
        isDestructive
        onConfirm={async () => {
          const target = ackTargetId;
          setAckTargetId(null);
          if (target !== null) {
            await onAcknowledge(target);
          }
        }}
        onCancel={() => setAckTargetId(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageContent: { paddingVertical: 24, paddingBottom: 48 },
  container: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 18,
  },
  controlCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  controlTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  stack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  filterTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  tabText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9.5,
    borderRadius: 9,
  },
  dangerBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  emptyCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  emptySub: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
    textAlign: 'center',
    maxWidth: 440,
  },
  cardsGrid: { gap: 14 },
  incidentCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusTagText: {
    fontFamily: Typography.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  cidText: {
    fontFamily: Typography.bold,
    fontSize: 13,
  },
  cardBodyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
  },
  incTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
  },
  incDesc: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  metaLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: Typography.regular,
    fontSize: 13,
  },
  metaSmall: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  citizenBox: {
    flex: 1,
    minWidth: 230,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  citizenName: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 600,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  ackBanner: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  modalImg: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
});
