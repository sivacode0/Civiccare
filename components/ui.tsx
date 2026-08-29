import React from 'react';
import { 
  View, 
  Text, 
  Pressable, 
  StyleSheet, 
  TextInput, 
  ActivityIndicator, 
  Platform, 
  ViewStyle, 
  TextStyle, 
  Dimensions,
  KeyboardTypeOptions 
} from 'react-native';
import { MotiView } from 'moti';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { ArrowLeft, LucideIcon } from 'lucide-react-native';

const { width } = Dimensions.get('window');

// ────────────── AppCard ──────────────
interface AppCardProps {
  children: React.ReactNode;
  style?: any;
  gradient?: boolean;
  colorsList?: readonly [string, string, ...string[]];
  onPress?: () => void;
  animate?: boolean;
}

export function AppCard({ children, style, gradient, colorsList, onPress, animate = true }: AppCardProps) {
  const { colors, theme } = useTheme();
  
  const CardContainer = onPress ? Pressable : View;
  
  const content = gradient ? (
    <LinearGradient
      colors={colorsList || (theme === 'dark' ? ['#1e293b', '#0f172a'] : ['#f1f5f9', '#e2e8f0'])}
      start={[0, 0]}
      end={[1, 1]}
      style={[styles.cardContent, style]}
    >
      {children}
    </LinearGradient>
  ) : (
    <View style={[
      styles.cardContent, 
      { 
        backgroundColor: colors.surface, 
        borderColor: colors.border,
        shadowColor: theme === 'dark' ? '#000' : '#475569' 
      }, 
      style
    ]}>
      {children}
    </View>
  );

  const wrapperStyle = [
    styles.cardWrapper,
    !gradient && { backgroundColor: colors.surface, borderColor: colors.border }
  ];

  if (animate) {
    return (
      <MotiView
        from={{ opacity: 0, scale: 0.95, translateY: 10 }}
        animate={{ opacity: 1, scale: 1, translateY: 0 }}
        transition={{ type: 'spring', damping: 18, stiffness: 120 }}
      >
        {onPress ? (
          <Pressable 
            onPress={onPress} 
            style={({ pressed }) => [
              wrapperStyle,
              pressed && { transform: [{ scale: 0.98 }] }
            ] as any}
          >
            {content}
          </Pressable>
        ) : (
          <View style={wrapperStyle as any}>
            {content}
          </View>
        )}
      </MotiView>
    );
  }

  return onPress ? (
    <Pressable 
      onPress={onPress} 
      style={({ pressed }) => [
        wrapperStyle,
        pressed && { transform: [{ scale: 0.98 }] }
      ] as any}
    >
      {content}
    </Pressable>
  ) : (
    <View style={wrapperStyle as any}>
      {content}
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

  const getColors = () => {
    switch (variant) {
      case 'primary':
        return [colors.primary, '#1d4ed8'];
      case 'secondary':
        return theme === 'dark' ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.04)'] : ['#f1f5f9', '#e2e8f0'];
      case 'outline':
        return ['transparent', 'transparent'];
      case 'danger':
        return ['#ef4444', '#b91c1c'];
      case 'success':
        return ['#10b981', '#047857'];
    }
  };

  const getTextColor = () => {
    if (variant === 'outline') return colors.primary;
    if (variant === 'secondary') return colors.text;
    return '#ffffff';
  };

  const isOutline = variant === 'outline';

  return (
    <MotiView
      from={{ scale: 0.97, opacity: 0.9 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'timing', duration: 150 }}
      style={[styles.btnWrapper, style]}
    >
      <Pressable
        onPress={onPress}
        disabled={loading || disabled}
        style={({ pressed }) => [
          styles.btnPressable,
          isOutline && { borderWidth: 1.5, borderColor: colors.primary },
          disabled && { opacity: 0.5 },
          pressed && { transform: [{ scale: 0.97 }] }
        ]}
      >
        <LinearGradient
          colors={getColors() as any}
          start={[0, 0]}
          end={[1, 0]}
          style={styles.btnGradient}
        >
          {loading ? (
            <ActivityIndicator color={getTextColor()} size="small" />
          ) : (
            <View style={styles.btnContent}>
              {Icon && <Icon size={16} color={getTextColor()} style={{ marginRight: 6 }} />}
              <Text style={[styles.btnText, { color: getTextColor() }]}>{title}</Text>
            </View>
          )}
        </LinearGradient>
      </Pressable>
    </MotiView>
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
  const { colors, theme } = useTheme();

  return (
    <View style={[styles.headerContainer, { borderBottomColor: colors.border }]}>
      <View style={styles.headerLeft}>
        {onBack && (
          <Pressable 
            onPress={onBack} 
            style={({ pressed }) => [
              styles.backBtn, 
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { scale: 0.92 }
            ]}
          >
            <ArrowLeft size={18} color={colors.text} />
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
  const { colors, theme } = useTheme();
  const [focused, setFocused] = React.useState(false);

  return (
    <View style={styles.inputContainer}>
      {label && <Text style={[styles.inputLabel, { color: colors.secondaryText }]}>{label}</Text>}
      <View style={[
        styles.inputRow,
        { 
          backgroundColor: colors.surface, 
          borderColor: error ? '#ef4444' : focused ? colors.primary : colors.border 
        },
        multiline && { height: 100, alignItems: 'flex-start', paddingTop: 12 }
      ]}>
        {Icon && <Icon size={16} color={error ? '#ef4444' : focused ? colors.primary : colors.secondaryText} style={styles.inputIcon} />}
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
      {error && <Text style={styles.inputErrorMsg}>{error}</Text>}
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
          <Text style={[styles.sectionActionText, { color: colors.primary }]}>{actionText}</Text>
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

export function StatCard({ title, value, icon: Icon, color = '#3b82f6', subtitle, style }: StatCardProps) {
  const { colors } = useTheme();

  return (
    <AppCard style={[styles.statCard, style]}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        <Icon size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.secondaryText }]}>{title}</Text>
      {subtitle && <Text style={[styles.statSub, { color: colors.secondaryText }]}>{subtitle}</Text>}
    </AppCard>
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

export function ActionCard({ title, subtitle, icon: Icon, onPress, color = '#3b82f6', style }: ActionCardProps) {
  const { colors } = useTheme();

  return (
    <AppCard onPress={onPress} style={[styles.actionCard, style]}>
      <View style={[styles.actionIconBg, { backgroundColor: `${color}12` }]}>
        <Icon size={24} color={color} />
      </View>
      <View style={styles.actionCardTexts}>
        <Text style={[styles.actionTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.actionSub, { color: colors.secondaryText }]} numberOfLines={2}>{subtitle}</Text>
      </View>
    </AppCard>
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
  const { colors, theme } = useTheme();

  return (
    <AppCard onPress={onPress} style={styles.profileCard}>
      <View style={styles.profileRow}>
        <View style={[styles.profileAvatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.profileAvatarText}>{avatarText}</Text>
        </View>
        <View style={styles.profileInfo}>
          <View style={styles.profileNameRow}>
            <Text style={[styles.profileName, { color: colors.text }]}>{name}</Text>
            {badge && (
              <View style={[styles.profileBadge, { backgroundColor: theme === 'dark' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.08)' }]}>
                <Text style={[styles.profileBadgeText, { color: colors.primary }]}>{badge}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.profileEmail, { color: colors.secondaryText }]}>{email}</Text>
        </View>
      </View>
    </AppCard>
  );
}

// ────────────── IssueCard ──────────────
interface IssueCardProps {
  id: string;
  category: string;
  description: string;
  status: string;
  priority?: string;
  ward?: string;
  date?: string;
  onPress: () => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  'High': '#ef4444',
  'Medium': '#f59e0b',
  'Low': '#10b981',
  'Critical': '#ec4899',
  'Standard': '#64748b'
};

const STATUS_BG: Record<string, string> = {
  'Pending': 'rgba(245, 158, 11, 0.15)',
  'In Progress': 'rgba(59, 130, 246, 0.15)',
  'Resolved': 'rgba(16, 185, 129, 0.15)',
  'Rejected': 'rgba(148, 163, 184, 0.15)',
};

const STATUS_TXT: Record<string, string> = {
  'Pending': '#f59e0b',
  'In Progress': '#3b82f6',
  'Resolved': '#10b981',
  'Rejected': '#94a3b8',
};

export function IssueCard({
  id,
  category,
  description,
  status,
  priority = 'Standard',
  ward,
  date,
  onPress
}: IssueCardProps) {
  const { colors } = useTheme();

  return (
    <AppCard onPress={onPress} style={styles.issueCard}>
      <View style={styles.issueHeader}>
        <Text style={[styles.issueId, { color: colors.secondaryText }]}>#{id.substring(0, 8).toUpperCase()}</Text>
        <View style={styles.issueBadges}>
          <View style={[styles.statusBadge, { backgroundColor: STATUS_BG[status] || 'rgba(148, 163, 184, 0.15)' }]}>
            <Text style={[styles.statusBadgeText, { color: STATUS_TXT[status] || '#94a3b8' }]}>{status}</Text>
          </View>
          <View style={[styles.priorityBadge, { borderColor: `${PRIORITY_COLORS[priority] || '#64748b'}40`, backgroundColor: `${PRIORITY_COLORS[priority] || '#64748b'}08` }]}>
            <Text style={[styles.priorityBadgeText, { color: PRIORITY_COLORS[priority] || '#64748b' }]}>{priority}</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.issueCategory, { color: colors.text }]}>{category}</Text>
      <Text style={[styles.issueDesc, { color: colors.secondaryText }]} numberOfLines={2}>{description}</Text>

      <View style={[styles.issueFooter, { borderTopColor: colors.border }]}>
        <Text style={[styles.issueMetaText, { color: colors.secondaryText }]}>{ward || 'Ward Details'}</Text>
        <Text style={[styles.issueMetaText, { color: colors.secondaryText }]}>{date || new Date().toLocaleDateString()}</Text>
      </View>
    </AppCard>
  );
}

// Styles
const styles = StyleSheet.create({
  // Card
  cardWrapper: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 16,
  },
  cardContent: {
    padding: 20,
    borderRadius: 23,
  },
  // Button
  btnWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  btnPressable: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  btnGradient: {
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  // Header
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 12 : 36,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Input
  inputContainer: {
    marginBottom: 16,
    width: '100%',
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
    marginLeft: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInputStyle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    height: '100%',
  },
  inputRight: {
    marginLeft: 8,
  },
  inputErrorMsg: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
    marginLeft: 4,
  },
  // Section Header
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionActionText: {
    fontSize: 13,
    fontWeight: '800',
  },
  // Stat Card
  statCard: {
    flex: 1,
    minWidth: 140,
    marginBottom: 12,
  },
  statIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statSub: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  // Action Card
  actionCard: {
    flex: 1,
    minWidth: 140,
    marginBottom: 12,
  },
  actionIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionCardTexts: {
    gap: 2,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  actionSub: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
  },
  // Profile Card
  profileCard: {
    marginBottom: 16,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileAvatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  profileInfo: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
  },
  profileBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  profileBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  profileEmail: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  // Issue Card
  issueCard: {
    marginBottom: 14,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  issueId: {
    fontSize: 11,
    fontWeight: '700',
  },
  issueBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  priorityBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  issueCategory: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  issueDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  issueMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
