import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

const isOnline = (state: { isConnected: boolean | null; isInternetReachable: boolean | null }) =>
  !!state.isConnected && state.isInternetReachable !== false;

export default function useNetworkMonitor() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    // Fetch initial state immediately (important for iOS offline startup)
    NetInfo.fetch().then((state) => {
      // Only update if we have a definitive answer, otherwise let the listener handle it
      if (state.isConnected !== null) {
        setIsConnected(isOnline(state));
      }
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(isOnline(state));
    });

    return () => unsubscribe();
  }, []);

  return isConnected;
}
