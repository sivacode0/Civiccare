import React, { useState, useRef } from 'react';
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
import WebReportView from '../../components/web/WebReportView';
import * as Clipboard from 'expo-clipboard';
import { 
  Camera, 
  Image as ImageIcon, 
  Check, 
  ChevronDown, 
  MapPin, 
  Navigation,
  Trash2,
  RotateCcw,
  Copy,
  ShieldAlert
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
  const [anonymousSuccessVisible, setAnonymousSuccessVisible] = useState(false);
  const [anonymousRefNumber, setAnonymousRefNumber] = useState('');
  const [anonymousToken, setAnonymousToken] = useState('');
  const [hasCopiedKey, setHasCopiedKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState('');
  const submittingRef = useRef(false);
  const draftKeyRef = useRef<string | null>(null);
  const draftFingerprintRef = useRef('');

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
            item.name,
            item.street,
            item.subregion,
            item.district,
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

  const handleImageSelected = (selectedUri: string) => {
    setImageUri(selectedUri);
  };

  // Image Picking
  const pickImageFromGallery = async () => {
    setError('');

    if (Platform.OS !== 'web') {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        alert('Media library permissions are required to select photos.');
        return;
      }
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: Platform.OS !== 'web',
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
          setError('Selected image exceeds the 10MB maximum limit. Please choose a smaller photo.');
          return;
        }
        handleImageSelected(asset.uri);
      }
    } catch (err: any) {
      console.warn('[IMAGE PICKER] Failed to pick image:', err);
      setError('Failed to open image picker. Please try again.');
    }
  };

  const takePhoto = async () => {
    setError('');

    if (Platform.OS === 'web') {
      return pickImageFromGallery();
    }

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      alert('Camera permissions are required to take photos.');
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
          setError('Captured photo exceeds the 10MB limit.');
          return;
        }
        handleImageSelected(asset.uri);
      }
    } catch (err: any) {
      console.warn('[CAMERA] Failed to capture photo:', err);
      setError('Failed to capture photo. Please select from gallery.');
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
    if (loading || submittingRef.current) return;
    setError('');
    if (!validate()) return;
    if (!user) {
      setError('You must be logged in to submit a complaint.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const fingerprint = JSON.stringify([user.id, title.trim(), description.trim(), category, location.trim(), priority, anonymous, imageUri || '']);
      if (!draftKeyRef.current || draftFingerprintRef.current !== fingerprint) {
        draftKeyRef.current = `sub-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
        draftFingerprintRef.current = fingerprint;
      }

      let finalImageUri = imageUri;
      if (imageUri) {
        try {
          finalImageUri = await complaintService.uploadComplaintImage(imageUri);
        } catch (uploadErr: any) {
          setError(`Image upload failed: ${uploadErr.message}`);
          return;
        }
      }

      const created = await complaintService.createComplaint({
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
        idempotency_key: draftKeyRef.current,
      });
      draftKeyRef.current = null;
      draftFingerprintRef.current = '';

      if (anonymous && created.tracking_token && created.complaint_number) {
        await complaintService.saveAnonymousRecord({
          complaint_number: created.complaint_number,
          tracking_token: created.tracking_token,
          title: title.trim(),
          category,
          createdAt: new Date().toISOString(),
        });
        setAnonymousRefNumber(created.complaint_number);
        setAnonymousToken(created.tracking_token);
        setHasCopiedKey(false);
        setAnonymousSuccessVisible(true);
      } else {
        alert('Complaint submitted successfully!');
        router.replace('/(tabs)/history');
      }
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <WebReportView
        t={t}
        Colors={Colors}
        router={router}
        title={title}
        setTitle={setTitle}
        titleError={titleError}
        clearTitleError={() => setTitleError('')}
        description={description}
        setDescription={setDescription}
        descriptionError={descriptionError}
        clearDescriptionError={() => setDescriptionError('')}
        category={category}
        setCategory={setCategory}
        priority={priority}
        setPriority={setPriority}
        location={location}
        setLocation={setLocation}
        locationError={locationError}
        clearLocationError={() => setLocationError('')}
        latitude={latitude}
        longitude={longitude}
        locationLoading={locationLoading}
        handleGetCurrentLocation={handleGetCurrentLocation}
        imageUri={imageUri}
        setImageUri={setImageUri}
        pickImageFromGallery={pickImageFromGallery}
        takePhoto={takePhoto}
        anonymous={anonymous}
        setAnonymous={setAnonymous}
        loading={loading}
        error={error}
        handleSubmit={handleSubmit}
        categoryModalVisible={categoryModalVisible}
        setCategoryModalVisible={setCategoryModalVisible}
        priorityModalVisible={priorityModalVisible}
        setPriorityModalVisible={setPriorityModalVisible}
        anonymousSuccessVisible={anonymousSuccessVisible}
        anonymousRefNumber={anonymousRefNumber}
        anonymousToken={anonymousToken}
        copiedToast={hasCopiedKey}
        copyRefAndToken={async () => {
          await Clipboard.setStringAsync(`Complaint Ref: ${anonymousRefNumber}\nTracking Key: ${anonymousToken}`);
          setHasCopiedKey(true);
        }}
        onCloseAnonymousSuccess={() => {
          setAnonymousSuccessVisible(false);
          router.replace('/(tabs)/history');
        }}
      />
    );
  }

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
                disabled={loading}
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

      {/* Anonymous Report Tracking Key Confirmation Modal */}
      <Modal visible={anonymousSuccessVisible} transparent animationType="fade" onRequestClose={() => { setAnonymousSuccessVisible(false); router.replace('/(tabs)/history'); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 500 }]}>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary + '1A', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <ShieldAlert size={28} color={Colors.primary} />
              </View>
              <Text style={styles.modalTitle}>Anonymous Report Submitted</Text>
              <Text style={{ fontSize: 13, color: Colors.secondaryText, textAlign: 'center', marginTop: 4, lineHeight: 18 }}>
                Your identity was not recorded with this report. A secure tracking key has been stored on this device so you can monitor progress in your History tab.
              </Text>
            </View>

            <View style={{ backgroundColor: Colors.background, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: Colors.border, marginBottom: 16 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.secondaryText, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                Complaint Reference #
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.primary, marginBottom: 12 }}>
                {anonymousRefNumber}
              </Text>

              <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.secondaryText, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                Private Tracking Key
              </Text>
              <Text style={{ fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: Colors.text, backgroundColor: Colors.card, padding: 8, borderRadius: 6, borderWidth: 1, borderColor: Colors.border }} numberOfLines={2} selectable>
                {anonymousToken}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
              <TouchableOpacity
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card }}
                onPress={async () => {
                  await Clipboard.setStringAsync(`Complaint Ref: ${anonymousRefNumber}\nTracking Key: ${anonymousToken}`);
                  setHasCopiedKey(true);
                }}
                activeOpacity={0.7}
              >
                <Copy size={16} color={hasCopiedKey ? Colors.success : Colors.text} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: hasCopiedKey ? Colors.success : Colors.text }}>
                  {hasCopiedKey ? 'Copied to Clipboard!' : 'Copy Key'}
                </Text>
              </TouchableOpacity>
            </View>

            <Button
              title="View in History"
              onPress={() => {
                setAnonymousSuccessVisible(false);
                router.replace('/(tabs)/history');
              }}
              style={{ marginTop: 8 }}
            />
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
