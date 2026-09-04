import * as Device from 'expo-device';
import type * as NotificationsType from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from './api';

const isExpoGoAndroid =
  Platform.OS === 'android' &&
  Constants.executionEnvironment === 'storeClient';

if (!isExpoGoAndroid) {
  try {
    const Notifications = require('expo-notifications') as typeof NotificationsType;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (e) {
    console.warn('Failed to initialize expo-notifications handler:', e);
  }
}

export const notificationService = {
  async registerForPushNotificationsAsync() {
    const isExpoGoAndroidVal = Constants.executionEnvironment === 'storeClient' && Platform.OS === 'android';
    if (isExpoGoAndroidVal) {
      console.log('Push notifications are safely disabled in Expo Go Android (SDK 53+).');
      return null;
    }

    let token;

    try {
      const Notifications = require('expo-notifications') as typeof NotificationsType;

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted') {
          return null; // Permission denied gracefully
        }
        
        const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
        
        token = (await Notifications.getExpoPushTokenAsync({
          projectId,
        })).data;
      } else {
        console.log('Must use physical device for Push Notifications');
        return null;
      }
    } catch (e) {
      console.log("Error getting push token", e);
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
    } catch (err) {
      console.error('Failed to sync push token', err);
    }
  },
  
  async togglePushNotifications(enabled: boolean) {
    try {
      await api.put('/users/me', { push_notifications_enabled: enabled });
      return true;
    } catch (err) {
      console.error('Failed to toggle notifications', err);
      return false;
    }
  },

  async getNotifications() {
    try {
      const response = await api.get('/notifications');
      // Transform backend fields (snake_case) to frontend camelCase expectations
      const transformed = (response.data as any[]).map(item => ({
        id: item.id,
        title: item.title,
        body: item.message,
        createdAt: item.created_at,
        read: item.is_read,
        type: item.type,
      }));
      return transformed;
    } catch (err) {
      console.error('Failed to get notifications', err);
      throw err;
    }
  },

  async markAsRead(id: string) {
    try {
      const response = await api.patch(`/notifications/${id}/read`);
      return response.data;
    } catch (err) {
      console.error('Failed to mark notification as read', err);
      throw err;
    }
  },

  async markAllNotificationsRead() {
    try {
      const response = await api.post('/notifications/read-all');
      return response.data;
    } catch (err) {
      console.error('Failed to mark all notifications as read', err);
      throw err;
    }
  },

  async getUnreadCount() {
    try {
      const response = await api.get('/notifications/unread-count');
      return response.data;
    } catch (err) {
      console.error('Failed to get unread notifications count', err);
      throw err;
    }
  }
};
