import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { api } from './api';
import { Complaint, CreateComplaintInput } from '../types/complaint';

/** Normalize image extensions and legacy MIME variants (e.g. .jpg / image/jpg) to backend-accepted MIME types. */
export const normalizeImageMimeType = (filenameOrMime?: string): string => {
  const clean = (filenameOrMime || '').split('?')[0].split('#')[0].trim().toLowerCase();
  if (clean.endsWith('.png') || clean === 'png' || clean === 'image/png') return 'image/png';
  if (clean.endsWith('.webp') || clean === 'webp' || clean === 'image/webp') return 'image/webp';
  if (
    clean.endsWith('.jpg') ||
    clean.endsWith('.jpeg') ||
    clean === 'jpg' ||
    clean === 'jpeg' ||
    clean === 'image/jpg' ||
    clean === 'image/jpeg'
  ) {
    return 'image/jpeg';
  }
  return 'image/jpeg';
};

const getStoredAuthToken = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return await AsyncStorage.getItem('auth_token');
  }
  return await SecureStore.getItemAsync('auth_token');
};

const buildImageUploadFormData = async (fieldName: string, imageUri: string): Promise<FormData> => {
  const formData = new FormData();
  const cleanUriPath = imageUri.split('?')[0].split('#')[0];
  const rawFilename = cleanUriPath.split('/').pop() || 'photo.jpg';
  const normalizedType = normalizeImageMimeType(rawFilename);

  if (Platform.OS === 'web') {
    const response = await fetch(imageUri);
    const blob = await response.blob();

    let mimeType = (blob.type || '').trim().toLowerCase();
    if (mimeType === 'image/jpg') {
      mimeType = 'image/jpeg';
    } else if (!mimeType || mimeType === 'application/octet-stream') {
      mimeType = normalizedType;
    }

    const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg';
    const cleanFilename = rawFilename.includes('.') ? rawFilename : `photo_${Date.now()}${ext}`;
    const typedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
    formData.append(fieldName, typedBlob, cleanFilename);
  } else {
    const cleanFilename = rawFilename.includes('.') ? rawFilename : `${rawFilename}.jpg`;
    formData.append(fieldName, {
      uri: imageUri,
      name: cleanFilename,
      type: normalizeImageMimeType(cleanFilename),
    } as any);
  }

  return formData;
};

const createAbortError = (message = 'Request cancelled.'): Error => {
  const abortErr: any = new Error(message);
  abortErr.name = 'AbortError';
  return abortErr;
};

/**
 * Send multipart/form-data safely across Web (fetch + Blob) and Native Android/iOS Expo SDK 58.
 * On React Native / Expo SDK 58, global fetch uses expo/winter/fetch which throws
 * "Unsupported FormDataPart implementation" for { uri, name, type } objects; XMLHttpRequest
 * delegates natively to Android OkHttp/ContentResolver without breaking the multipart boundary.
 */
const sendMultipartFormData = async <T = any>(
  url: string,
  formData: FormData,
  options?: {
    token?: string | null;
    timeoutMs?: number;
    signal?: AbortSignal;
    timeoutErrorFactory?: () => Error;
  }
): Promise<{ ok: boolean; status: number; data: T }> => {
  if (options?.signal?.aborted) {
    throw createAbortError();
  }

  const timeoutMs = options?.timeoutMs ?? 30000;
  const makeTimeoutError = options?.timeoutErrorFactory ?? (() => new Error('Image upload timed out. Please try again.'));

  // Native mobile path: use React Native XMLHttpRequest when available
  if (Platform.OS !== 'web' && typeof XMLHttpRequest !== 'undefined') {
    return await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      let settled = false;
      let abortedByCaller = false;

      const cleanup = () => {
        if (options?.signal) {
          options.signal.removeEventListener('abort', onExternalAbort);
        }
      };

      const finishReject = (err: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };

      const onExternalAbort = () => {
        abortedByCaller = true;
        try {
          xhr.abort();
        } catch {
          // Non-fatal
        }
        finishReject(createAbortError());
      };

      if (options?.signal) {
        options.signal.addEventListener('abort', onExternalAbort, { once: true });
      }

      xhr.open('POST', url);
      xhr.timeout = timeoutMs;
      xhr.setRequestHeader('Accept', 'application/json');
      if (options?.token) {
        xhr.setRequestHeader('Authorization', `Bearer ${options.token}`);
      }
      // Never manually set Content-Type here; React Native sets multipart/form-data with boundary automatically.

      xhr.onload = () => {
        if (settled) return;
        settled = true;
        cleanup();
        let parsed: any = {};
        if (xhr.responseText) {
          try {
            parsed = JSON.parse(xhr.responseText);
          } catch {
            parsed = { detail: xhr.responseText };
          }
        }
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300,
          status: xhr.status,
          data: parsed as T,
        });
      };

      xhr.onerror = () => {
        finishReject(new Error('Network error while uploading image. Please verify your connection.'));
      };

      xhr.ontimeout = () => {
        finishReject(makeTimeoutError());
      };

      xhr.onabort = () => {
        finishReject(abortedByCaller ? createAbortError() : makeTimeoutError());
      };

      xhr.send(formData as any);
    });
  }

  // Web path (and Node/Jest mock-fetch fallback when XMLHttpRequest is absent)
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      clearTimeout(timer);
      throw createAbortError();
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const fetchResponse = await fetch(url, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        ...(options?.token ? { 'Authorization': `Bearer ${options.token}` } : {}),
      },
    });
    const parsed = await fetchResponse.json().catch(() => ({}));
    return {
      ok: fetchResponse.ok,
      status: fetchResponse.status,
      data: parsed as T,
    };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      if (options?.signal?.aborted && !timedOut) {
        throw err;
      }
      throw makeTimeoutError();
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (options?.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
};

const buildSubmissionFingerprint = (kind: string, input: CreateComplaintInput): string => {
  return JSON.stringify([
    kind,
    input.userId || '',
    (input.title || '').trim(),
    (input.description || '').trim(),
    input.category || '',
    (input.location || '').trim(),
    input.priority || '',
    Boolean(input.anonymous),
    input.latitude ?? null,
    input.longitude ?? null,
  ]);
};

const resolveDraftIdempotencyKey = async (
  storageKey: string,
  prefix: string,
  fingerprint: string,
  explicitKey?: string
): Promise<string> => {
  if (explicitKey && explicitKey.trim()) {
    return explicitKey.trim();
  }
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.key && parsed?.fingerprint === fingerprint) {
          return String(parsed.key);
        }
      } catch {
        // Legacy plain string entries are discarded when a fresh fingerprinted submission begins
      }
    }
  } catch {
    // Non-fatal storage read error
  }
  const freshKey = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  try {
    await AsyncStorage.setItem(storageKey, JSON.stringify({ key: freshKey, fingerprint }));
  } catch {
    // Non-fatal storage write error
  }
  return freshKey;
};

const shouldClearIdempotencyKeyOnError = (err: any): boolean => {
  const status = err?.response?.status;
  // Clear on deterministic 4xx rejections (except 408 timeout / 429 rate-limit)
  return typeof status === 'number' && status >= 400 && status < 500 && status !== 408 && status !== 429;
};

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
    const STORAGE_KEY = 'civiccare_pending_complaint_key';
    const fingerprint = buildSubmissionFingerprint('complaint', input);
    const idempotencyKey = await resolveDraftIdempotencyKey(
      STORAGE_KEY,
      'sub',
      fingerprint,
      input.idempotency_key
    );

    const payload = {
      ...input,
      idempotency_key: idempotencyKey,
    };
    try {
      const response = await api.post<Complaint>('/complaints', payload, {
        headers: { 'X-Idempotency-Key': idempotencyKey }
      });
      try { await AsyncStorage.removeItem(STORAGE_KEY); } catch { /* non-fatal */ }
      return response.data;
    } catch (err) {
      if (shouldClearIdempotencyKeyOnError(err)) {
        try { await AsyncStorage.removeItem(STORAGE_KEY); } catch { /* non-fatal */ }
      }
      throw err;
    }
  },

  // Emergency report creation (high priority, emergency flag)
  createEmergencyReport: async (input: CreateComplaintInput): Promise<Complaint> => {
    const STORAGE_KEY = 'civiccare_pending_emergency_key';
    const fingerprint = buildSubmissionFingerprint('emergency', input);
    const idempotencyKey = await resolveDraftIdempotencyKey(
      STORAGE_KEY,
      'emg',
      fingerprint,
      input.idempotency_key
    );

    const payload = {
      ...input,
      priority: 'HIGH' as any,
      idempotency_key: idempotencyKey,
    };
    try {
      const response = await api.post<Complaint>('/emergency-reports', payload, {
        headers: { 'X-Idempotency-Key': idempotencyKey }
      });
      try { await AsyncStorage.removeItem(STORAGE_KEY); } catch { /* non-fatal */ }
      return response.data;
    } catch (err) {
      if (shouldClearIdempotencyKeyOnError(err)) {
        try { await AsyncStorage.removeItem(STORAGE_KEY); } catch { /* non-fatal */ }
      }
      throw err;
    }
  },

  uploadComplaintImage: async (imageUri: string): Promise<string> => {
    if (!imageUri) throw new Error('Image URI is required for upload.');
    // If the image is already a server-stored URL, return as-is
    if (imageUri.startsWith('/uploads/') || imageUri.startsWith('http://') || imageUri.startsWith('https://')) {
      return imageUri;
    }

    const formData = await buildImageUploadFormData('complaintImage', imageUri);
    const { Config } = require('../constants/config');
    const token = await getStoredAuthToken();

    const uploadResult = await sendMultipartFormData<{ image_url: string; detail?: string; message?: string }>(
      `${Config.API_URL}/complaints/upload-image`,
      formData,
      { token, timeoutMs: 30000 }
    );

    if (!uploadResult.ok) {
      const errorData = uploadResult.data || {};
      if (uploadResult.status === 413) {
        throw new Error('Image file exceeds the 10MB maximum upload limit.');
      }
      if (uploadResult.status === 400) {
        throw new Error(errorData.detail || 'Unsupported image format. Allowed: JPG, PNG, WebP.');
      }
      if (uploadResult.status === 401 || uploadResult.status === 403) {
        throw new Error('Session expired. Please log in again to upload photos.');
      }
      throw new Error(errorData.detail || errorData.message || 'Image upload failed. Please verify your connection.');
    }

    return uploadResult.data.image_url;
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

  trackAnonymousComplaint: async (complaintNumber: string, trackingToken: string): Promise<Complaint> => {
    const response = await api.post<Complaint>('/complaints/track', {
      complaint_number: complaintNumber,
      tracking_token: trackingToken,
    });
    return response.data;
  },

  getSavedAnonymousRecords: async (): Promise<Array<{ complaint_number: string; tracking_token: string; title: string; category: string; createdAt: string }>> => {
    try {
      const raw = await AsyncStorage.getItem('civiccare_anonymous_complaints');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const recordsWithTokens = await Promise.all(
        parsed.map(async (rec) => {
          if (!rec || !rec.complaint_number) return null;
          const sanitizedNum = rec.complaint_number.replace(/[^a-zA-Z0-9._-]/g, '_');
          const tokenKey = `civiccare_anon_token_${sanitizedNum}`;
          let token = rec.tracking_token || '';

          try {
            if (Platform.OS === 'web') {
              const storedWebToken = await AsyncStorage.getItem(tokenKey);
              if (storedWebToken) token = storedWebToken;
            } else {
              const secureToken = await SecureStore.getItemAsync(tokenKey);
              if (secureToken) token = secureToken;
            }
          } catch {
            // Silently fall back to cached record token if SecureStore is temporarily unavailable
          }

          return {
            complaint_number: rec.complaint_number,
            tracking_token: token,
            title: rec.title || 'Anonymous Civic Report',
            category: rec.category || 'Other',
            createdAt: rec.createdAt || new Date().toISOString(),
          };
        })
      );

      return recordsWithTokens.filter(Boolean) as Array<{ complaint_number: string; tracking_token: string; title: string; category: string; createdAt: string }>;
    } catch {
      return [];
    }
  },

  saveAnonymousRecord: async (record: { complaint_number: string; tracking_token: string; title: string; category: string; createdAt: string }): Promise<void> => {
    if (!record.complaint_number || !record.tracking_token) {
      throw new Error('Complaint number and tracking token are required to save anonymous credentials.');
    }

    try {
      const sanitizedNum = record.complaint_number.replace(/[^a-zA-Z0-9._-]/g, '_');
      const tokenKey = `civiccare_anon_token_${sanitizedNum}`;

      // Save token securely: Expo SecureStore on native, AsyncStorage on web
      if (Platform.OS === 'web') {
        await AsyncStorage.setItem(tokenKey, record.tracking_token);
      } else {
        await SecureStore.setItemAsync(tokenKey, record.tracking_token);
      }

      // Read existing records and update metadata list in AsyncStorage
      const raw = await AsyncStorage.getItem('civiccare_anonymous_complaints');
      let existingList: any[] = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) existingList = parsed;
        } catch {}
      }

      const filtered = existingList.filter((r: any) => r && r.complaint_number !== record.complaint_number);
      // For security on native platforms, avoid storing raw token in unencrypted AsyncStorage
      filtered.unshift({
        complaint_number: record.complaint_number,
        title: record.title,
        category: record.category,
        createdAt: record.createdAt,
        tracking_token: Platform.OS === 'web' ? record.tracking_token : '',
      });

      await AsyncStorage.setItem('civiccare_anonymous_complaints', JSON.stringify(filtered));
    } catch (e: any) {
      // Never log raw tracking token in logs
      console.warn('[STORAGE] Failed to save anonymous complaint token locally:', e?.message || 'Storage error');
      throw new Error(`Failed to save anonymous credentials locally: ${e?.message || 'Storage unavailable'}`);
    }
  },
};

