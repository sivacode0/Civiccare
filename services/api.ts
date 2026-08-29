import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Config } from '../constants/config';

// Create Axios Instance
export const api = axios.create({
  baseURL: Config.API_URL,
  timeout: 10000, // 10s timeout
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
    
    if (!axiosError.response) {
      // Network error / timeout
      if (axiosError.code === 'ECONNABORTED') {
        return 'Connection timed out. Please check your internet connection.';
      }
      return 'Unable to connect to server.';
    }

    const data = axiosError.response.data;
    
    // FastAPI validation details or standard Express error messages
    if (data) {
      if (typeof data.detail === 'string') {
        return data.detail;
      }
      if (Array.isArray(data.detail)) {
        return data.detail.map(d => d.msg || JSON.stringify(d)).join(', ');
      }
      if (data.message) {
        return data.message;
      }
    }
    
    switch (axiosError.response.status) {
      case 400: return 'Bad request. Please check the inputs.';
      case 401: return 'Unauthorized. Please login again.';
      case 403: return 'Access denied.';
      case 404: return 'Resource not found.';
      case 500: return 'Internal server error. Please try again later.';
      default: return `Request failed with status code ${axiosError.response.status}`;
    }
  }
  
  return err instanceof Error ? err.message : 'An unexpected error occurred.';
};
