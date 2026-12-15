import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Modal,
  TextInput,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  ChevronDown,
  Check,
  MapPin,
  Navigation,
  Trash2,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Bot,
  User as UserIcon,
  Send,
  AlertCircle,
} from 'lucide-react-native';
import Input from '../Input';
import Button from '../Button';
import ErrorMessage from '../ErrorMessage';
import { CIVIC_CATEGORIES, ComplaintPriority } from '../../types/complaint';
import { QUICK_SUGGESTIONS, getConversationalActions, parseSmartCard } from '../../utils/chatbotUtils';
import { resolveImageUrl } from '../../utils/image';
import { Typography } from '../../constants/theme';
import {
  WEB_CONTAINER_MAX_WIDTH,
  WEB_FORM_MAX_WIDTH,
  webFocusStyle,
  webRaisedShadow,
  webShadow,
} from './WebUi';

/* -------------------------------------------------------------------------- */
/*  1. WEB EDIT COMPLAINT VIEW                                                */
/* -------------------------------------------------------------------------- */

interface WebEditComplaintViewProps {
  t: (k: any) => string;
  Colors: any;
  router: any;
  initialLoading: boolean;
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
  loading: boolean;
  error: string;
  handleSubmit: () => void;
  categoryModalVisible: boolean;
  setCategoryModalVisible: (v: boolean) => void;
}

export function WebEditComplaintView({
  t,
  Colors,
  router,
  initialLoading,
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
  loading,
  error,
  handleSubmit,
  categoryModalVisible,
  setCategoryModalVisible,
}: WebEditComplaintViewProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 640;
  const resolvedPreview = imageUri
    ? imageUri.startsWith('blob:') || imageUri.startsWith('data:') || imageUri.startsWith('http')
      ? imageUri
      : resolveImageUrl(imageUri)
    : undefined;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={[styles.container, { maxWidth: WEB_FORM_MAX_WIDTH }]}>
        <View style={styles.backRow}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.secondaryBtn,
              {
                backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                borderColor: Colors.border,
              },
            ]}
          >
            <ArrowLeft size={15} color={Colors.text} />
            <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
              Back to Complaint
            </Text>
          </Pressable>
        </View>

        {initialLoading ? (
          <View
            style={[
              styles.card,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border, alignItems: 'center', paddingVertical: 52 },
            ]}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.subtitle, { color: Colors.secondaryText }]}>
              Loading complaint details...
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.card,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <View style={{ gap: 4 }}>
              <Text style={[styles.title, { color: Colors.text }]}>
                {t('EditComplaint')}
              </Text>
              <Text style={[styles.subtitle, { color: Colors.secondaryText }]}>
                Update your submitted complaint description, category, location, or photo.
              </Text>
            </View>

            {error ? <ErrorMessage message={error} /> : null}

            <Input
              label={`${t('ComplaintTitle')} *`}
              placeholder="Brief summary of the issue"
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                if (titleError) clearTitleError();
              }}
              error={titleError}
            />

            <View style={[styles.twoCol, width < 700 && { flexDirection: 'column' }]}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.fieldLabel, { color: Colors.text }]}>
                  {t('Category')} <Text style={{ color: Colors.error }}>*</Text>
                </Text>
                <Pressable
                  onPress={() => setCategoryModalVisible(true)}
                  accessibilityRole="button"
                  style={[
                    styles.selectBox,
                    { backgroundColor: Colors.card, borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.selectBoxText, { color: Colors.text }]}>
                    {category}
                  </Text>
                  <ChevronDown size={16} color={Colors.secondaryText} />
                </Pressable>
              </View>

              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.fieldLabel, { color: Colors.text }]}>
                  Priority Level
                </Text>
                <View
                  style={[
                    styles.selectBox,
                    { backgroundColor: Colors.background, borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.selectBoxText, { color: Colors.secondaryText }]}>
                    {priority} (Assigned)
                  </Text>
                </View>
              </View>
            </View>

            <Input
              label={`${t('Description')} *`}
              placeholder="Provide clear details about the issue"
              value={description}
              onChangeText={(val) => {
                setDescription(val);
                if (descriptionError) clearDescriptionError();
              }}
              error={descriptionError}
              multiline
              numberOfLines={4}
              style={{ minHeight: 108, textAlignVertical: 'top' }}
            />

            <View style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={[styles.fieldLabel, { color: Colors.text }]}>
                  {t('Location')} <Text style={{ color: Colors.error }}>*</Text>
                </Text>
                <Pressable
                  onPress={handleGetCurrentLocation}
                  disabled={locationLoading}
                  accessibilityRole="button"
                  style={[
                    styles.inlineActionBtn,
                    { backgroundColor: Colors.primaryLight },
                  ]}
                >
                  {locationLoading ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <>
                      <Navigation size={13} color={Colors.primary} />
                      <Text style={[styles.inlineActionText, { color: Colors.primary }]}>
                        Use Current Location
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>

              <Input
                placeholder="Street name, landmark, or area"
                value={location}
                onChangeText={(val) => {
                  setLocation(val);
                  if (locationError) clearLocationError();
                }}
                error={locationError}
              />

              {latitude != null && longitude != null && (
                <Text style={[styles.helperHint, { color: '#15803D' }]}>
                  GPS location attached
                </Text>
              )}
            </View>

            {/* Photo Section */}
            <View style={{ gap: 8 }}>
              <Text style={[styles.fieldLabel, { color: Colors.text }]}>
                Supporting Photo (Optional)
              </Text>
              {resolvedPreview ? (
                <View style={{ gap: 10 }}>
                  <Image
                    source={{ uri: resolvedPreview }}
                    style={[styles.previewImg, { borderColor: Colors.border }]}
                    resizeMode="cover"
                  />
                  <View style={styles.btnGroup}>
                    <Pressable
                      onPress={pickImageFromGallery}
                      accessibilityRole="button"
                      style={[
                        styles.secondaryBtn,
                        { backgroundColor: Colors.card, borderColor: Colors.border },
                      ]}
                    >
                      <RotateCcw size={14} color={Colors.primary} />
                      <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                        Replace Photo
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setImageUri(null)}
                      accessibilityRole="button"
                      style={[
                        styles.secondaryBtn,
                        { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
                      ]}
                    >
                      <Trash2 size={14} color={Colors.error} />
                      <Text style={[styles.secondaryBtnText, { color: Colors.error }]}>
                        Remove Photo
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.btnGroup}>
                  <Pressable
                    onPress={pickImageFromGallery}
                    accessibilityRole="button"
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: Colors.card, borderColor: Colors.border },
                    ]}
                  >
                    <ImageIcon size={15} color={Colors.primary} />
                    <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                      Upload Photo
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={takePhoto}
                    accessibilityRole="button"
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: Colors.card, borderColor: Colors.border },
                    ]}
                  >
                    <Camera size={15} color={Colors.primary} />
                    <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                      Choose Image
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={[styles.footerRow, { borderTopColor: Colors.border }]}>
              <Pressable
                onPress={() => router.back()}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Cancel</Text>
              </Pressable>

              <Button
                title={t('SaveChanges') || 'Save Changes'}
                onPress={handleSubmit}
                loading={loading}
                loadingLabel="Saving..."
                style={{ minWidth: 180 }}
              />
            </View>
          </View>
        )}
      </View>

      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              webRaisedShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: Colors.text }]}>
              Select Category
            </Text>
            <ScrollView style={{ maxHeight: 340 }}>
              {CIVIC_CATEGORIES.map((cat) => {
                const selected = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => {
                      setCategory(cat);
                      setCategoryModalVisible(false);
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.modalOption,
                      {
                        backgroundColor: selected ? Colors.primaryLight : 'transparent',
                        borderBottomColor: Colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        { color: selected ? Colors.primary : Colors.text },
                      ]}
                    >
                      {cat}
                    </Text>
                    {selected && <Check size={16} color={Colors.primary} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. WEB EMERGENCY REPORT VIEW                                              */
/* -------------------------------------------------------------------------- */

interface WebEmergencyReportViewProps {
  Colors: any;
  router: any;
  categories: string[];
  category: string;
  setCategory: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  location: string;
  setLocation: (v: string) => void;
  latitude?: number;
  longitude?: number;
  locationLoading: boolean;
  handleGetCurrentLocation: () => void;
  imageUri: string | null;
  setImageUri: (v: string | null) => void;
  pickImageFromGallery: () => void;
  loading: boolean;
  error: string;
  successNumber: string;
  handleResetForNewEmergency: () => void;
  handlePressSubmit: () => void;
  categoryModalVisible: boolean;
  setCategoryModalVisible: (v: boolean) => void;
  confirmModalVisible: boolean;
  setConfirmModalVisible: (v: boolean) => void;
  handleConfirmedSubmit: () => void;
}

export function WebEmergencyReportView({
  Colors,
  router,
  categories,
  category,
  setCategory,
  description,
  setDescription,
  location,
  setLocation,
  latitude,
  longitude,
  locationLoading,
  handleGetCurrentLocation,
  imageUri,
  setImageUri,
  pickImageFromGallery,
  loading,
  error,
  successNumber,
  handleResetForNewEmergency,
  handlePressSubmit,
  categoryModalVisible,
  setCategoryModalVisible,
  confirmModalVisible,
  setConfirmModalVisible,
  handleConfirmedSubmit,
}: WebEmergencyReportViewProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 640;

  if (successNumber) {
    return (
      <ScrollView
        style={[styles.page, { backgroundColor: Colors.background }]}
        contentContainerStyle={[
          styles.pageContent,
          { paddingHorizontal: isCompact ? 16 : 24 },
        ]}
      >
        <View style={[styles.container, { maxWidth: 640 }]}>
          <View
            style={[
              styles.card,
              webShadow,
              { backgroundColor: Colors.card, borderColor: '#FECACA', alignItems: 'center', paddingVertical: 36 },
            ]}
          >
            <View style={[styles.emgSuccessIcon, { backgroundColor: '#FEE2E2' }]}>
              <CheckCircle2 size={28} color={Colors.error} />
            </View>
            <Text style={[styles.title, { color: Colors.text, textAlign: 'center' }]}>
              Emergency Report Dispatched
            </Text>
            <Text style={[styles.subtitle, { color: Colors.secondaryText, textAlign: 'center', maxWidth: 460 }]}>
              Your urgent civic alert has been transmitted immediately to municipal administrators. Reference number:
            </Text>
            <View style={[styles.refPill, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
              <Text style={[styles.refPillText, { color: Colors.error }]}>
                {successNumber}
              </Text>
            </View>

            <View style={styles.btnGroup}>
              <Pressable
                onPress={handleResetForNewEmergency}
                accessibilityRole="button"
                style={[styles.dangerBtn, { backgroundColor: Colors.error }]}
              >
                <Text style={styles.dangerBtnText}>Report Another Emergency</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/(tabs)/history')}
                accessibilityRole="button"
                style={[styles.secondaryBtn, { backgroundColor: Colors.card, borderColor: Colors.border }]}
              >
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                  View My Complaints
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={[styles.container, { maxWidth: WEB_FORM_MAX_WIDTH }]}>
        <View
          style={[
            styles.emergencyNoticeBar,
            { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
          ]}
        >
          <AlertTriangle size={18} color={Colors.error} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.emgNoticeTitle, { color: Colors.error }]}>
              High-Priority Civic Emergency Reporting
            </Text>
            <Text style={[styles.emgNoticeBody, { color: '#7F1D1D' }]}>
              Use this channel only for urgent hazards (fire, medical, flooding, gas leaks, downed power lines).
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.card,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={{ gap: 4 }}>
            <Text style={[styles.title, { color: Colors.text }]}>
              Report Civic Emergency
            </Text>
            <Text style={[styles.subtitle, { color: Colors.secondaryText }]}>
              Emergency submissions bypass standard queues and trigger immediate administrator alerts.
            </Text>
          </View>

          {error ? <ErrorMessage message={error} /> : null}

          <View style={{ gap: 6 }}>
            <Text style={[styles.fieldLabel, { color: Colors.text }]}>
              Emergency Type <Text style={{ color: Colors.error }}>*</Text>
            </Text>
            <Pressable
              onPress={() => setCategoryModalVisible(true)}
              accessibilityRole="button"
              style={[
                styles.selectBox,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <Text style={[styles.selectBoxText, { color: Colors.text }]}>
                {category}
              </Text>
              <ChevronDown size={16} color={Colors.secondaryText} />
            </Pressable>
          </View>

          <Input
            label="Emergency Description *"
            placeholder="Describe the immediate danger, affected area, or hazards..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            style={{ minHeight: 110, textAlignVertical: 'top' }}
          />

          <View style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.fieldLabel, { color: Colors.text }]}>
                Exact Location <Text style={{ color: Colors.error }}>*</Text>
              </Text>
              <Pressable
                onPress={handleGetCurrentLocation}
                disabled={locationLoading}
                accessibilityRole="button"
                style={[styles.inlineActionBtn, { backgroundColor: '#FEE2E2' }]}
              >
                {locationLoading ? (
                  <ActivityIndicator size="small" color={Colors.error} />
                ) : (
                  <>
                    <Navigation size={13} color={Colors.error} />
                    <Text style={[styles.inlineActionText, { color: Colors.error }]}>
                      Detect Location
                    </Text>
                  </>
                )}
              </Pressable>
            </View>

            <Input
              placeholder="Building, street name, or nearest landmark"
              value={location}
              onChangeText={setLocation}
            />

            {latitude != null && longitude != null && (
              <Text style={[styles.helperHint, { color: '#15803D' }]}>
                GPS coordinates attached
              </Text>
            )}
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.fieldLabel, { color: Colors.text }]}>
              On-Scene Photo (Optional)
            </Text>
            {imageUri ? (
              <View style={{ gap: 10 }}>
                <Image
                  source={{ uri: imageUri }}
                  style={[styles.previewImg, { borderColor: Colors.border }]}
                  resizeMode="cover"
                />
                <View style={styles.btnGroup}>
                  <Pressable
                    onPress={pickImageFromGallery}
                    accessibilityRole="button"
                    style={[styles.secondaryBtn, { backgroundColor: Colors.card, borderColor: Colors.border }]}
                  >
                    <RotateCcw size={14} color={Colors.primary} />
                    <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                      Change Photo
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setImageUri(null)}
                    accessibilityRole="button"
                    style={[styles.secondaryBtn, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}
                  >
                    <Trash2 size={14} color={Colors.error} />
                    <Text style={[styles.secondaryBtnText, { color: Colors.error }]}>
                      Remove
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={pickImageFromGallery}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: Colors.card, borderColor: Colors.border, alignSelf: 'flex-start' },
                ]}
              >
                <ImageIcon size={15} color={Colors.primary} />
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                  Attach Photo
                </Text>
              </Pressable>
            )}
          </View>

          <View style={[styles.footerRow, { borderTopColor: Colors.border }]}>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              style={[styles.secondaryBtn, { backgroundColor: Colors.card, borderColor: Colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={handlePressSubmit}
              disabled={loading}
              accessibilityRole="button"
              style={({ hovered }: any) => [
                styles.dangerBtn,
                {
                  backgroundColor: hovered ? '#B91C1C' : Colors.error,
                  opacity: loading ? 0.65 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <AlertTriangle size={15} color="#FFFFFF" />
                  <Text style={styles.dangerBtnText}>Dispatch Emergency Alert</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>

      {/* Emergency Type Modal */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              webRaisedShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: Colors.text }]}>
              Select Emergency Type
            </Text>
            <ScrollView style={{ maxHeight: 340 }}>
              {categories.map((cat) => {
                const selected = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => {
                      setCategory(cat);
                      setCategoryModalVisible(false);
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.modalOption,
                      {
                        backgroundColor: selected ? '#FEE2E2' : 'transparent',
                        borderBottomColor: Colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        { color: selected ? Colors.error : Colors.text },
                      ]}
                    >
                      {cat}
                    </Text>
                    {selected && <Check size={16} color={Colors.error} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Confirm Emergency Dispatch Modal */}
      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              webRaisedShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border, gap: 12 },
            ]}
          >
            <Text style={[styles.modalTitle, { color: Colors.error }]}>
              Confirm Emergency Alert
            </Text>
            <Text style={[styles.subtitle, { color: Colors.secondaryText }]}>
              This will immediately alert municipal emergency coordinators for a high-priority {category} incident at {location || 'the specified location'}.
            </Text>
            <View style={styles.footerRow}>
              <Pressable
                onPress={() => setConfirmModalVisible(false)}
                accessibilityRole="button"
                style={[styles.secondaryBtn, { backgroundColor: Colors.card, borderColor: Colors.border }]}
              >
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setConfirmModalVisible(false);
                  handleConfirmedSubmit();
                }}
                accessibilityRole="button"
                style={[styles.dangerBtn, { backgroundColor: Colors.error }]}
              >
                <Text style={styles.dangerBtnText}>Confirm & Send</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. WEB CHATBOT ASSISTANT VIEW                                             */
/* -------------------------------------------------------------------------- */

interface WebChatbotViewProps {
  Colors: any;
  messages: {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: Date;
  }[];
  historyLoading: boolean;
  loading: boolean;
  wsConnected: boolean;
  error: string;
  lastUserMessage: string;
  inputText: string;
  setInputText: (v: string) => void;
  handleSend: () => void;
  sendMessage: (msg: string) => void;
  handleUseLocation: () => void;
  resetChatSession: () => void;
  handleKeyPress: (e: any) => void;
  flatListRef: any;
}

export function WebChatbotView({
  Colors,
  messages,
  historyLoading,
  loading,
  wsConnected,
  error,
  lastUserMessage,
  inputText,
  setInputText,
  handleSend,
  sendMessage,
  handleUseLocation,
  resetChatSession,
  handleKeyPress,
  flatListRef,
}: WebChatbotViewProps) {
  const { width } = useWindowDimensions();
  const [inputFocused, setInputFocused] = useState(false);
  const isCompact = width < 640;

  const formatTime = (date: Date) =>
    date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View
      style={[
        styles.chatPageOuter,
        {
          backgroundColor: Colors.background,
          paddingHorizontal: isCompact ? 12 : 24,
          paddingVertical: isCompact ? 12 : 20,
        },
      ]}
    >
      <View
        style={[
          styles.chatShellCard,
          webShadow,
          { backgroundColor: Colors.card, borderColor: Colors.border },
        ]}
      >
        {/* Header */}
        <View style={[styles.chatHeader, { borderBottomColor: Colors.border }]}>
          <View style={styles.chatHeaderLeft}>
            <View style={[styles.chatBotBadge, { backgroundColor: Colors.primaryLight }]}>
              <Bot size={20} color={Colors.primary} />
            </View>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.chatHeaderTitle, { color: Colors.text }]}>
                  CivicCare Assistant
                </Text>
                <View
                  style={[
                    styles.connBadge,
                    { backgroundColor: wsConnected ? '#DCFCE7' : '#FEF3C7' },
                  ]}
                >
                  <View
                    style={[
                      styles.connDot,
                      { backgroundColor: wsConnected ? '#15803D' : '#B45309' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.connLabel,
                      { color: wsConnected ? '#15803D' : '#B45309' },
                    ]}
                  >
                    {wsConnected ? 'Connected' : 'Reconnecting'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.chatHeaderSub, { color: Colors.secondaryText }]}>
                Municipal help desk for guided reporting and complaint tracking
              </Text>
            </View>
          </View>

          <Pressable
            onPress={resetChatSession}
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.secondaryBtn,
              {
                backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                borderColor: Colors.border,
              },
            ]}
          >
            <RotateCcw size={14} color={Colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
              New Chat
            </Text>
          </Pressable>
        </View>

        {historyLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            style={{ flex: 1 }}
            contentContainerStyle={styles.chatMessagesList}
            renderItem={({ item }) => {
              const isUser = item.sender === 'user';

              if (item.id === 'welcome' && messages.length === 1) {
                return (
                  <View style={styles.chatWelcomeBox}>
                    <View style={[styles.chatWelcomeIcon, { backgroundColor: Colors.primaryLight }]}>
                      <Bot size={28} color={Colors.primary} />
                    </View>
                    <Text style={[styles.chatWelcomeTitle, { color: Colors.text }]}>
                      CivicCare Citizen Support
                    </Text>
                    <Text style={[styles.chatWelcomeDesc, { color: Colors.secondaryText }]}>
                      Ask how to report a municipal problem, check complaint status, or start a guided report.
                    </Text>
                    <View style={styles.suggestionsWrap}>
                      {QUICK_SUGGESTIONS.map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => sendMessage(s)}
                          accessibilityRole="button"
                          style={({ hovered }: any) => [
                            styles.suggestionPill,
                            {
                              backgroundColor: hovered ? '#EFF6FF' : '#F8FAFC',
                              borderColor: Colors.border,
                            },
                          ]}
                        >
                          <Text style={[styles.suggestionText, { color: Colors.primary }]}>
                            {s}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              }

              const { isCard, title, content } = parseSmartCard(item.text);

              return (
                <View
                  style={[
                    styles.msgRow,
                    { alignSelf: isUser ? 'flex-end' : 'flex-start' },
                  ]}
                >
                  {!isUser && (
                    <View style={[styles.msgAvatar, { backgroundColor: Colors.primaryLight }]}>
                      <Bot size={14} color={Colors.primary} />
                    </View>
                  )}

                  {isCard && !isUser ? (
                    <View
                      style={[
                        styles.smartCard,
                        { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                      ]}
                    >
                      <Text style={[styles.smartCardTitle, { color: Colors.text }]}>
                        {title}
                      </Text>
                      <Text style={[styles.msgText, { color: Colors.text }]}>
                        {content}
                      </Text>
                      <Text style={[styles.msgTime, { color: Colors.secondaryText }]}>
                        {formatTime(item.timestamp)}
                      </Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.msgBubble,
                        isUser
                          ? { backgroundColor: Colors.primary, borderColor: Colors.primary }
                          : { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                      ]}
                    >
                      <Text
                        style={[
                          styles.msgText,
                          { color: isUser ? '#FFFFFF' : Colors.text },
                        ]}
                      >
                        {item.text}
                      </Text>
                      <Text
                        style={[
                          styles.msgTime,
                          { color: isUser ? '#DBEAFE' : Colors.secondaryText },
                        ]}
                      >
                        {formatTime(item.timestamp)}
                      </Text>
                    </View>
                  )}

                  {isUser && (
                    <View style={[styles.msgAvatar, { backgroundColor: '#EFF6FF' }]}>
                      <UserIcon size={14} color={Colors.primary} />
                    </View>
                  )}
                </View>
              );
            }}
            ListFooterComponent={
              loading ? (
                <View style={[styles.msgRow, { alignSelf: 'flex-start', paddingVertical: 8 }]}>
                  <View style={[styles.msgAvatar, { backgroundColor: Colors.primaryLight }]}>
                    <Bot size={14} color={Colors.primary} />
                  </View>
                  <View
                    style={[
                      styles.msgBubble,
                      { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                    ]}
                  >
                    <Text style={[styles.msgText, { color: Colors.secondaryText }]}>
                      Typing response...
                    </Text>
                  </View>
                </View>
              ) : undefined
            }
          />
        )}

        {error ? (
          <View
            style={[
              styles.chatErrorBar,
              { backgroundColor: '#FEF2F2', borderTopColor: '#FECACA' },
            ]}
          >
            <AlertCircle size={16} color={Colors.error} />
            <Text style={[styles.chatErrorText, { color: Colors.error }]} numberOfLines={2}>
              {error}
            </Text>
            {lastUserMessage ? (
              <Pressable
                onPress={() => sendMessage(lastUserMessage)}
                accessibilityRole="button"
                style={[styles.retryBtn, { backgroundColor: Colors.error }]}
              >
                <Text style={styles.retryBtnText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Composer */}
        <View style={[styles.composerArea, { borderTopColor: Colors.border }]}>
          {(() => {
            if (messages.length === 0 || loading) return null;
            const lastMsg = messages[messages.length - 1];
            if (lastMsg.sender !== 'ai') return null;
            const actions = getConversationalActions(lastMsg.text);
            if (!actions) return null;
            return (
              <View style={styles.convActionsRow}>
                {actions.options.map((opt) => {
                  const isCancel = opt === 'Cancel';
                  const isSubmit = opt === 'Submit Complaint';
                  const isLocation = opt === 'Use my current location';
                  return (
                    <Pressable
                      key={opt}
                      onPress={() =>
                        isLocation ? handleUseLocation() : sendMessage(isSubmit ? 'Yes' : opt)
                      }
                      accessibilityRole="button"
                      style={[
                        styles.convActionPill,
                        isSubmit
                          ? { backgroundColor: Colors.primary, borderColor: Colors.primary }
                          : isCancel
                          ? { backgroundColor: Colors.card, borderColor: '#FECACA' }
                          : { backgroundColor: Colors.card, borderColor: Colors.primary },
                      ]}
                    >
                      {isLocation && <MapPin size={13} color={Colors.primary} />}
                      <Text
                        style={[
                          styles.convActionText,
                          {
                            color: isSubmit
                              ? '#FFFFFF'
                              : isCancel
                              ? Colors.error
                              : Colors.primary,
                          },
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            );
          })()}

          <View
            style={[
              styles.composerBox,
              {
                backgroundColor: Colors.background,
                borderColor: inputFocused ? Colors.primary : Colors.border,
              },
              webFocusStyle(inputFocused, Colors.primary),
            ]}
          >
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              onKeyPress={handleKeyPress}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Ask CivicCare Assistant anything..."
              placeholderTextColor={Colors.secondaryText}
              multiline
              maxLength={500}
              style={[
                styles.composerInput,
                { color: Colors.text },
                Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null,
              ]}
            />
            <Pressable
              onPress={handleSend}
              disabled={!inputText.trim() || loading}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={[
                styles.sendIconBtn,
                {
                  backgroundColor:
                    inputText.trim() && !loading ? Colors.primary : '#E2E8F0',
                },
              ]}
            >
              <Send
                size={15}
                color={inputText.trim() && !loading ? '#FFFFFF' : Colors.secondaryText}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageContent: { paddingVertical: 28, paddingBottom: 48 },
  container: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 18,
  },
  backRow: { flexDirection: 'row' },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 24,
    gap: 18,
  },
  title: {
    fontFamily: Typography.bold,
    fontSize: 24,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  fieldLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 16,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
  },
  selectBoxText: {
    fontFamily: Typography.medium,
    fontSize: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  inlineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  inlineActionText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
  },
  helperHint: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
  },
  previewImg: {
    width: '100%',
    maxHeight: 300,
    minHeight: 180,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: '#F1F5F9',
  },
  btnGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  dangerBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  emergencyNoticeBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  emgNoticeTitle: {
    fontFamily: Typography.bold,
    fontSize: 14,
  },
  emgNoticeBody: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  emgSuccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  refPillText: {
    fontFamily: Typography.bold,
    fontSize: 16,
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
    maxWidth: 440,
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  modalOptionText: {
    fontFamily: Typography.medium,
    fontSize: 14,
  },
  chatPageOuter: {
    flex: 1,
  },
  chatShellCard: {
    flex: 1,
    width: '100%',
    maxWidth: WEB_FORM_MAX_WIDTH,
    alignSelf: 'center',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  chatHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chatBotBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeaderTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15.5,
  },
  chatHeaderSub: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
  },
  connBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  connLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
  },
  chatMessagesList: {
    padding: 20,
    gap: 12,
  },
  chatWelcomeBox: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
    gap: 10,
  },
  chatWelcomeIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatWelcomeTitle: {
    fontFamily: Typography.bold,
    fontSize: 19,
  },
  chatWelcomeDesc: {
    fontFamily: Typography.regular,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 460,
    lineHeight: 20,
  },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    maxWidth: 620,
  },
  suggestionPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
  },
  suggestionText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    maxWidth: '78%',
  },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgBubble: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
    flexShrink: 1,
  },
  smartCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 6,
    flexShrink: 1,
  },
  smartCardTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  msgText: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  msgTime: {
    fontFamily: Typography.regular,
    fontSize: 11,
    alignSelf: 'flex-end',
  },
  chatErrorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  chatErrorText: {
    flex: 1,
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  retryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  composerArea: {
    padding: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  convActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  convActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  convActionText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
  },
  composerBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  composerInput: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 14,
    maxHeight: 110,
    minHeight: 28,
    paddingVertical: 4,
  },
  sendIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
