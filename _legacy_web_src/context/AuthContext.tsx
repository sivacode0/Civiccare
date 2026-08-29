import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiFetch } from '../utils/api';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  ward: string;
  role: 'citizen' | 'admin';
  joinedAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: { name: string; email: string; phone: string; password: string; ward: string }) => Promise<void>;
  requestOtp: (identifier: string, type: 'email' | 'phone', purpose: 'login' | 'signup') => Promise<void>;
  verifyOtp: (
    identifier: string,
    otp: string,
    purpose: 'login' | 'signup',
    extra?: Partial<{ name: string; email: string; phone: string; password: string; ward: string }>,
  ) => Promise<void>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
  isAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('civiccare_user');
    const savedToken = localStorage.getItem('civiccare_token');
    if (saved && savedToken) {
      setUser(JSON.parse(saved));
      setToken(savedToken);
    }
    setLoading(false);
  }, []);

  const saveAuth = (data: { user: User; token: string }) => {
    setUser(data.user);
    setToken(data.token);
    localStorage.setItem('civiccare_user', JSON.stringify(data.user));
    localStorage.setItem('civiccare_token', data.token);
  };

  const login = async (email: string, password: string) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveAuth(data);
  };

  const signup = async (formData: { name: string; email: string; password: string; phone: string; ward: string }) => {
    const response = await apiFetch('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
    saveAuth(response);
  };

  const requestOtp = async (identifier: string, type: 'email' | 'phone', purpose: 'login' | 'signup') => {
    await apiFetch('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ identifier, type, purpose }),
    });
  };

  const verifyOtp = async (
    identifier: string,
    otp: string,
    purpose: 'login' | 'signup',
    extra: Partial<{ name: string; email: string; phone: string; password: string; ward: string }> = {},
  ) => {
    const data = await apiFetch('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ identifier, otp, purpose, ...extra }),
    });
    saveAuth(data);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('civiccare_user');
    localStorage.removeItem('civiccare_token');
  };

  const updateUser = (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    localStorage.setItem('civiccare_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        signup,
        requestOtp,
        verifyOtp,
        logout,
        updateUser,
        isAdmin: user?.role === 'admin',
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
