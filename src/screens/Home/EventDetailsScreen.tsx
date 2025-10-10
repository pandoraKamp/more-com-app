import { WebView } from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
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
  const [canGoBack, setCanGoBack] = useState(false);
  const [cookiesReady, setCookiesReady] = useState(false);
  const [allowReservationNavigation, setAllowReservationNavigation] = useState(false);

  const ticketsUrl = useMemo(() => {
    return `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', onHeaderBackButtonPress);
      return () => {
        sub.remove();
      };
    }
  }, []);

  // Update cookies whenever auth state changes
  const setupCookies = async () => {
    try {
      // Get all cookies for the domain to see what we're dealing with
      await CookieManager.clearAll(true);
      webViewRef.current?.clearCache(true);
      CookieManager.set(
        'https://moreapp.more.com',
        {
          name: 'AcceptedCookies',
          value: '1',
          httpOnly: false,
          secure: false,
          domain: '.more.com',
          path: '/',
          version: '1',
        },
        true,
      );
      // Only set new cookies if we have valid auth data
      await CookieManager.set(
        'https://moreapp.more.com',
        {
          name: '.Auth.Cookie',
          value: authCookie,
          secure: true,
          domain: '.more.com',
          path: '/',
          version: '1',
        },
        true,
      );

      await CookieManager.set(
        'https://moreapp.more.com',
        {
          name: '.Auth.Token',
          value: tokens.accessToken,
          secure: true,
          domain: '.more.com',
          path: '/',
          version: '1',
        },
        true,
      );
    } finally {
      setCookiesReady(true);
    }
  };

  useEffect(() => {
    setupCookies();
  }, [authCookie, tokens?.accessToken]);

  // Reset allowReservationNavigation when authCookie changes (user logs in)
  useEffect(() => {
    if (authCookie) {
      setAllowReservationNavigation(false);
    }
  }, [authCookie]);

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    // Handle phone calls and emails
    if (loadRequest.url.startsWith('tel:') || loadRequest.url.startsWith('mailto:')) {
      Linking.openURL(loadRequest.url);
      return false;
    }

    if (loadRequest.url === ticketsUrl) {
      // In case the user is redirected to the more app events page
      navigation.goBack();
      return false;
    }

    if (loadRequest.url.includes('reservation') && !authCookie && !allowReservationNavigation) {
      // In case the user isn't logged in present the login prompt
      Alert.alert('Please login', 'Please login to continue', [
        {
          text: 'Continue as guest',
          onPress: () => {
            // Allow navigation and navigate to the reservation page
            setAllowReservationNavigation(true);
            setTimeout(() => {
              webViewRef.current?.injectJavaScript(`window.location.href = "${loadRequest.url}";`);
            }, 100);
          },
        },
        {
          text: 'Login',
          onPress: () => {
            const reservationUrl = loadRequest.url;
            login().then(() => {
              // After successful login, wait for cookies to be set then navigate
              // The setupCookies effect will trigger and set cookiesReady
              setTimeout(() => {
                webViewRef.current?.injectJavaScript(`window.location.href = "${reservationUrl}";`);
              }, 500);
            });
          },
        },
      ]);
      return false; // Prevent automatic navigation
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
      currentUrl.includes('queue.more.com') ||
      currentUrl === 'https://travel.more.com/aktoploika'
    ) {
      navigation.goBack();
      return true;
    }

    if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
      return true;
    }

    // If webview can't go back, navigate back in the app
    navigation.goBack();
    return true;
  };

  const onContentProcessDidTerminate = () => webViewRef.current?.reload();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: Platform.OS === 'android' ? 16 : insets.bottom,
          backgroundColor: currentUrl.includes('order-details') ? Theme.colors.grey[300] : Theme.colors.white,
        },
      ]}
    >
      <View style={styles.header}>
        <IconButton
          name="chevron-left"
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={onHeaderBackButtonPress}
        />
      </View>
      {cookiesReady ? (
        <WebView
          bounces={false}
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
            console.log(e.url);
            if (e.url.includes('GetAppleWalletPass')) {
              return;
            }
            if (e.url === ticketsUrl) {
              setCurrentUrl(url);
              return;
            }
            setCurrentUrl(e.url);
            setCanGoBack(e.canGoBack);
          }}
        />
      ) : (
        <ActivityIndicator style={{ flex: 1 }} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 28, paddingBottom: 16, paddingHorizontal: 16 },
});
export default EventDetailsScreen;
