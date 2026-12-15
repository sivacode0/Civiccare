import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useRouter } from 'expo-router';
import Input from '../components/Input';
import Button from '../components/Button';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorMessage from '../components/ErrorMessage';
import { userService } from '../services/userService';
import { handleApiError } from '../services/api';
import { Config } from '../constants/config';
import WebUserShell from '../components/web/WebUserShell';
import WebAdminShell from '../components/web/admin/WebAdminShell';
import { WebEditProfileView } from '../components/web/WebAccountViews';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  Mail,
  Lock,
  CheckCircle,
} from 'lucide-react-native';

export default function EditProfile() {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { user, setUser } = useAuth();
  const router = useRouter();

  // Form state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email] = useState(user?.email || '');

  // Photo state
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [photoRemoved, setPhotoRemoved] = useState(false);

  // UI state
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [removePhotoDialogVisible, setRemovePhotoDialogVisible] = useState(false);

  useEffect(() => {
    if (user?.profileImage) {
      // Build full URL from the relative path stored in backend
      // Append timestamp to bust React Native's image cache
      const baseUrl = Config.API_URL.replace('/api', '').replace(/\/$/, '');
      const fullUrl = user.profileImage.startsWith('http')
        ? user.profileImage
        : `${baseUrl}${user.profileImage}`;
      setExistingPhotoUrl(`${fullUrl}?v=${Date.now()}`);
    } else {
      setExistingPhotoUrl(null);
    }
  }, [user?.profileImage]);

  const getDisplayPhotoUri = (): string | undefined => {
    if (photoRemoved && !photoUri) return undefined;
    if (photoUri) return photoUri;
    if (existingPhotoUrl) return existingPhotoUrl;
    return undefined;
  };

  const pickImageFromGallery = async () => {
    const result = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!result.granted) {
      Alert.alert('Permission Required', 'Media library access is needed to select a photo.');
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!pickerResult.canceled && pickerResult.assets?.length > 0) {
      setPhotoUri(pickerResult.assets[0].uri);
      setPhotoChanged(true);
      setPhotoRemoved(false);
    }
  };

  const takePhoto = async () => {
    const result = await ImagePicker.requestCameraPermissionsAsync();
    if (!result.granted) {
      Alert.alert('Permission Required', 'Camera access is needed to take a photo.');
      return;
    }

    const pickerResult = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!pickerResult.canceled && pickerResult.assets?.length > 0) {
      setPhotoUri(pickerResult.assets[0].uri);
      setPhotoChanged(true);
      setPhotoRemoved(false);
    }
  };

  const handleRemovePhoto = () => {
    setRemovePhotoDialogVisible(true);
  };

  const confirmRemovePhoto = () => {
    setRemovePhotoDialogVisible(false);
    setPhotoUri(null);
    setExistingPhotoUrl(null);
    setPhotoChanged(true);
    setPhotoRemoved(true);
  };

  const validate = (): boolean => {
    let valid = true;

    if (!name.trim()) {
      setNameError('Full name is required.');
      valid = false;
    } else if (name.trim().length < 2) {
      setNameError('Name must be at least 2 characters.');
      valid = false;
    } else {
      setNameError('');
    }

    if (!phone.trim()) {
      setPhoneError('Phone number is required.');
      valid = false;
    } else if (phone.trim().length < 10) {
      setPhoneError('Enter a valid phone number.');
      valid = false;
    } else {
      setPhoneError('');
    }

    return valid;
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');

    if (!validate()) return;
    if (!user) {
      setError('You must be logged in.');
      return;
    }

    setSaving(true);

    try {
      // 1. Handle profile photo changes
      let updatedUser = user;

      if (photoChanged) {
        if (photoRemoved) {
          // Remove existing photo
          setUploadingPhoto(true);
          try {
            updatedUser = await userService.removeProfileImage(user.id);
          } catch (err) {
            // Non-critical: continue with text update
            console.warn('Failed to remove profile image:', err);
          }
          setUploadingPhoto(false);
        } else if (photoUri) {
          // Upload new photo
          setUploadingPhoto(true);
          try {
            updatedUser = await userService.uploadProfileImage(user.id, photoUri);
          } catch (err) {
            setUploadingPhoto(false);
            // If upload fails, keep previous photo and show error
            setError('Failed to upload photo. Your other profile changes will still be saved.');
          }
          setUploadingPhoto(false);
        }
      }

      // 2. Update text profile fields
      const textUpdated = await userService.updateProfile(user.id, {
        name: name.trim(),
        phone: phone.trim(),
        ward: user.ward,
      });

      // Merge the latest data (image URL from photo upload + text fields)
      const finalUser = {
        ...textUpdated,
        profileImage: updatedUser.profileImage,
      };

      setUser(finalUser);
      setSuccess('Profile updated successfully');
      setPhotoChanged(false);
      setPhotoRemoved(false);
      setPhotoUri(null);  // Clear local blob URI so existingPhotoUrl (from server) takes over

      // Navigate back after short delay
      setTimeout(() => {
        router.push('/(tabs)/profile');
      }, 1200);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setSaving(false);
      setUploadingPhoto(false);
    }
  };

  const displayPhotoUri = getDisplayPhotoUri();

  if (Platform.OS === 'web') {
    const Shell = user?.role?.toLowerCase() === 'admin' ? WebAdminShell : WebUserShell;
    return (
      <Shell>
        <WebEditProfileView
          user={user}
          name={name}
          setName={setName}
          nameError={nameError}
          clearNameError={() => setNameError('')}
          phone={phone}
          setPhone={setPhone}
          phoneError={phoneError}
          clearPhoneError={() => setPhoneError('')}
          email={email}
          displayPhotoUri={displayPhotoUri ?? null}
          pickImageFromGallery={pickImageFromGallery}
          takePhoto={takePhoto}
          handleRemovePhoto={handleRemovePhoto}
          removePhotoDialogVisible={removePhotoDialogVisible}
          confirmRemovePhoto={confirmRemovePhoto}
          cancelRemovePhoto={() => setRemovePhotoDialogVisible(false)}
          saving={saving}
          error={error}
          success={success}
          handleSave={handleSave}
          onBack={() => router.push('/(tabs)/profile')}
          Colors={Colors}
        />
      </Shell>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        {/* Header Bar */}
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile')}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <ArrowLeft size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Photo Section */}
          <View style={styles.photoSection}>
            <View style={styles.avatarWrapper}>
              {uploadingPhoto ? (
                <View style={[styles.avatarCircle, { backgroundColor: Colors.secondaryCard }]}>
                  <ActivityIndicator size="large" color={Colors.primaryLight} />
                </View>
              ) : displayPhotoUri ? (
                <Image
                  source={{ uri: displayPhotoUri }}
                  style={styles.avatarCircle}
                  resizeMode="cover"
                />
              ) : (
                <Avatar name={user?.name} size={100} />
              )}

              {/* Camera Badge */}
              <TouchableOpacity
                style={styles.cameraBadge}
                onPress={pickImageFromGallery}
                activeOpacity={0.8}
              >
                <Camera size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Photo Action Buttons */}
            <View style={styles.photoActions}>
              <TouchableOpacity
                style={styles.photoActionBtn}
                onPress={takePhoto}
                activeOpacity={0.7}
              >
                <Camera size={16} color={Colors.primaryLight} />
                <Text style={styles.photoActionText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.photoActionBtn}
                onPress={pickImageFromGallery}
                activeOpacity={0.7}
              >
                <ImageIcon size={16} color={Colors.primaryLight} />
                <Text style={styles.photoActionText}>Gallery</Text>
              </TouchableOpacity>

              {(displayPhotoUri) && (
                <TouchableOpacity
                  style={[styles.photoActionBtn, styles.removePhotoBtn]}
                  onPress={handleRemovePhoto}
                  activeOpacity={0.7}
                >
                  <Trash2 size={16} color={Colors.error} />
                  <Text style={[styles.photoActionText, { color: Colors.error }]}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Success / Error Messages */}
          {success ? (
            <View style={styles.successBanner}>
              <CheckCircle size={16} color={Colors.success} />
              <Text style={styles.successText}>{success}</Text>
            </View>
          ) : null}

          {error ? <ErrorMessage message={error} /> : null}

          {/* Form Fields */}
          <View style={styles.formSection}>
            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (nameError) setNameError('');
              }}
              error={nameError}
              autoCapitalize="words"
            />

            <Input
              label="Phone Number"
              placeholder="Enter your phone number"
              value={phone}
              onChangeText={(val) => {
                setPhone(val);
                if (phoneError) setPhoneError('');
              }}
              error={phoneError}
              keyboardType="phone-pad"
            />

            {/* Email - Read Only */}
            <View style={styles.readOnlyFieldContainer}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <View style={styles.readOnlyField}>
                <Mail size={18} color={Colors.secondaryText} />
                <Text style={styles.readOnlyValue} numberOfLines={1}>{email}</Text>
                <Lock size={14} color={Colors.secondaryText} />
              </View>
              <Text style={styles.readOnlyHint}>
                Email is your account identity and cannot be changed here. Contact support for email changes.
              </Text>
            </View>
          </View>

          {/* Save Button */}
          <Button
            title="Save Changes"
            onPress={handleSave}
            loading={saving}
            loadingLabel="Saving..."
            style={styles.saveBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Remove Photo Confirmation Dialog */}
      <ConfirmDialog
        visible={removePhotoDialogVisible}
        title="Remove profile photo?"
        message="Are you sure you want to remove your profile photo?"
        confirmText="Remove"
        cancelText="Cancel"
        isDestructive
        onConfirm={confirmRemovePhoto}
        onCancel={() => setRemovePhotoDialogVisible(false)}
      />
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: Colors.background,
    },
    keyboardView: {
      flex: 1,
    },
    headerBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: Colors.secondaryCard,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: Colors.text,
    },
    headerSpacer: {
      width: 40,
    },
    scrollContent: {
      paddingHorizontal: 24,
      paddingVertical: 24,
      paddingBottom: 60,
      alignItems: 'center',
      maxWidth: 600,
      alignSelf: 'center',
      width: '100%',
    },
    photoSection: {
      alignItems: 'center',
      marginBottom: 28,
      width: '100%',
    },
    avatarWrapper: {
      position: 'relative',
      marginBottom: 16,
    },
    avatarCircle: {
      width: 100,
      height: 100,
      borderRadius: 50,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    cameraBadge: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: Colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 3,
      borderColor: Colors.background,
    },
    photoActions: {
      flexDirection: 'row',
      gap: 12,
      flexWrap: 'wrap',
      justifyContent: 'center',
    },
    photoActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: Colors.secondaryCard,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    removePhotoBtn: {
      borderColor: 'rgba(239, 68, 68, 0.2)',
      backgroundColor: 'rgba(239, 68, 68, 0.05)',
    },
    photoActionText: {
      fontSize: 13,
      fontWeight: '700',
      color: Colors.primaryLight,
    },
    successBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: 'rgba(34, 197, 94, 0.08)',
      borderWidth: 1,
      borderColor: 'rgba(34, 197, 94, 0.2)',
      borderRadius: 12,
      padding: 14,
      marginBottom: 16,
      width: '100%',
    },
    successText: {
      fontSize: 14,
      fontWeight: '700',
      color: Colors.success,
      flex: 1,
    },
    formSection: {
      width: '100%',
      marginBottom: 8,
    },
    fieldLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.secondaryText,
      marginBottom: 8,
    },
    readOnlyFieldContainer: {
      width: '100%',
      marginBottom: 16,
    },
    readOnlyField: {
      height: 52,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.secondaryCard,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: Colors.border,
      paddingHorizontal: 16,
      gap: 10,
      opacity: 0.8,
    },
    readOnlyValue: {
      flex: 1,
      fontSize: 15,
      color: Colors.secondaryText,
      fontWeight: '600',
    },
    readOnlyHint: {
      fontSize: 12,
      color: Colors.secondaryText,
      marginTop: 6,
      lineHeight: 16,
      fontWeight: '500',
    },
    saveBtn: {
      width: '100%',
    },
  });
