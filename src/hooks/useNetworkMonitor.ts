import { useEffect, useRef, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

import { getOnlineState } from '../helpers/networkState';

// NoInternetScreen replaces the whole navigator tree, so only show it once being offline has lasted.
// A dropped network (isConnected false) is trusted sooner than a failed reachability probe, which
// flaps on slow or VPN connections while requests still succeed.
export const OFFLINE_GRACE_MS_DISCONNECTED = 2000;
export const OFFLINE_GRACE_MS_UNREACHABLE = 10000;

export default function useNetworkMonitor() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const isConnectedRef = useRef<boolean | null>(null);
  const offlineTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearOfflineTimer = () => {
      if (offlineTimer.current) {
        clearTimeout(offlineTimer.current);
        offlineTimer.current = null;
      }
    };

    const apply = (value: boolean) => {
      isConnectedRef.current = value;
      setIsConnected(value);
    };

    const handleState = (state: NetInfoState) => {
      const online = getOnlineState(state);
      if (online === null) {
        return;
      }
      if (online) {
        clearOfflineTimer();
        apply(true);
        return;
      }
      // First definitive answer at launch: show offline right away (iOS offline startup)
      if (isConnectedRef.current === null) {
        apply(false);
        return;
      }
      if (isConnectedRef.current === false) {
        return;
      }
      const hardDisconnect = state.isConnected === false;
      // Keep an already-running grace period unless the network dropped outright
      if (offlineTimer.current && !hardDisconnect) {
        return;
      }
      clearOfflineTimer();
      offlineTimer.current = setTimeout(
        () => {
          offlineTimer.current = null;
          apply(false);
        },
        hardDisconnect ? OFFLINE_GRACE_MS_DISCONNECTED : OFFLINE_GRACE_MS_UNREACHABLE,
      );
    };

    // Fetch initial state immediately (important for iOS offline startup)
    NetInfo.fetch().then(handleState);
    const unsubscribe = NetInfo.addEventListener(handleState);

    return () => {
      unsubscribe();
      clearOfflineTimer();
    };
  }, []);

  return isConnected;
}
