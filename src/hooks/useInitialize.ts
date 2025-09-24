import { useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { fetchUser } from '@api';
import { useAuthStore, useEventStore, useUserStore, useNotificationsStore } from '@store';
import {
  mapCarouselEventData,
  mapCategoriesData,
  mapEventGroups,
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
  fetchHomeEvents,
  fetchHomeVenues,
  fetchKeywords,
  fetchVenues,
} from '../api/home';
import { getUserCookie } from '../api/auth';
import { getCount } from '../api/notifications';
import { newGuid } from '../helpers/newGuid';

import {
  CarouselResponse,
  EventGroupResponse,
  HomeEventEntity,
  HomeVenueResponse,
  KeywordResponse,
} from '../types/events';
import { AppState } from 'react-native';
import { useFavourites } from './useFavourites';

const useInitialize = () => {
  const { user: appUser, setUser, selectedLanguage, selectedCountry } = useUserStore();
  const { tokens, isAuthenticated, setAuthCookie } = useAuthStore();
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
  } = useEventStore();
  const {} = useFavourites({ autoLoad: true });
  const {} = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
    onError: (err) => {
      console.log('error fetching user');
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
      console.log('event groups success');
    },
    onError: (err) => {
      setError(true);
    },
  });
  const { mutate: getCookie } = useMutation({
    mutationFn: getUserCookie,
    onSuccess: (result: string) => {
      setAuthCookie(result);
    },
    onError: (err) => {
      setError(true);
    },
  });
  const { mutate: getNotificationsCount } = useMutation({
    mutationFn: getCount,
    onSuccess: (result: string) => {
      setUnreadNotifications(result?.unreadCount);
      console.log('unread notifications success');
    },
    onError: (err) => {},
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
      console.log('venues success');
    },
    onError: (err) => {
      setError(true);
    },
  });
  const { mutate: getHomeEvents, isLoading: homeEventsLoading } = useMutation({
    mutationFn: fetchHomeEvents,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
      console.log('home events successs');
    },
    onError: (err) => {
      setError(true);
    },
  });
  const { mutate: getCarouselEvents, isLoading: carouselEventsLoading } = useMutation({
    mutationFn: fetchCarouselEvents,
    onSuccess: (result: CarouselResponse[]) => {
      setCarouselEvents(mapCarouselEventData(result));
      console.log('carousel events successs');
    },
    onError: (err) => {
      setError(true);
    },
  });
  const { mutate: getHomeKeywords, isLoading: keywordsLoading } = useMutation({
    mutationFn: fetchKeywords,
    onSuccess: (result: KeywordResponse) => {
      setKeywords(mapKeywordsData(result));
      console.log('keywords successs');
    },
    onError: (err) => {
      setError(true);
    },
  });
  const { mutate: getHomeVenues, isLoading: homeVenuesLoading } = useMutation({
    mutationFn: fetchHomeVenues,
    onSuccess: (result: HomeVenueResponse) => {
      console.log('home venues successs');
      setHomeVenues(mapHomeVenueData(result));
    },
    onError: (err) => {
      setError(true);
    },
  });

  useEffect(() => {
    getHomeVenues();
  }, [selectedLanguage, selectedCountry]);

  useEffect(() => {
    getHomeEvents();
  }, [selectedLanguage, selectedCountry]);

  useEffect(() => {
    getCarouselEvents();
  }, [selectedLanguage, selectedCountry]);

  useEffect(() => {
    getHomeKeywords();
  }, [selectedLanguage, selectedCountry]);

  useEffect(() => {
    getVenues();
  }, [selectedLanguage, selectedCountry]);

  useEffect(() => {
    getEventGroups();
  }, [selectedLanguage, selectedCountry]);

  useEffect(() => {
    if (isAuthenticated && appUser?.id && !notificationId) {
      setNotificationId(appUser?.id);
      getNotificationsCount({ userId: appUser?.id });
    } else if (notificationId) {
      getNotificationsCount({ userId: notificationId });
    } else if (visitorNotificationId) {
      getNotificationsCount({ userId: visitorNotificationId });
    }
  }, [isAuthenticated, visitorNotificationId, notificationId, appUser]);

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
    setLoading(
      eventGroupsLoading ||
        homeEventsLoading ||
        keywordsLoading ||
        venuesLoading ||
        homeVenuesLoading ||
        carouselEventsLoading,
    );
  }, [eventGroupsLoading, homeEventsLoading, keywordsLoading, venuesLoading, homeVenuesLoading, carouselEventsLoading]);

  const refetchAllData = () => {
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

  return { user: appUser, refetchAllData };
};

export default useInitialize;
