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

const useInitialize = () => {
  const { user: appUser, setUser, selectedLanguage } = useUserStore();
  const { tokens, setAuthCookie } = useAuthStore();
  const { notificationId, setNotificationId, setUnreadNotifications } = useNotificationsStore();

  const {
    venues,
    categories,
    events,
    carouselEvents,
    keyWords,
    homeVenues,
    setHomeVenues,
    setLoading,
    setHomeEvents,
    setCarouselEvents,
    setKeywords,
    setEventGroupData,
    setVenueData,
  } = useEventStore();
  const {} = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    onSuccess: (data) => {
      setUser(mapUserData(data));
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
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: getCookie } = useMutation({
    mutationFn: getUserCookie,
    onSuccess: (result: string) => {
      setAuthCookie(result);
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: getNotificationsCount } = useMutation({
    mutationFn: getCount,
    onSuccess: (result: string) => {
      setUnreadNotifications(result?.unreadCount);
    },
    onError: (err) => {
      console.log({ err });
    },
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
      console.log({ err });
    },
  });
  const { mutate: getHomeEvents, isLoading: homeEventsLoading } = useMutation({
    mutationFn: fetchHomeEvents,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
      console.log('home events successs');
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });
  const { mutate: getCarouselEvents, isLoading: carouselEventsLoading } = useMutation({
    mutationFn: fetchCarouselEvents,
    onSuccess: (result: CarouselResponse[]) => {
      setCarouselEvents(mapCarouselEventData(result));
      console.log('carousel events successs');
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });
  const { mutate: getHomeKeywords, isLoading: keywordsLoading } = useMutation({
    mutationFn: fetchKeywords,
    onSuccess: (result: KeywordResponse) => {
      setKeywords(mapKeywordsData(result));
      console.log('keywords successs');
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });
  const { mutate: getHomeVenues, isLoading: homeVenuesLoading } = useMutation({
    mutationFn: fetchHomeVenues,
    onSuccess: (result: HomeVenueResponse) => {
      console.log('home venues successs');
      setHomeVenues(mapHomeVenueData(result));
    },
    onError: (err) => {
      console.log({ err });
    },
  });

  useEffect(() => {
    if (homeVenues.ids.length === 0) getHomeVenues();
  }, [homeVenues, selectedLanguage]);

  useEffect(() => {
    if (events.ids.length === 0) getHomeEvents();
  }, [events, selectedLanguage]);

  useEffect(() => {
    if (carouselEvents.ids.length === 0) getCarouselEvents();
  }, [carouselEvents, selectedLanguage]);

  useEffect(() => {
    if (keyWords.ids.length === 0) getHomeKeywords();
  }, [keyWords, selectedLanguage]);

  useEffect(() => {
    if (venues.ids.length === 0) getVenues();
  }, [venues, selectedLanguage]);

  useEffect(() => {
    if (notificationId) {
      getNotificationsCount({ userId: notificationId });
    } else {
      const newId = newGuid();
      getNotificationsCount({ userId: newId });
      setNotificationId(newId);
    }
  }, [notificationId]);

  // useEffect(() => {
  //   if (tokens)
  //     getCookie({ AccessToken: tokens.accessToken, IdToken: tokens.idToken, RefreshToken: tokens.refreshToken });
  // }, [categories, selectedLanguage]);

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
        carouselEventsLoading ||
        homeVenues.ids.length === 0 ||
        categories.ids.length === 0 ||
        keyWords.ids.length === 0 ||
        events.ids.length === 0 ||
        venues.ids.length === 0 ||
        categories.ids.length === 0,
    );
  }, [
    eventGroupsLoading,
    homeEventsLoading,
    keywordsLoading,
    venuesLoading,
    categories,
    keyWords,
    events,
    venues,
    categories,
    homeVenues,
  ]);
  return { user: appUser };
};

export default useInitialize;
