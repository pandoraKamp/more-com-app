import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

import { getUserLocale } from '@utils/localizationUtils';
import { useUserStore } from '@store';

import Header from '../Header';

const HelpCenterScreen = () => {
  const { selectedLanguage } = useUserStore();
  const { top } = useSafeAreaInsets();
  const userLocale = getUserLocale(selectedLanguage);

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
    return () => Intercom.setLauncherVisibility(Visibility.VISIBLE);
  });

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <View style={{ paddingHorizontal: 16 }}>
        <Header canGoBack />
      </View>
      <WebView source={{ uri: `https://help.more.com/${userLocale}/` }} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default HelpCenterScreen;
