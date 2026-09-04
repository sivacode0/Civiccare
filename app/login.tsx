import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/Input';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import { useRouter } from 'expo-router';
import { MapPin, Sparkles } from 'lucide-react-native';
import { handleApiError } from '../services/api';

export default function Login() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Validation States
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const router = useRouter();

  const validate = () => {
    let isValid = true;
    
    // Email Validation
    if (!email.trim()) {
      setEmailError('Email address is required.');
      isValid = false;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setEmailError('Please enter a valid email address.');
        isValid = false;
      } else {
        setEmailError('');
      }
    }

    // Password Validation
    if (!password) {
      setPasswordError('Password is required.');
      isValid = false;
    } else {
      setPasswordError('');
    }

    return isValid;
  };

  const handleLogin = async () => {
    setGeneralError('');
    if (!validate()) return;

    setLoading(true);
    try {
      console.log('[LOGIN] Attempting login to API:', require('../constants/config').Config.API_URL);
      const user = await login(email.trim().toLowerCase(), password);
      if (user?.role === 'admin') {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      const errorMsg = handleApiError(err);
      console.error('[LOGIN ERROR]', errorMsg);
      setGeneralError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Header Brand */}
          <View style={styles.brandContainer}>
            <View style={styles.logoBg}>
              <MapPin size={32} color="#ffffff" />
              <View style={styles.sparkle}>
                <Sparkles size={16} color="#FACC15" />
              </View>
            </View>
            <Text style={styles.title}>CivicCare</Text>
            <Text style={styles.subtitle}>Smart AI-Powered Civic Complaint Management</Text>
          </View>

          {/* Form Content */}
          <View style={styles.formContainer}>
            <Text style={styles.formHeader}>{t('Welcome')}</Text>
            
            {generalError ? <ErrorMessage message={generalError} /> : null}

            <Input 
              label={t('Email')}
              placeholder="e.g. siva@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              error={emailError}
            />

            <Input 
              label="Password"
              placeholder="••••••••"
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              error={passwordError}
            />

            {/* Forgot Password Link */}
            <TouchableOpacity 
              onPress={() => router.push('/forgot-password')} 
              style={styles.forgotBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.forgotText}>{t('ForgotPassword')}</Text>
            </TouchableOpacity>

            {/* Submit Button */}
            <Button 
              title={t('Login')} 
              onPress={handleLogin} 
              loading={loading}
              style={styles.signInBtn}
            />

            {/* Sign Up Redirect */}
            <View style={styles.signUpContainer}>
              <Text style={styles.signUpText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/register')} activeOpacity={0.7}>
                <Text style={styles.signUpLink}>{t('Register')}</Text>
              </TouchableOpacity>
            </View>
          </View>
          
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any, isDesktop = false, isMobile = false) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: isDesktop ? 0 : isMobile ? 16 : 20,
    paddingVertical: 32,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: isDesktop ? 32 : isMobile ? 24 : 28,
  },
  logoBg: {
    width: isDesktop ? 80 : isMobile ? 56 : 64,
    height: isDesktop ? 80 : isMobile ? 56 : 64,
    borderRadius: isDesktop ? 24 : isMobile ? 16 : 20,
    backgroundColor: Colors.primary || '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: isDesktop ? 16 : isMobile ? 10 : 12,
    shadowColor: Colors.primary || '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  sparkle: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.surface || '#1E293B',
    borderRadius: 10,
    padding: 2,
  },
  title: {
    fontSize: isDesktop ? 32 : isMobile ? 24 : 28,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: isDesktop ? 14 : isMobile ? 12 : 13,
    fontWeight: '500',
    color: Colors.secondaryText,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  formContainer: {
    width: '100%',
    maxWidth: isDesktop ? 500 : isMobile ? '100%' : 460,
    alignSelf: 'center',
    backgroundColor: isMobile ? 'transparent' : Colors.card,
    borderRadius: isMobile ? 0 : 24,
    borderWidth: isMobile ? 0 : 1,
    borderColor: isMobile ? 'transparent' : Colors.border,
    padding: isDesktop ? 32 : isMobile ? 8 : 24,
    shadowColor: isMobile ? 'transparent' : '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isMobile ? 0 : 0.1,
    shadowRadius: isMobile ? 0 : 16,
    elevation: isMobile ? 0 : 4,
  },
  formHeader: {
    fontSize: isDesktop ? 24 : isMobile ? 20 : 22,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: isDesktop ? 24 : isMobile ? 16 : 20,
    textAlign: 'center',
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: isDesktop ? 24 : isMobile ? 16 : 20,
    marginTop: -4,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  signInBtn: {
    width: '100%',
    height: isDesktop ? 56 : isMobile ? 48 : 52,
    backgroundColor: '#2563EB',
    borderRadius: isDesktop ? 16 : isMobile ? 12 : 14,
    marginBottom: isDesktop ? 24 : isMobile ? 16 : 20,
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signUpText: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    color: '#64748B',
  },
  signUpLink: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    fontWeight: '700',
    color: '#2563EB',
  },
});
