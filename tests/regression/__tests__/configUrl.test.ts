describe('Config API & WebSocket URL resolution', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
    (global as any).__DEV__ = true;
    delete (global as any).window;
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
    delete (global as any).__DEV__;
    delete (global as any).window;
  });

  test('Prioritizes configured public HTTPS EXPO_PUBLIC_API_URL over Expo LAN hostUri on Android', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://sample-civiccare.trycloudflare.com/';

    jest.doMock('react-native', () => ({ Platform: { OS: 'android' } }));
    jest.doMock('expo-constants', () => ({
      __esModule: true,
      default: { expoConfig: { hostUri: '172.18.105.136:8081' } },
    }));

    const { Config } = require('../../../constants/config');
    expect(Config.API_URL).toBe('https://sample-civiccare.trycloudflare.com');
    expect(Config.API_URL.replace(/^http/, 'ws')).toBe('wss://sample-civiccare.trycloudflare.com');
  });

  test('Never selects localhost on Web when a public EXPO_PUBLIC_API_URL is configured', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://public-tunnel.trycloudflare.com';
    (global as any).window = { location: { hostname: 'localhost' } };

    jest.doMock('react-native', () => ({ Platform: { OS: 'web' } }));
    jest.doMock('expo-constants', () => ({ __esModule: true, default: {} }));

    const { Config } = require('../../../constants/config');
    expect(Config.API_URL).toBe('https://public-tunnel.trycloudflare.com');
    expect(Config.API_URL).not.toContain('localhost');
  });

  test('Falls back to Expo hostUri on Android LAN when EXPO_PUBLIC_API_URL is localhost', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3001';

    jest.doMock('react-native', () => ({ Platform: { OS: 'android' } }));
    jest.doMock('expo-constants', () => ({
      __esModule: true,
      default: { expoConfig: { hostUri: '172.18.105.136:8081' } },
    }));

    const { Config } = require('../../../constants/config');
    expect(Config.API_URL).toBe('http://172.18.105.136:3001');
  });
});
