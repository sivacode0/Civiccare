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
  FileText,
  Clock,
  Layers,
  CheckCircle,
  AlertOctagon,
  Users,
  UserCheck,
  BarChart2,
  Bell,
  Settings as SettingsIcon,
  ArrowRight,
  RefreshCw,
  MapPin,
  Volume2,
  VolumeX,
  Phone,
  Mail,
  X,
  ShieldAlert,
} from 'lucide-react-native';
import StatusBadge from '../../StatusBadge';
import Avatar from '../../Avatar';
import ConfirmDialog from '../../ConfirmDialog';
import {
  AdminStats,
  AdminComplaintSummary,
  CriticalIncident,
  CriticalIncidentDetails,
} from '../../../services/adminService';
import { Typography } from '../../../constants/theme';
import { formatReadableLocation } from '../../../utils/complaintPresentation';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDate,
  formatWebDateTime,
  webFocusStyle,
  webRaisedShadow,
  webShadow,
} from '../WebUi';

interface WebAdminDashboardViewProps {
  stats: AdminStats | null;
  recentComplaints: AdminComplaintSummary[];
  unacknowledgedIncidents: CriticalIncident[];
  loading: boolean;
  error: string;
  audioEnabled: boolean;
  audioBlocked: boolean;
  audioStatusText: string;
  enableAudio: () => void;
  onRefresh: () => void;
  onOpenIncidentDetails: (id: number) => void;
  onAcknowledgeIncident: (id: number) => Promise<void> | void;
  selectedIncidentId: number | null;
  onCloseIncidentModal: () => void;
  incidentDetails: CriticalIncidentDetails | null;
  loadingDetails: boolean;
  Colors: any;
  router: any;
}

export default function WebAdminDashboardView({
  stats,
  recentComplaints,
  unacknowledgedIncidents,
  loading,
  error,
  audioEnabled,
  audioBlocked,
  audioStatusText,
  enableAudio,
  onRefresh,
  onOpenIncidentDetails,
  onAcknowledgeIncident,
  selectedIncidentId,
  onCloseIncidentModal,
  incidentDetails,
  loadingDetails,
  Colors,
  router,
}: WebAdminDashboardViewProps) {
  const { width } = useWindowDimensions();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [ackTargetId, setAckTargetId] = useState<number | null>(null);

  const isWide = width >= 980;
  const isTable = width >= 720;
  const isCompact = width < 640;

  if (loading) {
    return (
      <View style={[styles.centerPage, { backgroundColor: Colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={[styles.stateText, { color: Colors.secondaryText }]}>
          Loading operations dashboard...
        </Text>
      </View>
    );
  }

  const kpis = [
    {
      label: 'Total Complaints',
      value: stats?.totalComplaints ?? 0,
      sub: 'All municipal filings',
      icon: FileText,
      color: Colors.primary,
      bg: Colors.primaryLight,
      route: '/admin/complaints',
    },
    {
      label: 'Pending Review',
      value: stats?.byStatus?.pending ?? 0,
      sub: 'Awaiting triage',
      icon: Clock,
      color: '#B45309',
      bg: '#FEF3C7',
      route: '/admin/complaints',
    },
    {
      label: 'In Progress',
      value: stats?.byStatus?.inProgress ?? 0,
      sub: 'Active department work',
      icon: Layers,
      color: '#0F766E',
      bg: '#CCFBF1',
      route: '/admin/complaints',
    },
    {
      label: 'Resolved',
      value: stats?.byStatus?.resolved ?? 0,
      sub: 'Closed complaints',
      icon: CheckCircle,
      color: '#15803D',
      bg: '#DCFCE7',
      route: '/admin/complaints',
    },
    {
      label: 'Critical Alerts',
      value: unacknowledgedIncidents.length,
      sub:
        unacknowledgedIncidents.length > 0
          ? 'Unacknowledged emergencies'
          : 'No unacknowledged alerts',
      icon: AlertOctagon,
      color: Colors.error,
      bg: '#FEE2E2',
      route: '/admin/critical-incidents',
      highlightError: unacknowledgedIncidents.length > 0,
    },
  ];

  const quickNav = [
    { label: 'Complaints Queue', sub: 'Filter & update statuses', route: '/admin/complaints', icon: FileText },
    {
      label: 'Critical Incidents',
      sub:
        unacknowledgedIncidents.length > 0
          ? `${unacknowledgedIncidents.length} active alert${unacknowledgedIncidents.length === 1 ? '' : 's'}`
          : 'Monitor emergency feed',
      route: '/admin/critical-incidents',
      icon: AlertOctagon,
      isEmergency: unacknowledgedIncidents.length > 0,
    },
    { label: 'Citizens Directory', sub: 'Verified citizen records', route: '/admin/citizens', icon: Users },
    { label: 'User Management', sub: 'Account status controls', route: '/admin/users', icon: UserCheck },
    { label: 'Analytics & CSV', sub: 'Performance trends & export', route: '/admin/analytics', icon: BarChart2 },
    { label: 'Notifications', sub: 'Operational notices', route: '/(tabs)/notifications', icon: Bell },
    { label: 'Portal Settings', sub: 'Preferences & security', route: '/settings', icon: SettingsIcon },
  ];

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        {/* Top Action Strip */}
        <View style={[styles.headerRow, isCompact && styles.headerStack]}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[styles.sectionPageTitle, { color: Colors.text }]}>
              Municipal Command Overview
            </Text>
            <Text style={[styles.sectionPageSub, { color: Colors.secondaryText }]}>
              Monitor incoming citizen complaints, track SLAs, and triage emergency dispatches.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={onRefresh}
              accessibilityRole="button"
              onFocus={() => setFocusedId('dash-refresh')}
              onBlur={() => setFocusedId(null)}
              style={({ hovered }: any) => [
                styles.secondaryBtn,
                {
                  backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                  borderColor: Colors.border,
                },
                webFocusStyle(focusedId === 'dash-refresh', Colors.primary),
              ]}
            >
              <RefreshCw size={14} color={Colors.secondaryText} />
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Refresh</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/admin/complaints')}
              accessibilityRole="button"
              onFocus={() => setFocusedId('dash-manage')}
              onBlur={() => setFocusedId(null)}
              style={({ hovered }: any) => [
                styles.primaryBtn,
                { backgroundColor: hovered ? Colors.primaryDark : Colors.primary },
                webFocusStyle(focusedId === 'dash-manage', Colors.primary),
              ]}
            >
              <FileText size={14} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Manage Complaints</Text>
            </Pressable>
          </View>
        </View>

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
            <Text style={[styles.errorText, { color: Colors.error }]}>{error}</Text>
            <Pressable onPress={onRefresh} accessibilityRole="button">
              <Text style={[styles.errorRetry, { color: Colors.error }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Active Emergency Dispatch Notice (Only shown when unacknowledged emergencies exist) */}
        {unacknowledgedIncidents.length > 0 && (
          <View
            style={[
              styles.alertSection,
              webShadow,
              {
                backgroundColor: Colors.card,
                borderColor: '#FECACA',
                borderLeftColor: Colors.error,
              },
            ]}
          >
            <View style={[styles.alertTopRow, isCompact && styles.headerStack]}>
              <View style={styles.alertTitleGroup}>
                <View style={[styles.alertIconBox, { backgroundColor: '#FEE2E2' }]}>
                  <AlertOctagon size={18} color={Colors.error} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.alertTitle, { color: Colors.error }]}>
                    {unacknowledgedIncidents.length} Active Critical Emergency Incident
                    {unacknowledgedIncidents.length === 1 ? '' : 's'}
                  </Text>
                  <Text style={[styles.alertSub, { color: Colors.secondaryText }]}>
                    Immediate coordinator verification and alert acknowledgement required.
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => router.push('/admin/critical-incidents')}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.dangerBtn,
                  { backgroundColor: hovered ? '#B91C1C' : Colors.error },
                ]}
              >
                <Text style={styles.dangerBtnText}>
                  Open Critical Queue ({unacknowledgedIncidents.length})
                </Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.alertRows}>
              {unacknowledgedIncidents.slice(0, 3).map((inc) => (
                <View
                  key={inc.id}
                  style={[
                    styles.alertIncidentRow,
                    { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
                    isCompact && { flexDirection: 'column', alignItems: 'flex-start' },
                  ]}
                >
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={[styles.alertRef, { color: Colors.error }]}>
                        {inc.complaint_number || `#${inc.id}`}
                      </Text>
                      <Text style={[styles.alertCat, { color: Colors.text }]}>
                        {inc.category}
                      </Text>
                    </View>
                    <Text style={[styles.alertIncTitle, { color: Colors.text }]} numberOfLines={1}>
                      {inc.title || `Emergency Alert #${inc.complaint_number}`}
                    </Text>
                    <Text style={[styles.alertLoc, { color: Colors.secondaryText }]} numberOfLines={1}>
                      {formatReadableLocation(inc.address, inc.location)}
                    </Text>
                  </View>

                  <View style={styles.alertRowActions}>
                    <Pressable
                      onPress={() => onOpenIncidentDetails(inc.id)}
                      accessibilityRole="button"
                      style={[
                        styles.secondaryBtn,
                        { backgroundColor: Colors.card, borderColor: Colors.border },
                      ]}
                    >
                      <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                        Inspect
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setAckTargetId(inc.id)}
                      accessibilityRole="button"
                      style={[styles.dangerBtn, { backgroundColor: Colors.error }]}
                    >
                      <Text style={styles.dangerBtnText}>Acknowledge</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* KPI Grid */}
        <View style={styles.kpiGrid}>
          {kpis.map((item) => {
            const Icon = item.icon;
            const fKey = `kpi-${item.label}`;
            return (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route as any)}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}: ${item.value}`}
                onFocus={() => setFocusedId(fKey)}
                onBlur={() => setFocusedId(null)}
                style={({ hovered }: any) => [
                  styles.kpiCard,
                  webShadow,
                  {
                    backgroundColor: Colors.card,
                    borderColor: item.highlightError
                      ? '#FCA5A5'
                      : hovered
                      ? Colors.primary
                      : Colors.border,
                  },
                  webFocusStyle(focusedId === fKey, Colors.primary),
                ]}
              >
                <View style={styles.kpiTop}>
                  <View style={[styles.kpiIconBox, { backgroundColor: item.bg }]}>
                    <Icon size={17} color={item.color} />
                  </View>
                  <ArrowRight size={14} color={Colors.secondaryText} />
                </View>
                <Text
                  style={[
                    styles.kpiValue,
                    { color: item.highlightError ? Colors.error : Colors.text },
                  ]}
                >
                  {item.value}
                </Text>
                <Text style={[styles.kpiLabel, { color: Colors.text }]}>
                  {item.label}
                </Text>
                <Text style={[styles.kpiSub, { color: Colors.secondaryText }]}>
                  {item.sub}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Main 2-Column Operations Area */}
        <View style={[styles.columns, isWide && styles.columnsWide]}>
          {/* Recent Complaints Table */}
          <View
            style={[
              styles.recentCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <View style={[styles.cardHeader, { borderBottomColor: Colors.border }]}>
              <View>
                <Text style={[styles.cardTitle, { color: Colors.text }]}>
                  Recent Complaints
                </Text>
                <Text style={[styles.cardSub, { color: Colors.secondaryText }]}>
                  Latest submissions across municipal categories
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/admin/complaints')}
                accessibilityRole="button"
                style={styles.inlineLink}
              >
                <Text style={[styles.inlineLinkText, { color: Colors.primary }]}>
                  View all
                </Text>
                <ArrowRight size={14} color={Colors.primary} />
              </Pressable>
            </View>

            {recentComplaints.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={[styles.stateText, { color: Colors.secondaryText }]}>
                  No recent complaints found.
                </Text>
              </View>
            ) : isTable ? (
              <View>
                <View
                  style={[
                    styles.tableHead,
                    { backgroundColor: '#F8FAFC', borderBottomColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.th, { flex: 2.1, color: Colors.secondaryText }]}>
                    REPORT & TITLE
                  </Text>
                  <Text style={[styles.th, { flex: 1.3, color: Colors.secondaryText }]}>
                    CITIZEN & LOCATION
                  </Text>
                  <Text style={[styles.th, { flex: 0.9, color: Colors.secondaryText }]}>
                    DATE
                  </Text>
                  <Text style={[styles.th, { flex: 1.0, color: Colors.secondaryText }]}>
                    STATUS
                  </Text>
                </View>

                {recentComplaints.map((c, idx) => {
                  const cid = c.complaint_number || String(c.id);
                  const citizenName =
                    c.citizen?.full_name || c.citizen?.name || 'Citizen';
                  const locText = formatReadableLocation(c.address, c.location);
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() =>
                        router.push({
                          pathname: '/complaint-details',
                          params: { id: c.id },
                        })
                      }
                      accessibilityRole="button"
                      style={({ hovered }: any) => [
                        styles.tableRow,
                        {
                          backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                          borderBottomColor: Colors.border,
                          borderBottomWidth: idx === recentComplaints.length - 1 ? 0 : 1,
                        },
                      ]}
                    >
                      <View style={{ flex: 2.1, minWidth: 0, gap: 2 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.cidText, { color: Colors.primary }]}>{cid}</Text>
                          {(c.is_emergency || c.is_critical) && (
                            <Text style={[styles.urgentMini, { color: Colors.error }]}>
                              EMERGENCY
                            </Text>
                          )}
                        </View>
                        <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                          {c.title}
                        </Text>
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                          {c.category}
                        </Text>
                      </View>

                      <View style={{ flex: 1.3, minWidth: 0, gap: 2 }}>
                        <Text style={[styles.rowCellPrimary, { color: Colors.text }]} numberOfLines={1}>
                          {citizenName}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <MapPin size={12} color={Colors.secondaryText} />
                          <Text
                            style={[styles.rowSub, { color: Colors.secondaryText, flex: 1 }]}
                            numberOfLines={1}
                          >
                            {locText}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flex: 0.9 }}>
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          {formatWebDate(c.createdAt || c.created_at)}
                        </Text>
                      </View>

                      <View style={{ flex: 1.0, alignItems: 'flex-start' }}>
                        <StatusBadge status={c.status} variant="web" />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.mobileCardsWrap}>
                {recentComplaints.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() =>
                      router.push({
                        pathname: '/complaint-details',
                        params: { id: c.id },
                      })
                    }
                    accessibilityRole="button"
                    style={[
                      styles.mobileRowCard,
                      { backgroundColor: Colors.card, borderColor: Colors.border },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cidText, { color: Colors.primary }]}>
                        {c.complaint_number || `#${c.id}`}
                      </Text>
                      <StatusBadge status={c.status} variant="web" />
                    </View>
                    <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={2}>
                      {c.title}
                    </Text>
                    <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                      {c.category} · {formatReadableLocation(c.address, c.location)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Right Operations Column */}
          <View style={styles.sideColumn}>
            {/* Quick Operations Navigation */}
            <View
              style={[
                styles.sideCard,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: Colors.text }]}>
                Administration Directory
              </Text>
              <View style={{ gap: 8 }}>
                {quickNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Pressable
                      key={item.route}
                      onPress={() => router.push(item.route as any)}
                      accessibilityRole="button"
                      style={({ hovered }: any) => [
                        styles.navTile,
                        {
                          backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                          borderColor: item.isEmergency ? '#FECACA' : Colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.navTileIcon,
                          {
                            backgroundColor: item.isEmergency
                              ? '#FEE2E2'
                              : Colors.primaryLight,
                          },
                        ]}
                      >
                        <Icon
                          size={16}
                          color={item.isEmergency ? Colors.error : Colors.primary}
                        />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.navTileTitle, { color: Colors.text }]}>
                          {item.label}
                        </Text>
                        <Text
                          style={[
                            styles.navTileSub,
                            {
                              color: item.isEmergency
                                ? Colors.error
                                : Colors.secondaryText,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.sub}
                        </Text>
                      </View>
                      <ArrowRight size={14} color={Colors.secondaryText} />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Alert Audio Card */}
            <View
              style={[
                styles.sideCard,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: Colors.text }]}>
                Emergency Buzzer Status
              </Text>
              <Text style={[styles.cardSub, { color: Colors.secondaryText }]}>
                {audioStatusText || 'Browser audio permission controls emergency alert playback.'}
              </Text>
              <Pressable
                onPress={enableAudio}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.audioTileBtn,
                  {
                    backgroundColor: audioEnabled
                      ? '#F0FDF4'
                      : audioBlocked
                      ? '#FEF2F2'
                      : hovered
                      ? '#EFF6FF'
                      : Colors.background,
                    borderColor: audioEnabled
                      ? '#BBF7D0'
                      : audioBlocked
                      ? '#FECACA'
                      : Colors.border,
                  },
                ]}
              >
                {audioEnabled ? (
                  <Volume2 size={16} color="#15803D" />
                ) : (
                  <VolumeX size={16} color={audioBlocked ? Colors.error : Colors.primary} />
                )}
                <Text
                  style={[
                    styles.audioTileText,
                    {
                      color: audioEnabled
                        ? '#15803D'
                        : audioBlocked
                        ? Colors.error
                        : Colors.primary,
                    },
                  ]}
                >
                  {audioEnabled
                    ? 'Emergency Audio Enabled'
                    : audioBlocked
                    ? 'Audio Blocked — Click to Enable'
                    : 'Enable Alert Audio'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      {/* Incident Detail Inspection Modal */}
      <Modal
        visible={selectedIncidentId !== null}
        transparent
        animationType="fade"
        onRequestClose={onCloseIncidentModal}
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
                  Critical Incident Details
                </Text>
              </View>
              <Pressable onPress={onCloseIncidentModal} accessibilityRole="button">
                <X size={20} color={Colors.secondaryText} />
              </Pressable>
            </View>

            {loadingDetails || !incidentDetails ? (
              <View style={{ paddingVertical: 44, alignItems: 'center', gap: 10 }}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={[styles.cardSub, { color: Colors.secondaryText }]}>
                  Loading incident record...
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ padding: 20, gap: 14 }}>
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
                      ? 'INCIDENT ACKNOWLEDGED BY ADMIN'
                      : 'UNACKNOWLEDGED EMERGENCY ALERT ACTIVE'}
                  </Text>
                </View>

                <View style={{ gap: 4 }}>
                  <Text style={[styles.cidText, { color: Colors.primary }]}>
                    {incidentDetails.complaint.complaint_number}
                  </Text>
                  <Text style={[styles.modalMainTitle, { color: Colors.text }]}>
                    {incidentDetails.complaint.title}
                  </Text>
                  <Text style={[styles.cardSub, { color: Colors.secondaryText }]}>
                    {incidentDetails.complaint.category} ·{' '}
                    {formatReadableLocation(incidentDetails.complaint.location)}
                  </Text>
                  <Text style={[styles.modalBodyCopy, { color: Colors.text }]}>
                    {incidentDetails.complaint.description}
                  </Text>
                </View>

                <View
                  style={[
                    styles.citizenPanel,
                    { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                  ]}
                >
                  <Avatar
                    imageUri={incidentDetails.citizen?.profile_image}
                    name={incidentDetails.citizen?.full_name || 'Citizen'}
                    size={42}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.navTileTitle, { color: Colors.text }]}>
                      {incidentDetails.citizen?.full_name || 'Citizen Reporter'}
                    </Text>
                    {incidentDetails.citizen?.email ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Mail size={12} color={Colors.secondaryText} />
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          {incidentDetails.citizen.email}
                        </Text>
                      </View>
                    ) : null}
                    {incidentDetails.citizen?.phone ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Phone size={12} color={Colors.secondaryText} />
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          {incidentDetails.citizen.phone}
                        </Text>
                      </View>
                    ) : null}
                  </View>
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
                  <Text style={styles.dangerBtnText}>Acknowledge & Disarm Alert</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={ackTargetId !== null}
        title="Acknowledge Critical Incident"
        message="Confirm that emergency dispatch review is underway and disarm active emergency buzzer alerts for this incident?"
        confirmText="Acknowledge Incident"
        cancelText="Cancel"
        isDestructive
        onConfirm={async () => {
          const target = ackTargetId;
          setAckTargetId(null);
          if (target !== null) {
            await onAcknowledgeIncident(target);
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
    gap: 20,
  },
  centerPage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  stateText: {
    fontFamily: Typography.regular,
    fontSize: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  sectionPageTitle: {
    fontFamily: Typography.bold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  sectionPageSub: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
  },
  primaryBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8.5,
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
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },
  dangerBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontFamily: Typography.medium,
    fontSize: 13.5,
  },
  errorRetry: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  alertSection: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 18,
    gap: 14,
  },
  alertTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  alertTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  alertIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTitle: {
    fontFamily: Typography.bold,
    fontSize: 15.5,
  },
  alertSub: {
    fontFamily: Typography.regular,
    fontSize: 13,
  },
  alertRows: { gap: 10 },
  alertIncidentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  alertRef: {
    fontFamily: Typography.bold,
    fontSize: 12.5,
  },
  alertCat: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
  },
  alertIncTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  alertLoc: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
  },
  alertRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 185,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kpiIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontFamily: Typography.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  kpiLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  kpiSub: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  columns: {
    flexDirection: 'column',
    gap: 20,
  },
  columnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  recentCard: {
    flex: 1.75,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    minWidth: 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  cardTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15.5,
  },
  cardSub: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
    marginTop: 2,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineLinkText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  th: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 13,
    gap: 12,
  },
  cidText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  urgentMini: {
    fontFamily: Typography.bold,
    fontSize: 10.5,
  },
  rowTitle: {
    fontFamily: Typography.medium,
    fontSize: 13.5,
  },
  rowCellPrimary: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  rowSub: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  mobileCardsWrap: {
    padding: 12,
    gap: 10,
  },
  mobileRowCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sideColumn: {
    flex: 1,
    minWidth: 270,
    gap: 16,
  },
  sideCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  navTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  navTileIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTileTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  navTileSub: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  audioTileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
  },
  audioTileText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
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
  modalMainTitle: {
    fontFamily: Typography.bold,
    fontSize: 18,
  },
  modalBodyCopy: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  citizenPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 10,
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
