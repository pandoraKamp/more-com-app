import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { getUserLocale } from '@utils/localizationUtils';

const HelpCenterScreen = () => {
  const userLocale = getUserLocale();

  console.log({userLocale})
  return (
    <SafeAreaView style={styles.container}>
      <WebView source={{ uri: `https://help.more.com/${userLocale?.languageCode}/` }} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default HelpCenterScreen;
