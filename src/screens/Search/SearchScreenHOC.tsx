import React, { useCallback, useEffect, useMemo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

import useEventStore from '../../store/useEventsStore';

import SearchEmptyState from './EmptyState';
import SearchLandingScreen from './SearchLandingScreen';

import { Theme } from '@theme';
import { useMutation } from '@tanstack/react-query';
import { fetchEventGroups, fetchHomeVenues } from '../../api/home';
import { mapCategoriesData, mapEventGroups, mapHomeVenueData, mapSubCategoriesData } from '../../mappings/getEvents';

const SearchScreenHOC = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const { homeVenues, categories, setEvents, setCategories, setHomeVenues, setSubCategories, setTags } =
    useEventStore();
  const { mutate: getEventGroups, isLoading: categoriesLoading } = useMutation({
    mutationFn: fetchEventGroups,
    onSuccess: (result) => {
      setEvents(mapEventGroups(result));
      setCategories(mapCategoriesData(result.categories, result.categoryRelations));
      setSubCategories(mapSubCategoriesData(result.categoryRelations));
      setTags(result.tags);
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: getHomeVenues, isLoading: venuesLoading } = useMutation({
    mutationFn: fetchHomeVenues,
    onSuccess: (result) => {
      setHomeVenues(mapHomeVenueData(result));
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const loading = useMemo(() => categoriesLoading || venuesLoading, [categoriesLoading, venuesLoading]);

  useEffect(() => {
    if (categories.ids.length === 0) getEventGroups();
    if (homeVenues.ids.length === 0) getHomeVenues();
  }, [categories, homeVenues]);

  useFocusEffect(
    useCallback(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
    }, []),
  );

  const hasCategories = categories.ids.length > 1;

  return (
    <View style={styles.container}>
      {loading || hasCategories ? <SearchLandingScreen loading={loading} /> : <SearchEmptyState />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Theme.colors.grey[300],
  },
  centered: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.grey[300],
  },
});

export default SearchScreenHOC;
