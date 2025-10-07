import { useEffect, useCallback, useRef, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { fetchUser, getUserCookie } from '@api';
import { useAuthStore, useEventStore, useUserStore, useNotificationsStore } from '@store';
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
import { getCount } from '../api/notifications';

import {
  CarouselResponse,
  EventGroupResponse,
  EventSettingsResponse,
  HomeEventEntity,
  HomeVenueResponse,
  KeywordResponse,
} from '../types/events';
import { AppState } from 'react-native';
import { useFavourites } from './useFavourites';

const useInitialize = () => {
  const { user: appUser, setUser, selectedLanguage, selectedCountry } = useUserStore();
  const { tokens, isAuthenticated, authCookie, setAuthCookie } = useAuthStore();
  const { notificationId, visitorNotificationId, setNotificationId, setUnreadNotifications } = useNotificationsStore();
  const {
    setHomeVenues,
    setLoading,
    setError,
    setHomeEvents,
    setCarouselEvents,
    setKeywords,
    setEventGroupData,
    setVenueData,
    setEvents,
  } = useEventStore();

  const [isRefetching, setIsRefetching] = useState(false);

  // Track which language/country combinations we've already fetched
  const fetchedDataRef = useRef(new Set<string>());
  const lastNotificationUserIdRef = useRef<string | null>(null);
  const prevLocaleKeyRef = useRef<string | null>(null);

  const currentLocaleKey = useMemo(
    () => `${selectedLanguage?.code || 'default'}-${selectedCountry || 'default'}`,
    [selectedLanguage, selectedCountry],
  );

  // Clear the cache when locale changes
  useEffect(() => {
    if (prevLocaleKeyRef.current && prevLocaleKeyRef.current !== currentLocaleKey) {
      fetchedDataRef.current.clear();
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
    console.log('Resetting error state on initialization');
    setError(false);
  }, []);
  // Track if we've already attempted to load favourites
  const favouritesAttemptedRef = useRef(false);

  // Only load favourites when authenticated, authCookie is available, and not already attempted
  // This is crucial for Huawei devices where timing differs
  const shouldLoadFavourites = isAuthenticated && !!authCookie && !favouritesAttemptedRef.current;

  const {} = useFavourites({
    autoLoad: shouldLoadFavourites,
  });

  // Mark as attempted when we try to load favourites
  useEffect(() => {
    if (shouldLoadFavourites) {
      favouritesAttemptedRef.current = true;
    }
  }, [shouldLoadFavourites]);

  // Reset tracking when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      favouritesAttemptedRef.current = false;
    }
  }, [isAuthenticated]);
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
      const currentEvents = useEventStore?.getState()?.events;
      const updatedEvents = mapEventSettings({ events: currentEvents, eventsSettings: result });
      setEvents({ events: updatedEvents });
      markAsFetched('eventSettings');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('eventSettings');
    },
  });
  const { mutate: getEventGroups, isLoading: eventGroupsLoading } = useMutation({
    mutationFn: fetchEventGroups,
    onSuccess: (result: EventGroupResponse) => {
      const mappedEvents = mapEventGroups(result);
      const mappedCategories = mapCategoriesData(result.categories, result.categoryRelations);
      const mappedSubCategories = mapSubCategoriesData(result.categoryRelations);
      setEventGroupData({
        events: mappedEvents,
        categories: mappedCategories,
        subCategories: mappedSubCategories,
        tags: result.tags,
      });
      markAsFetched('eventGroups');
      getEventSettings();
    },
    onError: (error) => {
      setError(true);
      markAsFetched('eventGroups');
    },
  });
  const { mutate: getNotificationsCount } = useMutation({
    mutationFn: getCount,
    onSuccess: (result: any) => {
      setUnreadNotifications(result?.unreadCount);
    },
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
    },
    onError: (error) => {
      setError(true);
      markAsFetched('venues');
    },
  });
  const { mutate: getHomeEvents, isLoading: homeEventsLoading } = useMutation({
    mutationFn: fetchHomeEvents,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
      markAsFetched('homeEvents');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('homeEvents');
    },
  });
  const { mutate: getCarouselEvents, isLoading: carouselEventsLoading } = useMutation({
    mutationFn: fetchCarouselEvents,
    onSuccess: (result: CarouselResponse[]) => {
      setCarouselEvents(mapCarouselEventData(result));
      markAsFetched('carouselEvents');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('carouselEvents');
    },
  });
  const { mutate: getHomeKeywords, isLoading: keywordsLoading } = useMutation({
    mutationFn: fetchKeywords,
    onSuccess: (result: KeywordResponse) => {
      setKeywords(mapKeywordsData(result));
      markAsFetched('homeKeywords');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('homeKeywords');
    },
  });
  const { mutate: getHomeVenues, isLoading: homeVenuesLoading } = useMutation({
    mutationFn: fetchHomeVenues,
    onSuccess: (result: HomeVenueResponse) => {
      setHomeVenues(mapHomeVenueData(result));
      markAsFetched('homeVenues');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('homeVenues');
    },
  });
  const { mutate: getAuthCookie, isLoading: cookieLoading } = useMutation({
    mutationFn: getUserCookie,
    onSuccess: (result: string) => {
      setAuthCookie(result);
      markAsFetched('authCookie');
    },
    onError: (error) => {
      setError(true);
      markAsFetched('authCookie');
    },
  });

  // Single effect to handle all API calls - prevents duplicate calls
  useEffect(() => {
    // Only fetch if we haven't already fetched for this locale
    if (!hasBeenFetched('homeVenues')) {
      console.log('Fetching homeVenues, resetting error first');
      setError(false);
      getHomeVenues();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedCountry, hasBeenFetched, currentLocaleKey]);

  useEffect(() => {
    // Only fetch if we haven't already fetched for this locale
    if (!hasBeenFetched('homeEvents')) {
      getHomeEvents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedCountry, hasBeenFetched, currentLocaleKey]);

  useEffect(() => {
    // Only fetch if we haven't already fetched for this locale
    if (!hasBeenFetched('carouselEvents')) {
      getCarouselEvents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedCountry, hasBeenFetched, currentLocaleKey]);

  useEffect(() => {
    // Only fetch if we haven't already fetched for this locale
    if (!hasBeenFetched('homeKeywords')) {
      getHomeKeywords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedCountry, hasBeenFetched, currentLocaleKey]);

  useEffect(() => {
    // Only fetch if we haven't already fetched for this locale
    if (!hasBeenFetched('venues')) {
      getVenues();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedCountry, hasBeenFetched, currentLocaleKey]);

  useEffect(() => {
    // Only fetch if we haven't already fetched for this locale
    if (!hasBeenFetched('eventGroups')) {
      getEventGroups();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedCountry, hasBeenFetched, currentLocaleKey]);

  const getNotificationsCountStable = useCallback((userId: string) => {
    // Prevent multiple calls with the same userId
    if (lastNotificationUserIdRef.current !== userId) {
      lastNotificationUserIdRef.current = userId;
      getNotificationsCount({ userId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isAuthenticated && appUser?.id && !notificationId) {
      setNotificationId(appUser?.id);
      getNotificationsCountStable(appUser?.id);
    } else if (notificationId) {
      getNotificationsCountStable(notificationId);
    } else if (visitorNotificationId) {
      getNotificationsCountStable(visitorNotificationId);
    }
  }, [
    isAuthenticated,
    appUser?.id,
    notificationId,
    visitorNotificationId,
    setNotificationId,
    getNotificationsCountStable,
  ]);


  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'active') {
        // force manual rehydration
        await useUserStore?.persist?.rehydrate?.();
      }
    });

    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isAuthenticated && tokens?.accessToken) {
      getAuthCookie({ AccessToken: tokens?.accessToken, IdToken: tokens?.idToken, RefreshToken: tokens?.refreshToken });
    }
  }, [isAuthenticated, tokens]);

  useEffect(() => {
    const loading =
      eventGroupsLoading ||
      homeEventsLoading ||
      keywordsLoading ||
      venuesLoading ||
      homeVenuesLoading ||
      carouselEventsLoading;

    setLoading(loading);

    // Update refetching status based on loading state
    if (!loading && isRefetching) {
      setIsRefetching(false);
    }
  }, [
    eventGroupsLoading,
    homeEventsLoading,
    keywordsLoading,
    venuesLoading,
    homeVenuesLoading,
    carouselEventsLoading,
    isRefetching,
  ]);

  const refetchAllData = () => {
    setIsRefetching(true);
    setError(false);
    getHomeVenues();
    getHomeEvents();
    getCarouselEvents();
    getHomeKeywords();
    getVenues();
    getEventGroups();

    if (isAuthenticated && appUser?.id && !notificationId) {
      setNotificationId(appUser?.id);
      getNotificationsCount({ userId: appUser?.id });
    } else if (notificationId) {
      getNotificationsCount({ userId: notificationId });
    } else if (visitorNotificationId) {
      getNotificationsCount({ userId: visitorNotificationId });
    }
  };

  return { user: appUser, refetchAllData, isRefetching };
};

export default useInitialize;
