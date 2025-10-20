import { WebView } from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { FileDownloadEvent, ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';

import { useAuthStore, useUserStore } from '@store';
import { useFavourites } from '../../hooks/useFavourites';

import { IconButton } from '@components/buttons';
import LoginPrompt from '@screens/Search/LoginPrompt';

import { Theme } from '@theme';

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
  const [allowReservationNavigation, setAllowReservationNavigation] = useState(false);
  const [reservationUrl, setReservationUrl] = useState(null);
  const [blockChallengeNavigation, setBlockChallengeNavigation] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0);
  const previousAuthCookie = useRef<string | undefined>(authCookie);
  const { fetchFavourites } = useFavourites({ autoLoad: false });

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', fetchFavourites);
    return unsubscribe;
  }, [navigation]);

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
  const setupCookies = async (clearAllFirst = false) => {
    try {
      // Only clear all cookies on initial setup, not on every auth change
      if (clearAllFirst) {
        webViewRef.current?.clearCache(true);
        await CookieManager.clearAll(true);
      }

      // Always set the AcceptedCookies cookie
      await CookieManager.set(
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

      if (!authCookie || !tokens?.accessToken) {
        // Explicitly clear auth cookies if we don't have valid auth data
        // This is especially important for iOS emulators
        // Note: clearByName is not supported on Android, so we skip it on that platform
        if (Platform.OS === 'ios') {
          await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Cookie', true);
          await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Token', true);
        }

        // On Android, flush to ensure cookies are synced
        if (Platform.OS === 'android') {
          await CookieManager.flush();
        }

        setCookiesReady(true);
        return;
      }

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

      // On Android, flush cookies to ensure they're written to disk
      if (Platform.OS === 'android') {
        await CookieManager.flush();
      }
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
      setupCookies(true);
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
        setupCookies(true);
      });
    } else if (cookiesReady) {
      // Normal auth change (login or token refresh)
      if (!authCookie && !tokens?.accessToken) {
        // No auth at all - clear cookies
        setCookiesReady(false);
        setupCookies(true);
      } else {
        // User logged in or token refreshed - update cookies and reload WebView
        const userJustLoggedIn = !wasLoggedIn && isLoggedIn;
        if (userJustLoggedIn && Platform.OS === 'ios') {
          // On iOS, increment WebView key to apply new cookies via injection
          setWebViewKey((prevKey) => prevKey + 1);
        }

        setupCookies(false);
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

  const handlePressLogin = () => {
    loginRef.current?.hide();

    // Wait for ActionSheet to fully dismiss before starting OAuth
    // This is critical on iOS - OAuth browser can't open while ActionSheet is dismissing
    setTimeout(() => {
      login().then(() => {
        // After successful login, wait for cookies to be set then navigate
        // The setupCookies effect will trigger and set cookiesReady
        setTimeout(() => {
          webViewRef.current?.injectJavaScript(`window.location.href = "${reservationUrl}";`);
        }, 500);
      });
    }, 500);
  };

  const handleGuestPress = async () => {
    // Allow navigation and navigate to the reservation page
    loginRef.current?.hide();
    setAllowReservationNavigation(true);

    // Explicitly clear auth cookies before navigating as guest
    // This is critical for iOS emulators where cookies can persist
    // Note: clearByName is not supported on Android, so we skip it on that platform
    try {
      if (Platform.OS === 'ios') {
        await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Cookie', true);
        await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Token', true);
      }
      webViewRef.current?.clearCache(true);
    } catch (error) {
      console.error('Error clearing cookies:', error);
    }

    // Wait for cookies to be cleared before navigating
    setTimeout(() => {
      webViewRef.current?.injectJavaScript(`window.location.href = "${reservationUrl}";`);
    }, 300);
  };

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    // Handle phone calls and emails
    if (loadRequest.url.startsWith('tel:') || loadRequest.url.startsWith('mailto:')) {
      Linking.openURL(loadRequest.url);
      return false;
    }

    // Handle app deep links (social media, messaging apps, etc.)
    if (
      loadRequest.url.startsWith('fb://') ||
      loadRequest.url.startsWith('fb-messenger://') ||
      loadRequest.url.startsWith('whatsapp://') ||
      loadRequest.url.startsWith('viber://') ||
      loadRequest.url.startsWith('messenger://') ||
      loadRequest.url.startsWith('instagram://') ||
      loadRequest.url.startsWith('twitter://') ||
      loadRequest.url.startsWith('tg://') || // Telegram
      loadRequest.url.startsWith('intent://') ||// Android intents
      loadRequest.url.includes('facebook.com/Sharer') // Android intents
    ) {
      console.log('faceboook')
      Linking.openURL(loadRequest.url).catch((error) => {
        // If app is not installed, silently fail
        console.log('Could not open app:', loadRequest.url, error);
      });
      return false;
    }

    if (loadRequest.url === ticketsUrl) {
      // In case the user is redirected to the more app events page
      navigation.goBack();
      return false;
    }

    if (loadRequest.url.includes('reservation') && !authCookie && !allowReservationNavigation) {
      // In case the user isn't logged in present the login prompt
      setReservationUrl(loadRequest.url);
      loginRef.current?.show();
      return false; // Prevent automatic navigation
    }

    if (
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
          key={webViewKey}
          bounces={false}
          ref={webViewRef}
          source={{
            uri: url ? url : currentUrl,
          }}
          originWhitelist={['*']}
          javaScriptEnabled={true}
          allowFileAccess={true}
          sharedCookiesEnabled={Platform.OS === 'android'}
          thirdPartyCookiesEnabled={true}
          allowsBackForwardNavigationGestures={true}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          injectedJavaScriptBeforeContentLoaded={
            Platform.OS === 'ios'
              ? `
                // Set cookies via JavaScript for iOS since sharedCookiesEnabled is false
                (function() {
                  document.cookie = "AcceptedCookies=1; domain=.more.com; path=/";
                  ${
                    authCookie && tokens?.accessToken
                      ? `
                  document.cookie = ".Auth.Cookie=${authCookie}; domain=.more.com; path=/; secure=true";
                  document.cookie = ".Auth.Token=${tokens.accessToken}; domain=.more.com; path=/; secure=true";
                  `
                      : 'console.log("No auth cookies to set");'
                  }
                  console.log('Cookies set:', document.cookie);
                })();
                true;
              `
              : undefined
          }
          onShouldStartLoadWithRequest={onOpenExternalLink}
          onFileDownload={onFileDownload}
          onContentProcessDidTerminate={onContentProcessDidTerminate}
          onNavigationStateChange={(e) => {
            console.log(e.url);
            if (e.url.includes('GetAppleWalletPass')) {
              return;
            }
            if (e.url.includes('pay.google.com')) {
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
                    setupCookies(false).then(() => {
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
      ) : (
        <ActivityIndicator style={{ flex: 1 }} />
      )}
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
});
export default EventDetailsScreen;
