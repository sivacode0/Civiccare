import React from 'react';
import { 
  View, 
  Text, 
  Pressable, 
  StyleSheet, 
  TextInput, 
  ActivityIndicator, 
  KeyboardTypeOptions 
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ArrowLeft, LucideIcon } from 'lucide-react-native';

// ────────────── AppCard ──────────────
interface AppCardProps {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
}

export function AppCard({ children, style, onPress }: AppCardProps) {
  const { colors } = useTheme();

  const containerStyle = [
    styles.cardWrapper,
    { backgroundColor: colors.surface, borderColor: colors.border },
    style
  ];

  if (onPress) {
    return (
      <Pressable 
        onPress={onPress} 
        style={({ pressed }) => [
          containerStyle,
          pressed && { opacity: 0.85 }
        ] as any}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={containerStyle}>
      {children}
    </View>
  );
}

// ────────────── AppButton ──────────────
interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'success';
  loading?: boolean;
  disabled?: boolean;
  style?: any;
  icon?: LucideIcon;
}

export function AppButton({ 
  title, 
  onPress, 
  variant = 'primary', 
  loading = false, 
  disabled = false, 
  style,
  icon: Icon
}: AppButtonProps) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  const getBackgroundColor = () => {
    switch (variant) {
      case 'primary':
        return isDark ? colors.primaryLight : colors.primary;
      case 'secondary':
        return isDark ? colors.surface : colors.secondaryCard;
      case 'outline':
        return 'transparent';
      case 'danger':
        return colors.error;
      case 'success':
        return colors.success;
    }
  };

  const getTextColor = () => {
    if (variant === 'outline') return colors.primaryLight;
    if (variant === 'secondary') return colors.text;
    return '#ffffff';
  };

  const isOutline = variant === 'outline';

  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: getBackgroundColor() },
        isOutline && { borderWidth: 1.5, borderColor: colors.primaryLight },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        disabled && { opacity: 0.5 },
        pressed && { opacity: 0.85 },
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor()} size="small" />
      ) : (
        <View style={styles.btnContent}>
          {Icon && <Icon size={16} color={getTextColor()} style={{ marginRight: 6 }} />}
          <Text style={[styles.btnText, { color: getTextColor() }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ────────────── AppHeader ──────────────
interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export function AppHeader({ title, subtitle, onBack, rightAction }: AppHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.headerContainer, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
      <View style={styles.headerLeft}>
        {onBack && (
          <Pressable 
            onPress={onBack} 
            style={({ pressed }) => [
              styles.backBtn, 
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.7 }
            ]}
          >
            <ArrowLeft size={16} color={colors.text} />
          </Pressable>
        )}
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
          {subtitle && <Text style={[styles.headerSub, { color: colors.secondaryText }]}>{subtitle}</Text>}
        </View>
      </View>
      {rightAction && <View style={styles.headerRight}>{rightAction}</View>}
    </View>
  );
}

// ────────────── AppInput ──────────────
interface AppInputProps {
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  label?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  error?: string;
  icon?: LucideIcon;
  rightAction?: React.ReactNode;
  editable?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
}

export function AppInput({
  placeholder,
  value,
  onChangeText,
  label,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  error,
  icon: Icon,
  rightAction,
  editable = true,
  multiline = false,
  numberOfLines = 1,
  maxLength
}: AppInputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = React.useState(false);

  return (
    <View style={styles.inputContainer}>
      {label && <Text style={[styles.inputLabel, { color: colors.text }]}>{label}</Text>}
      <View style={[
        styles.inputRow,
        { 
          backgroundColor: colors.surface, 
          borderColor: error ? colors.error : focused ? colors.primaryLight : colors.border 
        },
        multiline && { height: 96, alignItems: 'flex-start', paddingTop: 10 }
      ]}>
        {Icon && <Icon size={16} color={error ? colors.error : focused ? colors.primaryLight : colors.secondaryText} style={styles.inputIcon} />}
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={colors.secondaryText}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={editable}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          style={[
            styles.textInputStyle, 
            { color: colors.text },
            multiline && { textAlignVertical: 'top' }
          ]}
        />
        {rightAction && <View style={styles.inputRight}>{rightAction}</View>}
      </View>
      {error && <Text style={[styles.inputErrorMsg, { color: colors.error }]}>{error}</Text>}
    </View>
  );
}

// ────────────── SectionHeader ──────────────
interface SectionHeaderProps {
  title: string;
  actionText?: string;
  onActionPress?: () => void;
}

export function SectionHeader({ title, actionText, onActionPress }: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {actionText && onActionPress && (
        <Pressable onPress={onActionPress}>
          <Text style={[styles.sectionActionText, { color: colors.primaryLight }]}>{actionText}</Text>
        </Pressable>
      )}
    </View>
  );
}

// ────────────── StatCard ──────────────
interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color?: string;
  subtitle?: string;
  style?: any;
}

export function StatCard({ title, value, icon: Icon, color = '#3B82F6', subtitle, style }: StatCardProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}14` }]}>
        <Icon size={18} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.secondaryText }]}>{title}</Text>
      {subtitle && <Text style={[styles.statSub, { color: colors.secondaryText }]}>{subtitle}</Text>}
    </View>
  );
}

// ────────────── ActionCard ──────────────
interface ActionCardProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  onPress: () => void;
  color?: string;
  style?: any;
}

export function ActionCard({ title, subtitle, icon: Icon, onPress, color = '#3B82F6', style }: ActionCardProps) {
  const { colors } = useTheme();

  return (
    <Pressable 
      onPress={onPress} 
      style={({ pressed }) => [
        styles.actionCard, 
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.85 },
        style
      ]}
    >
      <View style={[styles.actionIconBg, { backgroundColor: `${color}14` }]}>
        <Icon size={20} color={color} />
      </View>
      <View style={styles.actionCardTexts}>
        <Text style={[styles.actionTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.actionSub, { color: colors.secondaryText }]} numberOfLines={2}>{subtitle}</Text>
      </View>
    </Pressable>
  );
}

// ────────────── ProfileCard ──────────────
interface ProfileCardProps {
  name: string;
  email: string;
  avatarText: string;
  badge?: string;
  onPress?: () => void;
}

export function ProfileCard({ name, email, avatarText, badge, onPress }: ProfileCardProps) {
  const { colors } = useTheme();

  return (
    <Pressable 
      onPress={onPress} 
      style={({ pressed }) => [
        styles.profileCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.85 }
      ]}
    >
      <View style={styles.profileRow}>
        <View style={[styles.profileAvatar, { backgroundColor: colors.primaryLight }]}>
          <Text style={styles.profileAvatarText}>{avatarText}</Text>
        </View>
        <View style={styles.profileInfo}>
          <View style={styles.profileNameRow}>
            <Text style={[styles.profileName, { color: colors.text }]}>{name}</Text>
            {badge && (
              <View style={[styles.profileBadge, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                <Text style={[styles.profileBadgeText, { color: colors.primaryLight }]}>{badge}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.profileEmail, { color: colors.secondaryText }]}>{email}</Text>
        </View>
      </View>
    </Pressable>
  );
}

// Styles per Style 8
const styles = StyleSheet.create({
  cardWrapper: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  btn: {
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputContainer: {
    marginBottom: 14,
    width: '100%',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInputStyle: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  inputRight: {
    marginLeft: 8,
  },
  inputErrorMsg: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  sectionActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statCard: {
    flex: 1,
    minWidth: 130,
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  statIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statSub: {
    fontSize: 10,
    marginTop: 2,
  },
  actionCard: {
    flex: 1,
    minWidth: 130,
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  actionIconBg: {
    width: 38,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionCardTexts: {
    gap: 2,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionSub: {
    fontSize: 11,
    lineHeight: 15,
  },
  profileCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileAvatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
  },
  profileBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  profileBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  profileEmail: {
    fontSize: 12,
    marginTop: 2,
  },
});
