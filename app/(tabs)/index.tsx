import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
  ScrollView,
  Platform,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../../components/Avatar';
import CivicCareLogo from '../../components/CivicCareLogo';
import StatusBadge from '../../components/StatusBadge';
import NotificationBell from '../../components/NotificationBell';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { Complaint } from '../../types/complaint';
import { handleApiError } from '../../services/api';
import { resolveImageUrl } from '../../utils/image';
import WebHomeView from '../../components/web/WebHomeView';
import {
  computeCitizenComplaintStats,
  formatReadableLocation,
} from '../../utils/complaintPresentation';
import { Radius, Shadows, Typography } from '../../constants/theme';
import {
  FilePlus2,
  AlertTriangle,
  ArrowRight,
  MapPin,
  Activity,
  ClipboardList,
  Clock,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react-native';

const PAGE_LIMIT = 100;
const MAX_PAGES = 20;

async function fetchAllCitizenComplaints(): Promise<Complaint[]> {
  const seenIds = new Set<string>();
  const collected: Complaint[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const batch = await complaintService.getMyComplaints({ page, limit: PAGE_LIMIT });
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }

    for (const item of batch) {
      const key = item?.id ? String(item.id) : `${page}-${collected.length}`;
      if (!seenIds.has(key)) {
        seenIds.add(key);
        collected.push(item);
      }
    }

    if (batch.length < PAGE_LIMIT) {
      break;
    }
  }

  return collected;
}

const STAT_TONES = {
  total: { color: '#1D4ED8', bg: 'rgba(29, 78, 216, 0.08)' },
  pending: { color: '#B45309', bg: 'rgba(180, 83, 9, 0.10)' },
  inProgress: { color: '#0F766E', bg: 'rgba(15, 118, 110, 0.10)' },
  resolved: { color: '#15803D', bg: 'rgba(21, 128, 61, 0.10)' },
};

// --------------------------------------------------------
// WEB DESKTOP DASHBOARD
// --------------------------------------------------------
const WebDashboard = ({ user, stats, complaints, loading, error, onRetry, Colors, router }: any) => {
  return (
    <ScrollView
      style={[styles.webContainer, { backgroundColor: Colors.background }]}
      contentContainerStyle={styles.webScrollContent}
    >
      <View style={styles.webInner}>
        {/* Clean Welcome Header (Logo already rendered in Sidebar) */}
        <View style={styles.webHeader}>
          <View style={styles.webHeaderText}>
            <Text style={[styles.webGreeting, { color: Colors.text }]}>
              Welcome back, {user?.name || 'Citizen'}
            </Text>
            <Text style={[styles.webSubtitle, { color: Colors.secondaryText }]}>
              Monitor your submitted civic reports and local resolution updates.
            </Text>
          </View>
          <View style={styles.headerActions}>
            <NotificationBell />
            <Avatar
              name={user?.name}
              size={40}
              imageUri={resolveImageUrl(user?.profileImage)}
            />
          </View>
        </View>

        {/* Action Cards Row */}
        <View style={styles.webActionBannerRow}>
          <TouchableOpacity
            style={[
              styles.webStandardReportBanner,
              { backgroundColor: Colors.surface, borderColor: Colors.border },
              Shadows.card,
            ]}
            onPress={() => router.push('/report')}
            activeOpacity={0.85}
          >
            <View style={styles.webActionBannerContent}>
              <View style={[styles.webIconBox, { backgroundColor: STAT_TONES.total.bg }]}>
                <FilePlus2 color={Colors.primary} size={22} />
              </View>
              <View style={styles.flexText}>
                <Text style={[styles.webStandardTitle, { color: Colors.text }]}>
                  Report a Civic Issue
                </Text>
                <Text style={[styles.webStandardSubtitle, { color: Colors.secondaryText }]}>
                  Submit civic issue photos, select a category, and track resolution
                </Text>
              </View>
            </View>
            <View style={[styles.webActionBtnArrow, { backgroundColor: STAT_TONES.total.bg }]}>
              <ArrowRight color={Colors.primary} size={18} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.webEmergencyBanner,
              { backgroundColor: Colors.error },
              Shadows.card,
            ]}
            onPress={() => router.push('/emergency-report')}
            activeOpacity={0.85}
          >
            <View style={styles.webActionBannerContent}>
              <View style={styles.webEmergencyIconBadge}>
                <AlertTriangle color="#FFFFFF" size={22} />
              </View>
              <View style={styles.flexText}>
                <Text style={styles.webEmergencyTitle}>Emergency Report</Text>
                <Text style={styles.webEmergencySubtitle}>
                  Urgent attention for severe hazards (Gas leaks, Fires, Collapses)
                </Text>
              </View>
            </View>
            <View style={styles.webEmergencyArrow}>
              <ArrowRight color="#FFFFFF" size={18} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Summary Statistic Cards */}
        <View style={styles.webStatsRow}>
          <View style={[styles.webStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <View style={[styles.webIconBox, { backgroundColor: STAT_TONES.total.bg }]}>
              <Activity color={STAT_TONES.total.color} size={20} />
            </View>
            <View>
              <Text style={[styles.webStatValue, { color: Colors.text }]}>{stats.totalComplaints}</Text>
              <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>Total Reports</Text>
            </View>
          </View>

          <View style={[styles.webStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <View style={[styles.webIconBox, { backgroundColor: STAT_TONES.pending.bg }]}>
              <Clock color={STAT_TONES.pending.color} size={20} />
            </View>
            <View>
              <Text style={[styles.webStatValue, { color: STAT_TONES.pending.color }]}>{stats.pending}</Text>
              <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>Pending</Text>
            </View>
          </View>

          <View style={[styles.webStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <View style={[styles.webIconBox, { backgroundColor: STAT_TONES.inProgress.bg }]}>
              <ClipboardList color={STAT_TONES.inProgress.color} size={20} />
            </View>
            <View>
              <Text style={[styles.webStatValue, { color: STAT_TONES.inProgress.color }]}>{stats.inProgress}</Text>
              <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>In Progress</Text>
            </View>
          </View>

          <View style={[styles.webStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <View style={[styles.webIconBox, { backgroundColor: STAT_TONES.resolved.bg }]}>
              <CheckCircle2 color={STAT_TONES.resolved.color} size={20} />
            </View>
            <View>
              <Text style={[styles.webStatValue, { color: STAT_TONES.resolved.color }]}>{stats.resolved}</Text>
              <Text style={[styles.webStatLabel, { color: Colors.secondaryText }]}>Resolved</Text>
            </View>
          </View>
        </View>

        {/* Inline Fetch Error Banner */}
        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: Colors.surface, borderColor: Colors.error }]}>
            <Text style={[styles.errorText, { color: Colors.error }]}>{error}</Text>
            <TouchableOpacity style={[styles.retryBtn, { borderColor: Colors.border }]} onPress={onRetry}>
              <RefreshCw size={14} color={Colors.text} />
              <Text style={[styles.retryText, { color: Colors.text }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Recent Reports Table */}
        <View style={[styles.webTableCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
          <View style={[styles.webTableHeader, { borderBottomColor: Colors.border }]}>
            <View>
              <Text style={[styles.webTableTitle, { color: Colors.text }]}>Recent Reports</Text>
              <Text style={[styles.webTableSubtitle, { color: Colors.secondaryText }]}>
                Latest civic submissions and current status
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: Colors.primary }]}
              onPress={() => router.push('/history')}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>View All Reports</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ margin: 32 }} />
          ) : complaints.length === 0 ? (
            <View style={styles.emptyWrap}>
              <ClipboardList size={30} color={Colors.secondaryText} style={{ marginBottom: 8 }} />
              <Text style={[styles.emptyTitle, { color: Colors.text }]}>No complaints yet</Text>
              <Text style={[styles.emptySubtitle, { color: Colors.secondaryText }]}>
                Submitted issues will appear here with live status updates.
              </Text>
            </View>
          ) : (
            <View style={styles.webTable}>
              <View style={[styles.webTableRow, { borderBottomColor: Colors.border, backgroundColor: Colors.background }]}>
                <Text style={[styles.webTableHead, { flex: 2.2, color: Colors.secondaryText }]}>REPORT</Text>
                <Text style={[styles.webTableHead, { flex: 1.3, color: Colors.secondaryText }]}>CATEGORY</Text>
                <Text style={[styles.webTableHead, { flex: 1.8, color: Colors.secondaryText }]}>LOCATION</Text>
                <Text style={[styles.webTableHead, { flex: 1.1, color: Colors.secondaryText }]}>STATUS</Text>
              </View>
              {complaints.slice(0, 6).map((c: Complaint) => {
                const readableLocation = formatReadableLocation(c.location, c.address);
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.webTableRow, { borderBottomColor: Colors.border }]}
                    onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 2.2, paddingRight: 12 }}>
                      <Text style={[styles.webTableCellTitle, { color: Colors.text }]} numberOfLines={1}>
                        {c.title}
                      </Text>
                      {c.complaint_number ? (
                        <Text style={[styles.webTableMeta, { color: Colors.secondaryText }]} numberOfLines={1}>
                          {c.complaint_number}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[styles.webTableCell, { flex: 1.3, color: Colors.secondaryText, paddingRight: 10 }]} numberOfLines={1}>
                      {c.category || 'General'}
                    </Text>
                    <View style={{ flex: 1.8, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 12 }}>
                      <MapPin size={13} color={Colors.secondaryText} />
                      <Text style={[styles.webTableCell, { flex: 1, color: Colors.secondaryText }]} numberOfLines={1}>
                        {readableLocation}
                      </Text>
                    </View>
                    <View style={{ flex: 1.1, alignItems: 'flex-start' }}>
                      <StatusBadge status={c.status} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

// --------------------------------------------------------
// MOBILE DASHBOARD
// --------------------------------------------------------
const MobileDashboard = ({ user, stats, complaints, loading, onRefresh, refreshing, error, Colors, router }: any) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ScreenContainer
      noBottomInset={true}
      contentContainerStyle={styles.mobScreenContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      {/* Top Header */}
      <View style={styles.mobHeader}>
        <CivicCareLogo size={38} wordmarkFontSize={23} showWordmark={true} />
        <View style={styles.mobHeaderActions}>
          <NotificationBell />
          <Avatar
            name={user?.name}
            size={36}
            imageUri={resolveImageUrl(user?.profileImage)}
          />
        </View>
      </View>

      <View style={styles.mobContent}>
        {/* Greeting */}
        <View style={styles.greetingWrapper}>
          <Text style={[styles.mobGreeting, { color: Colors.secondaryText }]}>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Citizen'}
          </Text>
          <Text style={[styles.mobQuestion, { color: Colors.text }]}>
            How can we help your neighbourhood?
          </Text>
        </View>

        {/* Primary Action Button */}
        <TouchableOpacity
          style={[styles.reportBtn, { backgroundColor: Colors.primary }, Shadows.card]}
          onPress={() => router.push('/report')}
          activeOpacity={0.85}
        >
          <FilePlus2 color="#FFFFFF" size={19} />
          <Text style={styles.reportBtnText}>Report a Civic Issue</Text>
        </TouchableOpacity>

        {/* Emergency Quick Action */}
        <TouchableOpacity
          style={[
            styles.emergencyBtn,
            { backgroundColor: Colors.surface, borderColor: Colors.error },
            Shadows.subtle,
          ]}
          onPress={() => router.push('/emergency-report')}
          activeOpacity={0.85}
        >
          <AlertTriangle color={Colors.error} size={18} />
          <Text style={[styles.emergencyBtnText, { color: Colors.error }]}>
            Emergency Quick Report
          </Text>
        </TouchableOpacity>

        {/* Summary Stats */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.mobSectionTitle, { color: Colors.text }]}>My Complaint Activity</Text>
        </View>
        <View style={styles.mobStatsGrid}>
          <View style={[styles.mobStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <Text style={[styles.mobStatVal, { color: STAT_TONES.total.color }]}>{stats.totalComplaints}</Text>
            <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>Total</Text>
          </View>
          <View style={[styles.mobStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <Text style={[styles.mobStatVal, { color: STAT_TONES.pending.color }]}>{stats.pending}</Text>
            <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>Pending</Text>
          </View>
          <View style={[styles.mobStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <Text style={[styles.mobStatVal, { color: STAT_TONES.inProgress.color }]}>{stats.inProgress}</Text>
            <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>In Progress</Text>
          </View>
          <View style={[styles.mobStatCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <Text style={[styles.mobStatVal, { color: STAT_TONES.resolved.color }]}>{stats.resolved}</Text>
            <Text style={[styles.mobStatLabel, { color: Colors.secondaryText }]}>Resolved</Text>
          </View>
        </View>

        {/* Inline Fetch Error Banner */}
        {error ? (
          <View style={[styles.mobErrorBanner, { backgroundColor: Colors.surface, borderColor: Colors.error }]}>
            <Text style={[styles.mobErrorText, { color: Colors.error }]}>{error}</Text>
            <TouchableOpacity onPress={onRefresh} activeOpacity={0.7}>
              <Text style={[styles.mobRetryLink, { color: Colors.primary }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Recent Reports List */}
        <View style={styles.mobRecentHeader}>
          <Text style={[styles.mobSectionTitle, { color: Colors.text }]}>Recent Reports</Text>
          {complaints.length > 0 && (
            <TouchableOpacity onPress={() => router.push('/history')} activeOpacity={0.7}>
              <Text style={[styles.mobViewAll, { color: Colors.primary }]}>View All</Text>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 20 }} />
        ) : complaints.length === 0 ? (
          <View style={[styles.mobEmptyState, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}>
            <ClipboardList size={30} color={Colors.secondaryText} style={{ marginBottom: 8 }} />
            <Text style={[styles.mobEmptyText, { color: Colors.secondaryText }]}>
              You have not submitted any civic complaints yet.
            </Text>
          </View>
        ) : (
          <View style={styles.mobList}>
            {complaints.slice(0, 5).map((c: Complaint) => {
              const readableLocation = formatReadableLocation(c.location, c.address);
              const metaLine = c.complaint_number
                ? `${c.complaint_number} • ${c.category || 'General'}`
                : (c.category || 'General');

              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.mobListCard, { backgroundColor: Colors.surface, borderColor: Colors.border }, Shadows.card]}
                  onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                  activeOpacity={0.75}
                >
                  <View style={styles.mobListCardTop}>
                    <View style={styles.mobListCardContent}>
                      <Text style={[styles.mobCardTitle, { color: Colors.text }]} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <Text style={[styles.mobCardCategory, { color: Colors.secondaryText }]} numberOfLines={1}>
                        {metaLine}
                      </Text>
                    </View>
                    <StatusBadge status={c.status} />
                  </View>
                  <View style={styles.mobCardLocRow}>
                    <MapPin size={12} color={Colors.secondaryText} />
                    <Text style={[styles.mobCardLocText, { color: Colors.secondaryText }]} numberOfLines={1}>
                      {readableLocation}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </ScreenContainer>
  );
};

// --------------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------------
export default function HomeDashboard() {
  const { colors: Colors } = useTheme();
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
      const allComplaints = await fetchAllCitizenComplaints();
      setComplaints(allComplaints);
      setStats(computeCitizenComplaintStats(allComplaints));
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

  if (Platform.OS === 'web') {
    return (
      <WebHomeView
        user={user}
        stats={stats}
        complaints={complaints}
        loading={loading}
        error={error}
        onRetry={() => fetchDashboardData(true)}
        Colors={Colors}
        router={router}
      />
    );
  }

  return (
    <MobileDashboard
      user={user}
      stats={stats}
      complaints={complaints}
      loading={loading}
      refreshing={refreshing}
      onRefresh={onRefresh}
      error={error}
      Colors={Colors}
      router={router}
    />
  );
}

// --------------------------------------------------------
// STYLES
// --------------------------------------------------------
const styles = StyleSheet.create({
  flexText: {
    flex: 1,
    minWidth: 0,
  },

  // WEB STYLES
  webContainer: {
    flex: 1,
  },
  webScrollContent: {
    padding: 32,
    paddingBottom: 48,
  },
  webInner: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
  },
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    gap: 16,
  },
  webHeaderText: {
    flex: 1,
  },
  webGreeting: {
    fontFamily: Typography.bold,
    fontSize: 24,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  webSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 14,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  webActionBannerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  webStandardReportBanner: {
    flex: 1,
    minWidth: 300,
    padding: 20,
    borderRadius: Radius.card,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  webEmergencyBanner: {
    flex: 1,
    minWidth: 300,
    padding: 20,
    borderRadius: Radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  webActionBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  webEmergencyIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webEmergencyTitle: {
    fontFamily: Typography.bold,
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 3,
  },
  webEmergencySubtitle: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.92)',
    lineHeight: 18,
  },
  webStandardTitle: {
    fontFamily: Typography.bold,
    fontSize: 16,
    marginBottom: 3,
  },
  webStandardSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  webActionBtnArrow: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  webEmergencyArrow: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  webStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 24,
  },
  webStatCard: {
    flex: 1,
    minWidth: 180,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: Radius.card,
    borderWidth: 1,
    gap: 14,
  },
  webIconBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webStatValue: {
    fontFamily: Typography.bold,
    fontSize: 22,
    marginBottom: 2,
  },
  webStatLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: Radius.card,
    borderWidth: 1,
    marginBottom: 20,
    gap: 12,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  retryText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  webTableCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 32,
  },
  webTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  webTableTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
    marginBottom: 2,
  },
  webTableSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  primaryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  primaryButtonText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
    fontSize: 13,
  },
  webTable: {
    width: '100%',
  },
  webTableRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  webTableHead: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  webTableCellTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    marginBottom: 2,
  },
  webTableMeta: {
    fontFamily: Typography.medium,
    fontSize: 11,
  },
  webTableCell: {
    fontFamily: Typography.regular,
    fontSize: 13,
  },
  emptyWrap: {
    padding: 36,
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily: Typography.regular,
    fontSize: 13,
    textAlign: 'center',
  },

  // MOBILE STYLES
  mobScreenContent: {
    paddingHorizontal: 0,
    paddingBottom: 24,
  },
  mobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
  },
  mobHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mobContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 32,
  },
  greetingWrapper: {
    marginBottom: 16,
  },
  mobGreeting: {
    fontFamily: Typography.medium,
    fontSize: 13,
    marginBottom: 4,
  },
  mobQuestion: {
    fontFamily: Typography.bold,
    fontSize: 22,
    letterSpacing: -0.4,
    lineHeight: 29,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 48,
    borderRadius: Radius.card,
    marginBottom: 10,
  },
  reportBtnText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
    fontSize: 15,
  },
  emergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: Radius.card,
    borderWidth: 1,
    marginBottom: 22,
  },
  emergencyBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  sectionHeaderRow: {
    marginBottom: 10,
  },
  mobSectionTitle: {
    fontFamily: Typography.bold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  mobStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 22,
  },
  mobStatCard: {
    width: '48.5%',
    borderWidth: 1,
    borderRadius: Radius.card,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  mobStatVal: {
    fontFamily: Typography.bold,
    fontSize: 22,
    marginBottom: 2,
  },
  mobStatLabel: {
    fontFamily: Typography.medium,
    fontSize: 12,
  },
  mobErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: Radius.card,
    borderWidth: 1,
    marginBottom: 16,
    gap: 10,
  },
  mobErrorText: {
    fontFamily: Typography.medium,
    fontSize: 12,
    flex: 1,
  },
  mobRetryLink: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  mobRecentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mobViewAll: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  mobList: {
    gap: 10,
  },
  mobListCard: {
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    gap: 8,
  },
  mobListCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  mobListCardContent: {
    flex: 1,
    minWidth: 0,
  },
  mobCardTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    marginBottom: 2,
  },
  mobCardCategory: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  mobCardLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mobCardLocText: {
    fontFamily: Typography.regular,
    fontSize: 12,
    flex: 1,
  },
  mobEmptyState: {
    padding: 24,
    borderRadius: Radius.card,
    borderWidth: 1,
    alignItems: 'center',
  },
  mobEmptyText: {
    fontFamily: Typography.regular,
    fontSize: 13,
    textAlign: 'center',
  },
});
