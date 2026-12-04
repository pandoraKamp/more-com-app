import { Platform } from 'react-native';

const mockUpdateAnalyticsConsent = jest.fn();
let mockTrackingConsent: 'granted' | 'denied' | null = null;
let mockAttStatus = 'not-determined';

jest.mock('../src/helpers/analyticsHelper', () => ({
  updateAnalyticsConsent: (granted: boolean) => mockUpdateAnalyticsConsent(granted),
}));
jest.mock('@store', () => ({
  useUserStore: { getState: () => ({ trackingConsent: mockTrackingConsent, setTrackingConsent: jest.fn() }) },
}));
jest.mock('react-native-tracking-transparency', () => ({
  getTrackingStatus: () => Promise.resolve(mockAttStatus),
  requestTrackingPermission: jest.fn(),
}), { virtual: true });
jest.mock('react-native-fbsdk-next', () => ({
  Settings: { setAdvertiserIDCollectionEnabled: jest.fn(), setAutoLogAppEventsEnabled: jest.fn() },
}), { virtual: true });

import { restoreTrackingConsent } from '../src/utils/trackingPermissions';

const setOS = (os: 'ios' | 'android') => Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });

describe('restoreTrackingConsent', () => {
  beforeEach(() => mockUpdateAnalyticsConsent.mockClear());

  it.each([
    ['granted', true],
    ['denied', false],
    [null, false],
  ] as const)('Android: saved answer %s -> consent %s', async (saved, expected) => {
    setOS('android');
    mockTrackingConsent = saved;
    await expect(restoreTrackingConsent()).resolves.toBe(expected);
    expect(mockUpdateAnalyticsConsent).toHaveBeenCalledWith(expected);
  });

  it.each([
    ['authorized', true],
    ['denied', false],
    ['restricted', false],
    ['not-determined', false],
  ])('iOS: ATT status %s -> consent %s', async (status, expected) => {
    setOS('ios');
    mockAttStatus = status;
    await expect(restoreTrackingConsent()).resolves.toBe(expected);
    expect(mockUpdateAnalyticsConsent).toHaveBeenCalledWith(expected);
  });
});
