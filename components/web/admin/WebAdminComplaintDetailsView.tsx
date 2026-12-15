import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  ClipboardList,
  AlertTriangle,
  Building2,
  UserCheck,
  Clock,
  ShieldAlert,
  User as UserIcon,
  Check,
  CheckCircle2,
} from 'lucide-react-native';
import StatusBadge from '../../StatusBadge';
import ErrorMessage from '../../ErrorMessage';
import ConfirmDialog from '../../ConfirmDialog';
import { Complaint } from '../../../types/complaint';
import { AdminUser } from '../../../services/adminService';
import { Typography } from '../../../constants/theme';
import { formatReadableLocation } from '../../../utils/complaintPresentation';
import { resolveImageUrl } from '../../../utils/image';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDateTime,
  getWebPriorityStyle,
  webShadow,
} from '../WebUi';

interface StatusOpt {
  label: string;
  value: string;
}

interface WebAdminComplaintDetailsViewProps {
  complaint: Complaint | null;
  loading: boolean;
  error: string;
  onBack: () => void;
  onRetry: () => void;
  statusOptions: StatusOpt[];
  selectedStatus: string;
  setSelectedStatus: (s: string) => void;
  admins: AdminUser[];
  selectedAdminId: number | null;
  setSelectedAdminId: (id: number | null) => void;
  updating: boolean;
  onApplyChanges: () => Promise<void> | void;
  Colors: any;
  t: (k: any) => string;
}

export default function WebAdminComplaintDetailsView({
  complaint,
  loading,
  error,
  onBack,
  onRetry,
  statusOptions,
  selectedStatus,
  setSelectedStatus,
  admins,
  selectedAdminId,
  setSelectedAdminId,
  updating,
  onApplyChanges,
  Colors,
  t,
}: WebAdminComplaintDetailsViewProps) {
  const { width } = useWindowDimensions();
  const [confirmRejectVisible, setConfirmRejectVisible] = useState(false);
  const [appliedMessage, setAppliedMessage] = useState('');

  const isTwoColumns = width >= 960;
  const isCompact = width < 640;

  const resolvedImg = complaint
    ? resolveImageUrl(complaint.imageUri || (complaint as any).image_url)
    : undefined;
  const readableLocation = complaint
    ? formatReadableLocation(complaint.location, (complaint as any).address)
    : 'Location unavailable';
  const priorityStyle = getWebPriorityStyle(complaint?.priority);

  const executeApply = async () => {
    setAppliedMessage('');
    await onApplyChanges();
    setAppliedMessage('Administrator changes saved.');
  };

  const handleSavePress = () => {
    if (selectedStatus === 'REJECTED' && complaint?.status !== 'REJECTED') {
      setConfirmRejectVisible(true);
      return;
    }
    executeApply();
  };

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        <View style={styles.topRow}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.backBtn,
              {
                backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                borderColor: Colors.border,
              },
            ]}
          >
            <ArrowLeft size={16} color={Colors.text} />
            <Text style={[styles.backBtnText, { color: Colors.text }]}>
              Back to Complaints
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View
            style={[
              styles.stateCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.stateText, { color: Colors.secondaryText }]}>
              Loading case dossier...
            </Text>
          </View>
        ) : error || !complaint ? (
          <View
            style={[
              styles.stateCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ErrorMessage message={error || 'Complaint not found.'} onRetry={onRetry} />
          </View>
        ) : (
          <View style={[styles.grid, isTwoColumns && styles.gridTwoCols]}>
            {/* Main Dossier Column */}
            <View style={styles.mainCol}>
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <View style={styles.badgeHeader}>
                  <View style={styles.idGroup}>
                    {(complaint.is_emergency || complaint.is_critical) && (
                      <View
                        style={[
                          styles.emergencyTag,
                          { backgroundColor: '#FEE2E2', borderColor: '#FECACA' },
                        ]}
                      >
                        <AlertTriangle size={12} color={Colors.error} />
                        <Text style={[styles.emergencyTagText, { color: Colors.error }]}>
                          EMERGENCY
                        </Text>
                      </View>
                    )}
                    <Text style={[styles.refId, { color: Colors.primary }]}>
                      {complaint.complaint_number || `#${complaint.id}`}
                    </Text>
                    <View
                      style={[
                        styles.priorityChip,
                        { backgroundColor: priorityStyle.bg, borderColor: priorityStyle.border },
                      ]}
                    >
                      <Text style={[styles.priorityChipText, { color: priorityStyle.text }]}>
                        {priorityStyle.label} Priority
                      </Text>
                    </View>
                  </View>

                  <StatusBadge status={complaint.status} variant="web" />
                </View>

                <Text style={[styles.categoryKicker, { color: Colors.secondaryText }]}>
                  {complaint.category || 'Civic Issue'}
                </Text>

                <Text style={[styles.title, { color: Colors.text }]}>
                  {complaint.title}
                </Text>

                <View style={styles.metaBar}>
                  <View style={styles.metaItem}>
                    <Calendar size={14} color={Colors.secondaryText} />
                    <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                      Submitted {formatWebDateTime(complaint.createdAt)}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <MapPin size={14} color={Colors.secondaryText} />
                    <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                      {readableLocation}
                    </Text>
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: Colors.border }]} />

                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionLabel, { color: Colors.secondaryText }]}>
                    {t('Description')}
                  </Text>
                  <Text style={[styles.description, { color: Colors.text }]}>
                    {complaint.description}
                  </Text>
                </View>

                {resolvedImg ? (
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionLabel, { color: Colors.secondaryText }]}>
                      Evidence Photo
                    </Text>
                    <Image
                      source={{ uri: resolvedImg }}
                      style={[styles.evidenceImg, { borderColor: Colors.border }]}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}
              </View>

              {/* Status History */}
              {complaint.updates && complaint.updates.length > 0 && (
                <View
                  style={[
                    styles.card,
                    webShadow,
                    { backgroundColor: Colors.card, borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.cardHeading, { color: Colors.text }]}>
                    Status History Log
                  </Text>
                  <View style={{ gap: 10 }}>
                    {complaint.updates.map((upd, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.updateItem,
                          { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                        ]}
                      >
                        <ClipboardList size={16} color={Colors.primary} style={{ marginTop: 2 }} />
                        <View style={{ flex: 1, gap: 3 }}>
                          <Text style={[styles.updateMessage, { color: Colors.text }]}>
                            {upd.message}
                          </Text>
                          <Text style={[styles.updateTime, { color: Colors.secondaryText }]}>
                            {formatWebDateTime(upd.time)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* Right Operations & Admin Controls Column */}
            <View style={styles.sideCol}>
              {/* Administrator Controls Card */}
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: '#BFDBFE' },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ShieldAlert size={18} color={Colors.primary} />
                  <Text style={[styles.cardHeading, { color: Colors.text }]}>
                    Administrator Controls
                  </Text>
                </View>

                {appliedMessage ? (
                  <View style={styles.successBanner}>
                    <CheckCircle2 size={15} color="#15803D" />
                    <Text style={styles.successText}>{appliedMessage}</Text>
                  </View>
                ) : null}

                <View style={{ gap: 8 }}>
                  <Text style={[styles.sectionLabel, { color: Colors.secondaryText }]}>
                    Set Status
                  </Text>
                  <View style={styles.chipsWrap}>
                    {statusOptions.map((opt) => {
                      const active = selectedStatus === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => {
                            setAppliedMessage('');
                            setSelectedStatus(opt.value);
                          }}
                          accessibilityRole="button"
                          style={[
                            styles.chipBtn,
                            {
                              backgroundColor: active
                                ? opt.value === 'REJECTED'
                                  ? '#475569'
                                  : Colors.primary
                                : '#F8FAFC',
                              borderColor: active
                                ? opt.value === 'REJECTED'
                                  ? '#475569'
                                  : Colors.primary
                                : Colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? '#FFFFFF' : Colors.text },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={[styles.sectionLabel, { color: Colors.secondaryText }]}>
                    Assign Inspecting Officer
                  </Text>
                  {admins.length === 0 ? (
                    <Text style={[styles.updateTime, { color: Colors.secondaryText }]}>
                      Loading officers...
                    </Text>
                  ) : (
                    <View style={styles.chipsWrap}>
                      {admins.map((adm) => {
                        const admNum = parseInt(adm.id, 10);
                        const active = selectedAdminId === admNum;
                        return (
                          <Pressable
                            key={adm.id}
                            onPress={() => setSelectedAdminId(active ? null : admNum)}
                            accessibilityRole="button"
                            style={[
                              styles.officerChip,
                              {
                                backgroundColor: active ? Colors.primaryLight : '#F8FAFC',
                                borderColor: active ? Colors.primary : Colors.border,
                              },
                            ]}
                          >
                            <UserIcon
                              size={13}
                              color={active ? Colors.primary : Colors.secondaryText}
                            />
                            <Text
                              style={[
                                styles.chipText,
                                { color: active ? Colors.primary : Colors.text },
                              ]}
                            >
                              {adm.name}
                            </Text>
                            {active && <Check size={12} color={Colors.primary} />}
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>

                <Pressable
                  onPress={handleSavePress}
                  disabled={updating}
                  accessibilityRole="button"
                  style={({ hovered }: any) => [
                    styles.applyBtn,
                    {
                      backgroundColor: hovered ? Colors.primaryDark : Colors.primary,
                      opacity: updating ? 0.65 : 1,
                    },
                  ]}
                >
                  {updating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.applyBtnText}>Apply Control Changes</Text>
                  )}
                </Pressable>
              </View>

              {/* Department & SLA Card */}
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <Text style={[styles.cardHeading, { color: Colors.text }]}>
                  Department & SLA
                </Text>

                <View style={styles.sideRow}>
                  <View style={[styles.sideIconBox, { backgroundColor: Colors.primaryLight }]}>
                    <Building2 size={16} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sideLabel, { color: Colors.secondaryText }]}>
                      Assigned Department
                    </Text>
                    <Text style={[styles.sideValue, { color: Colors.text }]}>
                      {complaint.department || 'General Municipal Services'}
                    </Text>
                  </View>
                </View>

                <View style={styles.sideRow}>
                  <View style={[styles.sideIconBox, { backgroundColor: Colors.primaryLight }]}>
                    <UserCheck size={16} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sideLabel, { color: Colors.secondaryText }]}>
                      Assigned Officer
                    </Text>
                    <Text style={[styles.sideValue, { color: Colors.text }]}>
                      {complaint.assigned_officer?.name || 'Pending Assignment'}
                    </Text>
                  </View>
                </View>

                {complaint.due_date && (
                  <View style={[styles.slaBlock, { borderTopColor: Colors.border }]}>
                    <View style={styles.sideRow}>
                      <View style={[styles.sideIconBox, { backgroundColor: '#F1F5F9' }]}>
                        <Clock size={16} color={Colors.secondaryText} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sideLabel, { color: Colors.secondaryText }]}>
                          Target Resolution
                        </Text>
                        <Text style={[styles.sideValue, { color: Colors.text }]}>
                          {formatWebDateTime(complaint.due_date)}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>

              {/* Resolution Timeline */}
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <Text style={[styles.cardHeading, { color: Colors.text }]}>
                  Resolution Timeline
                </Text>
                <View style={{ marginTop: 4 }}>
                  {complaint.timeline && complaint.timeline.length > 0 ? (
                    complaint.timeline.map((event, index) => {
                      const isLast = index === (complaint.timeline?.length || 0) - 1;
                      return (
                        <View key={event.stage} style={styles.timelineItem}>
                          <View style={styles.timelineLeft}>
                            <View
                              style={[
                                styles.timelineDot,
                                {
                                  backgroundColor: event.done ? Colors.primary : '#E2E8F0',
                                  borderColor: event.done ? Colors.primary : '#CBD5E1',
                                },
                              ]}
                            >
                              {event.done && <ShieldCheck size={12} color="#FFFFFF" />}
                            </View>
                            {!isLast && (
                              <View
                                style={[
                                  styles.timelineLine,
                                  { backgroundColor: event.done ? Colors.primary : Colors.border },
                                ]}
                              />
                            )}
                          </View>
                          <View style={styles.timelineRight}>
                            <Text
                              style={[
                                styles.timelineStage,
                                { color: event.done ? Colors.text : Colors.secondaryText },
                              ]}
                            >
                              {event.stage}
                            </Text>
                            {event.time ? (
                              <Text style={[styles.updateTime, { color: Colors.secondaryText }]}>
                                {formatWebDateTime(event.time)}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <Text style={[styles.updateTime, { color: Colors.secondaryText }]}>
                      Submitted {formatWebDateTime(complaint.createdAt)}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </View>
        )}
      </View>

      <ConfirmDialog
        visible={confirmRejectVisible}
        title="Confirm Reject Complaint"
        message="Are you sure you want to change this complaint status to Rejected?"
        confirmText="Reject Complaint"
        cancelText="Cancel"
        isDestructive
        onConfirm={async () => {
          setConfirmRejectVisible(false);
          await executeApply();
        }}
        onCancel={() => setConfirmRejectVisible(false)}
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
  topRow: { flexDirection: 'row' },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
  },
  backBtnText: { fontFamily: Typography.medium, fontSize: 13 },
  stateCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  stateText: { fontFamily: Typography.regular, fontSize: 14 },
  grid: { flexDirection: 'column', gap: 20 },
  gridTwoCols: { flexDirection: 'row', alignItems: 'flex-start' },
  mainCol: { flex: 1.55, gap: 20, minWidth: 0 },
  sideCol: { flex: 1, gap: 20, minWidth: 300 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  badgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  idGroup: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  emergencyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  emergencyTagText: { fontFamily: Typography.bold, fontSize: 11 },
  refId: { fontFamily: Typography.bold, fontSize: 14 },
  priorityChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityChipText: { fontFamily: Typography.semiBold, fontSize: 11.5 },
  categoryKicker: {
    fontFamily: Typography.semiBold,
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: Typography.bold,
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  metaBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontFamily: Typography.regular, fontSize: 13.5 },
  divider: { height: 1 },
  sectionBlock: { gap: 8 },
  sectionLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  description: { fontFamily: Typography.regular, fontSize: 14.5, lineHeight: 22 },
  evidenceImg: {
    width: '100%',
    maxHeight: 360,
    minHeight: 220,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: '#F1F5F9',
  },
  cardHeading: { fontFamily: Typography.semiBold, fontSize: 16 },
  updateItem: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  updateMessage: { fontFamily: Typography.medium, fontSize: 13.5 },
  updateTime: { fontFamily: Typography.regular, fontSize: 12 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderColor: '#BBF7D0',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  successText: { fontFamily: Typography.medium, fontSize: 13, color: '#15803D' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chipBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  officerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: { fontFamily: Typography.medium, fontSize: 12.5 },
  applyBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 9,
    marginTop: 4,
  },
  applyBtnText: { fontFamily: Typography.semiBold, fontSize: 13.5, color: '#FFFFFF' },
  sideRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sideIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideLabel: { fontFamily: Typography.regular, fontSize: 12 },
  sideValue: { fontFamily: Typography.semiBold, fontSize: 14 },
  slaBlock: { paddingTop: 12, borderTopWidth: 1 },
  timelineItem: { flexDirection: 'row', gap: 12 },
  timelineLeft: { alignItems: 'center', width: 24 },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: { width: 2, flex: 1, minHeight: 20, marginVertical: 3 },
  timelineRight: { flex: 1, paddingBottom: 16, gap: 2 },
  timelineStage: { fontFamily: Typography.semiBold, fontSize: 13.5 },
});
