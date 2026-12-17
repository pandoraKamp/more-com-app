import { CommonActions } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, AppStateStatus, BackHandler, Platform, StyleSheet, View } from 'react-native';
import { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';
import { getCrashlytics, recordError } from '@react-native-firebase/crashlytics';
import { useT } from '@transifex/react';

import { isTokenExpired } from '../../../App';
import { setRefreshing, setRefreshPromise } from '@api/tokenRefreshManager';
import { logEvent } from '../../helpers/analyticsHelper';
import { logError, logBreadcrumb } from '../../helpers/breadcrumbs';

import { useAuthStore, useEventStore, useNotificationsStore, useReservationStore, useUserStore } from '@store';
import {
  clearAuthCookies,
  generateCookieInjectionScript,
  generateNotificationIdScript,
  handleContentProcessDidTerminate,
  handleExternalLink,
  handleFileDownload,
  navigateToUrl,
  openAppDeepLink,
  setupCookies,
  shouldSkipNavigationUpdate,
} from './helpers';
import { getFavourites } from '@api';
import { mapFavourites } from '../../mappings/getFavourites';
import { isReservationUrl, extractReservationId } from '../../helpers/reservationUrlUtils';

import LoaderOverlay from '@components/LoaderOverlay';
import EventDetailsHeader from './components/EventDetailsHeader';
import OlympiacosTermsModal from './components/OlympiacosTermsModal';
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { Theme } from '@theme';
import { RESERVATION_ROUTES, TAB_ROUTES, HOME_ROUTES, ORDERS_ROUTES, COMMON_ROUTES } from '../../constants/routes';

const SCROLL_TRACKING_SCRIPT = `
  (function() {
    let lastScrollY = window.pageYOffset || document.documentElement.scrollTop;
    window.addEventListener('scroll', function() {
      const currentScrollY = window.pageYOffset || document.documentElement.scrollTop;
      window.ReactNativeWebView.postMessage(currentScrollY.toString());
      lastScrollY = currentScrollY;
    }, { passive: true });

    // Hand own-app deep links (morecom://) to React Native instead of letting the WebView navigate.
    // On Android, onShouldStartLoadWithRequest only waits 250ms for JS before defaulting to "allow",
    // which makes the WebView try to load morecom:// and show net::ERR_UNKNOWN_URL_SCHEME.
    document.addEventListener('click', function(event) {
      var el = event.target;
      while (el && el.tagName !== 'A') { el = el.parentElement; }
      if (!el) { return; }
      var href = el.getAttribute('href') || '';
      if (href.toLowerCase().indexOf('morecom:') !== 0) { return; }
      event.preventDefault();
      event.stopPropagation();
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'appDeepLink', url: href }));
    }, true);
  })();
  true;
`;

const isOwnAppDeepLink = (url?: string) => !!url && url.toLowerCase().startsWith('morecom:');

const EventDetailsScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: url, setCurrentUrl: setStoreUrl } = useUserStore();
  const { login, tokens, refresh, authCookie } = useAuthStore();
  const webViewRef = useRef<WebView>(null);
  const notificationId = useNotificationsStore((state) => state.notificationId);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const selectedCode = useMemo(() => selectedLanguage.code, [selectedLanguage]);
  const { setFavourites } = useEventStore();

  // Helper function to check if URL is order-related (order-details or order-history)
  const isOrderUrl = (urlToCheck: string | undefined) =>
    urlToCheck?.includes('order-details') || urlToCheck?.includes('order-history');

  // Get event ID from route params (from deep link)
  const urlFromRoute = useMemo(() => {
    if (!route?.params) return undefined;

    const { category, eventGroupId, artist, venue } = route.params;

    // Handle artist deep links
    if (artist) {
      return { type: 'artist', slug: artist };
    }

    // Handle venue deep links
    if (venue) {
      return { type: 'venue', slug: venue };
    }

    // Handle ticket/event deep links. An empty eventGroupId is the category's own page (feel-it-all landing)
    if (!category || eventGroupId == null) return undefined;

    let eventId: string;

    if (Array.isArray(eventGroupId)) {
      // Android: array of path segments
      eventId = eventGroupId.join('/');
    } else if (typeof eventGroupId === 'string') {
      // iOS: sometimes already a joined string
      eventId = eventGroupId;
    } else {
      return undefined;
    }

    return { type: 'event', path: `${category}/${eventId}` };
  }, [route?.params?.category, route?.params?.eventGroupId, route?.params?.artist, route?.params?.venue]);

  // Track the last route params we processed to detect new deep links
  const lastProcessedRouteParams = useRef<string | undefined>(undefined);

  // Construct URL from event ID or use store URL
  const initialUrl = useMemo(() => {
    // If we have route params (deep link), construct the URL from them
    if (urlFromRoute) {
      const locale = `${selectedCountry.toLowerCase()}-${selectedCode}`;
      let routeUrl: string;
      let routeKey: string;

      if (urlFromRoute.type === 'artist') {
        routeUrl = `${Config.MINI_SITE_URL}/${locale}/artists/${urlFromRoute.slug}/`;
        routeKey = `artist:${urlFromRoute.slug}`;
      } else if (urlFromRoute.type === 'venue') {
        routeUrl = `${Config.MINI_SITE_URL}/${locale}/venues/${urlFromRoute.slug}/`;
        routeKey = `venue:${urlFromRoute.slug}`;
      } else {
        // type === 'event'
        routeUrl = isOrderUrl(urlFromRoute.path)
          ? `${Config.MINI_SITE_URL}/${urlFromRoute.path}`
          : `${Config.MINI_SITE_URL}/${locale}/tickets/${urlFromRoute.path}`;
        routeKey = `event:${urlFromRoute.path}`;
      }

      // Check if this is a NEW deep link (route params changed)
      const isNewDeepLink = lastProcessedRouteParams.current !== routeKey;

      if (isNewDeepLink) {
        // New deep link - use it and update the tracker
        lastProcessedRouteParams.current = routeKey;
        return routeUrl;
      }

      // Same route params - this is the same event we already processed
      // In this case, use the route URL (not store URL) to ensure consistency
      // The store URL might have changed due to in-WebView navigation, but
      // since route params haven't changed, we should stay with the route URL
      return routeUrl;
    }

    // No route params, use store URL (normal in-app navigation)
    lastProcessedRouteParams.current = undefined;
    return url || '';
  }, [url, urlFromRoute, selectedCountry, selectedCode]);
  const { setReservationId, setActivatedCoupon } = useReservationStore();
  const [currentUrl, setCurrentUrl] = useState<string>(url ? url : initialUrl);
  const [canGoBack, setCanGoBack] = useState(false);
  const [cookiesReady, setCookiesReady] = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [showLoader, setShowLoader] = useState(true);
  const [allowReservationNavigation, setAllowReservationNavigation] = useState(false);
  const [reservationUrl, setReservationUrl] = useState<string | null>(null);
  const [blockChallengeNavigation, setBlockChallengeNavigation] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0);
  const [showError, setShowError] = useState(false);
  const [isFromCheckout, setIsFromCheckout] = useState(false);
  const [isCheckoutProcessing, setIsCheckoutProcessing] = useState(false);
  // Track if WebView is ready to render (used to delay render after key change on Android)
  // This prevents DeadObjectException crashes on Samsung devices when remounting WebView
  const [webViewReady, setWebViewReady] = useState(true);

  // The page gets the notificationId before it loads (injectedJavaScriptBeforeContentLoaded); if it changes
  // while the page is open (log in / log out), hand the page the new one
  useEffect(() => {
    webViewRef.current?.injectJavaScript(generateNotificationIdScript(notificationId));
  }, [notificationId]);
  // Track if we've navigated to a non-order-details page in this session
  const hasVisitedNonOrderDetails = useRef(!isOrderUrl(url));
  // Track if we're in the OrdersStack (route name is 'OrderDetails')
  const isInOrdersStack = route?.name === 'OrderDetails';
  const previousAuthCookie = useRef<string | undefined>(authCookie);
  const scrollY = useRef(0);
  const initialEventUrl = useRef<string>(url); // Store the initial event URL when screen opens
  const buttonTranslateY = useRef(new Animated.Value(0)).current;
  const t = useT();
  const isNavigatingBack = useRef(false);
  const navigatedToNativeReservation = useRef(false);
  const reservationReturnLoaderTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetNormalizedUrl = useRef<string>('');
  const wasOnReservationPage = useRef(false);
  const wasOnCheckoutPage = useRef(false);
  const hasVisitedCheckoutPage = useRef(false); // Tracks if user visited checkout during this session (persists across early returns)
  const shouldExitOnNextBack = useRef(false);
  const [olympiacosTermsUrl, setOlympiacosTermsUrl] = useState<string | null>(null);
  const navigationHistory = useRef<Array<{ url: string; timestamp: number }>>([]);
  const lastReservationToEventTime = useRef<number>(0);
  const lastInterceptedOrderId = useRef<string | null>(null);
  const justResumedFromBackground = useRef(false);
  // Refs kept current every render so focus/AppState listeners avoid stale closures
  const currentUrlRef = useRef<string>(currentUrl);
  const initialUrlRef = useRef<string>(initialUrl);
  const urlFromRouteRef = useRef<typeof urlFromRoute>(urlFromRoute);
  currentUrlRef.current = currentUrl;
  initialUrlRef.current = initialUrl;
  urlFromRouteRef.current = urlFromRoute;

  // Inject JS to read ActivatedCoupon from document.cookie (more reliable than
  // CookieManager.get since it reads exactly what the web page has access to).
  // The result is returned via postMessage and handled in handleScroll.
  const captureActivatedCoupon = () => {
    webViewRef.current?.injectJavaScript(`
      (function() {
        try {
          var match = document.cookie.match(/(?:^|;\\s*)ActivatedCoupon=([^;]+)/);
          var value = match ? decodeURIComponent(match[1]) : null;
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'activatedCoupon', value: value }));
        } catch(e) {}
      })();
      true;
    `);
  };

  // Safely remount WebView with a delay to prevent DeadObjectException on Android
  // Samsung devices with aggressive memory management can crash if WebView is remounted
  // too quickly after the render process terminates
  const safeRemountWebView = (callback?: () => void) => {
    if (Platform.OS === 'android') {
      setWebViewReady(false);
      // Delay allows Android to fully clean up the old WebView process
      setTimeout(() => {
        setWebViewKey((prevKey) => prevKey + 1);
        // Additional delay before marking ready to ensure new instance is stable
        setTimeout(() => {
          setWebViewReady(true);
          callback?.();
        }, 100);
      }, 150);
    } else {
      setWebViewKey((prevKey) => prevKey + 1);
      callback?.();
    }
  };

  const { mutate: fetchFavourites, isLoading } = useMutation({
    mutationFn: getFavourites,
    onSuccess: (favourites: number[]) => {
      setFavourites(mapFavourites(favourites));
    },
  });
  useEffect(() => {
    const unsubscribeBeforeRemove = navigation.addListener('beforeRemove', () => fetchFavourites(authCookie));
    const unsubscribeFocus = navigation.addListener('focus', () => {
      // Reset intercepted order ID when returning to this screen
      lastInterceptedOrderId.current = null;

      // When returning from native ReservationScreen, reload the WebView so the
      // seating map / ticket selection page is fresh (not frozen in the state left behind).
      if (navigatedToNativeReservation.current) {
        navigatedToNativeReservation.current = false;
        setWebViewLoading(true);
        setShowLoader(true);
        webViewRef.current?.reload();
        // Cap the loader at 3s for reservation exits — onLoadEnd is unreliable
        // when the WebView fires a stale event before the reload is processed,
        // which causes the generic 10s safety timeout to become the exit path.
        if (reservationReturnLoaderTimeout.current) {
          clearTimeout(reservationReturnLoaderTimeout.current);
        }
        reservationReturnLoaderTimeout.current = setTimeout(() => {
          setShowLoader(false);
          setWebViewLoading(false);
          reservationReturnLoaderTimeout.current = null;
        }, 3000);
        return;
      }

      // When the app resumes from background via the same deeplink, the WebView may be showing
      // a redirect page (e.g. OlympiacosTerms) from the previous session. Since route.params
      // haven't changed, the initialUrl effect won't re-fire, so we reset explicitly here.
      if (justResumedFromBackground.current && urlFromRouteRef.current) {
        justResumedFromBackground.current = false;
        const targetUrl = initialUrlRef.current;
        if (targetUrl && currentUrlRef.current !== targetUrl) {
          shouldExitOnNextBack.current = false;
          setCookiesReady(false);
          setCurrentUrl(targetUrl);
          setStoreUrl(targetUrl);
          setCanGoBack(false);
          setupCookiesWithCache(false);
          return;
        }
      }
      justResumedFromBackground.current = false;
    });
    return () => {
      unsubscribeBeforeRemove();
      unsubscribeFocus();
      if (reservationReturnLoaderTimeout.current) {
        clearTimeout(reservationReturnLoaderTimeout.current);
      }
    };
  }, [navigation]);

  // Disable swipe-back gesture when isFromCheckout is true
  useEffect(() => {
    navigation.setOptions({
      gestureEnabled: !isFromCheckout,
    });
  }, [navigation, isFromCheckout]);

  // Reset hasVisitedNonOrderDetails and isFromCheckout when the initial url changes
  useEffect(() => {
    hasVisitedNonOrderDetails.current = !isOrderUrl(url);
    setIsFromCheckout(false);
  }, [url]);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // Mark that we're resuming from background so the focus listener can
        // detect a deeplink re-entry and reset to the correct event URL
        justResumedFromBackground.current = true;
        // Reset WebView loading state when returning to app
        setWebViewLoading(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  // Manage loader visibility
  useEffect(() => {
    const shouldShowLoader = !cookiesReady || webViewLoading || isCheckoutProcessing;

    if (shouldShowLoader) {
      setShowLoader(true);

      // Safety timeout: hide loader after 10 seconds even if loading isn't complete
      // This prevents the loader from showing indefinitely if something goes wrong
      const timeout = setTimeout(() => {
        if (!cookiesReady || webViewLoading) {
          setShowLoader(false);
          // Force cookies ready if it's stuck
          if (!cookiesReady) {
            setCookiesReady(true);
          }
        }
      }, 10000);

      return () => clearTimeout(timeout);
    } else {
      setShowLoader(false);
    }
  }, [cookiesReady, webViewLoading, isCheckoutProcessing, showError]);

  const ticketsUrl = useMemo(() => {
    return `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedCode}/tickets/`;
  }, [selectedCode, selectedCountry]);

  // Update currentUrl when initialUrl changes (e.g., when navigating to a different event)
  useEffect(() => {
    if (initialUrl) {
      // Helper function to get the content path from URL (everything after the locale)
      const getContentPath = (urlString: string) => {
        // Extract path after locale (e.g., /gr-el/tickets/music/event -> /tickets/music/event)
        const match = urlString.match(/\/[a-z]{2}-[a-z]{2}(\/.*?)(?:\?|#|$)/i);
        return match ? match[1].replace(/\/$/, '') : urlString.replace(/\/$/, '');
      };

      const initialContentPath = getContentPath(initialUrl);
      const currentContentPath = getContentPath(currentUrl);

      // If the content paths are different, it's a new event/artist/venue
      if (initialContentPath !== currentContentPath) {
        // Reset navigation tracking flags when navigating to a new event
        shouldExitOnNextBack.current = false;
        wasOnReservationPage.current = false;
        wasOnCheckoutPage.current = false;
        hasVisitedCheckoutPage.current = false;
        lastReservationToEventTime.current = 0;
        navigationHistory.current = [];
        isNavigatingBack.current = false;
        targetNormalizedUrl.current = '';
        lastInterceptedOrderId.current = null;

        // Force WebView to reload by incrementing key (ensures fresh load)
        setWebViewKey((prevKey) => prevKey + 1);

        // Update URLs
        setCurrentUrl(initialUrl);
        setStoreUrl(initialUrl);

        // Reset WebView state
        setWebViewLoading(true);
        setCanGoBack(false);
      }
    }
  }, [initialUrl]);

  // Ref to store the latest back handler and avoid stale closure
  const onHeaderBackButtonPressRef = useRef<(() => boolean) | null>(null);

  // Update cookies whenever auth state changes
  const setupCookiesWithCache = async (clearAllFirst = false) => {
    // Always read fresh auth values from the store — the component closure (authCookie, tokens)
    // may be stale when this is called from async login flows before React re-renders.
    const { authCookie: freshAuthCookie, tokens: freshTokens } = useAuthStore.getState();
    try {
      if (clearAllFirst) {
        if (Platform.OS === 'android') {
          webViewRef?.current?.clearCache(true);
        }
        if (Platform.OS === 'ios') {
          // Clear both stores: WKHTTPCookieStore (useWebKit=true) AND NSHTTPCookieStorage
          // (useWebKit=false). sharedCookiesEnabled makes the WebView send cookies from both,
          // so clearing only one leaves auth cookies in NSHTTPCookieStorage and they get sent.
          await Promise.all([CookieManager.clearAll(true), CookieManager.clearAll(false)]);
          // On iOS, increment WebView key to force fresh instance after clearing cookies
          // WKWebView uses separate cookie store (WKHTTPCookieStore) that needs fresh instance
          setWebViewKey((prevKey) => prevKey + 1);
        }
      }
      await setupCookies(freshAuthCookie, freshTokens?.accessToken, clearAllFirst);
      setCookiesReady(true);
    } catch (error) {
      setCookiesReady(true);
    }
  };

  useEffect(() => {
    // Always clear and setup cookies on initial mount
    // This ensures that if user logged out elsewhere, cookies are refreshed
    setCookiesReady(false);

    // Always clear all cookies on mount to ensure no stale auth data (both stores)
    Promise.all([CookieManager.clearAll(true), CookieManager.clearAll(false)])
      .then(() => {
        // Increment WebView key to force fresh instance
        if (Platform.OS === 'ios') {
          setWebViewKey((prevKey) => prevKey + 1);
        }
        setupCookiesWithCache(true);
      })
      .catch((error) => {
        // Still try to setup cookies even if clear fails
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

      // Clear cookies and cache (both stores)
      Promise.all([CookieManager.clearAll(true), CookieManager.clearAll(false)]).then(() => {
        webViewRef.current?.clearCache(true);
        // Force WebView to remount by changing its key
        // This is critical on iOS where cookies can persist in the WebView data store
        // Use safeRemountWebView on Android to prevent DeadObjectException crashes
        safeRemountWebView(() => {
          setupCookiesWithCache(true);
        });
      });
    } else if (cookiesReady) {
      // Normal auth change (login or token refresh)
      if (!authCookie && !tokens?.accessToken) {
        // No auth at all - clear cookies
        setCookiesReady(false);
        setupCookiesWithCache(true);
      } else {
        // User logged in or token refreshed - update cookies in both stores.
        // Do NOT remount the WebView here: login handlers (handlePressLogin, onLoginRequired,
        // challenge handler) already call navigateToUrl/reload after setting up cookies.
        // A key increment here races with those navigations and leaves webViewLoading stuck.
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

  const onOpenExternalLink = (loadRequest: ShouldStartLoadRequest) => {
    const { url: loadUrl } = loadRequest;

    // Also intercept order URLs here because onNavigationStateChange doesn't fire
    // reliably for cross-domain redirects on iOS release builds (e.g. Viva Smart
    // Checkout redirecting back to order-history/order-details after payment).
    let interceptContentId: string | null = null;
    if (loadUrl.includes('order-history') && loadUrl.includes('?g=')) {
      const m = loadUrl.match(/[?&]g=([a-f0-9-]+)/i);
      interceptContentId = m ? m[1] : null;
    } else if (loadUrl.includes('/order-details')) {
      const m = loadUrl.match(/order-details\/([a-f0-9-]+)/i);
      interceptContentId = m ? m[1] : null;
    }

    if (interceptContentId && lastInterceptedOrderId.current !== interceptContentId) {
      const isCheckoutUrlInHistory = (u: string) =>
        u.includes('payment') ||
        u.includes('vivapayments.com') ||
        u.includes('viva.com') ||
        u.includes('viva.gr') ||
        u.includes('handle-service-fee') ||
        u.includes('pay.ashx') ||
        u.includes('process.ashx');

      const comingFromCheckout =
        hasVisitedCheckoutPage.current ||
        isCheckoutUrlInHistory(currentUrl) ||
        navigationHistory.current.some((entry) => isCheckoutUrlInHistory(entry.url));

      // Track how often the fallback intercept fires (i.e. onNavigationStateChange missed it).
      // Monitor in Crashlytics under NON_FATAL: "checkout_order_intercept_fallback".
      if (!__DEV__) {
        recordError(
          getCrashlytics(),
          new Error('checkout_order_intercept_fallback'),
          `contentId=${interceptContentId} comingFromCheckout=${comingFromCheckout}`,
        );
      }

      hasVisitedCheckoutPage.current = false;
      lastInterceptedOrderId.current = interceptContentId;
      setIsCheckoutProcessing(false);
      setShowLoader(false);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'App',
              state: {
                index: 3,
                routes: [
                  { name: TAB_ROUTES.HOME_STACK },
                  { name: TAB_ROUTES.FAVOURITES_STACK },
                  { name: TAB_ROUTES.SEARCH_STACK },
                  {
                    name: TAB_ROUTES.ORDERS_STACK,
                    state: {
                      routes: [
                        { name: ORDERS_ROUTES.ORDERS },
                        {
                          name: COMMON_ROUTES.ORDER_DETAILS,
                          params: { contentId: interceptContentId, isFromCheckout: comingFromCheckout },
                        },
                      ],
                      index: 1,
                    },
                  },
                  { name: TAB_ROUTES.PROFILE_STACK },
                ],
              },
            },
          ],
        }),
      );
      return false;
    }

    // Intercept reservation URLs — open native ReservationScreen instead of WebView
    if (isReservationUrl(loadUrl)) {
      const reservationId = extractReservationId(loadUrl);
      if (reservationId) {
        setReservationId(reservationId);
        navigatedToNativeReservation.current = true;
        captureActivatedCoupon();
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, eventId: currentUrl });
        return false;
      }
    }

    return handleExternalLink(loadRequest, {
      ticketsUrl,
      authCookie,
      allowReservationNavigation,
      webViewRef,
      onNavigateToTickets: () => navigation.goBack(),
      onReservationWithoutAuth: (url) => {
        setReservationUrl(url);
      },
      onLoginRequired: async () => {
        // Store the current URL before login
        const urlBeforeLogin = currentUrl;

        if (!blockChallengeNavigation) {
          // Immediately stop any loading
          webViewRef.current?.stopLoading();

          setBlockChallengeNavigation(true);
          login()
            .then(async (loginResult) => {
              // If login was cancelled or failed, loginResult is false — unblock immediately
              if (!loginResult) {
                setBlockChallengeNavigation(false);
                return;
              }

              // Wait for authCookie to be fetched from backend (max 5 seconds)
              let attempts = 0;
              const maxAttempts = 50;

              while (attempts < maxAttempts) {
                const freshAuthCookie = useAuthStore.getState().authCookie;
                const freshAccessToken = useAuthStore.getState().tokens?.accessToken;

                if (freshAuthCookie && freshAccessToken) {
                  // Setup cookies
                  await setupCookiesWithCache(false);

                  // On iOS, add extra delay to ensure cookies sync to WKHTTPCookieStore
                  // This is critical for cookie persistence in WKWebView
                  if (Platform.OS === 'ios') {
                    await new Promise((resolve) => setTimeout(resolve, 200));
                  }

                  setBlockChallengeNavigation(false);
                  // Navigate back to the original URL with cookie injection
                  navigateToUrl(webViewRef, urlBeforeLogin, 0, {
                    authCookie: freshAuthCookie,
                    accessToken: freshAccessToken,
                  });
                  return;
                }

                await new Promise((resolve) => setTimeout(resolve, 100));
                attempts++;
              }

              setBlockChallengeNavigation(false);
            })
            .catch(() => {
              setBlockChallengeNavigation(false);
            });
        }
      },
    });
  };

  const onHeaderBackButtonPress = () => {
    // Helper function to normalize URL by removing '/tickets/' segment, trailing slashes, and hash fragments
    const normalizeUrl = (urlString: string) => {
      return urlString
        .replace(/\/tickets\//, '/') // Remove /tickets/ segment
        .replace(/#.*$/, '') // Remove hash fragment
        .replace(/\/$/, ''); // Remove trailing slash
    };

    // Helper function to safely go back or navigate to appropriate destination if no screen to go back to
    const safeGoBack = () => {
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    };

    // If coming from checkout and on order-details or order-history, navigate to Home tab
    if (isFromCheckout && isOrderUrl(currentUrl)) {
      // Get the root navigator (tab navigator) by going up through parents
      let rootNav = navigation;
      while (rootNav.getParent()) {
        rootNav = rootNav.getParent();
      }

      // If we're in OrdersStack, pop to the root Orders screen first
      if (isInOrdersStack) {
        navigation.popToTop();
      }

      // Navigate to HomeStack
      rootNav.navigate(TAB_ROUTES.HOME_STACK, { screen: HOME_ROUTES.HOME });

      return true;
    }

    // Check if we're back at the INITIAL URL that opened this screen (not current store URL)
    // Use initialEventUrl.current which is set once on mount, not updated on every navigation
    if (
      currentUrl === initialEventUrl.current ||
      normalizeUrl(currentUrl) === normalizeUrl(initialEventUrl.current) ||
      isOrderUrl(currentUrl) ||
      currentUrl.includes('queue.more.com') ||
      currentUrl === 'https://travel.more.com/aktoploika'
    ) {
      safeGoBack();
      return true;
    }

    // If we should exit on next back (e.g., returned from reservation), exit the screen
    // Check this BEFORE attempting WebView back navigation to ensure we exit
    if (shouldExitOnNextBack.current) {
      shouldExitOnNextBack.current = false;
      safeGoBack();
      return true;
    }

    if (canGoBack && webViewRef.current) {
      // Mark that we're navigating back and store the current normalized URL
      isNavigatingBack.current = true;
      targetNormalizedUrl.current = normalizeUrl(currentUrl);

      webViewRef.current.goBack();
      return true;
    }

    // If webview can't go back, navigate back in the app
    safeGoBack();
    return true;
  };

  // Update ref with latest handler to avoid stale closure
  onHeaderBackButtonPressRef.current = onHeaderBackButtonPress;

  // Register Android hardware back button handler
  useEffect(() => {
    if (Platform.OS === 'android') {
      const handler = () => {
        // Call the latest version of the handler via ref
        return onHeaderBackButtonPressRef.current?.() || false;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => {
        sub.remove();
      };
    }
  }, []); // Empty deps - only register once, but ref always has latest handler

  const handleScroll = (event: any) => {
    const data = event.nativeEvent.data;

    // Handle URL change messages posted by the injected pushState/replaceState interceptor.
    // This catches client-side navigations that bypass onShouldStartLoadWithRequest.
    try {
      const parsed = JSON.parse(data);
      if (parsed?.type === 'appDeepLink' && typeof parsed.url === 'string') {
        openAppDeepLink(parsed.url);
        return;
      }
      if (parsed?.type === 'activatedCoupon') {
        setActivatedCoupon(parsed.value ?? null);
        return;
      }
      if (parsed?.type === 'urlChange') {
        const changedUrl: string = parsed.url;

        // Intercept reservation URLs posted via client-side navigation
        if (isReservationUrl(changedUrl)) {
          const reservationId = extractReservationId(changedUrl);
          if (reservationId) {
            navigatedToNativeReservation.current = true;
            captureActivatedCoupon();
            navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, eventId: currentUrl });
            return;
          }
        }

        let contentId: string | null = null;
        if (changedUrl.includes('order-history') && changedUrl.includes('?g=')) {
          const m = changedUrl.match(/[?&]g=([a-f0-9-]+)/i);
          contentId = m ? m[1] : null;
        } else if (changedUrl.includes('/order-details')) {
          const m = changedUrl.match(/order-details\/([a-f0-9-]+)/i);
          contentId = m ? m[1] : null;
        }
        if (contentId && lastInterceptedOrderId.current !== contentId) {
          const isCheckoutUrl = (u: string) =>
            u.includes('payment') ||
            u.includes('vivapayments.com') ||
            u.includes('viva.com') ||
            u.includes('viva.gr') ||
            u.includes('handle-service-fee') ||
            u.includes('pay.ashx') ||
            u.includes('process.ashx');
          const comingFromCheckout =
            hasVisitedCheckoutPage.current ||
            isCheckoutUrl(currentUrl) ||
            navigationHistory.current.some((e) => isCheckoutUrl(e.url));
          if (!__DEV__) {
            recordError(
              getCrashlytics(),
              new Error('checkout_order_intercept_postmessage'),
              `contentId=${contentId} comingFromCheckout=${comingFromCheckout}`,
            );
          }
          hasVisitedCheckoutPage.current = false;
          lastInterceptedOrderId.current = contentId;
          setIsCheckoutProcessing(false);
          setShowLoader(false);
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [
                {
                  name: 'App',
                  state: {
                    index: 3,
                    routes: [
                      { name: TAB_ROUTES.HOME_STACK },
                      { name: TAB_ROUTES.FAVOURITES_STACK },
                      { name: TAB_ROUTES.SEARCH_STACK },
                      {
                        name: TAB_ROUTES.ORDERS_STACK,
                        state: {
                          routes: [
                            { name: ORDERS_ROUTES.ORDERS },
                            {
                              name: COMMON_ROUTES.ORDER_DETAILS,
                              params: { contentId, isFromCheckout: comingFromCheckout },
                            },
                          ],
                          index: 1,
                        },
                      },
                      { name: TAB_ROUTES.PROFILE_STACK },
                    ],
                  },
                },
              ],
            }),
          );
        }
        return;
      }
    } catch (_) {
      // Not a JSON message — fall through to scroll handling
    }

    const currentScrollY = Number(data);
    if (isNaN(currentScrollY)) return;

    // Set translateY to opposite of scroll position (no animation)
    buttonTranslateY.setValue(-currentScrollY);
    scrollY.current = currentScrollY;
  };

  const renderError = (errorDomain?: string, errorCode?: number, errorDesc?: string) => {
    logEvent('event_details_render_error', {
      error_domain: errorDomain ?? 'unknown',
      error_code: String(errorCode ?? 'unknown'),
      error_description: errorDesc ? errorDesc.substring(0, 100) : 'unknown',
      url: (currentUrl || url || '').substring(0, 100),
    });
    logBreadcrumb('EventDetailsScreen: renderError triggered', {
      category: 'error',
      level: 'error',
      metadata: { errorDomain, errorCode, errorDesc, url: currentUrl || url },
    });
    return (
      <View style={StyleSheet.absoluteFill}>
        <ErrorScreen
          title={t('Oops! Something went wrong while loading the app.')}
          subtitle={t('Try again in a few seconds or check your connection.')}
        />
      </View>
    );
  };

  const handleError = (syntheticEvent?: any) => {
    // Enhanced error handling to prevent showing errors for recoverable issues
    // Samsung devices can throw Resources$NotFoundException for internal WebView resources
    // which don't affect the user experience - these should not show error screens

    if (syntheticEvent) {
      const { nativeEvent } = syntheticEvent;
      const errorDescription = nativeEvent?.description || '';

      // Own-app deep link reached the WebView (Android shouldOverrideUrlLoading timeout).
      // The deep link is opened by onShouldStartLoadWithRequest; just leave the error page.
      if (isOwnAppDeepLink(nativeEvent?.url)) {
        setWebViewLoading(false);
        if (Platform.OS === 'android' && webViewRef.current) {
          webViewRef.current.goBack();
        }
        return;
      }

      // Ignore internal WebView resource errors (Samsung-specific)
      if (
        errorDescription.includes('Resources$NotFoundException') ||
        errorDescription.includes('Resource ID #0x') ||
        errorDescription.includes('chromium-') ||
        (errorDescription.includes('WebView') && errorDescription.includes('resource'))
      ) {
        setWebViewLoading(false);
        return;
      }

      // Only show error for critical failures
      if (
        errorDescription.includes('ERR_INTERNET_DISCONNECTED') ||
        errorDescription.includes('ERR_NAME_NOT_RESOLVED') ||
        errorDescription.includes('ERR_CONNECTION') ||
        nativeEvent.didCrash === true
      ) {
        const errorType = nativeEvent.didCrash ? 'webview_crash' : 'network_error';
        logEvent('event_details_webview_error', {
          error_type: errorType,
          error_description: errorDescription.substring(0, 100),
          url: currentUrl?.substring(0, 100) ?? 'unknown',
        });
        logBreadcrumb(`EventDetailsScreen: ${errorType}`, {
          category: 'error',
          level: 'error',
          metadata: { errorDescription, url: currentUrl },
        });
        setShowError(true);
        setWebViewLoading(false);
        return;
      }

      // For other errors, log but don't show error screen
      logBreadcrumb('EventDetailsScreen: non-critical WebView error', {
        category: 'error',
        level: 'warning',
        metadata: { errorDescription, url: currentUrl },
      });
      setWebViewLoading(false);
      return;
    }

    // Fallback for errors without nativeEvent
    logEvent('event_details_webview_error', {
      error_type: 'unknown',
      url: currentUrl?.substring(0, 100) ?? 'unknown',
    });
    logError('EventDetailsScreen: WebView error without nativeEvent', currentUrl ?? 'unknown');
    setShowError(true);
    setWebViewLoading(false);
  };

  const handleHttpError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;

    // Only show error for critical HTTP errors affecting the main page
    // Don't show errors for:
    // - Resource loading failures (images, fonts, etc.)
    // - Third-party script failures
    // - Analytics/tracking failures

    const url = nativeEvent.url || '';
    const statusCode = nativeEvent.statusCode;

    // Ignore errors for non-page resources
    if (
      url.includes('.jpg') ||
      url.includes('.png') ||
      url.includes('.gif') ||
      url.includes('.css') ||
      url.includes('.js') ||
      url.includes('.woff') ||
      url.includes('.svg') ||
      url.includes('analytics') ||
      url.includes('tracking')
    ) {
      return;
    }

    // Show error for server errors (5xx) and critical client errors (4xx) on main page
    if (statusCode >= 500 || (statusCode >= 400 && statusCode !== 404)) {
      logEvent('event_details_http_error', {
        status_code: String(statusCode),
        url: url.substring(0, 100),
      });
      logBreadcrumb('EventDetailsScreen: HTTP error on main page', {
        category: 'error',
        level: 'error',
        metadata: { statusCode, url },
      });
      handleError();
    }
  };

  const backgroundColor = isOrderUrl(currentUrl) ? '#F5F5F5' : Theme.colors.white;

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
      <EventDetailsHeader
        currentUrl={currentUrl}
        backgroundColor={backgroundColor}
        buttonTranslateY={buttonTranslateY}
        onBackPress={onHeaderBackButtonPress}
        isFromCheckout={isFromCheckout}
      />
      {cookiesReady && !showError && webViewReady ? (
        <WebView
          key={webViewKey}
          bounces={false}
          ref={webViewRef}
          source={{
            uri: currentUrl || url,
          }}
          originWhitelist={['*']}
          javaScriptEnabled={true}
          allowFileAccess={true}
          onMessage={handleScroll}
          renderError={renderError}
          onError={handleError}
          onHttpError={handleHttpError}
          onRenderProcessGone={handleError}
          sharedCookiesEnabled={true}
          decelerationRate={Platform.OS === 'ios' ? 'fast' : 0.99}
          thirdPartyCookiesEnabled={true}
          allowsBackForwardNavigationGestures={!isFromCheckout}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          injectedJavaScriptBeforeContentLoaded={`${generateCookieInjectionScript(
            authCookie,
            tokens?.accessToken,
          )}${generateNotificationIdScript(notificationId)}`}
          onLoadStart={(e) => {
            // Don't show the loader for own-app deep links that slipped through to the WebView
            if (isOwnAppDeepLink(e.nativeEvent?.url)) {
              return;
            }
            setWebViewLoading(true);
          }}
          onLoadEnd={() => {
            if (reservationReturnLoaderTimeout.current) {
              clearTimeout(reservationReturnLoaderTimeout.current);
              reservationReturnLoaderTimeout.current = null;
            }
            setWebViewLoading(false);
          }}
          onShouldStartLoadWithRequest={onOpenExternalLink}
          onFileDownload={handleFileDownload}
          onContentProcessDidTerminate={() => handleContentProcessDidTerminate(webViewRef)}
          injectedJavaScript={SCROLL_TRACKING_SCRIPT}
          containerStyle={[styles.container, { backgroundColor: backgroundColor }]}
          onNavigationStateChange={async (e) => {
            console.log(e.url);

            // morecom:// deep links are intercepted by the injected click handler and
            // onShouldStartLoadWithRequest (handleExternalLink → isAppDeepLink).
            if (isOwnAppDeepLink(e.url)) {
              return;
            }

            // Track checkout URLs BEFORE any early returns (so we capture viva/payment URLs even if skipped)
            const isCheckoutRelatedUrl =
              e.url.includes('payment') ||
              e.url.includes('vivapayments.com') ||
              e.url.includes('viva.com') ||
              e.url.includes('viva.gr') ||
              e.url.includes('handle-service-fee') ||
              e.url.includes('pay.ashx') ||
              e.url.includes('process.ashx');
            if (isCheckoutRelatedUrl) {
              hasVisitedCheckoutPage.current = true;
            }

            // Show loader while process.ashx is running (backend order confirmation).
            // It can take 30+ seconds — without this the user sees a blank screen with no feedback.
            if (e.url.includes('process.ashx') && e.url.includes('success=yes')) {
              setIsCheckoutProcessing(true);
            }

            // Skip navigation updates for certain URLs (queue-it, payment, etc.)
            // Check this FIRST to avoid unnecessary state updates
            if (shouldSkipNavigationUpdate(e.url)) {
              return;
            }

            // Check for 404 errors
            if (e.url.includes('/404/')) {
              handleError();
              return;
            }

            // Reset error state on successful navigation
            setShowError(false);

            // OlympiacosTerms: open in a modal WebView with no cookie injection.
            // sharedCookiesEnabled + injectedJavaScriptBeforeContentLoaded on the main WebView
            // cause the server to see auth cookies on login.more.com and loop. The modal WebView
            // has neither, so the server renders the forms correctly and auto-completes the flow.
            if (e.url.includes('login.more.com/Account/OlympiacosTerms')) {
              webViewRef.current?.stopLoading();
              setOlympiacosTermsUrl(e.url);
              return;
            }

            // If we land on the login domain (OlympiacosTerms, mandatory redirects, etc.),
            // the event URL will just redirect back here — mark that the next back press exits.
            if (e.url.includes('login.more.com')) {
              shouldExitOnNextBack.current = true;
            }

            // Normalize URLs for comparison (remove /tickets/, trailing slashes, hashes, and queueittoken)
            const normalizeForComparison = (url: string) => {
              return url
                .replace(/\/tickets\//, '/') // Remove /tickets/ segment (same as back button logic)
                .replace(/#.*$/, '') // Remove hash fragment
                .replace(/[?&]queueittoken=[^&]+/, '') // Remove queueittoken parameter
                .replace(/\?$/, '') // Remove trailing ? if no other params
                .replace(/\/$/, ''); // Remove trailing slash
            };

            const newNormalizedUrl = normalizeForComparison(e.url);
            const currentNormalizedUrl = normalizeForComparison(currentUrl);

            // Skip if navigating to essentially the same URL (ignoring hash and trailing slash)
            // This prevents the state from updating for hash/trailing slash changes
            if (newNormalizedUrl === currentNormalizedUrl) {
              // Update canGoBack state even if we skip URL update
              setCanGoBack(e.canGoBack);

              // If we're navigating back and still on same normalized URL as where we started,
              // continue going back automatically
              if (isNavigatingBack.current && e.canGoBack) {
                setTimeout(() => {
                  webViewRef.current?.goBack();
                }, 50);
              }
              return;
            }

            // If navigating back and we land on a reservation page, skip it automatically
            // (user has already canceled/completed the reservation)
            // BUT: Don't skip if we're coming back from checkout - user should see their reservation!
            if (
              isNavigatingBack.current &&
              e.url.includes('/reservation/') &&
              e.canGoBack &&
              !wasOnCheckoutPage.current
            ) {
              setTimeout(() => {
                webViewRef.current?.goBack();
              }, 50);
              return;
            }

            // If we land on reservation page after coming from checkout, STOP auto-navigation
            if (isNavigatingBack.current && e.url.includes('/reservation/') && wasOnCheckoutPage.current) {
              isNavigatingBack.current = false;
              wasOnCheckoutPage.current = false;
              return;
            }

            // During back navigation, check if we've landed on an event/tickets page
            // If so, and we started from an event/tickets page, continue going back
            const isEventOrTicketsPage = (url: string) => {
              const normalized = normalizeForComparison(url);
              // Check if URL contains /tickets/ followed by a category and event name
              // This covers all categories: music, dance, theatre, sports, concerts, events, etc.
              const ticketsPattern = /\/tickets\/[^\/]+\/[^\/]+/;
              return ticketsPattern.test(normalized);
            };

            if (
              isNavigatingBack.current &&
              isEventOrTicketsPage(e.url) &&
              isEventOrTicketsPage(currentUrl) &&
              e.canGoBack
            ) {
              setTimeout(() => {
                webViewRef.current?.goBack();
              }, 50);
              return;
            }

            // If we successfully navigated to a different normalized URL during back navigation
            if (isNavigatingBack.current) {
              isNavigatingBack.current = false;
              targetNormalizedUrl.current = '';
            }

            if (e.url.includes('logout')) {
              if (isTokenExpired(tokens.accessTokenExpirationDate)) {
                // Stop the WebView from proceeding with logout
                webViewRef.current?.stopLoading();

                setRefreshing(true);
                const refreshOperation = refresh()
                  .then(async () => {
                    // Setup new auth cookies in WebView
                    await setupCookiesWithCache(false);

                    // Extract the origin URL (reservation destination) from the URL
                    // Use regex since URLSearchParams is not available in React Native
                    const originMatch = e.url.match(/[?&]origin=([^&]+)/);
                    const originUrl = originMatch ? originMatch[1] : null;

                    if (originUrl) {
                      // Decode and navigate to the original destination
                      const decodedOrigin = decodeURIComponent(originUrl);
                      setTimeout(() => {
                        webViewRef.current?.injectJavaScript(`window.location.href = "${decodedOrigin}";`);
                      }, 500);
                    } else {
                      // No origin found, just reload the current page
                      setTimeout(() => {
                        webViewRef.current?.reload();
                      }, 500);
                    }
                  })
                  .catch((error) => {
                    console.error('Failed to refresh token:', error);
                  })
                  .finally(() => {
                    setRefreshing(false);
                  });
                setRefreshPromise(refreshOperation);
                await refreshOperation;
                return; // Prevent further navigation handling
              }
            }

            // If Challenge page is loading, stop it and trigger login
            if (e.url.includes('Challenge') && !authCookie) {
              webViewRef.current?.stopLoading();
              if (!blockChallengeNavigation) {
                // Trigger login flow
                setBlockChallengeNavigation(true);
                login()
                  .then(async () => {
                    // Wait for authCookie to be fetched from backend
                    let attempts = 0;
                    const maxAttempts = 50;

                    while (attempts < maxAttempts) {
                      const freshAuthCookie = useAuthStore.getState().authCookie;

                      if (freshAuthCookie) {
                        await setupCookiesWithCache(false);
                        setBlockChallengeNavigation(false);
                        // Reload WebView after login - cookies will be injected via injectedJavaScriptBeforeContentLoaded
                        webViewRef.current?.reload();
                        return;
                      }

                      await new Promise((resolve) => setTimeout(resolve, 100));
                      attempts++;
                    }

                    setBlockChallengeNavigation(false);
                    console.error('[Login] ❌ Timeout waiting for authCookie');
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

            // Detect if we're returning from reservation page to event page (automatic redirect after cancel)
            // This happens when user cancels reservation and is automatically navigated back
            // Exclude checkout/payment URLs as those are legitimate forward navigations, not cancellation
            const isCheckoutUrl =
              e.url.includes('vivapayments.com') ||
              e.url.includes('viva.com') ||
              e.url.includes('/payment') ||
              e.url.includes('/checkout') ||
              e.url.includes('pay.') ||
              e.url.includes('/pay/');

            const isReturningFromReservation =
              wasOnReservationPage.current &&
              !e.url.includes('reservation') &&
              !isNavigatingBack.current &&
              !isCheckoutUrl;

            if (isReturningFromReservation) {
              const now = Date.now();
              const timeSinceLastReturn = now - lastReservationToEventTime.current;

              // Detect navigation loop: if we're returning from reservation to event
              // multiple times within a short period (less than 2 seconds between returns),
              // it's likely a redirect loop
              if (timeSinceLastReturn < 2000 && lastReservationToEventTime.current > 0) {
                shouldExitOnNextBack.current = true;
              } else {
                shouldExitOnNextBack.current = true;
              }

              lastReservationToEventTime.current = now;
            }

            // Track current page type for next navigation
            wasOnReservationPage.current = e.url.includes('reservation');

            // Track if we're on a checkout page (before starting back navigation)
            wasOnCheckoutPage.current = isCheckoutUrl;

            // Track navigation history (keep only last 5 entries to detect loops)
            navigationHistory.current.push({ url: e.url, timestamp: Date.now() });
            if (navigationHistory.current.length > 5) {
              navigationHistory.current.shift();
            }

            // Intercept reservation URLs — open native ReservationScreen instead of WebView
            if (isReservationUrl(e.url)) {
              const reservationId = extractReservationId(e.url);
              if (reservationId) {
                webViewRef.current?.stopLoading();
                navigatedToNativeReservation.current = true;
                captureActivatedCoupon();
                navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, eventId: currentUrl });
                return;
              }
            }

            // Intercept navigation to order-details and order-history with guid
            let contentId = null;

            // Check for order-history with guid parameter (only if it has ?g=)
            if (e.url.includes('order-history') && e.url.includes('?g=')) {
              const orderHistoryMatch = e.url.match(/[?&]g=([a-f0-9-]+)/i);
              contentId = orderHistoryMatch ? orderHistoryMatch[1] : null;
            }
            // Check for order-details in path
            else if (e.url.includes('/order-details')) {
              const orderDetailsMatch = e.url.match(/order-details\/([a-f0-9-]+)/i);
              contentId = orderDetailsMatch ? orderDetailsMatch[1] : null;
            }

            if (contentId) {
              // Prevent duplicate navigation to the same order
              if (lastInterceptedOrderId.current === contentId) {
                webViewRef.current?.stopLoading();
                return;
              }

              // Check if any URL in navigation history was a checkout/payment page
              // This handles cases where there are intermediate redirects between payment and order-history
              const isCheckoutUrlInHistory = (url: string) =>
                url.includes('payment') ||
                url.includes('vivapayments.com') ||
                url.includes('viva.com') ||
                url.includes('handle-service-fee') ||
                url.includes('pay.ashx') ||
                url.includes('process.ashx');

              // Check hasVisitedCheckoutPage ref (captures URLs that were skipped by early return like viva)
              const comingFromCheckout =
                hasVisitedCheckoutPage.current ||
                isCheckoutUrlInHistory(currentUrl) ||
                navigationHistory.current.some((entry) => isCheckoutUrlInHistory(entry.url));

              // Reset the checkout tracking after using it
              hasVisitedCheckoutPage.current = false;
              lastInterceptedOrderId.current = contentId;
              webViewRef.current?.stopLoading();
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [
                    {
                      name: 'App',
                      state: {
                        index: 3,
                        routes: [
                          { name: TAB_ROUTES.HOME_STACK },
                          { name: TAB_ROUTES.FAVOURITES_STACK },
                          { name: TAB_ROUTES.SEARCH_STACK },
                          {
                            name: TAB_ROUTES.ORDERS_STACK,
                            state: {
                              routes: [
                                { name: ORDERS_ROUTES.ORDERS },
                                {
                                  name: COMMON_ROUTES.ORDER_DETAILS,
                                  params: { contentId, isFromCheckout: comingFromCheckout },
                                },
                              ],
                              index: 1,
                            },
                          },
                          { name: TAB_ROUTES.PROFILE_STACK },
                        ],
                      },
                    },
                  ],
                }),
              );
              setCurrentUrl(url);
              setIsCheckoutProcessing(false);
              setShowLoader(false);
              return;
            }

            // Track if we've navigated to any non-order page
            if (!isOrderUrl(e.url)) {
              hasVisitedNonOrderDetails.current = true;
            }

            // Detect if we're navigating to order-details/order-history from a checkout flow
            // Only set isFromCheckout if coming from payment pages (actual checkout)
            const wasNotOnOrderPage = !isOrderUrl(currentUrl);
            const isNowOnOrderPage = isOrderUrl(e.url);
            const isComingFromPayment = currentUrl.includes('payment');

            if (wasNotOnOrderPage && isNowOnOrderPage && isComingFromPayment && hasVisitedNonOrderDetails.current) {
              setIsFromCheckout(true);
            }

            // Don't reset isFromCheckout when navigating away from order pages
            // It will be reset when the screen loses focus or when a new session starts

            setCurrentUrl(e.url);
            setStoreUrl(e.url); // Persist to store so URL survives component remounts
            setCanGoBack(e.canGoBack);
          }}
        />
      ) : null}
      {showError ? (
        <ErrorScreen
          title={t('Oops! Something went wrong while loading the app.')}
          subtitle={t('Try again in a few seconds or check your connection.')}
        />
      ) : null}
      <LoaderOverlay visible={showLoader} />
      <OlympiacosTermsModal
        url={olympiacosTermsUrl}
        onClose={() => navigation.goBack()}
        onComplete={() => {
          setOlympiacosTermsUrl(null);
          setupCookiesWithCache(false).then(() => {
            webViewRef.current?.reload();
            setWebViewLoading(true);
          });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});
export default EventDetailsScreen;
