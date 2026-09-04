import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getApiUrl = (): string => {
  // 1. Check EXPO_PUBLIC_API_URL environment variable (set by devManager.js or .env)
  const envApiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envApiUrl) {
    console.log('[CONFIG] API URL from EXPO_PUBLIC_API_URL env:', envApiUrl);
    return envApiUrl;
  }

  // 2. For web: use browser's hostname (handles localhost + LAN IP)
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const url = `http://${window.location.hostname}:3001`;
    console.log('[CONFIG] API URL from browser hostname:', url);
    return url;
  }

  // 3. Auto-detect from Expo's hostUri (Expo Go in LAN mode)
  const hostUri = Constants.expoConfig?.hostUri || '';
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      const url = `http://${host}:3001`;
      console.log('[CONFIG] API URL from expoConfig.hostUri:', url, '(hostUri:', hostUri + ')');
      return url;
    }
  }

  // 4. Try debuggerHost (works for many Expo Go setups)
  if (Platform.OS !== 'web') {
    const debuggerHost = (Constants.expoConfig as any)?.debuggerHost
      || (Constants as any).manifest?.debuggerHost
      || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost
      || '';
    if (debuggerHost) {
      const host = debuggerHost.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        const url = `http://${host}:3001`;
        console.log('[CONFIG] API URL from debuggerHost:', url, '(debuggerHost:', debuggerHost + ')');
        return url;
      }
    }

    // 5. Try expoGo packagerOpts or other manifest fields
    const manifest2 = (Constants as any).manifest2;
    if (manifest2) {
      const launchAsset = manifest2?.launchAsset?.url || '';
      if (launchAsset) {
        try {
          const parsed = new URL(launchAsset);
          if (parsed.hostname && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
            const url = `http://${parsed.hostname}:3001`;
            console.log('[CONFIG] API URL from manifest2.launchAsset:', url);
            return url;
          }
        } catch (e) {}
      }
    }
  }

  // 6. Default fallback
  if (Platform.OS === 'android') {
    console.warn('[CONFIG] FALLBACK: Using 10.0.2.2:3001 (emulator). If on physical device, set EXPO_PUBLIC_API_URL!');
    return 'http://10.0.2.2:3001';
  }
  console.warn('[CONFIG] FALLBACK: Using 127.0.0.1:3001');
  return 'http://127.0.0.1:3001';
};

export const Config = {
  API_URL: getApiUrl(),
  IS_DEV: __DEV__,
};

console.log(`[NETWORK] Platform=${Platform.OS} | API_URL=${Config.API_URL}`);

