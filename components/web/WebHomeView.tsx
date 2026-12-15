import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  FilePlus2,
  AlertTriangle,
  ArrowRight,
  MapPin,
  Clock,
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  RefreshCw,
  FileText,
  User,
} from 'lucide-react-native';
import StatusBadge from '../StatusBadge';
import { Complaint } from '../../types/complaint';
import { Typography } from '../../constants/theme';
import { formatReadableLocation } from '../../utils/complaintPresentation';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDate,
  webFocusStyle,
  webShadow,
} from './WebUi';

interface WebHomeViewProps {
  user: any;
  stats: {
    totalComplaints: number;
    pending: number;
    inProgress: number;
    resolved: number;
  };
  complaints: Complaint[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  Colors: any;
  router: any;
}

export default function WebHomeView({
  user,
  stats,
  complaints,
  loading,
  error,
  onRetry,
  Colors,
  router,
}: WebHomeViewProps) {
  const { width } = useWindowDimensions();
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const isWideDesktop = width >= 980;
  const showTable = width >= 720;
  const horizontalPad = width >= 768 ? 24 : 16;

  const statCards = [
    {
      label: 'Total Reports',
      value: stats.totalComplaints,
      color: Colors.primary,
      note: 'All submitted tickets',
    },
    {
      label: 'Pending',
      value: stats.pending,
      color: '#B45309',
      note: 'Submitted, under review, or assigned',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      color: '#0F766E',
      note: 'Active municipal work',
    },
    {
      label: 'Resolved',
      value: stats.resolved,
      color: '#15803D',
      note: 'Completed & closed',
    },
  ];

  const quickServices = [
    {
      id: 'svc-report',
      title: 'File a Civic Complaint',
      desc: 'Report road damage, waste, lighting, water, or utility issues.',
      icon: FilePlus2,
      route: '/report',
    },
    {
      id: 'svc-history',
      title: 'Track Submitted Reports',
      desc: 'Search reference IDs, filter by status, and view timelines.',
      icon: ClipboardList,
      route: '/history',
    },
    {
      id: 'svc-chat',
      title: 'Civic Assistant',
      desc: 'Check complaint updates or get reporting guidance.',
      icon: MessageSquare,
      route: '/chatbot',
    },
    {
      id: 'svc-profile',
      title: 'Account & Preferences',
      desc: 'Manage contact details, language, and notification settings.',
      icon: User,
      route: '/profile',
    },
  ];

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Colors.background }]}
      contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPad }]}
    >
      <View style={styles.container}>
        {/* Header Row */}
        <View style={[styles.pageHeader, !isWideDesktop && styles.pageHeaderStacked]}>
          <View style={styles.headerTextCol}>
            <Text style={[styles.pageTitle, { color: Colors.text }]}>
              Welcome back, {user?.name || 'Citizen'}
            </Text>
            <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
              Report neighbourhood issues, follow department progress, and review official status updates.
            </Text>
          </View>

          <View style={styles.headerCtas}>
            <Pressable
              onPress={() => router.push('/report')}
              onFocus={() => setFocusedId('cta-report')}
              onBlur={() => setFocusedId(null)}
              accessibilityRole="button"
              style={({ hovered }: any) => [
                styles.primaryCta,
                { backgroundColor: hovered ? '#1E40AF' : Colors.primary },
                webFocusStyle(focusedId === 'cta-report', Colors.primary),
              ]}
            >
              <FilePlus2 size={16} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>Report a Complaint</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/emergency-report')}
              onFocus={() => setFocusedId('cta-emergency')}
              onBlur={() => setFocusedId(null)}
              accessibilityRole="button"
              style={({ hovered }: any) => [
                styles.emergencyCta,
                {
                  borderColor: Colors.error,
                  backgroundColor: hovered ? 'rgba(198, 40, 40, 0.06)' : Colors.surface,
                },
                webFocusStyle(focusedId === 'cta-emergency', Colors.error),
              ]}
            >
              <AlertTriangle size={16} color={Colors.error} />
              <Text style={[styles.emergencyCtaText, { color: Colors.error }]}>
                Emergency Report
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Summary Statistics */}
        <View style={styles.statsGrid}>
          {statCards.map((card) => (
            <View
              key={card.label}
              style={[
                styles.statCard,
                {
                  width: width >= 980 ? '23.8%' : width >= 540 ? '48.6%' : '100%',
                  backgroundColor: Colors.surface,
                  borderColor: Colors.border,
                },
                webShadow,
              ]}
            >
              <Text style={[styles.statLabel, { color: Colors.secondaryText }]}>{card.label}</Text>
              <Text style={[styles.statValue, { color: card.color }]}>{card.value}</Text>
              <Text style={[styles.statNote, { color: Colors.secondaryText }]} numberOfLines={1}>
                {card.note}
              </Text>
            </View>
          ))}
        </View>

        {/* Inline Error State */}
        {error ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: Colors.surface, borderColor: Colors.error },
              webShadow,
            ]}
          >
            <Text style={[styles.errorText, { color: Colors.error }]}>{error}</Text>
            <Pressable
              onPress={onRetry}
              accessibilityRole="button"
              style={[styles.retryBtn, { borderColor: Colors.border, backgroundColor: Colors.background }]}
            >
              <RefreshCw size={14} color={Colors.text} />
              <Text style={[styles.retryText, { color: Colors.text }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Main 2-Column Civic Workspace */}
        <View style={[styles.mainGrid, !isWideDesktop && styles.mainGridStacked]}>
          {/* Left Column: Recent Complaints */}
          <View
            style={[
              styles.recentCard,
              {
                flex: isWideDesktop ? 1.85 : undefined,
                backgroundColor: Colors.surface,
                borderColor: Colors.border,
              },
              webShadow,
            ]}
          >
            <View style={[styles.cardHeader, { borderBottomColor: Colors.border }]}>
              <View>
                <Text style={[styles.cardTitle, { color: Colors.text }]}>Recent Complaints</Text>
                <Text style={[styles.cardSubtitle, { color: Colors.secondaryText }]}>
                  Latest civic reports and current resolution stages
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/history')}
                onFocus={() => setFocusedId('view-all')}
                onBlur={() => setFocusedId(null)}
                accessibilityRole="link"
                style={({ hovered }: any) => [
                  styles.viewAllBtn,
                  hovered && { backgroundColor: Colors.background },
                  webFocusStyle(focusedId === 'view-all', Colors.primary),
                ]}
              >
                <Text style={[styles.viewAllText, { color: Colors.primary }]}>View all</Text>
                <ArrowRight size={14} color={Colors.primary} />
              </Pressable>
            </View>

            {loading ? (
              <View style={styles.stateBox}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={[styles.stateText, { color: Colors.secondaryText }]}>
                  Loading your recent complaints...
                </Text>
              </View>
            ) : complaints.length === 0 ? (
              <View style={styles.stateBox}>
                <FileText size={28} color={Colors.secondaryText} />
                <Text style={[styles.emptyTitle, { color: Colors.text }]}>No complaints submitted yet</Text>
                <Text style={[styles.stateText, { color: Colors.secondaryText }]}>
                  Submit a civic issue to receive a reference ID and track municipal updates here.
                </Text>
                <Pressable
                  onPress={() => router.push('/report')}
                  style={[styles.emptyBtn, { backgroundColor: Colors.primary }]}
                >
                  <Text style={styles.emptyBtnText}>Submit a Complaint</Text>
                </Pressable>
              </View>
            ) : showTable ? (
              <View style={styles.table}>
                <View style={[styles.tableHeadRow, { backgroundColor: Colors.background, borderBottomColor: Colors.border }]}>
                  <Text style={[styles.th, { flex: 1.15, color: Colors.secondaryText }]}>REF #</Text>
                  <Text style={[styles.th, { flex: 2.1, color: Colors.secondaryText }]}>ISSUE</Text>
                  <Text style={[styles.th, { flex: 1.25, color: Colors.secondaryText }]}>CATEGORY</Text>
                  <Text style={[styles.th, { flex: 1.7, color: Colors.secondaryText }]}>LOCATION</Text>
                  <Text style={[styles.th, { flex: 1.05, color: Colors.secondaryText }]}>DATE</Text>
                  <Text style={[styles.th, { flex: 1.15, color: Colors.secondaryText }]}>STATUS</Text>
                </View>

                {complaints.slice(0, 6).map((c) => {
                  const readableLocation = formatReadableLocation(c.location, c.address);
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                      onFocus={() => setFocusedId(`row-${c.id}`)}
                      onBlur={() => setFocusedId(null)}
                      accessibilityRole="link"
                      style={({ hovered }: any) => [
                        styles.tableRow,
                        { borderBottomColor: Colors.border },
                        hovered && { backgroundColor: Colors.background },
                        webFocusStyle(focusedId === `row-${c.id}`, Colors.primary),
                      ]}
                    >
                      <Text style={[styles.refCell, { flex: 1.15, color: Colors.primary }]} numberOfLines={1}>
                        {c.complaint_number || `#${c.id}`}
                      </Text>
                      <Text style={[styles.titleCell, { flex: 2.1, color: Colors.text }]} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <Text style={[styles.metaCell, { flex: 1.25, color: Colors.secondaryText }]} numberOfLines={1}>
                        {c.category || 'General'}
                      </Text>
                      <View style={{ flex: 1.7, flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 8 }}>
                        <MapPin size={12} color={Colors.secondaryText} />
                        <Text style={[styles.metaCell, { flex: 1, color: Colors.secondaryText }]} numberOfLines={1}>
                          {readableLocation}
                        </Text>
                      </View>
                      <Text style={[styles.metaCell, { flex: 1.05, color: Colors.secondaryText }]} numberOfLines={1}>
                        {formatWebDate(c.createdAt)}
                      </Text>
                      <View style={{ flex: 1.15, alignItems: 'flex-start' }}>
                        <StatusBadge status={c.status} variant="web" />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.mobileWebList}>
                {complaints.slice(0, 6).map((c) => {
                  const readableLocation = formatReadableLocation(c.location, c.address);
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                      style={({ hovered }: any) => [
                        styles.mobileWebCard,
                        { borderColor: Colors.border, backgroundColor: hovered ? Colors.background : Colors.surface },
                      ]}
                    >
                      <View style={styles.mobileWebTop}>
                        <Text style={[styles.refCell, { color: Colors.primary }]}>
                          {c.complaint_number || `#${c.id}`}
                        </Text>
                        <StatusBadge status={c.status} variant="web" />
                      </View>
                      <Text style={[styles.titleCell, { color: Colors.text }]} numberOfLines={2}>
                        {c.title}
                      </Text>
                      <Text style={[styles.metaCell, { color: Colors.secondaryText }]}>
                        {c.category || 'General'} • {formatWebDate(c.createdAt)}
                      </Text>
                      <View style={styles.mobileLocRow}>
                        <MapPin size={12} color={Colors.secondaryText} />
                        <Text style={[styles.metaCell, { color: Colors.secondaryText, flex: 1 }]} numberOfLines={1}>
                          {readableLocation}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {/* Right Column: Civic Services & Emergency Info */}
          <View style={[styles.sideColumn, !isWideDesktop && { width: '100%' }]}>
            <View
              style={[
                styles.sideCard,
                { backgroundColor: Colors.surface, borderColor: Colors.border },
                webShadow,
              ]}
            >
              <Text style={[styles.sideTitle, { color: Colors.text }]}>Citizen Services</Text>
              <View style={styles.sideList}>
                {quickServices.map((svc) => {
                  const Icon = svc.icon;
                  return (
                    <Pressable
                      key={svc.id}
                      onPress={() => router.push(svc.route)}
                      onFocus={() => setFocusedId(svc.id)}
                      onBlur={() => setFocusedId(null)}
                      accessibilityRole="link"
                      style={({ hovered }: any) => [
                        styles.sideItem,
                        { borderColor: Colors.border, backgroundColor: hovered ? Colors.background : Colors.surface },
                        webFocusStyle(focusedId === svc.id, Colors.primary),
                      ]}
                    >
                      <View style={[styles.sideIconBox, { backgroundColor: 'rgba(29, 78, 216, 0.08)' }]}>
                        <Icon size={17} color={Colors.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sideItemTitle, { color: Colors.text }]}>{svc.title}</Text>
                        <Text style={[styles.sideItemDesc, { color: Colors.secondaryText }]}>
                          {svc.desc}
                        </Text>
                      </View>
                      <ArrowRight size={14} color={Colors.secondaryText} />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.sideCard,
                { backgroundColor: Colors.surface, borderColor: 'rgba(198, 40, 40, 0.35)' },
                webShadow,
              ]}
            >
              <View style={styles.emergencyNoteHeader}>
                <AlertTriangle size={17} color={Colors.error} />
                <Text style={[styles.sideTitle, { color: Colors.error, marginBottom: 0 }]}>
                  Urgent Safety Hazards
                </Text>
              </View>
              <Text style={[styles.emergencyNoteBody, { color: Colors.secondaryText }]}>
                For active gas leaks, electrical fires, or road collapses requiring immediate dispatch, submit a priority emergency report.
              </Text>
              <Pressable
                onPress={() => router.push('/emergency-report')}
                onFocus={() => setFocusedId('side-emergency')}
                onBlur={() => setFocusedId(null)}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.sideEmergencyBtn,
                  { backgroundColor: hovered ? '#B91C1C' : Colors.error },
                  webFocusStyle(focusedId === 'side-emergency', Colors.error),
                ]}
              >
                <Text style={styles.sideEmergencyBtnText}>Open Emergency Report</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 28,
    paddingBottom: 48,
  },
  container: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 20,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  pageHeaderStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerTextCol: {
    flex: 1,
  },
  pageTitle: {
    fontFamily: Typography.bold,
    fontSize: 23,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  headerCtas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  primaryCtaText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
    fontSize: 13.5,
  },
  emergencyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  emergencyCtaText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  statCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  statLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    marginBottom: 6,
  },
  statValue: {
    fontFamily: Typography.bold,
    fontSize: 26,
    marginBottom: 4,
  },
  statNote: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontFamily: Typography.medium,
    fontSize: 13,
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
  },
  retryText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  mainGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  mainGridStacked: {
    flexDirection: 'column',
  },
  recentCard: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  cardTitle: {
    fontFamily: Typography.bold,
    fontSize: 16,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  viewAllText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  stateBox: {
    padding: 36,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    marginTop: 4,
  },
  stateText: {
    fontFamily: Typography.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  emptyBtnText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
    fontSize: 13,
  },
  table: {
    width: '100%',
  },
  tableHeadRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  th: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderBottomWidth: 1,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  refCell: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
    paddingRight: 8,
  },
  titleCell: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
    paddingRight: 10,
  },
  metaCell: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
    paddingRight: 8,
  },
  mobileWebList: {
    padding: 14,
    gap: 10,
  },
  mobileWebCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  mobileWebTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  mobileLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  sideColumn: {
    width: 330,
    gap: 16,
  },
  sideCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
  },
  sideTitle: {
    fontFamily: Typography.bold,
    fontSize: 15,
    marginBottom: 12,
  },
  sideList: {
    gap: 8,
  },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  sideIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sideItemTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
    marginBottom: 2,
  },
  sideItemDesc: {
    fontFamily: Typography.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  emergencyNoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  emergencyNoteBody: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 14,
  },
  sideEmergencyBtn: {
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  sideEmergencyBtnText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
    fontSize: 13,
  },
});
