import { api } from './api';
import { User, UserProfileUpdateInput } from '../types/user';
import { Platform } from 'react-native';

export const userService = {
  updateProfile: async (id: string, input: UserProfileUpdateInput): Promise<User> => {
    const response = await api.put<User>(`/users/${id}`, input);
    return response.data;
  },

  uploadProfileImage: async (id: string, imageUri: string): Promise<User> => {
    const formData = new FormData();
    const uriParts = imageUri.split('.');
    const fileExt = uriParts[uriParts.length - 1] || 'jpg';
    const mimeType = fileExt === 'png' ? 'image/png' : 'image/jpeg';

    if (Platform.OS === 'web') {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      formData.append('profileImage', blob, `profile_${id}.${fileExt}`);
    } else {
      formData.append('profileImage', {
        uri: Platform.OS === 'android' ? imageUri : imageUri.replace('file://', ''),
        name: `profile_${id}.${fileExt}`,
        type: mimeType,
      } as any);
    }

    // On Web: delete Content-Type entirely so browser auto-sets:
    //   "multipart/form-data; boundary=----WebKitFormBoundaryXXX"
    // If we leave Axios's default "application/json" or set "multipart/form-data"
    // without a boundary, FastAPI returns 400 "Missing boundary in multipart."
    // On Android/iOS: Axios/React-Native needs the explicit header.
    const headers: any = { 'Content-Type': undefined };
    if (Platform.OS !== 'web') {
      headers['Content-Type'] = 'multipart/form-data';
    }

    const response = await api.put<User>(`/users/${id}/profile-image`, formData, {
      headers,
      timeout: 30000,
    });
    return response.data;
  },

  removeProfileImage: async (id: string): Promise<User> => {
    const response = await api.delete<User>(`/users/${id}/profile-image`);
    return response.data;
  },
};
