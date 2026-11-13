import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import DeviceInfo from 'react-native-device-info';

import { useAuthStore, useEventStore, useUserStore } from '@store';
import { setRefreshing, setRefreshPromise, isCurrentlyRefreshing } from '@api/tokenRefreshManager';
import { isTokenExpired, shouldRefreshData, markDataRefreshed } from '../helpers/appHelpers';
import { logLifecycleEvent } from '../helpers/breadcrumbs';
import { getOnlineState } from '../helpers/networkState';

const TOKEN_REFRESH_DEBOUNCE = 1000;
const DATA_REFETCH_DEBOUNCE = 3000;

export default function useAppLifecycle() {
  const { setFontScale } = useUserStore();
  const lastRefreshAttempt = useRef<number>(0);
  const lastDataRefetch = useRef<number>(0);

  const attemptTokenRefresh = async (reason: string) => {
    const now = Date.now();
    if (now - lastRefreshAttempt.current < TOKEN_REFRESH_DEBOUNCE) {
      if (__DEV__) console.log(`Skipping token refresh (${reason}) - debounced`);
      return;
    }

    const { tokens, isAuthenticated, refresh } = useAuthStore.getState();
    if (isAuthenticated && tokens && isTokenExpired(tokens.accessTokenExpirationDate) && !isCurrentlyRefreshing()) {
      lastRefreshAttempt.current = now;
      setRefreshing(true);
      const refreshOperation = refresh()
        .catch((error) => console.error(`Failed to refresh token (${reason}):`, error))
        .finally(() => setRefreshing(false));
      setRefreshPromise(refreshOperation);
      await refreshOperation;
    }
  };

  const attemptDataRefetch = (reason: string) => {
    const now = Date.now();
    const timeSince = now - lastDataRefetch.current;
    const { isRefetching, refetchAllData } = useEventStore.getState();

    if (timeSince < DATA_REFETCH_DEBOUNCE) {
      if (__DEV__) console.log(`Skipping data refetch (${reason}) - debounced (${timeSince}ms since last)`);
      return;
    }
    if (isRefetching) {
      if (__DEV__) console.log(`Skipping data refetch (${reason}) - already refetching`);
      return;
    }

    lastDataRefetch.current = now;
    refetchAllData();
  };

  // Token + data refresh on offline → online only; launch and unknown states never refetch
  useEffect(() => {
    let wasOnline: boolean | null = null;

    const unsubscribe = NetInfo.addEventListener(async (state) => {
      const online = getOnlineState(state);
      if (online === null) {
        return;
      }
      const reconnected = wasOnline === false && online;
      wasOnline = online;
      if (reconnected) {
        await attemptTokenRefresh('network connected');
        attemptDataRefetch('network connected (daily refresh)');
      }
    });

    return () => unsubscribe();
  }, []);

  // Token refresh + daily data refresh on foreground; font scale on mount
  useEffect(() => {
    if (AppState.currentState === 'active') {
      attemptTokenRefresh('initial app load');
    }

    DeviceInfo.getFontScale().then(setFontScale);

    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        logLifecycleEvent('foreground');
        await attemptTokenRefresh('app foregrounded');
        if (shouldRefreshData()) {
          markDataRefreshed();
          attemptDataRefetch('app foregrounded (daily refresh)');
        }
      } else if (nextAppState === 'background') {
        logLifecycleEvent('background');
      }
    });

    return () => subscription.remove();
  }, []);
}
