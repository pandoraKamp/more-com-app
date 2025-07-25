import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';

import { fetchUser } from '@api';
import { useEventStore, useUserStore } from '@store';
import {
  mapCategoriesData,
  mapEventGroups,
  mapHomeEventData,
  mapHomeVenueData,
  mapKeywordsData,
  mapSubCategoriesData,
  mapVenueData,
} from '../mappings/getEvents';
import { mapUserData } from '../mappings/getUser';
import { fetchEventGroups, fetchHomeEvents, fetchHomeVenues, fetchKeywords, fetchVenues } from '../api/home';

import { EventGroupResponse, HomeEventEntity, HomeVenueResponse, KeywordResponse } from '../types/events';

const useInitialize = () => {
  const { setUser, selectedLanguage } = useUserStore();
  const {
    venues,
    categories,
    events,
    keyWords,
    homeVenues,
    setHomeVenues,
    setLoading,
    setHomeEvents,
    setKeywords,
    setEventGroupData,
    setVenueData,
  } = useEventStore();
  const { data: user } = useMutation({
    mutationFn: fetchUser,
    retry: 2,
    staleTime: 1000 * 60 * 5,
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
    if (!user) fetchUser();
  }, [user, selectedLanguage]);

  useEffect(() => {
    if (homeVenues.ids.length === 0) getHomeVenues();
  }, [homeVenues, selectedLanguage]);

  useEffect(() => {
    if (events.ids.length === 0) getHomeEvents();
  }, [events, selectedLanguage]);

  useEffect(() => {
    if (keyWords.ids.length === 0) getHomeKeywords();
  }, [keyWords, selectedLanguage]);

  useEffect(() => {
    if (venues.ids.length === 0) getVenues();
  }, [venues, selectedLanguage]);

  useEffect(() => {
    if (categories.ids.length === 0) getEventGroups();
  }, [categories, selectedLanguage]);

  useEffect(() => {
    setLoading(
      eventGroupsLoading ||
        homeEventsLoading ||
        keywordsLoading ||
        venuesLoading ||
        homeVenuesLoading ||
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
  return { user };
};

export default useInitialize;
