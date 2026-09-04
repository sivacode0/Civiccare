import { Platform } from 'react-native';
import { api } from './api';
import { Complaint, CreateComplaintInput } from '../types/complaint';

export const complaintService = {
  getComplaints: async (userId?: string): Promise<Complaint[]> => {
    const response = await api.get<Complaint[]>('/complaints', {
      params: userId ? { userId } : {},
    });
    return response.data;
  },

  getMyComplaints: async (params?: { page?: number; limit?: number; search?: string; status?: string; category?: string }): Promise<Complaint[]> => {
    const response = await api.get<Complaint[]>('/complaints/my', { params });
    return response.data;
  },

  getComplaintById: async (id: string): Promise<Complaint> => {
    const response = await api.get<Complaint>(`/complaints/${id}`);
    return response.data;
  },

  createComplaint: async (input: CreateComplaintInput): Promise<Complaint> => {
    const response = await api.post<Complaint>('/complaints', input);
    return response.data;
  },

  // Emergency report creation (high priority, emergency flag)
  createEmergencyReport: async (input: CreateComplaintInput): Promise<Complaint> => {
    // Force priority to HIGH and set emergency flag via backend logic
    const payload = {
      ...input,
      priority: 'HIGH' as any,
    };
    const response = await api.post<Complaint>('/emergency-reports', payload);
    return response.data;
  },

  uploadComplaintImage: async (imageUri: string): Promise<string> => {
    if (!imageUri) throw new Error('Image URI is required for upload.');

    const formData = new FormData();
    const filename = imageUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : `image/jpeg`;
    
    if (Platform.OS === 'web') {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      formData.append('complaintImage', blob, filename);
    } else {
      formData.append('complaintImage', {
        uri: imageUri,
        name: filename,
        type,
      } as any);
    }

    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    const SecureStore = require('expo-secure-store');
    const { Config } = require('../constants/config');
    
    const token = Platform.OS === 'web'
      ? await AsyncStorage.getItem('auth_token')
      : await SecureStore.getItemAsync('auth_token');
      
    const fetchResponse = await fetch(`${Config.API_URL}/complaints/upload-image`, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
    });

    if (!fetchResponse.ok) {
      const errorData = await fetchResponse.json().catch(() => ({}));
      throw new Error(errorData.detail || errorData.message || 'Image upload failed.');
    }

    const data = await fetchResponse.json();
    return data.image_url;
  },

  updateComplaintStatus: async (
    id: string, 
    status: string, 
    message?: string
  ): Promise<Complaint> => {
    const response = await api.put<Complaint>(`/complaints/${id}`, { status, message });
    return response.data;
  },

  updateComplaintGeneral: async (
    id: string,
    payload: {
      status?: string;
      assigned_admin_id?: number;
      department?: string;
      priority?: string;
      remark?: string;
      is_public_remark?: boolean;
    }
  ): Promise<Complaint> => {
    const response = await api.put<Complaint>(`/complaints/${id}`, payload);
    return response.data;
  },

  getNearbyComplaints: async (lat: number, lon: number, radius: number = 5.0): Promise<Complaint[]> => {
    try {
      const response = await api.get(`/complaints/nearby?lat=${lat}&lon=${lon}&radius=${radius}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  confirmComplaint: async (complaintId: string | number): Promise<any> => {
    try {
      const response = await api.post(`/complaints/${complaintId}/confirm`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getStats: async (): Promise<{ totalComplaints: number, resolved: number, inProgress: number, pending: number, rejected: number }> => {
    const response = await api.get('/stats');
    return response.data;
  },

  getUserStats: async (): Promise<{ reported: number, resolved: number, pending: number, confirmed: number }> => {
    const response = await api.get('/users/me/stats');
    return response.data;
  },

  submitFeedback: async (complaintId: string, payload: { rating: number; result: 'yes' | 'partially' | 'no'; comment?: string }) => {
    const response = await api.post(`/complaints/${complaintId}/feedback`, payload);
    return response.data;
  },
};
