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
  Platform,
  useWindowDimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { 
  ArrowLeft, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  ShieldAlert, 
  User as UserIcon, 
  Mail, 
  Phone, 
  FileText, 
  Eye,
  RefreshCw,
  X
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { adminService, AdminUser } from '../../services/adminService';
import Avatar from '../../components/Avatar';
import AdminLayout from '../../components/AdminLayout';
import { Radius, Shadows, Typography } from '../../constants/theme';
import WebAdminShell from '../../components/web/admin/WebAdminShell';
import { WebAdminCitizensView } from '../../components/web/admin/WebAdminPeopleViews';

export default function AdminCitizensDirectory() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  // States
  const [citizens, setCitizens] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  
  // Search & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Search debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput);
    }, 400);

    return () => clearTimeout(handler);
  }, [searchInput]);

  const fetchCitizens = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await adminService.getCitizens({
        page,
        limit,
        search: searchQuery.trim() || undefined
      });
      setCitizens(data.citizens || []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 1);
    } catch (err: any) {
      console.error('Fetch citizens error:', err);
      setError(err?.response?.data?.detail || 'Failed to load citizens directory.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCitizens();
  }, [page, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCitizens(true);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'N/A';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'N/A';
    }
  };

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminCitizensView
          citizens={citizens}
          loading={loading}
          error={error}
          searchInput={searchInput}
          setSearchInput={setSearchInput}
          page={page}
          setPage={setPage}
          total={total}
          totalPages={totalPages}
          onRefresh={onRefresh}
          Colors={Colors}
          router={router}
        />
      </WebAdminShell>
    );
  }

  return (
    <AdminLayout title="CITIZENS DIRECTORY">
      <View style={styles.container}>
        {/* Top Command Bar */}
        <View style={[styles.topBar, !isDesktop && styles.mobTopBar]}>
          <View style={styles.titleSection}>
            <TouchableOpacity 
              onPress={() => router.push('/admin/dashboard')} 
              style={[styles.backBtn, !isDesktop && styles.mobBackBtn]}
              activeOpacity={0.7}
            >
              <ArrowLeft size={20} color={Colors.text} />
            </TouchableOpacity>
            <View>
              <Text style={[styles.pageTitle, !isDesktop && styles.mobPageTitle]}>
                {isDesktop ? 'CITIZENS DIRECTORY' : 'Citizens Directory'}
              </Text>
              <Text style={[styles.pageSubtitle, !isDesktop && styles.mobPageSubtitle]}>
                Manage and review registered civic citizens
              </Text>
            </View>
          </View>

          <TouchableOpacity 
            onPress={() => fetchCitizens(true)} 
            style={[styles.refreshBtn, !isDesktop && styles.mobRefreshBtn]}
            activeOpacity={0.7}
          >
            <RefreshCw size={16} color={Colors.text} style={{ marginRight: 6 }} />
            <Text style={[styles.refreshBtnText, !isDesktop && { fontFamily: Typography.semiBold }]}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={[styles.searchSection, !isDesktop && styles.mobSearchSection]}>
          <View style={[styles.searchBox, !isDesktop && styles.mobSearchBox]}>
            <Search size={18} color={Colors.secondaryText} style={styles.searchIcon} />
            <TextInput
              placeholder="Search citizens by Name, Email, or Phone..."
              placeholderTextColor={Colors.secondaryText}
              value={searchInput}
              onChangeText={setSearchInput}
              style={[styles.searchInput, !isDesktop && { fontFamily: Typography.regular }]}
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchInput.length > 0 && (
              <TouchableOpacity 
                onPress={() => setSearchInput('')}
                style={styles.clearBtn}
              >
                <X size={16} color={Colors.secondaryText} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Main Content Area */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Colors.primaryLight} />
            <Text style={styles.loadingText}>Loading directory...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <ShieldAlert size={48} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => fetchCitizens()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryLight} />
            }
          >
            <View style={styles.metaRow}>
              <Text style={styles.totalCountText}>
                Showing {citizens.length} of {total} registered citizens
              </Text>
            </View>

            {citizens.length === 0 ? (
              <View style={styles.emptyContainer}>
                <UserIcon size={48} color={Colors.secondaryText} />
                <Text style={styles.emptyTitle}>No Citizens Found</Text>
                <Text style={styles.emptyText}>
                  {searchQuery ? `No citizens match "${searchQuery}".` : 'There are no registered citizens in the system.'}
                </Text>
              </View>
            ) : isDesktop ? (
              /* Desktop Table View */
              <View style={styles.tableCard}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 1 }]}>PHOTO</Text>
                  <Text style={[styles.th, { flex: 2 }]}>NAME</Text>
                  <Text style={[styles.th, { flex: 2 }]}>PHONE</Text>
                  <Text style={[styles.th, { flex: 2.5 }]}>EMAIL</Text>
                  <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>REPORTS</Text>
                  <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>STATUS</Text>
                  <Text style={[styles.th, { flex: 1.5, textAlign: 'right' }]}>ACTION</Text>
                </View>

                {citizens.map((citizen) => (
                  <TouchableOpacity
                    key={citizen.id}
                    style={styles.tableRow}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/admin/citizens/${citizen.id}`)}
                  >
                    {/* PHOTO */}
                    <View style={[styles.td, { flex: 1 }]}>
                      <Avatar 
                        name={citizen.name || (citizen as any).full_name} 
                        imageUri={citizen.profileImage || (citizen as any).profile_image} 
                        size={40} 
                      />
                    </View>

                    {/* NAME */}
                    <View style={[styles.td, { flex: 2 }]}>
                      <Text style={styles.userName}>{citizen.name || (citizen as any).full_name}</Text>
                      <Text style={styles.userJoined}>Joined {formatDate(citizen.createdAt || (citizen as any).created_at)}</Text>
                    </View>

                    {/* PHONE */}
                    <View style={[styles.td, { flex: 2 }]}>
                      <View style={styles.infoRow}>
                        <Phone size={13} color={Colors.secondaryText} />
                        <Text style={styles.infoText}>{citizen.phone || 'N/A'}</Text>
                      </View>
                    </View>

                    {/* EMAIL */}
                    <View style={[styles.td, { flex: 2.5 }]}>
                      <View style={styles.infoRow}>
                        <Mail size={13} color={Colors.secondaryText} />
                        <Text style={styles.infoText} numberOfLines={1}>{citizen.email}</Text>
                      </View>
                    </View>

                    {/* REPORTS */}
                    <View style={[styles.td, { flex: 1, alignItems: 'center' }]}>
                      <View style={styles.badgeReport}>
                        <FileText size={12} color={Colors.primaryLight} style={{ marginRight: 4 }} />
                        <Text style={styles.badgeReportText}>
                          {citizen.complaintCount ?? (citizen as any).total_reports ?? 0}
                        </Text>
                      </View>
                    </View>

                    {/* STATUS */}
                    <View style={[styles.td, { flex: 1, alignItems: 'center' }]}>
                      <View style={[
                        styles.statusChip, 
                        (citizen.isActive ?? (citizen as any).is_active) ? styles.statusActive : styles.statusInactive
                      ]}>
                        <Text style={[
                          styles.statusChipText,
                          (citizen.isActive ?? (citizen as any).is_active) ? styles.statusActiveText : styles.statusInactiveText
                        ]}>
                          {(citizen.isActive ?? (citizen as any).is_active) ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                    </View>

                    {/* ACTION */}
                    <View style={[styles.td, { flex: 1.5, alignItems: 'flex-end' }]}>
                      <TouchableOpacity
                        style={styles.viewProfileBtn}
                        onPress={() => router.push(`/admin/citizens/${citizen.id}`)}
                      >
                        <Eye size={14} color="#ffffff" style={{ marginRight: 4 }} />
                        <Text style={styles.viewProfileText}>View Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              /* Mobile Cards View */
              <View style={styles.cardsGrid}>
                {citizens.map((citizen) => (
                  <TouchableOpacity
                    key={citizen.id}
                    style={styles.citizenCard}
                    activeOpacity={0.8}
                    onPress={() => router.push(`/admin/citizens/${citizen.id}`)}
                  >
                    <View style={styles.cardHeader}>
                      <Avatar 
                        name={citizen.name || (citizen as any).full_name} 
                        imageUri={citizen.profileImage || (citizen as any).profile_image} 
                        size={48} 
                      />
                      <View style={styles.cardHeaderInfo}>
                        <Text style={styles.userName}>{citizen.name || (citizen as any).full_name}</Text>
                        <Text style={styles.userJoined}>Joined {formatDate(citizen.createdAt || (citizen as any).created_at)}</Text>
                      </View>
                      <View style={[
                        styles.statusChip, 
                        (citizen.isActive ?? (citizen as any).is_active) ? styles.statusActive : styles.statusInactive
                      ]}>
                        <Text style={[
                          styles.statusChipText,
                          (citizen.isActive ?? (citizen as any).is_active) ? styles.statusActiveText : styles.statusInactiveText
                        ]}>
                          {(citizen.isActive ?? (citizen as any).is_active) ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardBody}>
                      <View style={styles.infoRow}>
                        <Phone size={14} color={Colors.secondaryText} />
                        <Text style={styles.infoText}>{citizen.phone || 'N/A'}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Mail size={14} color={Colors.secondaryText} />
                        <Text style={styles.infoText}>{citizen.email}</Text>
                      </View>
                    </View>

                    <View style={styles.cardFooter}>
                      <View style={styles.badgeReport}>
                        <FileText size={14} color={Colors.primaryLight} style={{ marginRight: 4 }} />
                        <Text style={styles.badgeReportText}>
                          Reports: {citizen.complaintCount ?? (citizen as any).total_reports ?? 0}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.viewProfileBtn}
                        onPress={() => router.push(`/admin/citizens/${citizen.id}`)}
                      >
                        <Eye size={14} color="#ffffff" style={{ marginRight: 4 }} />
                        <Text style={styles.viewProfileText}>View Profile</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <View style={styles.paginationContainer}>
                <TouchableOpacity
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  disabled={page <= 1}
                  onPress={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  <ChevronLeft size={18} color={page <= 1 ? Colors.secondaryText : Colors.text} />
                  <Text style={[styles.pageBtnText, page <= 1 && styles.pageBtnTextDisabled]}>Previous</Text>
                </TouchableOpacity>

                <Text style={styles.pageIndicator}>
                  Page {page} of {totalPages}
                </Text>

                <TouchableOpacity
                  style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                  disabled={page >= totalPages}
                  onPress={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                >
                  <Text style={[styles.pageBtnText, page >= totalPages && styles.pageBtnTextDisabled]}>Next</Text>
                  <ChevronRight size={18} color={page >= totalPages ? Colors.secondaryText : Colors.text} />
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </AdminLayout>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  clearBtn: {
    padding: 4,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalCountText: {
    fontSize: 13,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.secondaryText,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: Colors.error,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  /* Desktop Table */
  tableCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.secondaryCard,
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  td: {
    justifyContent: 'center',
  },
  userName: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  userJoined: {
    fontSize: 11,
    color: Colors.secondaryText,
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 13,
    color: Colors.secondaryText,
    fontWeight: '500',
  },
  badgeReport: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeReportText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  statusInactive: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusActiveText: {
    color: Colors.success,
  },
  statusInactiveText: {
    color: Colors.error,
  },
  viewProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 8,
  },
  viewProfileText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  /* Mobile Cards */
  mobTopBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  mobBackBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
  },
  mobPageTitle: {
    fontFamily: Typography.bold,
    fontSize: 19,
    letterSpacing: -0.2,
  },
  mobPageSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  mobRefreshBtn: {
    minHeight: 40,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  mobSearchSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
  },
  mobSearchBox: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
  },
  cardsGrid: {
    gap: 12,
  },
  citizenCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
    ...Shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardHeaderInfo: {
    flex: 1,
  },
  cardBody: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
  },
  /* Pagination */
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingVertical: 12,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  pageBtnDisabled: {
    opacity: 0.5,
  },
  pageBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  pageBtnTextDisabled: {
    color: Colors.secondaryText,
  },
  pageIndicator: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
});
