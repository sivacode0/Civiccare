import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { adminService, AdminComplaintSummary } from '../../services/adminService';
import { useRouter } from 'expo-router';
import { ArrowLeft, Search, Filter, HelpCircle, Calendar, AlertTriangle } from 'lucide-react-native';

const CATEGORIES = ['All', 'Road Damage', 'Garbage / Waste', 'Street Light', 'Water Supply', 'Drainage', 'Sewage', 'Public Transport', 'Traffic', 'Electricity', 'Public Safety'];
const STATUSES = ['All', 'SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'];
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Critical'];

export default function AdminComplaints() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const router = useRouter();

  // States
  const [complaints, setComplaints] = useState<AdminComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  const fetchComplaints = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const filters: any = {};
      if (searchQuery.trim()) filters.search = searchQuery.trim();
      if (selectedCategory !== 'All') filters.category = selectedCategory;
      if (selectedStatus !== 'All') filters.status = selectedStatus;
      if (selectedPriority !== 'All') filters.priority = selectedPriority;
      
      const data = await adminService.getComplaints(filters);
      setComplaints(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load complaints.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [searchQuery, selectedCategory, selectedStatus, selectedPriority]);

  const handleSearch = () => {
    setSearchQuery(searchInput);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplaints(true);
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

  const formatShortDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Tickets</Text>
        <TouchableOpacity 
          onPress={() => setShowFilters(!showFilters)} 
          style={[styles.filterToggleBtn, showFilters && styles.filterToggleBtnActive]}
        >
          <Filter size={20} color={showFilters ? '#ffffff' : Colors.text} />
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Search size={18} color={Colors.secondaryText} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by Title, ID, or Location..."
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
      </View>

      {/* Filters Section */}
      {showFilters && (
        <View style={styles.filterSection}>
          {/* Category Filter */}
          <Text style={styles.filterLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.chip, selectedCategory === cat && styles.chipActive]}
              >
                <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Status Filter */}
          <Text style={styles.filterLabel}>Status</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {STATUSES.map(stat => (
              <TouchableOpacity
                key={stat}
                onPress={() => setSelectedStatus(stat)}
                style={[styles.chip, selectedStatus === stat && styles.chipActive]}
              >
                <Text style={[styles.chipText, selectedStatus === stat && styles.chipTextActive]}>
                  {stat.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Priority Filter */}
          <Text style={styles.filterLabel}>Priority</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {PRIORITIES.map(prio => (
              <TouchableOpacity
                key={prio}
                onPress={() => setSelectedPriority(prio)}
                style={[styles.chip, selectedPriority === prio && styles.chipActive]}
              >
                <Text style={[styles.chipText, selectedPriority === prio && styles.chipTextActive]}>{prio}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Complaints List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchComplaints()}>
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
          {complaints.length === 0 ? (
            <View style={styles.emptyContainer}>
              <HelpCircle size={48} color={Colors.secondaryText} />
              <Text style={styles.emptyText}>No matching tickets found.</Text>
            </View>
          ) : (
            complaints.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.complaintCard}
                onPress={() => router.push({
                  pathname: '/complaint-details',
                  params: { id: item.id }
                })}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.ticketNum}>{item.complaint_number}</Text>
                  <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
                    <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>
                      {item.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>

                <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.address} numberOfLines={1}>{item.address}</Text>

                <View style={styles.cardFooter}>
                  <View style={styles.metaCol}>
                    <Text style={styles.categoryLabel}>{item.category}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <View style={styles.prioWrapper}>
                      <AlertTriangle size={12} color={getPriorityColor(item.priority)} />
                      <Text style={[styles.prioText, { color: getPriorityColor(item.priority) }]}>
                        {item.priority}
                      </Text>
                    </View>
                    <View style={styles.dateWrapper}>
                      <Calendar size={12} color={Colors.secondaryText} />
                      <Text style={styles.dateText}>{formatShortDate(item.createdAt)}</Text>
                    </View>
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
    paddingHorizontal: 20,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  filterToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterToggleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 46,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  searchBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  searchBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  filterSection: {
    backgroundColor: Colors.card,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    marginBottom: 8,
    marginTop: 6,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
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
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  chipTextActive: {
    color: '#ffffff',
  },
  scrollContent: {
    padding: 20,
    gap: 12,
  },
  complaintCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  ticketNum: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  address: {
    fontSize: 13,
    color: Colors.secondaryText,
    marginBottom: 14,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaCol: {
    flex: 1,
  },
  prioWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  prioText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dateWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 12,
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
