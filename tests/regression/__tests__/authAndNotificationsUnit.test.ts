/**
 * Unit tests for notificationService unread-count optimization, outage log throttling,
 * and API network error formatting.
 */

const mockGet = jest.fn();
const mockPost = jest.fn();
const mockPatch = jest.fn();
const mockPut = jest.fn();

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('expo-device', () => ({ isDevice: false }));
jest.mock('expo-constants', () => ({ executionEnvironment: 'bare', expoConfig: {} }));
jest.mock('../../../services/expoNotificationsPolyfill', () => ({}));
jest.mock('../../../utils/genuineData', () => ({
  isTestNotification: (n: any) => Boolean(n?.is_test),
}));

jest.mock('../../../services/api', () => {
  const actual = jest.requireActual('../../../services/api');
  return {
    ...actual,
    api: {
      get: (...args: any[]) => mockGet(...args),
      post: (...args: any[]) => mockPost(...args),
      patch: (...args: any[]) => mockPatch(...args),
      put: (...args: any[]) => mockPut(...args),
      defaults: { headers: { common: {} } },
    },
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('../../../constants/config', () => ({
  Config: { API_URL: 'https://active-tunnel.trycloudflare.com' },
}));

import { notificationService } from '../../../services/notificationService';

describe('Notification Service API & Outage Handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getUnreadCount calls dedicated /notifications/unread-count endpoint directly', async () => {
    mockGet.mockResolvedValueOnce({ data: { count: 4 } });
    const res = await notificationService.getUnreadCount();
    expect(res).toEqual({ count: 4 });
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/notifications/unread-count');
  });

  test('throttles repeated network outage warnings without flooding console.error', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const networkErr: any = new Error('Network Error');
    mockGet.mockRejectedValue(networkErr);

    // Three consecutive poll failures during an outage should emit only one console.warn and zero console.error
    expect(await notificationService.getUnreadCount()).toEqual({ count: 0 });
    expect(await notificationService.getUnreadCount()).toEqual({ count: 0 });
    await expect(notificationService.getNotifications()).rejects.toThrow('Network Error');

    expect(errSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // Once backend recovers, subsequent outage logs once again
    mockGet.mockResolvedValueOnce({ data: { count: 1 } });
    expect(await notificationService.getUnreadCount()).toEqual({ count: 1 });

    mockGet.mockRejectedValueOnce(networkErr);
    expect(await notificationService.getUnreadCount()).toEqual({ count: 0 });
    expect(warnSpy).toHaveBeenCalledTimes(2);

    warnSpy.mockRestore();
    errSpy.mockRestore();
  });
});
