import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image, Modal, ActivityIndicator, useWindowDimensions, KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenContainer from '../../components/ScreenContainer';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import Input from '../../components/Input';
import Button from '../../components/Button';
import ErrorMessage from '../../components/ErrorMessage';
import { CIVIC_CATEGORIES, ComplaintPriority } from '../../types/complaint';
import { complaintService } from '../../services/complaintService';
import { handleApiError } from '../../services/api';
import { 
  Camera, 
  Image as ImageIcon, 
  Check, 
  ChevronDown, 
  MapPin, 
  Navigation,
  Trash2,
  RotateCcw
} from 'lucide-react-native';
import { MotiView } from 'moti';

export default function ReportComplaint() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width: windowWidth } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && windowWidth >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  const { user } = useAuth();
  const router = useRouter();

  // Responsive Layout Settings
  const horizontalPadding = isDesktopWeb ? 32 : isMobileApp ? 16 : 24;
  const gridGap = isDesktopWeb ? 24 : 16;
  const useTwoColumns = isDesktopWeb;

  // Form Fields State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Road Damage');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [anonymous, setAnonymous] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);

  // UI States
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [priorityModalVisible, setPriorityModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState('');

  // Field Validations
  const [titleError, setTitleError] = useState('');
  const [descriptionError, setDescriptionError] = useState('');
  const [locationError, setLocationError] = useState('');

  // Real Device Location Retrieval
  const handleGetCurrentLocation = async () => {
    setLocationLoading(true);
    setLocationError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission is required to automatically detect your location.');
        setLocationLoading(false);
        return;
      }

      const currentLoc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = currentLoc.coords.latitude;
      const lng = currentLoc.coords.longitude;
      setLatitude(lat);
      setLongitude(lng);

      try {
        const geocode = await Location.reverseGeocodeAsync({
          latitude: lat,
          longitude: lng,
        });

        if (geocode && geocode.length > 0) {
          const item = geocode[0];
          const parts = [
            item.name || item.streetNumber ? `${item.streetNumber || ''} ${item.street || item.name || ''}`.trim() : null,
            item.district || item.subregion,
            item.city,
            item.region,
            item.postalCode,
          ].filter(Boolean);

          if (parts.length > 0) {
            setLocation(parts.join(', '));
          } else {
            setLocation(`Lat: ${lat.toFixed(5)}, Lon: ${lng.toFixed(5)}`);
          }
        } else {
          setLocation(`Lat: ${lat.toFixed(5)}, Lon: ${lng.toFixed(5)}`);
        }
      } catch {
        setLocation(`Lat: ${lat.toFixed(5)}, Lon: ${lng.toFixed(5)}`);
      }
    } catch {
      setLocationError('Unable to detect current location. Please verify GPS settings or enter address manually.');
    } finally {
      setLocationLoading(false);
    }
  };

  // Image Picking
  const pickImageFromGallery = async () => {
    setError('');

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      alert('Media library permissions are required to select photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const selectedUri = result.assets[0].uri;
      setImageUri(selectedUri);
    }
  };

  const takePhoto = async () => {
    setError('');

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      alert('Camera permissions are required to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const selectedUri = result.assets[0].uri;
      setImageUri(selectedUri);
    }
  };

  const validate = () => {
    let isValid = true;
    
    if (!title.trim()) {
      setTitleError('Complaint title is required.');
      isValid = false;
    } else {
      setTitleError('');
    }

    if (!description.trim()) {
      setDescriptionError('Please describe the issue in detail.');
      isValid = false;
    } else {
      setDescriptionError('');
    }

    if (!location.trim()) {
      setLocationError('Incident location or address is required.');
      isValid = false;
    } else {
      setLocationError('');
    }

    return isValid;
  };

  const handleSubmit = async () => {
    setError('');
    if (!validate()) return;
    if (!user) {
      setError('You must be logged in to submit a complaint.');
      return;
    }

    setLoading(true);
    try {
      let finalImageUri = imageUri;
      if (imageUri) {
        try {
          finalImageUri = await complaintService.uploadComplaintImage(imageUri);
        } catch (uploadErr: any) {
          setError(`Image upload failed: ${uploadErr.message}`);
          setLoading(false);
          return;
        }
      }

      await complaintService.createComplaint({
        title: title.trim(),
        description: description.trim(),
        category,
        location: location.trim(),
        latitude,
        longitude,
        priority,
        anonymous,
        imageUri: finalImageUri || undefined,
        userId: user.id,
      });

      alert('Complaint submitted successfully!');
      router.replace('/history');
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]} 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Responsive Centered Form Container */}
          <View style={styles.formContainer}>
            
            {/* Page Header */}
            <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.headerBlock}>
              <Text style={styles.headerTitle}>{t('reportIssue')}</Text>
              <Text style={styles.headerSubtitle}>
                Submit details regarding the civic issue to notify municipal authorities.
              </Text>
            </MotiView>

            {error ? <ErrorMessage message={error} /> : null}

            {/* 1. Complaint Title */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 100 }} style={styles.fieldSection}>
              <Input 
                label={t('Title')}
                placeholder="e.g. Overflowing garbage dump bin"
                value={title}
                onChangeText={(val) => { setTitle(val); if (titleError) setTitleError(''); }}
                error={titleError}
              />
            </MotiView>

            {/* 2. Detailed Description */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 200 }} style={styles.fieldSection}>
              <Input 
                label={t('Description')}
                placeholder="Provide relevant details about the issue so municipal inspectors can understand it better..."
                multiline
                numberOfLines={4}
                value={description}
                onChangeText={(val) => { setDescription(val); if (descriptionError) setDescriptionError(''); }}
                error={descriptionError}
              />
            </MotiView>

            {/* 3. Category & Priority Grid (2-Column on Desktop/Tablet, 1-Column on Mobile) */}
            <MotiView 
              from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 300 }}
              style={[
                styles.gridRow, 
                useTwoColumns ? { flexDirection: 'row', gap: gridGap } : { flexDirection: 'column', gap: 16 }
              ]}
            >
              {/* Category Column */}
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>{t('Category')}</Text>
                <TouchableOpacity 
                  style={styles.dropdownBtn}
                  onPress={() => setCategoryModalVisible(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>{category}</Text>
                  <ChevronDown size={18} color={Colors.secondaryText} />
                </TouchableOpacity>
              </View>

              {/* Priority Column */}
              <View style={styles.gridCol}>
                <Text style={styles.fieldLabel}>Priority</Text>
                <TouchableOpacity 
                  style={styles.dropdownBtn}
                  onPress={() => setPriorityModalVisible(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.dropdownBtnText}>{priority}</Text>
                  <ChevronDown size={18} color={Colors.secondaryText} />
                </TouchableOpacity>
              </View>
            </MotiView>

            {/* 4. Incident Location */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 400 }} style={styles.fieldSection}>
              <View style={styles.locationHeaderRow}>
                <Text style={styles.fieldLabel}>{t('Location')}</Text>
                <TouchableOpacity 
                  style={styles.useLocationBtn} 
                  onPress={handleGetCurrentLocation}
                  disabled={locationLoading}
                  activeOpacity={0.7}
                >
                  {locationLoading ? (
                    <ActivityIndicator size="small" color={Colors.primaryLight} />
                  ) : (
                    <>
                      <Navigation size={14} color={Colors.primaryLight} />
                      <Text style={styles.useLocationText}>Use Current Location</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              <Input 
                placeholder="e.g. Near Plot 45, Green Villa Avenue, Ward 4"
                value={location}
                onChangeText={(val) => { setLocation(val); if (locationError) setLocationError(''); }}
                error={locationError}
                containerStyle={{ marginBottom: 0 }}
              />

              {latitude !== undefined && longitude !== undefined ? (
                <View style={styles.gpsBadgeRow}>
                  <MapPin size={12} color={Colors.success} />
                  <Text style={styles.gpsBadgeText}>
                    GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  </Text>
                </View>
              ) : null}
            </MotiView>

            {/* 5. Evidence Photo */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 500 }} style={styles.fieldSection}>
              <Text style={styles.fieldLabel}>{t('UploadPhoto')}</Text>
              <View style={styles.mediaContainer}>
                {imageUri ? (
                  <View style={styles.previewWrapper}>
                    <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
                    <View style={styles.previewActions}>
                      <TouchableOpacity 
                        style={styles.actionBadgeBtn} 
                        onPress={pickImageFromGallery}
                        activeOpacity={0.8}
                      >
                        <RotateCcw size={14} color="#ffffff" />
                        <Text style={styles.actionBadgeText}>{t('ChangePhoto')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity 
                        style={[styles.actionBadgeBtn, styles.removeBadgeBtn]} 
                        onPress={() => setImageUri(null)}
                        activeOpacity={0.8}
                      >
                        <Trash2 size={14} color="#ffffff" />
                        <Text style={styles.actionBadgeText}>{t('RemovePhoto')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.uploadOptions}>
                    <TouchableOpacity style={styles.uploadBtn} onPress={takePhoto} activeOpacity={0.7}>
                      <Camera size={26} color={Colors.primaryLight} />
                      <Text style={styles.uploadBtnText}>{t('UploadPhoto')}</Text>
                    </TouchableOpacity>

                    <View style={styles.uploadDivider} />

                    <TouchableOpacity style={styles.uploadBtn} onPress={pickImageFromGallery} activeOpacity={0.7}>
                      <ImageIcon size={26} color={Colors.primaryLight} />
                      <Text style={styles.uploadBtnText}>{t('UploadPhoto')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </MotiView>

            {/* 6. Anonymous Toggle */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 600 }}>
              <TouchableOpacity 
                style={styles.checkboxRow}
                onPress={() => setAnonymous(!anonymous)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, anonymous && styles.checkboxActive]}>
                  {anonymous && <Check size={14} color="#ffffff" />}
                </View>
                <Text style={styles.checkboxLabel}>Submit anonymously (protect identity)</Text>
              </TouchableOpacity>
            </MotiView>

            {/* 7. Submit Button */}
            <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', damping: 15, delay: 700 }}>
              <Button 
                title={t('SubmitComplaint')} 
                onPress={handleSubmit} 
                loading={loading}
                style={styles.submitBtn}
              />
            </MotiView>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Selection Modal */}
      <Modal visible={categoryModalVisible} transparent animationType="slide" onRequestClose={() => setCategoryModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('Category')}</Text>
            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {CIVIC_CATEGORIES.map((item) => (
                <TouchableOpacity 
                  key={item} 
                  style={[styles.modalItem, category === item && styles.modalItemActive]}
                  onPress={() => { setCategory(item); setCategoryModalVisible(false); }}
                >
                  <Text style={[styles.modalItemText, category === item && styles.modalItemTextActive]}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Button title={t('Cancel')} onPress={() => setCategoryModalVisible(false)} variant="secondary" style={styles.modalCloseBtn} />
          </View>
        </View>
      </Modal>

      {/* Priority Selection Modal */}
      <Modal visible={priorityModalVisible} transparent animationType="slide" onRequestClose={() => setPriorityModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Priority</Text>
            {['Low', 'Medium', 'High', 'Critical'].map((item) => (
              <TouchableOpacity 
                key={item} 
                style={[styles.modalItem, priority === item && styles.modalItemActive]}
                onPress={() => { setPriority(item as ComplaintPriority); setPriorityModalVisible(false); }}
              >
                <Text style={[styles.modalItemText, priority === item && styles.modalItemTextActive]}>{item}</Text>
              </TouchableOpacity>
            ))}
            <Button title={t('Cancel')} onPress={() => setPriorityModalVisible(false)} variant="secondary" style={styles.modalCloseBtn} />
          </View>
        </View>
      </Modal>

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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingBottom: 60,
  },
  formContainer: {
    width: '100%',
    maxWidth: isDesktop ? 800 : isMobile ? '100%' : 800,
    alignSelf: 'center',
    backgroundColor: isMobile ? 'transparent' : Colors.card,
    borderRadius: isMobile ? 0 : 20,
    borderWidth: isMobile ? 0 : 1,
    borderColor: isMobile ? 'transparent' : Colors.border,
    padding: isDesktop ? 32 : isMobile ? 0 : 24,
    shadowColor: isMobile ? 'transparent' : '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isMobile ? 0 : 0.05,
    shadowRadius: isMobile ? 0 : 12,
    elevation: isMobile ? 0 : 2,
  },
  headerBlock: {
    marginBottom: isDesktop ? 32 : isMobile ? 20 : 24,
  },
  headerTitle: {
    fontSize: isDesktop ? 32 : isMobile ? 24 : 28,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: isDesktop ? 15 : isMobile ? 14 : 14,
    color: Colors.secondaryText,
    lineHeight: 22,
  },
  fieldSection: {
    marginBottom: isDesktop ? 24 : isMobile ? 16 : 20,
    width: '100%',
  },
  fieldLabel: {
    fontSize: isDesktop ? 15 : isMobile ? 14 : 14,
    fontWeight: '600',
    color: Colors.secondaryText,
    marginBottom: isDesktop ? 10 : isMobile ? 6 : 8,
  },
  gridRow: {
    width: '100%',
    marginBottom: isDesktop ? 24 : isMobile ? 16 : 20,
  },
  gridCol: {
    flex: 1,
    minWidth: 0,
  },
  dropdownBtn: {
    height: isDesktop ? 56 : isMobile ? 50 : 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: isDesktop ? 14 : isMobile ? 12 : 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    width: '100%',
  },
  dropdownBtnText: {
    fontSize: isDesktop ? 16 : isMobile ? 15 : 15,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  locationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  useLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  useLocationText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
  gpsBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  gpsBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.success,
  },
  mediaContainer: {
    width: '100%',
    height: isDesktop ? 240 : isMobile ? 200 : 200,
    borderRadius: isDesktop ? 20 : isMobile ? 16 : 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    overflow: 'hidden',
  },
  uploadOptions: {
    flex: 1,
    flexDirection: 'row',
  },
  uploadBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  uploadDivider: {
    width: 1,
    height: '60%',
    alignSelf: 'center',
    backgroundColor: Colors.border,
  },
  uploadBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryLight,
  },
  previewWrapper: {
    flex: 1,
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewActions: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  actionBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  removeBadgeBtn: {
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
  },
  actionBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    marginBottom: isDesktop ? 32 : isMobile ? 24 : 28,
    paddingVertical: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.secondaryText,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkboxLabel: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  submitBtn: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalList: {
    marginBottom: 16,
  },
  modalItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    alignItems: 'center',
  },
  modalItemActive: {
    borderBottomColor: Colors.primaryLight,
  },
  modalItemText: {
    fontSize: 16,
    color: Colors.secondaryText,
  },
  modalItemTextActive: {
    color: Colors.primaryLight,
    fontWeight: '700',
  },
  modalCloseBtn: {
    marginTop: 8,
  },
});
