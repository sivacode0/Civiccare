import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  ActivityIndicator, 
  Platform, 
  useWindowDimensions, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  TextInput 
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import ScreenContainer from '../../components/ScreenContainer';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { Complaint } from '../../types/complaint';
import { handleApiError } from '../../services/api';
import WebHistoryView from '../../components/web/WebHistoryView';
import { 
  MapPin, 
  Calendar, 
  CameraOff, 
  Plus, 
  FilePlus2, 
  Search, 
  Filter, 
  AlertTriangle, 
  Siren, 
  Clock, 
  CheckCircle2, 
  XCircle,
  RotateCw
} from 'lucide-react-native';
import { resolveImageUrl } from '../../utils/image';
import { MotiView } from 'moti';

const STATUS_FILTERS = [
  { label: 'All', value: 'ALL' },
  { label: 'Anonymous', value: 'ANONYMOUS' },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Rejected', value: 'REJECTED' },
];

const getStatusBadgeStyle = (status: string, Colors: any) => {
  const norm = status ? status.toUpperCase().replace(/[\s-]+/g, "_") : "";
  switch (norm) {
    case 'RESOLVED':
      return { bg: 'rgba(46, 125, 91, 0.12)', border: '#2E7D5B', text: '#2E7D5B', label: 'RESOLVED' };
    case 'IN_PROGRESS':
      return { bg: 'rgba(59, 130, 246, 0.12)', border: '#3B82F6', text: '#3B82F6', label: 'IN PROGRESS' };
    case 'ASSIGNED':
      return { bg: 'rgba(31, 42, 68, 0.10)', border: '#1F2A44', text: '#1F2A44', label: 'ASSIGNED' };
    case 'UNDER_REVIEW':
      return { bg: 'rgba(78, 107, 138, 0.12)', border: '#4E6B8A', text: '#4E6B8A', label: 'UNDER REVIEW' };
    case 'REJECTED':
      return { bg: 'rgba(181, 71, 71, 0.12)', border: '#B54747', text: '#B54747', label: 'REJECTED' };
    case 'SUBMITTED':
    default:
      return { bg: 'rgba(214, 158, 54, 0.12)', border: '#D69E36', text: '#D69E36', label: 'SUBMITTED' };
  }
};

const getPriorityColor = (priority: string, Colors: any) => {
  const p = priority ? priority.toUpperCase() : '';
  if (p === 'CRITICAL' || p === 'HIGH') return Colors.error || '#EF4444';
  if (p === 'MEDIUM') return Colors.warning || '#F59E0B';
  return Colors.secondaryText || '#6B7280';
};

// --------------------------------------------------------
// WEB DESKTOP HISTORY
// --------------------------------------------------------
const WebHistory = ({ 
  complaints, 
  loading, 
  error, 
  searchQuery, 
  setSearchQuery, 
  statusFilter, 
  setStatusFilter, 
  onRefresh, 
  Colors, 
  t, 
  router 
}: any) => {
  return (
    <ScrollView style={[styles.webContainer, { backgroundColor: Colors.background }]}>
      <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.webHeader}>
        <View>
          <Text style={[styles.webTitle, { color: Colors.text }]}>My Complaints & Tracking</Text>
          <Text style={[styles.webSubtitle, { color: Colors.secondaryText }]}>Monitor real-time resolution progress and status updates for your reports.</Text>
        </View>
        <TouchableOpacity style={[styles.primaryButton, { backgroundColor: Colors.primary }]} onPress={() => router.push('/report')} activeOpacity={0.85}>
          <Plus size={16} color="#fff" />
          <Text style={styles.primaryButtonText}>New Report</Text>
        </TouchableOpacity>
      </MotiView>

      {/* Filter & Search Toolbar */}
      <View style={[styles.toolbarCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
        <View style={[styles.searchBox, { backgroundColor: Colors.background, borderColor: Colors.border }]}>
          <Search size={18} color={Colors.secondaryText} />
          <TextInput
            placeholder="Search by title, ref #, or location..."
            placeholderTextColor={Colors.secondaryText}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: Colors.text }]}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {STATUS_FILTERS.map(filter => {
            const isActive = statusFilter === filter.value;
            return (
              <TouchableOpacity
                key={filter.value}
                onPress={() => setStatusFilter(filter.value)}
                style={[
                  styles.filterChip,
                  { 
                    backgroundColor: isActive ? Colors.primary : Colors.background,
                    borderColor: isActive ? Colors.primary : Colors.border
                  }
                ]}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, { color: isActive ? '#FFFFFF' : Colors.secondaryText }]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 400, delay: 150 }} style={[styles.webTableCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.stateText, { color: Colors.secondaryText }]}>Loading your complaints...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Text style={[styles.errorText, { color: Colors.error }]}>Unable to load complaints. Please try again.</Text>
            <TouchableOpacity style={[styles.retryButton, { backgroundColor: Colors.primary }]} onPress={onRefresh}>
              <RotateCw size={14} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '700' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : complaints.length === 0 ? (
          <View style={styles.centerBox}>
            <FilePlus2 size={48} color={Colors.border} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: Colors.text }]}>You haven't submitted any complaints yet.</Text>
            <Text style={[styles.emptySub, { color: Colors.secondaryText }]}>Submit a civic report to start tracking its resolution in real-time.</Text>
            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: Colors.primary, marginTop: 16 }]} onPress={() => router.push('/report')}>
              <Plus size={16} color="#fff" />
              <Text style={styles.primaryButtonText}>New Report</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.webTable}>
            <View style={[styles.webTableRow, { borderBottomColor: Colors.border }]}>
              <Text style={[styles.webTableHead, { flex: 1.2, color: Colors.secondaryText }]}>REF #</Text>
              <Text style={[styles.webTableHead, { flex: 0.6, color: Colors.secondaryText }]}>PHOTO</Text>
              <Text style={[styles.webTableHead, { flex: 2, color: Colors.secondaryText }]}>ISSUE / TITLE</Text>
              <Text style={[styles.webTableHead, { flex: 1.5, color: Colors.secondaryText }]}>CATEGORY</Text>
              <Text style={[styles.webTableHead, { flex: 1.8, color: Colors.secondaryText }]}>LOCATION</Text>
              <Text style={[styles.webTableHead, { flex: 1.2, color: Colors.secondaryText }]}>SUBMITTED</Text>
              <Text style={[styles.webTableHead, { flex: 1.2, color: Colors.secondaryText }]}>STATUS</Text>
            </View>
            {complaints.map((c: any) => {
              const badge = getStatusBadgeStyle(c.status, Colors);
              return (
                <TouchableOpacity 
                  key={c.id} 
                  style={[styles.webTableRow, styles.webTableRowHover, { borderBottomColor: Colors.border }]}
                  onPress={() => router.push(`/complaint-details?id=${c.id}`)}
                >
                  <View style={{ flex: 1.2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {c.is_emergency || c.is_critical ? <Siren size={14} color={Colors.error} /> : null}
                    {c.anonymous ? (
                      <View style={{ backgroundColor: '#6366F11A', borderColor: '#6366F1', borderWidth: 1, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                        <Text style={{ fontSize: 9, fontWeight: '800', color: '#6366F1' }}>ANON</Text>
                      </View>
                    ) : null}
                    <Text style={[styles.refNumberText, { color: Colors.primary }]}>{c.complaint_number || `#${c.id}`}</Text>
                  </View>

                  <View style={{ flex: 0.6 }}>
                    {c.imageUri ? (
                      <Image source={{ uri: resolveImageUrl(c.imageUri) }} style={styles.webThumb} />
                    ) : (
                      <View style={[styles.webThumbPlaceholder, { backgroundColor: Colors.background, borderColor: Colors.border }]}>
                        <CameraOff size={16} color={Colors.secondaryText} />
                      </View>
                    )}
                  </View>

                  <View style={{ flex: 2, paddingRight: 10 }}>
                    <Text style={[styles.webTableCell, { fontWeight: '700', color: Colors.text }]} numberOfLines={1}>{c.title}</Text>
                  </View>

                  <Text style={[styles.webTableCell, { flex: 1.5, color: Colors.secondaryText }]} numberOfLines={1}>{c.category}</Text>
                  <Text style={[styles.webTableCell, { flex: 1.8, color: Colors.secondaryText }]} numberOfLines={1}>{c.location || c.address}</Text>
                  <Text style={[styles.webTableCell, { flex: 1.2, color: Colors.secondaryText }]}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</Text>
                  
                  <View style={{ flex: 1.2, alignItems: 'flex-start' }}>
                    <View style={[styles.statusBadge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
                      <Text style={[styles.statusText, { color: badge.text }]}>{badge.label}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </MotiView>
    </ScrollView>
  );
};

// --------------------------------------------------------
// MOBILE HISTORY
// --------------------------------------------------------
const MobileHistory = ({ 
  complaints, 
  loading, 
  refreshing, 
  onRefresh, 
  error, 
  searchQuery, 
  setSearchQuery, 
  statusFilter, 
  setStatusFilter, 
  Colors, 
  t, 
  router 
}: any) => {
  return (
    <ScreenContainer noBottomInset={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}>
      <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.mobHeader}>
        <View style={styles.mobHeaderTop}>
          <View>
            <Text style={[styles.mobTitle, { color: Colors.text }]}>My Complaints</Text>
            <Text style={[styles.mobSub, { color: Colors.secondaryText }]}>Track your submitted issues</Text>
          </View>
          <TouchableOpacity style={[styles.mobNewBtn, { backgroundColor: Colors.primary }]} onPress={() => router.push('/report')} activeOpacity={0.85}>
            <Plus size={16} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={[styles.mobSearchBox, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
          <Search size={16} color={Colors.secondaryText} />
          <TextInput
            placeholder="Search complaints or ref #..."
            placeholderTextColor={Colors.secondaryText}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.mobSearchInput, { color: Colors.text }]}
          />
        </View>

        {/* Horizontal Status Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobFilterScroll}>
          {STATUS_FILTERS.map(filter => {
            const isActive = statusFilter === filter.value;
            return (
              <TouchableOpacity
                key={filter.value}
                onPress={() => setStatusFilter(filter.value)}
                style={[
                  styles.mobFilterChip,
                  { 
                    backgroundColor: isActive ? Colors.primary : Colors.card,
                    borderColor: isActive ? Colors.primary : Colors.border
                  }
                ]}
                activeOpacity={0.8}
              >
                <Text style={[styles.mobFilterChipText, { color: isActive ? '#FFFFFF' : Colors.secondaryText }]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </MotiView>

      {error ? (
        <View style={styles.mobStateBox}>
          <Text style={[styles.errorText, { color: Colors.error }]}>Unable to load complaints. Please try again.</Text>
          <TouchableOpacity style={[styles.retryButton, { backgroundColor: Colors.primary }]} onPress={onRefresh}>
            <RotateCw size={14} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '700' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.mobStateBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={[styles.stateText, { color: Colors.secondaryText, marginTop: 12 }]}>Loading your complaints...</Text>
        </View>
      ) : complaints.length === 0 ? (
        <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={styles.mobEmptyState}>
          <FilePlus2 size={54} color={Colors.border} style={{ marginBottom: 16 }} />
          <Text style={[styles.mobEmptyTitle, { color: Colors.text }]}>You haven't submitted any complaints yet.</Text>
          <Text style={[styles.mobEmptySub, { color: Colors.secondaryText }]}>Submit a civic complaint to track resolution updates step-by-step.</Text>
          <TouchableOpacity style={[styles.primaryButton, { backgroundColor: Colors.primary, marginTop: 20 }]} onPress={() => router.push('/report')} activeOpacity={0.85}>
            <Plus size={16} color="#fff" />
            <Text style={styles.primaryButtonText}>Create New Complaint</Text>
          </TouchableOpacity>
        </MotiView>
      ) : (
        <FlatList
          data={complaints}
          scrollEnabled={false}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.mobListContent}
          renderItem={({ item, index }) => {
            const badge = getStatusBadgeStyle(item.status, Colors);
            const prioColor = getPriorityColor(item.priority, Colors);
            return (
              <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: Math.min(index * 80, 600) }}>
                <TouchableOpacity 
                  style={[styles.mobCard, { backgroundColor: Colors.card, borderColor: Colors.border }]}
                  onPress={() => router.push(`/complaint-details?id=${item.id}`)}
                  activeOpacity={0.8}
                >
                  {/* Card Thumbnail */}
                  {item.imageUri ? (
                    <Image source={{ uri: resolveImageUrl(item.imageUri) }} style={styles.mobCardImg} />
                  ) : (
                    <View style={[styles.mobCardImgPlaceholder, { backgroundColor: Colors.background, borderColor: Colors.border }]}>
                      <CameraOff size={20} color={Colors.secondaryText} />
                    </View>
                  )}
                  
                  {/* Card Content Body */}
                  <View style={styles.mobCardContent}>
                    {/* Top Row: Ref # & Emergency / Priority */}
                    <View style={styles.mobCardTopRow}>
                      <Text style={[styles.mobRefNumber, { color: Colors.primary }]}>{item.complaint_number || `#${item.id}`}</Text>
                      
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {item.is_emergency || item.is_critical ? (
                          <View style={styles.emergencyTag}>
                            <Siren size={10} color="#FFFFFF" />
                            <Text style={styles.emergencyTagText}>EMERGENCY</Text>
                          </View>
                        ) : null}
                        {item.anonymous ? (
                          <View style={{ backgroundColor: '#6366F11A', borderColor: '#6366F1', borderWidth: 1, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                            <Text style={{ fontSize: 9, fontWeight: '800', color: '#6366F1' }}>ANON</Text>
                          </View>
                        ) : null}
                        <View style={[styles.prioTag, { backgroundColor: prioColor + '1A' }]}>
                          <Text style={[styles.prioTagText, { color: prioColor }]}>{item.priority || 'MEDIUM'}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Title */}
                    <Text style={[styles.mobCardTitle, { color: Colors.text }]} numberOfLines={1}>{item.title}</Text>
                    
                    {/* Category & Location */}
                    <View style={styles.mobCardLocRow}>
                      <MapPin size={12} color={Colors.secondaryText} />
                      <Text style={[styles.mobCardLocText, { color: Colors.secondaryText }]} numberOfLines={1}>
                        {item.category} • {item.location || item.address}
                      </Text>
                    </View>

                    {/* Footer Row: Status & Date */}
                    <View style={styles.mobCardFooterRow}>
                      <View style={[styles.statusBadgeSmall, { backgroundColor: badge.bg, borderColor: badge.border }]}>
                        <Text style={[styles.statusTextSmall, { color: badge.text }]}>{badge.label}</Text>
                      </View>

                      <View style={styles.mobDateRow}>
                        <Calendar size={11} color={Colors.secondaryText} />
                        <Text style={[styles.mobCardDate, { color: Colors.secondaryText }]}>
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              </MotiView>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
};

// --------------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------------
export default function ComplaintHistory() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;

  const { user } = useAuth();
  const router = useRouter();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchComplaints = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError('');
    try {
      const params: any = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter !== 'ALL' && statusFilter !== 'ANONYMOUS') params.status = statusFilter;
      
      const data = await complaintService.getMyComplaints(params);
      let list: Complaint[] = Array.isArray(data) ? [...data] : [...((data as any).items || [])];

      // Fetch status for locally stored anonymous complaints
      try {
        const savedAnon = await complaintService.getSavedAnonymousRecords();
        if (savedAnon && savedAnon.length > 0) {
          const anonResults = await Promise.allSettled(
            savedAnon.map(r => complaintService.trackAnonymousComplaint(r.complaint_number, r.tracking_token))
          );
          const activeAnonComplaints: Complaint[] = [];
          anonResults.forEach((res, idx) => {
            if (res.status === 'fulfilled' && res.value) {
              activeAnonComplaints.push({
                ...res.value,
                anonymous: true,
              });
            } else {
              // Fallback to local cached summary if server unreachable
              const fallbackRecord = savedAnon[idx];
              activeAnonComplaints.push({
                id: `anon-${fallbackRecord.complaint_number}`,
                complaint_number: fallbackRecord.complaint_number,
                title: fallbackRecord.title,
                description: 'Anonymous Civic Report (Stored locally)',
                category: fallbackRecord.category,
                location: 'Reported Location',
                address: 'Reported Location',
                status: 'SUBMITTED',
                priority: 'Medium',
                anonymous: true,
                createdAt: fallbackRecord.createdAt,
              });
            }
          });

          // Filter by status if a specific status filter is active
          let filteredAnon = activeAnonComplaints;
          if (statusFilter !== 'ALL' && statusFilter !== 'ANONYMOUS') {
            filteredAnon = activeAnonComplaints.filter(c => (c.status || '').toUpperCase() === statusFilter.toUpperCase());
          }
          if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            filteredAnon = filteredAnon.filter(c => 
              (c.title || '').toLowerCase().includes(q) ||
              (c.complaint_number || '').toLowerCase().includes(q) ||
              (c.category || '').toLowerCase().includes(q)
            );
          }

          if (statusFilter === 'ANONYMOUS') {
            list = activeAnonComplaints;
          } else {
            // Deduplicate and merge at top
            const existingIds = new Set(list.map(c => c.complaint_number || c.id));
            const uniqueAnon = filteredAnon.filter(c => !existingIds.has(c.complaint_number || c.id));
            list = [...uniqueAnon, ...list];
          }
        } else if (statusFilter === 'ANONYMOUS') {
          list = [];
        }
      } catch (anonErr) {
        console.warn('Could not load anonymous tracking items:', anonErr);
      }

      setComplaints(list);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchComplaints(true);
    }, [user, statusFilter, searchQuery])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplaints(false);
  };

  if (Platform.OS === 'web') {
    return (
      <WebHistoryView
        complaints={complaints}
        loading={loading}
        error={error}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        onRefresh={onRefresh}
        Colors={Colors}
        t={t}
        router={router}
      />
    );
  }

  return (
    <MobileHistory 
      complaints={complaints} 
      loading={loading} 
      refreshing={refreshing} 
      onRefresh={onRefresh} 
      error={error} 
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      statusFilter={statusFilter}
      setStatusFilter={setStatusFilter}
      Colors={Colors} 
      t={t} 
      router={router} 
    />
  );
}

// --------------------------------------------------------
// STYLES
// --------------------------------------------------------
const styles = StyleSheet.create({
  // WEB STYLES
  webContainer: {
    flex: 1,
    padding: 32,
  },
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  webSubtitle: {
    fontSize: 15,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  toolbarCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    width: 320,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  filterScroll: {
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  webTableCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    paddingBottom: 24,
    minHeight: 300,
  },
  webTable: {
    width: '100%',
  },
  webTableRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  webTableRowHover: {
    cursor: 'pointer',
  },
  webTableHead: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  webTableCell: {
    fontSize: 14,
  },
  refNumberText: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  webThumb: {
    width: 38,
    height: 38,
    borderRadius: 6,
  },
  webThumbPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },

  // COMMON STATES
  centerBox: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateText: {
    fontSize: 14,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 400,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },

  // MOBILE STYLES
  mobHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  mobHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mobTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  mobSub: {
    fontSize: 13,
    marginTop: 2,
  },
  mobNewBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    marginBottom: 12,
  },
  mobSearchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  mobFilterScroll: {
    gap: 8,
    paddingBottom: 4,
  },
  mobFilterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  mobFilterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mobStateBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobEmptyState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  mobEmptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  mobEmptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  mobListContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  mobCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mobCardImg: {
    width: 105,
    height: '100%',
  },
  mobCardImgPlaceholder: {
    width: 105,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
  },
  mobCardContent: {
    flex: 1,
    padding: 14,
  },
  mobCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  mobRefNumber: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  emergencyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  emergencyTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  prioTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  prioTagText: {
    fontSize: 9,
    fontWeight: '800',
  },
  mobCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  mobCardLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  mobCardLocText: {
    fontSize: 12,
  },
  mobCardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusTextSmall: {
    fontSize: 10,
    fontWeight: '800',
  },
  mobDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobCardDate: {
    fontSize: 11,
  },
});
