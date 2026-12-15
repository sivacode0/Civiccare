import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  RefreshControl,
  Image,
  Modal,
  Platform,
  useWindowDimensions 
} from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useAdminAlerts } from '../../context/AdminAlertContext';
import { adminService, AdminComplaintSummary } from '../../services/adminService';
import { useRouter } from 'expo-router';
import AdminLayout from '../../components/AdminLayout';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';
import { resolveImageUrl } from '../../utils/image';
import { formatReadableLocation, getStatusPresentation } from '../../utils/complaintPresentation';
import { Radius, Shadows, Typography } from '../../constants/theme';
import WebAdminShell from '../../components/web/admin/WebAdminShell';
import WebAdminComplaintsView from '../../components/web/admin/WebAdminComplaintsView';
import { 
  Search, 
  Filter, 
  RefreshCw, 
  AlertTriangle, 
  Siren, 
  ChevronLeft, 
  ChevronRight,
  X,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Eye,
  Check,
  RotateCcw,
  MessageSquare,
  ShieldAlert
} from 'lucide-react-native';

const CATEGORIES = ['All', 'Road Damage', 'Garbage / Waste', 'Street Light', 'Water Supply', 'Drainage', 'Sewage', 'Public Transport', 'Traffic', 'Electricity', 'Public Safety'];
const STATUSES = ['All', 'SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'];
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Critical'];

export default function AdminComplaints() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const router = useRouter();
  const { incidents, unacknowledgedIncidents } = useAdminAlerts();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  // States
  const [complaints, setComplaints] = useState<AdminComplaintSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [isEmergencyOnly, setIsEmergencyOnly] = useState(false);
  const [isCriticalOnly, setIsCriticalOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Detail Modal States
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [activeComplaint, setActiveComplaint] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusSuccessMessage, setStatusSuccessMessage] = useState('');

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const fetchComplaints = async (pageNumber = page, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const filters: any = {
        page: pageNumber,
        limit,
      };
      if (searchQuery.trim()) filters.search = searchQuery.trim();
      if (selectedCategory !== 'All') filters.category = selectedCategory;
      if (selectedStatus !== 'All') filters.status = selectedStatus;
      if (selectedPriority !== 'All') filters.priority = selectedPriority;
      if (isEmergencyOnly) filters.is_emergency = true;
      if (isCriticalOnly) filters.is_critical = true;

      const res = await adminService.getComplaints(filters);
      if (res && res.complaints) {
        setComplaints(res.complaints);
        setTotal(res.total || res.complaints.length);
        setPage(res.page || pageNumber);
        setTotalPages(res.total_pages || 1);
      } else if (Array.isArray(res)) {
        setComplaints(res);
        setTotal(res.length);
        setPage(1);
        setTotalPages(1);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load complaints.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchComplaints(page);
  }, [page, searchQuery, selectedCategory, selectedStatus, selectedPriority, isEmergencyOnly, isCriticalOnly]);

  // Keep admin complaints list synchronized automatically when emergency alerts update
  useEffect(() => {
    if (incidents.length > 0) {
      fetchComplaints(page, true);
    }
  }, [incidents.length, unacknowledgedIncidents.length]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplaints(page, true);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedStatus('All');
    setSelectedPriority('All');
    setIsEmergencyOnly(false);
    setIsCriticalOnly(false);
    setPage(1);
  };

  const openDetailModal = async (complaintId: string) => {
    setDetailModalVisible(true);
    setDetailLoading(true);
    setStatusSuccessMessage('');
    setAdminRemarks('');
    try {
      const data = await adminService.getComplaint(complaintId);
      setActiveComplaint(data);
      setNewStatus(data.status);
    } catch (err: any) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!activeComplaint) return;
    setUpdatingStatus(true);
    setStatusSuccessMessage('');
    try {
      await adminService.updateComplaintStatus(activeComplaint.id, newStatus, adminRemarks);
      setStatusSuccessMessage(`Status updated to ${newStatus} successfully.`);
      setAdminRemarks('');
      const updated = await adminService.getComplaint(activeComplaint.id);
      setActiveComplaint(updated);
      fetchComplaints(page, true);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to update complaint status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return Colors.success;
      case 'IN_PROGRESS':
        return Colors.primaryLight;
      case 'ASSIGNED':
      case 'UNDER_REVIEW':
        return Colors.warning;
      case 'REJECTED':
        return Colors.error;
      case 'SUBMITTED':
      default:
        return Colors.secondaryText;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical':
      case 'High':
        return Colors.error;
      case 'Medium':
        return Colors.warning;
      case 'Low':
      default:
        return Colors.success;
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'N/A';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return isoString;
    }
  };

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminComplaintsView
          complaints={complaints}
          total={total}
          page={page}
          totalPages={totalPages}
          setPage={setPage}
          loading={loading}
          error={error}
          searchInput={searchInput}
          setSearchInput={setSearchInput}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          selectedPriority={selectedPriority}
          setSelectedPriority={setSelectedPriority}
          isEmergencyOnly={isEmergencyOnly}
          setIsEmergencyOnly={setIsEmergencyOnly}
          isCriticalOnly={isCriticalOnly}
          setIsCriticalOnly={setIsCriticalOnly}
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          handleResetFilters={handleResetFilters}
          onRefresh={onRefresh}
          openDetailModal={openDetailModal}
          detailModalVisible={detailModalVisible}
          setDetailModalVisible={setDetailModalVisible}
          activeComplaint={activeComplaint}
          detailLoading={detailLoading}
          newStatus={newStatus}
          setNewStatus={setNewStatus}
          adminRemarks={adminRemarks}
          setAdminRemarks={setAdminRemarks}
          updatingStatus={updatingStatus}
          statusSuccessMessage={statusSuccessMessage}
          handleUpdateStatus={handleUpdateStatus}
          categories={CATEGORIES}
          statuses={STATUSES}
          priorities={PRIORITIES}
          Colors={Colors}
          router={router}
        />
      </WebAdminShell>
    );
  }

  return (
    <AdminLayout>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        {/* Header */}
        <View style={[styles.headerRow, !isDesktop && styles.mobHeaderRow]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, !isDesktop && styles.mobTitle]}>
              {isDesktop ? 'COMPLAINTS MANAGEMENT' : 'Complaints Management'}
            </Text>
            <Text style={[styles.subtitle, !isDesktop && styles.mobSubtitle]}>
              Review, filter, and manage municipal complaint tickets.
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={[styles.refreshBtn, !isDesktop && styles.mobRefreshBtn]} onPress={() => fetchComplaints(page)}>
              <RefreshCw size={16} color={Colors.text} />
              <Text style={[styles.refreshBtnText, !isDesktop && { fontFamily: Typography.semiBold }]}>Refresh</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search and Filters Bar */}
        <View style={[styles.controlBox, !isDesktop && Shadows.card]}>
          <View style={[styles.searchBarRow, !isDesktop && styles.mobSearchBarRow]}>
            <View style={[styles.searchContainer, !isDesktop && styles.mobSearchContainer]}>
              <Search size={18} color={Colors.secondaryText} style={styles.searchIcon} />
              <TextInput
                placeholder={isDesktop ? 'Search report #, title, location, or citizen name/email/phone...' : 'Search ID, title, location, citizen...'}
                placeholderTextColor={Colors.secondaryText}
                value={searchInput}
                onChangeText={setSearchInput}
                style={[styles.searchInput, !isDesktop && { fontFamily: Typography.regular }]}
                autoCorrect={false}
              />
              {searchInput ? (
                <TouchableOpacity onPress={() => setSearchInput('')} style={styles.clearSearchBtn}>
                  <X size={16} color={Colors.secondaryText} />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={!isDesktop ? styles.mobFilterActionsRow : { flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity 
                style={[styles.filterToggleBtn, showFilters && styles.filterToggleBtnActive, !isDesktop && styles.mobFilterToggleBtn]}
                onPress={() => setShowFilters(!showFilters)}
              >
                <Filter size={17} color={showFilters ? '#ffffff' : Colors.text} />
                <Text style={[styles.filterToggleText, !isDesktop && { fontFamily: Typography.semiBold }, showFilters && { color: '#ffffff' }]}>Filters</Text>
              </TouchableOpacity>

              {(selectedCategory !== 'All' || selectedStatus !== 'All' || selectedPriority !== 'All' || isEmergencyOnly || isCriticalOnly || Boolean(searchQuery)) ? (
                <TouchableOpacity style={[styles.resetBtn, !isDesktop && styles.mobResetBtn]} onPress={handleResetFilters}>
                  <RotateCcw size={15} color={Colors.error} />
                  <Text style={[styles.resetBtnText, !isDesktop && { fontFamily: Typography.semiBold }]}>Reset</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {showFilters && (
            <View style={styles.expandedFilters}>
              {/* Emergency & Critical Toggles */}
              <View style={styles.toggleRow}>
                <TouchableOpacity 
                  style={[styles.toggleChip, isEmergencyOnly && styles.toggleChipEmergency]} 
                  onPress={() => { setIsEmergencyOnly(!isEmergencyOnly); setPage(1); }}
                >
                  <Siren size={14} color={isEmergencyOnly ? '#FFF' : Colors.error} />
                  <Text style={[styles.toggleChipText, isEmergencyOnly && { color: '#FFF' }]}>Emergency Only</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.toggleChip, isCriticalOnly && styles.toggleChipCritical]} 
                  onPress={() => { setIsCriticalOnly(!isCriticalOnly); setPage(1); }}
                >
                  <AlertTriangle size={14} color={isCriticalOnly ? '#FFF' : Colors.error} />
                  <Text style={[styles.toggleChipText, isCriticalOnly && { color: '#FFF' }]}>Critical Only</Text>
                </TouchableOpacity>
              </View>

              {/* Status Filters */}
              <Text style={styles.filterLabel}>Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {STATUSES.map(st => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.chip, selectedStatus === st && styles.chipActive]}
                    onPress={() => { setSelectedStatus(st); setPage(1); }}
                  >
                    <Text style={[styles.chipText, selectedStatus === st && styles.chipTextActive]}>
                      {st.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Priority Filters */}
              <Text style={styles.filterLabel}>Priority</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {PRIORITIES.map(pr => (
                  <TouchableOpacity
                    key={pr}
                    style={[styles.chip, selectedPriority === pr && styles.chipActive]}
                    onPress={() => { setSelectedPriority(pr); setPage(1); }}
                  >
                    <Text style={[styles.chipText, selectedPriority === pr && styles.chipTextActive]}>{pr}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Category Filters */}
              <Text style={styles.filterLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selectedCategory === cat && styles.chipActive]}
                    onPress={() => { setSelectedCategory(cat); setPage(1); }}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Content Area */}
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading complaints database...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <AlertTriangle size={36} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => fetchComplaints(page)}>
              <Text style={styles.retryBtnText}>Retry Load</Text>
            </TouchableOpacity>
          </View>
        ) : complaints.length === 0 ? (
          <View style={styles.centerBox}>
            <MessageSquare size={40} color={Colors.secondaryText} />
            <Text style={styles.emptyTitle}>No Complaints Found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search terms or filter selections.</Text>
          </View>
        ) : isDesktop ? (
          /* Desktop Table View */
          <View style={styles.tableContainer}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.th, { flex: 1.2 }]}>REPORT #</Text>
              <Text style={[styles.th, { flex: 2 }]}>CITIZEN</Text>
              <Text style={[styles.th, { flex: 2.2 }]}>TITLE & CATEGORY</Text>
              <Text style={[styles.th, { flex: 1.8 }]}>LOCATION</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>PRIORITY</Text>
              <Text style={[styles.th, { flex: 1.4 }]}>STATUS</Text>
              <Text style={[styles.th, { flex: 1.2 }]}>SUBMITTED</Text>
              <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>ACTION</Text>
            </View>

            {complaints.map((item, idx) => (
              <View key={item.id} style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}>
                {/* Report Number */}
                <View style={{ flex: 1.2 }}>
                  <Text style={styles.reportNum}>{item.complaint_number || `#${item.id}`}</Text>
                  {item.is_emergency && (
                    <View style={styles.emergencyTag}>
                      <Siren size={10} color="#FFF" />
                      <Text style={styles.emergencyTagText}>EMERGENCY</Text>
                    </View>
                  )}
                  {item.is_critical && !item.is_emergency && (
                    <View style={styles.criticalTag}>
                      <AlertTriangle size={10} color="#FFF" />
                      <Text style={styles.criticalTagText}>CRITICAL</Text>
                    </View>
                  )}
                </View>

                {/* Citizen Info */}
                <View style={{ flex: 2, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Avatar
                    name={item.citizen?.full_name || item.citizen?.name || 'Citizen'}
                    imageUri={item.citizen?.profile_image}
                    size={36}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.citizenName} numberOfLines={1}>
                      {item.citizen?.full_name || item.citizen?.name || 'Anonymous Citizen'}
                    </Text>
                    <Text style={styles.citizenContact} numberOfLines={1}>
                      {item.citizen?.email || item.citizen?.phone || 'No contact info'}
                    </Text>
                  </View>
                </View>

                {/* Title & Category */}
                <View style={{ flex: 2.2, paddingRight: 8 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.itemCategory}>{item.category}</Text>
                </View>

                {/* Location */}
                <View style={{ flex: 1.8, paddingRight: 8 }}>
                  <Text style={styles.itemAddress} numberOfLines={1}>{item.address || item.location || 'Municipal Area'}</Text>
                </View>

                {/* Priority */}
                <View style={{ flex: 1.2 }}>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) + '20', borderColor: getPriorityColor(item.priority) }]}>
                    <Text style={[styles.priorityText, { color: getPriorityColor(item.priority) }]}>{item.priority}</Text>
                  </View>
                </View>

                {/* Status */}
                <View style={{ flex: 1.4 }}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20', borderColor: getStatusColor(item.status) }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status.replace('_', ' ')}</Text>
                  </View>
                </View>

                {/* Date */}
                <View style={{ flex: 1.2 }}>
                  <Text style={styles.dateText}>{formatDate(item.createdAt || item.created_at)}</Text>
                </View>

                {/* Action */}
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <TouchableOpacity style={styles.viewBtn} onPress={() => openDetailModal(item.id)}>
                    <Eye size={14} color="#FFF" />
                    <Text style={styles.viewBtnText}>View</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : (
          /* Mobile Card View */
          <View style={styles.cardsContainer}>
            {complaints.map(item => {
              const isEmergency = Boolean(item.is_emergency);
              const isCritical = Boolean(item.is_critical) && !isEmergency;
              const readableLocation = formatReadableLocation(item.address, item.location);
              const dateLabel = formatDate(item.createdAt || item.created_at);

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.mobCard, isEmergency && styles.mobCardEmergency]}
                  activeOpacity={0.85}
                  onPress={() => openDetailModal(item.id)}
                >
                  {isEmergency ? (
                    <View style={styles.mobEmergencyStrip}>
                      <Siren size={13} color="#FFFFFF" />
                      <Text style={styles.mobEmergencyStripText}>EMERGENCY REPORT</Text>
                    </View>
                  ) : isCritical ? (
                    <View style={styles.mobCriticalStrip}>
                      <AlertTriangle size={13} color={Colors.error} />
                      <Text style={styles.mobCriticalStripText}>CRITICAL PRIORITY</Text>
                    </View>
                  ) : null}

                  <View style={styles.mobCardInner}>
                    {/* Top Row: ID + Status + Priority */}
                    <View style={styles.mobCardHeader}>
                      <Text style={styles.mobReportNum}>{item.complaint_number || `#${item.id}`}</Text>
                      <View style={styles.mobBadgesRow}>
                        <View
                          style={[
                            styles.priorityBadge,
                            {
                              backgroundColor: getPriorityColor(item.priority) + '18',
                              borderColor: getPriorityColor(item.priority) + '50',
                            },
                          ]}
                        >
                          <Text style={[styles.priorityText, { color: getPriorityColor(item.priority) }]}>
                            {item.priority}
                          </Text>
                        </View>
                        <StatusBadge status={item.status} />
                      </View>
                    </View>

                    {/* Title & Category */}
                    <Text style={styles.mobCardTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View style={styles.mobCategoryChip}>
                      <Text style={styles.mobCategoryText}>{item.category || 'General'}</Text>
                    </View>

                    {/* Citizen Summary Row */}
                    <View style={styles.mobCitizenRow}>
                      <Avatar
                        name={item.citizen?.full_name || item.citizen?.name || 'Citizen'}
                        imageUri={item.citizen?.profile_image}
                        size={34}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.mobCitizenName} numberOfLines={1}>
                          {item.citizen?.full_name || item.citizen?.name || 'Anonymous Citizen'}
                        </Text>
                        <Text style={styles.mobCitizenContact} numberOfLines={1}>
                          {item.citizen?.email || item.citizen?.phone || 'No contact info'}
                        </Text>
                      </View>
                    </View>

                    {/* Location & Date Footer */}
                    <View style={styles.mobMetaFooter}>
                      <View style={styles.mobLocationWrap}>
                        <MapPin size={13} color={Colors.secondaryText} />
                        <Text style={styles.mobAddressText} numberOfLines={1}>
                          {readableLocation}
                        </Text>
                      </View>
                      <View style={styles.mobDateWrap}>
                        <Calendar size={12} color={Colors.secondaryText} />
                        <Text style={styles.mobDateText}>{dateLabel}</Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.mobCardActionBtn, isEmergency && { backgroundColor: Colors.error }]}
                      onPress={() => openDetailModal(item.id)}
                      activeOpacity={0.8}
                    >
                      <Eye size={16} color="#FFFFFF" />
                      <Text style={styles.mobCardActionText}>View & Update Status</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Pagination Controls */}
        {!loading && !error && complaints.length > 0 && (
          <View style={styles.paginationRow}>
            <Text style={styles.paginationInfo}>
              Showing page {page} of {totalPages} ({total} total complaints)
            </Text>
            <View style={styles.paginationButtons}>
              <TouchableOpacity
                style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                disabled={page <= 1}
                onPress={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} color={page <= 1 ? Colors.secondaryText : Colors.text} />
                <Text style={[styles.pageBtnText, page <= 1 && { color: Colors.secondaryText }]}>Prev</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                disabled={page >= totalPages}
                onPress={() => setPage(page + 1)}
              >
                <Text style={[styles.pageBtnText, page >= totalPages && { color: Colors.secondaryText }]}>Next</Text>
                <ChevronRight size={16} color={page >= totalPages ? Colors.secondaryText : Colors.text} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Complaint Detail & Status Control Modal */}
      <Modal visible={detailModalVisible} animationType="slide" transparent={true} onRequestClose={() => setDetailModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDesktop && { maxWidth: 700 }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {activeComplaint ? activeComplaint.complaint_number || `#${activeComplaint.id}` : 'Complaint Detail'}
                </Text>
                <Text style={styles.modalSubtitle}>Administrative Control Panel</Text>
              </View>
              <TouchableOpacity style={styles.closeModalBtn} onPress={() => setDetailModalVisible(false)}>
                <X size={20} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {detailLoading ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={{ marginTop: 12, color: Colors.secondaryText }}>Fetching report detail...</Text>
              </View>
            ) : activeComplaint ? (
              <ScrollView contentContainerStyle={styles.modalScroll}>
                {statusSuccessMessage ? (
                  <View style={styles.successBox}>
                    <Check size={16} color={Colors.success} />
                    <Text style={styles.successText}>{statusSuccessMessage}</Text>
                  </View>
                ) : null}

                {/* Citizen Profile Card */}
                <View style={styles.modalSectionCard}>
                  <Text style={styles.sectionHeading}>CITIZEN INFORMATION</Text>
                  <View style={styles.citizenProfileRow}>
                    <Avatar
                      name={activeComplaint.citizen?.full_name || activeComplaint.citizen?.name || 'Citizen'}
                      imageUri={activeComplaint.citizen?.profile_image}
                      size={50}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.citizenDetailName}>
                        {activeComplaint.citizen?.full_name || activeComplaint.citizen?.name || 'Anonymous'}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        <Mail size={12} color={Colors.secondaryText} />
                        <Text style={styles.citizenDetailSub}>{activeComplaint.citizen?.email || 'N/A'}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Phone size={12} color={Colors.secondaryText} />
                        <Text style={styles.citizenDetailSub}>{activeComplaint.citizen?.phone || 'N/A'}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Complaint Info */}
                <View style={styles.modalSectionCard}>
                  <View style={styles.modalHeaderRow}>
                    <Text style={styles.sectionHeading}>COMPLAINT DETAILS</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(activeComplaint.priority) + '20', borderColor: getPriorityColor(activeComplaint.priority) }]}>
                        <Text style={[styles.priorityText, { color: getPriorityColor(activeComplaint.priority) }]}>{activeComplaint.priority}</Text>
                      </View>
                      <StatusBadge status={activeComplaint.status} />
                    </View>
                  </View>

                  <Text style={styles.modalComplaintTitle}>{activeComplaint.title}</Text>
                  <Text style={styles.modalCategoryBadge}>{activeComplaint.category}</Text>
                  <Text style={styles.modalDescription}>{activeComplaint.description}</Text>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                    <MapPin size={14} color={Colors.primary} />
                    <Text style={styles.modalLocationText}>{formatReadableLocation(activeComplaint.address, activeComplaint.location)}</Text>
                  </View>

                  {/* Uploaded Image */}
                  {(activeComplaint.image_url || activeComplaint.imageUri) ? (
                    <View style={styles.imageBox}>
                      <Image
                        source={{ uri: resolveImageUrl(activeComplaint.image_url || activeComplaint.imageUri) }}
                        style={styles.complaintImage}
                        resizeMode="cover"
                      />
                    </View>
                  ) : null}
                </View>

                {/* Status Updates History */}
                {activeComplaint.status_history && activeComplaint.status_history.length > 0 && (
                  <View style={styles.modalSectionCard}>
                    <Text style={styles.sectionHeading}>STATUS HISTORY</Text>
                    {activeComplaint.status_history.map((sh: any, i: number) => (
                      <View key={i} style={styles.historyRow}>
                        <View style={[styles.historyDot, { backgroundColor: getStatusColor(sh.status) }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.historyStatus}>{sh.status.replace('_', ' ')}</Text>
                          <Text style={styles.historyTime}>{formatDate(sh.changed_at)}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Admin Status Management Panel */}
                <View style={[styles.modalSectionCard, { borderColor: Colors.primary }]}>
                  <Text style={[styles.sectionHeading, { color: Colors.primary }]}>ADMIN STATUS CONTROL</Text>
                  <Text style={styles.controlSubLabel}>Select new complaint status:</Text>

                  <View style={styles.statusChipsContainer}>
                    {STATUSES.filter(s => s !== 'All').map(st => {
                      const statusMeta = getStatusPresentation(st);
                      return (
                        <TouchableOpacity
                          key={st}
                          style={[styles.statusSelectChip, !isDesktop && styles.mobStatusSelectChip, newStatus === st && styles.statusSelectChipActive]}
                          onPress={() => setNewStatus(st)}
                        >
                          <Text style={[styles.statusSelectChipText, !isDesktop && { fontFamily: Typography.semiBold, fontSize: 12 }, newStatus === st && { color: '#FFF' }]}>
                            {statusMeta.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={styles.controlSubLabel}>Admin Remarks (Sent to citizen via notification):</Text>
                  <TextInput
                    style={styles.remarksInput}
                    placeholder="Enter official action notes or remarks..."
                    placeholderTextColor={Colors.secondaryText}
                    multiline
                    numberOfLines={3}
                    value={adminRemarks}
                    onChangeText={setAdminRemarks}
                  />

                  <TouchableOpacity 
                    style={[styles.saveStatusBtn, updatingStatus && { opacity: 0.6 }]} 
                    onPress={handleUpdateStatus}
                    disabled={updatingStatus}
                  >
                    {updatingStatus ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <>
                        <Check size={16} color="#FFF" />
                        <Text style={styles.saveStatusBtnText}>APPLY STATUS & REMARKS</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </AdminLayout>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.secondaryText,
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  refreshBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  controlBox: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 20,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryCard,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  clearSearchBtn: {
    padding: 4,
  },
  filterToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 8,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterToggleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.error,
  },
  expandedFilters: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  toggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleChipEmergency: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  toggleChipCritical: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  toggleChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  chipScroll: {
    gap: 6,
    paddingBottom: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.secondaryText,
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.error,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.error,
  },
  retryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.secondaryText,
    marginTop: 4,
  },
  /* Table View Styles */
  tableContainer: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.secondaryCard,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  th: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.secondaryText,
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tableRowAlt: {
    backgroundColor: Colors.secondaryCard + '40',
  },
  reportNum: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  emergencyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.error,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 3,
  },
  emergencyTagText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFF',
  },
  criticalTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D97706',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 3,
  },
  criticalTagText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFF',
  },
  citizenName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  citizenContact: {
    fontSize: 11,
    color: Colors.secondaryText,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  itemCategory: {
    fontSize: 11,
    color: Colors.secondaryText,
  },
  itemAddress: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dateText: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  viewBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFF',
  },

  /* Card View Styles */
  cardsContainer: {
    gap: 12,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardReportNum: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.text,
  },
  cardCitizenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  cardCategory: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 2,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 14,
  },
  cardAddress: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 8,
  },
  cardActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.5,
  },

  /* Pagination Styles */
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  paginationInfo: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  paginationButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.secondaryCard,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 11,
    color: Colors.secondaryText,
  },
  closeModalBtn: {
    padding: 6,
  },
  modalScroll: {
    padding: 16,
    gap: 14,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: Colors.success + '20',
    borderWidth: 1,
    borderColor: Colors.success,
  },
  successText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.success,
  },
  modalSectionCard: {
    backgroundColor: Colors.secondaryCard,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.secondaryText,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  citizenProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  citizenDetailName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  citizenDetailSub: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalComplaintTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  modalCategoryBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 18,
  },
  modalLocationText: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  imageBox: {
    marginTop: 12,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    height: 180,
  },
  complaintImage: {
    width: '100%',
    height: '100%',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  historyStatus: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  historyTime: {
    fontSize: 10,
    color: Colors.secondaryText,
  },
  controlSubLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
    marginBottom: 6,
  },
  statusChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  statusSelectChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusSelectChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusSelectChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  remarksInput: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  saveStatusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
  },
  saveStatusBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: 0.5,
  },
  /* Mobile Enhancements */
  mobHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  mobTitle: {
    fontFamily: Typography.bold,
    fontSize: 21,
    letterSpacing: -0.3,
  },
  mobSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 13,
    marginTop: 2,
  },
  mobRefreshBtn: {
    minHeight: 40,
    borderRadius: Radius.md,
    ...Shadows.subtle,
  },
  mobSearchBarRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
  },
  mobSearchContainer: {
    flex: undefined,
    width: '100%',
    height: 44,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
  },
  mobFilterActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobFilterToggleBtn: {
    flex: 1,
    justifyContent: 'center',
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
  },
  mobResetBtn: {
    height: 42,
    borderRadius: Radius.md,
  },
  mobCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.card,
  },
  mobCardEmergency: {
    borderColor: Colors.error,
  },
  mobEmergencyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.error,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  mobEmergencyStripText: {
    fontFamily: Typography.bold,
    fontSize: 11,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  mobCriticalStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(198, 40, 40, 0.08)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(198, 40, 40, 0.20)',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  mobCriticalStripText: {
    fontFamily: Typography.bold,
    fontSize: 11,
    color: Colors.error,
    letterSpacing: 0.3,
  },
  mobCardInner: {
    padding: 14,
    gap: 10,
  },
  mobCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  mobReportNum: {
    fontFamily: Typography.bold,
    fontSize: 13,
    color: Colors.text,
  },
  mobBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  mobCardTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.text,
    lineHeight: 21,
  },
  mobCategoryChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(29, 78, 216, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  mobCategoryText: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    color: Colors.primary,
  },
  mobCitizenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: 10,
  },
  mobCitizenName: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: Colors.text,
  },
  mobCitizenContact: {
    fontFamily: Typography.regular,
    fontSize: 11,
    color: Colors.secondaryText,
    marginTop: 1,
  },
  mobMetaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  mobLocationWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  mobAddressText: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: Colors.secondaryText,
    flex: 1,
  },
  mobDateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobDateText: {
    fontFamily: Typography.medium,
    fontSize: 11,
    color: Colors.secondaryText,
  },
  mobCardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    minHeight: 44,
    borderRadius: Radius.md,
    marginTop: 2,
  },
  mobCardActionText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  mobStatusSelectChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 38,
    borderRadius: Radius.md,
    justifyContent: 'center',
  },
});
