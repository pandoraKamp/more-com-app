import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { CommonActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCrashlytics, recordError } from '@react-native-firebase/crashlytics';

import { useAuthStore, useReservationStore } from '@store';

import { generateCookieInjectionScript } from '@screens/Home/helpers';
import { isExternalAppUrl, openExternalAppUrl } from '../../helpers/externalAppLinks';
import LoaderOverlay from '@components/LoaderOverlay';
import SmartCheckoutHeader from './SmartCheckoutHeader';

export type SmartCheckoutScreenParams = {
  checkoutUrl: string;
};

const SCROLL_TRACKING_SCRIPT = `
  (function() {
    let lastScrollY = window.pageYOffset || document.documentElement.scrollTop;
    window.addEventListener('scroll', function() {
      const currentScrollY = window.pageYOffset || document.documentElement.scrollTop;
      window.ReactNativeWebView.postMessage(currentScrollY.toString());
      lastScrollY = currentScrollY;
    }, { passive: true });
  })();
  true;
`;

// Matches order-history?g=<uuid> and /order-details/<uuid>
const extractOrderContentId = (url: string): string | null => {
  if (url.includes('order-history') && url.includes('?g=')) {
    const m = url.match(/[?&]g=([a-f0-9-]+)/i);
    return m ? m[1] : null;
  }
  if (url.includes('/order-details')) {
    const m = url.match(/order-details\/([a-f0-9-]+)/i);
    return m ? m[1] : null;
  }
  return null;
};

const navigateToOrderDetails = (navigation: any, contentId: string) => {
  navigation.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [
        {
          name: 'App',
          state: {
            index: 3,
            routes: [
              { name: 'HomeStack' },
              { name: 'FavouritesStack' },
              { name: 'SearchStack' },
              {
                name: 'OrdersStack',
                state: {
                  routes: [
                    { name: 'Orders' },
                    { name: 'OrderDetailsScreen', params: { contentId, isFromCheckout: true } },
                  ],
                  index: 1,
                },
              },
              { name: 'ProfileStack' },
            ],
          },
        },
      ],
    }),
  );
};

const SmartCheckoutScreen = ({ navigation, route }: any) => {
  const { checkoutUrl } = route.params as SmartCheckoutScreenParams;
  const paymentUrl = useReservationStore((s) => s.paymentUrl);
  const insets = useSafeAreaInsets();
  const { authCookie, tokens } = useAuthStore();
  const webViewRef = useRef<WebView>(null);
  const lastInterceptedOrderId = useRef<string | null>(null);
  const [webViewLoading, setWebViewLoading] = useState(true);
  const buttonTranslateY = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(0);

  useEffect(() => {
    buttonTranslateY.setValue(0);
    scrollY.current = 0;
  }, [checkoutUrl]);

  useEffect(() => {
  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    navigation.goBack();
    return true; // consume the event — prevents ReservationHeader's handler from firing
  });
  return () => subscription.remove();
}, [navigation]);

  // Primary intercept — fires for most navigations including cross-origin redirects
  const onShouldStartLoadWithRequest = (request: any): boolean => {
    const { url: loadUrl } = request;

    // Wallet / bank-app redirects (e.g. samsungpay://, intent://) can't be loaded by the WebView
    if (isExternalAppUrl(loadUrl)) {
      openExternalAppUrl(loadUrl);
      return false;
    }

    const contentId = extractOrderContentId(loadUrl);

    if (contentId && lastInterceptedOrderId.current !== contentId) {
      if (!__DEV__) {
        recordError(getCrashlytics(), new Error('smart_checkout_order_intercept_primary'), `contentId=${contentId}`);
      }
      lastInterceptedOrderId.current = contentId;
      navigateToOrderDetails(navigation, contentId);
      return false;
    }

    return true;
  };

  // Safety net — catches client-side URL changes posted via postMessage; also handles scroll position updates
  const onMessage = (event: any) => {
    const data = event.nativeEvent.data;

    try {
      const parsed = JSON.parse(data);
      if (parsed?.type === 'urlChange') {
        const changedUrl: string = parsed.url;
        const contentId = extractOrderContentId(changedUrl);

        if (contentId && lastInterceptedOrderId.current !== contentId) {
          if (!__DEV__) {
            recordError(
              getCrashlytics(),
              new Error('smart_checkout_order_intercept_postmessage'),
              `contentId=${contentId}`,
            );
          }
          lastInterceptedOrderId.current = contentId;
          navigateToOrderDetails(navigation, contentId);
        }
        return;
      }
    } catch (_) {
      // Not a JSON message — fall through to scroll handling
    }

    const currentScrollY = Number(data);
    if (isNaN(currentScrollY)) return;

    buttonTranslateY.setValue(-currentScrollY);
    scrollY.current = currentScrollY;
  };

  // Safety net — catches navigations that bypass onShouldStartLoadWithRequest on iOS release builds
  const onNavigationStateChange = (e: any) => {
    const contentId = extractOrderContentId(e.url);

    if (contentId && lastInterceptedOrderId.current !== contentId) {
      if (!__DEV__) {
        recordError(
          getCrashlytics(),
          new Error('smart_checkout_order_intercept_statechange'),
          `contentId=${contentId}`,
        );
      }
      lastInterceptedOrderId.current = contentId;
      webViewRef.current?.stopLoading();
      navigateToOrderDetails(navigation, contentId);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: Platform.OS === 'android' ? 16 : insets.bottom,
        },
      ]}
    >
      <SmartCheckoutHeader onBackPress={() => navigation.goBack()} buttonTranslateY={buttonTranslateY} />
      <WebView
        ref={webViewRef}
        source={{ uri: checkoutUrl || paymentUrl }}
        originWhitelist={['*']}
        javaScriptEnabled={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        bounces={false}
        decelerationRate={Platform.OS === 'ios' ? 'fast' : 0.99}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        // Disable back/forward gestures — user should not leave the payment page accidentally
        allowsBackForwardNavigationGestures={false}
        injectedJavaScriptBeforeContentLoaded={generateCookieInjectionScript(authCookie, tokens?.accessToken)}
        onLoadStart={() => setWebViewLoading(true)}
        onLoadEnd={() => setWebViewLoading(false)}
        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        onMessage={onMessage}
        onNavigationStateChange={onNavigationStateChange}
        injectedJavaScript={SCROLL_TRACKING_SCRIPT}
      />
      <LoaderOverlay visible={webViewLoading} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default SmartCheckoutScreen;
