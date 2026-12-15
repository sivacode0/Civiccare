import { api } from './api';
import { isTestAccount, isTestComplaint } from '../utils/genuineData';

export interface AdminStats {
  totalUsers: number;
  totalComplaints: number;
  byStatus: {
    resolved: number;
    inProgress: number;
    pending: number;
    rejected: number;
  };
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
}

export interface AdminAnalytics {
  total_complaints: number;
  pending_complaints: number;
  in_progress_complaints: number;
  resolved_complaints: number;
  rejected_complaints: number;
  critical_incidents: number;
  active_critical_incidents: number;
  emergency_complaints: number;
  average_resolution_time: number;
  resolution_rate: number;
  average_feedback_rating: number;
  total_feedback: number;
  unread_notifications: number;
  complaints_by_category: Record<string, number>;
  complaints_by_status: Record<string, number>;
  complaints_by_priority: Record<string, number>;
  complaints_by_location: Record<string, number>;
  resolution_trends: Array<{ date: string; count: number }>;
  feedback_rating_distribution: Record<string, number>;
  critical_incident_trends: Array<{ date: string; count: number }>;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  city: string;
  address: string;
  profileImage: string;
  isActive: boolean;
  emailVerified: boolean;
  complaintCount: number;
  createdAt: string;
}

export interface AdminUserDetails extends AdminUser {
  complaints?: AdminComplaintSummary[];
  stats?: {
    total_reports: number;
    pending_reports: number;
    in_progress_reports: number;
    resolved_reports: number;
    emergency_reports: number;
    critical_reports: number;
  };
}

export interface AdminComplaintSummary {
  id: string;
  complaint_number: string;
  title: string;
  category: string;
  description?: string;
  priority: string;
  status: string;
  address: string;
  location?: string;
  is_emergency?: boolean;
  is_critical?: boolean;
  image_url?: string;
  imageUri?: string;
  createdAt: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  citizen?: {
    id: string;
    full_name: string;
    name?: string;
    email: string;
    phone: string;
    profile_image?: string;
  } | null;
}

export interface AdminPaginatedComplaints {
  complaints: AdminComplaintSummary[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface CriticalIncident {
  id: number;
  complaint_number: string;
  title?: string;
  description?: string;
  category: string;
  location: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  timestamp: string;
  created_at?: string;
  status?: string;
  priority: string;
  is_emergency?: boolean;
  is_critical?: boolean;
  image_url?: string;
  imageUri?: string;
  critical_alert_acknowledged: boolean;
  critical_alert_acknowledged_at: string | null;
  critical_alert_acknowledged_by?: number | null;
  citizen?: {
    id?: string;
    full_name: string;
    name?: string;
    email: string;
    phone: string;
    profile_image?: string;
  } | null;
}

export interface CriticalIncidentDetails {
  complaint: {
    id: number;
    complaint_number: string;
    title: string;
    description: string;
    category: string;
    location: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
    priority: string;
    status: string;
    timestamp: string;
    created_at?: string;
    image_url?: string;
    imageUri: string;
    is_emergency: boolean;
    is_critical?: boolean;
    critical_alert_acknowledged: boolean;
    critical_alert_acknowledged_at?: string | null;
    critical_alert_acknowledged_by?: number | null;
  };
  citizen: {
    id?: string;
    full_name: string;
    name?: string;
    email: string;
    phone: string;
    profile_image?: string;
    user_id: number;
  } | null;
}

export const adminService = {
  // Dashboard statistics
  getDashboardStats: async (): Promise<AdminStats> => {
    try {
      const [complaintsRes, citizensRes] = await Promise.all([
        api.get('/admin/complaints', { params: { limit: 200 } }),
        api.get('/admin/citizens', { params: { limit: 200 } }),
      ]);

      const rawComplaints = Array.isArray(complaintsRes.data)
        ? complaintsRes.data
        : (complaintsRes.data?.complaints || []);
      const genuineComplaints = rawComplaints.filter((c: any) => !isTestComplaint(c));

      const rawCitizens = Array.isArray(citizensRes.data?.citizens)
        ? citizensRes.data.citizens
        : (Array.isArray(citizensRes.data) ? citizensRes.data : []);
      const genuineCitizens = rawCitizens.filter((u: any) => !isTestAccount(u));

      const byStatus = {
        resolved: genuineComplaints.filter((c: any) => c.status === 'RESOLVED').length,
        inProgress: genuineComplaints.filter((c: any) => ['IN_PROGRESS', 'ASSIGNED'].includes(c.status)).length,
        pending: genuineComplaints.filter((c: any) => ['SUBMITTED', 'PENDING', 'UNDER_REVIEW'].includes(c.status)).length,
        rejected: genuineComplaints.filter((c: any) => c.status === 'REJECTED').length,
      };

      const byCategory: Record<string, number> = {};
      const byPriority: Record<string, number> = {};
      for (const c of genuineComplaints) {
        if (c.category) {
          byCategory[c.category] = (byCategory[c.category] || 0) + 1;
        }
        if (c.priority) {
          byPriority[c.priority] = (byPriority[c.priority] || 0) + 1;
        }
      }

      return {
        totalUsers: genuineCitizens.length,
        totalComplaints: genuineComplaints.length,
        byStatus,
        byCategory,
        byPriority,
      };
    } catch {
      const response = await api.get<AdminStats>('/admin/dashboard');
      return response.data;
    }
  },

  // User management
  getUsers: async (filters?: { search?: string; status?: string }): Promise<AdminUser[]> => {
    const response = await api.get<AdminUser[]>('/admin/users', { params: filters });
    const list = Array.isArray(response.data) ? response.data : [];
    return list.filter((u: any) => !isTestAccount(u));
  },

  getUserDetails: async (userId: string): Promise<AdminUserDetails> => {
    const response = await api.get<AdminUserDetails>(`/admin/users/${userId}`);
    return response.data;
  },

  updateUserStatus: async (userId: string, isActive: boolean): Promise<{ message: string }> => {
    const response = await api.patch<{ message: string }>(`/admin/users/${userId}/status`, { is_active: isActive });
    return response.data;
  },

  updateUserProfile: async (userId: string, data: { full_name?: string; phone?: string; address?: string; city?: string }): Promise<{ message: string }> => {
    const response = await api.patch<{ message: string }>(`/admin/users/${userId}`, data);
    return response.data;
  },

  // Citizens Directory
  getCitizens: async (params?: { page?: number; limit?: number; search?: string }): Promise<{ citizens: AdminUser[]; total: number; page: number; limit: number; total_pages: number }> => {
    const requestedPage = params?.page || 1;
    const requestedLimit = params?.limit || 10;
    const response = await api.get('/admin/citizens', { params: { ...params, limit: 100 } });
    const rawData = response.data;
    const rawList = Array.isArray(rawData?.citizens) ? rawData.citizens : (Array.isArray(rawData) ? rawData : []);
    
    let genuineCitizens = rawList.filter((u: any) => !isTestAccount(u));
    if (params?.search) {
      const q = params.search.toLowerCase();
      genuineCitizens = genuineCitizens.filter((u: any) => 
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.includes(q))
      );
    }
    
    const total = genuineCitizens.length;
    const total_pages = Math.max(1, Math.ceil(total / requestedLimit));
    const startIndex = (requestedPage - 1) * requestedLimit;
    const paginated = genuineCitizens.slice(startIndex, startIndex + requestedLimit);

    return {
      citizens: paginated,
      total,
      page: requestedPage,
      limit: requestedLimit,
      total_pages,
    };
  },

  getCitizen: async (id: string): Promise<AdminUserDetails> => {
    const response = await api.get<AdminUserDetails>(`/admin/citizens/${id}`);
    return response.data;
  },

  getCitizenComplaints: async (id: string): Promise<Array<{ id: string; complaint_number: string; title: string; category: string; description: string; address: string; status: string; priority: string; is_emergency: boolean; is_critical: boolean; image_url: string; created_at: string; updated_at: string; status_history?: Array<{ status: string; changed_at: string; changed_by: number | null }> }>> => {
    const response = await api.get(`/admin/citizens/${id}/complaints`);
    const list = Array.isArray(response.data) ? response.data : [];
    return list.filter((c: any) => !isTestComplaint(c));
  },

  // Complaint management
  getComplaints: async (filters?: { page?: number; limit?: number; status?: string; category?: string; priority?: string; search?: string; is_emergency?: boolean; is_critical?: boolean }): Promise<any> => {
    const requestedPage = filters?.page || 1;
    const requestedLimit = filters?.limit || 10;
    const response = await api.get('/admin/complaints', { params: { ...filters, limit: 100 } });
    const rawData = response.data;
    const rawList = Array.isArray(rawData?.complaints) ? rawData.complaints : (Array.isArray(rawData) ? rawData : []);
    
    let genuineComplaints = rawList.filter((c: any) => !isTestComplaint(c));
    const statusFilter = filters?.status;
    if (statusFilter && statusFilter !== 'All') {
      genuineComplaints = genuineComplaints.filter((c: any) => c.status === statusFilter);
    }
    const categoryFilter = filters?.category;
    if (categoryFilter && categoryFilter !== 'All') {
      genuineComplaints = genuineComplaints.filter((c: any) => c.category === categoryFilter);
    }
    const priorityFilter = filters?.priority;
    if (priorityFilter && priorityFilter !== 'All') {
      genuineComplaints = genuineComplaints.filter((c: any) => (c.priority || '').toUpperCase() === priorityFilter.toUpperCase());
    }
    if (filters?.is_emergency) {
      genuineComplaints = genuineComplaints.filter((c: any) => c.is_emergency);
    }
    if (filters?.is_critical) {
      genuineComplaints = genuineComplaints.filter((c: any) => c.is_critical);
    }

    const total = genuineComplaints.length;
    const total_pages = Math.max(1, Math.ceil(total / requestedLimit));
    const startIndex = (requestedPage - 1) * requestedLimit;
    const paginated = genuineComplaints.slice(startIndex, startIndex + requestedLimit);

    if (rawData && typeof rawData === 'object' && 'complaints' in rawData) {
      return {
        complaints: paginated,
        total,
        page: requestedPage,
        limit: requestedLimit,
        total_pages,
      };
    }
    return paginated;
  },

  getComplaint: async (id: string): Promise<any> => {
    const response = await api.get(`/admin/complaints/${id}`);
    return response.data;
  },

  updateComplaintStatus: async (complaintId: string, status: string, remarks?: string): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>(`/admin/complaints/${complaintId}/status`, { status, remarks });
    return response.data;
  },

  assignComplaint: async (complaintId: string, assignedAdminId: number): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>(`/admin/complaints/${complaintId}/assign`, { assigned_admin_id: assignedAdminId });
    return response.data;
  },

  updateComplaintGeneral: async (
    complaintId: string,
    data: {
      status?: string;
      assigned_admin_id?: number;
      department?: string;
      priority?: string;
      remark?: string;
      is_public_remark?: boolean;
    }
  ): Promise<any> => {
    const response = await api.put(`/complaints/${complaintId}`, data);
    return response.data;
  },

  // Critical incidents
  getCriticalIncidents: async (): Promise<CriticalIncident[]> => {
    const response = await api.get<CriticalIncident[]>('/admin/critical-incidents');
    const list = Array.isArray(response.data) ? response.data : [];
    return list.filter((i: any) => !isTestComplaint(i));
  },

  acknowledgeCriticalIncident: async (complaintId: number): Promise<{ status: string; message: string }> => {
    const response = await api.post<{ status: string; message: string }>(`/admin/critical-incidents/${complaintId}/acknowledge`);
    return response.data;
  },

  getCriticalIncidentDetails: async (complaintId: number): Promise<CriticalIncidentDetails> => {
    const response = await api.get<CriticalIncidentDetails>(`/admin/critical-incidents/${complaintId}`);
    return response.data;
  },

  // Analytics
  getAnalytics: async (filters?: { start_date?: string; end_date?: string }): Promise<AdminAnalytics> => {
    try {
      const [res, compRes] = await Promise.all([
        api.get<AdminAnalytics>('/admin/analytics', { params: filters }),
        api.get('/admin/complaints', { params: { limit: 200 } }),
      ]);
      const rawData = res.data;
      const rawComplaints = Array.isArray(compRes.data) ? compRes.data : (compRes.data?.complaints || []);
      const genuineComplaints = rawComplaints.filter((c: any) => !isTestComplaint(c));

      const total = genuineComplaints.length;
      const resolved = genuineComplaints.filter((c: any) => c.status === 'RESOLVED').length;
      const inProgress = genuineComplaints.filter((c: any) => ['IN_PROGRESS', 'ASSIGNED'].includes(c.status)).length;
      const pending = genuineComplaints.filter((c: any) => ['SUBMITTED', 'PENDING', 'UNDER_REVIEW'].includes(c.status)).length;
      const rejected = genuineComplaints.filter((c: any) => c.status === 'REJECTED').length;
      const critical = genuineComplaints.filter((c: any) => c.is_critical || (c.priority || '').toUpperCase() === 'CRITICAL').length;
      const emergency = genuineComplaints.filter((c: any) => c.is_emergency).length;
      const activeCritical = genuineComplaints.filter((c: any) => (c.is_emergency || c.is_critical) && !c.critical_alert_acknowledged && c.status !== 'RESOLVED').length;

      const byCat: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      const byPrio: Record<string, number> = {};
      for (const c of genuineComplaints) {
        if (c.category) byCat[c.category] = (byCat[c.category] || 0) + 1;
        if (c.status) byStatus[c.status] = (byStatus[c.status] || 0) + 1;
        if (c.priority) byPrio[c.priority] = (byPrio[c.priority] || 0) + 1;
      }

      return {
        ...rawData,
        total_complaints: total,
        pending_complaints: pending,
        in_progress_complaints: inProgress,
        resolved_complaints: resolved,
        rejected_complaints: rejected,
        critical_incidents: critical,
        active_critical_incidents: activeCritical,
        emergency_complaints: emergency,
        resolution_rate: total > 0 ? Math.round((resolved / total) * 1000) / 10 : 0,
        complaints_by_category: byCat,
        complaints_by_status: byStatus,
        complaints_by_priority: byPrio,
      };
    } catch {
      const response = await api.get<AdminAnalytics>('/admin/analytics', { params: filters });
      return response.data;
    }
  }
};

