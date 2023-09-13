import React from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import MainNavigator from './src/navigation/MainNavigator';
import { Theme } from './src/theme';
import MemoryCache from './src/utils/MemoryCache';

tx.init({
  token: Config.TX_TOKEN,
  cache: new MemoryCache(),
});

function App(): JSX.Element {
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: Theme.colors.grey[200] }}>
        <StatusBar barStyle="dark-content" backgroundColor={Theme.colors.grey[200]} />
        <MainNavigator />
      </View>
    </SafeAreaProvider>
  );
}

export default App;
