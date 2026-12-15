import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Alert, Platform, TextInput } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import StatusBadge from '../components/StatusBadge';
import ErrorMessage from '../components/ErrorMessage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { complaintService } from '../services/complaintService';
import { adminService, AdminUser } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { resolveImageUrl } from '../utils/image';
import { api } from '../services/api';
import { Complaint } from '../types/complaint';
import { handleApiError } from '../services/api';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  AlertTriangle, 
  ShieldCheck, 
  ClipboardList, 
  ShieldAlert,
  User as UserIcon,
  Check,
  Edit3,
  Trash,
  Star
} from 'lucide-react-native';
import { Config } from '../constants/config';
import WebUserShell from '../components/web/WebUserShell';
import WebComplaintDetailsView from '../components/web/WebComplaintDetailsView';
import WebAdminShell from '../components/web/admin/WebAdminShell';
import WebAdminComplaintDetailsView from '../components/web/admin/WebAdminComplaintDetailsView';

const STATUS_OPTIONS = [
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Rejected', value: 'REJECTED' }
];

export default function ComplaintDetails() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user: currentUser } = useAuth();

  // States
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Admin-specific States
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedAdminId, setSelectedAdminId] = useState<number | null>(null);
  // Feedback states
  const [rating, setRating] = useState(0);
  const [result, setResult] = useState<'yes' | 'partially' | 'no'>('yes');
  const [comment, setComment] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [updating, setUpdating] = useState(false);

  const submitFeedback = async () => {
    if (!complaint) return;
    setFeedbackLoading(true);
    setFeedbackError('');
    try {
      await complaintService.submitFeedback(complaint.id, {
        rating,
        result,
        comment,
      });
      Alert.alert('Success', 'Feedback submitted successfully.');
    } catch (err: any) {
      setFeedbackError(handleApiError(err));
    } finally {
      setFeedbackLoading(false);
    }
  };

  const fetchDetails = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.getComplaintById(id);
      setComplaint(data);
      setSelectedStatus(data.status);
      
      // If user is admin, fetch the other admin users for assignment
      if (currentUser?.role?.toLowerCase() === 'admin') {
        const usersData = await adminService.getUsers();
        const adminUsers = usersData.filter(u => u.role?.toLowerCase() === 'admin');
        setAdmins(adminUsers);
      }
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id, currentUser]);

  
  const handleEdit = () => {
    router.push(`/edit-complaint?id=${id}`);
  };

  const handleDelete = () => {
    const performDelete = async () => {
      try {
        await api.delete(`/complaints/${id}`);
        if (Platform.OS === 'web') {
          window.alert("Complaint deleted successfully.");
        } else {
          Alert.alert("Success", "Complaint deleted successfully.");
        }
        router.replace('/(tabs)/history');
      } catch (err) {
        if (Platform.OS === 'web') {
          window.alert(handleApiError(err));
        } else {
          Alert.alert("Error", handleApiError(err));
        }
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this complaint? This action cannot be undone.")) {
        performDelete();
      }
    } else {
      Alert.alert(
        "Delete Complaint",
        "Are you sure you want to delete this complaint? This action cannot be undone.",
        [
          { text: "Cancel", style: "cancel" },
          { 
            text: "Delete", 
            style: "destructive",
            onPress: performDelete
          }
        ]
      );
    }
  };

  const handleAdminUpdate = async () => {
    if (!id) return;
    setUpdating(true);
    try {
      await api.put(`/complaints/${id}`, {
        status: selectedStatus,
        assigned_admin_id: selectedAdminId
      });
      Alert.alert('Success', 'Complaint updated successfully.');
      await fetchDetails();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail || 'Failed to update complaint.');
    } finally {
      setUpdating(false);
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'Critical':
      case 'High':
        return Colors.error;
      case 'Medium':
        return Colors.warning;
      case 'Low':
      default:
        return Colors.success;
    }
  };

  const formatFullDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return '';
    }
  };

  if (Platform.OS === 'web' && currentUser?.role?.toLowerCase() !== 'admin') {
    return (
      <WebUserShell>
        <WebComplaintDetailsView
          complaint={complaint}
          loading={loading}
          error={error}
          currentUser={currentUser}
          onBack={() => router.back()}
          onRetry={fetchDetails}
          onEdit={handleEdit}
          onDelete={handleDelete}
          rating={rating}
          setRating={setRating}
          result={result}
          setResult={setResult}
          comment={comment}
          setComment={setComment}
          feedbackLoading={feedbackLoading}
          feedbackError={feedbackError}
          submitFeedback={submitFeedback}
          Colors={Colors}
          t={t}
        />
      </WebUserShell>
    );
  }

  if (Platform.OS === 'web' && currentUser?.role?.toLowerCase() === 'admin') {
    return (
      <WebAdminShell>
        <WebAdminComplaintDetailsView
          complaint={complaint}
          loading={loading}
          error={error}
          onBack={() => router.back()}
          onRetry={fetchDetails}
          statusOptions={STATUS_OPTIONS}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          admins={admins}
          selectedAdminId={selectedAdminId}
          setSelectedAdminId={setSelectedAdminId}
          updating={updating}
          onApplyChanges={handleAdminUpdate}
          Colors={Colors}
          t={t}
        />
      </WebAdminShell>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => router.back()} 
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('ComplaintDetails')}</Text>
        <View style={{ width: 44 }} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      ) : error || !complaint ? (
        <View style={styles.centerContainer}>
          <ErrorMessage message={error || 'Complaint not found.'} onRetry={fetchDetails} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          

          {/* Citizen Actions (Edit / Delete) */}
          {currentUser?.id === complaint.userId && ['SUBMITTED', 'PENDING'].includes(complaint.status) && (
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
              <TouchableOpacity style={[styles.actionButton, { backgroundColor: Colors.primary }]} onPress={handleEdit}>
                <Edit3 size={16} color="#FFF" />
                <Text style={styles.actionButtonText}>{t('EditComplaint')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionButton, { backgroundColor: Colors.error }]} onPress={handleDelete}>
                <Trash size={16} color="#FFF" />
                <Text style={styles.actionButtonText}>{t('DeleteComplaint')}</Text>
              </TouchableOpacity>
            </View>
          )}
          {/* Ref Number & Status Header */}
          <View style={styles.refHeaderCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {complaint.is_emergency || complaint.is_critical ? (
                <View style={styles.emergencyTagBadge}>
                  <Text style={styles.emergencyTagBadgeText}>EMERGENCY</Text>
                </View>
              ) : null}
              <Text style={styles.refNumberTitle}>{complaint.complaint_number || `#${complaint.id}`}</Text>
            </View>
            <StatusBadge status={complaint.status} />
          </View>

          {/* Category */}
          <View style={styles.rowBetween}>
            <Text style={styles.category}>{complaint.category}</Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>{complaint.title}</Text>

          {/* Date and priority */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Calendar size={15} color={Colors.secondaryText} />
              <Text style={styles.metaText}>{formatFullDate(complaint.createdAt)}</Text>
            </View>

            <View style={styles.metaItem}>
              <AlertTriangle size={15} color={getPriorityColor(complaint.priority)} />
              <Text style={[styles.metaText, { color: getPriorityColor(complaint.priority), fontWeight: '700' }]}>
                {complaint.priority} Priority
              </Text>
            </View>
          </View>

          {/* Department, Officer & SLA Information Card */}
          <View style={styles.deptSlaCard}>
            <View style={styles.deptSlaRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.deptSlaLabel}>Assigned Department</Text>
                <Text style={styles.deptSlaValue}>{complaint.department || 'General Municipal Services'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.deptSlaLabel}>Assigned Officer</Text>
                <Text style={styles.deptSlaValue}>
                  {complaint.assigned_officer?.name || 'Pending Assignment'}
                </Text>
              </View>
            </View>

            {complaint.due_date && (
              <View style={[styles.deptSlaRow, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deptSlaLabel}>SLA Target Resolution</Text>
                  <Text style={styles.deptSlaValue}>{formatFullDate(complaint.due_date)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.deptSlaLabel}>SLA Compliance</Text>
                  <View style={[
                    styles.slaBadge,
                    complaint.sla_status === 'OVERDUE' ? { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#ef4444' } :
                    complaint.sla_status === 'DUE SOON' ? { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#f59e0b' } :
                    { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10b981' }
                  ]}>
                    <Text style={[
                      styles.slaBadgeText,
                      complaint.sla_status === 'OVERDUE' ? { color: '#ef4444' } :
                      complaint.sla_status === 'DUE SOON' ? { color: '#f59e0b' } :
                      { color: '#10b981' }
                    ]}>
                      {complaint.sla_status || 'ON TIME'}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          <View style={styles.divider} />

          {/* Description */}
          <Text style={styles.sectionTitle}>{t('Description')}</Text>
          <Text style={styles.description}>{complaint.description}</Text>

          {/* Location */}
          <Text style={styles.sectionTitle}>{t('Location')}</Text>
          <View style={styles.locationContainer}>
            <MapPin size={18} color={Colors.primaryLight} />
            <Text style={styles.locationText}>{complaint.location}</Text>
          </View>

          {/* Image */}
          {complaint.imageUri && (() => {
            const constructedUri = resolveImageUrl(complaint.imageUri);
            
            console.log(`[Diagnostic] Detail View - Stored image path: ${complaint.imageUri}`);
            console.log(`[Diagnostic] Detail View - Stored image path: ${complaint.imageUri}`);
            console.log(`[Diagnostic] Detail View - Constructed URL: ${constructedUri}`);

            return (
              <View style={styles.imageContainer}>
                <Text style={styles.sectionTitle}>{t('UploadPhoto')}</Text>
                <Image 
                  source={{ uri: constructedUri }} 
                  style={styles.evidenceImage as any} 
                  resizeMode="cover" 
                  onLoad={() => console.log(`[Diagnostic] Detail View Image loaded successfully`)}
                  onError={(e) => console.log(`[Diagnostic] Detail View Image failed to load:`, e.nativeEvent)}
                />
              </View>
            );
          })()}

          <View style={styles.divider} />

          {/* Resolution Timeline */}
          <Text style={styles.sectionTitle}>Resolution Timeline</Text>
          <View style={styles.timelineContainer}>
            {complaint.timeline && complaint.timeline.length > 0 ? (
              complaint.timeline.map((event, index) => {
                const isLast = index === (complaint.timeline?.length || 0) - 1;
                return (
                  <View key={event.stage} style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <View style={[
                        styles.timelineDot,
                        event.done && styles.timelineDotActive
                      ]}>
                        {event.done && <ShieldCheck size={12} color="#ffffff" />}
                      </View>
                      {!isLast && (
                        <View style={[
                          styles.timelineLine,
                          event.done && styles.timelineLineActive
                        ]} />
                      )}
                    </View>
                    <View style={styles.timelineRight}>
                      <Text style={[
                        styles.timelineStage,
                        event.done && styles.timelineStageActive
                      ]}>
                        {event.stage}
                      </Text>
                      {event.time ? (
                        <Text style={styles.timelineTime}>{formatFullDate(event.time)}</Text>
                      ) : null}
                    </View>
                  </View>
                );
              })
            ) : (
              <View style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineDot, styles.timelineDotActive]}>
                    <ShieldCheck size={12} color="#ffffff" />
                  </View>
                </View>
                <View style={styles.timelineRight}>
                  <Text style={[styles.timelineStage, styles.timelineStageActive]}>Submitted</Text>
                  <Text style={styles.timelineTime}>{formatFullDate(complaint.createdAt)}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Administrator / Inspector Updates logs */}
          {complaint.updates && complaint.updates.length > 0 && (
            <View style={styles.updatesContainer}>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Status History Log</Text>
              {complaint.updates.map((update, index) => (
                <View key={index} style={styles.updateCard}>
                  <ClipboardList size={16} color={Colors.primaryLight} style={styles.updateIcon} />
                  <View style={styles.updateBody}>
                    <Text style={styles.updateMessage}>{update.message}</Text>
                    <Text style={styles.updateTime}>{formatFullDate(update.time)}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Resolution Feedback */}
          {complaint && complaint.status === 'Resolved' && (
            <View style={styles.feedbackContainer}>
              <Text style={styles.sectionTitle}>{t('ResolutionFeedback')}</Text>
              {/* Rating Stars */}
              <View style={styles.ratingRow}>
                {[1,2,3,4,5].map(num => (
                  <TouchableOpacity key={num} onPress={() => setRating(num)} activeOpacity={0.7}>
                    <Star size={24} color={num <= rating ? Colors.primary : Colors.secondaryText} />
                  </TouchableOpacity>
                ))}
              </View>
              {/* Result Selector */}
              <View style={styles.resultRow}>
                {(['yes','partially','no'] as const).map(val => (
                  <TouchableOpacity
                    key={val}
                    onPress={() => setResult(val)}
                    style={[styles.resultChip, result === val && {backgroundColor: Colors.primary}]}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.resultChipText, result === val && {color:'#fff'}]}>
                      {val.charAt(0).toUpperCase() + val.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {/* Optional comment */}
              <TextInput
                placeholder={t('AdditionalComments')}
                value={comment}
                onChangeText={setComment}
                multiline
                style={styles.commentInput}
              />
              {feedbackError ? <Text style={styles.errorText}>{feedbackError}</Text> : null}
              <TouchableOpacity
                style={[styles.submitBtn, {backgroundColor: Colors.success}]}
                onPress={submitFeedback}
                disabled={feedbackLoading}
                activeOpacity={0.8}
              >
                {feedbackLoading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.submitBtnText}>{t('SubmitFeedback')}</Text>
                }
              </TouchableOpacity>
            </View>
          )}

          {/* Administrator Panel Controls */}
          {currentUser?.role === 'admin' && (
            <View style={styles.adminPanel}>
              <View style={styles.divider} />
              <View style={styles.adminPanelHeader}>
                <ShieldAlert size={20} color={Colors.error} />
                <Text style={styles.adminPanelTitle}>Administrator Controls</Text>
              </View>

              {/* Status Picker */}
              <Text style={styles.controlLabel}>{t('Status')}</Text>
              <View style={styles.statusRow}>
                {STATUS_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setSelectedStatus(opt.value)}
                    style={[
                      styles.statusChip,
                      selectedStatus === opt.value && styles.statusChipActive
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.statusChipText,
                      selectedStatus === opt.value && styles.statusChipTextActive
                    ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Assign Officer */}
              <Text style={styles.controlLabel}>Assign Inspecting Officer</Text>
              {admins.length === 0 ? (
                <Text style={styles.emptyAdminsText}>Loading available officers...</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.adminsScroll}>
                  {admins.map(adm => {
                    const isSelected = selectedAdminId === parseInt(adm.id);
                    return (
                      <TouchableOpacity
                        key={adm.id}
                        onPress={() => setSelectedAdminId(isSelected ? null : parseInt(adm.id))}
                        style={[
                          styles.adminChip,
                          isSelected && styles.adminChipActive
                        ]}
                        activeOpacity={0.7}
                      >
                        <UserIcon size={14} color={isSelected ? '#ffffff' : Colors.secondaryText} />
                        <Text style={[
                          styles.adminChipText,
                          isSelected && styles.adminChipTextActive
                        ]}>
                          {adm.name}
                        </Text>
                        {isSelected && <Check size={12} color="#ffffff" style={styles.checkIcon} />}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Save Button */}
              <TouchableOpacity
                onPress={handleAdminUpdate}
                disabled={updating}
                style={styles.saveBtn}
                activeOpacity={0.8}
              >
                {updating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveBtnText}>Apply Control Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 80,
  },
  refHeaderCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  refNumberTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  emergencyTagBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  emergencyTagBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  category: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primaryLight,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 30,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: Colors.secondaryText,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: Colors.text,
    lineHeight: 24,
    marginBottom: 20,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 20,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  imageContainer: {
    marginTop: 8,
    marginBottom: 20,
  },
  evidenceImage: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    backgroundColor: Colors.card,
  },
  aiContainer: {
    marginTop: 4,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  aiTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.success,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  aiCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.15)',
    padding: 16,
    gap: 12,
  },
  aiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  aiGridItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.secondaryCard,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  aiLabel: {
    fontSize: 10,
    color: Colors.secondaryText,
    fontWeight: '700',
    marginBottom: 4,
  },
  aiValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  aiRecRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    gap: 4,
  },
  aiRecLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.secondaryText,
  },
  aiRecText: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 18,
  },
  timelineContainer: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 16,
  },
  timelineLeft: {
    alignItems: 'center',
  },
  deptSlaCard: {
    backgroundColor: Colors.secondaryCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginTop: 12,
    marginBottom: 4,
  },
  deptSlaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  deptSlaLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  deptSlaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  slaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  slaBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineDotActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 36,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  timelineLineActive: {
    backgroundColor: Colors.primary,
  },
  timelineRight: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineStage: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  timelineStageActive: {
    color: Colors.text,
    fontWeight: '800',
  },
  timelineTime: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginTop: 4,
  },
  updatesContainer: {
    marginTop: 8,
  },
  updateCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  updateIcon: {
    marginTop: 2,
    marginRight: 10,
  },
  updateBody: {
    flex: 1,
  },
  updateMessage: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  updateTime: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginTop: 6,
  },
  adminPanel: {
    marginTop: 8,
  },
  adminPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  adminPanelTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.error,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  controlLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginTop: 8,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusChipActive: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondaryText,
  },
  statusChipTextActive: {
    color: '#ffffff',
  },
  emptyAdminsText: {
    fontSize: 13,
    color: Colors.secondaryText,
    marginBottom: 16,
  },
  adminsScroll: {
    gap: 8,
    paddingRight: 16,
    marginBottom: 20,
  },
  adminChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  adminChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  adminChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.secondaryText,
  },
  adminChipTextActive: {
    color: '#ffffff',
  },
  checkIcon: {
    marginLeft: 2,
  },
  saveBtn: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  // Feedback UI styles
  feedbackContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  resultRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  resultChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.secondaryCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resultChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  commentInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
    color: Colors.text,
    backgroundColor: Colors.card,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginBottom: 8,
  },
  submitBtn: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
