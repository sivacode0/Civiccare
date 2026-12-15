/**
 * Unit tests for frontend emergency alert reliability & idempotent submission logic:
 * 1. complaintService draft-fingerprinted idempotency keys:
 *    - Network timeout / retry on identical payload reuses same key
 *    - Subsequent distinct emergency generates a fresh key (never replays Emergency #1)
 *    - Deterministic 4xx error clears stale pending key
 * 2. notificationService local Android channel & alert reliability:
 *    - Requests notification permissions directly (works in Expo Go without FCM)
 *    - Triggers Vibration.vibrate + immediate local notification on 'emergency-alerts'
 *    - Safely catches failures without throwing or exposing tokens
 */

const mockStorage = new Map<string, string>();
const mockApiPost = jest.fn();
const mockApiPut = jest.fn();
const mockApiGet = jest.fn();
const mockVibrate = jest.fn();
const mockCancelVibrate = jest.fn();
const mockSetChannel = jest.fn().mockResolvedValue(undefined);
const mockGetPerms = jest.fn().mockResolvedValue({ status: 'undetermined' });
const mockReqPerms = jest.fn().mockResolvedValue({ status: 'granted' });
const mockSchedule = jest.fn().mockResolvedValue('notif-id-1');
const mockSetHandler = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(mockStorage.get(k) ?? null)),
    setItem: jest.fn((k: string, v: string) => {
      mockStorage.set(k, v);
      return Promise.resolve();
    }),
    removeItem: jest.fn((k: string) => {
      mockStorage.delete(k);
      return Promise.resolve();
    }),
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    executionEnvironment: 'storeClient',
    expoConfig: { hostUri: '127.0.0.1:8081' },
  },
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Vibration: {
    vibrate: (...args: any[]) => mockVibrate(...args),
    cancel: (...args: any[]) => mockCancelVibrate(...args),
  },
}));

jest.mock('expo-notifications', () => ({
  __esModule: true,
  AndroidImportance: { DEFAULT: 3, MAX: 5 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidNotificationPriority: { MAX: 'max' },
  setNotificationHandler: (...args: any[]) => mockSetHandler(...args),
  setNotificationChannelAsync: (...args: any[]) => mockSetChannel(...args),
  getPermissionsAsync: (...args: any[]) => mockGetPerms(...args),
  requestPermissionsAsync: (...args: any[]) => mockReqPerms(...args),
  scheduleNotificationAsync: (...args: any[]) => mockSchedule(...args),
}));

jest.mock('../../../services/api', () => ({
  api: {
    post: (...args: any[]) => mockApiPost(...args),
    put: (...args: any[]) => mockApiPut(...args),
    get: (...args: any[]) => mockApiGet(...args),
  },
}));

import { complaintService } from '../../../services/complaintService';
import { notificationService } from '../../../services/notificationService';

describe('Emergency Submission Idempotency & Multi-Report Support', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
  });

  test('Reuses idempotency key on network timeout retry of the exact same emergency', async () => {
    const emergencyA = {
      title: 'Emergency: Fire',
      description: 'Electrical fire near transformer',
      category: 'Fire',
      location: 'Oak Avenue',
      priority: 'High' as any,
      anonymous: false,
      userId: '10',
    };

    mockApiPost.mockRejectedValueOnce(new Error('timeout of 10000ms exceeded'));
    await expect(complaintService.createEmergencyReport(emergencyA)).rejects.toThrow('timeout');

    mockApiPost.mockResolvedValueOnce({
      data: { id: '101', complaint_number: 'EC-2026-000101', status: 'SUBMITTED', priority: 'CRITICAL' },
    });
    const res = await complaintService.createEmergencyReport(emergencyA);

    expect(res.id).toBe('101');
    expect(mockApiPost).toHaveBeenCalledTimes(2);
    const firstKey = mockApiPost.mock.calls[0][1].idempotency_key;
    const retryKey = mockApiPost.mock.calls[1][1].idempotency_key;
    expect(firstKey).toBeTruthy();
    expect(retryKey).toBe(firstKey);
  });

  test('Generates a NEW idempotency key for a distinct second emergency after a timed-out first emergency', async () => {
    const emergency1 = {
      title: 'Emergency: Fire',
      description: 'First emergency',
      category: 'Fire',
      location: 'Street 1',
      priority: 'High' as any,
      anonymous: false,
      userId: '10',
    };
    const emergency2 = {
      title: 'Emergency: Medical',
      description: 'Different second emergency',
      category: 'Medical',
      location: 'Street 2',
      priority: 'High' as any,
      anonymous: false,
      userId: '10',
    };

    mockApiPost.mockRejectedValueOnce(new Error('Network Error'));
    await expect(complaintService.createEmergencyReport(emergency1)).rejects.toThrow('Network Error');

    mockApiPost.mockResolvedValueOnce({
      data: { id: '102', complaint_number: 'EC-2026-000102', status: 'SUBMITTED', priority: 'CRITICAL' },
    });
    await complaintService.createEmergencyReport(emergency2);

    const key1 = mockApiPost.mock.calls[0][1].idempotency_key;
    const key2 = mockApiPost.mock.calls[1][1].idempotency_key;
    expect(key2).not.toBe(key1);
  });

  test('Clears pending key when backend rejects with deterministic 400 validation error', async () => {
    const badInput = {
      title: 'Short',
      description: 'Desc',
      category: 'Road Damage',
      location: 'Main St',
      priority: 'Medium' as any,
      anonymous: false,
      userId: '10',
    };

    mockApiPost.mockRejectedValueOnce({ response: { status: 400 } });
    await expect(complaintService.createComplaint(badInput)).rejects.toBeTruthy();
    expect(mockStorage.has('civiccare_pending_complaint_key')).toBe(false);
  });
});

describe('Notification & Hardware Vibration Alert Reliability (Expo Go Android)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Requests notification permissions directly even in Expo Go Android', async () => {
    const granted = await notificationService.requestNotificationPermissionsAsync();
    expect(granted).toBe(true);
    expect(mockReqPerms).toHaveBeenCalledTimes(1);

    const pushToken = await notificationService.registerForPushNotificationsAsync();
    expect(pushToken).toBeNull(); // FCM disabled in Expo Go Android SDK 53+
  });

  test('Triggers hardware vibration pattern and local notification on emergency-alerts channel', async () => {
    notificationService.triggerEmergencyAlert(
      '🚨 EMERGENCY: EC-2026-000999',
      'Fire at Central Plaza',
      { complaint_id: 999, type: 'CRITICAL_ALERT' }
    );

    expect(mockVibrate).toHaveBeenCalledWith([0, 500, 200, 500, 200, 1000], false);
    // Allow microtasks from async channel init & scheduling to flush
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(mockSetChannel).toHaveBeenCalledWith(
      'emergency-alerts',
      expect.objectContaining({
        importance: 5,
        enableVibrate: true,
        sound: 'default',
        bypassDnd: true,
      })
    );
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          title: '🚨 EMERGENCY: EC-2026-000999',
          sound: 'default',
        }),
        trigger: { channelId: 'emergency-alerts' },
      })
    );
  });

  test('stopEmergencyVibration calls Vibration.cancel safely', () => {
    notificationService.stopEmergencyVibration();
    expect(mockCancelVibrate).toHaveBeenCalledTimes(1);
  });
});
