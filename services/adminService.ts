import { api } from './api';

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
  complaints: AdminComplaintSummary[];
}

export interface AdminComplaintSummary {
  id: string;
  complaint_number: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  address: string;
  createdAt: string;
}

export const adminService = {
  getDashboardStats: async (): Promise<AdminStats> => {
    const response = await api.get<AdminStats>('/admin/dashboard');
    return response.data;
  },

  getUsers: async (filters?: { search?: string; status?: string }): Promise<AdminUser[]> => {
    const response = await api.get<AdminUser[]>('/admin/users', { params: filters });
    return response.data;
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

  getComplaints: async (filters?: {
    status?: string;
    category?: string;
    priority?: string;
    search?: string;
  }): Promise<AdminComplaintSummary[]> => {
    const response = await api.get<AdminComplaintSummary[]>('/admin/complaints', {
      params: filters
    });
    return response.data;
  },

  updateComplaintStatus: async (complaintId: string, status: string): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>(`/admin/complaints/${complaintId}/status`, { status });
    return response.data;
  },

  assignComplaint: async (complaintId: string, assignedAdminId: number): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>(`/admin/complaints/${complaintId}/assign`, {
      assigned_admin_id: assignedAdminId
    });
    return response.data;
  }
};
