import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Modal,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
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
  ShieldAlert,
  ArrowLeft,
} from 'lucide-react-native';
import Input from '../Input';
import Button from '../Button';
import ErrorMessage from '../ErrorMessage';
import { CIVIC_CATEGORIES, ComplaintPriority } from '../../types/complaint';
import { Typography } from '../../constants/theme';
import { WEB_FORM_MAX_WIDTH, webFocusStyle, webShadow } from './WebUi';

interface WebReportViewProps {
  t: (k: any) => string;
  Colors: any;
  router: any;
  title: string;
  setTitle: (v: string) => void;
  titleError: string;
  clearTitleError: () => void;
  description: string;
  setDescription: (v: string) => void;
  descriptionError: string;
  clearDescriptionError: () => void;
  category: string;
  setCategory: (v: string) => void;
  priority: ComplaintPriority;
  setPriority: (v: ComplaintPriority) => void;
  location: string;
  setLocation: (v: string) => void;
  locationError: string;
  clearLocationError: () => void;
  latitude?: number;
  longitude?: number;
  locationLoading: boolean;
  handleGetCurrentLocation: () => void;
  imageUri: string | null;
  setImageUri: (v: string | null) => void;
  pickImageFromGallery: () => void;
  takePhoto: () => void;
  anonymous: boolean;
  setAnonymous: (v: boolean) => void;
  loading: boolean;
  error: string;
  handleSubmit: () => void;
  categoryModalVisible: boolean;
  setCategoryModalVisible: (v: boolean) => void;
  priorityModalVisible: boolean;
  setPriorityModalVisible: (v: boolean) => void;
  anonymousSuccessVisible: boolean;
  anonymousRefNumber: string;
  anonymousToken: string;
  copiedToast: boolean;
  copyRefAndToken: () => void;
  onCloseAnonymousSuccess: () => void;
}

export default function WebReportView({
  t,
  Colors,
  router,
  title,
  setTitle,
  titleError,
  clearTitleError,
  description,
  setDescription,
  descriptionError,
  clearDescriptionError,
  category,
  setCategory,
  priority,
  setPriority,
  location,
  setLocation,
  locationError,
  clearLocationError,
  latitude,
  longitude,
  locationLoading,
  handleGetCurrentLocation,
  imageUri,
  setImageUri,
  pickImageFromGallery,
  takePhoto,
  anonymous,
  setAnonymous,
  loading,
  error,
  handleSubmit,
  categoryModalVisible,
  setCategoryModalVisible,
  priorityModalVisible,
  setPriorityModalVisible,
  anonymousSuccessVisible,
  anonymousRefNumber,
  anonymousToken,
  copiedToast,
  copyRefAndToken,
  onCloseAnonymousSuccess,
}: WebReportViewProps) {
  const { width } = useWindowDimensions();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const isTwoCol = width >= 760;
  const horizontalPad = width >= 768 ? 24 : 16;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Colors.background }]}
      contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPad }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.container}>
        {/* Breadcrumb / Header */}
        <View style={styles.pageHeader}>
          <Pressable
            onPress={() => router.push('/')}
            onFocus={() => setFocusedKey('back')}
            onBlur={() => setFocusedKey(null)}
            accessibilityRole="link"
            style={[styles.backLink, webFocusStyle(focusedKey === 'back', Colors.primary)]}
          >
            <ArrowLeft size={15} color={Colors.primary} />
            <Text style={[styles.backLinkText, { color: Colors.primary }]}>Back to Home</Text>
          </Pressable>
          <Text style={[styles.pageTitle, { color: Colors.text }]}>{t('reportIssue')}</Text>
          <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
            Provide clear details, select the closest issue category, and attach a photo if available.
          </Text>
          <Text style={[styles.requiredLegend, { color: Colors.secondaryText }]}>
            <Text style={{ color: Colors.error }}>*</Text> Indicates required fields
          </Text>
        </View>

        {/* Main Form Surface */}
        <View
          style={[
            styles.formCard,
            {
              backgroundColor: Colors.surface,
              borderColor: Colors.border,
              padding: width >= 768 ? 28 : 18,
            },
            webShadow,
          ]}
        >
          {error ? (
            <View style={{ marginBottom: 16 }}>
              <ErrorMessage message={error} />
            </View>
          ) : null}

          {/* 1. Title */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: Colors.text }]}>
              {t('Title')} <Text style={{ color: Colors.error }}>*</Text>
            </Text>
            <Input
              placeholder="e.g. Broken street light near Green Park gate"
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                if (titleError) clearTitleError();
              }}
              error={titleError}
              containerStyle={{ marginBottom: 0 }}
            />
          </View>

          {/* 2. Category & Priority */}
          <View style={[styles.rowGrid, !isTwoCol && styles.rowGridStacked]}>
            <View style={styles.col}>
              <Text style={[styles.label, { color: Colors.text }]}>
                {t('Category')} <Text style={{ color: Colors.error }}>*</Text>
              </Text>
              <Pressable
                onPress={() => setCategoryModalVisible(true)}
                onFocus={() => setFocusedKey('cat')}
                onBlur={() => setFocusedKey(null)}
                accessibilityRole="button"
                accessibilityLabel="Select complaint category"
                style={({ hovered }: any) => [
                  styles.selectBtn,
                  {
                    backgroundColor: hovered ? Colors.background : Colors.surface,
                    borderColor: Colors.border,
                  },
                  webFocusStyle(focusedKey === 'cat', Colors.primary),
                ]}
              >
                <Text style={[styles.selectBtnText, { color: Colors.text }]} numberOfLines={1}>
                  {category}
                </Text>
                <ChevronDown size={17} color={Colors.secondaryText} />
              </Pressable>
            </View>

            <View style={styles.col}>
              <Text style={[styles.label, { color: Colors.text }]}>Priority</Text>
              <View style={styles.priorityPills}>
                {(['Low', 'Medium', 'High'] as ComplaintPriority[]).map((lvl) => {
                  const selected = priority === lvl;
                  return (
                    <Pressable
                      key={lvl}
                      onPress={() => setPriority(lvl)}
                      onFocus={() => setFocusedKey(`prio-${lvl}`)}
                      onBlur={() => setFocusedKey(null)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.priorityPill,
                        {
                          borderColor: selected ? Colors.primary : Colors.border,
                          backgroundColor: selected ? Colors.primary : Colors.surface,
                        },
                        webFocusStyle(focusedKey === `prio-${lvl}`, Colors.primary),
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityPillText,
                          { color: selected ? '#FFFFFF' : Colors.text },
                        ]}
                      >
                        {lvl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* 3. Description */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: Colors.text }]}>
              {t('Description')} <Text style={{ color: Colors.error }}>*</Text>
            </Text>
            <Input
              placeholder="Describe the issue clearly (severity, nearby landmarks, how long it has persisted)..."
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={(val) => {
                setDescription(val);
                if (descriptionError) clearDescriptionError();
              }}
              error={descriptionError}
              containerStyle={{ marginBottom: 0 }}
            />
          </View>

          {/* 4. Location */}
          <View style={styles.fieldGroup}>
            <View style={styles.locationLabelRow}>
              <Text style={[styles.label, { color: Colors.text, marginBottom: 0 }]}>
                {t('Location')} <Text style={{ color: Colors.error }}>*</Text>
              </Text>
              <Pressable
                onPress={handleGetCurrentLocation}
                disabled={locationLoading}
                onFocus={() => setFocusedKey('gps')}
                onBlur={() => setFocusedKey(null)}
                accessibilityRole="button"
                style={({ hovered }: any) => [
                  styles.gpsBtn,
                  {
                    borderColor: Colors.border,
                    backgroundColor: hovered ? Colors.background : Colors.surface,
                  },
                  webFocusStyle(focusedKey === 'gps', Colors.primary),
                ]}
              >
                {locationLoading ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <>
                    <Navigation size={13} color={Colors.primary} />
                    <Text style={[styles.gpsBtnText, { color: Colors.primary }]}>
                      Detect Current Location
                    </Text>
                  </>
                )}
              </Pressable>
            </View>

            <Input
              placeholder="e.g. Near Plot 45, Green Villa Avenue, Ward 4"
              value={location}
              onChangeText={(val) => {
                setLocation(val);
                if (locationError) clearLocationError();
              }}
              error={locationError}
              containerStyle={{ marginBottom: 0 }}
            />

            {latitude !== undefined && longitude !== undefined ? (
              <View style={styles.gpsConfirmedRow}>
                <MapPin size={13} color="#15803D" />
                <Text style={styles.gpsConfirmedText}>
                  Device location coordinates attached to this submission
                </Text>
              </View>
            ) : null}
          </View>

          {/* 5. Photo Evidence */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: Colors.text }]}>{t('UploadPhoto')} (Optional)</Text>
            <View style={[styles.mediaBox, { borderColor: Colors.border, backgroundColor: Colors.background }]}>
              {imageUri ? (
                <View style={styles.previewWrap}>
                  <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
                  <View style={styles.previewActions}>
                    <Pressable
                      onPress={pickImageFromGallery}
                      accessibilityRole="button"
                      style={[styles.mediaActionBtn, { backgroundColor: Colors.primary }]}
                    >
                      <RotateCcw size={14} color="#FFFFFF" />
                      <Text style={styles.mediaActionText}>{t('ChangePhoto')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setImageUri(null)}
                      accessibilityRole="button"
                      style={[styles.mediaActionBtn, { backgroundColor: Colors.error }]}
                    >
                      <Trash2 size={14} color="#FFFFFF" />
                      <Text style={styles.mediaActionText}>{t('RemovePhoto')}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.uploadRow}>
                  <Pressable
                    onPress={pickImageFromGallery}
                    onFocus={() => setFocusedKey('upload-file')}
                    onBlur={() => setFocusedKey(null)}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.uploadBtn,
                      hovered && { backgroundColor: Colors.surface },
                      webFocusStyle(focusedKey === 'upload-file', Colors.primary),
                    ]}
                  >
                    <ImageIcon size={22} color={Colors.primary} />
                    <Text style={[styles.uploadBtnTitle, { color: Colors.text }]}>Choose Image File</Text>
                    <Text style={[styles.uploadBtnSub, { color: Colors.secondaryText }]}>
                      JPG, PNG or WebP (up to 10 MB)
                    </Text>
                  </Pressable>

                  <View style={[styles.uploadDivider, { backgroundColor: Colors.border }]} />

                  <Pressable
                    onPress={takePhoto}
                    onFocus={() => setFocusedKey('upload-cam')}
                    onBlur={() => setFocusedKey(null)}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.uploadBtn,
                      hovered && { backgroundColor: Colors.surface },
                      webFocusStyle(focusedKey === 'upload-cam', Colors.primary),
                    ]}
                  >
                    <Camera size={22} color={Colors.primary} />
                    <Text style={[styles.uploadBtnTitle, { color: Colors.text }]}>Use Camera</Text>
                    <Text style={[styles.uploadBtnSub, { color: Colors.secondaryText }]}>
                      Take a photo directly
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* 6. Anonymous Checkbox */}
          <Pressable
            onPress={() => setAnonymous(!anonymous)}
            onFocus={() => setFocusedKey('anon')}
            onBlur={() => setFocusedKey(null)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: anonymous }}
            style={[styles.checkboxRow, webFocusStyle(focusedKey === 'anon', Colors.primary)]}
          >
            <View
              style={[
                styles.checkbox,
                { borderColor: anonymous ? Colors.primary : Colors.border, backgroundColor: anonymous ? Colors.primary : Colors.surface },
              ]}
            >
              {anonymous ? <Check size={13} color="#FFFFFF" /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.checkboxLabel, { color: Colors.text }]}>
                Submit anonymously (protect identity)
              </Text>
              <Text style={[styles.checkboxHint, { color: Colors.secondaryText }]}>
                Your name will be hidden and you will receive a private tracking token after submission.
              </Text>
            </View>
          </Pressable>

          {/* 7. Form Footer Actions */}
          <View style={[styles.footerActions, { borderTopColor: Colors.border }]}>
            <Pressable
              onPress={() => router.push('/')}
              accessibilityRole="button"
              style={[styles.cancelBtn, { borderColor: Colors.border, backgroundColor: Colors.surface }]}
            >
              <Text style={[styles.cancelBtnText, { color: Colors.text }]}>{t('Cancel')}</Text>
            </Pressable>

            <View style={{ minWidth: 200 }}>
              <Button
                title={t('SubmitComplaint')}
                onPress={handleSubmit}
                loading={loading}
                disabled={loading}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Category Modal */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: Colors.surface, borderColor: Colors.border }]}>
            <Text style={[styles.modalTitle, { color: Colors.text }]}>Select {t('Category')}</Text>
            <ScrollView style={styles.modalList}>
              {CIVIC_CATEGORIES.map((item) => {
                const selected = category === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => {
                      setCategory(item);
                      setCategoryModalVisible(false);
                    }}
                    style={({ hovered }: any) => [
                      styles.modalOption,
                      { borderBottomColor: Colors.border },
                      selected && { backgroundColor: 'rgba(29, 78, 216, 0.08)' },
                      hovered && !selected && { backgroundColor: Colors.background },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        {
                          color: selected ? Colors.primary : Colors.text,
                          fontFamily: selected ? Typography.semiBold : Typography.regular,
                        },
                      ]}
                    >
                      {item}
                    </Text>
                    {selected ? <Check size={16} color={Colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={{ paddingTop: 12 }}>
              <Button
                title={t('Cancel')}
                variant="secondary"
                onPress={() => setCategoryModalVisible(false)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Priority Modal (fallback if triggered) */}
      <Modal
        visible={priorityModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPriorityModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: Colors.surface, borderColor: Colors.border }]}>
            <Text style={[styles.modalTitle, { color: Colors.text }]}>Select Priority</Text>
            {(['Low', 'Medium', 'High'] as ComplaintPriority[]).map((p) => (
              <Pressable
                key={p}
                onPress={() => {
                  setPriority(p);
                  setPriorityModalVisible(false);
                }}
                style={[styles.modalOption, { borderBottomColor: Colors.border }]}
              >
                <Text style={[styles.modalOptionText, { color: Colors.text }]}>{p}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* Anonymous Success Modal */}
      <Modal
        visible={anonymousSuccessVisible}
        transparent
        animationType="fade"
        onRequestClose={onCloseAnonymousSuccess}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxWidth: 460, backgroundColor: Colors.surface, borderColor: Colors.border }]}>
            <View style={styles.anonBadgeRow}>
              <ShieldAlert size={20} color={Colors.primary} />
              <Text style={[styles.modalTitle, { color: Colors.text, marginBottom: 0 }]}>
                Anonymous Report Submitted
              </Text>
            </View>
            <Text style={[styles.anonDesc, { color: Colors.secondaryText }]}>
              Save your reference number and tracking token. Because this complaint was filed anonymously, this token is shown only once.
            </Text>

            <View style={[styles.tokenBox, { backgroundColor: Colors.background, borderColor: Colors.border }]}>
              <Text style={[styles.tokenLabel, { color: Colors.secondaryText }]}>Reference Number</Text>
              <Text style={[styles.tokenValue, { color: Colors.text }]}>{anonymousRefNumber}</Text>
              <View style={[styles.tokenDivider, { backgroundColor: Colors.border }]} />
              <Text style={[styles.tokenLabel, { color: Colors.secondaryText }]}>Tracking Token</Text>
              <Text style={[styles.tokenValue, { color: Colors.primary }]}>{anonymousToken}</Text>
            </View>

            <Pressable
              onPress={copyRefAndToken}
              style={[styles.copyBtn, { borderColor: Colors.primary, backgroundColor: 'rgba(29, 78, 216, 0.08)' }]}
            >
              <Copy size={15} color={Colors.primary} />
              <Text style={[styles.copyBtnText, { color: Colors.primary }]}>
                {copiedToast ? 'Copied to Clipboard' : 'Copy Reference & Token'}
              </Text>
            </Pressable>

            <Button title="Go to My Complaints" onPress={onCloseAnonymousSuccess} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 28,
    paddingBottom: 52,
  },
  container: {
    width: '100%',
    maxWidth: WEB_FORM_MAX_WIDTH,
    alignSelf: 'center',
  },
  pageHeader: {
    marginBottom: 20,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: 6,
    marginBottom: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  backLinkText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  pageTitle: {
    fontFamily: Typography.bold,
    fontSize: 23,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  requiredLegend: {
    fontFamily: Typography.regular,
    fontSize: 12,
    marginTop: 8,
  },
  formCard: {
    borderRadius: 12,
    borderWidth: 1,
    gap: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  rowGrid: {
    flexDirection: 'row',
    gap: 18,
  },
  rowGridStacked: {
    flexDirection: 'column',
  },
  col: {
    flex: 1,
    gap: 6,
  },
  selectBtn: {
    height: 46,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  selectBtnText: {
    fontFamily: Typography.medium,
    fontSize: 14,
    flex: 1,
  },
  priorityPills: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityPill: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  priorityPillText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  locationLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  gpsBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
  },
  gpsConfirmedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  gpsConfirmedText: {
    fontFamily: Typography.medium,
    fontSize: 12,
    color: '#15803D',
  },
  mediaBox: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  uploadRow: {
    flexDirection: 'row',
    minHeight: 112,
  },
  uploadBtn: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  uploadBtnTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
    marginTop: 4,
  },
  uploadBtnSub: {
    fontFamily: Typography.regular,
    fontSize: 11.5,
    textAlign: 'center',
  },
  uploadDivider: {
    width: 1,
  },
  previewWrap: {
    padding: 12,
    gap: 10,
  },
  previewImage: {
    width: '100%',
    height: 240,
    borderRadius: 8,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 10,
  },
  mediaActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  mediaActionText: {
    fontFamily: Typography.semiBold,
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
    borderRadius: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  checkboxHint: {
    fontFamily: Typography.regular,
    fontSize: 12,
    marginTop: 2,
  },
  footerActions: {
    borderTopWidth: 1,
    paddingTop: 18,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  cancelBtn: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  cancelBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
    marginBottom: 12,
  },
  modalList: {
    maxHeight: 340,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderRadius: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  modalOptionText: {
    fontSize: 14,
  },
  anonBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  anonDesc: {
    fontFamily: Typography.regular,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  tokenBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  tokenLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  tokenValue: {
    fontFamily: Typography.bold,
    fontSize: 15,
  },
  tokenDivider: {
    height: 1,
    marginVertical: 10,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  copyBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
});
