import React, { useEffect, useRef, useState } from 'react';
import { Alert, StatusBar, StyleSheet, View, Platform, AppState } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as RNLocalize from 'react-native-localize';
import DeviceInfo from 'react-native-device-info';
import messaging from '@react-native-firebase/messaging';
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
const isTokenExpired = (expirationDate?: string): boolean => {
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
  const { tokens, isAuthenticated, refresh } = useAuthStore();
  const projectId = Config.CLARITY_APP_ID;
  const appState = useRef(AppState.currentState);
  const [isConnected, setIsConnected] = useState<boolean | null>(true);

  // Monitor network connection
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
    });

    return () => unsubscribe();
  }, []);

  // Refresh token when app comes back online if token is expired
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async (state) => {
      if (state.isConnected && isAuthenticated && tokens) {
        // Check if token is expired or about to expire
        if (isTokenExpired(tokens.accessTokenExpirationDate) && !isCurrentlyRefreshing()) {
          console.log('App came online with expired token, refreshing...');
          setRefreshing(true);
          const refreshOperation = refresh()
            .then(() => {
              console.log('Token refreshed successfully after coming online');
            })
            .catch((error) => {
              console.error('Failed to refresh token after coming online:', error);
            })
            .finally(() => {
              setRefreshing(false);
            });
          setRefreshPromise(refreshOperation);
          await refreshOperation;
        }
      }
    });

    return () => unsubscribe();
  }, [isAuthenticated, tokens, refresh]);

  // Refresh token when app comes to foreground if token is expired
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to foreground
        if (isAuthenticated && tokens) {
          // Check if token is expired or about to expire
          if (isTokenExpired(tokens.accessTokenExpirationDate) && !isCurrentlyRefreshing()) {
            console.log('App came to foreground with expired token, refreshing...');
            setRefreshing(true);
            const refreshOperation = refresh()
              .then(() => {
                console.log('Token refreshed successfully after coming to foreground');
              })
              .catch((error) => {
                console.error('Failed to refresh token after coming to foreground:', error);
              })
              .finally(() => {
                setRefreshing(false);
              });
            setRefreshPromise(refreshOperation);
            await refreshOperation;
          }
        }
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, [isAuthenticated, tokens, refresh]);

  useEffect(() => {
    //check if user has changed the language
    if (selectedLanguage.code && selectedLanguage.code !== '') {
      tx.setCurrentLocale(selectedLanguage.code);
    } else {
      //if not, set the language based on the device locale
      configureLocale(setSelectedLanguage);
    }
  }, [selectedLanguage]);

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
    DeviceInfo.getManufacturer().then((m) => {
      const huawei = m.toLowerCase() === 'huawei';
      setIsHuaweiDevice(huawei);
    });
  }, [DeviceInfo]);

  useEffect(() => {
    const fcmToken = messaging().getToken();
    console.log({ fcmToken });
    const unsubscribe = messaging().onMessage(async (remoteMessage) => {
      Alert.alert('A new FCM message arrived!', JSON.stringify(remoteMessage));
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const clarityConfig = {
      logLevel: Clarity.LogLevel.Verbose,
    };
    Clarity.initialize(projectId, clarityConfig);
    Clarity.startNewSession((sessionId) => {
      user ? Clarity.setCustomUserId(user.userName) : null;
    });
  }, [user]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Host>
            <InitializationWrapper>
              <View style={styles.container}>
                <StatusBar barStyle="dark-content" backgroundColor={Theme.colors.grey[200]} />
                {!isConnected ? (
                  <NoInternetScreen />
                ) : (
                  <RootNavigator />
                )}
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
