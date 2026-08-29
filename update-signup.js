const fs = require('fs');
let code = fs.readFileSync('c:/civic__careee/app/signup.tsx', 'utf8');

// 1. Add State
if (!code.includes('const [emailVerified, setEmailVerified] = useState(false);')) {
  code = code.replace(
    'const [focusedField, setFocusedField] = useState<string | null>(null);',
    `const [focusedField, setFocusedField] = useState<string | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpType, setOtpType] = useState<'email' | 'phone'>('email');
  const [otpValue, setOtpValue] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);`
  );
}

// 2. Add API Handlers
if (!code.includes("const handleSendOtp = async (type: 'email' | 'phone') =>")) {
  code = code.replace(
    'const { signup } = useAuth();',
    `const { signup } = useAuth();
  
  const handleSendOtp = async (type: 'email' | 'phone') => {
    if (type === 'email' && !email) return Alert.alert('Error', 'Enter email first');
    if (type === 'phone' && !phone) return Alert.alert('Error', 'Enter phone first');
    setOtpLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/auth/send-signup-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone: phone || '0000000000' })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      
      setOtpType(type);
      setOtpValue('');
      setOtpModalVisible(true);
      Alert.alert('OTP Sent', 'Check your ' + type + ' for the 6-digit OTP (or console logs if testing)');
    } catch (err: any) {
      Alert.alert('Verification Error', err.message);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpValue) return;
    setOtpLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/auth/verify-signup-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone: phone || '0000000000', type: otpType, otp: otpValue })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      
      setOtpModalVisible(false);
      if (otpType === 'email') setEmailVerified(true);
      if (otpType === 'phone') setPhoneVerified(true);
      Alert.alert('Success', data.message);
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message);
    } finally {
      setOtpLoading(false);
    }
  };`
  );
}

// 3. Update RenderField arguments
code = code.replace(
  /options\?: \{\s+keyboardType/g,
  `options?: {
      onVerify?: () => void;
      isVerified?: boolean;
      keyboardType`
);

// 4. Update RenderField logic
code = code.replace(
  /<TextInput\s+value=\{value\}[\s\S]*?\/>/,
  `<TextInput
            value={value}
            onChangeText={onChangeText}
            autoCapitalize={options?.autoCapitalize || 'none'}
            keyboardType={options?.keyboardType || 'default'}
            secureTextEntry={options?.secureTextEntry}
            placeholder={options?.placeholder || ''}
            placeholderTextColor="#334155"
            onFocus={() => setFocusedField(fieldKey)}
            onBlur={() => setFocusedField(null)}
            editable={!options?.isVerified}
            style={[styles.textInput, options?.isVerified && { color: '#10b981' }]}
          />
          {options?.onVerify && !options?.isVerified && (
            <Pressable onPress={options.onVerify} style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
              <Text style={{ color: '#60a5fa', fontSize: 12, fontWeight: '700' }}>Verify</Text>
            </Pressable>
          )}
          {options?.isVerified && (
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
              <CheckCircle size={14} color="#10b981" />
              <Text style={{ color: '#10b981', fontSize: 12, fontWeight: '700', marginLeft: 4 }}>Verified</Text>
            </View>
          )}`
);

// 5. Update renderField calls for email and phone
code = code.replace(
  /\{ keyboardType: 'email-address', placeholder: 'you@example.com' \}/g,
  `{ keyboardType: 'email-address', placeholder: 'you@example.com', onVerify: () => handleSendOtp('email'), isVerified: emailVerified }`
);
code = code.replace(
  /\{ keyboardType: 'phone-pad', placeholder: '9876543210' \}/g,
  `{ keyboardType: 'phone-pad', placeholder: '9876543210', onVerify: () => handleSendOtp('phone'), isVerified: phoneVerified }`
);

// 6. Add Modal for OTP and disable submit
if (!code.includes('import { Modal')) {
  code = code.replace('import {\n  View,', 'import {\n  Modal,\n  View,');
}

if (!code.includes('<Modal visible={otpModalVisible}')) {
  code = code.replace(
    /\{\/\* Footer \*\/\}/,
    `<Modal visible={otpModalVisible} transparent animationType="slide">
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
            <View style={{ backgroundColor: '#0f172a', padding: 24, borderRadius: 24, width: '100%', borderWidth: 1, borderColor: 'rgba(59, 130, 246, 0.3)' }}>
              <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <Shield size={48} color="#60a5fa" />
                <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 16 }}>Verify {otpType === 'email' ? 'Email' : 'Mobile'}</Text>
                <Text style={{ color: '#94a3b8', fontSize: 14, textAlign: 'center', marginTop: 8 }}>Enter the 6-digit OTP sent to your {otpType}.</Text>
              </View>
              <TextInput
                value={otpValue}
                onChangeText={setOtpValue}
                keyboardType="number-pad"
                maxLength={6}
                style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center', padding: 16, borderRadius: 16, marginBottom: 24, letterSpacing: 8 }}
                placeholder="000000"
                placeholderTextColor="#334155"
              />
              <Pressable onPress={handleVerifyOtp} style={{ backgroundColor: '#2563eb', padding: 16, borderRadius: 16, alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{otpLoading ? 'Verifying...' : 'VERIFY OTP'}</Text>
              </Pressable>
              <Pressable onPress={() => setOtpModalVisible(false)} style={{ marginTop: 16, padding: 16, alignItems: 'center' }}>
                <Text style={{ color: '#94a3b8', fontWeight: '700' }}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Footer */}`
  );
}

// 7. Disable Signup button
code = code.replace(
  'disabled={loading}',
  'disabled={loading || !emailVerified || !phoneVerified}'
);
code = code.replace(
  'style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}',
  'style={[styles.primaryButton, (loading || !emailVerified || !phoneVerified) && styles.primaryButtonDisabled]}'
);
code = code.replace(
  /if \(!name \|\| !email \|\| !phone \|\| !password\) \{[\s\S]*?\}/,
  `if (!name || !email || !phone || !password) {
      return Alert.alert('Missing Fields', 'Please fill in all required fields.');
    }
    if (!emailVerified || !phoneVerified) {
      return Alert.alert('Verification Required', 'Please verify both your email and mobile number before creating an account.');
    }`
);

fs.writeFileSync('c:/civic__careee/app/signup.tsx', code);
console.log('Signup UI updated with OTP verification fields.');
