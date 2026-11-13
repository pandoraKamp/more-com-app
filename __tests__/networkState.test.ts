import { getOnlineState } from '../src/helpers/networkState';

describe('getOnlineState', () => {
  it.each([
    ['unknown type is not known yet', { type: 'unknown', isConnected: false, isInternetReachable: false }, null],
    ['null isConnected is not known yet', { type: 'wifi', isConnected: null, isInternetReachable: null }, null],
    ['no network is offline', { type: 'none', isConnected: false, isInternetReachable: false }, false],
    [
      'connected with reachability pending is online',
      { type: 'wifi', isConnected: true, isInternetReachable: null },
      true,
    ],
    ['connected but unreachable is offline', { type: 'wifi', isConnected: true, isInternetReachable: false }, false],
    ['connected and reachable is online', { type: 'cellular', isConnected: true, isInternetReachable: true }, true],
  ])('%s', (_name, state, expected) => {
    expect(getOnlineState(state)).toBe(expected);
  });
});
