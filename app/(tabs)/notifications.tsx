import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  useWindowDimensions
} from 'react-native';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import ScreenContainer from '../../components/ScreenContainer';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import { useFocusEffect } from 'expo-router';
import { notificationService } from '../../services/notificationService';
import { Notification } from '../../types/notification';
import { handleApiError } from '../../services/api';
import { Bell, ShieldAlert, Award, Volume2, Circle } from 'lucide-react-native';

export default function Notifications() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  // States
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError('');
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchNotifications(true);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications(false);
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      // Optimistically update local state
      setNotifications(prev => 
        prev.map(item => item.id === id ? { ...item, read: true } : item)
      );
    } catch (err) {
      console.warn('Failed to mark notification as read:', err);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'status_update':
        return <ShieldAlert size={20} color={Colors.primaryLight} />;
      case 'achievement':
        return <Award size={20} color={Colors.success} />;
      case 'broadcast':
        return <Volume2 size={20} color={Colors.warning} />;
      default:
        return <Bell size={20} color={Colors.secondaryText} />;
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return '';
    }
  };

  return (
    <ScreenContainer scrollable={false} noBottomInset={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('Notifications')}</Text>
        <Text style={styles.headerSubtitle}>Stay updated with department allocations and progress reports.</Text>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <ErrorMessage message={error} onRetry={() => fetchNotifications(true)} />
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.notificationCard, !item.read && styles.unreadCard]}
              onPress={() => handleMarkAsRead(item.id)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.iconContainer}>
                  {getNotificationIcon(item.type)}
                </View>
                
                <View style={styles.bodyContainer}>
                  <Text style={[styles.cardTitle, !item.read && styles.unreadText]}>{item.title}</Text>
                  <Text style={styles.cardBody}>{item.body}</Text>
                  <Text style={styles.cardTime}>{formatTime(item.createdAt)}</Text>
                </View>

                {!item.read && (
                  <View style={styles.unreadIndicator}>
                    <Circle size={10} color={Colors.primaryLight} fill={Colors.primaryLight} />
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryLight} />
          }
          ListEmptyComponent={
            <EmptyState 
              title={t('NoNotifications')} 
              description="You are all caught up! When you receive status updates or broadcasts, they will show up here."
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
    paddingTop: isDesktop ? 16 : isMobile ? 12 : 16,
    paddingBottom: isDesktop ? 16 : isMobile ? 12 : 16,
  },
  headerTitle: {
    fontSize: isDesktop ? 28 : isMobile ? 24 : 26,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: isDesktop ? 8 : isMobile ? 4 : 8,
  },
  headerSubtitle: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    color: Colors.secondaryText,
    lineHeight: 20,
    marginBottom: isDesktop ? 16 : isMobile ? 8 : 16,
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
  notificationCard: {
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 16 : isMobile ? 12 : 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 16 : isMobile ? 12 : 16,
    marginBottom: isDesktop ? 12 : isMobile ? 10 : 12,
  },
  unreadCard: {
    borderColor: 'rgba(37, 99, 235, 0.25)',
    backgroundColor: 'rgba(37, 99, 235, 0.03)',
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.secondaryCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bodyContainer: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  unreadText: {
    color: Colors.text,
  },
  cardBody: {
    fontSize: 13,
    color: Colors.secondaryText,
    lineHeight: 18,
  },
  cardTime: {
    fontSize: 11,
    color: Colors.secondaryText,
    marginTop: 4,
    fontWeight: '500',
  },
  unreadIndicator: {
    justifyContent: 'center',
    paddingLeft: 4,
  },
});
