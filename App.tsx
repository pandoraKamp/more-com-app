import React, { useEffect, useRef, useState } from 'react';
import { StatusBar, StyleSheet, View, AppState } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as RNLocalize from 'react-native-localize';
import DeviceInfo from 'react-native-device-info';
import '@react-native-firebase/app'; // Initialize Firebase
import crashlytics from '@react-native-firebase/crashlytics';
import analytics from '@react-native-firebase/analytics';
import * as Clarity from '@microsoft/react-native-clarity';
import { Host } from 'react-native-portalize';
import { AppEventsLogger } from 'react-native-fbsdk-next';
import { MMKV } from 'react-native-mmkv';

import MemoryCache from '@utils/MemoryCache';
import { configureLocale, configureLocaleSync } from '@utils/localizationUtils';
import { useUserStore, useAuthStore, useEventStore } from '@store';
import { setupAuthInterceptors } from '@api/authInterceptor';
import { setRefreshing, setRefreshPromise, isCurrentlyRefreshing } from '@api/tokenRefreshManager';
import { setupReactotronAxiosTracking } from './src/config/ReactotronConfig';
import { isTokenExpired, shouldRefreshData, markDataRefreshed } from './src/helpers/appHelpers';
import { initializeCampaignTracking, logEventWithAttribution } from '@utils/CampaignAttribution';
import './src/config/dayjsConfig'; // Initialize dayjs with locales

import InitializationWrapper from './InitializationWrapper';
import RootNavigator from '@navigation/RootNavigation';
import NoInternetScreen from '@screens/NoInternetScreen';

import { Theme } from '@theme';
import { countries } from './src/constants/home';
import { AvailableCountries } from './src/store/useUserStore';

// MMKV storage for Meta SDK
const metaStorage = new MMKV({
  id: 'meta-sdk-storage',
});

// MMKV storage for Firebase Analytics
const analyticsStorage = new MMKV({
  id: 'firebase-analytics-storage',
});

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
  const {
    user,
    selectedLanguage,
    selectedCountry,
    setSelectedLanguage,
    setSelectedCountry,
    setIsHuaweiDevice,
    setFontScale,
  } = useUserStore();
  const projectId = Config.CLARITY_APP_ID;
  const appState = useRef(AppState.currentState);
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const lastRefreshAttempt = useRef<number>(0);
  const lastDataRefetch = useRef<number>(0);
  const { isRefetching, refetchAllData } = useEventStore();
  const metaSdkInitialized = useRef(false);
  const localeInitialized = useRef(false);
  // Monitor network connection with reachability check
  useEffect(() => {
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
        await attemptTokenRefresh('app foregrounded');
        // Check if daily data refresh is needed when app comes to foreground
        if (shouldRefreshData()) {
          markDataRefreshed();
          attemptDataRefetch('app foregrounded (daily refresh)');
        }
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
      const huawei = m.toLowerCase() === 'huawei';
      setIsHuaweiDevice(huawei);
    });
  }, [DeviceInfo]);

  useEffect(() => {
    // Initialize Firebase Crashlytics
    const initializeCrashlytics = async () => {
      try {
        // Disable Crashlytics in debug builds to avoid polluting production dashboard
        if (__DEV__) {
          await crashlytics().setCrashlyticsCollectionEnabled(false);
          console.log('🚫 Crashlytics collection disabled in development mode');
          return;
        }

        // Enable Crashlytics collection only in production builds
        // Once set to true, all reports are automatically sent
        const isEnabled = crashlytics().isCrashlyticsCollectionEnabled;

        if (!isEnabled) {
          await crashlytics().setCrashlyticsCollectionEnabled(true);
          console.log('✅ Crashlytics collection enabled - reports will be sent automatically');
        } else {
          console.log('✅ Crashlytics already enabled - reports are sent automatically');
        }

        // Log some test data to verify Crashlytics is working
        crashlytics().log('App started successfully');
        crashlytics().setAttribute('app_version', '1.1');
        crashlytics().setAttribute('environment', 'production');

        // Set user identifier if logged in
        if (user?.userName) {
          crashlytics().setUserId(user.userName);
          crashlytics().log(`User logged in: ${user.userName}`);
        }

        console.log('✅ Crashlytics initialized successfully');
      } catch (error) {
        console.error('❌ Error initializing Crashlytics:', error);
      }
    };

    // Initialize Firebase Analytics
    const initializeAnalytics = async () => {
      try {
        // Enable Analytics collection
        await analytics().setAnalyticsCollectionEnabled(true);
        console.log('✅ Firebase Analytics collection enabled');

        // Initialize campaign tracking (must be done before logging events)
        const campaignSubscription = await initializeCampaignTracking();

        // Note: Firebase automatically tracks first_open and app_open
        // We log custom events that won't conflict with reserved names

        // Check if this is first open and log custom event with campaign attribution
        const hasOpened = analyticsStorage.getBoolean('first_open_analytics_done');
        if (!hasOpened) {
          // Log custom first launch event (first_open is auto-tracked by Firebase)
          await logEventWithAttribution('app_first_launch');
          if (__DEV__) {
            console.log('📊 [Firebase Analytics] Event logged: app_first_launch (with campaign attribution)');
          }
          analyticsStorage.set('first_open_analytics_done', true);
        }

        // Log custom app launch event with campaign attribution
        // (Firebase auto-tracks app_open, but we want to add campaign data)
        await logEventWithAttribution('app_launch');
        if (__DEV__) {
          console.log('📊 [Firebase Analytics] Event logged: app_launch (with campaign attribution)');
        }

        // Set user properties for better segmentation
        if (user?.userName) {
          await analytics().setUserId(user.userName);
          console.log(`📊 [Firebase Analytics] User ID set: ${user.userName}`);
        }

        // Set app version
        await analytics().setUserProperty('environment', __DEV__ ? 'development' : 'production');

        console.log('✅ Firebase Analytics initialized successfully');

        // Return cleanup function for campaign subscription
        return () => {
          campaignSubscription?.remove();
        };
      } catch (error) {
        console.error('❌ Error initializing Firebase Analytics:', error);
      }
    };

    initializeCrashlytics();
    initializeAnalytics();

    // Only initialize Clarity if projectId is available and not in development
    if (!__DEV__ && projectId) {
      const clarityConfig = {
        logLevel: Clarity.LogLevel.Verbose,
      };
      Clarity.initialize(projectId, clarityConfig);
      Clarity.startNewSession((sessionId) => {
        user ? Clarity.setCustomUserId(user.userName) : null;
      });
    } else if (__DEV__) {
      console.log('Clarity tracking disabled in development mode');
    } else {
      console.warn('Clarity App ID not found in environment variables');
    }
  }, [user, projectId]);

  useEffect(() => {
    // Initialize Facebook SDK - only once (prevent React Strict Mode double-invoke)
    if (metaSdkInitialized.current) {
      return;
    }

    metaSdkInitialized.current = true;

    const initializeFacebookSDK = () => {
      try {
        if (__DEV__) {
          console.log('🔵 [Meta SDK] Starting configuration...');
        }

        // Log app_open automatically
        AppEventsLogger.logEvent('fb_mobile_activate_app');
        if (__DEV__) {
          console.log('🔵 [Meta SDK] Event logged: fb_mobile_activate_app');
        }

        // Check for first open
        const hasOpened = metaStorage.getBoolean('first_open_done');
        if (!hasOpened) {
          // Log custom first_open event
          AppEventsLogger.logEvent('first_open');
          if (__DEV__) {
            console.log('🔵 [Meta SDK] Event logged: first_open');
          }
          metaStorage.set('first_open_done', true);
        }

        if (__DEV__) {
          console.log('🔵 [Meta SDK] Configuration complete ✓');
        }
      } catch (error) {
        if (__DEV__) {
          console.error('🔴 [Meta SDK] Error:', error);
        }
      }
    };

    initializeFacebookSDK();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Host>
            <InitializationWrapper>
              <View style={styles.container}>
                <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
                {!isConnected ? <NoInternetScreen /> : <RootNavigator />}
              </View>
            </InitializationWrapper>
          </Host>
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
