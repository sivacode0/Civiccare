import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Image,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  Search,
  Filter,
  RefreshCw,
  RotateCcw,
  X,
  Eye,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Mail,
  Phone,
  Siren,
  AlertTriangle,
  ExternalLink,
  Inbox,
} from 'lucide-react-native';
import StatusBadge from '../../StatusBadge';
import Avatar from '../../Avatar';
import ConfirmDialog from '../../ConfirmDialog';
import { AdminComplaintSummary } from '../../../services/adminService';
import { Typography } from '../../../constants/theme';
import { formatReadableLocation, getStatusPresentation } from '../../../utils/complaintPresentation';
import { resolveImageUrl } from '../../../utils/image';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDate,
  formatWebDateTime,
  getWebPriorityStyle,
  webFocusStyle,
  webRaisedShadow,
  webShadow,
} from '../WebUi';

interface WebAdminComplaintsViewProps {
  complaints: AdminComplaintSummary[];
  total: number;
  page: number;
  totalPages: number;
  setPage: (p: number) => void;
  loading: boolean;
  error: string;
  searchInput: string;
  setSearchInput: (s: string) => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  selectedStatus: string;
  setSelectedStatus: (s: string) => void;
  selectedPriority: string;
  setSelectedPriority: (p: string) => void;
  isEmergencyOnly: boolean;
  setIsEmergencyOnly: (v: boolean) => void;
  isCriticalOnly: boolean;
  setIsCriticalOnly: (v: boolean) => void;
  showFilters: boolean;
  setShowFilters: (v: boolean) => void;
  handleResetFilters: () => void;
  onRefresh: () => void;
  openDetailModal: (id: string) => void;
  detailModalVisible: boolean;
  setDetailModalVisible: (v: boolean) => void;
  activeComplaint: any;
  detailLoading: boolean;
  newStatus: string;
  setNewStatus: (s: string) => void;
  adminRemarks: string;
  setAdminRemarks: (r: string) => void;
  updatingStatus: boolean;
  statusSuccessMessage: string;
  handleUpdateStatus: () => Promise<void> | void;
  categories: string[];
  statuses: string[];
  priorities: string[];
  Colors: any;
  router: any;
}

export default function WebAdminComplaintsView({
  complaints,
  total,
  page,
  totalPages,
  setPage,
  loading,
  error,
  searchInput,
  setSearchInput,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
  selectedPriority,
  setSelectedPriority,
  isEmergencyOnly,
  setIsEmergencyOnly,
  isCriticalOnly,
  setIsCriticalOnly,
  showFilters,
  setShowFilters,
  handleResetFilters,
  onRefresh,
  openDetailModal,
  detailModalVisible,
  setDetailModalVisible,
  activeComplaint,
  detailLoading,
  newStatus,
  setNewStatus,
  adminRemarks,
  setAdminRemarks,
  updatingStatus,
  statusSuccessMessage,
  handleUpdateStatus,
  categories,
  statuses,
  priorities,
  Colors,
  router,
}: WebAdminComplaintsViewProps) {
  const { width } = useWindowDimensions();
  const [searchFocused, setSearchFocused] = useState(false);
  const [confirmRejectVisible, setConfirmRejectVisible] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const isTableLayout = width >= 900;
  const isCompact = width < 640;

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedStatus !== 'All' ? 1 : 0) +
    (selectedPriority !== 'All' ? 1 : 0) +
    (isEmergencyOnly ? 1 : 0) +
    (isCriticalOnly ? 1 : 0);

  const onApplyStatusClick = () => {
    if (
      newStatus === 'REJECTED' &&
      activeComplaint?.status !== 'REJECTED'
    ) {
      setConfirmRejectVisible(true);
      return;
    }
    handleUpdateStatus();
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
        {/* Toolbar Card */}
        <View
          style={[
            styles.toolbarCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.searchRow, isCompact && styles.searchRowStack]}>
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
              <Search size={16} color={Colors.secondaryText} />
              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Search complaint ID, title, citizen name, or location..."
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
              {searchInput.length > 0 && (
                <Pressable
                  onPress={() => setSearchInput('')}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                >
                  <X size={15} color={Colors.secondaryText} />
                </Pressable>
              )}
            </View>

            <View style={styles.toolbarActions}>
              <Pressable
                onPress={() => setShowFilters(!showFilters)}
                accessibilityRole="button"
                onFocus={() => setFocusedId('toggle-filters')}
                onBlur={() => setFocusedId(null)}
                style={({ hovered }: any) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: showFilters
                      ? Colors.primaryLight
                      : hovered
                      ? '#F8FAFC'
                      : Colors.card,
                    borderColor: showFilters ? Colors.primary : Colors.border,
                  },
                  webFocusStyle(focusedId === 'toggle-filters', Colors.primary),
                ]}
              >
                <Filter
                  size={14}
                  color={showFilters ? Colors.primary : Colors.secondaryText}
                />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: showFilters ? Colors.primary : Colors.text },
                  ]}
                >
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </Text>
              </Pressable>

              {(activeFilterCount > 0 || searchInput.trim().length > 0) && (
                <Pressable
                  onPress={handleResetFilters}
                  accessibilityRole="button"
                  style={({ hovered }: any) => [
                    styles.secondaryBtn,
                    {
                      backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                      borderColor: Colors.border,
                    },
                  ]}
                >
                  <RotateCcw size={14} color={Colors.secondaryText} />
                  <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                    Reset
                  </Text>
                </Pressable>
              )}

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
            </View>
          </View>

          {showFilters && (
            <View style={[styles.filtersPanel, { borderTopColor: Colors.border }]}>
              {/* Status */}
              <View style={styles.filterGroup}>
                <Text style={[styles.filterLabel, { color: Colors.secondaryText }]}>
                  STATUS
                </Text>
                <View style={styles.filterPills}>
                  {statuses.map((st) => {
                    const active = selectedStatus === st;
                    const label = st === 'All' ? 'All' : getStatusPresentation(st, 'web').label;
                    return (
                      <Pressable
                        key={st}
                        onPress={() => {
                          setSelectedStatus(st);
                          setPage(1);
                        }}
                        accessibilityRole="button"
                        style={[
                          styles.pillBtn,
                          {
                            backgroundColor: active ? Colors.primary : Colors.card,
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
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Category */}
              <View style={styles.filterGroup}>
                <Text style={[styles.filterLabel, { color: Colors.secondaryText }]}>
                  CATEGORY
                </Text>
                <View style={styles.filterPills}>
                  {categories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => {
                          setSelectedCategory(cat);
                          setPage(1);
                        }}
                        accessibilityRole="button"
                        style={[
                          styles.pillBtn,
                          {
                            backgroundColor: active ? Colors.primary : Colors.card,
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
                          {cat}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Priority & Flags */}
              <View style={[styles.twoFilterCols, isCompact && { flexDirection: 'column' }]}>
                <View style={[styles.filterGroup, { flex: 1 }]}>
                  <Text style={[styles.filterLabel, { color: Colors.secondaryText }]}>
                    PRIORITY
                  </Text>
                  <View style={styles.filterPills}>
                    {priorities.map((pr) => {
                      const active = selectedPriority === pr;
                      return (
                        <Pressable
                          key={pr}
                          onPress={() => {
                            setSelectedPriority(pr);
                            setPage(1);
                          }}
                          accessibilityRole="button"
                          style={[
                            styles.pillBtn,
                            {
                              backgroundColor: active ? Colors.primary : Colors.card,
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
                            {pr}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.filterGroup}>
                  <Text style={[styles.filterLabel, { color: Colors.secondaryText }]}>
                    URGENCY FLAGS
                  </Text>
                  <View style={styles.filterPills}>
                    <Pressable
                      onPress={() => {
                        setIsEmergencyOnly(!isEmergencyOnly);
                        setPage(1);
                      }}
                      accessibilityRole="button"
                      style={[
                        styles.pillBtn,
                        {
                          backgroundColor: isEmergencyOnly ? Colors.error : Colors.card,
                          borderColor: isEmergencyOnly ? Colors.error : Colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pillText,
                          { color: isEmergencyOnly ? '#FFFFFF' : Colors.secondaryText },
                        ]}
                      >
                        Emergency Only
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setIsCriticalOnly(!isCriticalOnly);
                        setPage(1);
                      }}
                      accessibilityRole="button"
                      style={[
                        styles.pillBtn,
                        {
                          backgroundColor: isCriticalOnly ? '#B45309' : Colors.card,
                          borderColor: isCriticalOnly ? '#B45309' : Colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pillText,
                          { color: isCriticalOnly ? '#FFFFFF' : Colors.secondaryText },
                        ]}
                      >
                        Critical Only
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Results Container */}
        <View
          style={[
            styles.resultsCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.resultsHeader, { borderBottomColor: Colors.border }]}>
            <Text style={[styles.resultsTitle, { color: Colors.text }]}>
              Municipal Complaints Register
            </Text>
            <Text style={[styles.resultsCount, { color: Colors.secondaryText }]}>
              {loading ? 'Loading...' : `${total} total records`}
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                Loading municipal complaint records...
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
                <Text style={styles.primaryBtnText}>Retry</Text>
              </Pressable>
            </View>
          ) : complaints.length === 0 ? (
            <View style={styles.centerState}>
              <View style={[styles.emptyIconBox, { backgroundColor: Colors.primaryLight }]}>
                <Inbox size={22} color={Colors.primary} />
              </View>
              <Text style={[styles.stateTitle, { color: Colors.text }]}>
                No matching complaints found
              </Text>
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                Try adjusting your search keywords or resetting active filters.
              </Text>
              <Pressable
                onPress={handleResetFilters}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: Colors.card, borderColor: Colors.border, marginTop: 8 },
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                  Reset All Filters
                </Text>
              </Pressable>
            </View>
          ) : isTableLayout ? (
            <View>
              <View
                style={[
                  styles.tableHead,
                  { backgroundColor: '#F8FAFC', borderBottomColor: Colors.border },
                ]}
              >
                <Text style={[styles.th, styles.colIdTitle, { color: Colors.secondaryText }]}>
                  ID & ISSUE
                </Text>
                <Text style={[styles.th, styles.colCitizen, { color: Colors.secondaryText }]}>
                  CITIZEN
                </Text>
                <Text style={[styles.th, styles.colLocation, { color: Colors.secondaryText }]}>
                  LOCATION & PRIORITY
                </Text>
                <Text style={[styles.th, styles.colStatus, { color: Colors.secondaryText }]}>
                  STATUS
                </Text>
                <Text style={[styles.th, styles.colDate, { color: Colors.secondaryText }]}>
                  SUBMITTED
                </Text>
                <Text style={[styles.th, styles.colActions, { color: Colors.secondaryText }]}>
                  ACTIONS
                </Text>
              </View>

              {complaints.map((item, idx) => {
                const isEmergency = Boolean(item.is_emergency);
                const isCritical = Boolean(item.is_critical) && !isEmergency;
                const pStyle = getWebPriorityStyle(item.priority);
                const readableLocation = formatReadableLocation(item.address, item.location);
                const citizenName =
                  item.citizen?.full_name || item.citizen?.name || 'Anonymous Citizen';

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => openDetailModal(item.id)}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.tableRow,
                      {
                        backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                        borderBottomColor: Colors.border,
                        borderBottomWidth: idx === complaints.length - 1 ? 0 : 1,
                      },
                    ]}
                  >
                    <View style={[styles.colIdTitle, { gap: 3 }]}>
                      <View style={styles.idTagsRow}>
                        <Text style={[styles.cidText, { color: Colors.primary }]}>
                          {item.complaint_number || `#${item.id}`}
                        </Text>
                        {isEmergency ? (
                          <View style={[styles.emgTag, { backgroundColor: '#FEE2E2' }]}>
                            <Siren size={10} color={Colors.error} />
                            <Text style={[styles.emgTagText, { color: Colors.error }]}>
                              EMERGENCY
                            </Text>
                          </View>
                        ) : isCritical ? (
                          <View style={[styles.emgTag, { backgroundColor: '#FEF3C7' }]}>
                            <AlertTriangle size={10} color="#B45309" />
                            <Text style={[styles.emgTagText, { color: '#B45309' }]}>
                              CRITICAL
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                        {item.category || 'General'}
                      </Text>
                    </View>

                    <View style={[styles.colCitizen, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                      <Avatar
                        name={citizenName}
                        imageUri={item.citizen?.profile_image}
                        size={32}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.rowCellPrimary, { color: Colors.text }]} numberOfLines={1}>
                          {citizenName}
                        </Text>
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                          {item.citizen?.email || item.citizen?.phone || 'No contact info'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.colLocation, { gap: 4 }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <MapPin size={13} color={Colors.secondaryText} />
                        <Text
                          style={[styles.rowSub, { color: Colors.secondaryText, flex: 1 }]}
                          numberOfLines={1}
                        >
                          {readableLocation}
                        </Text>
                      </View>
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

                    <View style={styles.colStatus}>
                      <StatusBadge status={item.status} variant="web" />
                    </View>

                    <View style={styles.colDate}>
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                        {formatWebDate(item.createdAt || item.created_at)}
                      </Text>
                    </View>

                    <View style={[styles.colActions, { alignItems: 'flex-end' }]}>
                      <Pressable
                        onPress={() => openDetailModal(item.id)}
                        accessibilityRole="button"
                        style={({ hovered }: any) => [
                          styles.manageBtn,
                          {
                            backgroundColor: hovered ? Colors.primaryLight : '#F8FAFC',
                            borderColor: hovered ? Colors.primary : Colors.border,
                          },
                        ]}
                      >
                        <Eye size={13} color={Colors.primary} />
                        <Text style={[styles.manageBtnText, { color: Colors.primary }]}>
                          Manage
                        </Text>
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.cardsWrap}>
              {complaints.map((item) => {
                const isEmergency = Boolean(item.is_emergency);
                const readableLocation = formatReadableLocation(item.address, item.location);
                const citizenName =
                  item.citizen?.full_name || item.citizen?.name || 'Anonymous Citizen';
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => openDetailModal(item.id)}
                    accessibilityRole="button"
                    style={[
                      styles.mobCard,
                      {
                        backgroundColor: Colors.card,
                        borderColor: isEmergency ? '#FCA5A5' : Colors.border,
                        borderLeftWidth: isEmergency ? 4 : 1,
                        borderLeftColor: isEmergency ? Colors.error : Colors.border,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.idTagsRow}>
                        <Text style={[styles.cidText, { color: Colors.primary }]}>
                          {item.complaint_number || `#${item.id}`}
                        </Text>
                        {isEmergency && (
                          <Text style={[styles.emgTagText, { color: Colors.error }]}>
                            EMERGENCY
                          </Text>
                        )}
                      </View>
                      <StatusBadge status={item.status} variant="web" />
                    </View>

                    <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                      {item.category} · {citizenName}
                    </Text>
                    <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                      {readableLocation} · {formatWebDate(item.createdAt || item.created_at)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Pagination Footer */}
          {!loading && !error && complaints.length > 0 && (
            <View
              style={[
                styles.paginationBar,
                { borderTopColor: Colors.border },
                isCompact && { flexDirection: 'column', alignItems: 'flex-start' },
              ]}
            >
              <Text style={[styles.paginationInfo, { color: Colors.secondaryText }]}>
                Showing page {page} of {totalPages} ({total} total complaints)
              </Text>
              <View style={styles.paginationBtns}>
                <Pressable
                  onPress={() => setPage(page - 1)}
                  disabled={page <= 1}
                  accessibilityRole="button"
                  style={[
                    styles.pageBtn,
                    { borderColor: Colors.border, opacity: page <= 1 ? 0.45 : 1 },
                  ]}
                >
                  <ChevronLeft size={15} color={Colors.text} />
                  <Text style={[styles.pageBtnText, { color: Colors.text }]}>Prev</Text>
                </Pressable>
                <Pressable
                  onPress={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  accessibilityRole="button"
                  style={[
                    styles.pageBtn,
                    { borderColor: Colors.border, opacity: page >= totalPages ? 0.45 : 1 },
                  ]}
                >
                  <Text style={[styles.pageBtnText, { color: Colors.text }]}>Next</Text>
                  <ChevronRight size={15} color={Colors.text} />
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Administrative Detail & Status Control Modal */}
      <Modal
        visible={detailModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailModalVisible(false)}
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
              <View>
                <Text style={[styles.modalTitle, { color: Colors.text }]}>
                  {activeComplaint
                    ? activeComplaint.complaint_number || `#${activeComplaint.id}`
                    : 'Complaint Control'}
                </Text>
                <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                  Administrative status & citizen communication panel
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {activeComplaint && (
                  <Pressable
                    onPress={() => {
                      setDetailModalVisible(false);
                      router.push({
                        pathname: '/complaint-details',
                        params: { id: activeComplaint.id },
                      });
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: Colors.background, borderColor: Colors.border },
                    ]}
                  >
                    <ExternalLink size={13} color={Colors.primary} />
                    <Text style={[styles.secondaryBtnText, { color: Colors.primary }]}>
                      Full View & Officer Assignment
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => setDetailModalVisible(false)}
                  accessibilityRole="button"
                >
                  <X size={20} color={Colors.secondaryText} />
                </Pressable>
              </View>
            </View>

            {detailLoading ? (
              <View style={{ paddingVertical: 56, alignItems: 'center', gap: 10 }}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                  Fetching full complaint details...
                </Text>
              </View>
            ) : activeComplaint ? (
              <ScrollView style={{ maxHeight: 540 }} contentContainerStyle={{ padding: 20, gap: 16 }}>
                {statusSuccessMessage ? (
                  <View style={styles.successBanner}>
                    <Check size={16} color="#15803D" />
                    <Text style={styles.successBannerText}>{statusSuccessMessage}</Text>
                  </View>
                ) : null}

                {/* Citizen Box */}
                <View
                  style={[
                    styles.innerSection,
                    { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.innerHeading, { color: Colors.secondaryText }]}>
                    CITIZEN DETAILS
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar
                      name={
                        activeComplaint.citizen?.full_name ||
                        activeComplaint.citizen?.name ||
                        'Citizen'
                      }
                      imageUri={activeComplaint.citizen?.profile_image}
                      size={44}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.rowTitle, { color: Colors.text }]}>
                        {activeComplaint.citizen?.full_name ||
                          activeComplaint.citizen?.name ||
                          'Anonymous'}
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Mail size={12} color={Colors.secondaryText} />
                          <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                            {activeComplaint.citizen?.email || 'N/A'}
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Phone size={12} color={Colors.secondaryText} />
                          <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                            {activeComplaint.citizen?.phone || 'N/A'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Complaint Summary */}
                <View style={[styles.innerSection, { borderColor: Colors.border }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.innerHeading, { color: Colors.secondaryText }]}>
                      {activeComplaint.category}
                    </Text>
                    <StatusBadge status={activeComplaint.status} variant="web" />
                  </View>
                  <Text style={[styles.modalIssueTitle, { color: Colors.text }]}>
                    {activeComplaint.title}
                  </Text>
                  <Text style={[styles.modalIssueDesc, { color: Colors.text }]}>
                    {activeComplaint.description}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <MapPin size={14} color={Colors.primary} />
                    <Text style={[styles.rowCellPrimary, { color: Colors.secondaryText }]}>
                      {formatReadableLocation(activeComplaint.address, activeComplaint.location)}
                    </Text>
                  </View>
                  {(activeComplaint.image_url || activeComplaint.imageUri) ? (
                    <Image
                      source={{
                        uri: resolveImageUrl(
                          activeComplaint.image_url || activeComplaint.imageUri
                        ),
                      }}
                      style={[styles.modalPhoto, { borderColor: Colors.border }]}
                      resizeMode="cover"
                    />
                  ) : null}
                </View>

                {/* Status History */}
                {activeComplaint.status_history && activeComplaint.status_history.length > 0 && (
                  <View style={[styles.innerSection, { borderColor: Colors.border }]}>
                    <Text style={[styles.innerHeading, { color: Colors.secondaryText }]}>
                      STATUS HISTORY
                    </Text>
                    <View style={{ gap: 8 }}>
                      {activeComplaint.status_history.map((sh: any, i: number) => (
                        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <Text style={[styles.rowCellPrimary, { color: Colors.text }]}>
                            {getStatusPresentation(sh.status, 'web').label}
                          </Text>
                          <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                            {formatWebDateTime(sh.changed_at)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Admin Status Controls */}
                <View
                  style={[
                    styles.innerSection,
                    { backgroundColor: '#F8FAFF', borderColor: '#BFDBFE' },
                  ]}
                >
                  <Text style={[styles.innerHeading, { color: Colors.primary }]}>
                    UPDATE COMPLAINT STATUS
                  </Text>
                  <View style={styles.filterPills}>
                    {statuses
                      .filter((s) => s !== 'All')
                      .map((st) => {
                        const active = newStatus === st;
                        const label = getStatusPresentation(st, 'web').label;
                        return (
                          <Pressable
                            key={st}
                            onPress={() => setNewStatus(st)}
                            accessibilityRole="button"
                            style={[
                              styles.pillBtn,
                              {
                                backgroundColor: active
                                  ? st === 'REJECTED'
                                    ? '#475569'
                                    : Colors.primary
                                  : Colors.card,
                                borderColor: active
                                  ? st === 'REJECTED'
                                    ? '#475569'
                                    : Colors.primary
                                  : Colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.pillText,
                                { color: active ? '#FFFFFF' : Colors.text },
                              ]}
                            >
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                  </View>

                  <Text style={[styles.rowSub, { color: Colors.secondaryText, marginTop: 4 }]}>
                    Admin Remarks (recorded with status transition)
                  </Text>
                  <TextInput
                    value={adminRemarks}
                    onChangeText={setAdminRemarks}
                    placeholder="Enter official action notes or remarks..."
                    placeholderTextColor={Colors.secondaryText}
                    multiline
                    numberOfLines={3}
                    style={[
                      styles.remarksInput,
                      {
                        backgroundColor: Colors.card,
                        borderColor: Colors.border,
                        color: Colors.text,
                      },
                    ]}
                  />

                  <Pressable
                    onPress={onApplyStatusClick}
                    disabled={updatingStatus}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.primaryBtn,
                      {
                        backgroundColor: hovered ? Colors.primaryDark : Colors.primary,
                        alignSelf: 'flex-start',
                        opacity: updatingStatus ? 0.65 : 1,
                      },
                    ]}
                  >
                    {updatingStatus ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Check size={14} color="#FFFFFF" />
                        <Text style={styles.primaryBtnText}>Apply Status Update</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmRejectVisible}
        title="Reject Complaint?"
        message="Are you sure you want to mark this complaint as Rejected? This status change will notify the citizen."
        confirmText="Reject Complaint"
        cancelText="Cancel"
        isDestructive
        onConfirm={async () => {
          setConfirmRejectVisible(false);
          await handleUpdateStatus();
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
  toolbarCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchRowStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 13,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 13.5,
    height: '100%',
  },
  toolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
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
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  filtersPanel: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 14,
  },
  filterGroup: { gap: 8 },
  filterLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  filterPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  pillBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
  },
  twoFilterCols: {
    flexDirection: 'row',
    gap: 16,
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
    paddingHorizontal: 18,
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
  centerState: {
    paddingVertical: 52,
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
  },
  stateBody: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
    textAlign: 'center',
    maxWidth: 420,
  },
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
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
    paddingHorizontal: 18,
    paddingVertical: 13,
    gap: 12,
  },
  colIdTitle: { flex: 2.0, minWidth: 180 },
  colCitizen: { flex: 1.5, minWidth: 150 },
  colLocation: { flex: 1.4, minWidth: 140 },
  colStatus: { flex: 1.0, minWidth: 115 },
  colDate: { flex: 0.85, minWidth: 95 },
  colActions: { width: 92 },
  idTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cidText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  emgTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  emgTagText: {
    fontFamily: Typography.bold,
    fontSize: 10,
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
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    borderWidth: 1,
  },
  manageBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
  },
  cardsWrap: {
    padding: 12,
    gap: 10,
  },
  mobCard: {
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
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderTopWidth: 1,
  },
  paginationInfo: {
    fontFamily: Typography.regular,
    fontSize: 13,
  },
  paginationBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  pageBtnText: {
    fontFamily: Typography.medium,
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
    maxWidth: 700,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: Typography.bold,
    fontSize: 16,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 9,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  successBannerText: {
    fontFamily: Typography.medium,
    fontSize: 13,
    color: '#15803D',
  },
  innerSection: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  innerHeading: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  modalIssueTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
  },
  modalIssueDesc: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  modalPhoto: {
    width: '100%',
    height: 220,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 4,
  },
  remarksInput: {
    borderWidth: 1,
    borderRadius: 9,
    padding: 10,
    minHeight: 76,
    fontFamily: Typography.regular,
    fontSize: 13.5,
    textAlignVertical: 'top',
  },
});
