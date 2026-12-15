import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {
  RefreshCw,
  Download,
  BarChart2,
  AlertOctagon,
} from 'lucide-react-native';
import { AdminAnalytics } from '../../../services/adminService';
import { Typography } from '../../../constants/theme';
import { formatReadableLocation, getStatusPresentation } from '../../../utils/complaintPresentation';
import { WEB_CONTAINER_MAX_WIDTH, webShadow } from '../WebUi';

interface WebAdminAnalyticsViewProps {
  loading: boolean;
  error: string;
  data: AdminAnalytics | null;
  dateRange: string;
  setDateRange: (r: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  Colors: any;
}

const DATE_RANGES = [
  { key: '7', label: 'Last 7 Days' },
  { key: '30', label: 'Last 30 Days' },
  { key: '90', label: 'Last 90 Days' },
  { key: 'year', label: 'This Year' },
  { key: 'all', label: 'All Time' },
];

export default function WebAdminAnalyticsView({
  loading,
  error,
  data,
  dateRange,
  setDateRange,
  onRefresh,
  onExport,
  Colors,
}: WebAdminAnalyticsViewProps) {
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 880;
  const isCompact = width < 640;

  const renderDatasetCard = (
    title: string,
    dataset: Record<string, number>,
    maxItems = 6,
    formatLabel?: (k: string) => string
  ) => {
    const entries = Object.entries(dataset || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxItems);
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);

    return (
      <View
        style={[
          styles.chartCard,
          webShadow,
          { backgroundColor: Colors.card, borderColor: Colors.border },
        ]}
      >
        <View style={styles.chartHeader}>
          <BarChart2 size={17} color={Colors.primary} />
          <Text style={[styles.chartTitle, { color: Colors.text }]}>{title}</Text>
        </View>

        {entries.length === 0 ? (
          <View style={styles.emptyChart}>
            <Text style={[styles.emptyChartText, { color: Colors.secondaryText }]}>
              No data recorded for this period
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {entries.map(([rawKey, count]) => {
              const displayLabel = formatLabel ? formatLabel(rawKey) : rawKey;
              const pct = Math.max(2, Math.round((count / maxVal) * 100));
              return (
                <View key={rawKey} style={{ gap: 5 }}>
                  <View style={styles.barLabelRow}>
                    <Text
                      style={[styles.barLabel, { color: Colors.text }]}
                      numberOfLines={1}
                    >
                      {displayLabel}
                    </Text>
                    <Text style={[styles.barCount, { color: Colors.secondaryText }]}>
                      {count}
                    </Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: '#F1F5F9' }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${pct}%` as any, backgroundColor: Colors.primary },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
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
        {/* Date Filter & Export Toolbar */}
        <View
          style={[
            styles.toolbarCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.toolbarRow, isCompact && styles.stack]}>
            <View style={styles.rangePills}>
              {DATE_RANGES.map((r) => {
                const active = dateRange === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setDateRange(r.key)}
                    accessibilityRole="button"
                    style={[
                      styles.pillBtn,
                      {
                        backgroundColor: active ? Colors.primary : Colors.background,
                        borderColor: active ? Colors.primary : Colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        { color: active ? '#FFFFFF' : Colors.secondaryText },
                      ]}
                    >
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.actionGroup}>
              <Pressable
                onPress={onRefresh}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                    borderColor: Colors.border,
                  },
                ]}
              >
                <RefreshCw size={14} color={Colors.secondaryText} />
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                  Refresh
                </Text>
              </Pressable>

              <Pressable
                onPress={onExport}
                disabled={!data}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: hovered ? Colors.primaryDark : Colors.primary,
                    opacity: data ? 1 : 0.5,
                  },
                ]}
              >
                <Download size={14} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Export CSV</Text>
              </Pressable>
            </View>
          </View>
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
            <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
              Calculating operational analytics...
            </Text>
          </View>
        ) : error || !data ? (
          <View
            style={[
              styles.stateCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <AlertOctagon size={28} color={Colors.error} />
            <Text style={[styles.stateTitle, { color: Colors.error }]}>
              {error || 'Failed to load analytics'}
            </Text>
            <Pressable
              onPress={onRefresh}
              accessibilityRole="button"
              style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
            >
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Real Data KPI Summary */}
            <View style={styles.kpiGrid}>
              {[
                {
                  title: 'Total Complaints',
                  value: data.total_complaints,
                  sub: 'Reported in window',
                  color: Colors.primary,
                },
                {
                  title: 'Resolution Rate',
                  value: `${data.resolution_rate}%`,
                  sub: `${data.resolved_complaints} resolved`,
                  color: '#15803D',
                },
                {
                  title: 'Avg Resolution Time',
                  value: `${data.average_resolution_time}h`,
                  sub: 'Mean handling duration',
                  color: '#B45309',
                },
                {
                  title: 'Active Critical Alerts',
                  value: data.active_critical_incidents,
                  sub: `${data.emergency_complaints} emergency filings`,
                  color: data.active_critical_incidents > 0 ? Colors.error : '#15803D',
                },
                {
                  title: 'Pending Review',
                  value: data.pending_complaints,
                  sub: 'Awaiting assignment',
                  color: '#B45309',
                },
                {
                  title: 'In Progress',
                  value: data.in_progress_complaints,
                  sub: 'Field teams active',
                  color: '#0F766E',
                },
                {
                  title: 'Rejected',
                  value: data.rejected_complaints,
                  sub: 'Closed without action',
                  color: '#475569',
                },
                {
                  title: 'Avg Citizen Rating',
                  value: `${data.average_feedback_rating} / 5`,
                  sub: `${data.total_feedback} feedback entries`,
                  color: Colors.text,
                },
              ].map((kpi) => (
                <View
                  key={kpi.title}
                  style={[
                    styles.kpiCard,
                    webShadow,
                    { backgroundColor: Colors.card, borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.kpiTitle, { color: Colors.secondaryText }]}>
                    {kpi.title}
                  </Text>
                  <Text style={[styles.kpiValue, { color: kpi.color }]}>{kpi.value}</Text>
                  <Text style={[styles.kpiSub, { color: Colors.secondaryText }]}>
                    {kpi.sub}
                  </Text>
                </View>
              ))}
            </View>

            {/* Real Data Breakdown Charts */}
            <View style={[styles.chartsGrid, isTwoCol && styles.chartsGridTwoCols]}>
              <View style={styles.chartHalf}>
                {renderDatasetCard('Complaints by Category', data.complaints_by_category, 8)}
              </View>
              <View style={styles.chartHalf}>
                {renderDatasetCard(
                  'Top Locations',
                  data.complaints_by_location,
                  8,
                  (loc) => formatReadableLocation(loc)
                )}
              </View>
            </View>

            <View style={[styles.chartsGrid, isTwoCol && styles.chartsGridTwoCols]}>
              <View style={styles.chartHalf}>
                {renderDatasetCard(
                  'Complaints by Status',
                  data.complaints_by_status,
                  6,
                  (st) => getStatusPresentation(st, 'web').label
                )}
              </View>
              <View style={styles.chartHalf}>
                {renderDatasetCard('Complaints by Priority', data.complaints_by_priority, 5)}
              </View>
            </View>

            {renderDatasetCard(
              'Citizen Feedback Rating Distribution',
              data.feedback_rating_distribution,
              5,
              (r) => `${r} Star${r === '1' ? '' : 's'}`
            )}
          </>
        )}
      </View>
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
  toolbarCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  toolbarRow: {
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
  rangePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9.5,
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
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  stateCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  stateBody: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    flex: 1,
    minWidth: 205,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  kpiTitle: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
  },
  kpiValue: {
    fontFamily: Typography.bold,
    fontSize: 25,
    letterSpacing: -0.4,
    marginVertical: 2,
  },
  kpiSub: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  chartsGrid: {
    flexDirection: 'column',
    gap: 18,
  },
  chartsGridTwoCols: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  chartHalf: {
    flex: 1,
    minWidth: 0,
  },
  chartCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chartTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
  },
  emptyChart: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyChartText: {
    fontFamily: Typography.regular,
    fontSize: 13,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  barLabel: {
    flex: 1,
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  barCount: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
});
