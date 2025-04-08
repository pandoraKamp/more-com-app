import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import MemoryCache from '@utils/MemoryCache';
import { configureLocale } from '@utils/localizationUtils';
import { useUserStore } from '@store';

import InitializationWrapper from './InitializationWrapper';
import MainNavigator from '@navigation/MainNavigator';

import { Theme } from '@theme';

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
  const { selectedLanguage, setSelectedLanguage } = useUserStore();

  useEffect(() => {
    //check if user has changed the language
    if (selectedLanguage.code !== '') {
      tx.setCurrentLocale(selectedLanguage.code);
    } else {
      //if not, set the language based on the device locale
      configureLocale(setSelectedLanguage);
    }
  }, [selectedLanguage]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <InitializationWrapper>
            <View style={styles.container}>
              <StatusBar barStyle="dark-content" backgroundColor={Theme.colors.grey[200]} />
              <MainNavigator />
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
