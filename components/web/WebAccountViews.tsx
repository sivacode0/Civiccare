import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Switch,
  Modal,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {
  Bell,
  ShieldAlert,
  Award,
  Volume2,
  RefreshCw,
  CheckCircle2,
  User as UserIcon,
  Mail,
  Phone,
  Settings,
  Edit3,
  LogOut,
  FilePlus2,
  ClipboardList,
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Trash2,
  Lock,
  Globe,
  Moon,
  Info,
  ChevronDown,
  Check,
  ShieldCheck,
} from 'lucide-react-native';
import Avatar from '../Avatar';
import Input from '../Input';
import Button from '../Button';
import ErrorMessage from '../ErrorMessage';
import ConfirmDialog from '../ConfirmDialog';
import { Notification } from '../../types/notification';
import { Typography } from '../../constants/theme';
import {
  WEB_CONTAINER_MAX_WIDTH,
  WEB_FORM_MAX_WIDTH,
  formatWebDateTime,
  webFocusStyle,
  webRaisedShadow,
  webShadow,
} from './WebUi';

/* -------------------------------------------------------------------------- */
/*  1. WEB NOTIFICATIONS VIEW                                                 */
/* -------------------------------------------------------------------------- */

interface WebNotificationsViewProps {
  notifications: Notification[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onMarkAsRead: (id: string) => void;
  Colors: any;
  t: (k: any) => string;
}

export function WebNotificationsView({
  notifications,
  loading,
  error,
  onRefresh,
  onMarkAsRead,
  Colors,
  t,
}: WebNotificationsViewProps) {
  const { width } = useWindowDimensions();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const isCompact = width < 640;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderIcon = (type: string, isEmergency: boolean) => {
    if (isEmergency) return <ShieldAlert size={18} color={Colors.error} />;
    switch (type) {
      case 'status_update':
        return <CheckCircle2 size={18} color={Colors.primary} />;
      case 'achievement':
        return <Award size={18} color="#15803D" />;
      case 'broadcast':
        return <Volume2 size={18} color="#B45309" />;
      default:
        return <Bell size={18} color={Colors.secondaryText} />;
    }
  };

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={[styles.container, { maxWidth: WEB_FORM_MAX_WIDTH }]}>
        <View style={[styles.headerRow, isCompact && styles.headerStack]}>
          <View style={styles.headerCopy}>
            <Text style={[styles.pageTitle, { color: Colors.text }]}>
              {t('Notifications')}
            </Text>
            <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
              Status updates, official remarks, and municipal announcements for your account.
            </Text>
          </View>

          <View style={styles.headerActions}>
            {unreadCount > 0 && (
              <View style={[styles.unreadPill, { backgroundColor: Colors.primaryLight }]}>
                <Text style={[styles.unreadPillText, { color: Colors.primary }]}>
                  {unreadCount} unread
                </Text>
              </View>
            )}
            <Pressable
              onPress={onRefresh}
              accessibilityRole="button"
              accessibilityLabel="Refresh notifications"
              onFocus={() => setFocusedId('notif-refresh')}
              onBlur={() => setFocusedId(null)}
              style={({ hovered }: any) => [
                styles.secondaryBtn,
                {
                  backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                  borderColor: Colors.border,
                },
                webFocusStyle(focusedId === 'notif-refresh', Colors.primary),
              ]}
            >
              <RefreshCw size={15} color={Colors.secondaryText} />
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                Refresh
              </Text>
            </Pressable>
          </View>
        </View>

        {error ? <ErrorMessage message={error} onRetry={onRefresh} /> : null}

        <View
          style={[
            styles.card,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border, padding: 0, overflow: 'hidden' },
          ]}
        >
          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                Loading notifications...
              </Text>
            </View>
          ) : notifications.length === 0 ? (
            <View style={styles.centerState}>
              <View style={[styles.emptyIconBox, { backgroundColor: Colors.primaryLight }]}>
                <Bell size={22} color={Colors.primary} />
              </View>
              <Text style={[styles.stateTitle, { color: Colors.text }]}>
                {t('NoNotifications')}
              </Text>
              <Text style={[styles.stateBody, { color: Colors.secondaryText }]}>
                You are all caught up. Updates to your submitted complaints will appear here.
              </Text>
            </View>
          ) : (
            notifications.map((item, idx) => {
              const isEmergency =
                item.type === 'critical_alert' ||
                item.type === 'emergency_created' ||
                item.type === 'emergency_submitted' ||
                item.title?.includes('🚨');
              const focusKey = `notif-${item.id}`;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onMarkAsRead(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={item.title}
                  onFocus={() => setFocusedId(focusKey)}
                  onBlur={() => setFocusedId(null)}
                  style={({ hovered }: any) => [
                    styles.notifRow,
                    {
                      backgroundColor: isEmergency
                        ? '#FEF2F2'
                        : !item.read
                        ? hovered
                          ? '#EFF6FF'
                          : '#F8FAFF'
                        : hovered
                        ? '#F8FAFC'
                        : Colors.card,
                      borderBottomColor: Colors.border,
                      borderBottomWidth: idx === notifications.length - 1 ? 0 : 1,
                    },
                    webFocusStyle(focusedId === focusKey, Colors.primary),
                  ]}
                >
                  <View
                    style={[
                      styles.notifIconBox,
                      {
                        backgroundColor: isEmergency
                          ? '#FEE2E2'
                          : !item.read
                          ? Colors.primaryLight
                          : '#F1F5F9',
                      },
                    ]}
                  >
                    {renderIcon(item.type, Boolean(isEmergency))}
                  </View>

                  <View style={styles.notifBodyCol}>
                    <View style={styles.notifTitleLine}>
                      {isEmergency && (
                        <View style={[styles.emergencyBadge, { backgroundColor: Colors.error }]}>
                          <Text style={styles.emergencyBadgeText}>EMERGENCY</Text>
                        </View>
                      )}
                      <Text
                        style={[
                          styles.notifTitle,
                          {
                            color: isEmergency ? Colors.error : Colors.text,
                            fontFamily: !item.read ? Typography.semiBold : Typography.medium,
                          },
                        ]}
                      >
                        {item.title}
                      </Text>
                    </View>
                    <Text style={[styles.notifBody, { color: Colors.secondaryText }]}>
                      {item.body}
                    </Text>
                    <Text style={[styles.notifTime, { color: Colors.secondaryText }]}>
                      {formatWebDateTime(item.createdAt)}
                    </Text>
                  </View>

                  {!item.read && (
                    <View style={styles.unreadMarkWrap}>
                      <View
                        style={[
                          styles.unreadDot,
                          { backgroundColor: isEmergency ? Colors.error : Colors.primary },
                        ]}
                      />
                      <Text
                        style={[
                          styles.markReadHint,
                          { color: isEmergency ? Colors.error : Colors.primary },
                        ]}
                      >
                        Mark read
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. WEB PROFILE VIEW                                                       */
/* -------------------------------------------------------------------------- */

interface WebProfileViewProps {
  user: any;
  stats: {
    reported: number;
    resolved: number;
    pending: number;
    confirmed: number;
  };
  loadingStats: boolean;
  setLogoutVisible: (v: boolean) => void;
  Colors: any;
  t: (k: any) => string;
  router: any;
  imageCacheKey: number;
}

export function WebProfileView({
  user,
  stats,
  loadingStats,
  setLogoutVisible,
  Colors,
  t,
  router,
  imageCacheKey,
}: WebProfileViewProps) {
  const { width } = useWindowDimensions();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const isTwoCols = width >= 880;
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        <View style={[styles.headerRow, isCompact && styles.headerStack]}>
          <View style={styles.headerCopy}>
            <Text style={[styles.pageTitle, { color: Colors.text }]}>
              Citizen Profile
            </Text>
            <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
              Manage your personal contact information, complaint summary, and account settings.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push('/edit-profile')}
              accessibilityRole="button"
              onFocus={() => setFocusedId('edit-profile')}
              onBlur={() => setFocusedId(null)}
              style={({ hovered }: any) => [
                styles.primaryBtn,
                { backgroundColor: hovered ? Colors.primaryDark : Colors.primary },
                webFocusStyle(focusedId === 'edit-profile', Colors.primary),
              ]}
            >
              <Edit3 size={15} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Edit Profile</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.profileGrid, isTwoCols && styles.profileGridTwoCols]}>
          {/* Left Identity Card */}
          <View
            style={[
              styles.card,
              webShadow,
              styles.identityCard,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <View style={styles.identityTop}>
              <Avatar
                imageUri={
                  user?.profileImage
                    ? `${user.profileImage}${user.profileImage.includes('?') ? '&' : '?'}v=${imageCacheKey}`
                    : undefined
                }
                name={user?.name}
                size={84}
              />
              <View style={styles.identityText}>
                <Text style={[styles.profileName, { color: Colors.text }]}>
                  {user?.name || 'Citizen User'}
                </Text>
                <View style={[styles.roleBadge, { backgroundColor: Colors.primaryLight }]}>
                  <Text style={[styles.roleBadgeText, { color: Colors.primary }]}>
                    Verified Citizen Account
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: Colors.border }]} />

            <View style={styles.contactList}>
              <View style={styles.contactItem}>
                <Mail size={16} color={Colors.secondaryText} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.contactLabel, { color: Colors.secondaryText }]}>
                    Email Address
                  </Text>
                  <Text style={[styles.contactValue, { color: Colors.text }]}>
                    {user?.email || 'Not provided'}
                  </Text>
                </View>
              </View>

              <View style={styles.contactItem}>
                <Phone size={16} color={Colors.secondaryText} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.contactLabel, { color: Colors.secondaryText }]}>
                    Phone Number
                  </Text>
                  <Text style={[styles.contactValue, { color: Colors.text }]}>
                    {user?.phone || 'Not provided'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: Colors.border }]} />

            <View style={styles.accountActionsCol}>
              <Pressable
                onPress={() => router.push('/settings')}
                accessibilityRole="button"
                onFocus={() => setFocusedId('acct-settings')}
                onBlur={() => setFocusedId(null)}
                style={({ hovered }: any) => [
                  styles.menuRowBtn,
                  {
                    backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                    borderColor: Colors.border,
                  },
                  webFocusStyle(focusedId === 'acct-settings', Colors.primary),
                ]}
              >
                <Settings size={17} color={Colors.primary} />
                <Text style={[styles.menuRowText, { color: Colors.text }]}>
                  {t('Settings')} & Preferences
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setLogoutVisible(true)}
                accessibilityRole="button"
                onFocus={() => setFocusedId('acct-logout')}
                onBlur={() => setFocusedId(null)}
                style={({ hovered }: any) => [
                  styles.menuRowBtn,
                  {
                    backgroundColor: hovered ? '#FEF2F2' : Colors.card,
                    borderColor: '#FECACA',
                  },
                  webFocusStyle(focusedId === 'acct-logout', Colors.error),
                ]}
              >
                <LogOut size={17} color={Colors.error} />
                <Text style={[styles.menuRowText, { color: Colors.error }]}>
                  {t('SignOut')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Right Activity & Stats Column */}
          <View style={styles.statsColumn}>
            <View
              style={[
                styles.card,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: Colors.text }]}>
                Civic Activity Summary
              </Text>
              <Text style={[styles.sectionSub, { color: Colors.secondaryText }]}>
                Overview of complaints associated with your citizen account.
              </Text>

              {loadingStats ? (
                <View style={{ paddingVertical: 28, alignItems: 'center' }}>
                  <ActivityIndicator color={Colors.primary} />
                </View>
              ) : (
                <View style={styles.statsGrid}>
                  <View
                    style={[
                      styles.statTile,
                      { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                    ]}
                  >
                    <Text style={[styles.statNumber, { color: Colors.text }]}>
                      {stats.reported}
                    </Text>
                    <Text style={[styles.statCaption, { color: Colors.secondaryText }]}>
                      {t('TotalReported')}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statTile,
                      { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
                    ]}
                  >
                    <Text style={[styles.statNumber, { color: '#B45309' }]}>
                      {stats.pending}
                    </Text>
                    <Text style={[styles.statCaption, { color: '#92400E' }]}>
                      Pending Review
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statTile,
                      { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' },
                    ]}
                  >
                    <Text style={[styles.statNumber, { color: '#15803D' }]}>
                      {stats.resolved}
                    </Text>
                    <Text style={[styles.statCaption, { color: '#166534' }]}>
                      {t('Resolved')}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <View
              style={[
                styles.card,
                webShadow,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: Colors.text }]}>
                Quick Actions
              </Text>
              <View style={styles.quickActionGrid}>
                <Pressable
                  onPress={() => router.push('/(tabs)/report')}
                  accessibilityRole="button"
                  onFocus={() => setFocusedId('qa-report')}
                  onBlur={() => setFocusedId(null)}
                  style={({ hovered }: any) => [
                    styles.quickTile,
                    {
                      backgroundColor: hovered ? '#EFF6FF' : '#F8FAFC',
                      borderColor: Colors.border,
                    },
                    webFocusStyle(focusedId === 'qa-report', Colors.primary),
                  ]}
                >
                  <FilePlus2 size={18} color={Colors.primary} />
                  <Text style={[styles.quickTileTitle, { color: Colors.text }]}>
                    Report a Complaint
                  </Text>
                  <Text style={[styles.quickTileSub, { color: Colors.secondaryText }]}>
                    Submit a new municipal issue
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/(tabs)/history')}
                  accessibilityRole="button"
                  onFocus={() => setFocusedId('qa-history')}
                  onBlur={() => setFocusedId(null)}
                  style={({ hovered }: any) => [
                    styles.quickTile,
                    {
                      backgroundColor: hovered ? '#EFF6FF' : '#F8FAFC',
                      borderColor: Colors.border,
                    },
                    webFocusStyle(focusedId === 'qa-history', Colors.primary),
                  ]}
                >
                  <ClipboardList size={18} color={Colors.primary} />
                  <Text style={[styles.quickTileTitle, { color: Colors.text }]}>
                    Complaint History
                  </Text>
                  <Text style={[styles.quickTileSub, { color: Colors.secondaryText }]}>
                    Check status & resolution logs
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. WEB EDIT PROFILE VIEW                                                  */
/* -------------------------------------------------------------------------- */

interface WebEditProfileViewProps {
  user: any;
  name: string;
  setName: (v: string) => void;
  nameError: string;
  clearNameError: () => void;
  phone: string;
  setPhone: (v: string) => void;
  phoneError: string;
  clearPhoneError: () => void;
  email: string;
  displayPhotoUri: string | null;
  pickImageFromGallery: () => void;
  takePhoto: () => void;
  handleRemovePhoto: () => void;
  removePhotoDialogVisible: boolean;
  confirmRemovePhoto: () => void;
  cancelRemovePhoto: () => void;
  saving: boolean;
  error: string;
  success: string;
  handleSave: () => void;
  onBack: () => void;
  Colors: any;
}

export function WebEditProfileView({
  user,
  name,
  setName,
  nameError,
  clearNameError,
  phone,
  setPhone,
  phoneError,
  clearPhoneError,
  email,
  displayPhotoUri,
  pickImageFromGallery,
  takePhoto,
  handleRemovePhoto,
  removePhotoDialogVisible,
  confirmRemovePhoto,
  cancelRemovePhoto,
  saving,
  error,
  success,
  handleSave,
  onBack,
  Colors,
}: WebEditProfileViewProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={[styles.container, { maxWidth: 760 }]}>
        <View style={styles.backRow}>
          <Pressable
            onPress={onBack}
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
              Back to Profile
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={{ gap: 4 }}>
            <Text style={[styles.pageTitle, { color: Colors.text, fontSize: 23 }]}>
              Edit Profile
            </Text>
            <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
              Update your display name, contact phone number, and profile photo.
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: Colors.border }]} />

          {/* Photo Row */}
          <View style={[styles.photoEditRow, isCompact && { flexDirection: 'column', alignItems: 'flex-start' }]}>
            {displayPhotoUri ? (
              <Image
                source={{ uri: displayPhotoUri }}
                style={[styles.editAvatarImg, { borderColor: Colors.border }]}
              />
            ) : (
              <Avatar name={name || user?.name} size={82} />
            )}

            <View style={{ flex: 1, gap: 10 }}>
              <Text style={[styles.sectionTitle, { color: Colors.text, fontSize: 14 }]}>
                Profile Photo
              </Text>
              <View style={styles.photoBtnGroup}>
                <Pressable
                  onPress={pickImageFromGallery}
                  accessibilityRole="button"
                  style={({ hovered }: any) => [
                    styles.secondaryBtn,
                    {
                      backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                      borderColor: Colors.border,
                    },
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
                  style={({ hovered }: any) => [
                    styles.secondaryBtn,
                    {
                      backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                      borderColor: Colors.border,
                    },
                  ]}
                >
                  <Camera size={15} color={Colors.primary} />
                  <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                    Choose File
                  </Text>
                </Pressable>

                {displayPhotoUri && (
                  <Pressable
                    onPress={handleRemovePhoto}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.secondaryBtn,
                      {
                        backgroundColor: hovered ? '#FEF2F2' : Colors.card,
                        borderColor: '#FECACA',
                      },
                    ]}
                  >
                    <Trash2 size={15} color={Colors.error} />
                    <Text style={[styles.secondaryBtnText, { color: Colors.error }]}>
                      Remove
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {success ? (
            <View style={styles.successBanner}>
              <CheckCircle2 size={16} color="#15803D" />
              <Text style={styles.successBannerText}>{success}</Text>
            </View>
          ) : null}

          {error ? <ErrorMessage message={error} /> : null}

          <Input
            label="Full Name *"
            placeholder="Enter your full name"
            value={name}
            onChangeText={(val) => {
              setName(val);
              if (nameError) clearNameError();
            }}
            error={nameError}
            autoCapitalize="words"
          />

          <Input
            label="Phone Number *"
            placeholder="Enter your phone number"
            value={phone}
            onChangeText={(val) => {
              setPhone(val);
              if (phoneError) clearPhoneError();
            }}
            error={phoneError}
            keyboardType="phone-pad"
          />

          <View style={{ gap: 6 }}>
            <Text style={[styles.fieldLabel, { color: Colors.text }]}>
              Email Address
            </Text>
            <View
              style={[
                styles.readOnlyInput,
                { backgroundColor: Colors.background, borderColor: Colors.border },
              ]}
            >
              <Mail size={16} color={Colors.secondaryText} />
              <Text style={[styles.readOnlyText, { color: Colors.secondaryText }]}>
                {email}
              </Text>
              <Lock size={14} color={Colors.secondaryText} />
            </View>
            <Text style={[styles.helperHint, { color: Colors.secondaryText }]}>
              Email is your primary account identifier and cannot be changed here.
            </Text>
          </View>

          <View style={styles.formFooter}>
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              style={({ hovered }: any) => [
                styles.secondaryBtn,
                {
                  backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                  borderColor: Colors.border,
                },
              ]}
            >
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>Cancel</Text>
            </Pressable>

            <Button
              title="Save Changes"
              onPress={handleSave}
              loading={saving}
              loadingLabel="Saving..."
              style={{ minWidth: 160 }}
            />
          </View>
        </View>

        <ConfirmDialog
          visible={removePhotoDialogVisible}
          title="Remove profile photo?"
          message="Are you sure you want to remove your profile photo?"
          confirmText="Remove"
          cancelText="Cancel"
          isDestructive
          onConfirm={confirmRemovePhoto}
          onCancel={cancelRemovePhoto}
        />
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. WEB SETTINGS VIEW                                                      */
/* -------------------------------------------------------------------------- */

const WEB_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
] as const;

interface WebSettingsViewProps {
  lang: string;
  setLanguage: (code: any) => void;
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
  notifications: boolean;
  toggleNotifications: (v: boolean) => void;
  userEmail?: string;
  onBack: () => void;
  onRequestLogout: () => void;
  Colors: any;
  t: (k: any) => string;
}

export function WebSettingsView({
  lang,
  setLanguage,
  darkMode,
  setDarkMode,
  notifications,
  toggleNotifications,
  userEmail,
  onBack,
  onRequestLogout,
  Colors,
  t,
}: WebSettingsViewProps) {
  const { width } = useWindowDimensions();
  const [showLangs, setShowLangs] = useState(false);
  const [infoDialog, setInfoDialog] = useState<{ title: string; body: string } | null>(null);
  const isCompact = width < 640;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={[styles.container, { maxWidth: 760 }]}>
        <View style={styles.backRow}>
          <Pressable
            onPress={onBack}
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
              Back
            </Text>
          </Pressable>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={[styles.pageTitle, { color: Colors.text }]}>
            {t('Settings')}
          </Text>
          <Text style={[styles.pageSubtitle, { color: Colors.secondaryText }]}>
            Customize language, notification preferences, and account security options.
          </Text>
        </View>

        {/* Preferences Card */}
        <View
          style={[
            styles.card,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border, gap: 0, padding: 0, overflow: 'hidden' },
          ]}
        >
          <View style={[styles.cardHeaderBar, { borderBottomColor: Colors.border }]}>
            <Text style={[styles.sectionTitle, { color: Colors.text }]}>Preferences</Text>
          </View>

          <View style={[styles.settingItemRow, { borderBottomColor: Colors.border }]}>
            <View style={styles.settingItemLeft}>
              <Moon size={18} color={Colors.primary} />
              <View>
                <Text style={[styles.settingItemTitle, { color: Colors.text }]}>
                  {t('DarkMode')}
                </Text>
                <Text style={[styles.settingItemSub, { color: Colors.secondaryText }]}>
                  Switch interface contrast preference
                </Text>
              </View>
            </View>
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{ false: '#CBD5E1', true: Colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.settingItemRow, { borderBottomColor: Colors.border }]}>
            <View style={styles.settingItemLeft}>
              <Bell size={18} color={Colors.primary} />
              <View>
                <Text style={[styles.settingItemTitle, { color: Colors.text }]}>
                  Enable Notifications
                </Text>
                <Text style={[styles.settingItemSub, { color: Colors.secondaryText }]}>
                  Receive alerts for complaint status transitions
                </Text>
              </View>
            </View>
            <Switch
              value={notifications}
              onValueChange={toggleNotifications}
              trackColor={{ false: '#CBD5E1', true: Colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Pressable
            onPress={() => setShowLangs(!showLangs)}
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.settingItemRow,
              {
                backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                borderBottomWidth: showLangs ? 1 : 0,
                borderBottomColor: Colors.border,
              },
            ]}
          >
            <View style={styles.settingItemLeft}>
              <Globe size={18} color={Colors.primary} />
              <View>
                <Text style={[styles.settingItemTitle, { color: Colors.text }]}>
                  {t('Language')}
                </Text>
                <Text style={[styles.settingItemSub, { color: Colors.secondaryText }]}>
                  Select your preferred interface language
                </Text>
              </View>
            </View>
            <View style={styles.langTrigger}>
              <Text style={[styles.langCurrentText, { color: Colors.text }]}>
                {WEB_LANGUAGES.find((l) => l.code === lang)?.label || 'English'}
              </Text>
              <ChevronDown size={15} color={Colors.secondaryText} />
            </View>
          </Pressable>

          {showLangs && (
            <View style={{ padding: 12, gap: 6, backgroundColor: '#F8FAFC' }}>
              {WEB_LANGUAGES.map((item) => {
                const selected = lang === item.code;
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => {
                      setLanguage(item.code);
                      setShowLangs(false);
                    }}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.langOptionRow,
                      {
                        backgroundColor: selected
                          ? Colors.primaryLight
                          : hovered
                          ? '#FFFFFF'
                          : 'transparent',
                        borderColor: selected ? Colors.primary : Colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langOptionLabel,
                        { color: selected ? Colors.primary : Colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {selected && <Check size={15} color={Colors.primary} />}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* Security & Information Card */}
        <View
          style={[
            styles.card,
            webShadow,
            { backgroundColor: Colors.card, borderColor: Colors.border, gap: 0, padding: 0, overflow: 'hidden' },
          ]}
        >
          <View style={[styles.cardHeaderBar, { borderBottomColor: Colors.border }]}>
            <Text style={[styles.sectionTitle, { color: Colors.text }]}>
              Security & Information
            </Text>
          </View>

          <Pressable
            onPress={() =>
              setInfoDialog({
                title: 'Change Password',
                body: `To update your password, use Forgot Password on the login screen for ${
                  userEmail || 'your registered email'
                } to receive a verification OTP.`,
              })
            }
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.settingItemRow,
              { backgroundColor: hovered ? '#F8FAFC' : Colors.card, borderBottomColor: Colors.border },
            ]}
          >
            <View style={styles.settingItemLeft}>
              <Lock size={18} color={Colors.secondaryText} />
              <Text style={[styles.settingItemTitle, { color: Colors.text }]}>
                Change Password
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() =>
              setInfoDialog({
                title: 'Privacy Policy & Data Security',
                body: 'CivicCare protects citizen identity. Anonymous reports shield your name from public feeds, and records are transmitted over encrypted connections.',
              })
            }
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.settingItemRow,
              { backgroundColor: hovered ? '#F8FAFC' : Colors.card, borderBottomColor: Colors.border },
            ]}
          >
            <View style={styles.settingItemLeft}>
              <ShieldCheck size={18} color={Colors.secondaryText} />
              <Text style={[styles.settingItemTitle, { color: Colors.text }]}>
                Privacy Policy & Data Security
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() =>
              setInfoDialog({
                title: 'About CivicCare',
                body: 'CivicCare — Report, Track, Resolve. Municipal grievance redressal platform with photo-based reporting and real-time status tracking.',
              })
            }
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.settingItemRow,
              { backgroundColor: hovered ? '#F8FAFC' : Colors.card, borderBottomColor: Colors.border },
            ]}
          >
            <View style={styles.settingItemLeft}>
              <Info size={18} color={Colors.secondaryText} />
              <Text style={[styles.settingItemTitle, { color: Colors.text }]}>
                About CivicCare
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={onRequestLogout}
            accessibilityRole="button"
            style={({ hovered }: any) => [
              styles.settingItemRow,
              { backgroundColor: hovered ? '#FEF2F2' : Colors.card, borderBottomWidth: 0 },
            ]}
          >
            <View style={styles.settingItemLeft}>
              <LogOut size={18} color={Colors.error} />
              <Text style={[styles.settingItemTitle, { color: Colors.error }]}>
                {t('SignOut')}
              </Text>
            </View>
          </Pressable>
        </View>

        <Text style={[styles.metaFooter, { color: Colors.secondaryText }]}>
          Active Locale: {lang.toUpperCase()} · CivicCare Citizen Portal
        </Text>
      </View>

      {/* Web-safe Info Modal */}
      <Modal
        visible={Boolean(infoDialog)}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoDialog(null)}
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
              {infoDialog?.title}
            </Text>
            <Text style={[styles.modalBody, { color: Colors.secondaryText }]}>
              {infoDialog?.body}
            </Text>
            <Pressable
              onPress={() => setInfoDialog(null)}
              accessibilityRole="button"
              style={[styles.primaryBtn, { backgroundColor: Colors.primary, alignSelf: 'flex-end' }]}
            >
              <Text style={styles.primaryBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  pageContent: { paddingVertical: 28, paddingBottom: 48 },
  container: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerCopy: { flex: 1, gap: 4 },
  pageTitle: {
    fontFamily: Typography.bold,
    fontSize: 26,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 22,
    gap: 16,
  },
  unreadPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  unreadPillText: {
    fontFamily: Typography.semiBold,
    fontSize: 12.5,
  },
  centerState: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stateTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  stateBody: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
    textAlign: 'center',
    maxWidth: 420,
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  notifIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  notifBodyCol: {
    flex: 1,
    gap: 4,
  },
  notifTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  emergencyBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  emergencyBadgeText: {
    fontFamily: Typography.bold,
    fontSize: 10.5,
    color: '#FFFFFF',
  },
  notifTitle: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  notifBody: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  notifTime: {
    fontFamily: Typography.regular,
    fontSize: 12,
    marginTop: 2,
  },
  unreadMarkWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  markReadHint: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  profileGrid: {
    flexDirection: 'column',
    gap: 20,
  },
  profileGridTwoCols: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  identityCard: {
    flex: 1,
    minWidth: 280,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  identityText: {
    flex: 1,
    gap: 6,
  },
  profileName: {
    fontFamily: Typography.bold,
    fontSize: 20,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  divider: { height: 1 },
  contactList: { gap: 14 },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  contactLabel: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  contactValue: {
    fontFamily: Typography.medium,
    fontSize: 14,
  },
  accountActionsCol: { gap: 10 },
  menuRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  menuRowText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  statsColumn: {
    flex: 1.5,
    gap: 20,
    minWidth: 0,
  },
  sectionTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  sectionSub: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statTile: {
    flex: 1,
    minWidth: 130,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  statNumber: {
    fontFamily: Typography.bold,
    fontSize: 26,
  },
  statCaption: {
    fontFamily: Typography.medium,
    fontSize: 12.5,
  },
  quickActionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickTile: {
    flex: 1,
    minWidth: 190,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  quickTileTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  quickTileSub: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
  },
  backRow: {
    flexDirection: 'row',
  },
  photoEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  editAvatarImg: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 1,
    backgroundColor: '#F1F5F9',
  },
  photoBtnGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderColor: '#BBF7D0',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  successBannerText: {
    fontFamily: Typography.medium,
    fontSize: 13.5,
    color: '#15803D',
  },
  fieldLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
  readOnlyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
  },
  readOnlyText: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 14,
  },
  helperHint: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  formFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    paddingTop: 8,
  },
  cardHeaderBar: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  settingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingItemTitle: {
    fontFamily: Typography.medium,
    fontSize: 14.5,
  },
  settingItemSub: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
    marginTop: 2,
  },
  langTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  langCurrentText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
  },
  langOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  langOptionLabel: {
    fontFamily: Typography.medium,
    fontSize: 13.5,
  },
  metaFooter: {
    fontFamily: Typography.regular,
    fontSize: 12.5,
    textAlign: 'center',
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
    padding: 22,
    gap: 14,
  },
  modalTitle: {
    fontFamily: Typography.bold,
    fontSize: 18,
  },
  modalBody: {
    fontFamily: Typography.regular,
    fontSize: 14,
    lineHeight: 21,
  },
});
