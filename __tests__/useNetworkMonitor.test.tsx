import React from 'react';
import renderer, { act } from 'react-test-renderer';

import useNetworkMonitor, {
  OFFLINE_GRACE_MS_DISCONNECTED,
  OFFLINE_GRACE_MS_UNREACHABLE,
} from '../src/hooks/useNetworkMonitor';

type Listener = (state: object) => void;
let mockListener: Listener | null = null;

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: () => new Promise(() => {}),
    addEventListener: (listener: Listener) => {
      mockListener = listener;
      return () => {};
    },
  },
}));

const reachable = { type: 'wifi', isConnected: true, isInternetReachable: true };
const unreachable = { type: 'wifi', isConnected: true, isInternetReachable: false };
const disconnected = { type: 'none', isConnected: false, isInternetReachable: false };

let result: boolean | null = null;
const Probe = () => {
  result = useNetworkMonitor();
  return null;
};

const emit = (state: object) => act(() => mockListener!(state));
const advance = (ms: number) => act(() => jest.advanceTimersByTime(ms));

describe('useNetworkMonitor', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    result = null;
    act(() => {
      renderer.create(<Probe />);
    });
  });
  afterEach(() => jest.useRealTimers());

  it('reports offline immediately when the first known state is offline', () => {
    emit(disconnected);
    expect(result).toBe(false);
  });

  it('ignores a reachability blip that recovers within the grace period', () => {
    emit(reachable);
    emit(unreachable);
    advance(OFFLINE_GRACE_MS_UNREACHABLE - 1);
    expect(result).toBe(true);
    emit(reachable);
    advance(OFFLINE_GRACE_MS_UNREACHABLE);
    expect(result).toBe(true);
  });

  it('goes offline once unreachability lasts past the grace period', () => {
    emit(reachable);
    emit(unreachable);
    advance(OFFLINE_GRACE_MS_UNREACHABLE);
    expect(result).toBe(false);
  });

  it('uses the shorter grace period when the network drops outright', () => {
    emit(reachable);
    emit(unreachable);
    emit(disconnected);
    advance(OFFLINE_GRACE_MS_DISCONNECTED);
    expect(result).toBe(false);
  });

  it('comes back online immediately', () => {
    emit(disconnected);
    emit(reachable);
    expect(result).toBe(true);
  });
});
