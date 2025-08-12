import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as RNLocalize from 'react-native-localize';
import DeviceInfo from 'react-native-device-info';

import MemoryCache from '@utils/MemoryCache';
import { configureLocale } from '@utils/localizationUtils';
import { useUserStore } from '@store';

import InitializationWrapper from './InitializationWrapper';
import MainNavigator from '@navigation/MainNavigator';
import OnboardingStack from '@navigation/OnboardingStack';

import { Theme } from '@theme';
import { countries } from './src/constants/home';

tx.init({
  token: Config.TX_TOKEN,
  cache: new MemoryCache(),
});

const queryClient = new QueryClient();

// Online manager for Tanstack Query
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected);
  });
});

function App(): JSX.Element {
  const {
    selectedLanguage,
    setSelectedLanguage,
    selectedCountry,
    setSelectedCountry,
    setIsHuaweiDevice,
    hasCompletedOnboarding,
  } = useUserStore();

  useEffect(() => {
    //check if user has changed the language
    if (selectedLanguage.code !== '') {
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
      countries.some((country) => country.countryCode === userCountry) ? setSelectedCountry(userCountry) : setSelectedCountry('GR');
    }
  }, [selectedCountry]);
  useEffect(() => {
    DeviceInfo.getManufacturer().then((m) => {
      const huawei = m.toLowerCase() === 'huawei';
      setIsHuaweiDevice(huawei);
    });
  }, [DeviceInfo]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <InitializationWrapper>
            <View style={styles.container}>
              <StatusBar barStyle="dark-content" backgroundColor={Theme.colors.grey[200]} />
              {hasCompletedOnboarding ? <MainNavigator /> : <OnboardingStack />}
            </View>
          </InitializationWrapper>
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
