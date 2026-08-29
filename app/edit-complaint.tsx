import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image, Modal, ActivityIndicator, useWindowDimensions, KeyboardAvoidingView, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenContainer from '../components/ScreenContainer';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/Input';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import { CIVIC_CATEGORIES, ComplaintPriority } from '../types/complaint';
import { api, handleApiError } from '../services/api';
import { complaintService } from '../services/complaintService';
import { 
  Camera, 
  Image as ImageIcon, 
  Sparkles, 
  Check, 
  ChevronDown, 
  MapPin, 
  Navigation,
  Trash2,
  RotateCcw
} from 'lucide-react-native';
import { AIAnalysisResult } from '../types/ai';

export default function EditComplaint() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { user } = useAuth();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();

  // Responsive Breakpoints
  const isDesktopWeb = Platform.OS === 'web' && windowWidth >= 768;
  const isMobile = !isDesktopWeb;

  // Responsive Layout Settings
  const horizontalPadding = isDesktopWeb ? 32 : 16;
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
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [aiError, setAiError] = useState('');

  // Field Validations
  const [titleError, setTitleError] = useState('');

  const { id } = useLocalSearchParams<{ id: string }>();
  const [initialLoading, setInitialLoading] = useState(true);

  React.useEffect(() => {
    if (!id) return;
    const fetchComplaint = async () => {
      try {
        const data = await complaintService.getComplaintById(id);
        setTitle(data.title);
        setDescription(data.description);
        setCategory(data.category);
        setLocation(data.location || (data as any).address || '');
        if (data.latitude) setLatitude(Number(data.latitude));
        if (data.longitude) setLongitude(Number(data.longitude));
        setPriority(data.priority as ComplaintPriority);
        if (data.imageUri) setImageUri(data.imageUri);
      } catch (err) {
        setError(handleApiError(err));
      } finally {
        setInitialLoading(false);
      }
    };
    fetchComplaint();
  }, [id]);

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      </SafeAreaView>
    );
  }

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
    setAiResult(null);
    setAiError('');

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
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    setError('');
    setAiResult(null);
    setAiError('');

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
      setImageUri(result.assets[0].uri);
    }
  };

  const handleAnalyzeWithAI = async () => {
    if (!imageUri) {
      setAiError('Please upload/take a photo first for AI analysis.');
      return;
    }

    setAiLoading(true);
    setAiError('');
    setAiResult(null);
    
    try {
      const result: any = await complaintService.analyzeImage(imageUri);
      
      if (!result.success) {
        setAiError(result.error || 'Unable to analyze this image. You can enter the complaint details manually.');
        return;
      }
      
      setAiResult(result);
      
      if (result.description) {
        setDescription(result.description);
      }
      
      const mappedCat = CIVIC_CATEGORIES.find(c => 
        c.toLowerCase().includes(result.category.toLowerCase()) || 
        result.category.toLowerCase().includes(c.toLowerCase())
      );
      if (mappedCat) setCategory(mappedCat);
      
      if (result.severity) setPriority(result.severity as ComplaintPriority);
      
      if (result.confidence && result.confidence < 50) {
        setAiError("AI could not confidently identify the issue. Please review and select the category manually.");
      } else {
        alert("AI analysis completed! Fields have been auto-populated. Please review them.");
      }
      
    } catch (err) {
      const errorMsg = handleApiError(err);
      if (errorMsg.includes('unreachable') || errorMsg.includes('connect')) {
        setAiError('AI analysis service is currently unavailable.');
      } else {
        setAiError('Unable to analyze this image. You can enter the complaint details manually.');
      }
    } finally {
      setAiLoading(false);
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
      await api.put(`/complaints/${id}/citizen`, {
        title: title.trim(),
        description: description.trim(),
        category,
        address: location.trim(),
        latitude,
        longitude,
        imageUri: imageUri || undefined,
      });

      alert('Complaint updated successfully.');
      router.replace('/(tabs)/history');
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
            <View style={styles.headerBlock}>
              <Text style={styles.headerTitle}>{t('EditComplaint')}</Text>
              <Text style={styles.headerSubtitle}>
                Update the details of your submitted complaint.
              </Text>
            </View>

            {error ? <ErrorMessage message={error} /> : null}

            {/* 1. Complaint Title */}
            <View style={styles.fieldSection}>
              <Input 
                label={t('Title')}
                placeholder="e.g. Overflowing garbage dump bin"
                value={title}
                onChangeText={(val) => { setTitle(val); if (titleError) setTitleError(''); }}
                error={titleError}
              />
            </View>

            {/* 2. Detailed Description */}
            <View style={styles.fieldSection}>
              <Input 
                label={t('Description')}
                placeholder="Provide relevant details about the issue so municipal inspectors can understand it better..."
                multiline
                numberOfLines={4}
                value={description}
                onChangeText={(val) => { setDescription(val); if (descriptionError) setDescriptionError(''); }}
                error={descriptionError}
              />
            </View>

            {/* 3. Category & Priority Grid (2-Column on Desktop/Tablet, 1-Column on Mobile) */}
            <View style={[
              styles.gridRow, 
              useTwoColumns ? { flexDirection: 'row', gap: gridGap } : { flexDirection: 'column', gap: 16 }
            ]}>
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
            </View>

            {/* 4. Incident Location */}
            <View style={styles.fieldSection}>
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
            </View>

            {/* 5. Evidence Photo */}
            <View style={styles.fieldSection}>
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
                        onPress={() => Alert.alert('Remove Photo', 'Are you sure you want to remove this photo?', [{text: 'Cancel', style: 'cancel'}, {text: 'Remove', style: 'destructive', onPress: () => { setImageUri(null); setAiResult(null); }}])}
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
            </View>

            {/* 6. AI Analysis Block (Optional) */}
            {imageUri ? (
              <View style={styles.aiSection}>
                <Button 
                  title="Analyze with Smart AI" 
                  onPress={handleAnalyzeWithAI}
                  variant="outline"
                  loading={aiLoading}
                  loadingLabel="Analyzing image..."
                  style={styles.aiButton}
                  textStyle={{ color: Colors.text }}
                />

                {aiError ? (
                  <Text style={styles.aiErrorText}>{aiError}</Text>
                ) : null}

                {aiResult && aiResult.success ? (
                  <View style={styles.aiResultCard}>
                    <View style={styles.aiResultHeader}>
                      <Sparkles size={16} color="#FACC15" />
                      <Text style={styles.aiResultTitle}>AI Detections ({aiResult.confidence}%)</Text>
                    </View>
                    <Text style={styles.aiResultDesc}>{aiResult.description}</Text>
                    <View style={styles.aiBadgesRow}>
                      <View style={styles.aiBadge}>
                        <Text style={styles.aiBadgeLabel}>Category: {aiResult.category}</Text>
                      </View>
                      <View style={styles.aiBadge}>
                        <Text style={styles.aiBadgeLabel}>Severity: {aiResult.severity}</Text>
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* 7. Anonymous Toggle */}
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

            {/* 8. Submit Button */}
            <Button 
              title={t('EditComplaint')} 
              onPress={handleSubmit} 
              loading={loading}
              style={styles.submitBtn}
            />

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

const getStyles = (Colors: any) => StyleSheet.create({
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
    maxWidth: 1100,
    alignSelf: 'center',
  },
  headerBlock: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: Colors.secondaryText,
    lineHeight: 22,
  },
  fieldSection: {
    marginBottom: 20,
    width: '100%',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.secondaryText,
    marginBottom: 8,
  },
  gridRow: {
    width: '100%',
    marginBottom: 20,
  },
  gridCol: {
    flex: 1,
    minWidth: 0,
  },
  dropdownBtn: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    width: '100%',
  },
  dropdownBtnText: {
    fontSize: 15,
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
    height: 200,
    borderRadius: 16,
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
  aiSection: {
    marginBottom: 20,
    width: '100%',
    gap: 12,
  },
  aiButton: {
    borderColor: '#3B82F6',
  },
  aiErrorText: {
    color: Colors.warning,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    textAlign: 'center',
  },
  aiResultCard: {
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.2)',
    gap: 8,
  },
  aiResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiResultTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primaryLight,
    textTransform: 'uppercase',
  },
  aiResultDesc: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  aiBadgesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  aiBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  aiBadgeLabel: {
    fontSize: 12,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    marginBottom: 28,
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
