import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, AppStateStatus, Linking, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import CookieManager from '@react-native-cookies/cookies';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore, useOrdersStore, useUserStore } from '@store';

import EventDetailsHeader from '../Home/components/EventDetailsHeader';
import LoaderOverlay from '@components/LoaderOverlay';

import { Theme } from '@theme';
import {
  setupCookies,
  generateCookieInjectionScript,
  handleExternalLink,
  handleFileDownload,
  handleContentProcessDidTerminate,
  shouldSkipNavigationUpdate,
} from '../Home/helpers';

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

const OrderDetailsScreen = ({ navigation }) => {
  const webViewRef = useRef<WebView>(null);
  const { top, bottom } = useSafeAreaInsets();
  const { authCookie, tokens } = useAuthStore();
  const { selectedOrderUrl } = useOrdersStore();
  const [currentUrl, setCurrentUrl] = useState<string>(selectedOrderUrl);
  const [canGoBack, setCanGoBack] = useState(false);
  const [cookiesReady, setCookiesReady] = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [showLoader, setShowLoader] = useState(true);
  const [webViewKey, setWebViewKey] = useState(0);
  const previousAuthCookie = useRef<string | undefined>(authCookie);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);
  const scrollY = useRef(0);
  const buttonTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === 'active') {
      // Reset WebView loading state when returning to app
      setWebViewLoading(false);
    }
  };

  const subscription = AppState.addEventListener('change', handleAppStateChange);

  return () => {
    subscription.remove();
  };
}, []);

  // Update cookies whenever auth state changes
  const setupCookiesWithCache = async (clearAllFirst = false) => {
    try {
      if (clearAllFirst) {
        webViewRef.current?.clearCache(true);
      }
      await setupCookies(authCookie, tokens?.accessToken, clearAllFirst);
      setCookiesReady(true);
    } catch (error) {
      setCookiesReady(true);
    }
  };

  useEffect(() => {
    // Always clear and setup cookies on initial mount
    // This ensures that if user logged out elsewhere, cookies are refreshed
    setCookiesReady(false);

    // Always clear all cookies on mount to ensure no stale auth data
    CookieManager.clearAll(true).then(() => {
      // Increment WebView key to force fresh instance
      if (Platform.OS === 'ios') {
        setWebViewKey((prevKey) => prevKey + 1);
      }
      setupCookiesWithCache(true);
    });
  }, []);

  // Manage loader visibility
  useEffect(() => {
    const shouldShowLoader = !cookiesReady || webViewLoading;

    if (shouldShowLoader) {
      setShowLoader(true);
    } else {
      setShowLoader(false);
    }
  }, [cookiesReady, webViewLoading]);

  useEffect(() => {
    // Detect logout: user had auth cookie before, but doesn't have it now
    const wasLoggedIn = previousAuthCookie.current;
    const isLoggedIn = authCookie;
    const userLoggedOut = wasLoggedIn && !isLoggedIn;

    if (userLoggedOut) {
      // User just logged out - aggressively clear everything
      setCookiesReady(false);

      // Clear cookies and cache
      CookieManager.clearAll(true).then(() => {
        webViewRef.current?.clearCache(true);
        // Force WebView to remount by changing its key
        // This is critical on iOS where cookies can persist in the WebView data store
        setWebViewKey((prevKey) => {
          const newKey = prevKey + 1;
          return newKey;
        });
        setupCookiesWithCache(true);
      });
    } else if (cookiesReady) {
      // Normal auth change (login or token refresh)
      if (!authCookie && !tokens?.accessToken) {
        // No auth at all - clear cookies
        setCookiesReady(false);
        setupCookiesWithCache(true);
      } else {
        // User logged in or token refreshed - update cookies and reload WebView
        const userJustLoggedIn = !wasLoggedIn && isLoggedIn;
        if (userJustLoggedIn && Platform.OS === 'ios') {
          // On iOS, increment WebView key to apply new cookies via injection
          setWebViewKey((prevKey) => prevKey + 1);
        }

        setupCookiesWithCache(false);
      }
    }

    // Update the ref to track current auth state
    previousAuthCookie.current = authCookie;
  }, [authCookie, tokens?.accessToken]);

  const ticketsUrl = useMemo(() => {
    return `https://moreapp.more.com/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    console.log('onOpenExternalLink', loadRequest.url);

    const result = handleExternalLink(loadRequest, {
      ticketsUrl,
      authCookie,
      allowReservationNavigation: false,
      webViewRef,
      onNavigateToTickets: () => navigation.goBack(),
    });

    if (result) {
      // Allow internal more.com links to load in WebView
      if (loadRequest.url.includes('more.com')) {
        return true;
      }
      // Open all other links externally
      Linking.openURL(loadRequest.url);
      return false;
    }

    // Already handled by handleExternalLink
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
  const handleScroll = (event: any) => {
    const currentScrollY = Number(event.nativeEvent.data);
    if (isNaN(currentScrollY)) return;

    // Set translateY to opposite of scroll position (no animation)
    buttonTranslateY.setValue(-currentScrollY);
    scrollY.current = currentScrollY;
  };

  const backgroundColor = currentUrl.includes('order-details') ? '#F5F5F5' : Theme.colors.white;

  const topOffset = currentUrl.includes('order-details') ? -16 : currentUrl.includes('reservation') ? -8 : 0;

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: Platform.OS === 'android' ? 16 : bottom }]}>
      <EventDetailsHeader
        currentUrl={currentUrl}
        backgroundColor={backgroundColor}
        buttonTranslateY={buttonTranslateY}
        onBackPress={onHeaderBackButtonPress}
      />
      {cookiesReady && (
        <WebView
          key={webViewKey}
          bounces={false}
          ref={webViewRef}
          source={{
            uri: currentUrl,
          }}
          containerStyle={[styles.webview, { top: topOffset, backgroundColor: backgroundColor }]}
          scalesPageToFit
          allowsBackForwardNavigationGestures
          allowFileAccess
          javaScriptEnabled
          sharedCookiesEnabled={Platform.OS === 'android'}
          thirdPartyCookiesEnabled={true}
          setSupportMultipleWindows={false}
          onMessage={handleScroll}
          injectedJavaScript={SCROLL_TRACKING_SCRIPT}
          injectedJavaScriptBeforeContentLoaded={generateCookieInjectionScript(authCookie, tokens?.accessToken)}
          onLoadStart={() => setWebViewLoading(true)}
          onLoadEnd={() => setWebViewLoading(false)}
          onFileDownload={handleFileDownload}
          onShouldStartLoadWithRequest={onOpenExternalLink}
          onContentProcessDidTerminate={() => handleContentProcessDidTerminate(webViewRef)}
          onNavigationStateChange={(e) => {
            // Skip navigation updates for certain URLs
            if (shouldSkipNavigationUpdate(e.url)) {
              return;
            }

            setCurrentUrl(e.url);
            setCanGoBack(e.canGoBack);
          }}
        />
      )}
      <LoaderOverlay visible={showLoader} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1 },
});

export default OrderDetailsScreen;
