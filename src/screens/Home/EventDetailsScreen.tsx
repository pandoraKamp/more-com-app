import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';

import { useAuthStore, useUserStore } from '@store';
import { useFavourites } from '../../hooks/useFavourites';

import { IconButton } from '@components/buttons';
import LoginPrompt from '@screens/Search/LoginPrompt';
import LoaderOverlay from '@components/LoaderOverlay';

import { Theme } from '@theme';
import {
  setupCookies,
  clearAuthCookies,
  generateCookieInjectionScript,
  handleExternalLink,
  handleFileDownload,
  handleContentProcessDidTerminate,
  shouldSkipNavigationUpdate,
  navigateToUrl,
} from './helpers';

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

const EventDetailsScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: url } = useUserStore();
  const { login, tokens, authCookie } = useAuthStore();
  const webViewRef = useRef<WebView>(null);
  const loginRef = useRef<ActionSheetRef>(null);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);
  const [currentUrl, setCurrentUrl] = useState<string>(url);
  const [canGoBack, setCanGoBack] = useState(false);
  const [cookiesReady, setCookiesReady] = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [showLoader, setShowLoader] = useState(true);
  const [allowReservationNavigation, setAllowReservationNavigation] = useState(false);
  const [reservationUrl, setReservationUrl] = useState<string | null>(null);
  const [blockChallengeNavigation, setBlockChallengeNavigation] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0);
  const previousAuthCookie = useRef<string | undefined>(authCookie);
  const { fetchFavourites } = useFavourites({ autoLoad: false });
  const scrollY = useRef(0);
  const buttonTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', fetchFavourites);
    return unsubscribe;
  }, [navigation]);

  // Manage loader visibility 
  useEffect(() => {
    const shouldShowLoader = !cookiesReady || webViewLoading;

    if (shouldShowLoader) {
      setShowLoader(true);
    } else {
      setShowLoader(false);
    }
  }, [cookiesReady, webViewLoading]);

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

  // Reset allowReservationNavigation when authCookie changes (user logs in)
  useEffect(() => {
    if (authCookie) {
      setAllowReservationNavigation(false);
    }
  }, [authCookie]);

  // Reset button position when URL changes
  useEffect(() => {
    buttonTranslateY.setValue(0);
    scrollY.current = 0;
  }, [currentUrl]);

  const handlePressLogin = () => {
    loginRef.current?.hide();

    // Wait for ActionSheet to fully dismiss before starting OAuth
    // This is critical on iOS - OAuth browser can't open while ActionSheet is dismissing
    setTimeout(() => {
      login().then(() => {
        // After successful login, wait for cookies to be set then navigate
        // The setupCookies effect will trigger and set cookiesReady
        if (reservationUrl) {
          navigateToUrl(webViewRef, reservationUrl, 500);
        }
      });
    }, 500);
  };

  const handleGuestPress = async () => {
    // Allow navigation and navigate to the reservation page
    loginRef.current?.hide();
    setAllowReservationNavigation(true);

    // Explicitly clear auth cookies before navigating as guest
    // This is critical for iOS emulators where cookies can persist
    await clearAuthCookies();
    webViewRef.current?.clearCache(true);

    // Wait for cookies to be cleared before navigating
    if (reservationUrl) {
      navigateToUrl(webViewRef, reservationUrl, 300);
    }
  };

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    return handleExternalLink(loadRequest, {
      ticketsUrl,
      authCookie,
      allowReservationNavigation,
      webViewRef,
      onNavigateToTickets: () => navigation.goBack(),
      onReservationWithoutAuth: (url) => {
        setReservationUrl(url);
        loginRef.current?.show();
      },
    });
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

  const handleScroll = (event: any) => {
    const currentScrollY = Number(event.nativeEvent.data);
    if (isNaN(currentScrollY)) return;

    // Set translateY to opposite of scroll position (no animation)
    buttonTranslateY.setValue(-currentScrollY);
    scrollY.current = currentScrollY;
  };

  const backgroundColor = currentUrl.includes('order-details')
    ? Theme.colors.grey[300]
    : Theme.colors.white;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: Platform.OS === 'android' ? 16 : insets.bottom,
          backgroundColor,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.backButton,
          {
            top: insets.top + 18,
            transform: [{ translateY: buttonTranslateY }],
          },
        ]}
      >
        <IconButton
          name="chevron-left"
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={onHeaderBackButtonPress}
        />
      </Animated.View>
      <View
        style={[
          styles.safeAreaCover,
          {
            height: insets.top,
            backgroundColor,
          },
        ]}
      />
      {cookiesReady && (
        <WebView
          key={webViewKey}
          bounces={false}
          ref={webViewRef}
          source={{
            uri: url ? url : currentUrl,
          }}
          originWhitelist={['*']}
          javaScriptEnabled={true}
          allowFileAccess={true}
          onMessage={handleScroll}
          sharedCookiesEnabled={Platform.OS === 'android'}
          thirdPartyCookiesEnabled={true}
          allowsBackForwardNavigationGestures={true}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          injectedJavaScriptBeforeContentLoaded={generateCookieInjectionScript(authCookie, tokens?.accessToken)}
          onLoadStart={() => setWebViewLoading(true)}
          onLoadEnd={() => setWebViewLoading(false)}
          onShouldStartLoadWithRequest={onOpenExternalLink}
          onFileDownload={handleFileDownload}
          onContentProcessDidTerminate={() => handleContentProcessDidTerminate(webViewRef)}
          injectedJavaScript={SCROLL_TRACKING_SCRIPT}
          onNavigationStateChange={(e) => {
            console.log(e.url);

            // Skip navigation updates for certain URLs
            if (shouldSkipNavigationUpdate(e.url)) {
              return;
            }

            if (e.url === ticketsUrl) {
              setCurrentUrl(url);
              return;
            }

            // If Challenge page is loading, stop it and trigger login
            if (e.url.includes('Challenge') && !authCookie) {
              webViewRef.current?.stopLoading();
              if (!blockChallengeNavigation) {
                // Trigger login flow
                setBlockChallengeNavigation(true);
                login()
                  .then(() => {
                    setupCookiesWithCache(false).then(() => {
                      setTimeout(() => {
                        setBlockChallengeNavigation(false);
                        // Use platform-specific navigation after login
                        webViewRef.current?.reload();
                      }, 800);
                    });
                  })
                  .catch(() => {
                    setBlockChallengeNavigation(false);
                  });
              }
              return;
            }

            // Reset allowReservationNavigation when navigating away from reservation page
            if (!e.url.includes('reservation') && allowReservationNavigation) {
              setAllowReservationNavigation(false);
            }

            setCurrentUrl(e.url);
            setCanGoBack(e.canGoBack);
          }}
        />
      )}
      <LoaderOverlay visible={showLoader} />
      <LoginPrompt
        ref={loginRef}
        onPrimaryPress={handlePressLogin}
        onSecondaryPress={handleGuestPress}
        onDismiss={() => {}}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 28, paddingBottom: 16, paddingHorizontal: 16 },
  backButton: {
    left: 16,
    position: 'absolute',
    zIndex: 1,
    height: 32,
    width: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  safeAreaCover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
  },
});
export default EventDetailsScreen;
