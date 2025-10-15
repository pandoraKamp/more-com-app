import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import WebView from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { useAuthStore, useOrdersStore, useUserStore } from '@store';

import OrderDetailsHeader from './OrderDetailsHeader';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const OrderDetailsScreen = ({ navigation }) => {
  const webViewRef = useRef<WebView>(null);
  const { top, bottom } = useSafeAreaInsets();
  const { login, authCookie } = useAuthStore();
  const { selectedOrderUrl } = useOrdersStore();
  const [currentUrl, setCurrentUrl] = useState<string>(selectedOrderUrl);
  const [canGoBack, setCanGoBack] = useState(false);
  const { selectedLanguage, selectedCountry, hasAcceptedCookies } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);

  useEffect(() => {
    const setCookies = async () => {
      await CookieManager.set(
        'https://moreapp.more.com',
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

      if (!authCookie) {
        // Clear auth cookie if we don't have a valid one
        await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Cookie', true);
        return;
      }

      // Clear and set fresh auth cookie
      await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Cookie', true);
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
    };

    setCookies();
  }, [authCookie, hasAcceptedCookies]);

  const ticketsUrl = useMemo(() => {
    return `https://moreapp.more.com/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    console.log('onOpenExternalLink', loadRequest.url);

    // Handle phone calls and emails
    if (loadRequest.url.startsWith('tel:') || loadRequest.url.startsWith('mailto:')) {
      Linking.openURL(loadRequest.url);
      return false;
    }

    if (loadRequest.url === ticketsUrl) {
      navigation.goBack();
      return false;
    }

    if (
      loadRequest.url.includes('receipt.aspx') ||
      loadRequest.url.includes('invoiceDownload.ashx')
    ) {
      // If the link fails to load we reload the WebView to avoid endless loading in the WebView
      Linking.openURL(loadRequest.url).catch(() => webViewRef.current?.reload());
      return false;
    }

    // Allow all more.com domain links to load within the WebView
    // This ensures event pages and other internal pages stay in the app
    if (loadRequest.url.includes('more.com')) {
      return true;
    }

    // For external links, open in external browser
    Linking.openURL(loadRequest.url);
    return false;
  };

  const onHeaderBackButtonPress = () => {
    if (currentUrl.includes('order-history') || currentUrl.includes('order-details')) {
      navigation.navigate('Orders');
    } else if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    } else {
      // If webview can't go back, navigate back in the app
      navigation.goBack();
    }
  };

  const onFileDownload = (event: FileDownloadEvent) => {
    const { downloadUrl } = event.nativeEvent;
    Linking.openURL(downloadUrl);
  };

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
      <OrderDetailsHeader onPress={onHeaderBackButtonPress} />
      <WebView
        bounces={false}
        ref={webViewRef}
        source={{
          uri: currentUrl,
        }}
        scalesPageToFit
        allowsBackForwardNavigationGestures
        allowFileAccess
        javaScriptEnabled
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        setSupportMultipleWindows={false}
        onFileDownload={onFileDownload}
        onShouldStartLoadWithRequest={onOpenExternalLink}
        onNavigationStateChange={(e) => {
          if (e.url.includes('GetAppleWalletPass')) {
            return;
          }
          if (e.url.includes('pay.google.com')) {
            return;
          }
          if (e.url.includes('pdf')) {
            return;
          }
          setCurrentUrl(e.url);
          setCanGoBack(e.canGoBack);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default OrderDetailsScreen;
