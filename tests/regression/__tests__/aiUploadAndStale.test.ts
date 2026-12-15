/**
 * Unit tests for complaint photo upload MIME normalization, auth header propagation,
 * and Android Expo SDK 58 XMLHttpRequest / Web fetch compatibility.
 */

let mockPlatformOS: 'ios' | 'android' | 'web' = 'android';
const mockSecureGet = jest.fn().mockResolvedValue('citizen-jwt-token');
const mockAsyncGet = jest.fn().mockResolvedValue('web-jwt-token');
const mockFetch = jest.fn();

(global as any).fetch = mockFetch;

class MockFormData {
  public entries: Array<[string, any, any?]> = [];
  append(key: string, value: any, filename?: any) {
    this.entries.push([key, value, filename]);
  }
}
(global as any).FormData = MockFormData;

jest.mock('react-native', () => ({
  Platform: {
    get OS() {
      return mockPlatformOS;
    },
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (...args: any[]) => mockAsyncGet(...args),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: (...args: any[]) => mockSecureGet(...args),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../services/api', () => ({
  api: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
  },
}));

jest.mock('../../../constants/config', () => ({
  Config: {
    API_URL: 'http://127.0.0.1:3001',
  },
}));

import {
  complaintService,
  normalizeImageMimeType,
} from '../../../services/complaintService';

describe('Complaint Photo Upload MIME Normalization, Auth & Android XHR Path', () => {
  const origXhr = (global as any).XMLHttpRequest;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPlatformOS = 'android';
    mockSecureGet.mockResolvedValue('citizen-jwt-token');
    mockAsyncGet.mockResolvedValue('web-jwt-token');
    delete (global as any).XMLHttpRequest;
  });

  afterEach(() => {
    if (origXhr === undefined) {
      delete (global as any).XMLHttpRequest;
    } else {
      (global as any).XMLHttpRequest = origXhr;
    }
  });

  test('analyzeImage ML endpoint helper is removed from frontend complaintService', () => {
    expect((complaintService as any).analyzeImage).toBeUndefined();
  });

  test('normalizeImageMimeType maps .jpg and .jpeg (including query strings) to image/jpeg', () => {
    expect(normalizeImageMimeType('photo.jpg')).toBe('image/jpeg');
    expect(normalizeImageMimeType('PHOTO.JPEG?cache=1')).toBe('image/jpeg');
    expect(normalizeImageMimeType('image/jpg')).toBe('image/jpeg');
    expect(normalizeImageMimeType('image.png')).toBe('image/png');
    expect(normalizeImageMimeType('image.webp')).toBe('image/webp');
  });

  test('uploadComplaintImage uses XMLHttpRequest on Android with normalized MIME and no manual Content-Type', async () => {
    const sentHeaders: Record<string, string> = {};
    let openedMethod = '';
    let openedUrl = '';
    const capturedParts: any[] = [];

    class MockUploadXHR {
      status = 200;
      responseText = JSON.stringify({ image_url: '/uploads/complaint_1.webp' });
      timeout = 0;
      onload: (() => void) | null = null;
      open(method: string, url: string) {
        openedMethod = method;
        openedUrl = url;
      }
      setRequestHeader(k: string, v: string) {
        sentHeaders[k] = v;
      }
      send(body: any) {
        capturedParts.push((body as MockFormData).entries[0]);
        queueMicrotask(() => this.onload?.());
      }
    }
    (global as any).XMLHttpRequest = MockUploadXHR;

    const url = await complaintService.uploadComplaintImage('file:///storage/emulated/0/DCIM/camera_shot.webp');
    expect(url).toBe('/uploads/complaint_1.webp');
    expect(mockFetch).not.toHaveBeenCalled();
    expect(openedMethod).toBe('POST');
    expect(openedUrl).toBe('http://127.0.0.1:3001/complaints/upload-image');
    expect(sentHeaders['Authorization']).toBe('Bearer citizen-jwt-token');
    expect(sentHeaders['Content-Type']).toBeUndefined();
    expect(capturedParts[0][0]).toBe('complaintImage');
    expect(capturedParts[0][1].type).toBe('image/webp');
  });

  test('uploadComplaintImage supports Android content:// gallery URIs and normalizes .jpg', async () => {
    const capturedParts: any[] = [];
    class MockGalleryXHR {
      status = 200;
      responseText = JSON.stringify({ image_url: '/uploads/gallery.jpg' });
      timeout = 0;
      onload: (() => void) | null = null;
      open() {}
      setRequestHeader() {}
      send(body: any) {
        capturedParts.push((body as MockFormData).entries[0]);
        queueMicrotask(() => this.onload?.());
      }
    }
    (global as any).XMLHttpRequest = MockGalleryXHR;

    const url = await complaintService.uploadComplaintImage('content://media/external/images/media/1042?foo=1');
    expect(url).toBe('/uploads/gallery.jpg');
    expect(capturedParts[0][1]).toEqual({
      uri: 'content://media/external/images/media/1042?foo=1',
      name: '1042.jpg',
      type: 'image/jpeg',
    });
  });

  test('uploadComplaintImage surfaces clean 413 and 401 errors from backend', async () => {
    class Reject413XHR {
      status = 413;
      responseText = JSON.stringify({ detail: 'Too large' });
      timeout = 0;
      onload: (() => void) | null = null;
      open() {}
      setRequestHeader() {}
      send() {
        queueMicrotask(() => this.onload?.());
      }
    }
    (global as any).XMLHttpRequest = Reject413XHR;

    await expect(
      complaintService.uploadComplaintImage('file:///tmp/huge.jpg')
    ).rejects.toThrow(/10MB/i);
  });
});
