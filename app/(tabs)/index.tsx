import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator, useWindowDimensions } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../../components/Avatar';
import SearchBar from '../../components/SearchBar';
import ComplaintCard from '../../components/ComplaintCard';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { Complaint } from '../../types/complaint';
import { handleApiError } from '../../services/api';
import { Config } from '../../constants/config';
import { FilePlus2, ListFilter, ClipboardCheck, ArrowRight, MapPin, AlertTriangle } from 'lucide-react-native';
import * as Location from 'expo-location';

import { Platform } from 'react-native';

export default function HomeDashboard() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  const { user } = useAuth();
  const router = useRouter();
  
  // States
  const [searchQuery, setSearchQuery] = useState('');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({ totalComplaints: 0, resolved: 0, inProgress: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [nearbyComplaints, setNearbyComplaints] = useState<Complaint[]>([]);
  const [locationPermitted, setLocationPermitted] = useState(false);

  const fetchDashboardData = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError('');
    try {
      // Fetch stats
      const statsData = await complaintService.getStats();
      setStats(statsData);


      // Fetch user complaints
      const complaintsData = await complaintService.getComplaints(user?.id);
      setComplaints(complaintsData);

      // Fetch nearby complaints
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          setLocationPermitted(true);
          const currentLoc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const nearby = await complaintService.getNearbyComplaints(currentLoc.coords.latitude, currentLoc.coords.longitude, 5.0);
          setNearbyComplaints(nearby);
        }
      } catch (locErr) {
        console.log("Location fetch error:", locErr);
      }

    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Re-fetch data whenever screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchDashboardData(true);
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning,';
    if (hour < 17) return 'Good Afternoon,';
    return 'Good Evening,';
  };

  // Filter complaints by search query
  const filteredComplaints = complaints.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScreenContainer
      noBottomInset={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryLight} />}
    >
      {/* Header bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{t('greeting')}</Text>
          <Text style={styles.userName}>{user?.name || 'Citizen'}</Text>
        </View>
        <Avatar 
          name={user?.name} 
          size={isDesktopWeb ? 48 : isMobileApp ? 40 : 40}
          imageUri={user?.profileImage ? (
            user.profileImage.startsWith('http')
              ? user.profileImage
              : `${Config.API_URL.replace('/api', '').replace(/\/$/, '')}${user.profileImage}`
          ) : undefined}
        />
      </View>

      <View style={styles.content}>
        {/* Search bar */}
        <SearchBar 
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('Search')}
          style={styles.searchBar}
        />

        {error ? <ErrorMessage message={error} onRetry={() => fetchDashboardData(true)} /> : null}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>{t('QuickActions')}</Text>
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity 
            style={styles.actionCard} 
            onPress={() => router.push('/report')}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(37, 99, 235, 0.15)' }]}>
              <FilePlus2 size={isDesktopWeb ? 24 : 20} color={Colors.primaryLight} />
            </View>
            <Text style={styles.actionText}>{t('reportIssue')}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard} 
            onPress={() => router.push('/history')}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(34, 197, 94, 0.15)' }]}>
              <ClipboardCheck size={isDesktopWeb ? 24 : 20} color={Colors.success} />
            </View>
            <Text style={styles.actionText}>{t('History')}</Text>
          </TouchableOpacity>
        </View>

        {/* Statistics Tallies */}
        <Text style={styles.sectionTitle}>{t('YourComplaintOverview')}</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{stats.totalComplaints}</Text>
            <Text style={styles.statLabel}>{t('Total')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: Colors.warning }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>{t('Pending')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: Colors.primaryLight }]}>{stats.inProgress}</Text>
            <Text style={styles.statLabel}>{t('inProgress')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: Colors.success }]}>{stats.resolved}</Text>
            <Text style={styles.statLabel}>{t('resolved')}</Text>
          </View>
        </View>

        {/* Nearby Complaints */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>{t('nearbyServices')}</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={Colors.primaryLight} style={styles.loader} />
        ) : !locationPermitted ? (
          <EmptyState 
            title="Location Required" 
            description="Enable location services to see civic issues reported near you."
          />
        ) : nearbyComplaints.length === 0 ? (
          <EmptyState 
            title="No nearby issues" 
            description="No reported issues found nearby."
          />
        ) : (
          nearbyComplaints.slice(0, 3).map((complaint) => (
            <ComplaintCard 
              key={`nearby-${complaint.id}`}
              complaint={complaint}
              onPress={() => router.push({
                pathname: '/complaint-details',
                params: { id: complaint.id }
              })}
            />
          ))
        )}

        {/* Recent Complaints */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>{t('RecentComplaints')}</Text>
          {complaints.length > 0 && (
            <TouchableOpacity onPress={() => router.push('/history')} style={styles.viewAllBtn}>
              <Text style={styles.viewAllText}>{t('viewAll')}</Text>
              <ArrowRight size={14} color={Colors.primaryLight} />
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primaryLight} style={styles.loader} />
        ) : filteredComplaints.length === 0 ? (
          <EmptyState 
            title={searchQuery ? "No matches found" : "No complaints yet"} 
            description={searchQuery ? "Try refining your keyword search query." : "If you have a civic issue to report, click below to submit it."}
            actionTitle={searchQuery ? undefined : t('SubmitComplaint')}
            onAction={searchQuery ? undefined : () => router.push('/report')}
          />
        ) : (
          filteredComplaints.slice(0, 3).map((complaint) => (
            <ComplaintCard 
              key={complaint.id}
              complaint={complaint}
              onPress={() => router.push({
                pathname: '/complaint-details',
                params: { id: complaint.id }
              })}
            />
          ))
        )}

      </View>
    </ScreenContainer>
  );
}

const getStyles = (Colors: any, isDesktop = false, isMobile = false) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: isDesktop ? 0 : isMobile ? 4 : 0,
    paddingTop: isDesktop ? 16 : isMobile ? 12 : 8,
    paddingBottom: isDesktop ? 8 : isMobile ? 8 : 4,
  },
  greeting: {
    fontSize: isDesktop ? 14 : isMobile ? 12 : 12,
    color: Colors.secondaryText,
    fontWeight: '500',
  },
  userName: {
    fontSize: isDesktop ? 26 : isMobile ? 22 : 20,
    fontWeight: '800',
    color: Colors.text,
  },
  content: {
    paddingBottom: isDesktop ? 40 : isMobile ? 24 : 24,
  },
  searchBar: {
    marginVertical: isDesktop ? 16 : isMobile ? 12 : 10,
  },
  sectionTitle: {
    fontSize: isDesktop ? 16 : isMobile ? 14 : 13,
    fontWeight: '800',
    color: Colors.text,
    marginTop: isDesktop ? 16 : isMobile ? 12 : 10,
    marginBottom: isDesktop ? 12 : isMobile ? 10 : 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: isDesktop ? 12 : isMobile ? 8 : 10,
    marginBottom: isDesktop ? 16 : isMobile ? 12 : 10,
  },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 16 : isMobile ? 12 : 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 16 : isMobile ? 12 : 12,
    alignItems: 'center',
    gap: isDesktop ? 10 : isMobile ? 8 : 6,
    minHeight: isDesktop ? 110 : isMobile ? 90 : 84,
    justifyContent: 'center',
  },
  iconBox: {
    width: isDesktop ? 48 : isMobile ? 40 : 38,
    height: isDesktop ? 48 : isMobile ? 40 : 38,
    borderRadius: isDesktop ? 12 : isMobile ? 10 : 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 12,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: isDesktop ? 12 : isMobile ? 8 : 10,
    marginBottom: isDesktop ? 16 : isMobile ? 12 : 10,
  },
  statBox: {
    width: isDesktop ? '23.5%' : isMobile ? '48%' : '47%',
    flexGrow: 1,
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 12 : isMobile ? 10 : 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: isDesktop ? 16 : isMobile ? 14 : 12,
    paddingHorizontal: isDesktop ? 12 : isMobile ? 10 : 8,
    alignItems: 'center',
    gap: isDesktop ? 4 : isMobile ? 2 : 2,
  },
  statVal: {
    fontSize: isDesktop ? 20 : isMobile ? 18 : 20,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: isDesktop ? 11 : isMobile ? 10 : 10,
    color: Colors.secondaryText,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: isDesktop ? 16 : 10,
    marginBottom: 4,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: isDesktop ? 14 : 12,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
  loader: {
    marginVertical: isDesktop ? 40 : 20,
  },
});
