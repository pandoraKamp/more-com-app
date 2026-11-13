import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import { useT } from '@transifex/react';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import NetInfo from '@react-native-community/netinfo';
import '@react-native-firebase/app'; // Initialize Firebase
import { Host } from 'react-native-portalize';
import Toast from 'react-native-toast-message';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import MemoryCache from '@utils/MemoryCache';
import { getOnlineState } from './src/helpers/networkState';
import { setupAuthInterceptors } from '@api/authInterceptor';
import { setupReactotronAxiosTracking } from './src/config/ReactotronConfig';
import { getToastConfig } from '@components/toasts/toastConfig';
import './src/config/dayjsConfig'; // Initialize dayjs with locales

import InitializationWrapper from './InitializationWrapper';
import RootNavigator from '@navigation/RootNavigation';
import NoInternetScreen from '@screens/NoInternetScreen';
import useInitialize from './src/hooks/useInitialize';
import useNetworkMonitor from './src/hooks/useNetworkMonitor';
import useAppLifecycle from './src/hooks/useAppLifecycle';
import useLocaleSetup from './src/hooks/useLocaleSetup';
import useSdkInit from './src/hooks/useSdkInit';

import { Theme } from '@theme';

tx.init({
  token: Config.TX_TOKEN,
  cache: new MemoryCache(),
});

const queryClient = new QueryClient();

setupAuthInterceptors();

if (__DEV__) {
  setupReactotronAxiosTracking();
}

// Online manager for Tanstack Query with reachability check
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    const online = getOnlineState(state);
    if (online !== null) {
      setOnline(online);
    }
  });
});

// Isolated component so mutation isPending churn doesn't re-render the content tree
function DataLoader() {
  useInitialize();
  return null;
}

// Memoized so App.tsx re-renders (from store subscriptions) don't
// cascade into the navigator tree. Only re-renders when isConnected changes.
const ContentTree = React.memo(({ isConnected }: { isConnected: boolean | null }) => (
  <InitializationWrapper>
    <DataLoader />
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
      {isConnected === false ? <NoInternetScreen /> : <RootNavigator />}
    </View>
  </InitializationWrapper>
));

function App(): React.JSX.Element {
  const t = useT();
  const isConnected = useNetworkMonitor();
  const toastConfig = getToastConfig(t);

  useAppLifecycle();
  useLocaleSetup();
  useSdkInit();

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <BottomSheetModalProvider>
            <Host>
              <ContentTree isConnected={isConnected} />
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
