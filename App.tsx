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
import * as Clarity from '@microsoft/react-native-clarity';
import { Host } from 'react-native-portalize';

import MemoryCache from '@utils/MemoryCache';
import { configureLocale } from '@utils/localizationUtils';
import { useUserStore, useAuthStore } from '@store';
import { setupAuthInterceptors } from '@api/authInterceptor';
import { setRefreshing, setRefreshPromise, isCurrentlyRefreshing } from '@api/tokenRefreshManager';
import { setupReactotronAxiosTracking } from './src/config/ReactotronConfig';

import InitializationWrapper from './InitializationWrapper';
import RootNavigator from '@navigation/RootNavigation';
import NoInternetScreen from '@screens/NoInternetScreen';

import { Theme } from '@theme';
import { countries } from './src/constants/home';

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

// Helper function to check if token is expired or about to expire
export const isTokenExpired = (expirationDate?: string): boolean => {
  if (!expirationDate) return true;
  const expiration = new Date(expirationDate).getTime();
  const now = Date.now();
  const bufferTime = 5 * 60 * 1000; // 5 minutes buffer
  return expiration - now < bufferTime;
};

// Online manager for Tanstack Query
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected);
  });
});

function App(): React.JSX.Element {
  const { user, selectedLanguage, setSelectedLanguage, selectedCountry, setSelectedCountry, setIsHuaweiDevice } =
    useUserStore();
  const projectId = Config.CLARITY_APP_ID;
  const appState = useRef(AppState.currentState);
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const lastRefreshAttempt = useRef<number>(0);

  // Monitor network connection
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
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

  // Refresh token when app comes back online if token is expired
  useEffect(() => {
    let isInitialMount = true;

    const unsubscribe = NetInfo.addEventListener(async (state) => {
      // Skip the initial mount event to prevent double refresh with AppState
      if (isInitialMount) {
        isInitialMount = false;
        return;
      }

      if (state.isConnected) {
        console.log('net info refresh');
        await attemptTokenRefresh('network connected');
      }
    });

    return () => unsubscribe();
  }, []);

  // Refresh token when app comes to foreground if token is expired
  useEffect(() => {
    // Attempt refresh on initial mount if app is active
    if (AppState.currentState === 'active') {
      console.log('initial app load refresh');
      attemptTokenRefresh('initial app load');
    }

    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        console.log('background refresh');
        await attemptTokenRefresh('app foregrounded');
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!selectedCountry) {
      //get user's country
      const userCountry = RNLocalize.getCountry();
      //if user's country is supported by more.com (Belgium, Greece, Bulgaria, Croatia, Cyprus, Netherlands, Romania, Potugal, Luxemburg)
      //set the selectedCountry to the user's country
      //else set the country to Greece
      countries.some((country) => country.countryCode === userCountry)
        ? setSelectedCountry(userCountry)
        : setSelectedCountry('GR');
    }
  }, [selectedCountry]);

  useEffect(() => {
    //check if user has changed the language
    if (selectedLanguage.code && selectedLanguage.code !== '') {
      tx.setCurrentLocale(selectedLanguage.code);
    } else if (selectedCountry) {
      //if not, set the language based on the device locale and selected country
      //only run this after selectedCountry is set
      configureLocale(setSelectedLanguage, selectedCountry);
    }
  }, [selectedLanguage.code, selectedCountry]);
  useEffect(() => {
    DeviceInfo.getManufacturer().then((m) => {
      const huawei = m.toLowerCase() === 'huawei';
      setIsHuaweiDevice(huawei);
    });
  }, [DeviceInfo]);

  useEffect(() => {
    // Only initialize Clarity if projectId is available
    if (projectId) {
      const clarityConfig = {
        logLevel: Clarity.LogLevel.Verbose,
      };
      Clarity.initialize(projectId, clarityConfig);
      Clarity.startNewSession((sessionId) => {
        user ? Clarity.setCustomUserId(user.userName) : null;
      });
    } else {
      console.warn('Clarity App ID not found in environment variables');
    }
  }, [user, projectId]);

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
