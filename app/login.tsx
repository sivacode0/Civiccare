import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/Input';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import CivicCareLogo from '../components/CivicCareLogo';
import { useRouter } from 'expo-router';
import { handleApiError } from '../services/api';

export default function Login() {
  const { colors: Colors, theme } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const isMobileApp = !isDesktopWeb;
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
      const user = await login(email.trim().toLowerCase(), password);
      if (user?.role === 'admin') {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      const errorMsg = handleApiError(err);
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
          
          {/* Header Brand — A1 Classic Logo */}
          <View style={styles.brandContainer}>
            <CivicCareLogo
              size={isDesktopWeb ? 64 : 52}
              layout="vertical"
              showWordmark={true}
              showTagline={true}
            />
          </View>

          {/* Form Content */}
          <View style={styles.formContainer}>
            <Text style={styles.formHeader}>{t('Welcome') || 'Sign In'}</Text>
            
            {generalError ? <ErrorMessage message={generalError} /> : null}

            <Input 
              label={t('Email')}
              placeholder="e.g. citizen@example.com"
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
    paddingHorizontal: isDesktop ? 0 : 20,
    paddingVertical: 28,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: isDesktop ? 28 : 20,
  },
  formContainer: {
    width: '100%',
    maxWidth: isDesktop ? 460 : '100%',
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: isDesktop ? 32 : 20,
  },
  formHeader: {
    fontSize: isDesktop ? 22 : 20,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 20,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: -4,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primaryLight,
  },
  signInBtn: {
    width: '100%',
    height: 48,
    borderRadius: 10,
    marginBottom: 20,
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signUpText: {
    fontSize: 13,
    color: Colors.secondaryText,
  },
  signUpLink: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
});
