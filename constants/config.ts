import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getApiUrl = (): string => {
  // 1. Check if EXPO_PUBLIC_API_URL environment variable is set
  const envApiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envApiUrl) {
    return envApiUrl;
  }

  // 2. For web: auto-detect current browser host (e.g. localhost or 172.24.25.228)
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:3001`;
  }

  // 3. Auto-detect from Expo's hostUri (set in LAN mode for Expo Go)
  const hostUri = Constants.expoConfig?.hostUri || '';
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3001`;
    }
  }

  // 4. For native devices, try debuggerHost
  if (Platform.OS !== 'web') {
    const debuggerHost = (Constants.expoConfig as any)?.debuggerHost
      || (Constants as any).manifest?.debuggerHost
      || '';
    if (debuggerHost) {
      const host = debuggerHost.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `http://${host}:3001`;
      }
    }
  }

  // 5. Default fallback — works for web/emulator on same machine
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001';
  }
  return 'http://127.0.0.1:3001';
};

export const Config = {
  API_URL: getApiUrl(),
  IS_DEV: __DEV__,
};
