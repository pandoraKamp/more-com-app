import { WebView } from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import { useFocusEffect } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore, useUserStore } from '@store';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

const EventDetailsScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: url } = useUserStore();
  const { login, tokens, authCookie } = useAuthStore();
  const webViewRef = useRef<WebView>(null);
  const { selectedLanguage, selectedCountry, hasAcceptedCookies } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);
  const [currentUrl, setCurrentUrl] = useState<string>(url);
  const ticketsUrl = useMemo(() => {
    return `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', onHeaderBackButtonPress);
      return () => {
        sub.remove();
      };
    }
  }, []);

  useEffect(() => {
    // In case the user logins during the flow
    // CookieManager.set(
    //   currentUrl ?? 'http://www.more.com',
    //   {
    //     name: '.Auth.Cookie',
    //     value: authCookie,
    //     secure: true,
    //     domain: '.more.com',
    //     path: '/',
    //     version: '1',
    //   },
    //   true,
    // );
    CookieManager.set(
      currentUrl ?? 'http://www.more.com',
      {
        name: '.Auth.Token',
        value: tokens?.accessToken,
        httpOnly: false,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
  }, [tokens, authCookie]);

  useEffect(() => {
    CookieManager.set(
      currentUrl ?? 'http://www.more.com',
      {
        name: 'AcceptedCookies',
        value: hasAcceptedCookies ? '1' : '0',
        httpOnly: false,
        secure: false,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );
  }, []);

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
  });

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {

    if (loadRequest.url === ticketsUrl) {
      // In case the user is redirected to the more app events page
      navigation.goBack();
      return false;
    }

    if (loadRequest.url.includes('login.more.com')) {
      // In case the user wants to login, prevent login via browser
      login();
      return false;
    }

    if (loadRequest.url.includes('terms')) {
      // In case the user wants to proceed to native terms screen
      navigation.navigate('ProfileStack', {
        screen: 'Terms',
        params: { goBackDestination: 'EventDetails' },
      });
      return false;
    }

    if (
      loadRequest.url.includes('accounts.google.com') ||
      loadRequest.url.includes('receipt.aspx') ||
      loadRequest.url.includes('invoiceDownload.ashx')
    ) {
      // If the link fails to load we reload the WebView to avoid endless loading in the WebView
      Linking.openURL(loadRequest.url).catch(() => webViewRef.current?.reload());
      return false;
    }

    return true;
  };

  const onFileDownload = (event: FileDownloadEvent) => {
    const { downloadUrl } = event.nativeEvent;
    Linking.openURL(downloadUrl);
  };

  const onHeaderBackButtonPress = () => {
    if (
      currentUrl === url ||
      currentUrl.includes('order-details') ||
      currentUrl === 'https://travel.more.com/aktoploika'
    ) {
      navigation.goBack();
      return true;
    }

    if (webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }
    return false;
  };

  const onContentProcessDidTerminate = () => webViewRef.current?.reload();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <IconButton
          name="chevron-left"
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={onHeaderBackButtonPress}
        />
      </View>
      <WebView
        ref={webViewRef}
        source={{
          uri: url ? url : currentUrl,
        }}
        javaScriptEnabled={true}
        allowFileAccess={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        allowsBackForwardNavigationGestures={true}
        onShouldStartLoadWithRequest={onOpenExternalLink}
        onFileDownload={onFileDownload}
        onContentProcessDidTerminate={onContentProcessDidTerminate}
        setSupportMultipleWindows={false}
        onNavigationStateChange={(e) => {
          if (e.url.includes('GetAppleWalletPass')) {
            return;
          }
          setCurrentUrl(e.url);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  header: { paddingTop: 28, paddingBottom: 16, paddingHorizontal: 16 },
});
export default EventDetailsScreen;
