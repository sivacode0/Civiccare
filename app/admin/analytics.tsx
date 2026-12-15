import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, RefreshCw, AlertOctagon, Download, BarChart2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { adminService, AdminAnalytics } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { Radius, Shadows, Typography } from '../../constants/theme';
import WebAdminShell from '../../components/web/admin/WebAdminShell';
import WebAdminAnalyticsView from '../../components/web/admin/WebAdminAnalyticsView';

export default function AdminAnalyticsDashboard() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const { token } = useAuth();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktop), [Colors, isDesktop]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState('30'); // 'all', '7', '30', '90', 'year'

  const fetchAnalytics = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const filters: any = {};
      
      if (dateRange !== 'all') {
        const d = new Date();
        if (dateRange === 'year') {
          d.setFullYear(d.getFullYear() - 1);
        } else {
          d.setDate(d.getDate() - parseInt(dateRange));
        }
        filters.start_date = d.toISOString().split('T')[0];
      }

      const res = await adminService.getAnalytics(filters);
      setData(res);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load analytics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!token) {
        // Unauthenticated or not admin, rely on context/routing
    } else {
        fetchAnalytics();
    }
  }, [dateRange, token]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAnalytics(true);
  };

  const handleExport = () => {
    if (!data) return;
    try {
      const headers = ['Metric', 'Value'];
      const rows = [
        ['Total Complaints', data.total_complaints],
        ['Pending Complaints', data.pending_complaints],
        ['In Progress', data.in_progress_complaints],
        ['Resolved', data.resolved_complaints],
        ['Rejected', data.rejected_complaints],
        ['Critical Incidents', data.critical_incidents],
        ['Emergency Complaints', data.emergency_complaints],
        ['Average Resolution Time (hrs)', data.average_resolution_time],
        ['Resolution Rate (%)', data.resolution_rate],
        ['Average Feedback Rating', data.average_feedback_rating],
        ['Total Feedback Responses', data.total_feedback],
      ];
      const csvContent = "data:text/csv;charset=utf-8," 
        + headers.join(",") + "\n" 
        + rows.map(e => e.join(",")).join("\n");
      
      if (Platform.OS === 'web') {
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `civiccare_analytics_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        alert("Export is supported on Web only for now.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const renderKPI = (title: string, value: string | number, subtitle?: string, color?: string) => (
    <View style={styles.kpiCard}>
      <Text style={styles.kpiTitle}>{title}</Text>
      <Text style={[styles.kpiValue, color ? { color } : null]}>{value}</Text>
      {subtitle ? <Text style={styles.kpiSubtitle}>{subtitle}</Text> : null}
    </View>
  );

  const renderBarChart = (title: string, dataset: Record<string, number>, maxItems = 5) => {
    const sorted = Object.entries(dataset).sort((a, b) => b[1] - a[1]).slice(0, maxItems);
    const maxVal = Math.max(...sorted.map(s => s[1]), 1);

    if (sorted.length === 0) {
      return (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>{title}</Text>
          <Text style={styles.emptyText}>No data available</Text>
        </View>
      );
    }

    return (
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <BarChart2 size={20} color={Colors.primaryLight} />
          <Text style={styles.chartTitle}>{title}</Text>
        </View>
        <View style={styles.chartBody}>
          {sorted.map(([label, count], index) => {
            const widthPct = Math.round((count / maxVal) * 100);
            return (
              <View key={index} style={styles.barRow}>
                <View style={styles.barLabelContainer}>
                  <Text style={styles.barLabel} numberOfLines={1}>{label}</Text>
                  <Text style={styles.barValue}>{count}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${widthPct}%`, backgroundColor: Colors.primary }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminAnalyticsView
          loading={loading}
          error={error}
          data={data}
          dateRange={dateRange}
          setDateRange={setDateRange}
          onRefresh={onRefresh}
          onExport={handleExport}
          Colors={Colors}
        />
      </WebAdminShell>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primaryLight} />
        <Text style={styles.loadingText}>Loading Analytics...</Text>
      </SafeAreaView>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertOctagon size={48} color={Colors.error} />
        <Text style={styles.errorText}>{error || "Failed to load data"}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => fetchAnalytics()}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.retryBtn, {backgroundColor: 'transparent', marginTop: 10}]} onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/dashboard'))}>
          <Text style={[styles.retryBtnText, {color: Colors.primaryLight}]}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/dashboard'))} style={styles.backBtn}>
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analytics Center</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleExport} style={styles.iconBtn}>
            <Download size={20} color={Colors.primaryLight} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onRefresh} style={styles.iconBtn}>
            <RefreshCw size={20} color={Colors.primaryLight} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filtersRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScrollContent}>
          {(['7', '30', '90', 'year', 'all'] as const).map(range => (
            <TouchableOpacity 
              key={range} 
              style={[styles.filterChip, dateRange === range && styles.filterChipActive]}
              onPress={() => setDateRange(range)}
              activeOpacity={0.75}
            >
              <Text style={[styles.filterText, dateRange === range && styles.filterTextActive]}>
                {range === 'all' ? 'All Time' : range === 'year' ? 'This Year' : `Last ${range} Days`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* KPI Section */}
        <View style={styles.kpiGrid}>
          {renderKPI('Total Complaints', data.total_complaints, 'Submitted issues', Colors.primaryLight)}
          {renderKPI('Resolution Rate', `${data.resolution_rate}%`, 'Of total complaints', Colors.success)}
          {renderKPI('Avg Resolution', `${data.average_resolution_time}h`, 'Time to resolve', Colors.warning)}
          {renderKPI('Critical Alerts', data.active_critical_incidents, 'Unacknowledged', data.active_critical_incidents > 0 ? Colors.error : Colors.success)}
        </View>
        
        <View style={styles.kpiGrid}>
            {renderKPI('Pending', data.pending_complaints, 'Awaiting review', Colors.warning)}
            {renderKPI('In Progress', data.in_progress_complaints, 'Currently active', Colors.primary)}
            {renderKPI('Resolved', data.resolved_complaints, 'Successfully closed', Colors.success)}
            {renderKPI('Avg Feedback', `${data.average_feedback_rating}★`, `${data.total_feedback} ratings`, Colors.text)}
        </View>

        {/* Charts Section */}
        <View style={styles.chartsRowMobile}>
          <View style={styles.chartFull}>
            {renderBarChart('Complaints by Category', data.complaints_by_category, 6)}
          </View>
          <View style={styles.chartFull}>
            {renderBarChart('Top Hotspots (Location)', data.complaints_by_location, 6)}
          </View>
        </View>

        <View style={styles.chartsRowMobile}>
          <View style={styles.chartFull}>
            {renderBarChart('Complaints by Status', data.complaints_by_status, 5)}
          </View>
          <View style={styles.chartFull}>
            {renderBarChart('Complaints by Priority', data.complaints_by_priority, 4)}
          </View>
        </View>
        
        <View style={{ marginBottom: 40 }}>
            {renderBarChart('Feedback Rating Distribution', data.feedback_rating_distribution, 5)}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any, isDesktop: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  loadingText: { marginTop: 12, color: Colors.secondaryText, fontSize: 15, fontFamily: isDesktop ? undefined : Typography.medium },
  errorText: { marginTop: 12, color: Colors.error, fontSize: 15, textAlign: 'center', marginHorizontal: 20, fontFamily: isDesktop ? undefined : Typography.medium },
  retryBtn: { marginTop: 20, backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: Radius.md },
  retryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700', fontFamily: isDesktop ? undefined : Typography.semiBold },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: isDesktop ? 'transparent' : Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 42, height: 42, justifyContent: 'center', alignItems: 'center', marginRight: 6, borderRadius: Radius.md },
  headerTitle: { flex: 1, fontSize: isDesktop ? 20 : 19, fontWeight: '700', fontFamily: isDesktop ? undefined : Typography.bold, color: Colors.text },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(29, 78, 216, 0.08)', borderRadius: Radius.md },
  
  filtersRow: { backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingVertical: 10 },
  filtersScrollContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, minHeight: 36, justifyContent: 'center', borderRadius: Radius.pill, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { color: Colors.secondaryText, fontSize: 13, fontWeight: '500', fontFamily: isDesktop ? undefined : Typography.medium },
  filterTextActive: { color: '#fff', fontWeight: '700', fontFamily: isDesktop ? undefined : Typography.semiBold },
  
  scrollContent: { padding: 16, paddingBottom: 32 },
  
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 4 },
  kpiCard: { 
    width: Platform.OS === 'web' ? '23%' : '48.4%', 
    backgroundColor: Colors.card, 
    padding: 15, 
    borderRadius: Radius.card, 
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
    ...Shadows.card,
  },
  kpiTitle: { fontSize: 12, color: Colors.secondaryText, fontWeight: '600', fontFamily: isDesktop ? undefined : Typography.semiBold, marginBottom: 6 },
  kpiValue: { fontSize: 22, fontWeight: '700', fontFamily: isDesktop ? undefined : Typography.bold, color: Colors.text, marginBottom: 4 },
  kpiSubtitle: { fontSize: 11, color: Colors.secondaryText, fontFamily: isDesktop ? undefined : Typography.regular },
  
  chartsRowWeb: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  chartsRowMobile: { flexDirection: 'column', marginBottom: 0 },
  chartHalf: { width: '48%' },
  chartFull: { width: '100%', marginBottom: 14 },
  
  chartCard: { 
    backgroundColor: Colors.card, 
    borderRadius: Radius.card, 
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    ...Shadows.card,
  },
  chartHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  chartTitle: { fontSize: 16, fontWeight: '700', fontFamily: isDesktop ? undefined : Typography.bold, color: Colors.text, marginLeft: 8 },
  emptyText: { color: Colors.secondaryText, fontStyle: 'italic', paddingVertical: 20, textAlign: 'center' },
  
  chartBody: { marginTop: 6 },
  barRow: { marginBottom: 14 },
  barLabelContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  barLabel: { fontSize: 13, fontFamily: isDesktop ? undefined : Typography.medium, color: Colors.text, flex: 1, paddingRight: 8 },
  barValue: { fontSize: 13, fontWeight: '700', fontFamily: isDesktop ? undefined : Typography.bold, color: Colors.text },
  barTrack: { height: 8, backgroundColor: Colors.background, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
});
