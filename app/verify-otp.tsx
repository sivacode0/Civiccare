import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/Input';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { authService } from '../services/authService';
import { handleApiError } from '../services/api';
import { ArrowLeft, Clock } from 'lucide-react-native';

export default function VerifyOTP() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { email, flow } = useLocalSearchParams<{ email: string; flow?: string }>();
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  
  // Countdown Timer
  const [countdown, setCountdown] = useState(60);
  const router = useRouter();

  useEffect(() => {
    if (countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  const maskEmail = (emailStr: string) => {
    if (!emailStr) return '';
    const parts = emailStr.split('@');
    if (parts.length !== 2) return emailStr;
    const [name, domain] = parts;
    if (name.length <= 1) {
      return `${name}***@${domain}`;
    }
    return `${name[0]}***@${domain}`;
  };

  const handleVerify = async () => {
    setGeneralError('');
    setOtpError('');

    if (!otp.trim()) {
      setOtpError('OTP code is required.');
      return;
    }

    if (otp.trim().length !== 6) {
      setOtpError('OTP must be a 6-digit code.');
      return;
    }

    setLoading(true);
    try {
      const targetEmail = email || '';
      if (flow === 'register') {
        await authService.verifyRegisterOTP(targetEmail, otp.trim());
        alert('Email verified successfully! Your CivicCare account has been created.');
        router.replace('/login');
      } else {
        await authService.verifyOTP(targetEmail, otp.trim());
        // On success, redirect to reset-password and pass the email and OTP
        router.push({
          pathname: '/reset-password',
          params: { email: targetEmail, otp: otp.trim() }
        });
      }
    } catch (err) {
      setGeneralError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setGeneralError('');
    setResendLoading(true);
    try {
      const targetEmail = email || '';
      if (flow === 'register') {
        await authService.resendRegisterOTP(targetEmail);
      } else {
        await authService.forgotPassword(targetEmail);
      }
      setCountdown(60); // Reset timer
      alert('OTP code sent successfully. Check your email inbox.');
    } catch (err) {
      setGeneralError(handleApiError(err));
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          <TouchableOpacity 
            onPress={() => router.back()} 
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <ArrowLeft size={24} color={Colors.text} />
          </TouchableOpacity>
 
          <View style={styles.formContainer}>
            <Text style={styles.title}>Verify Email</Text>
            <Text style={styles.subtitle}>Enter the 6-digit OTP sent to your email: {maskEmail(email || '')}</Text>
            
            {generalError ? <ErrorMessage message={generalError} /> : null}
 
            <Input 
              label="6-digit OTP"
              placeholder="e.g. 123456"
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
              error={otpError}
            />
 
            <Button 
              title="VERIFY OTP" 
              onPress={handleVerify} 
              loading={loading}
              style={styles.btn}
            />
 
            {/* Countdown / Resend Option */}
            <View style={styles.timerRow}>
              {countdown > 0 ? (
                <View style={styles.countdownContainer}>
                  <Clock size={16} color={Colors.secondaryText} />
                  <Text style={styles.countdownText}>Resend OTP in {countdown}s</Text>
                </View>
              ) : (
                <View style={styles.resendRow}>
                  <Text style={styles.resendText}>Didn't receive a code? </Text>
                  <TouchableOpacity onPress={handleResend} disabled={resendLoading} activeOpacity={0.7}>
                    <Text style={styles.resendLink}>Resend OTP</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
 
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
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
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  backBtn: {
    position: 'absolute',
    top: 40,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  formContainer: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 24,
  },
  btn: {
    width: '100%',
    marginTop: 10,
  },
  timerRow: {
    marginTop: 20,
    alignItems: 'center',
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countdownText: {
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '500',
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resendText: {
    fontSize: 14,
    color: Colors.secondaryText,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
});
