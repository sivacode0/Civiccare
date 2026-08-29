import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import StatusBadge from '../components/StatusBadge';
import ErrorMessage from '../components/ErrorMessage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { complaintService } from '../services/complaintService';
import { adminService, AdminUser } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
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
  Trash
} from 'lucide-react-native';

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
  const [updating, setUpdating] = useState(false);

  const fetchDetails = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.getComplaintById(id);
      setComplaint(data);
      setSelectedStatus(data.status);
      
      // If user is admin, fetch the other admin users for assignment
      if (currentUser?.role === 'admin') {
        const usersData = await adminService.getUsers();
        const adminUsers = usersData.filter(u => u.role === 'ADMIN');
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
    Alert.alert(
      "Delete Complaint",
      "Are you sure you want to delete this complaint? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/complaints/${id}`);
              Alert.alert("Success", "Complaint deleted successfully.");
              router.replace('/(tabs)/history');
            } catch (err) {
              Alert.alert("Error", handleApiError(err));
            }
          }
        }
      ]
    );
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
          {/* Category and status badge */}
          <View style={styles.rowBetween}>
            <Text style={styles.category}>{complaint.category}</Text>
            <StatusBadge status={complaint.status} />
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
          {complaint.imageUri && (
            <View style={styles.imageContainer}>
              <Text style={styles.sectionTitle}>{t('UploadPhoto')}</Text>
              <Image source={{ uri: complaint.imageUri }} style={styles.evidenceImage as any} resizeMode="cover" />
            </View>
          )}

          {/* AI Analysis Result */}
          {complaint.ai && (
            <View style={styles.aiContainer}>
              <View style={styles.divider} />
              <View style={styles.aiHeader}>
                <ShieldCheck size={18} color={Colors.success} />
                <Text style={styles.aiTitle}>AI Inferred Diagnostics</Text>
              </View>
              <View style={styles.aiCard}>
                <View style={styles.aiGrid}>
                  <View style={styles.aiGridItem}>
                    <Text style={styles.aiLabel}>AI Category</Text>
                    <Text style={styles.aiValue}>{complaint.ai.category || complaint.category}</Text>
                  </View>
                  <View style={styles.aiGridItem}>
                    <Text style={styles.aiLabel}>Severity Level</Text>
                    <Text style={[styles.aiValue, { color: getPriorityColor(complaint.ai.severity) }]}>
                      {complaint.ai.severity || complaint.priority}
                    </Text>
                  </View>
                  <View style={styles.aiGridItem}>
                    <Text style={styles.aiLabel}>Confidence</Text>
                    <Text style={styles.aiValue}>{complaint.ai.confidence}%</Text>
                  </View>
                </View>
                {complaint.ai.recommendation ? (
                  <View style={styles.aiRecRow}>
                    <Text style={styles.aiRecLabel}>Resolution Recommendation:</Text>
                    <Text style={styles.aiRecText}>{complaint.ai.recommendation}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          )}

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
});
