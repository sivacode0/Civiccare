import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, Platform } from 'react-native';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';
import { adminService, AdminUserDetails } from '../../../services/adminService';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, User as UserIcon, Calendar, Phone, Mail, MapPin, CheckCircle, XCircle, FileText, Activity } from 'lucide-react-native';
import StatusBadge from '../../../components/StatusBadge';
import { Radius, Shadows, Typography } from '../../../constants/theme';
import WebAdminShell from '../../../components/web/admin/WebAdminShell';
import { WebAdminUserDetailsView } from '../../../components/web/admin/WebAdminPeopleViews';

export default function AdminUserDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const router = useRouter();

  const [user, setUser] = useState<AdminUserDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUser = async () => {
    setLoading(true);
    setError('');
    try {
      if (!id) throw new Error("Invalid user ID");
      const data = await adminService.getUserDetails(id);
      setUser(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load user details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, [id]);

  const toggleStatus = async () => {
    if (!user) return;
    const newStatus = !user.isActive;
    try {
      await adminService.updateUserStatus(user.id, newStatus);
      setUser({ ...user, isActive: newStatus });
      Alert.alert('Success', `User account ${newStatus ? 'activated' : 'deactivated'} successfully.`);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Failed to update user status.');
    }
  };

  const confirmToggleStatus = () => {
    Alert.alert(
      user?.isActive ? 'Deactivate User' : 'Activate User',
      `Are you sure you want to ${user?.isActive ? 'deactivate' : 'activate'} this user?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Yes', onPress: toggleStatus, style: user?.isActive ? 'destructive' : 'default' }
      ]
    );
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RESOLVED': return Colors.success;
      case 'IN_PROGRESS': return Colors.primaryLight;
      case 'ASSIGNED':
      case 'UNDER_REVIEW': return Colors.warning;
      case 'REJECTED': return Colors.error;
      case 'SUBMITTED':
      default: return Colors.secondaryText;
    }
  };

  if (Platform.OS === 'web') {
    return (
      <WebAdminShell>
        <WebAdminUserDetailsView
          user={user}
          loading={loading}
          error={error}
          onRetry={fetchUser}
          onToggleStatus={toggleStatus}
          Colors={Colors}
          router={router}
        />
      </WebAdminShell>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primaryLight} />
      </SafeAreaView>
    );
  }

  if (error || !user) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={fetchUser}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.retryBtn, {backgroundColor: Colors.secondaryCard, marginTop: 12}]} onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/users'))}>
          <Text style={[styles.retryText, {color: Colors.text}]}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/users'))} style={styles.backBtn}>
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>User Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarWrapper}>
              <UserIcon size={32} color={Colors.primaryLight} />
            </View>
            <View style={styles.profileTitles}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userRole}>{user.role}</Text>
            </View>
          </View>
          
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Mail size={16} color={Colors.secondaryText} />
              <Text style={styles.infoText}>{user.email}</Text>
            </View>
            <View style={styles.infoItem}>
              <Phone size={16} color={Colors.secondaryText} />
              <Text style={styles.infoText}>{user.phone}</Text>
            </View>
            <View style={styles.infoItem}>
              <MapPin size={16} color={Colors.secondaryText} />
              <Text style={styles.infoText}>{user.address || 'No address provided'}</Text>
            </View>
            <View style={styles.infoItem}>
              <MapPin size={16} color={Colors.secondaryText} />
              <Text style={styles.infoText}>{user.city || 'No city provided'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Calendar size={16} color={Colors.secondaryText} />
              <Text style={styles.infoText}>Joined {formatDate(user.createdAt)}</Text>
            </View>
            <View style={styles.infoItem}>
              <Activity size={16} color={Colors.secondaryText} />
              <Text style={styles.infoText}>Account: {user.isActive ? 'Active' : 'Inactive'}</Text>
            </View>
            <View style={styles.infoItem}>
              {user.emailVerified ? <CheckCircle size={16} color={Colors.success} /> : <XCircle size={16} color={Colors.warning} />}
              <Text style={styles.infoText}>Email {user.emailVerified ? 'Verified' : 'Unverified'}</Text>
            </View>
          </View>

          {/* Action */}
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: user.isActive ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)' }]}
            onPress={confirmToggleStatus}
          >
            <Text style={[styles.actionBtnText, { color: user.isActive ? Colors.error : Colors.success }]}>
              {user.isActive ? 'Deactivate Account' : 'Activate Account'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* User's Complaints */}
        <Text style={styles.sectionTitle}>User's Complaints ({(user.complaints || []).length})</Text>
        
        {(user.complaints || []).length === 0 ? (
          <View style={styles.emptyCard}>
            <FileText size={32} color={Colors.secondaryText} />
            <Text style={styles.emptyText}>This user has not submitted any complaints.</Text>
          </View>
        ) : (
          (user.complaints || []).map(c => (
            <TouchableOpacity 
              key={c.id} 
              style={styles.complaintCard}
              activeOpacity={0.7}
              onPress={() => router.push({ pathname: '/complaint-details', params: { id: c.id } })}
            >
              <View style={styles.complaintTop}>
                <Text style={styles.complaintNum}>{c.complaint_number}</Text>
                <StatusBadge status={c.status} />
              </View>
              <Text style={styles.complaintTitle}>{c.title}</Text>
              <View style={styles.complaintBottom}>
                <Text style={styles.complaintCategory}>{c.category}</Text>
                <Text style={styles.complaintDate}>{formatDate(c.createdAt)}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, height: 60, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { width: 42, height: 42, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: Typography.bold, fontSize: 19, color: Colors.text },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 36 },
  profileCard: {
    backgroundColor: Colors.card, borderRadius: Radius.card, borderWidth: 1, borderColor: Colors.border,
    padding: 18, gap: 16, ...Shadows.card,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarWrapper: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.background,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border
  },
  profileTitles: { flex: 1 },
  userName: { fontFamily: Typography.bold, fontSize: 19, color: Colors.text, marginBottom: 4 },
  userRole: { fontFamily: Typography.semiBold, fontSize: 12, color: Colors.primary, textTransform: 'uppercase' },
  infoGrid: { gap: 10 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { fontFamily: Typography.regular, fontSize: 14, color: Colors.text, flex: 1 },
  actionBtn: { paddingVertical: 13, minHeight: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { fontFamily: Typography.semiBold, fontSize: 14 },
  sectionTitle: { fontFamily: Typography.bold, fontSize: 16, color: Colors.text, marginTop: 6 },
  emptyCard: {
    padding: 28, backgroundColor: Colors.card, borderRadius: Radius.card, borderWidth: 1,
    borderColor: Colors.border, alignItems: 'center', gap: 10, ...Shadows.card,
  },
  emptyText: { fontFamily: Typography.regular, fontSize: 14, color: Colors.secondaryText, textAlign: 'center' },
  complaintCard: {
    backgroundColor: Colors.card, borderRadius: Radius.card, borderWidth: 1, borderColor: Colors.border, padding: 16, ...Shadows.card,
  },
  complaintTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  complaintNum: { fontSize: 13, fontWeight: '700', color: Colors.secondaryText },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '800' },
  complaintTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 },
  complaintBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  complaintCategory: { fontSize: 13, color: Colors.primaryLight, fontWeight: '600' },
  complaintDate: { fontSize: 12, color: Colors.secondaryText },
  errorText: { fontSize: 14, color: Colors.error, textAlign: 'center', marginBottom: 16 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, backgroundColor: Colors.primary, borderRadius: 8 },
  retryText: { color: '#ffffff', fontWeight: '700' },
});
