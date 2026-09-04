import React, { useEffect, useState, useCallback } from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { notificationService } from '../services/notificationService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const POLL_INTERVAL_MS = 30_000; // refresh every 30s while screen is focused

export default function NotificationBell() {
  const { colors: Colors } = useTheme();
  const { token } = useAuth();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnread = useCallback(async () => {
    if (!token) return;
    try {
      const data = await notificationService.getUnreadCount();
      setUnreadCount(data?.count ?? 0);
    } catch {
      // Silently ignore – don't block the UI on a badge fetch failure
    }
  }, [token]);

  // Refresh every time the screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchUnread();
      const interval = setInterval(fetchUnread, POLL_INTERVAL_MS);
      return () => clearInterval(interval);
    }, [fetchUnread])
  );

  // Also trigger a fresh count whenever the component mounts
  useEffect(() => {
    fetchUnread();
  }, [fetchUnread]);

  const handlePress = () => {
    router.push('/notifications' as any);
  };

  const badgeCount = Math.min(unreadCount, 99); // cap badge at 99

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={styles.container}
      activeOpacity={0.7}
      accessibilityLabel={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : 'Notifications'
      }
      accessibilityRole="button"
    >
      <Bell
        size={24}
        color={Colors.text}
        strokeWidth={unreadCount > 0 ? 2.5 : 2}
      />
      {badgeCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {badgeCount > 9 ? '9+' : String(badgeCount)}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    // Web-only cursor
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    // Ensure badge sits on top
    zIndex: 10,
    // Thin white ring so it pops on any background
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 12,
  },
});
