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
import { handleApiError } from '../services/api';

export default function Register() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ward, setWard] = useState('Ward 7'); // Default ward for citizens

  // Error States
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const router = useRouter();

  const validate = () => {
    let isValid = true;

    // Full Name
    if (!name.trim()) {
      setNameError('Full name is required.');
      isValid = false;
    } else {
      setNameError('');
    }

    // Email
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

    // Phone
    if (!phone.trim()) {
      setPhoneError('Phone number is required.');
      isValid = false;
    } else {
      const phoneRegex = /^\+?[0-9]{10,14}$/;
      if (!phoneRegex.test(phone.replace(/\s+/g, ''))) {
        setPhoneError('Please enter a valid phone number.');
        isValid = false;
      } else {
        setPhoneError('');
      }
    }

    // Password strength check
    if (!password) {
      setPasswordError('Password is required.');
      isValid = false;
    } else {
      // Must be at least 8 chars, contain 1 upper, 1 lower, 1 number, 1 special char
      const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!pwdRegex.test(password)) {
        setPasswordError('Password must contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.');
        isValid = false;
      } else {
        setPasswordError('');
      }
    }

    // Confirm Password
    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password.');
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match.');
      isValid = false;
    } else {
      setConfirmPasswordError('');
    }

    return isValid;
  };

  const handleRegister = async () => {
    setGeneralError('');
    if (!validate()) return;

    setLoading(true);
    try {
      await register(
        name.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        password,
        ward
      );
      // Navigate to OTP verification page for registration flow
      router.replace({
        pathname: '/verify-otp',
        params: { email: email.trim().toLowerCase(), flow: 'register' }
      });
    } catch (err) {
      setGeneralError(handleApiError(err));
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
          
          <View style={styles.formContainer}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Register to start reporting civic issues</Text>
            
            {generalError ? <ErrorMessage message={generalError} /> : null}

            <Input 
              label="Full Name"
              placeholder="e.g. Siva Sai"
              autoCapitalize="words"
              value={name}
              onChangeText={setName}
              error={nameError}
            />

            <Input 
              label="Email Address"
              placeholder="e.g. siva@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              error={emailError}
            />

            <Input 
              label="Phone Number"
              placeholder="e.g. 9876543210"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              error={phoneError}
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

            <Input 
              label="Confirm Password"
              placeholder="••••••••"
              secureTextEntry
              autoCapitalize="none"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              error={confirmPasswordError}
            />

            <Button 
              title="Create Account" 
              onPress={handleRegister} 
              loading={loading}
              loadingLabel="Sending OTP..."
              style={styles.btn}
            />

            <View style={styles.signInRow}>
              <Text style={styles.signInText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.7}>
                <Text style={styles.signInLink}>Sign In</Text>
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
    paddingHorizontal: isDesktop ? 0 : isMobile ? 16 : 24,
    paddingVertical: 40,
  },
  formContainer: {
    width: '100%',
    maxWidth: isDesktop ? 500 : isMobile ? '100%' : 460,
    alignSelf: 'center',
    backgroundColor: isMobile ? 'transparent' : Colors.card,
    borderRadius: isMobile ? 0 : 20,
    borderWidth: isMobile ? 0 : 1,
    borderColor: isMobile ? 'transparent' : Colors.border,
    padding: isDesktop ? 32 : isMobile ? 8 : 24,
    shadowColor: isMobile ? 'transparent' : '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isMobile ? 0 : 0.2,
    shadowRadius: isMobile ? 0 : 12,
    elevation: isMobile ? 0 : 6,
  },
  title: {
    fontSize: isDesktop ? 32 : isMobile ? 24 : 26,
    fontWeight: '900',
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: isDesktop ? 14 : isMobile ? 13 : 14,
    color: Colors.secondaryText,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: isDesktop ? 32 : isMobile ? 24 : 24,
  },
  btn: {
    width: '100%',
    marginTop: 10,
    marginBottom: 20,
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInText: {
    fontSize: 14,
    color: Colors.secondaryText,
  },
  signInLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
});
