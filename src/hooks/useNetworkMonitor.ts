import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

import { getOnlineState } from '../helpers/networkState';

export default function useNetworkMonitor() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    // Fetch initial state immediately (important for iOS offline startup)
    NetInfo.fetch().then((state) => {
      // Only update if we have a definitive answer, otherwise let the listener handle it
      const online = getOnlineState(state);
      if (online !== null) {
        setIsConnected(online);
      }
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = getOnlineState(state);
      if (online !== null) {
        setIsConnected(online);
      }
    });

    return () => unsubscribe();
  }, []);

  return isConnected;
}
