import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { User } from '../types/user';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { notificationService } from '../services/notificationService';
import { api } from '../services/api';

const getTokenHelper = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return await AsyncStorage.getItem('auth_token');
  }
  return await SecureStore.getItemAsync('auth_token');
};

const setTokenHelper = async (token: string): Promise<void> => {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem('auth_token', token);
  } else {
    await SecureStore.setItemAsync('auth_token', token);
  }
};

const deleteTokenHelper = async (): Promise<void> => {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem('auth_token');
  } else {
    await SecureStore.deleteItemAsync('auth_token');
  }
};

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  onboardingCompleted: boolean;
  login: (email: string, password: string) => Promise<User | null>;
  register: (name: string, email: string, phone: string, password: string, ward: string) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  updateProfile: (name: string, email: string, phone: string, ward: string) => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = await getTokenHelper();
        const storedOnboarding = await AsyncStorage.getItem('civiccare_onboarding_done');

        if (storedOnboarding === 'true') {
          setOnboardingCompleted(true);
        }

        if (storedToken) {
          api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
          try {
            const response = await api.get('/users/me');
            setUser(response.data);
            setToken(storedToken);
            
            // Sync push token silently
            if (Platform.OS !== 'web') {
              notificationService.syncPushToken();
            }
          } catch (error: any) {
            console.error('Auth session restoration error:', error.message || error);
            
            // Only clear session if the server explicitly rejected the token (401/403) 
            // or the user no longer exists in the DB (404)
            const isAuthFailure = error.response && [401, 403, 404].includes(error.response.status);
            
            if (isAuthFailure) {
              console.warn('Session expired or invalid. Logging out.');
              await deleteTokenHelper();
              delete api.defaults.headers.common['Authorization'];
              setUser(null);
              setToken(null);
            }
          }
        }
      } catch (error) {
        console.error('Error restoring auth session:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authService.login(email, password);
    if (data.token && data.user) {
      await setTokenHelper(data.token);
      
      // Update header and state
      api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setToken(data.token);
      setUser(data.user);
      
      // Sync push token after login
      if (Platform.OS !== 'web') {
        notificationService.syncPushToken();
      }
      return data.user;
    }
    return null;
  };

  const register = async (name: string, email: string, phone: string, password: string, ward: string) => {
    setLoading(true);
    try {
      await authService.register(name, email, phone, password, ward);
    } finally {
      setLoading(false);
    }
  };

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('civiccare_onboarding_done', 'true');
      setOnboardingCompleted(true);
    } catch (e) {
      console.error('Failed to save onboarding state:', e);
    }
  };

  const updateProfile = async (name: string, email: string, phone: string, ward: string) => {
    if (!user) throw new Error('Not authenticated');
    setLoading(true);
    try {
      const updatedUser = await userService.updateProfile(user.id, { name, email, phone, ward });
      setUser(updatedUser);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await deleteTokenHelper();
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      onboardingCompleted, 
      login, 
      register, 
      logout, 
      completeOnboarding,
      updateProfile,
      setUser 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
