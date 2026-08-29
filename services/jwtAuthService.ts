import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const jwtAuthService = {
  async saveToken(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem('auth_token', token);
    } else {
      await SecureStore.setItemAsync('auth_token', token);
    }
  },

  async getToken(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem('auth_token');
    }
    return await SecureStore.getItemAsync('auth_token');
  },

  async removeToken(): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem('auth_token');
    } else {
      await SecureStore.deleteItemAsync('auth_token');
    }
  },

  isTokenExpired(token: string): boolean {
    if (!token) return true;
    try {
      // Decode JWT payload locally
      const parts = token.split('.');
      if (parts.length !== 3) return false; // Not a standard JWT, treat as simulation token (no expiration)
      
      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64').toString('utf8')
      );
      if (payload.exp) {
        const now = Math.floor(Date.now() / 1000);
        return payload.exp < now;
      }
    } catch (e) {}
    return false;
  },

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    if (!token) return false;
    return !this.isTokenExpired(token);
  }
};
