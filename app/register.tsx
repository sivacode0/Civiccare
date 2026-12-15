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

export default function Register() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktopWeb = isWeb && width >= 768;
  const isMobileApp = !isDesktopWeb;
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
      const emailLower = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailLower)) {
        setEmailError('Please enter a valid email address.');
        isValid = false;
      } else if (!emailLower.endsWith('@gmail.com')) {
        setEmailError('Citizen registration only accepts Google accounts ending in @gmail.com.');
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
          
          {/* Header Brand */}
          <View style={styles.brandContainer}>
            <CivicCareLogo
              size={isDesktopWeb ? 54 : 46}
              layout="vertical"
              showWordmark={true}
              showTagline={true}
            />
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Register as a citizen to report and track civic issues</Text>
            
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
              label="Email Address (Gmail)"
              placeholder="e.g. siva@gmail.com"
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
    paddingHorizontal: isDesktop ? 0 : 20,
    paddingVertical: 28,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: isDesktop ? 24 : 16,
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
  title: {
    fontSize: isDesktop ? 22 : 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.secondaryText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  btn: {
    width: '100%',
    marginTop: 8,
    marginBottom: 18,
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signInText: {
    fontSize: 13,
    color: Colors.secondaryText,
  },
  signInLink: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
});
