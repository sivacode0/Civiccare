import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { adminService, AdminUser } from '../../services/adminService';
import { useRouter } from 'expo-router';
import { ArrowLeft, Search, User as UserIcon, Calendar, Phone, Mail, ShieldAlert } from 'lucide-react-native';
import { Radius, Shadows, Typography } from '../../constants/theme';
import WebAdminShell from '../../components/web/admin/WebAdminShell';
import { WebAdminUsersView } from '../../components/web/admin/WebAdminPeopleViews';

export default function AdminUsers() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const router = useRouter();

  // States
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filter, setFilter] = useState('all'); // all, active, inactive, verified, unverified

  const fetchUsers = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const filters: any = {};
      if (searchQuery.trim()) filters.search = searchQuery.trim();
      if (filter !== 'all') filters.status = filter;
      
      const data = await adminService.getUsers(filters);
      setUsers(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load user directory.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [searchQuery, filter]);

  const handleSearch = () => {
    setSearchQuery(searchInput);
  };



  const onRefresh = () => {
    setRefreshing(true);
    fetchUsers(true);
  };

  const formatDate = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return '';
    }
  };

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminUsersView
          users={users}
          loading={loading}
          error={error}
          searchInput={searchInput}
          setSearchInput={setSearchInput}
          onSearchSubmit={handleSearch}
          filter={filter}
          setFilter={setFilter}
          onRefresh={onRefresh}
          Colors={Colors}
          router={router}
        />
      </WebAdminShell>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/dashboard'))} style={styles.backBtn}>
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Citizens Directory</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Input */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Search size={18} color={Colors.secondaryText} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by Name, Email, Phone..."
            placeholderTextColor={Colors.secondaryText}
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={handleSearch}
            style={styles.searchInput}
            autoCorrect={false}
          />
          <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {['all', 'active', 'inactive', 'verified', 'unverified'].map(f => (
            <TouchableOpacity 
              key={f} 
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* User List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchUsers()}>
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
          {users.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ShieldAlert size={48} color={Colors.secondaryText} />
              <Text style={styles.emptyText}>No users match the search criteria.</Text>
            </View>
          ) : (
            users.map(item => (
              <TouchableOpacity 
                key={item.id} 
                style={styles.userCard}
                activeOpacity={0.7}
                onPress={() => router.push(`/admin/user/${item.id}`)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.avatarWrapper}>
                    <UserIcon size={20} color={Colors.primaryLight} />
                  </View>
                  <View style={styles.headerInfo}>
                    <Text style={styles.userName}>{item.name}</Text>
                    <View style={styles.roleRow}>
                      <Text style={[
                        styles.roleText,
                        item.role?.toLowerCase() === 'admin' ? styles.roleAdmin : styles.roleCitizen
                      ]}>
                        {item.role}
                      </Text>
                      {item.city ? <Text style={styles.cityText}>• {item.city}</Text> : null}
                    </View>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.infoRow}>
                    <Mail size={14} color={Colors.secondaryText} />
                    <Text style={styles.infoText}>{item.email}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Phone size={14} color={Colors.secondaryText} />
                    <Text style={styles.infoText}>{item.phone}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Calendar size={14} color={Colors.secondaryText} />
                    <Text style={styles.infoText}>Registered on {formatDate(item.createdAt)}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 60,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Typography.bold,
    fontSize: 19,
    color: Colors.text,
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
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
    fontFamily: Typography.regular,
    color: Colors.text,
    fontSize: 14,
  },
  searchBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
  },
  searchBtnText: {
    fontFamily: Typography.semiBold,
    color: '#ffffff',
    fontSize: 12,
  },
  filterScroll: {
    marginTop: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontFamily: Typography.medium,
    fontSize: 12,
    color: Colors.secondaryText,
  },
  filterChipTextActive: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  userCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    ...Shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  avatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.secondaryCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleAdmin: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    color: Colors.error,
  },
  roleCitizen: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    color: Colors.success,
  },
  cityText: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  cardBody: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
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
});
