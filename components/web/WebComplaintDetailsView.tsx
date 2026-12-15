import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  ClipboardList,
  Edit3,
  Trash2,
  Star,
  AlertTriangle,
  Building2,
  UserCheck,
  Clock,
} from 'lucide-react-native';
import StatusBadge from '../StatusBadge';
import ErrorMessage from '../ErrorMessage';
import { Complaint } from '../../types/complaint';
import { Typography } from '../../constants/theme';
import { formatReadableLocation } from '../../utils/complaintPresentation';
import { resolveImageUrl } from '../../utils/image';
import {
  WEB_CONTAINER_MAX_WIDTH,
  formatWebDateTime,
  getWebPriorityStyle,
  webFocusStyle,
  webShadow,
} from './WebUi';

interface WebComplaintDetailsViewProps {
  complaint: Complaint | null;
  loading: boolean;
  error: string;
  currentUser: any;
  onBack: () => void;
  onRetry: () => void;
  onEdit: () => void;
  onDelete: () => void;
  rating: number;
  setRating: (n: number) => void;
  result: 'yes' | 'partially' | 'no';
  setResult: (v: 'yes' | 'partially' | 'no') => void;
  comment: string;
  setComment: (v: string) => void;
  feedbackLoading: boolean;
  feedbackError: string;
  submitFeedback: () => void;
  Colors: any;
  t: (k: any) => string;
}

export default function WebComplaintDetailsView({
  complaint,
  loading,
  error,
  currentUser,
  onBack,
  onRetry,
  onEdit,
  onDelete,
  rating,
  setRating,
  result,
  setResult,
  comment,
  setComment,
  feedbackLoading,
  feedbackError,
  submitFeedback,
  Colors,
  t,
}: WebComplaintDetailsViewProps) {
  const { width } = useWindowDimensions();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [commentFocused, setCommentFocused] = useState(false);

  const isTwoColumns = width >= 960;
  const isCompact = width < 640;

  const canModify =
    Boolean(currentUser?.id && complaint?.userId === currentUser.id) &&
    ['SUBMITTED', 'PENDING'].includes((complaint?.status || '').toUpperCase());

  const isResolved = (complaint?.status || '').toUpperCase() === 'RESOLVED';

  const resolvedImg = complaint ? resolveImageUrl(complaint.imageUri || (complaint as any).image_url) : undefined;
  const readableLocation = complaint
    ? formatReadableLocation(complaint.location, (complaint as any).address)
    : 'Location unavailable';
  const priorityStyle = getWebPriorityStyle(complaint?.priority);

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: Colors.background }]}
      contentContainerStyle={[
        styles.pageContent,
        { paddingHorizontal: isCompact ? 16 : 24 },
      ]}
    >
      <View style={styles.container}>
        {/* Top Breadcrumb + Owner Actions */}
        <View style={styles.topRow}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            onFocus={() => setFocusedId('back')}
            onBlur={() => setFocusedId(null)}
            style={({ hovered }: any) => [
              styles.backBtn,
              {
                backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                borderColor: Colors.border,
              },
              webFocusStyle(focusedId === 'back', Colors.primary),
            ]}
          >
            <ArrowLeft size={16} color={Colors.text} />
            <Text style={[styles.backBtnText, { color: Colors.text }]}>
              Back to Complaints
            </Text>
          </Pressable>

          {canModify && (
            <View style={styles.ownerActions}>
              <Pressable
                onPress={onEdit}
                accessibilityRole="button"
                accessibilityLabel={t('EditComplaint')}
                onFocus={() => setFocusedId('edit')}
                onBlur={() => setFocusedId(null)}
                style={({ hovered }: any) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: hovered ? '#F8FAFC' : Colors.card,
                    borderColor: Colors.border,
                  },
                  webFocusStyle(focusedId === 'edit', Colors.primary),
                ]}
              >
                <Edit3 size={15} color={Colors.primary} />
                <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                  {t('EditComplaint')}
                </Text>
              </Pressable>

              <Pressable
                onPress={onDelete}
                accessibilityRole="button"
                accessibilityLabel={t('DeleteComplaint')}
                onFocus={() => setFocusedId('delete')}
                onBlur={() => setFocusedId(null)}
                style={({ hovered }: any) => [
                  styles.dangerBtn,
                  {
                    backgroundColor: hovered ? '#B91C1C' : Colors.error,
                  },
                  webFocusStyle(focusedId === 'delete', Colors.error),
                ]}
              >
                <Trash2 size={15} color="#FFFFFF" />
                <Text style={styles.dangerBtnText}>{t('DeleteComplaint')}</Text>
              </Pressable>
            </View>
          )}
        </View>

        {loading ? (
          <View
            style={[
              styles.stateCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.stateText, { color: Colors.secondaryText }]}>
              Loading complaint details...
            </Text>
          </View>
        ) : error || !complaint ? (
          <View
            style={[
              styles.stateCard,
              webShadow,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <ErrorMessage message={error || 'Complaint not found.'} onRetry={onRetry} />
          </View>
        ) : (
          <View style={[styles.grid, isTwoColumns && styles.gridTwoCols]}>
            {/* Main Column */}
            <View style={styles.mainCol}>
              {/* Header & Summary Card */}
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <View style={styles.badgeHeader}>
                  <View style={styles.idGroup}>
                    {(complaint.is_emergency || complaint.is_critical) && (
                      <View
                        style={[
                          styles.emergencyTag,
                          { backgroundColor: '#FEE2E2', borderColor: '#FECACA' },
                        ]}
                      >
                        <AlertTriangle size={12} color={Colors.error} />
                        <Text style={[styles.emergencyTagText, { color: Colors.error }]}>
                          EMERGENCY
                        </Text>
                      </View>
                    )}
                    <Text style={[styles.refId, { color: Colors.primary }]}>
                      {complaint.complaint_number || `#${complaint.id}`}
                    </Text>
                    <View
                      style={[
                        styles.priorityChip,
                        { backgroundColor: priorityStyle.bg, borderColor: priorityStyle.border },
                      ]}
                    >
                      <Text style={[styles.priorityChipText, { color: priorityStyle.text }]}>
                        {priorityStyle.label} Priority
                      </Text>
                    </View>
                  </View>

                  <StatusBadge status={complaint.status} variant="web" />
                </View>

                <Text style={[styles.categoryKicker, { color: Colors.secondaryText }]}>
                  {complaint.category || 'Civic Issue'}
                </Text>

                <Text style={[styles.title, { color: Colors.text }]}>
                  {complaint.title}
                </Text>

                <View style={styles.metaBar}>
                  <View style={styles.metaItem}>
                    <Calendar size={14} color={Colors.secondaryText} />
                    <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                      Submitted {formatWebDateTime(complaint.createdAt)}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <MapPin size={14} color={Colors.secondaryText} />
                    <Text style={[styles.metaText, { color: Colors.secondaryText }]}>
                      {readableLocation}
                    </Text>
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: Colors.border }]} />

                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionLabel, { color: Colors.secondaryText }]}>
                    {t('Description')}
                  </Text>
                  <Text style={[styles.description, { color: Colors.text }]}>
                    {complaint.description}
                  </Text>
                </View>

                {resolvedImg ? (
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionLabel, { color: Colors.secondaryText }]}>
                      Submitted Photo
                    </Text>
                    <Image
                      source={{ uri: resolvedImg }}
                      style={[styles.evidenceImg, { borderColor: Colors.border }]}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}
              </View>

              {/* Status History Log */}
              {complaint.updates && complaint.updates.length > 0 && (
                <View
                  style={[
                    styles.card,
                    webShadow,
                    { backgroundColor: Colors.card, borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.cardHeading, { color: Colors.text }]}>
                    Status History Log
                  </Text>
                  <View style={styles.updatesList}>
                    {complaint.updates.map((upd, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.updateItem,
                          { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                        ]}
                      >
                        <ClipboardList size={16} color={Colors.primary} style={{ marginTop: 2 }} />
                        <View style={{ flex: 1, gap: 3 }}>
                          <Text style={[styles.updateMessage, { color: Colors.text }]}>
                            {upd.message}
                          </Text>
                          <Text style={[styles.updateTime, { color: Colors.secondaryText }]}>
                            {formatWebDateTime(upd.time)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Resolution Feedback (only when RESOLVED) */}
              {isResolved && (
                <View
                  style={[
                    styles.card,
                    webShadow,
                    { backgroundColor: Colors.card, borderColor: Colors.border },
                  ]}
                >
                  <Text style={[styles.cardHeading, { color: Colors.text }]}>
                    {t('ResolutionFeedback')}
                  </Text>
                  <Text style={[styles.feedbackSub, { color: Colors.secondaryText }]}>
                    Let municipal teams know how well this issue was resolved.
                  </Text>

                  <View style={styles.ratingRow}>
                    {[1, 2, 3, 4, 5].map((num) => (
                      <Pressable
                        key={num}
                        onPress={() => setRating(num)}
                        accessibilityRole="button"
                        accessibilityLabel={`Rate ${num} star`}
                        style={styles.starBtn}
                      >
                        <Star
                          size={24}
                          color={num <= rating ? Colors.primary : '#CBD5E1'}
                          fill={num <= rating ? Colors.primary : 'transparent'}
                        />
                      </Pressable>
                    ))}
                  </View>

                  <View style={styles.resultRow}>
                    {(['yes', 'partially', 'no'] as const).map((val) => {
                      const active = result === val;
                      return (
                        <Pressable
                          key={val}
                          onPress={() => setResult(val)}
                          accessibilityRole="button"
                          style={[
                            styles.resultPill,
                            {
                              backgroundColor: active ? Colors.primary : '#F8FAFC',
                              borderColor: active ? Colors.primary : Colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.resultPillText,
                              { color: active ? '#FFFFFF' : Colors.text },
                            ]}
                          >
                            {val === 'yes'
                              ? 'Yes, Resolved'
                              : val === 'partially'
                              ? 'Partially'
                              : 'No'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <TextInput
                    placeholder={t('AdditionalComments')}
                    placeholderTextColor={Colors.secondaryText}
                    value={comment}
                    onChangeText={setComment}
                    multiline
                    numberOfLines={3}
                    onFocus={() => setCommentFocused(true)}
                    onBlur={() => setCommentFocused(false)}
                    style={[
                      styles.commentBox,
                      {
                        color: Colors.text,
                        backgroundColor: Colors.background,
                        borderColor: commentFocused ? Colors.primary : Colors.border,
                      },
                      Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null,
                      webFocusStyle(commentFocused, Colors.primary),
                    ]}
                  />

                  {feedbackError ? (
                    <Text style={[styles.feedbackErr, { color: Colors.error }]}>
                      {feedbackError}
                    </Text>
                  ) : null}

                  <Pressable
                    onPress={submitFeedback}
                    disabled={feedbackLoading}
                    accessibilityRole="button"
                    style={({ hovered }: any) => [
                      styles.submitFeedbackBtn,
                      {
                        backgroundColor: hovered ? Colors.primaryDark : Colors.primary,
                        opacity: feedbackLoading ? 0.65 : 1,
                      },
                    ]}
                  >
                    {feedbackLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.submitFeedbackText}>{t('SubmitFeedback')}</Text>
                    )}
                  </Pressable>
                </View>
              )}
            </View>

            {/* Sidebar Column */}
            <View style={styles.sideCol}>
              {/* Assignment & SLA Card */}
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <Text style={[styles.cardHeading, { color: Colors.text }]}>
                  Handling Department
                </Text>

                <View style={styles.sideRow}>
                  <View style={[styles.sideIconBox, { backgroundColor: Colors.primaryLight }]}>
                    <Building2 size={16} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sideLabel, { color: Colors.secondaryText }]}>
                      Assigned Department
                    </Text>
                    <Text style={[styles.sideValue, { color: Colors.text }]}>
                      {complaint.department || 'General Municipal Services'}
                    </Text>
                  </View>
                </View>

                <View style={styles.sideRow}>
                  <View style={[styles.sideIconBox, { backgroundColor: Colors.primaryLight }]}>
                    <UserCheck size={16} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sideLabel, { color: Colors.secondaryText }]}>
                      Assigned Officer
                    </Text>
                    <Text style={[styles.sideValue, { color: Colors.text }]}>
                      {complaint.assigned_officer?.name || 'Pending Assignment'}
                    </Text>
                  </View>
                </View>

                {complaint.due_date && (
                  <View style={[styles.slaBlock, { borderTopColor: Colors.border }]}>
                    <View style={styles.sideRow}>
                      <View style={[styles.sideIconBox, { backgroundColor: '#F1F5F9' }]}>
                        <Clock size={16} color={Colors.secondaryText} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sideLabel, { color: Colors.secondaryText }]}>
                          Target Resolution
                        </Text>
                        <Text style={[styles.sideValue, { color: Colors.text }]}>
                          {formatWebDateTime(complaint.due_date)}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.slaPill,
                        complaint.sla_status === 'OVERDUE'
                          ? { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }
                          : complaint.sla_status === 'DUE SOON'
                          ? { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }
                          : { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.slaPillText,
                          complaint.sla_status === 'OVERDUE'
                            ? { color: '#C62828' }
                            : complaint.sla_status === 'DUE SOON'
                            ? { color: '#B45309' }
                            : { color: '#15803D' },
                        ]}
                      >
                        SLA: {complaint.sla_status || 'ON TIME'}
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Resolution Timeline Card */}
              <View
                style={[
                  styles.card,
                  webShadow,
                  { backgroundColor: Colors.card, borderColor: Colors.border },
                ]}
              >
                <Text style={[styles.cardHeading, { color: Colors.text }]}>
                  Resolution Timeline
                </Text>

                <View style={styles.timelineList}>
                  {complaint.timeline && complaint.timeline.length > 0 ? (
                    complaint.timeline.map((event, index) => {
                      const isLast = index === (complaint.timeline?.length || 0) - 1;
                      return (
                        <View key={event.stage} style={styles.timelineItem}>
                          <View style={styles.timelineLeft}>
                            <View
                              style={[
                                styles.timelineDot,
                                {
                                  backgroundColor: event.done ? Colors.primary : '#E2E8F0',
                                  borderColor: event.done ? Colors.primary : '#CBD5E1',
                                },
                              ]}
                            >
                              {event.done && <ShieldCheck size={12} color="#FFFFFF" />}
                            </View>
                            {!isLast && (
                              <View
                                style={[
                                  styles.timelineLine,
                                  { backgroundColor: event.done ? Colors.primary : Colors.border },
                                ]}
                              />
                            )}
                          </View>
                          <View style={styles.timelineRight}>
                            <Text
                              style={[
                                styles.timelineStage,
                                { color: event.done ? Colors.text : Colors.secondaryText },
                              ]}
                            >
                              {event.stage}
                            </Text>
                            {event.time ? (
                              <Text style={[styles.timelineTime, { color: Colors.secondaryText }]}>
                                {formatWebDateTime(event.time)}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <View style={styles.timelineItem}>
                      <View style={styles.timelineLeft}>
                        <View
                          style={[
                            styles.timelineDot,
                            { backgroundColor: Colors.primary, borderColor: Colors.primary },
                          ]}
                        >
                          <ShieldCheck size={12} color="#FFFFFF" />
                        </View>
                      </View>
                      <View style={styles.timelineRight}>
                        <Text style={[styles.timelineStage, { color: Colors.text }]}>
                          Submitted
                        </Text>
                        <Text style={[styles.timelineTime, { color: Colors.secondaryText }]}>
                          {formatWebDateTime(complaint.createdAt)}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  pageContent: {
    paddingVertical: 28,
    paddingBottom: 48,
  },
  container: {
    width: '100%',
    maxWidth: WEB_CONTAINER_MAX_WIDTH,
    alignSelf: 'center',
    gap: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  backBtnText: {
    fontFamily: Typography.medium,
    fontSize: 13.5,
  },
  ownerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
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
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  dangerBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  stateCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  stateText: {
    fontFamily: Typography.regular,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'column',
    gap: 20,
  },
  gridTwoCols: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  mainCol: {
    flex: 1.7,
    gap: 20,
    minWidth: 0,
  },
  sideCol: {
    flex: 1,
    gap: 20,
    minWidth: 280,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  badgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  idGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  emergencyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  emergencyTagText: {
    fontFamily: Typography.bold,
    fontSize: 11,
  },
  refId: {
    fontFamily: Typography.bold,
    fontSize: 14,
  },
  priorityChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  priorityChipText: {
    fontFamily: Typography.semiBold,
    fontSize: 11.5,
  },
  categoryKicker: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: Typography.bold,
    fontSize: 22,
    lineHeight: 29,
    letterSpacing: -0.3,
  },
  metaBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
  },
  divider: {
    height: 1,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  description: {
    fontFamily: Typography.regular,
    fontSize: 15,
    lineHeight: 23,
  },
  evidenceImg: {
    width: '100%',
    maxHeight: 360,
    minHeight: 220,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: '#F1F5F9',
  },
  cardHeading: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  updatesList: {
    gap: 10,
  },
  updateItem: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  updateMessage: {
    fontFamily: Typography.medium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  updateTime: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  feedbackSub: {
    fontFamily: Typography.regular,
    fontSize: 13.5,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 8,
  },
  starBtn: {
    padding: 4,
  },
  resultRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  resultPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  resultPillText: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  commentBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    minHeight: 88,
    fontFamily: Typography.regular,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  feedbackErr: {
    fontFamily: Typography.medium,
    fontSize: 13,
  },
  submitFeedbackBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  submitFeedbackText: {
    fontFamily: Typography.semiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  sideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sideIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideLabel: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
  sideValue: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  slaBlock: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  slaPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  slaPillText: {
    fontFamily: Typography.semiBold,
    fontSize: 11.5,
  },
  timelineList: {
    marginTop: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineLeft: {
    alignItems: 'center',
    width: 24,
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 22,
    marginVertical: 3,
  },
  timelineRight: {
    flex: 1,
    paddingBottom: 18,
    gap: 2,
  },
  timelineStage: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
  },
  timelineTime: {
    fontFamily: Typography.regular,
    fontSize: 12,
  },
});
