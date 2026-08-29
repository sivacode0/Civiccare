import { Platform } from 'react-native';
import { getStorageItem } from './storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:3001/api' : 'http://localhost:3001/api');

/**
 * Helper to perform API requests to the backend.
 * It automatically adds an Authorization header when a token is present in the auth context.
 *
 * @param endpoint - API endpoint relative to the `/api` base, e.g. `/auth/login`.
 * @param options - Fetch options (method, headers, body, etc.).
 */
export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = await getStorageItem('civiccare_token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // Attempt to parse error JSON; fallback to status text.
    let errorMsg = response.statusText;
    try {
      const errData = await response.json();
      errorMsg = errData.error || JSON.stringify(errData);
    } catch (_) {}
    throw new Error(errorMsg);
  }

  // If response has no content (e.g., 204), return null.
  if (response.status === 204) return null;
  return response.json();
}
