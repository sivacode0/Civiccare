import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Config } from '../constants/config';

// Create Axios Instance
export const api = axios.create({
  baseURL: Config.API_URL,
  timeout: 15000, // 15s timeout accommodates Cloudflare quick tunnel round-trips
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Auth Token
api.interceptors.request.use(
  async (config) => {
    const token = Platform.OS === 'web'
      ? await AsyncStorage.getItem('auth_token')
      : await SecureStore.getItemAsync('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Prevent browser caching for GET requests on Web
    if (config.method?.toLowerCase() === 'get') {
      config.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
      config.headers['Pragma'] = 'no-cache';
      config.headers['Expires'] = '0';
      // Also append a cache-busting timestamp parameter
      config.params = { ...config.params, _t: Date.now() };
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Helper to format Axios errors to readable messages
export const handleApiError = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const axiosError = err as AxiosError<{ message?: string; detail?: string | { msg: string }[] }>;
    const requestUrl = axiosError.config?.url || 'unknown URL';
    const baseUrl = axiosError.config?.baseURL || Config.API_URL;
    
    if (!axiosError.response) {
      // Network error / timeout
      if (axiosError.code === 'ECONNABORTED') {
        return `Timeout connecting to ${baseUrl} (${requestUrl})`;
      }
      return `Network Error: ${axiosError.message} (Is ${baseUrl} reachable?)`;
    }

    const data = axiosError.response.data;
    
    // FastAPI validation details or standard Express error messages
    if (data) {
      if (typeof data.detail === 'string') {
        return `[HTTP ${axiosError.response.status}] ${data.detail}`;
      }
      if (Array.isArray(data.detail)) {
        return `[HTTP ${axiosError.response.status}] ${data.detail.map(d => d.msg || JSON.stringify(d)).join(', ')}`;
      }
      if (data.message) {
        return `[HTTP ${axiosError.response.status}] ${data.message}`;
      }
    }
    
    return `HTTP ${axiosError.response.status}: ${axiosError.message}`;
  }
  
  return err instanceof Error ? err.message : 'An unexpected error occurred.';
};
