import React, { useEffect, useRef, useState } from 'react';
import { StatusBar, StyleSheet, View, AppState, InteractionManager, Platform } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import { useT } from '@transifex/react';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as RNLocalize from 'react-native-localize';
import DeviceInfo from 'react-native-device-info';
import '@react-native-firebase/app'; // Initialize Firebase
import { Host } from 'react-native-portalize';
import Toast from 'react-native-toast-message';
import { SheetProvider } from 'react-native-actions-sheet';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import MemoryCache from '@utils/MemoryCache';
import { configureLocale, configureLocaleSync } from '@utils/localizationUtils';
import { useUserStore, useAuthStore, useEventStore } from '@store';
import { setupAuthInterceptors } from '@api/authInterceptor';
import { setRefreshing, setRefreshPromise, isCurrentlyRefreshing } from '@api/tokenRefreshManager';
import { setupReactotronAxiosTracking } from './src/config/ReactotronConfig';
import { isTokenExpired, shouldRefreshData, markDataRefreshed } from './src/helpers/appHelpers';
import {
  initializeCrashlytics,
  initializeAnalytics,
  initializeFacebookSDK,
  initializeClarity,
  initializeTikTokSDK,
} from './src/helpers/sdkInitializers';
import './src/config/dayjsConfig'; // Initialize dayjs with locales
import { getToastConfig } from '@components/toasts/toastConfig';
import { logLifecycleEvent } from './src/helpers/breadcrumbs';

import InitializationWrapper from './InitializationWrapper';
import RootNavigator from '@navigation/RootNavigation';
import NoInternetScreen from '@screens/NoInternetScreen';

import { Theme } from '@theme';
import { countries } from './src/constants/home';
import { AvailableCountries } from './src/store/useUserStore';

tx.init({
  token: Config.TX_TOKEN,
  cache: new MemoryCache(),
});

const queryClient = new QueryClient();

// Setup axios interceptors for both iOS and Android
setupAuthInterceptors();

// Setup Reactotron axios tracking AFTER auth interceptors
if (__DEV__) {
  setupReactotronAxiosTracking();
}

// Online manager for Tanstack Query with reachability check
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    // Consider truly online only if both connected AND internet is reachable
    const isOnline = !!state.isConnected && state.isInternetReachable !== false;
    setOnline(isOnline);
  });
});

function App(): React.JSX.Element {
  const t = useT();
  const {
    user,
    selectedLanguage,
    selectedCountry,
    setSelectedLanguage,
    setSelectedCountry,
    setIsHuaweiDevice,
    setFontScale,
  } = useUserStore();
  const appState = useRef(AppState.currentState);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const lastRefreshAttempt = useRef<number>(0);
  const lastDataRefetch = useRef<number>(0);
  const { isRefetching, refetchAllData } = useEventStore();
  const metaSdkInitialized = useRef(false);
  const localeInitialized = useRef(false);
  const toastConfig = getToastConfig(t);
  // Monitor network connection with reachability check
  useEffect(() => {
    // Fetch initial state immediately (important for iOS offline startup)
    NetInfo.fetch().then((state) => {
      // On iOS, isConnected can be null initially while the system determines connectivity
      // Only update if we have a definitive answer, otherwise let the listener handle it
      if (state.isConnected !== null) {
        const hasConnection = state.isConnected && state.isInternetReachable !== false;
        setIsConnected(hasConnection);
      }
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      // Consider truly connected only if both connected AND internet is reachable
      // If isInternetReachable is null (unknown), we give benefit of the doubt
      const hasConnection = state.isConnected && state.isInternetReachable !== false;
      setIsConnected(hasConnection);
    });

    return () => unsubscribe();
  }, []);

  // Helper function to attempt token refresh with debouncing
  const attemptTokenRefresh = async (reason: string) => {
    const now = Date.now();
    const DEBOUNCE_TIME = 1000; // 1 second debounce
    const timeSinceLastAttempt = now - lastRefreshAttempt.current;

    // Check if we recently attempted a refresh
    if (timeSinceLastAttempt < DEBOUNCE_TIME) {
      if (__DEV__) console.log(`Skipping token refresh (${reason}) - debounced`);
      return;
    }

    // Get fresh values from store without subscribing
    const { tokens, isAuthenticated: authStatus, refresh } = useAuthStore.getState();

    if (authStatus && tokens && isTokenExpired(tokens.accessTokenExpirationDate) && !isCurrentlyRefreshing()) {
      lastRefreshAttempt.current = now;
      setRefreshing(true);
      const refreshOperation = refresh()
        .catch((error) => {
          console.error(`Failed to refresh token (${reason}):`, error);
        })
        .finally(() => {
          setRefreshing(false);
        });
      setRefreshPromise(refreshOperation);
      await refreshOperation;
    }
  };

  // Helper function to attempt data refetch with debouncing
  const attemptDataRefetch = (reason: string) => {
    const now = Date.now();
    const DEBOUNCE_TIME = 3000; // 3 seconds debounce to prevent rapid successive refetches
    const timeSinceLastRefetch = now - lastDataRefetch.current;

    // Check if we recently refetched or if a refetch is already in progress
    if (timeSinceLastRefetch < DEBOUNCE_TIME) {
      if (__DEV__) console.log(`Skipping data refetch (${reason}) - debounced (${timeSinceLastRefetch}ms since last)`);
      return;
    }

    if (isRefetching) {
      if (__DEV__) console.log(`Skipping data refetch (${reason}) - already refetching`);
      return;
    }

    lastDataRefetch.current = now;
    refetchAllData();
  };

  // Refresh token when app comes back online if token is expired
  useEffect(() => {
    let isInitialMount = true;

    const unsubscribe = NetInfo.addEventListener(async (state) => {
      // Skip the initial mount event to prevent double refresh with AppState
      if (isInitialMount) {
        isInitialMount = false;
        return;
      }

      // Only attempt refresh if truly connected with internet reachability
      const hasConnection = state.isConnected && state.isInternetReachable !== false;
      if (hasConnection) {
        console.log('net info refresh', state.isInternetReachable);
        await attemptTokenRefresh('network connected');
        attemptDataRefetch('network connected (daily refresh)');
      }
    });

    return () => unsubscribe();
  }, []);

  // Refresh token when app comes to foreground if token is expired
  useEffect(() => {
    // Attempt refresh on initial mount if app is active
    if (AppState.currentState === 'active') {
      console.log('initial app load token refresh');
      attemptTokenRefresh('initial app load');
    }

    //Get font scaling
    DeviceInfo.getFontScale().then((fontScale) => {
      setFontScale(fontScale);
    });

    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        console.log('background refresh');
        logLifecycleEvent('foreground');
        await attemptTokenRefresh('app foregrounded');
        // Check if daily data refresh is needed when app comes to foreground
        if (shouldRefreshData()) {
          markDataRefreshed();
          attemptDataRefetch('app foregrounded (daily refresh)');
        }
      } else if (nextAppState === 'background') {
        logLifecycleEvent('background');
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, []);

  // Initialize country and locale on first mount
  useEffect(() => {
    // Only run once on initial mount
    if (localeInitialized.current) return;
    localeInitialized.current = true;

    // Determine the country (use stored value or detect from device)
    let country: AvailableCountries = selectedCountry;
    if (!country || country === 'GR') {
      const userCountry = RNLocalize.getCountry();
      const detectedCountry = countries.find((c) => c.countryCode === userCountry);
      country = (detectedCountry?.countryCode as AvailableCountries) || 'GR';
      if (country !== selectedCountry) {
        setSelectedCountry(country);
      }
    }

    // Initialize locale if not already set
    if (!selectedLanguage.code || selectedLanguage.code === '') {
      // Set locale synchronously first to prevent English flash
      const locale = configureLocaleSync(country);
      tx.setCurrentLocale(locale);
      setSelectedLanguage({ code: locale, name: '', localized_name: '', rtl: false });
      // Then fetch full locale data asynchronously
      configureLocale(setSelectedLanguage, country);
    }
  }, []);

  // Handle user-initiated language changes
  useEffect(() => {
    if (selectedLanguage.code && selectedLanguage.code !== '') {
      tx.setCurrentLocale(selectedLanguage.code);
    }
  }, [selectedLanguage.code]);
  
  useEffect(() => {
    DeviceInfo.getManufacturer().then((m) => {
      const manufacturer = m.toLowerCase();
      const huawei = manufacturer === 'huawei';
      setIsHuaweiDevice(huawei);
    });
  }, [DeviceInfo]);

  useEffect(() => {
    // Defer SDK initialization to after interactions complete to prevent ANR
    // This is critical for Samsung devices (S25 Ultra, etc.) where synchronous
    // SDK init can cause ViewManagerRegistry ANR and constant freezing
    const task = InteractionManager.runAfterInteractions(() => {
      // Additional delay to ensure the app is fully interactive before SDK init
      setTimeout(async () => {
        // Initialize Crashlytics first and get correlation data (deviceId + sessionId)
        const correlationData = await initializeCrashlytics(user?.userName);

        // Initialize Analytics (independent of correlation)
        initializeAnalytics(user?.userName);

        // Initialize Clarity with correlation data so user ID is set from the start
        initializeClarity(correlationData, user?.userName);
      }, 500);
    });

    return () => task.cancel();
  }, [user]);

  useEffect(() => {
    // Initialize Facebook SDK - only once (prevent React Strict Mode double-invoke)
    if (metaSdkInitialized.current) {
      return;
    }

    metaSdkInitialized.current = true;

    // On Android, wait for all interactions to complete before initializing
    // This ensures the native SDK has fully initialized
    if (Platform.OS === 'android') {
      InteractionManager.runAfterInteractions(() => {
        // Add additional delay after interactions complete
        setTimeout(() => {
          initializeFacebookSDK();
          initializeTikTokSDK(user?.userName);
        }, 1000);
      });
    } else {
      initializeFacebookSDK();
      initializeTikTokSDK(user?.userName);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <BottomSheetModalProvider>
          <Host>
            <SheetProvider>
              <InitializationWrapper>
                <View style={styles.container}>
                  <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
                  {isConnected === false ? <NoInternetScreen /> : <RootNavigator />}
                </View>
              </InitializationWrapper>
            </SheetProvider>
          </Host>
          </BottomSheetModalProvider>
          <Toast config={toastConfig} />
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
  },
});

export default App;
