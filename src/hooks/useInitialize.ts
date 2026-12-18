import { useEffect, useCallback, useRef, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { checkNotifications } from 'react-native-permissions';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getMessaging, getToken, onMessage, onTokenRefresh } from '@react-native-firebase/messaging';

import { fetchCities, fetchUser, getFavourites, getUserCookie } from '@api';
import { useAuthStore, useEventStore, useUserStore, useNotificationsStore } from '@store';
import { waitForRefresh } from '../api/tokenRefreshManager';
import {
  mapCarouselEventData,
  mapCategoriesData,
  mapEventGroups,
  mapEventSettings,
  mapHomeEventData,
  mapHomeVenueData,
  mapKeywordsData,
  mapSearchTilesData,
  mapSubCategoriesData,
  mapVenueData,
  filterTagsWithEvents,
} from '../mappings/getEvents';
import { mapUserData } from '../mappings/getUser';
import {
  fetchCarouselEvents,
  fetchEventGroups,
  fetchEventSettings,
  fetchHomeEvents,
  fetchHomeVenues,
  fetchKeywords,
  fetchSearchTiles,
  fetchVenues,
} from '../api/home';
import { deleteFcmToken, sendFcmToken } from '../api/notifications';
import useGetNotificationCount from './useGetNotificationCount';

import {
  CarouselResponse,
  EventGroupResponse,
  EventSettingsResponse,
  HomeEventEntity,
  HomeVenueResponse,
  KeywordResponse,
} from '../types/events';
import { requestTrackingPermission } from '@utils/trackingPermissions';
import { mapFavourites } from '../mappings/getFavourites';
import { logEvent, formatApiErrorParams, setAnalyticsUserId } from '../helpers/analyticsHelper';
import { checkAndLogExistingLocationPermission } from '../helpers/permissions';

export const shouldRetryApiMutation = (failureCount: number, error: any): boolean => {
  const status = error?.response?.status;
  if (status && status < 500) return false;
  return failureCount < 3;
};

export const getApiMutationRetryDelay = (attemptIndex: number): number => Math.min(1000 * 2 ** attemptIndex, 10000);

const useInitialize = () => {
  const {
    user: appUser,
    setIsUserLoading,
    setUser,
    setCities,
    selectedLanguage,
    selectedCountry,
    hasAcceptedNotifications,
    setHasAcceptedNotifications,
    hasRespondedToTracking,
    setHasRespondedToTracking,
    trackingConsent,
    hasCompletedOnboarding,
    hasLoggedExistingLocationPermission,
    setHasLoggedExistingLocationPermission,
  } = useUserStore();
  const { tokens, isAuthenticated, authCookie, setAuthCookie } = useAuthStore();
  const {
    notificationId,
    visitorNotificationId,
    fcmToken,
    setFcmToken,
    setNotificationId,
    setUnreadNotifications,
    guestLastMenuOpenedAt,
  } = useNotificationsStore();
  const {
    setHomeVenues,
    setLoading,
    setError,
    setHomeEvents,
    setCarouselEvents,
    setKeywords,
    setSearchTiles,
    setEventGroupData,
    setVenueData,
    setEventSettings,
    setRefetchAllData,
    setIsRefetching: setIsRefetchingStore,
    setFavourites,
  } = useEventStore();
  const attRequestedRef = useRef(false);

  const [isRefetching, setIsRefetching] = useState(false);

  // Track which language/country combinations we've already fetched
  const fetchedDataRef = useRef(new Set<string>());
  const lastNotificationUserIdRef = useRef<string | null>(null);
  const prevLocaleKeyRef = useRef<string | null>(null);
  const inFlightCallsRef = useRef(new Set<string>());
  const lastFetchedAccessTokenRef = useRef<string | null>(null);
  const cookieFetchInProgressRef = useRef(false);

  const currentLocaleKey = useMemo(
    () => `${selectedLanguage?.code || 'default'}-${selectedCountry || 'default'}`,
    [selectedLanguage, selectedCountry],
  );

  // Request App Tracking Transparency permission on iOS and Android
  // IMPORTANT: Only show AFTER onboarding is complete to avoid conflicts with onboarding action sheets
  useEffect(() => {
    // Safety checks: only show if user has completed onboarding and hasn't responded yet.
    // Android: ask while no answer is saved — users who answered before trackingConsent was stored are
    // asked once more, since their choice can't be recovered (iOS keeps it in the ATT status).
    const needsTrackingPrompt = Platform.OS === 'android' ? trackingConsent === null : !hasRespondedToTracking;
    if (!attRequestedRef.current && needsTrackingPrompt && hasCompletedOnboarding) {
      attRequestedRef.current = true;

      // Small delay to ensure app is fully loaded and onboarding screen is dismissed
      const timer = setTimeout(async () => {
        try {
          const status = await requestTrackingPermission(() => {
            // Save that user has responded to the tracking dialog
            setHasRespondedToTracking(true);
          });
        } catch (error) {
          console.warn(`⚠️ [${Platform.OS === 'ios' ? 'ATT' : 'Tracking'}] Failed to request permission:`, error);
        }
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [hasRespondedToTracking, setHasRespondedToTracking, hasCompletedOnboarding, trackingConsent]);

  // Log existing location permission status for existing users (one-time)
  useEffect(() => {
    if (hasCompletedOnboarding && !hasLoggedExistingLocationPermission) {
      checkAndLogExistingLocationPermission().then(() => {
        setHasLoggedExistingLocationPermission(true);
      });
    }
  }, [hasCompletedOnboarding, hasLoggedExistingLocationPermission, setHasLoggedExistingLocationPermission]);

  // Clear the cache when locale changes
  useEffect(() => {
    if (prevLocaleKeyRef.current && prevLocaleKeyRef.current !== currentLocaleKey) {
      fetchedDataRef.current.clear();
      inFlightCallsRef.current.clear();
    }
    prevLocaleKeyRef.current = currentLocaleKey;
  }, [currentLocaleKey]);

  const hasBeenFetched = useCallback(
    (dataType: string) => {
      const key = `${dataType}-${currentLocaleKey}`;
      return fetchedDataRef.current.has(key);
    },
    [currentLocaleKey],
  );

  const markAsFetched = useCallback(
    (dataType: string) => {
      const key = `${dataType}-${currentLocaleKey}`;
      fetchedDataRef.current.add(key);
    },
    [currentLocaleKey],
  );

  // Reset error state on initialization and before any API calls
  useEffect(() => {
    setError(false);
  }, []);

  const { isLoading: isUserLoading, data: fetchedUser } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    staleTime: 0,
    enabled: isAuthenticated,
  });

  // Update user store when data is fetched (declarative approach)
  useEffect(() => {
    if (fetchedUser) {
      setUser(mapUserData(fetchedUser));
    }
  }, [fetchedUser, setUser]);

  useEffect(() => {
    setIsUserLoading(isUserLoading);
  }, [isUserLoading]);

  // Tie analytics events to the signed-in user (cleared on logout) instead of sending the ID as a param
  useEffect(() => {
    setAnalyticsUserId(appUser?.id ? String(appUser.id) : null);
  }, [appUser?.id]);

  const { data: cities } = useQuery({
    queryKey: ['cities', appUser?.locale, selectedLanguage?.code],
    queryFn: () => fetchCities(appUser?.locale ?? 'GR', selectedLanguage?.code ?? 'en'),
    enabled: [!!selectedLanguage?.code, !!appUser?.locale].every(Boolean),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (cities !== undefined) {
      setCities(cities);
    }
  }, [cities]);

  const { mutate: getEventSettings, isPending: eventSettingsLoading } = useMutation({
    mutationFn: fetchEventSettings,
    onSuccess: (result: EventSettingsResponse | null) => {
      if (result !== null) {
        const eventSettings = mapEventSettings(result);
        setEventSettings({ eventSettings });
      }
      // null means RESPONSE_TOO_LARGE — MMKV-persisted eventSettings already in store
      markAsFetched('eventSettings');
      inFlightCallsRef.current.delete('eventSettings');
    },
    onError: (error) => {
      markAsFetched('eventSettings');
      inFlightCallsRef.current.delete('eventSettings');
    },
  });
  const { mutate: fetchFavourites } = useMutation({
    mutationFn: getFavourites,
    onSuccess: (favourites: number[]) => {
      const normalized = mapFavourites(favourites);
      setFavourites(normalized);
      markAsFetched('favourites');
      inFlightCallsRef.current.delete('favourites');
    },
    onError: (error) => {
      markAsFetched('favourites');
      inFlightCallsRef.current.delete('favourites');
    },
  });
  const { mutate: getEventGroups, isPending: eventGroupsLoading } = useMutation({
    mutationFn: fetchEventGroups,
    retry: shouldRetryApiMutation,
    retryDelay: getApiMutationRetryDelay,
    onSuccess: (result: EventGroupResponse) => {
      const mappedEvents = mapEventGroups(result);
      const mappedCategories = mapCategoriesData(result.categories, result.categoryRelations, result.groups);
      const mappedSubCategories = mapSubCategoriesData(result.categoryRelations);
      const filteredTags = filterTagsWithEvents(result.tags, result.groups);
      setEventGroupData({
        events: mappedEvents,
        categories: mappedCategories,
        subCategories: mappedSubCategories,
        tags: filteredTags,
      });
      markAsFetched('eventGroups');
      fetchFavourites();
      inFlightCallsRef.current.delete('eventGroups');
    },
    onError: (error) => {
      logEvent('get_event_groups_failed', formatApiErrorParams(error));
      setError(true);
      logEvent('home_screen_error_shown', { source: 'get_event_groups' });
      markAsFetched('eventGroups');
      inFlightCallsRef.current.delete('eventGroups');
    },
  });
  const { mutate: sendNotificationToken } = useMutation({
    mutationFn: sendFcmToken,
    onSuccess: (result: any) => {},
    onError: () => {},
  });
  const { mutate: deleteNotificationToken } = useMutation({
    mutationFn: deleteFcmToken,
    onSuccess: (result: any) => {},
    onError: () => {},
  });
  const { mutate: getVenues, isPending: venuesLoading } = useMutation({
    mutationFn: fetchVenues,
    retry: shouldRetryApiMutation,
    retryDelay: getApiMutationRetryDelay,
    onSuccess: (result) => {
      const { venueAreas, venueCities, venues } = mapVenueData(result);
      setVenueData({
        venues,
        venueCities,
        venueAreas,
      });
      markAsFetched('venues');
      inFlightCallsRef.current.delete('venues');
    },
    onError: (error) => {
      logEvent('get_venues_failed', formatApiErrorParams(error));
      setError(true);
      logEvent('home_screen_error_shown', { source: 'get_venues' });
      markAsFetched('venues');
      inFlightCallsRef.current.delete('venues');
    },
  });
  const { mutate: getHomeEvents, isPending: homeEventsLoading } = useMutation({
    mutationFn: fetchHomeEvents,
    retry: shouldRetryApiMutation,
    retryDelay: getApiMutationRetryDelay,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
      markAsFetched('homeEvents');
      inFlightCallsRef.current.delete('homeEvents');
    },
    onError: (error) => {
      logEvent('get_home_events_failed', formatApiErrorParams(error));
      setError(true);
      logEvent('home_screen_error_shown', { source: 'get_home_events' });
      markAsFetched('homeEvents');
      inFlightCallsRef.current.delete('homeEvents');
    },
  });
  const { mutate: getCarouselEvents, isPending: carouselEventsLoading } = useMutation({
    mutationFn: fetchCarouselEvents,
    retry: shouldRetryApiMutation,
    retryDelay: getApiMutationRetryDelay,
    onSuccess: (result: CarouselResponse[]) => {
      setCarouselEvents(mapCarouselEventData(result));
      markAsFetched('carouselEvents');
      inFlightCallsRef.current.delete('carouselEvents');
    },
    onError: (error) => {
      markAsFetched('carouselEvents');
      inFlightCallsRef.current.delete('carouselEvents');
    },
  });
  const { mutate: getHomeKeywords, isPending: keywordsLoading } = useMutation({
    mutationFn: fetchKeywords,
    onSuccess: (result: KeywordResponse) => {
      setKeywords(mapKeywordsData(result));
      markAsFetched('homeKeywords');
      inFlightCallsRef.current.delete('homeKeywords');
    },
    onError: (error) => {
      markAsFetched('homeKeywords');
      inFlightCallsRef.current.delete('homeKeywords');
    },
  });
  const { mutate: getSearchTiles } = useMutation({
    mutationFn: fetchSearchTiles,
    onSuccess: (result) => {
      setSearchTiles(mapSearchTilesData(result ?? []));
      markAsFetched('searchTiles');
      inFlightCallsRef.current.delete('searchTiles');
    },
    onError: (error) => {
      markAsFetched('searchTiles');
      inFlightCallsRef.current.delete('searchTiles');
    },
  });
  const { mutate: getHomeVenues, isPending: homeVenuesLoading } = useMutation({
    mutationFn: fetchHomeVenues,
    onSuccess: (result: HomeVenueResponse) => {
      setHomeVenues(mapHomeVenueData(result));
      markAsFetched('homeVenues');
      inFlightCallsRef.current.delete('homeVenues');
    },
    onError: (error) => {
      markAsFetched('homeVenues');
      inFlightCallsRef.current.delete('homeVenues');
    },
  });
  const { mutateAsync: getAuthCookie } = useMutation({
    mutationFn: getUserCookie,
    retry: 5,
    retryDelay: (attemptIndex) => {
      const delay = Math.min(1000 * 2 ** attemptIndex, 10000);
      return delay;
    },
    onSuccess: (cookie: string) => {
      // Centrally fetch favourites after cookie is set (declarative approach)
      fetchFavourites();
    },
    onError: (error) => {
      logEvent('auth_cookie_fetch_failed', formatApiErrorParams(error));
    },
  });
  const { getNotificationsCount } = useGetNotificationCount();
  // Single effect to handle all API calls - prevents duplicate calls
  useEffect(() => {
    // Wait for language to be set - check if code is falsy (undefined, null, or empty string)
    if (!selectedLanguage?.code) {
      return;
    }

    if (!hasBeenFetched('homeVenues') && !inFlightCallsRef.current.has('homeVenues')) {
      inFlightCallsRef.current.add('homeVenues');
      getHomeVenues();
    }

    if (!hasBeenFetched('homeEvents') && !inFlightCallsRef.current.has('homeEvents')) {
      inFlightCallsRef.current.add('homeEvents');
      getHomeEvents();
    }

    if (!hasBeenFetched('carouselEvents') && !inFlightCallsRef.current.has('carouselEvents')) {
      inFlightCallsRef.current.add('carouselEvents');
      getCarouselEvents();
    }

    if (!hasBeenFetched('homeKeywords') && !inFlightCallsRef.current.has('homeKeywords')) {
      inFlightCallsRef.current.add('homeKeywords');
      getHomeKeywords();
    }

    if (!hasBeenFetched('searchTiles') && !inFlightCallsRef.current.has('searchTiles')) {
      inFlightCallsRef.current.add('searchTiles');
      getSearchTiles();
    }

    if (!hasBeenFetched('venues') && !inFlightCallsRef.current.has('venues')) {
      inFlightCallsRef.current.add('venues');
      getVenues();
    }

    if (!hasBeenFetched('eventGroups') && !inFlightCallsRef.current.has('eventGroups')) {
      inFlightCallsRef.current.add('eventGroups');
      getEventGroups();
    }

    if (!hasBeenFetched('eventSettings') && !inFlightCallsRef.current.has('eventSettings')) {
      inFlightCallsRef.current.add('eventSettings');
      getEventSettings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLocaleKey, selectedLanguage?.code]);

  useEffect(() => {
    if (isAuthenticated && appUser?.id && selectedCountry) {
      setNotificationId(appUser?.id);
      getNotificationsCount({ userId: appUser?.id });
    } else if (!isAuthenticated && visitorNotificationId && selectedCountry) {
      setNotificationId(visitorNotificationId);
      getNotificationsCount({ userId: visitorNotificationId, lastMenuOpenedAt: guestLastMenuOpenedAt });
    }
  }, [isAuthenticated, appUser?.id, visitorNotificationId, selectedCountry, guestLastMenuOpenedAt]);

  // Ask FCM for the current token and replace the stored one if it rotated
  // (reinstall/restore/OS update). The effect below re-registers it whenever fcmToken changes.
  const syncFcmToken = useCallback(
    async (refreshedToken?: string) => {
      try {
        const token = refreshedToken ?? (await getToken(getMessaging()));
        const { fcmToken: storedToken, notificationId: currentNotificationId } = useNotificationsStore.getState();
        if (!token || token === storedToken) {
          return;
        }
        if (storedToken && currentNotificationId) {
          deleteNotificationToken({ userId: currentNotificationId, fcmToken: storedToken });
        }
        setFcmToken(token);
      } catch (error) {
        // Firebase messaging may be unavailable (e.g. HMS-only devices)
        console.warn('[FCM] Failed to sync token:', error);
      }
    },
    [deleteNotificationToken, setFcmToken],
  );

  // Verify the token on cold start and listen for FCM rotations while the app is running
  useEffect(() => {
    if (!hasAcceptedNotifications) {
      return;
    }
    let isMounted = true;
    checkNotifications()
      .then(({ status }) => {
        if (isMounted && status === 'granted') {
          syncFcmToken();
        }
      })
      .catch(() => {});

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onTokenRefresh(getMessaging(), (token) => {
        syncFcmToken(token);
      });
    } catch (error) {
      console.warn('[FCM] Failed to subscribe to token refresh:', error);
    }

    return () => {
      isMounted = false;
      unsubscribe?.();
    };
  }, [hasAcceptedNotifications, syncFcmToken]);

  // Send FCM token to backend when available
  useEffect(() => {
    if (isAuthenticated && appUser?.id && fcmToken && selectedCountry && selectedLanguage) {
      sendNotificationToken({
        userId: appUser?.id,
        fcmToken: fcmToken,
      });
    } else if (!isAuthenticated && visitorNotificationId && fcmToken && selectedCountry && selectedLanguage) {
      sendNotificationToken({
        userId: visitorNotificationId,
        fcmToken: fcmToken,
      });
    }
  }, [isAuthenticated, appUser?.id, fcmToken, selectedCountry, selectedLanguage]);

  useEffect(() => {
    // Check initial notification status
    const checkInitialStatus = async () => {
      const { status } = await checkNotifications();
      if (status === 'denied' || status === 'blocked') {
        // User returned from settings!
        // Delete their fcm token
        if (fcmToken) {
          deleteNotificationToken({ userId: notificationId, fcmToken: fcmToken });
        }
        setFcmToken(null);
        setHasAcceptedNotifications(false);
        return;
      }

      // Only set up FCM token if user has accepted notifications in app AND system permission is granted
      if (hasAcceptedNotifications && status === 'granted') {
        // User returned from settings, or the token may have rotated while backgrounded.
        // Always ask FCM and replace the stored token if it changed
        await syncFcmToken();
        return;
      }

      // If user has NOT accepted notifications in app but system permission is granted, delete token
      if (!hasAcceptedNotifications && status === 'granted' && fcmToken) {
        deleteNotificationToken({ userId: notificationId, fcmToken: fcmToken });
        setFcmToken(null);
        return;
      }
    };

    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      // Check if permissions were enabled
      if (nextAppState === 'active') {
        checkInitialStatus();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [hasAcceptedNotifications, fcmToken, notificationId, syncFcmToken]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        // force manual rehydration for both stores
        await useAuthStore?.persist?.rehydrate?.();
        await useUserStore?.persist?.rehydrate?.();

        // Fetch notification count when app comes to foreground
        if (notificationId) {
          const { isAuthenticated: currentlyAuth } = useAuthStore.getState();
          const { guestLastMenuOpenedAt: lastMenuOpened } = useNotificationsStore.getState();
          getNotificationsCount({
            userId: notificationId,
            lastMenuOpenedAt: currentlyAuth ? undefined : lastMenuOpened,
          });
        }

        // Check if we need to fetch/renew the auth cookie
        // This handles cases where the cookie is missing or was never fetched
        const {
          tokens: currentTokens,
          isAuthenticated: currentlyAuthenticated,
          authCookie: currentAuthCookie,
        } = useAuthStore.getState();

        // Only fetch cookie if:
        // 1. User is authenticated
        // 2. Has access token
        // 3. Cookie is missing (undefined or null)
        // Note: We don't refetch on token refresh because the backend doesn't accept refreshed tokens
        // The existing cookie remains valid even after token refresh (it's session-based)
        const needsCookieFetch = !currentAuthCookie && currentlyAuthenticated && currentTokens?.accessToken;

        if (needsCookieFetch && !cookieFetchInProgressRef.current) {
          cookieFetchInProgressRef.current = true;

          try {
            // Wait for any ongoing token refresh to complete
            await waitForRefresh();

            // Get the latest tokens after waiting
            const latestTokens = useAuthStore.getState().tokens;
            if (latestTokens?.accessToken) {
              const cookie = await getAuthCookie({
                AccessToken: latestTokens.accessToken,
                IdToken: latestTokens.idToken,
                RefreshToken: latestTokens.refreshToken,
              });

              setAuthCookie(cookie);
              lastFetchedAccessTokenRef.current = latestTokens.accessToken;
            }
          } catch (error) {
            // Don't retry immediately - will retry on next foreground event
          } finally {
            cookieFetchInProgressRef.current = false;
          }
        }
      }
    });

    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notificationId]);

  // This effect ONLY fetches cookie when missing (on login or app start)
  // It does NOT depend on accessToken to avoid race conditions during token refresh
  useEffect(() => {
    // Clear refs when logged out
    if (!isAuthenticated) {
      lastFetchedAccessTokenRef.current = null;
      cookieFetchInProgressRef.current = false;
      return;
    }

    // Get current state from store
    const { authCookie: currentCookie, tokens: currentTokens } = useAuthStore.getState();

    // Skip if we already have a cookie or already fetching
    if (currentCookie || cookieFetchInProgressRef.current) {
      return;
    }

    // Skip if no tokens available
    if (!currentTokens?.accessToken) {
      return;
    }

    // Mark as in progress to prevent concurrent fetches
    cookieFetchInProgressRef.current = true;

    const fetchAuthCookie = async () => {
      try {
        // Wait for any ongoing token refresh to complete
        await waitForRefresh();

        // Get the latest state after waiting
        const latestState = useAuthStore.getState();

        // Double-check cookie doesn't exist (another effect might have fetched it)
        if (latestState.authCookie) {
          return;
        }

        if (latestState.tokens?.accessToken) {
          const cookie = await getAuthCookie({
            AccessToken: latestState.tokens.accessToken,
            IdToken: latestState.tokens.idToken,
            RefreshToken: latestState.tokens.refreshToken,
          });

          // Success - store the cookie
          setAuthCookie(cookie);
          lastFetchedAccessTokenRef.current = latestState.tokens.accessToken;
        }
      } catch (error) {
        // Don't retry automatically - will retry on next app foreground
        lastFetchedAccessTokenRef.current = null;
      } finally {
        // Reset the in-progress flag
        cookieFetchInProgressRef.current = false;
      }
    };

    fetchAuthCookie();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    const loading =
      eventGroupsLoading ||
      homeEventsLoading ||
      keywordsLoading ||
      venuesLoading ||
      homeVenuesLoading ||
      carouselEventsLoading ||
      eventSettingsLoading;

    setLoading(loading);

    // Update refetching status based on loading state
    if (!loading && isRefetching) {
      setIsRefetching(false);
      setIsRefetchingStore(false);
    }
  }, [
    eventGroupsLoading,
    homeEventsLoading,
    keywordsLoading,
    venuesLoading,
    homeVenuesLoading,
    carouselEventsLoading,
    isRefetching,
    eventSettingsLoading,
  ]);

  useEffect(() => {
    const unsubscribe = onMessage(getMessaging(), async (remoteMessage) => {
      const { isAuthenticated: currentlyAuth } = useAuthStore.getState();
      const { guestLastMenuOpenedAt: lastMenuOpened } = useNotificationsStore.getState();
      getNotificationsCount({
        userId: notificationId,
        lastMenuOpenedAt: currentlyAuth ? undefined : lastMenuOpened,
      });
    });

    return unsubscribe;
  }, []);

  const refetchAllData = useCallback(() => {
    setIsRefetching(true);
    setIsRefetchingStore(true);
    setError(false);
    getHomeVenues();
    getHomeEvents();
    getCarouselEvents();
    getHomeKeywords();
    getSearchTiles();
    getVenues();
    getEventGroups();
    getEventSettings();

    if (isAuthenticated && appUser?.id && !notificationId) {
      setNotificationId(appUser?.id);
      getNotificationsCount({ userId: appUser?.id });
    } else if (notificationId) {
      getNotificationsCount({
        userId: notificationId,
        lastMenuOpenedAt: isAuthenticated ? undefined : guestLastMenuOpenedAt,
      });
    } else if (visitorNotificationId) {
      getNotificationsCount({ userId: visitorNotificationId, lastMenuOpenedAt: guestLastMenuOpenedAt });
    }
  }, [
    isAuthenticated,
    appUser?.id,
    notificationId,
    visitorNotificationId,
    guestLastMenuOpenedAt,
    getHomeVenues,
    getHomeEvents,
    getCarouselEvents,
    getHomeKeywords,
    getSearchTiles,
    getVenues,
    getEventGroups,
    getNotificationsCount,
    setNotificationId,
    setError,
  ]);

  // Register the refetch function in the store
  useEffect(() => {
    setRefetchAllData(refetchAllData);
  }, [refetchAllData, setRefetchAllData]);

  return { user: appUser, refetchAllData, isRefetching };
};

export default useInitialize;
