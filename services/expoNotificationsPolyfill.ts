import { Platform } from 'react-native';

/**
 * Polyfill for Expo SDK 57 `expo-notifications` on Android Expo Go:
 *
 * Upstream Expo Issue #52175:
 * In Expo Go Android, the native module `ExpoTopicSubscriptionModule` (FCM topic subscription)
 * is not registered in the prebuilt Expo Go APK. Because `expo-notifications` unconditionally evaluates
 * `requireNativeModule('ExpoTopicSubscriptionModule')` at import time, this throws an unhandled
 * "Cannot find native module 'ExpoTopicSubscriptionModule'" error, causing the entire module import
 * to evaluate to undefined and crashing `setNotificationChannelAsync`.
 *
 * `expo-modules-core` checks `globalThis.expo?.modules?.[moduleName]` before throwing.
 * Providing a stub in `globalThis.expo.modules.ExpoTopicSubscriptionModule` allows `expo-notifications`
 * to initialize successfully so that ALL supported local notification features:
 * - notification channels (`setNotificationChannelAsync`)
 * - local scheduling (`scheduleNotificationAsync`)
 * - foreground notification presentation handler (`setNotificationHandler`)
 * - badge counts (`getBadgeCountAsync`, `setBadgeCountAsync`)
 * - response listeners (`addNotificationResponseReceivedListener`)
 * remain fully operational in Expo Go Android.
 *
 * Remote push notifications (FCM tokens & topic subscription) still require a Development Build.
 */
export function ensureExpoNotificationsPolyfill() {
  if (Platform.OS !== 'android') return;
  try {
    const g = (typeof globalThis !== 'undefined' ? globalThis : global) as any;
    if (!g.expo) g.expo = {};
    if (!g.expo.modules) g.expo.modules = {};
    if (!g.expo.modules.ExpoTopicSubscriptionModule) {
      g.expo.modules.ExpoTopicSubscriptionModule = {
        name: 'ExpoTopicSubscriptionModule',
        subscribeToTopicAsync: async () => {
          console.warn('[NOTIF POLYFILL] FCM topic subscription requires a Development Build (EAS / npx expo run:android).');
          return null;
        },
        unsubscribeFromTopicAsync: async () => {
          console.warn('[NOTIF POLYFILL] FCM topic unsubscription requires a Development Build (EAS / npx expo run:android).');
          return null;
        },
        addListener: () => {},
        removeListeners: () => {},
      };
      console.log('[NOTIF POLYFILL] ExpoTopicSubscriptionModule stub registered for Android Expo Go');
    }
  } catch (err: any) {
    console.warn('[NOTIF POLYFILL] Failed to register ExpoTopicSubscriptionModule polyfill:', err?.message || err);
  }
}

// Execute immediately when this module is imported
ensureExpoNotificationsPolyfill();

