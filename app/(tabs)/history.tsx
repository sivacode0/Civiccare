import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl,
  ActivityIndicator,
  Platform,
  useWindowDimensions
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import ComplaintCard from '../../components/ComplaintCard';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import ScreenContainer from '../../components/ScreenContainer';
import { useRouter, useFocusEffect } from 'expo-router';
import { complaintService } from '../../services/complaintService';
import { Complaint } from '../../types/complaint';
import { handleApiError } from '../../services/api';

export default function ComplaintHistory() {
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
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchComplaints = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError('');
    try {
      const data = await complaintService.getComplaints(user?.id);
      setComplaints(data);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch when screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchComplaints(true);
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchComplaints(false);
  };

  return (
    <ScreenContainer scrollable={false} noBottomInset={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('History')}</Text>
        <Text style={styles.headerSubtitle}>Track and monitor the resolution progress of your reported civic issues.</Text>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <ErrorMessage message={error} onRetry={() => fetchComplaints(true)} />
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      ) : (
        <FlatList
          data={complaints}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ComplaintCard 
              complaint={item} 
              onPress={() => router.push({
                pathname: '/complaint-details',
                params: { id: item.id }
              })}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryLight} />
          }
          ListEmptyComponent={
            <EmptyState 
              title={t('NoComplaints')} 
              description="You haven't submitted any civic complaints. When you do, they will appear in this history list."
              actionTitle={t('ReportAnIssue')}
              onAction={() => router.push('/report')}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const getStyles = (Colors: any, isDesktop = false, isMobile = false) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 0,
    paddingTop: 16,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: isDesktop ? 28 : isMobile ? 22 : 24,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: isDesktop ? 8 : isMobile ? 4 : 8,
  },
  headerSubtitle: {
    fontSize: isDesktop ? 14 : isMobile ? 12 : 14,
    color: Colors.secondaryText,
    marginBottom: isDesktop ? 24 : isMobile ? 16 : 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    paddingHorizontal: 0,
  },
  listContent: {
    paddingHorizontal: 0,
    paddingBottom: 40,
    flexGrow: 1,
  },
});
