import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { getUserLocale } from '@utils/localizationUtils';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

const HelpCenterScreen = () => {
  const userLocale = getUserLocale();

  useFocusEffect(() => {
   Intercom.setLauncherVisibility(Visibility.GONE);
   return () => Intercom.setLauncherVisibility(Visibility.VISIBLE);
  });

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
