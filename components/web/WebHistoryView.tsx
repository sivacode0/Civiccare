import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Image,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  Search,
  X,
  RefreshCw,
  FilePlus2,
  MapPin,
  Calendar,
  ArrowRight,
  Inbox,
  ShieldAlert,
} from 'lucide-react-native';
import StatusBadge from '../StatusBadge';
import { Complaint } from '../../types/complaint';
import { Typography } from '../../constants/theme';
import { formatReadableLocation } from '../../utils/complaintPresentation';
import { resolveImageUrl } from '../../utils/image';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDate,
  getWebPriorityStyle,
  webFocusStyle,
  webShadow,
} from './WebUi';

export const WEB_HISTORY_STATUS_FILTERS = [
  { label: 'All', value: 'ALL' },
  { label: 'Anonymous', value: 'ANONYMOUS' },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Rejected', value: 'REJECTED' },
];

interface WebHistoryViewProps {
  complaints: Complaint[];
  loading: boolean;
  error: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  onRefresh: () => void;
  Colors: any;
  t: (k: any) => string;
  router: any;
}

export default function WebHistoryView({
  complaints,
  loading,
  error,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  onRefresh,
  Colors,
  router,
}: WebHistoryViewProps) {
  const { width } = useWindowDimensions();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);

  const isTableLayout = width >= 820;
  const isCompact = width < 640;

  const openComplaint = (item: Complaint) => {
    const cid = item.complaint_number || item.id;
    router.push({
      pathname: '/complaint-details',
      params: { id: cid },
    });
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
        {/* Page Header */}
        <View style={[styles.headerRow, isCompact && styles.headerRowStack]}>
          <View style={styles.headerCopy}>
            <Text style={[styles.pageTitle, { color: Colors.text }]}>
              My Complaints
            </Text>
            <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
              Search, filter, and track the live status of your submitted civic issues.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={onRefresh}
              accessibilityRole="button"
              accessibilityLabel="Refresh complaints"
              onFocus={() => setFocusedId('refresh')}
              onBlur={() => setFocusedId(null)}
              style={({ hovered }: any) => [
                styles.secondaryBtn,
                {
                  backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                  borderColor: Colors.border,
                },
                webFocusStyle(focusedId === 'refresh', Colors.primary),
              ]}
            >
              <RefreshCw size={15} color={Colors.secondaryText} />
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                Refresh
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/report')}
              accessibilityRole="button"
              accessibilityLabel="Report a complaint"
              onFocus={() => setFocusedId('new')}
              onBlur={() => setFocusedId(null)}
              style={({ hovered }: any) => [
                styles.primaryBtn,
                { backgroundColor: hovered ? Colors.primaryDark : Colors.primary },
                webFocusStyle(focusedId === 'new', Colors.primary),
              ]}
            >
              <FilePlus2 size={15} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Report a Complaint</Text>
            </Pressable>
          </View>
        </View>

        {/* Search & Filter Toolbar */}
        <View
          style={[
            styles.toolbarCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: Colors.background,
                borderColor: searchFocused ? Colors.primary : Colors.border,
              },
              webFocusStyle(searchFocused, Colors.primary),
            ]}
          >
            <Search size={17} color={Colors.secondaryText} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by complaint ID, title, category, or location..."
              placeholderTextColor={Colors.secondaryText}
              accessibilityLabel="Search complaints"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              style={[
                styles.searchInput,
                { color: Colors.text },
                Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null,
              ]}
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery('')}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={styles.clearSearchBtn}
              >
                <X size={15} color={Colors.secondaryText} />
              </Pressable>
            )}
          </View>

          <View style={styles.filtersRow}>
            {WEB_HISTORY_STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.value;
              const focusKey = `filter-${f.value}`;
              return (
                <Pressable
                  key={f.value}
                  onPress={() => setStatusFilter(f.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onFocus={() => setFocusedId(focusKey)}
                  onBlur={() => setFocusedId(null)}
                  style={({ hovered }: any) => [
                    styles.filterPill,
                    {
                      backgroundColor: active
                        ? Colors.primary
                        : hovered
                        ? '#F8FAFC'
                        : Colors.card,
                      borderColor: active ? Colors.primary : Colors.border,
                    },
                    webFocusStyle(focusedId === focusKey, Colors.primary),
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      { color: active ? '#FFFFFF' : Colors.secondaryText },
                      active && { fontFamily: Typography.semiBold },
                    ]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Results Card */}
        <View
          style={[
            styles.resultsCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.resultsHeader, { borderBottomColor: Colors.border }]}>
            <Text style={[styles.resultsTitle, { color: Colors.text }]}>
              Submitted Records
            </Text>
            <Text style={[styles.resultsCount, { color: Colors.secondaryText }]}>
              {loading
                ? 'Loading...'
                : `${complaints.length} ${complaints.length === 1 ? 'record' : 'records'}`}
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                Loading your complaint records...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.centerState}>
              <Text style={[styles.stateTitle, { color: Colors.error }]}>
                Unable to load complaints
              </Text>
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                {error}
              </Text>
              <Pressable
                onPress={onRefresh}
                accessibilityRole="button"
                style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
              >
                <Text style={styles.primaryBtnText}>Try Again</Text>
              </Pressable>
            </View>
          ) : complaints.length === 0 ? (
            <View style={styles.centerState}>
              <View style={[styles.emptyIconBox, { backgroundColor: Colors.primaryLight }]}>
                <Inbox size={22} color={Colors.primary} />
              </View>
              <Text style={[styles.stateTitle, { color: Colors.text }]}>
                {searchQuery || statusFilter !== 'ALL'
                  ? 'No matching complaints found'
                  : 'No complaints submitted yet'}
              </Text>
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                {searchQuery || statusFilter !== 'ALL'
                  ? 'Try adjusting your search keywords or selecting All statuses.'
                  : 'Once you report an issue, you can monitor every status update here.'}
              </Text>
              {(searchQuery || statusFilter !== 'ALL') ? (
                <Pressable
                  onPress={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                  }}
                  accessibilityRole="button"
                  style={[
                    styles.secondaryBtn,
                    { borderColor: Colors.border, backgroundColor: Colors.card, marginTop: 8 },
                  ]}
                >
                  <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                    Reset Filters
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => router.push('/(tabs)/report')}
                  accessibilityRole="button"
                  style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
                >
                  <FilePlus2 size={15} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Submit First Report</Text>
                </Pressable>
              )}
            </View>
          ) : isTableLayout ? (
            <View>
              {/* Table Header */}
              <View
                style={[
                  styles.tableHead,
                  { backgroundColor: '#F8FAFC', borderBottomColor: Colors.border },
                ]}
              >
                <Text style={[styles.th, styles.colIssue, { color: Colors.secondaryText }]}>
                  COMPLAINT
                </Text>
                <Text style={[styles.th, styles.colCategory, { color: Colors.secondaryText }]}>
                  CATEGORY & PRIORITY
                </Text>
                <Text style={[styles.th, styles.colLocation, { color: Colors.secondaryText }]}>
                  LOCATION
                </Text>
                <Text style={[styles.th, styles.colDate, { color: Colors.secondaryText }]}>
                  SUBMITTED
                </Text>
                <Text style={[styles.th, styles.colStatus, { color: Colors.secondaryText }]}>
                  STATUS
                </Text>
                <Text style={[styles.th, styles.colAction, { color: Colors.secondaryText }]}>
                  DETAILS
                </Text>
              </View>

              {complaints.map((item, idx) => {
                const cid = item.complaint_number || String(item.id);
                const focusKey = `row-${cid}`;
                const pStyle = getWebPriorityStyle(item.priority);
                const readableLocation = formatReadableLocation(
                  item.location,
                  (item as any).address
                );
                const resolvedImg = resolveImageUrl(item.imageUri || (item as any).image_url);

                return (
                  <Pressable
                    key={cid}
                    onPress={() => openComplaint(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open complaint ${cid}`}
                    onFocus={() => setFocusedId(focusKey)}
                    onBlur={() => setFocusedId(null)}
                    style={({ hovered }: any) => [
                      styles.tableRow,
                      {
                        backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                        borderBottomColor: Colors.border,
                        borderBottomWidth: idx === complaints.length - 1 ? 0 : 1,
                      },
                      webFocusStyle(focusedId === focusKey, Colors.primary),
                    ]}
                  >
                    <View style={[styles.colIssue, styles.issueCell]}>
                      {resolvedImg ? (
                        <Image
                          source={{ uri: resolvedImg }}
                          style={[styles.thumbImg, { borderColor: Colors.border }]}
                          resizeMode="cover"
                        />
                      ) : null}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={styles.idRow}>
                          <Text style={[styles.cidText, { color: Colors.primary }]}>
                            {item.complaint_number || `#${item.id}`}
                          </Text>
                          {item.anonymous && (
                            <View style={styles.anonTag}>
                              <ShieldAlert size={11} color="#475569" />
                              <Text style={styles.anonTagText}>Anonymous</Text>
                            </View>
                          )}
                        </View>
                        <Text
                          style={[styles.rowTitle, { color: Colors.text }]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.colCategory, { gap: 4 }]}>
                      <Text
                        style={[styles.cellPrimary, { color: Colors.text }]}
                        numberOfLines={1}
                      >
                        {item.category || 'General'}
                      </Text>
                      <View
                        style={[
                          styles.priorityChip,
                          { backgroundColor: pStyle.bg, borderColor: pStyle.border },
                        ]}
                      >
                        <Text style={[styles.priorityChipText, { color: pStyle.text }]}>
                          {pStyle.label}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.colLocation, styles.iconTextRow]}>
                      <MapPin size={14} color={Colors.secondaryText} />
                      <Text
                        style={[styles.cellSecondary, { color: Colors.secondaryText, flex: 1 }]}
                        numberOfLines={1}
                      >
                        {readableLocation}
                      </Text>
                    </View>

                    <View style={styles.colDate}>
                      <Text style={[styles.cellSecondary, { color: Colors.secondaryText }]}>
                        {formatWebDate(item.createdAt)}
                      </Text>
                    </View>

                    <View style={styles.colStatus}>
                      <StatusBadge status={item.status} variant="web" />
                    </View>

                    <View style={[styles.colAction, { alignItems: 'flex-end' }]}>
                      <View style={styles.viewLink}>
                        <Text style={[styles.viewLinkText, { color: Colors.primary }]}>
                          View
                        </Text>
                        <ArrowRight size={14} color={Colors.primary} />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.cardList}>
              {complaints.map((item) => {
                const cid = item.complaint_number || String(item.id);
                const focusKey = `card-${cid}`;
                const pStyle = getWebPriorityStyle(item.priority);
                const readableLocation = formatReadableLocation(
                  item.location,
                  (item as any).address
                );
                return (
                  <Pressable
                    key={cid}
                    onPress={() => openComplaint(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open complaint ${cid}`}
                    onFocus={() => setFocusedId(focusKey)}
                    onBlur={() => setFocusedId(null)}
                    style={({ hovered }: any) => [
                      styles.mobileCard,
                      {
                        backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                        borderColor: Colors.border,
                      },
                      webFocusStyle(focusedId === focusKey, Colors.primary),
                    ]}
                  >
                    <View style={styles.mobileCardTop}>
                      <View style={styles.idRow}>
                        <Text style={[styles.cidText, { color: Colors.primary }]}>
                          {item.complaint_number || `#${item.id}`}
                        </Text>
                        {item.anonymous && (
                          <View style={styles.anonTag}>
                            <Text style={styles.anonTagText}>Anonymous</Text>
                          </View>
                        )}
                      </View>
                      <StatusBadge status={item.status} variant="web" />
                    </View>

                    <Text style={[styles.mobileCardTitle, { color: Colors.text }]} numberOfLines={2}>
                      {item.title}
                    </Text>

                    <View style={styles.mobileCardMeta}>
                      <View style={styles.iconTextRow}>
                        <MapPin size={13} color={Colors.secondaryText} />
                        <Text style={[styles.cellSecondary, { color: Colors.secondaryText }]}>
                          {readableLocation}
                        </Text>
                      </View>
                      <View style={styles.iconTextRow}>
                        <Calendar size={13} color={Colors.secondaryText} />
                        <Text style={[styles.cellSecondary, { color: Colors.secondaryText }]}>
                          {formatWebDate(item.createdAt)}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.mobileCardBottom, { borderTopColor: Colors.border }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.cellSecondary, { color: Colors.text }]}>
                          {item.category}
                        </Text>
                        <View
                          style={[
                            styles.priorityChip,
                            { backgroundColor: pStyle.bg, borderColor: pStyle.border },
                          ]}
                        >
                          <Text style={[styles.priorityChipText, { color: pStyle.text }]}>
                            {pStyle.label}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.viewLink}>
                        <Text style={[styles.viewLinkText, { color: Colors.primary }]}>
                          Details
                        </Text>
                        <ArrowRight size={14} color={Colors.primary} />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  pageContent: {
    paddingVertical: 28,
    paddingBottom: 48,
  },
  container: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerRowStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  pageTitle: {
    fontFamily: Typography.bold,
    fontSize: 26,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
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
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  toolbarCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 14,
    height: '100%',
  },
  clearSearchBtn: {
    padding: 4,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterPillText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  resultsCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  resultsTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
  },
  resultsCount: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 11,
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
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  colIssue: { flex: 2.3, minWidth: 200 },
  colCategory: { flex: 1.3, minWidth: 130 },
  colLocation: { flex: 1.5, minWidth: 140 },
  colDate: { flex: 0.9, minWidth: 100 },
  colStatus: { flex: 1.1, minWidth: 120 },
  colAction: { width: 72 },
  issueCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbImg: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#F1F5F9',
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  cidText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  anonTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  anonTagText: {
    fontFamily: Typography.medium,
    fontSize: 11,
    color: '#475569',
  },
  rowTitle: {
    fontFamily: Typography.medium,
    fontSize: 14,
  },
  cellPrimary: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  cellSecondary: {
    fontFamily: Typography.regular,
    fontSize: 13,
  },
  priorityChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  priorityChipText: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
  },
  iconTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewLinkText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  cardList: {
    padding: 14,
    gap: 12,
  },
  mobileCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  mobileCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mobileCardTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  mobileCardMeta: {
    gap: 6,
  },
  mobileCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  centerState: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stateTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    textAlign: 'center',
  },
  stateBody: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 20,
  },
});
