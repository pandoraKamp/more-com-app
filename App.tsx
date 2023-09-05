import React from 'react';
import { SafeAreaView, StatusBar, useColorScheme } from 'react-native';
import MainNavigator from './src/navigation/MainNavigator';

function App(): JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor="white" />
      <MainNavigator />
    </SafeAreaView>
  );
}

export default App;
