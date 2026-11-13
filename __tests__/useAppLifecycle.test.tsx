import React from 'react';
import renderer, { act } from 'react-test-renderer';

import useAppLifecycle from '../src/hooks/useAppLifecycle';

type Listener = (state: object) => void;
const mockListeners: Listener[] = [];
const mockRefetchAllData = jest.fn();

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: (listener: Listener) => {
      mockListeners.push(listener);
      return () => {};
    },
  },
}));
jest.mock('react-native-device-info', () => ({ getFontScale: () => Promise.resolve(1) }));
jest.mock('../src/store', () => ({
  useAuthStore: { getState: () => ({ tokens: null, isAuthenticated: false, refresh: jest.fn() }) },
  useEventStore: { getState: () => ({ isRefetching: false, refetchAllData: mockRefetchAllData }) },
  useUserStore: () => ({ setFontScale: () => {} }),
}));
jest.mock('../src/api/tokenRefreshManager', () => ({
  setRefreshing: () => {},
  setRefreshPromise: () => {},
  isCurrentlyRefreshing: () => false,
}));
jest.mock('../src/helpers/appHelpers', () => ({
  isTokenExpired: () => false,
  shouldRefreshData: () => false,
  markDataRefreshed: () => {},
}));
jest.mock('../src/helpers/breadcrumbs', () => ({ logLifecycleEvent: () => {} }));

const wifi = (isInternetReachable: boolean | null) => ({ type: 'wifi', isConnected: true, isInternetReachable });
const offline = { type: 'none', isConnected: false, isInternetReachable: false };
const unknown = { type: 'unknown', isConnected: false, isInternetReachable: false };

const Host = () => {
  useAppLifecycle();
  return null;
};

const launchWith = async (states: object[]) => {
  await act(async () => {
    renderer.create(<Host />);
  });
  await act(async () => {
    states.forEach((state) => mockListeners.forEach((listener) => listener(state)));
  });
};

describe('useAppLifecycle network listener', () => {
  beforeEach(() => {
    mockListeners.length = 0;
    mockRefetchAllData.mockClear();
  });

  it('does not refetch on an online launch', async () => {
    await launchWith([wifi(null), wifi(null), wifi(true)]);
    expect(mockRefetchAllData).not.toHaveBeenCalled();
  });

  it('does not treat an unknown launch state as offline', async () => {
    await launchWith([unknown, wifi(null), wifi(true)]);
    expect(mockRefetchAllData).not.toHaveBeenCalled();
  });

  it('refetches once when an offline launch comes back online', async () => {
    await launchWith([offline, offline, wifi(null), wifi(true)]);
    expect(mockRefetchAllData).toHaveBeenCalledTimes(1);
  });
});
