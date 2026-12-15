import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image, Modal, ActivityIndicator, useWindowDimensions, KeyboardAvoidingView, ScrollView, Alert } from 'react-native';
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
import { MotiView } from 'moti';
import { Camera, Image as ImageIcon, ChevronDown, Check, MapPin, RotateCcw, Trash2 } from 'lucide-react-native';
import { WebEmergencyReportView } from '../../components/web/WebSupportingViews';

// Define emergency specific categories (example list)
const EMERGENCY_CATEGORIES = [
  'Fire',
  'Medical',
  'Police',
  'Road Accident',
  'Flood',
  'Power Outage',
  'Gas Leak',
  'Other Emergency',
];

export default function EmergencyReport() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width: windowWidth } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && windowWidth >= 768;
  const styles = React.useMemo(() => getStyles(Colors, isDesktopWeb, isMobileApp), [Colors, isDesktopWeb, isMobileApp]);

  const { user } = useAuth();
  const router = useRouter();

  // Form state
  const [category, setCategory] = useState<string>(EMERGENCY_CATEGORIES[0]);
  const [description, setDescription] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successNumber, setSuccessNumber] = useState<string>('');
  const [categoryModalVisible, setCategoryModalVisible] = useState<boolean>(false);
  const [confirmModalVisible, setConfirmModalVisible] = useState<boolean>(false);
  const [locationLoading, setLocationLoading] = useState<boolean>(false);
  const submittingRef = useRef<boolean>(false);
  const draftKeyRef = useRef<string | null>(null);
  const draftFingerprintRef = useRef<string>('');

  // ---------------------------------------------------------------------
  // Location handling – mirrors the implementation in report.tsx
  // ---------------------------------------------------------------------
  const handleGetCurrentLocation = async () => {
    setLocationLoading(true);
    setError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is required to automatically detect your location.');
        return;
      }
      const currentLoc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const lat = currentLoc.coords.latitude;
      const lng = currentLoc.coords.longitude;
      setLatitude(lat);
      setLongitude(lng);

      try {
        const geocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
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
      setError('Unable to detect current location. Please verify GPS settings or enter address manually.');
    } finally {
      setLocationLoading(false);
    }
  };

  // ---------------------------------------------------------------------
  // Photo handling – reuse report.tsx implementation
  // ---------------------------------------------------------------------
  const pickImageFromGallery = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Media library permissions are required to select photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Camera permissions are required to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  // ---------------------------------------------------------------------
  // Validation and submission
  // ---------------------------------------------------------------------
  const validate = () => {
    if (!description.trim()) {
      setError('Description is required.');
      return false;
    }
    if (!location.trim()) {
      setError('Location is required.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (loading || submittingRef.current) return; // synchronous guard against rapid double-tap
    setError('');
    if (!validate()) return;
    if (!user) {
      setError('You must be logged in to submit an emergency report.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const fingerprint = JSON.stringify([user.id, category, description.trim(), location.trim(), imageUri || '']);
      if (!draftKeyRef.current || draftFingerprintRef.current !== fingerprint) {
        draftKeyRef.current = `emg-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
        draftFingerprintRef.current = fingerprint;
      }

      // Upload photo if present – reuse upload method from service
      let finalImageUri = imageUri;
      if (imageUri) {
        try {
          finalImageUri = await complaintService.uploadComplaintImage(imageUri);
        } catch (uploadErr: any) {
          setError(`Image upload failed: ${uploadErr.message}`);
          return;
        }
      }

      const response = await complaintService.createEmergencyReport({
        title: `Emergency: ${category}`,
        description: description.trim(),
        category,
        location: location.trim(),
        latitude,
        longitude,
        // priority will be forced server‑side; use enum value to satisfy TS
        priority: 'High' as any,
        anonymous: false,
        imageUri: finalImageUri || undefined,
        userId: user.id,
        idempotency_key: draftKeyRef.current,
      });
      draftKeyRef.current = null;
      draftFingerprintRef.current = '';
      setSuccessNumber((response as any).complaint_number);

    } catch (err) {
      setError(handleApiError(err));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleResetForNewEmergency = () => {
    draftKeyRef.current = null;
    draftFingerprintRef.current = '';
    setDescription('');
    setLocation('');
    setLatitude(undefined);
    setLongitude(undefined);
    setImageUri(null);
    setError('');
    setSuccessNumber('');
  };

  const handlePressSubmit = () => {
    if (loading || submittingRef.current) return;
    setError('');
    if (!validate()) return;
    setConfirmModalVisible(true);
  };

  // ---------------------------------------------------------------------
  // Render UI
  // ---------------------------------------------------------------------
  if (Platform.OS === 'web') {
    return (
      <WebEmergencyReportView
        Colors={Colors}
        router={router}
        categories={EMERGENCY_CATEGORIES}
        category={category}
        setCategory={setCategory}
        description={description}
        setDescription={setDescription}
        location={location}
        setLocation={setLocation}
        latitude={latitude}
        longitude={longitude}
        locationLoading={locationLoading}
        handleGetCurrentLocation={handleGetCurrentLocation}
        imageUri={imageUri}
        setImageUri={setImageUri}
        pickImageFromGallery={pickImageFromGallery}
        loading={loading}
        error={error}
        successNumber={successNumber}
        handleResetForNewEmergency={handleResetForNewEmergency}
        handlePressSubmit={handlePressSubmit}
        categoryModalVisible={categoryModalVisible}
        setCategoryModalVisible={setCategoryModalVisible}
        confirmModalVisible={confirmModalVisible}
        setConfirmModalVisible={setConfirmModalVisible}
        handleConfirmedSubmit={handleSubmit}
      />
    );
  }

  if (successNumber) {
    return (
      <ScreenContainer>
        <View style={styles.successContainer}>
          <Text style={styles.successTitle}>🚨 Emergency Report Submitted</Text>
          <Text style={styles.successMessage}>Your emergency report has been transmitted to city services. Reference Number:</Text>
          <Text style={styles.complaintNumber}>{successNumber}</Text>
          <Button title="Report Another Emergency" onPress={handleResetForNewEmergency} style={styles.successBtn} />
          <Button title="View History" onPress={() => router.replace('/history')} variant="secondary" style={styles.successBtn} />
          <Button title="Back to Home" onPress={() => router.replace('/')} variant="secondary" style={styles.successBtn} />
        </View>
      </ScreenContainer>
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
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: isDesktopWeb ? 32 : isMobileApp ? 0 : 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formContainer}>
            {/* Header */}
            <MotiView from={{ opacity: 0, translateY: -10 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300 }} style={styles.headerBlock}>
              <Text style={styles.headerTitle}>🚨 Emergency Report</Text>
              <View style={styles.warningAlertBox}>
                <Text style={styles.warningAlertText}>SHORT WARNING: Use this only for urgent situations requiring immediate attention.</Text>
              </View>
            </MotiView>

            {error ? <ErrorMessage message={error} /> : null}

            {/* Category Selector */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 100 }} style={styles.fieldSection}>
              <Text style={styles.fieldLabel}>Emergency Type / Category</Text>
              <TouchableOpacity style={styles.dropdownBtn} onPress={() => setCategoryModalVisible(true)} activeOpacity={0.7}>
                <Text style={styles.dropdownBtnText} numberOfLines={1}>{category}</Text>
                <ChevronDown size={18} color={Colors.secondaryText} />
              </TouchableOpacity>
            </MotiView>

            {/* Description */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 200 }} style={styles.fieldSection}>
              <Text style={styles.fieldLabel}>Short Description</Text>
              <Input
                placeholder="Provide urgent details of the emergency..."
                multiline
                numberOfLines={4}
                value={description}
                onChangeText={setDescription}
              />
            </MotiView>

            {/* Location */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 300 }} style={styles.fieldSection}>
              <View style={styles.locationHeaderRow}>
                <Text style={styles.fieldLabel}>Location</Text>
                <TouchableOpacity style={styles.useLocationBtn} onPress={handleGetCurrentLocation} disabled={locationLoading} activeOpacity={0.7}>
                  {locationLoading ? (
                    <ActivityIndicator size="small" color={Colors.primaryLight} />
                  ) : (
                    <>
                      <MapPin size={14} color={Colors.primaryLight} />
                      <Text style={styles.useLocationText}>Use Current Location</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
              <Input placeholder="Enter address manually" value={location} onChangeText={setLocation} />
            </MotiView>

            {/* Photo Attachment */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 400 }} style={styles.fieldSection}>
              <Text style={styles.fieldLabel}>Photo (optional)</Text>
              <View style={styles.mediaContainer}>
                {imageUri ? (
                  <View style={styles.previewWrapper}>
                    <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
                    <View style={styles.previewActions}>
                      <TouchableOpacity style={styles.actionBadgeBtn} onPress={pickImageFromGallery} activeOpacity={0.8}>
                        <RotateCcw size={14} color="#fff" />
                        <Text style={styles.actionBadgeText}>Change Photo</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionBadgeBtn, styles.removeBadgeBtn]} onPress={() => { setImageUri(null); }} activeOpacity={0.8}>
                        <Trash2 size={14} color="#fff" />
                        <Text style={styles.actionBadgeText}>Remove Photo</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.uploadOptions}>
                    <TouchableOpacity style={styles.uploadBtn} onPress={takePhoto} activeOpacity={0.7}>
                      <Camera size={26} color={Colors.primaryLight} />
                      <Text style={styles.uploadBtnText}>Take Photo</Text>
                    </TouchableOpacity>
                    <View style={styles.uploadDivider} />
                    <TouchableOpacity style={styles.uploadBtn} onPress={pickImageFromGallery} activeOpacity={0.7}>
                      <ImageIcon size={26} color={Colors.primaryLight} />
                      <Text style={styles.uploadBtnText}>Choose From Gallery</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </MotiView>

            {/* Disclaimer */}
            <MotiView from={{ opacity: 0, translateY: 15 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: 'timing', duration: 300, delay: 500 }} style={styles.fieldSection}>
              <Text style={styles.disclaimer}>For life‑threatening emergencies, contact your local emergency services immediately.</Text>
            </MotiView>

            {/* Submit Button */}
            <MotiView from={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', damping: 15, delay: 600 }} style={styles.fieldSection}>
              <TouchableOpacity
                style={[styles.submitEmergencyBtn, loading && { opacity: 0.6 }]}
                onPress={handlePressSubmit}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitEmergencyBtnText}>🚨 SUBMIT EMERGENCY</Text>
                )}
              </TouchableOpacity>
            </MotiView>

            {/* Confirmation Modal */}
            <Modal visible={confirmModalVisible} transparent animationType="fade" onRequestClose={() => setConfirmModalVisible(false)}>
              <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { maxWidth: 440 }]}>
                  <Text style={styles.confirmModalTitle}>Are you sure this is an emergency?</Text>
                  <Text style={styles.confirmModalText}>
                    This will immediately broadcast a critical alert with audio buzzer to municipal command center administrators.
                  </Text>
                  <View style={styles.confirmModalActions}>
                    <TouchableOpacity 
                      style={[styles.modalActionBtn, styles.modalCancelBtn]} 
                      onPress={() => setConfirmModalVisible(false)}
                      disabled={loading}
                    >
                      <Text style={styles.modalCancelBtnText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.modalActionBtn, styles.modalSubmitBtn]} 
                      onPress={() => {
                        if (loading || submittingRef.current) return;
                        setConfirmModalVisible(false);
                        handleSubmit();
                      }}
                      disabled={loading}
                    >
                      <Text style={styles.modalSubmitBtnText}>Submit Emergency</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* Modal for category selection */}
            <Modal visible={categoryModalVisible} transparent animationType="slide" onRequestClose={() => setCategoryModalVisible(false)}>
              <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>Select Category</Text>
                  <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
                    {EMERGENCY_CATEGORIES.map((item) => (
                      <TouchableOpacity key={item} style={[styles.modalItem, category === item && styles.modalItemActive]} onPress={() => { setCategory(item); setCategoryModalVisible(false); }}>
                        <Text style={[styles.modalItemText, category === item && styles.modalItemTextActive]}>{item}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <Button title={t('Cancel')} onPress={() => setCategoryModalVisible(false)} variant="secondary" style={styles.modalCloseBtn} />
                </View>
              </View>
            </Modal>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const getStyles = (Colors: any, isDesktop = false, isMobile = false) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { alignItems: 'center', paddingVertical: 24, paddingBottom: 60 },
  formContainer: { width: '100%', maxWidth: isDesktop ? 800 : isMobile ? '100%' : 800, alignSelf: 'center', backgroundColor: isMobile ? 'transparent' : Colors.card, borderRadius: isMobile ? 0 : 20, borderWidth: isMobile ? 0 : 1, borderColor: isMobile ? 'transparent' : Colors.border, padding: isDesktop ? 32 : isMobile ? 0 : 24, shadowColor: isMobile ? 'transparent' : '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: isMobile ? 0 : 0.05, shadowRadius: isMobile ? 0 : 12, elevation: isMobile ? 0 : 2 },
  headerBlock: { marginBottom: isDesktop ? 32 : isMobile ? 20 : 24 },
  headerTitle: { fontSize: isDesktop ? 32 : isMobile ? 24 : 28, fontWeight: '900', color: Colors.text, marginBottom: 8 },
  headerSubtitle: { fontSize: isDesktop ? 15 : isMobile ? 14 : 14, color: Colors.secondaryText, lineHeight: 22 },
  fieldSection: { marginBottom: isDesktop ? 24 : isMobile ? 16 : 20, width: '100%' },
  fieldLabel: { fontSize: isDesktop ? 15 : isMobile ? 14 : 14, fontWeight: '600', color: Colors.secondaryText, marginBottom: isDesktop ? 10 : isMobile ? 6 : 8 },
  dropdownBtn: { height: isDesktop ? 56 : isMobile ? 50 : 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.card, borderRadius: isDesktop ? 14 : isMobile ? 12 : 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 16, width: '100%' },
  dropdownBtnText: { fontSize: isDesktop ? 16 : isMobile ? 15 : 15, fontWeight: '600', color: Colors.text, flex: 1 },
  locationHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  useLocationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  useLocationText: { fontSize: 13, fontWeight: '700', color: Colors.primaryLight },
  mediaContainer: { width: '100%', height: isDesktop ? 240 : isMobile ? 200 : 200, borderRadius: isDesktop ? 20 : isMobile ? 16 : 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card, overflow: 'hidden' },
  uploadOptions: { flex: 1, flexDirection: 'row' },
  uploadBtn: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  uploadDivider: { width: 1, height: '60%', alignSelf: 'center', backgroundColor: Colors.border },
  uploadBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primaryLight },
  previewWrapper: { flex: 1, position: 'relative', width: '100%', height: '100%' },
  previewImage: { width: '100%', height: '100%' },
  previewActions: { position: 'absolute', bottom: 12, right: 12, flexDirection: 'row', gap: 8 },
  actionBadgeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0, 0, 0, 0.75)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  removeBadgeBtn: { backgroundColor: 'rgba(220, 38, 38, 0.85)' },
  actionBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  warningAlertBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  warningAlertText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  submitEmergencyBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitEmergencyBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  confirmModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  confirmModalText: {
    fontSize: 14,
    color: Colors.secondaryText,
    lineHeight: 20,
    marginBottom: 20,
  },
  confirmModalActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  modalActionBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtn: {
    backgroundColor: Colors.border,
  },
  modalCancelBtnText: {
    color: Colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  modalSubmitBtn: {
    backgroundColor: '#DC2626',
  },
  modalSubmitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  disclaimer: { color: Colors.warning, fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 16 },
  submitBtn: { marginTop: 24 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: Colors.card, borderRadius: 12, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: Colors.text },
  modalList: { maxHeight: 300 },
  modalItem: { paddingVertical: 12, paddingHorizontal: 8 },
  modalItemActive: { backgroundColor: Colors.primary + '1A' },
  modalItemText: { fontSize: 15, color: Colors.text },
  modalItemTextActive: { color: Colors.primary, fontWeight: '600' },
  modalCloseBtn: { marginTop: 12 },
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  successTitle: { fontSize: 24, fontWeight: '800', color: Colors.success, marginBottom: 12 },
  successMessage: { fontSize: 16, color: Colors.text, marginBottom: 8 },
  complaintNumber: { fontSize: 20, fontWeight: '700', color: Colors.primary, marginBottom: 24 },
  successBtn: { marginTop: 12, width: '80%' },
});
