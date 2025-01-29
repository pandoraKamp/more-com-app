import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Theme } from '@theme';
import MemoryCache from '@utils/MemoryCache';
import { chooseLocale } from '@utils/localizationUtils';

import InitializationWrapper from './InitializationWrapper';
import MainNavigator from '@navigation/MainNavigator';

tx.init({
  token: Config.TX_TOKEN,
  cache: new MemoryCache(),
});

tx.getLocales().then(async (locales) => {
  await tx.setCurrentLocale(chooseLocale(locales));
});

const queryClient = new QueryClient();

// Online manager for Tanstack Query
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected);
  });
});

function App(): JSX.Element {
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
    backgroundColor: Theme.colors.grey[200],
  },
});

export default App;
