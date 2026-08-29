import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Shield, Eye, EyeOff, ArrowRight, Mail, Lock, User, Phone, MapPin, Globe } from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';

interface AuthForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  ward: string;
  otp: string;
}

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialMode = (params.mode as 'login' | 'signup' | 'otp') || 'login';
  
  const { login, signup, requestOtp, verifyOtp, user } = useAuth();
  
  const [mode, setMode] = useState<'login' | 'signup' | 'otp'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [otpPending, setOtpPending] = useState(false);
  const [otpTarget, setOtpTarget] = useState<'email' | 'phone'>('email');
  const [form, setForm] = useState<AuthForm>({ name: '', email: '', phone: '', password: '', ward: '', otp: '' });

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      router.replace('/');
    }
  }, [user]);

  const handleModeChange = (newMode: 'login' | 'signup' | 'otp') => {
    setMode(newMode);
    setOtpPending(false);
    setForm(prev => ({ ...prev, otp: '' }));
  };

  const getIdentifier = () => {
    return otpTarget === 'email' ? form.email.trim() : form.phone.trim();
  };

  const handleSendOtp = async () => {
    const identifier = getIdentifier();
    if (!identifier) {
      return Alert.alert('Error', `Enter your ${otpTarget === 'email' ? 'email address' : 'phone number'}`);
    }

    setLoading(true);
    try {
      const purpose = mode === 'signup' ? 'signup' : 'login';
      await requestOtp(identifier, otpTarget, purpose);
      setOtpPending(true);
      Alert.alert('OTP Sent', `OTP sent to your ${otpTarget === 'email' ? 'email address' : 'phone number'}.`);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Unable to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!form.otp.trim()) {
      return Alert.alert('Error', 'Enter the OTP code');
    }

    const identifier = getIdentifier();
    if (!identifier) {
      return Alert.alert('Error', `Enter your ${otpTarget === 'email' ? 'email address' : 'phone number'}`);
    }

    setLoading(true);
    try {
      await verifyOtp(identifier, form.otp.trim(), otpTarget, mode === 'signup' ? 'signup' : 'login', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        ward: form.ward,
      });
      Alert.alert('Success', 'Verified successfully.');
      router.replace('/');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    if (mode === 'otp') {
      return handleVerifyOtp();
    }

    if (mode === 'signup') {
      if (!form.name || !form.email || !form.password) {
        return Alert.alert('Error', 'Please fill in all required fields.');
      }
      setLoading(true);
      try {
        await signup({ ...form });
        Alert.alert('Success', 'Account created! You can now sign in (or verify your email if required).');
        setMode('login');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Registration failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Standard Login
    if (!form.email || !form.password) {
      return Alert.alert('Error', 'Enter email and password');
    }
    setLoading(true);
    try {
      await login(form.email, form.password);
      router.replace('/');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-[#050508]"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        
        {/* Header */}
        <View className="items-center mb-8">
          <View className="w-14 h-14 rounded-2xl bg-red-600 flex items-center justify-center mb-5">
            <Shield size={28} color="#ffffff" />
          </View>
          <Text className="text-3xl font-black text-white tracking-tight mb-1">CivicCare</Text>
          <Text className="text-sm text-slate-500">Smart City Management</Text>
        </View>

        {/* Card */}
        <View className="bg-white/5 rounded-3xl overflow-hidden border border-white/10">
          
          {/* Tabs */}
          <View className="flex-row bg-black/30 border-b border-white/5 p-1.5">
            {(['login', 'signup', 'otp'] as const).map(m => (
              <Pressable
                key={m}
                onPress={() => handleModeChange(m)}
                className={`flex-1 py-3 rounded-2xl items-center ${mode === m ? 'bg-white/10' : ''}`}
              >
                <Text className={`text-sm font-semibold tracking-wide ${mode === m ? 'text-white' : 'text-slate-500'}`}>
                  {m === 'login' ? 'Sign In' : m === 'signup' ? 'Create' : 'OTP Login'}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Form */}
          <View className="p-6 space-y-4">
            
            {mode === 'signup' && (
              <View className="space-y-4 mb-4">
                <View className="relative w-full h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4">
                  <User size={16} color="#64748b" />
                  <TextInput
                    value={form.name}
                    onChangeText={(t) => setForm({ ...form, name: t })}
                    placeholder="Full Name"
                    placeholderTextColor="#64748b"
                    className="flex-1 ml-3 text-white h-full"
                  />
                </View>
                <View className="flex-row gap-3">
                  <View className="relative flex-1 h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4">
                    <Phone size={16} color="#64748b" />
                    <TextInput
                      value={form.phone}
                      onChangeText={(t) => setForm({ ...form, phone: t })}
                      placeholder="Mobile"
                      placeholderTextColor="#64748b"
                      className="flex-1 ml-3 text-white h-full"
                    />
                  </View>
                  <View className="relative flex-1 h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4">
                    <MapPin size={16} color="#64748b" />
                    <TextInput
                      value={form.ward}
                      onChangeText={(t) => setForm({ ...form, ward: t })}
                      placeholder="Ward No."
                      placeholderTextColor="#64748b"
                      className="flex-1 ml-3 text-white h-full"
                    />
                  </View>
                </View>
              </View>
            )}

            {mode === 'otp' && (
              <View className="flex-row gap-2 mb-4">
                <Pressable onPress={() => setOtpTarget('email')} className={`flex-1 py-2 rounded-2xl items-center ${otpTarget === 'email' ? 'bg-white/10' : 'bg-transparent'}`}>
                   <Text className={`text-sm font-semibold ${otpTarget === 'email' ? 'text-white' : 'text-slate-500'}`}>Email OTP</Text>
                </Pressable>
                <Pressable onPress={() => setOtpTarget('phone')} className={`flex-1 py-2 rounded-2xl items-center ${otpTarget === 'phone' ? 'bg-white/10' : 'bg-transparent'}`}>
                   <Text className={`text-sm font-semibold ${otpTarget === 'phone' ? 'text-white' : 'text-slate-500'}`}>Phone OTP</Text>
                </Pressable>
              </View>
            )}

            {(mode !== 'otp' || otpTarget === 'email') && (
              <View className="relative w-full h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4 mb-4">
                <Mail size={16} color="#64748b" />
                <TextInput
                  value={form.email}
                  onChangeText={(t) => setForm({ ...form, email: t })}
                  placeholder="Email Address"
                  placeholderTextColor="#64748b"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  className="flex-1 ml-3 text-white h-full"
                />
              </View>
            )}

            {(mode === 'otp' && otpTarget === 'phone') && (
              <View className="relative w-full h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4 mb-4">
                <Phone size={16} color="#64748b" />
                <TextInput
                  value={form.phone}
                  onChangeText={(t) => setForm({ ...form, phone: t })}
                  placeholder="Phone Number"
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                  className="flex-1 ml-3 text-white h-full"
                />
              </View>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <View className="relative w-full h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4 mb-4">
                <Lock size={16} color="#64748b" />
                <TextInput
                  value={form.password}
                  onChangeText={(t) => setForm({ ...form, password: t })}
                  placeholder={mode === 'login' ? 'Password' : 'Create Password'}
                  placeholderTextColor="#64748b"
                  secureTextEntry={!showPass}
                  className="flex-1 ml-3 text-white h-full"
                />
                <Pressable onPress={() => setShowPass(!showPass)}>
                  {showPass ? <EyeOff size={16} color="#64748b" /> : <Eye size={16} color="#64748b" />}
                </Pressable>
              </View>
            )}

            {mode === 'otp' && otpPending && (
              <View className="relative w-full h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4 mb-4">
                <Lock size={16} color="#64748b" />
                <TextInput
                  value={form.otp}
                  onChangeText={(t) => setForm({ ...form, otp: t })}
                  placeholder="Enter OTP Code"
                  placeholderTextColor="#64748b"
                  className="flex-1 ml-3 text-white h-full"
                />
              </View>
            )}

            {mode === 'otp' && !otpPending ? (
              <Pressable onPress={handleSendOtp} disabled={loading} className="w-full h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                 {loading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Send OTP</Text>}
              </Pressable>
            ) : mode === 'otp' && otpPending ? (
              <View className="flex-row gap-3">
                <Pressable onPress={handleVerifyOtp} disabled={loading} className="flex-1 h-12 rounded-2xl bg-red-600 flex items-center justify-center">
                  {loading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Verify OTP</Text>}
                </Pressable>
                <Pressable onPress={() => setOtpPending(false)} className="flex-1 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                  <Text className="text-white font-bold">Cancel</Text>
                </Pressable>
              </View>
            ) : null}

            {(mode === 'login' || mode === 'signup') && (
              <Pressable onPress={submit} disabled={loading} className={`w-full h-12 rounded-2xl flex-row items-center justify-center gap-2 ${loading ? 'bg-white/10' : 'bg-red-600'}`}>
                {loading ? <ActivityIndicator color="#fff" /> : (
                  <>
                    <Text className="text-white font-bold">{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
                    <ArrowRight size={16} color="#fff" />
                  </>
                )}
              </Pressable>
            )}

          </View>
        </View>

        <View className="mt-8 items-center">
           <Text className="text-[10px] uppercase tracking-widest text-slate-500 mb-4">or continue with</Text>
           <View className="flex-row gap-4 w-full">
             <Pressable onPress={() => Alert.alert('Info', 'Social login coming soon')} className="flex-1 h-12 rounded-2xl bg-white/5 border border-white/10 flex-row items-center justify-center gap-2">
                <Globe size={16} color="#94a3b8" />
                <Text className="text-slate-300 font-semibold text-sm">Google</Text>
             </Pressable>
             <Pressable onPress={() => Alert.alert('Info', 'Social login coming soon')} className="flex-1 h-12 rounded-2xl bg-white/5 border border-white/10 flex-row items-center justify-center gap-2">
                <Globe size={16} color="#94a3b8" />
                <Text className="text-slate-300 font-semibold text-sm">Gov ID</Text>
             </Pressable>
           </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}
