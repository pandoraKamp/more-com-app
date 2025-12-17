import { useEffect, useCallback, useRef, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { checkNotifications } from 'react-native-permissions';
import { useMutation, useQuery } from '@tanstack/react-query';
import messaging from '@react-native-firebase/messaging';

import { fetchUser, getFavourites, getUserCookie } from '@api';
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
import { logEvent } from '../helpers/analyticsHelper';

const useInitialize = () => {
  const {
    user: appUser,
    setUser,
    selectedLanguage,
    selectedCountry,
    hasAcceptedNotifications,
    setHasAcceptedNotifications,
    hasRespondedToTracking,
    setHasRespondedToTracking,
    hasCompletedOnboarding,
  } = useUserStore();
  const { tokens, isAuthenticated, authCookie, setAuthCookie } = useAuthStore();
  const { notificationId, visitorNotificationId, fcmToken, setFcmToken, setNotificationId, setUnreadNotifications } =
    useNotificationsStore();
  const {
    setHomeVenues,
    setLoading,
    setError,
    setHomeEvents,
    setCarouselEvents,
    setKeywords,
    setEventGroupData,
    setVenueData,
    setEventSettings,
    setRefetchAllData,
    setIsRefetching: setIsRefetchingStore,
    setFavourites,
  } = useEventStore();
  const attRequestedRef = useRef(false);
  // Extract accessToken as a primitive to use in effect dependency
  const accessToken = tokens?.accessToken;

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
    // Safety checks: only show if user has completed onboarding and hasn't responded yet
    if (!attRequestedRef.current && !hasRespondedToTracking && hasCompletedOnboarding) {
      attRequestedRef.current = true;

      // Small delay to ensure app is fully loaded and onboarding screen is dismissed
      const timer = setTimeout(async () => {
        try {
          const status = await requestTrackingPermission(() => {
            // Save that user has responded to the tracking dialog
            setHasRespondedToTracking(true);
          });
          console.log(`📊 [${Platform.OS === 'ios' ? 'ATT' : 'Tracking'}] Permission request completed with status:`, status);
        } catch (error) {
          console.warn(`⚠️ [${Platform.OS === 'ios' ? 'ATT' : 'Tracking'}] Failed to request permission:`, error);
        }
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [hasRespondedToTracking, setHasRespondedToTracking, hasCompletedOnboarding]);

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

  const {} = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    enabled: isAuthenticated && !appUser?.id,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
    onError: () => {
      console.log('error fetching user');
    },
  });
  const { mutate: getEventSettings, isLoading: eventSettingsLoading } = useMutation({
    mutationFn: fetchEventSettings,
    onSuccess: (result: EventSettingsResponse) => {
      const eventSettings = mapEventSettings(result);
      setEventSettings({ eventSettings });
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
  const { mutate: getEventGroups, isLoading: eventGroupsLoading } = useMutation({
    mutationFn: fetchEventGroups,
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
      setError(true);
      markAsFetched('eventGroups');
      inFlightCallsRef.current.delete('eventGroups');
    },
  });
  const { mutate: sendNotificationToken } = useMutation({
    mutationFn: sendFcmToken,
    onSuccess: (result: any) => {
      console.log('FCM token sent successfully', result);
    },
    onError: () => {},
  });
  const { mutate: deleteNotificationToken } = useMutation({
    mutationFn: deleteFcmToken,
    onSuccess: (result: any) => {},
    onError: () => {},
  });
  const { mutate: getVenues, isLoading: venuesLoading } = useMutation({
    mutationFn: fetchVenues,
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
      setError(true);
      markAsFetched('venues');
      inFlightCallsRef.current.delete('venues');
    },
  });
  const { mutate: getHomeEvents, isLoading: homeEventsLoading } = useMutation({
    mutationFn: fetchHomeEvents,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
      markAsFetched('homeEvents');
      inFlightCallsRef.current.delete('homeEvents');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('homeEvents');
      inFlightCallsRef.current.delete('homeEvents');
    },
  });
  const { mutate: getCarouselEvents, isLoading: carouselEventsLoading } = useMutation({
    mutationFn: fetchCarouselEvents,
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
  const { mutate: getHomeKeywords, isLoading: keywordsLoading } = useMutation({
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
  const { mutate: getHomeVenues, isLoading: homeVenuesLoading } = useMutation({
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
      logEvent('auth_cookie_fetch_failed', { error: error?.message || 'unknown_error', user: appUser?.id });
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
      getNotificationsCount({ userId: visitorNotificationId });
    }
  }, [isAuthenticated, appUser?.id, visitorNotificationId, selectedCountry]);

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
      console.log({ status, hasAcceptedNotifications, fcmToken });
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
      if (hasAcceptedNotifications && status === 'granted' && !fcmToken) {
        // User returned from settings!
        // Set up their fcm token
        const token = await messaging().getToken();
        setFcmToken(token);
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
  }, [hasAcceptedNotifications, fcmToken, notificationId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        // force manual rehydration
        await useUserStore?.persist?.rehydrate?.();

        // Fetch notification count when app comes to foreground
        if (notificationId) {
          getNotificationsCount({ userId: notificationId });
        }

        // Retry auth cookie fetch if previous attempt failed
        const { tokens: currentTokens, isAuthenticated: currentlyAuthenticated } = useAuthStore.getState();
        if (
          currentlyAuthenticated &&
          currentTokens?.accessToken &&
          lastFetchedAccessTokenRef.current !== currentTokens.accessToken &&
          !cookieFetchInProgressRef.current
        ) {
          console.log('🔄 Retrying auth cookie fetch on foreground');
          cookieFetchInProgressRef.current = true;

          try {
            await waitForRefresh();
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
            lastFetchedAccessTokenRef.current = null;
          } finally {
            cookieFetchInProgressRef.current = false;
          }
        }
      }
    });

    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notificationId, lastFetchedAccessTokenRef.current]);

  useEffect(() => {
    // Skip if not authenticated or no access token
    if (!isAuthenticated || !accessToken) {
      // Clear the refs when logged out so we fetch again on next login
      if (!isAuthenticated) {
        lastFetchedAccessTokenRef.current = null;
        cookieFetchInProgressRef.current = false;
      }
      return;
    }

    // Prevent duplicate fetches for the same access token (most important check)
    if (lastFetchedAccessTokenRef.current === accessToken) {
      return;
    }

    // Prevent concurrent fetches
    if (cookieFetchInProgressRef.current) {
      return;
    }

    // Mark fetch as in progress to prevent race conditions
    cookieFetchInProgressRef.current = true;

    const fetchAuthCookie = async () => {
      try {
        // Wait for any ongoing token refresh to complete before fetching the cookie
        await waitForRefresh();

        // Get the latest tokens after waiting (in case they were refreshed)
        const latestTokens = useAuthStore.getState().tokens;
        if (latestTokens?.accessToken) {
          const cookie = await getAuthCookie({
            AccessToken: latestTokens.accessToken,
            IdToken: latestTokens.idToken,
            RefreshToken: latestTokens.refreshToken,
          });

          // Success - store the cookie and mark as fetched
          setAuthCookie(cookie);
          lastFetchedAccessTokenRef.current = accessToken ?? null;
        }
      } catch (error) {
        // Error - clear the marker to allow retry on next foreground
        lastFetchedAccessTokenRef.current = null;
      } finally {
        // Reset the in-progress flag after completion
        cookieFetchInProgressRef.current = false;
      }
    };

    fetchAuthCookie();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, accessToken]);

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
    const unsubscribe = messaging().onMessage(async (remoteMessage) => {
      getNotificationsCount({ userId: notificationId });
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
    getVenues();
    getEventGroups();
    getEventSettings();

    if (isAuthenticated && appUser?.id && !notificationId) {
      setNotificationId(appUser?.id);
      getNotificationsCount({ userId: appUser?.id });
    } else if (notificationId) {
      getNotificationsCount({ userId: notificationId });
    } else if (visitorNotificationId) {
      getNotificationsCount({ userId: visitorNotificationId });
    }
  }, [
    isAuthenticated,
    appUser?.id,
    notificationId,
    visitorNotificationId,
    getHomeVenues,
    getHomeEvents,
    getCarouselEvents,
    getHomeKeywords,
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
