import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import { tx } from '@transifex/native';
import MainNavigator from './src/navigation/MainNavigator';
import { Theme } from './src/theme';
import MemoryCache from './src/utils/MemoryCache';
import { chooseLocale } from './src/utils/localizationUtils';

tx.init({
  token: Config.TX_TOKEN,
  cache: new MemoryCache(),
});

tx.getLocales().then(async (locales) => {
  await tx.setCurrentLocale(chooseLocale(locales));
});

function App(): JSX.Element {
  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={Theme.colors.grey[200]} />
        <MainNavigator />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[200],
  },
});

export default App;
