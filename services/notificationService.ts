import './expoNotificationsPolyfill';
import * as Device from 'expo-device';
import type * as NotificationsType from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from './api';
import { isTestNotification } from '../utils/genuineData';

/**
 * Expo Go Android environment check:
 * Starting with Expo SDK 53, remote push notifications (FCM tokens & topic subscriptions)
 * are unavailable in the prebuilt Expo Go Android APK and require a Development Build (EAS / npx expo run:android).
 * Local notifications (in-app presentation, notification channels, and scheduled alerts) remain fully supported in Expo Go.
 */
export const isExpoGoAndroid =
  Platform.OS === 'android' &&
  Constants.executionEnvironment === 'storeClient';

/**
 * Safe helper to dynamically load expo-notifications on native platforms.
 * On Web: returns null (Web Notifications API is distinct).
 * On Native (Android / iOS): returns the expo-notifications module.
 * The ExpoTopicSubscriptionModule polyfill ensures this loads cleanly in Expo Go on Android
 * without throwing "Cannot find native module 'ExpoTopicSubscriptionModule'".
 */
let cachedNotifications: typeof NotificationsType | null = null;
let isLoaded = false;

export const getExpoNotifications = (): typeof NotificationsType | null => {
  if (Platform.OS === 'web') {
    return null;
  }
  if (isLoaded) {
    return cachedNotifications;
  }
  try {
    const Notifications = require('expo-notifications');
    cachedNotifications = Notifications || null;
  } catch (err: any) {
    console.warn('[NOTIF MODULE] Failed to load native expo-notifications:', err?.message || err);
    cachedNotifications = null;
  }
  isLoaded = true;
  return cachedNotifications;
};

// Initialize foreground notification presentation handler for native platforms (supported in Expo Go & Standalone)
if (Platform.OS !== 'web') {
  try {
    const Notifications = getExpoNotifications();
    if (Notifications && typeof Notifications.setNotificationHandler === 'function') {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
      console.log('[NOTIF HANDLER] Foreground presentation handler initialized successfully');
    }
  } catch (e: any) {
    console.warn('[NOTIF HANDLER] Failed to initialize expo-notifications handler:', e?.message || e);
  }
}

let channelInitPromise: Promise<void> | null = null;
let hasLoggedNotifOutage = false;

const logNotifApiFailure = (label: string, err: any) => {
  const isNetworkOutage = !err?.response;
  if (isNetworkOutage) {
    if (!hasLoggedNotifOutage) {
      hasLoggedNotifOutage = true;
      console.warn(`[NOTIF API] ${label} (backend temporarily unreachable):`, err?.message || err);
    }
    return;
  }
  console.warn(`[NOTIF API] ${label}:`, err?.message || err);
};

const clearNotifOutageState = () => {
  hasLoggedNotifOutage = false;
};

export const notificationService = {
  /**
   * Initializes notification channels on Android.
   * Fully supported in both Expo Go Android and Development Builds.
   * Android 8.0+ (API 26+) and 13+ (API 33+) require notification channels for all local and remote alerts.
   */
  async initNotificationChannelsAsync() {
    if (Platform.OS !== 'android') return;
    if (channelInitPromise) {
      return channelInitPromise;
    }
    channelInitPromise = (async () => {
      try {
        const Notifications = getExpoNotifications();
        if (!Notifications || typeof Notifications.setNotificationChannelAsync !== 'function') {
          console.warn('[NOTIF CHANNELS] setNotificationChannelAsync is unavailable in this environment.');
          return;
        }

        await Notifications.setNotificationChannelAsync('default', {
          name: 'General Updates',
          importance: Notifications.AndroidImportance.DEFAULT,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#3B82F6',
        });

        await Notifications.setNotificationChannelAsync('emergency-alerts', {
          name: 'Emergency Alerts',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 500, 200, 500, 200, 1000],
          enableVibrate: true,
          sound: 'default',
          lightColor: '#B54747',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
          bypassDnd: true,
        });
        console.log('[NOTIF CHANNELS] Android notification channels initialized successfully (default & emergency-alerts)');
      } catch (e: any) {
        channelInitPromise = null;
        console.warn('[NOTIF CHANNELS] Android notification channel setup notice:', e?.message || e);
      }
    })();
    return channelInitPromise;
  },

  /**
   * Requests notification permissions from the user.
   * Required on Android 13+ (API 33+) and iOS for notifications to be presented.
   * Supported in both Expo Go and Development Builds.
   */
  async requestNotificationPermissionsAsync(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      const Notifications = getExpoNotifications();
      if (!Notifications || typeof Notifications.getPermissionsAsync !== 'function') {
        return false;
      }
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted' && typeof Notifications.requestPermissionsAsync === 'function') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      return finalStatus === 'granted';
    } catch (e: any) {
      console.warn('[NOTIF PERMISSIONS] Error requesting notification permissions:', e?.message || e);
      return false;
    }
  },

  /**
   * Triggers an emergency alert:
   * 1. Hardware vibration via React Native core Vibration API (100% supported in Expo Go and Standalone).
   * 2. Local scheduled notification banner on the emergency-alerts channel (supported in Expo Go Android and Standalone).
   */
  triggerEmergencyAlert(title: string, message: string, data?: any) {
    // 1. Mobile hardware vibration via react-native core Vibration API
    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      try {
        const { Vibration } = require('react-native');
        if (Vibration && typeof Vibration.vibrate === 'function') {
          // Single execution of emergency pattern: wait 0ms, vibrate 500ms, pause 200ms, vibrate 500ms, pause 200ms, vibrate 1000ms
          Vibration.vibrate([0, 500, 200, 500, 200, 1000], false);
          console.log('[VIBRATION] Hardware emergency vibration pattern triggered');
        }
      } catch (err: any) {
        console.warn('[VIBRATION ERROR] Failed to trigger hardware vibration:', err?.message || err);
      }
    }

    // 2. Schedule immediate local notification on the 'emergency-alerts' channel (supported in Expo Go & Standalone)
    if (Platform.OS !== 'web') {
      void (async () => {
        try {
          if (Platform.OS === 'android') {
            await this.initNotificationChannelsAsync();
          }
          const Notifications = getExpoNotifications();
          if (Notifications && typeof Notifications.scheduleNotificationAsync === 'function') {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: title || '🚨 CRITICAL EMERGENCY ALERT',
                body: message || 'An emergency civic issue requires immediate response.',
                data: data || {},
                sound: 'default',
                priority: Notifications.AndroidNotificationPriority.MAX,
                categoryIdentifier: 'emergency',
              },
              trigger: Platform.OS === 'android' ? { channelId: 'emergency-alerts' } : null,
            });
          }
        } catch (err: any) {
          console.warn('[LOCAL NOTIF ERROR] Failed to schedule emergency local notification:', err?.message || 'unknown error');
        }
      })();
    }
  },

  /**
   * Halts any active hardware vibration.
   */
  stopEmergencyVibration() {
    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      try {
        const { Vibration } = require('react-native');
        if (Vibration && typeof Vibration.cancel === 'function') {
          Vibration.cancel();
          console.log('[VIBRATION] Emergency vibration cancelled');
        }
      } catch (err: any) {
        console.warn('[VIBRATION ERROR] Failed to cancel vibration:', err?.message || err);
      }
    }
  },

  /**
   * Registers for remote push notifications (requires Development Build with FCM credentials).
   * In Expo Go on Android, remote FCM push tokens are unavailable starting from SDK 53.
   */
  async registerForPushNotificationsAsync(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return null;
    }

    if (isExpoGoAndroid) {
      console.log('[PUSH NOTIF] Remote FCM push notifications require a Development Build (EAS/standalone). Push token registration skipped in Expo Go Android.');
      return null;
    }

    let token: string | null = null;
    try {
      const Notifications = getExpoNotifications();
      if (!Notifications) return null;

      if (Device.isDevice) {
        const granted = await this.requestNotificationPermissionsAsync();
        if (!granted) {
          console.log('[PUSH NOTIF] Push notification permission not granted by user');
          return null;
        }

        const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
        token = (await Notifications.getExpoPushTokenAsync({
          projectId,
        })).data;
      } else {
        console.log('[PUSH NOTIF] Must use physical device for remote push notifications');
        return null;
      }
    } catch (e: any) {
      console.warn('[PUSH NOTIF] Error getting push token (requires Development Build):', e?.message || e);
      return null;
    }

    return token;
  },

  async syncPushToken() {
    try {
      const token = await this.registerForPushNotificationsAsync();
      if (token) {
        await api.post('/users/me/push-token', { token });
      }
    } catch (err: any) {
      console.error('[PUSH NOTIF] Failed to sync push token with server:', err?.message || err);
    }
  },

  async togglePushNotifications(enabled: boolean) {
    try {
      await api.put('/users/me', { push_notifications_enabled: enabled });
      return true;
    } catch (err: any) {
      console.error('[PUSH NOTIF] Failed to toggle notification preferences:', err?.message || err);
      return false;
    }
  },

  async getNotifications() {
    try {
      const response = await api.get('/notifications');
      clearNotifOutageState();
      // Filter out test notifications and transform backend fields to frontend camelCase expectations
      const rawList = Array.isArray(response.data) ? response.data : [];
      const transformed = rawList
        .filter(item => !isTestNotification(item))
        .map(item => ({
          id: item.id,
          title: item.title,
          body: item.message,
          createdAt: item.created_at,
          read: item.is_read,
          type: item.type,
        }));
      return transformed;
    } catch (err: any) {
      logNotifApiFailure('Failed to fetch notifications from backend', err);
      throw err;
    }
  },

  async markAsRead(id: string) {
    try {
      const response = await api.patch(`/notifications/${id}/read`);
      clearNotifOutageState();
      return response.data;
    } catch (err: any) {
      logNotifApiFailure('Failed to mark notification as read', err);
      throw err;
    }
  },

  async markAllNotificationsRead() {
    try {
      const response = await api.post('/notifications/read-all');
      clearNotifOutageState();
      return response.data;
    } catch (err: any) {
      logNotifApiFailure('Failed to mark all notifications as read', err);
      throw err;
    }
  },

  async getUnreadCount() {
    try {
      const response = await api.get<{ count: number }>('/notifications/unread-count');
      clearNotifOutageState();
      return { count: Number(response.data?.count ?? 0) };
    } catch (err: any) {
      logNotifApiFailure('Failed to get unread notifications count', err);
      return { count: 0 };
    }
  }
};
