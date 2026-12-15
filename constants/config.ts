import Constants from 'expo-constants';
import { Platform } from 'react-native';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]', '10.0.2.2']);

const isLocalHostUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl);
    return LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase());
  } catch {
    const lower = rawUrl.toLowerCase();
    return (
      lower.includes('://localhost') ||
      lower.includes('://127.0.0.1') ||
      lower.includes('://10.0.2.2')
    );
  }
};

const normalizeBaseUrl = (rawUrl: string): string => rawUrl.trim().replace(/\/+$/, '');

const getApiUrl = (): string => {
  // 1. Highest priority: explicit non-localhost / public API URL (e.g., Cloudflare HTTPS tunnel)
  //    Ensures mobile & web devices on any internet connection use the tunnel URL instead of localhost/LAN.
  const rawEnvApiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (rawEnvApiUrl && rawEnvApiUrl.trim()) {
    const envApiUrl = normalizeBaseUrl(rawEnvApiUrl);
    if (!isLocalHostUrl(envApiUrl)) {
      console.log('[CONFIG] Using configured public API URL:', envApiUrl);
      return envApiUrl;
    }
  }

  // 2. For web when no public URL is configured: use browser's hostname (handles localhost + LAN IP)
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const url = `http://${window.location.hostname}:3001`;
    console.log('[CONFIG] API URL from browser hostname:', url);
    return url;
  }

  // 3. For mobile/Expo Go on LAN: dynamically auto-detect host IP from Expo bundle server
  const hostUri = Constants.expoConfig?.hostUri
    || (Constants.expoConfig as any)?.debuggerHost
    || (Constants as any).manifest?.debuggerHost
    || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost
    || '';
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && !LOCAL_HOSTNAMES.has(host.toLowerCase())) {
      const url = `http://${host}:3001`;
      console.log('[CONFIG] Dynamic API URL from Expo hostUri:', url, '(hostUri:', hostUri + ')');
      return url;
    }
  }

  // 4. Fallback to EXPO_PUBLIC_API_URL even if local when no dynamic LAN host was detected
  if (rawEnvApiUrl && rawEnvApiUrl.trim()) {
    const envApiUrl = normalizeBaseUrl(rawEnvApiUrl);
    console.log('[CONFIG] API URL from EXPO_PUBLIC_API_URL env:', envApiUrl);
    return envApiUrl;
  }

  // 5. Try debuggerHost (works for many Expo Go setups)
  if (Platform.OS !== 'web') {
    const debuggerHost = (Constants.expoConfig as any)?.debuggerHost
      || (Constants as any).manifest?.debuggerHost
      || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost
      || '';
    if (debuggerHost) {
      const host = debuggerHost.split(':')[0];
      if (host && !LOCAL_HOSTNAMES.has(host.toLowerCase())) {
        const url = `http://${host}:3001`;
        console.log('[CONFIG] API URL from debuggerHost:', url, '(debuggerHost:', debuggerHost + ')');
        return url;
      }
    }

    // 6. Try expoGo packagerOpts or other manifest fields
    const manifest2 = (Constants as any).manifest2;
    if (manifest2) {
      const launchAsset = manifest2?.launchAsset?.url || '';
      if (launchAsset) {
        try {
          const parsed = new URL(launchAsset);
          if (parsed.hostname && !LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase())) {
            const url = `http://${parsed.hostname}:3001`;
            console.log('[CONFIG] API URL from manifest2.launchAsset:', url);
            return url;
          }
        } catch (e) {}
      }
    }
  }

  // 7. Default fallback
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

