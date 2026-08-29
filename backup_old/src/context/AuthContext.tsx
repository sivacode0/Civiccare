import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../utils/supabase';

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
    type: 'email' | 'phone',
    purpose: 'login' | 'signup',
    extra?: Partial<{ name: string; email: string; phone: string; password: string; ward: string }>,
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
  isAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (data) {
        setUser({
          id: data.id,
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          ward: data.ward || '',
          role: data.role || 'citizen',
          joinedAt: data.created_at,
        });
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setToken(session.access_token);
        fetchProfile(session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        setToken(session.access_token);
        await fetchProfile(session.user.id);
      } else {
        setUser(null);
        setToken(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signup = async (formData: { name: string; email: string; password: string; phone: string; ward: string }) => {
    const { error } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        data: {
          name: formData.name,
          phone: formData.phone,
          ward: formData.ward,
          role: 'citizen'
        }
      }
    });
    if (error) throw error;
  };

  const requestOtp = async (identifier: string, type: 'email' | 'phone', purpose: 'login' | 'signup') => {
    if (type === 'email') {
      const { error } = await supabase.auth.signInWithOtp({ email: identifier });
      if (error) throw error;
    } else {
      const { error } = await supabase.auth.signInWithOtp({ phone: identifier });
      if (error) throw error;
    }
  };

  const verifyOtp = async (
    identifier: string,
    otp: string,
    type: 'email' | 'phone',
    purpose: 'login' | 'signup',
    extra: Partial<{ name: string; email: string; phone: string; password: string; ward: string }> = {},
  ) => {
    let error;
    if (type === 'email') {
      const res = await supabase.auth.verifyOtp({ email: identifier, token: otp, type: 'email' });
      error = res.error;
    } else {
      const res = await supabase.auth.verifyOtp({ phone: identifier, token: otp, type: 'sms' });
      error = res.error;
    }
    if (error) throw error;
    
    // If it's a new signup via OTP, update profile since metadata isn't set
    if (purpose === 'signup' && extra.name) {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        await supabase.from('profiles').update({
          name: extra.name,
          phone: extra.phone,
          ward: extra.ward,
        }).eq('id', data.user.id);
      }
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setToken(null);
  };

  const updateUser = async (data: Partial<User>) => {
    if (!user) return;
    const { error } = await supabase.from('profiles').update(data).eq('id', user.id);
    if (error) throw error;
    setUser({ ...user, ...data });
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
