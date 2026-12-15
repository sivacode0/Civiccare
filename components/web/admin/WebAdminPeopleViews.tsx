import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Mail,
  Phone,
  MapPin,
  ArrowLeft,
  ArrowRight,
  FileText,
  CheckCircle,
  XCircle,
  ShieldAlert,
  Users,
} from 'lucide-react-native';
import Avatar from '../../Avatar';
import StatusBadge from '../../StatusBadge';
import ConfirmDialog from '../../ConfirmDialog';
import { AdminUser, AdminUserDetails } from '../../../services/adminService';
import { Typography } from '../../../constants/theme';
import { formatReadableLocation } from '../../../utils/complaintPresentation';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDate,
  webFocusStyle,
  webShadow,
} from '../WebUi';

/* -------------------------------------------------------------------------- */
/*  1. WEB ADMIN CITIZENS DIRECTORY                                           */
/* -------------------------------------------------------------------------- */

interface WebAdminCitizensViewProps {
  citizens: AdminUser[];
  loading: boolean;
  error: string;
  searchInput: string;
  setSearchInput: (s: string) => void;
  page: number;
  setPage: (p: number) => void;
  total: number;
  totalPages: number;
  onRefresh: () => void;
  Colors: any;
  router: any;
}

export function WebAdminCitizensView({
  citizens,
  loading,
  error,
  searchInput,
  setSearchInput,
  page,
  setPage,
  total,
  totalPages,
  onRefresh,
  Colors,
  router,
}: WebAdminCitizensViewProps) {
  const { width } = useWindowDimensions();
  const [searchFocused, setSearchFocused] = useState(false);
  const isTable = width >= 860;
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        <View
          style={[
            styles.toolbarCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.searchRow, isCompact && styles.stack]}>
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
                placeholder="Search citizens by name, email, or phone number..."
                placeholderTextColor={Colors.secondaryText}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                style={[
                  styles.searchInput,
                  { color: Colors.text },
                  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null,
                ]}
              />
              {searchInput.length > 0 && (
                <Pressable onPress={() => setSearchInput('')} accessibilityRole="button">
                  <X size={15} color={Colors.secondaryText} />
                </Pressable>
              )}
            </View>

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
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Refresh</Text>
            </Pressable>
          </View>
        </View>

        <View
          style={[
            styles.resultsCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.resultsHeader, { borderBottomColor: Colors.border }]}>
            <Text style={[styles.resultsTitle, { color: Colors.text }]}>
              Registered Citizens
            </Text>
            <Text style={[styles.resultsCount, { color: Colors.secondaryText }]}>
              {loading ? 'Loading...' : `${total} citizens`}
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                Loading citizens directory...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.centerState}>
              <Text style={[styles.stateTitle, { color: Colors.error }]}>
                Unable to load citizens
              </Text>
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>{error}</Text>
              <Pressable
                onPress={onRefresh}
                accessibilityRole="button"
                style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
              >
                <Text style={styles.primaryBtnText}>Retry</Text>
              </Pressable>
            </View>
          ) : citizens.length === 0 ? (
            <View style={styles.centerState}>
              <View style={[styles.emptyIconBox, { backgroundColor: Colors.primaryLight }]}>
                <Users size={22} color={Colors.primary} />
              </View>
              <Text style={[styles.stateTitle, { color: Colors.text }]}>
                No citizens match your search
              </Text>
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                Clear your search input or refresh to view registered citizen records.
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
                <Text style={[styles.th, { flex: 1.8, color: Colors.secondaryText }]}>
                  CITIZEN
                </Text>
                <Text style={[styles.th, { flex: 1.5, color: Colors.secondaryText }]}>
                  CONTACT
                </Text>
                <Text style={[styles.th, { flex: 0.9, color: Colors.secondaryText }]}>
                  REPORTS
                </Text>
                <Text style={[styles.th, { flex: 0.9, color: Colors.secondaryText }]}>
                  STATUS
                </Text>
                <Text style={[styles.th, { flex: 0.9, color: Colors.secondaryText }]}>
                  JOINED
                </Text>
                <Text style={[styles.th, { width: 100, color: Colors.secondaryText }]}>
                  PROFILE
                </Text>
              </View>

              {citizens.map((cit: any, idx) => {
                const name = cit.name || cit.full_name || 'Citizen';
                const img = cit.profileImage || cit.profile_image;
                const count = cit.complaintCount ?? cit.complaint_count ?? 0;
                const active = cit.isActive ?? cit.is_active ?? true;
                const joined = cit.createdAt || cit.created_at;

                return (
                  <Pressable
                    key={cit.id}
                    onPress={() => router.push(`/admin/citizens/${cit.id}` as any)}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.tableRow,
                      {
                        backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                        borderBottomColor: Colors.border,
                        borderBottomWidth: idx === citizens.length - 1 ? 0 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1.8, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <Avatar name={name} imageUri={img} size={36} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                          {name}
                        </Text>
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          ID #{cit.id}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flex: 1.5, minWidth: 0, gap: 2 }}>
                      <Text style={[styles.rowCellPrimary, { color: Colors.text }]} numberOfLines={1}>
                        {cit.email || 'No email'}
                      </Text>
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                        {cit.phone || 'No phone'}
                      </Text>
                    </View>

                    <View style={{ flex: 0.9 }}>
                      <Text style={[styles.rowTitle, { color: Colors.primary }]}>{count}</Text>
                    </View>

                    <View style={{ flex: 0.9 }}>
                      <View
                        style={[
                          styles.statusTag,
                          {
                            backgroundColor: active ? '#DCFCE7' : '#FEE2E2',
                            borderColor: active ? '#BBF7D0' : '#FECACA',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            { color: active ? '#15803D' : Colors.error },
                          ]}
                        >
                          {active ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flex: 0.9 }}>
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                        {formatWebDate(joined)}
                      </Text>
                    </View>

                    <View style={{ width: 100, alignItems: 'flex-end' }}>
                      <View style={styles.linkRow}>
                        <Text style={[styles.linkText, { color: Colors.primary }]}>View</Text>
                        <ArrowRight size={13} color={Colors.primary} />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.cardsWrap}>
              {citizens.map((cit: any) => {
                const name = cit.name || cit.full_name || 'Citizen';
                const img = cit.profileImage || cit.profile_image;
                const count = cit.complaintCount ?? cit.complaint_count ?? 0;
                return (
                  <Pressable
                    key={cit.id}
                    onPress={() => router.push(`/admin/citizens/${cit.id}` as any)}
                    accessibilityRole="button"
                    style={[
                      styles.mobCard,
                      { backgroundColor: Colors.card, borderColor: Colors.border },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Avatar name={name} imageUri={img} size={40} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                          {name}
                        </Text>
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                          {cit.email}
                        </Text>
                      </View>
                      <Text style={[styles.rowTitle, { color: Colors.primary }]}>{count} reports</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {!loading && !error && citizens.length > 0 && (
            <View
              style={[
                styles.paginationBar,
                { borderTopColor: Colors.border },
                isCompact && styles.stack,
              ]}
            >
              <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                Page {page} of {totalPages} ({total} citizens)
              </Text>
              <View style={styles.paginationBtns}>
                <Pressable
                  onPress={() => setPage(page - 1)}
                  disabled={page <= 1}
                  accessibilityRole="button"
                  style={[styles.pageBtn, { borderColor: Colors.border, opacity: page <= 1 ? 0.45 : 1 }]}
                >
                  <ChevronLeft size={15} color={Colors.text} />
                  <Text style={[styles.pageBtnText, { color: Colors.text }]}>Prev</Text>
                </Pressable>
                <Pressable
                  onPress={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  accessibilityRole="button"
                  style={[styles.pageBtn, { borderColor: Colors.border, opacity: page >= totalPages ? 0.45 : 1 }]}
                >
                  <Text style={[styles.pageBtnText, { color: Colors.text }]}>Next</Text>
                  <ChevronRight size={15} color={Colors.text} />
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. WEB ADMIN CITIZEN DETAIL VIEW                                          */
/* -------------------------------------------------------------------------- */

interface WebAdminCitizenDetailViewProps {
  citizen: AdminUserDetails | null;
  complaints: any[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  Colors: any;
  router: any;
}

export function WebAdminCitizenDetailView({
  citizen,
  complaints,
  loading,
  error,
  onRetry,
  Colors,
  router,
}: WebAdminCitizenDetailViewProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 640;

  const stats = citizen?.stats || {
    total_reports: complaints.length,
    pending_reports: complaints.filter((c) =>
      ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED'].includes(c.status)
    ).length,
    in_progress_reports: complaints.filter((c) => c.status === 'IN_PROGRESS').length,
    resolved_reports: complaints.filter((c) => c.status === 'RESOLVED').length,
    emergency_reports: complaints.filter((c) => c.is_emergency).length,
    critical_reports: complaints.filter((c) => c.is_critical).length,
  };

  const name = citizen?.name || (citizen as any)?.full_name || 'Citizen Profile';
  const img = citizen?.profileImage || (citizen as any)?.profile_image;
  const active = citizen?.isActive ?? (citizen as any)?.is_active ?? true;
  const joined = citizen?.createdAt || (citizen as any)?.created_at;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        <View style={styles.backRow}>
          <Pressable
            onPress={() => router.push('/admin/citizens')}
            accessibilityRole="button"
            style={[
              styles.secondaryBtn,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ArrowLeft size={15} color={Colors.text} />
            <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
              Back to Citizens
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View
            style={[
              styles.resultsCard,
              webShadow,
              styles.centerState,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
              Loading citizen profile...
            </Text>
          </View>
        ) : error || !citizen ? (
          <View
            style={[
              styles.resultsCard,
              webShadow,
              styles.centerState,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ShieldAlert size={28} color={Colors.error} />
            <Text style={[styles.stateTitle, { color: Colors.error }]}>
              {error || 'Citizen not found.'}
            </Text>
            <Pressable
              onPress={onRetry}
              accessibilityRole="button"
              style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
            >
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Profile Overview Card */}
            <View
              style={[
                styles.detailCard,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <View style={[styles.profileHeaderRow, isCompact && styles.stack]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 }}>
                  <Avatar name={name} imageUri={img} size={68} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <Text style={[styles.detailName, { color: Colors.text }]}>{name}</Text>
                      <View
                        style={[
                          styles.statusTag,
                          {
                            backgroundColor: active ? '#DCFCE7' : '#FEE2E2',
                            borderColor: active ? '#BBF7D0' : '#FECACA',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            { color: active ? '#15803D' : Colors.error },
                          ]}
                        >
                          {active ? 'Active Account' : 'Inactive'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.metaRowWrap}>
                      <View style={styles.metaItem}>
                        <Mail size={13} color={Colors.secondaryText} />
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          {citizen.email}
                        </Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Phone size={13} color={Colors.secondaryText} />
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          {citizen.phone || 'N/A'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                  Joined {formatWebDate(joined)}
                </Text>
              </View>

              <View style={styles.statTilesRow}>
                {[
                  { label: 'Total Reports', val: stats.total_reports, color: Colors.primary },
                  { label: 'Pending', val: stats.pending_reports, color: '#B45309' },
                  { label: 'In Progress', val: stats.in_progress_reports, color: '#0F766E' },
                  { label: 'Resolved', val: stats.resolved_reports, color: '#15803D' },
                  { label: 'Emergency', val: stats.emergency_reports, color: Colors.error },
                ].map((st) => (
                  <View
                    key={st.label}
                    style={[
                      styles.statTile,
                      { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                    ]}
                  >
                    <Text style={[styles.statTileVal, { color: st.color }]}>{st.val}</Text>
                    <Text style={[styles.statTileLabel, { color: Colors.secondaryText }]}>
                      {st.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Submitted Complaints */}
            <View
              style={[
                styles.resultsCard,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <View style={[styles.resultsHeader, { borderBottomColor: Colors.border }]}>
                <Text style={[styles.resultsTitle, { color: Colors.text }]}>
                  Complaint History
                </Text>
                <Text style={[styles.resultsCount, { color: Colors.secondaryText }]}>
                  {complaints.length} records
                </Text>
              </View>

              {complaints.length === 0 ? (
                <View style={styles.centerState}>
                  <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                    This citizen has not submitted any complaints yet.
                  </Text>
                </View>
              ) : (
                complaints.map((c, idx) => (
                  <Pressable
                    key={c.id}
                    onPress={() =>
                      router.push({ pathname: '/complaint-details', params: { id: c.id } })
                    }
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.complaintRow,
                      {
                        backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                        borderBottomColor: Colors.border,
                        borderBottomWidth: idx === complaints.length - 1 ? 0 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.cidText, { color: Colors.primary }]}>
                          {c.complaint_number || `#${c.id}`}
                        </Text>
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                          {c.category}
                        </Text>
                      </View>
                      <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <View style={styles.metaItem}>
                        <MapPin size={12} color={Colors.secondaryText} />
                        <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                          {formatReadableLocation(c.address, c.location)}
                        </Text>
                      </View>
                    </View>

                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <StatusBadge status={c.status} variant="web" />
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                        {formatWebDate(c.createdAt || c.created_at)}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. WEB ADMIN USERS DIRECTORY                                              */
/* -------------------------------------------------------------------------- */

interface WebAdminUsersViewProps {
  users: AdminUser[];
  loading: boolean;
  error: string;
  searchInput: string;
  setSearchInput: (v: string) => void;
  onSearchSubmit: () => void;
  filter: string;
  setFilter: (f: string) => void;
  onRefresh: () => void;
  Colors: any;
  router: any;
}

export function WebAdminUsersView({
  users,
  loading,
  error,
  searchInput,
  setSearchInput,
  onSearchSubmit,
  filter,
  setFilter,
  onRefresh,
  Colors,
  router,
}: WebAdminUsersViewProps) {
  const { width } = useWindowDimensions();
  const [searchFocused, setSearchFocused] = useState(false);
  const isTable = width >= 860;
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        <View
          style={[
            styles.toolbarCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.searchRow, isCompact && styles.stack]}>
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
                onSubmitEditing={onSearchSubmit}
                placeholder="Search users by name, email, or phone..."
                placeholderTextColor={Colors.secondaryText}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                style={[
                  styles.searchInput,
                  { color: Colors.text },
                  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null,
                ]}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={onSearchSubmit}
                accessibilityRole="button"
                style={[styles.primaryBtn, { backgroundColor: Colors.primary }]}
              >
                <Text style={styles.primaryBtnText}>Search</Text>
              </Pressable>
              <Pressable
                onPress={onRefresh}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <RefreshCw size={14} color={Colors.secondaryText} />
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Refresh</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.filterPills}>
            {['all', 'active', 'inactive', 'verified', 'unverified'].map((f) => {
              const active = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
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
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.resultsCard,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={[styles.resultsHeader, { borderBottomColor: Colors.border }]}>
            <Text style={[styles.resultsTitle, { color: Colors.text }]}>
              Directory Accounts
            </Text>
            <Text style={[styles.resultsCount, { color: Colors.secondaryText }]}>
              {loading ? 'Loading...' : `${users.length} accounts`}
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : error ? (
            <View style={styles.centerState}>
              <Text style={[styles.stateTitle, { color: Colors.error }]}>{error}</Text>
              <Pressable
                onPress={onRefresh}
                accessibilityRole="button"
                style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
              >
                <Text style={styles.primaryBtnText}>Retry</Text>
              </Pressable>
            </View>
          ) : users.length === 0 ? (
            <View style={styles.centerState}>
              <Text style={[styles.stateTitle, { color: Colors.text }]}>No matching accounts</Text>
            </View>
          ) : isTable ? (
            <View>
              <View
                style={[
                  styles.tableHead,
                  { backgroundColor: '#F8FAFC', borderBottomColor: Colors.border },
                ]}
              >
                <Text style={[styles.th, { flex: 1.7, color: Colors.secondaryText }]}>USER</Text>
                <Text style={[styles.th, { flex: 1.5, color: Colors.secondaryText }]}>CONTACT</Text>
                <Text style={[styles.th, { flex: 0.9, color: Colors.secondaryText }]}>ROLE</Text>
                <Text style={[styles.th, { flex: 1.0, color: Colors.secondaryText }]}>STATUS</Text>
                <Text style={[styles.th, { flex: 0.9, color: Colors.secondaryText }]}>JOINED</Text>
                <Text style={[styles.th, { width: 90, color: Colors.secondaryText }]}>DETAILS</Text>
              </View>

              {users.map((u, idx) => (
                <Pressable
                  key={u.id}
                  onPress={() => router.push(`/admin/user/${u.id}` as any)}
                  accessibilityRole="button"
                  style={({ hovered }: any) => [
                    styles.tableRow,
                    {
                      backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                      borderBottomColor: Colors.border,
                      borderBottomWidth: idx === users.length - 1 ? 0 : 1,
                    },
                  ]}
                >
                  <View style={{ flex: 1.7, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Avatar name={u.name} imageUri={u.profileImage} size={34} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                        {u.name}
                      </Text>
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                        {u.complaintCount || 0} complaints
                      </Text>
                    </View>
                  </View>

                  <View style={{ flex: 1.5, minWidth: 0 }}>
                    <Text style={[styles.rowCellPrimary, { color: Colors.text }]} numberOfLines={1}>
                      {u.email}
                    </Text>
                    <Text style={[styles.rowSub, { color: Colors.secondaryText }]} numberOfLines={1}>
                      {u.phone || 'N/A'}
                    </Text>
                  </View>

                  <View style={{ flex: 0.9 }}>
                    <Text style={[styles.rowCellPrimary, { color: Colors.text, textTransform: 'capitalize' }]}>
                      {u.role}
                    </Text>
                  </View>

                  <View style={{ flex: 1.0, flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                    <View
                      style={[
                        styles.statusTag,
                        {
                          backgroundColor: u.isActive ? '#DCFCE7' : '#FEE2E2',
                          borderColor: u.isActive ? '#BBF7D0' : '#FECACA',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusTagText,
                          { color: u.isActive ? '#15803D' : Colors.error },
                        ]}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flex: 0.9 }}>
                    <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                      {formatWebDate(u.createdAt)}
                    </Text>
                  </View>

                  <View style={{ width: 90, alignItems: 'flex-end' }}>
                    <View style={styles.linkRow}>
                      <Text style={[styles.linkText, { color: Colors.primary }]}>Open</Text>
                      <ArrowRight size={13} color={Colors.primary} />
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.cardsWrap}>
              {users.map((u) => (
                <Pressable
                  key={u.id}
                  onPress={() => router.push(`/admin/user/${u.id}` as any)}
                  accessibilityRole="button"
                  style={[
                    styles.mobCard,
                    { backgroundColor: Colors.card, borderColor: Colors.border },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={[styles.rowTitle, { color: Colors.text }]}>{u.name}</Text>
                    <Text style={[styles.rowSub, { color: u.isActive ? '#15803D' : Colors.error }]}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                  <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>{u.email}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. WEB ADMIN USER DETAILS VIEW                                            */
/* -------------------------------------------------------------------------- */

interface WebAdminUserDetailsViewProps {
  user: AdminUserDetails | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onToggleStatus: () => Promise<void> | void;
  Colors: any;
  router: any;
}

export function WebAdminUserDetailsView({
  user,
  loading,
  error,
  onRetry,
  onToggleStatus,
  Colors,
  router,
}: WebAdminUserDetailsViewProps) {
  const { width } = useWindowDimensions();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        <View style={styles.backRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/users'))}
            accessibilityRole="button"
            style={[
              styles.secondaryBtn,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ArrowLeft size={15} color={Colors.text} />
            <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
              Back to Users
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View
            style={[
              styles.resultsCard,
              webShadow,
              styles.centerState,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : error || !user ? (
          <View
            style={[
              styles.resultsCard,
              webShadow,
              styles.centerState,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <Text style={[styles.stateTitle, { color: Colors.error }]}>
              {error || 'User not found'}
            </Text>
            <Pressable
              onPress={onRetry}
              accessibilityRole="button"
              style={[styles.primaryBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
            >
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View
              style={[
                styles.detailCard,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <View style={[styles.profileHeaderRow, isCompact && styles.stack]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 }}>
                  <Avatar name={user.name} imageUri={user.profileImage} size={64} />
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.detailName, { color: Colors.text }]}>{user.name}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <View
                        style={[
                          styles.statusTag,
                          {
                            backgroundColor: user.isActive ? '#DCFCE7' : '#FEE2E2',
                            borderColor: user.isActive ? '#BBF7D0' : '#FECACA',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            { color: user.isActive ? '#15803D' : Colors.error },
                          ]}
                        >
                          {user.isActive ? 'Account Active' : 'Account Inactive'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusTag,
                          {
                            backgroundColor: '#F8FAFC',
                            borderColor: Colors.border,
                          },
                        ]}
                      >
                        {user.emailVerified ? (
                          <CheckCircle size={12} color="#15803D" />
                        ) : (
                          <XCircle size={12} color="#B45309" />
                        )}
                        <Text style={[styles.statusTagText, { color: Colors.text }]}>
                          {user.emailVerified ? 'Email Verified' : 'Unverified Email'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <Pressable
                  onPress={() => setConfirmVisible(true)}
                  accessibilityRole="button"
                  style={[
                    user.isActive ? styles.dangerOutlineBtn : styles.primaryBtn,
                    user.isActive
                      ? { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }
                      : { backgroundColor: '#15803D' },
                  ]}
                >
                  <Text
                    style={[
                      user.isActive ? styles.dangerOutlineText : styles.primaryBtnText,
                      user.isActive && { color: Colors.error },
                    ]}
                  >
                    {user.isActive ? 'Deactivate Account' : 'Activate Account'}
                  </Text>
                </Pressable>
              </View>

              <View style={[styles.infoTilesRow]}>
                <View style={styles.infoPair}>
                  <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>Email</Text>
                  <Text style={[styles.rowCellPrimary, { color: Colors.text }]}>{user.email}</Text>
                </View>
                <View style={styles.infoPair}>
                  <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>Phone</Text>
                  <Text style={[styles.rowCellPrimary, { color: Colors.text }]}>
                    {user.phone || 'Not provided'}
                  </Text>
                </View>
                <View style={styles.infoPair}>
                  <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>Location</Text>
                  <Text style={[styles.rowCellPrimary, { color: Colors.text }]}>
                    {formatReadableLocation(user.address, user.city)}
                  </Text>
                </View>
                <View style={styles.infoPair}>
                  <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>Joined</Text>
                  <Text style={[styles.rowCellPrimary, { color: Colors.text }]}>
                    {formatWebDate(user.createdAt)}
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={[
                styles.resultsCard,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <View style={[styles.resultsHeader, { borderBottomColor: Colors.border }]}>
                <Text style={[styles.resultsTitle, { color: Colors.text }]}>
                  User Complaints
                </Text>
                <Text style={[styles.resultsCount, { color: Colors.secondaryText }]}>
                  {(user.complaints || []).length} records
                </Text>
              </View>

              {(user.complaints || []).length === 0 ? (
                <View style={styles.centerState}>
                  <FileText size={24} color={Colors.secondaryText} />
                  <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                    This user has not submitted any complaints.
                  </Text>
                </View>
              ) : (
                (user.complaints || []).map((c, idx) => (
                  <Pressable
                    key={c.id}
                    onPress={() =>
                      router.push({ pathname: '/complaint-details', params: { id: c.id } })
                    }
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.complaintRow,
                      {
                        backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                        borderBottomColor: Colors.border,
                        borderBottomWidth:
                          idx === (user.complaints || []).length - 1 ? 0 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text style={[styles.cidText, { color: Colors.primary }]}>
                        {c.complaint_number}
                      </Text>
                      <Text style={[styles.rowTitle, { color: Colors.text }]} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <Text style={[styles.rowSub, { color: Colors.secondaryText }]}>
                        {c.category} · {formatWebDate(c.createdAt)}
                      </Text>
                    </View>
                    <StatusBadge status={c.status} variant="web" />
                  </Pressable>
                ))
              )}
            </View>
          </>
        )}
      </View>

      <ConfirmDialog
        visible={confirmVisible}
        title={user?.isActive ? 'Deactivate User Account?' : 'Activate User Account?'}
        message={`Are you sure you want to ${
          user?.isActive ? 'deactivate' : 'activate'
        } ${user?.name || 'this user'}?`}
        confirmText={user?.isActive ? 'Deactivate' : 'Activate'}
        cancelText="Cancel"
        isDestructive={Boolean(user?.isActive)}
        onConfirm={async () => {
          setConfirmVisible(false);
          await onToggleStatus();
        }}
        onCancel={() => setConfirmVisible(false)}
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
  backRow: { flexDirection: 'row' },
  toolbarCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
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
    minWidth: 200,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 13.5,
    height: '100%',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  dangerOutlineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9.5,
    borderRadius: 9,
    borderWidth: 1,
  },
  dangerOutlineText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  filterPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  pillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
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
  rowTitle: {
    fontFamily: Typography.semiBold,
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
  cidText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  statusTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusTagText: {
    fontFamily: Typography.semiBold,
    fontSize: 11.5,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  cardsWrap: { padding: 12, gap: 10 },
  mobCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    gap: 6,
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
  paginationBtns: { flexDirection: 'row', gap: 8 },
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
  detailCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    gap: 18,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  detailName: {
    fontFamily: Typography.bold,
    fontSize: 20,
  },
  metaRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statTilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    flex: 1,
    minWidth: 115,
    padding: 12,
    borderRadius: 9,
    borderWidth: 1,
    gap: 2,
  },
  statTileVal: {
    fontFamily: Typography.bold,
    fontSize: 22,
  },
  statTileLabel: {
    fontFamily: Typography.medium,
    fontSize: 12,
  },
  infoTilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    paddingTop: 6,
  },
  infoPair: {
    minWidth: 160,
    gap: 2,
  },
  complaintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
});
