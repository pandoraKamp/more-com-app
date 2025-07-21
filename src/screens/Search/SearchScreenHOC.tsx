import React, { useCallback, useEffect, useMemo } from 'react';
import { Dimensions, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useMutation } from '@tanstack/react-query';

import useEventStore from '../../store/useEventsStore';
import { fetchEventGroups, fetchHomeVenues, fetchVenues } from '../../api/home';
import {
  mapCategoriesData,
  mapEventGroups,
  mapHomeVenueData,
  mapSubCategoriesData,
  mapVenueData,
} from '../../mappings/getEvents';

import SearchEmptyState from './EmptyState';
import SearchLandingScreen from './SearchLandingScreen';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import Container from '@components/Container';

import { Theme } from '@theme';

const SearchScreenHOC = () => {
  const tabBarHeight = useBottomTabBarHeight();
  const { width: screenWidth } = Dimensions.get('window');
  const {
    venues,
    homeVenues,
    categories,
    setEvents,
    setCategories,
    setHomeVenues,
    setVenues,
    setSubCategories,
    setTags,
    setCities,
    setAreas,
  } = useEventStore();
  const { mutate: getEventGroups, isLoading: categoriesLoading } = useMutation({
    mutationFn: fetchEventGroups,
    onSuccess: (result) => {
      setEvents(mapEventGroups(result));
      setCategories(mapCategoriesData(result.categories, result.categoryRelations));
      setSubCategories(mapSubCategoriesData(result.categoryRelations));
      setTags(result.tags);
      console.log('groups successs');
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: getHomeVenues, isLoading: venuesLoading } = useMutation({
    mutationFn: fetchHomeVenues,
    onSuccess: (result) => {
      console.log('home venues successs');
      setHomeVenues(mapHomeVenueData(result));
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: getVenues } = useMutation({
    mutationFn: fetchVenues,
    onSuccess: (result) => {
      console.log('venues successs');
      const { venueAreas, venueCities, venues } = mapVenueData(result);
      setVenues(venues);
      setAreas(venueAreas);
      setCities(venueCities);
    },
    onError: (err) => {
      console.log({ err });
    },
  });

  const loading = useMemo(() => categoriesLoading || venuesLoading, [categoriesLoading, venuesLoading]);

  useEffect(() => {
    if (categories.ids.length === 0) getEventGroups();
  }, [categories]);

  useEffect(() => {
    if (homeVenues.ids.length === 0) getHomeVenues();
  }, [homeVenues]);

  useEffect(() => {
    if (venues.ids.length === 0) getVenues();
  }, [venues]);

  useFocusEffect(
    useCallback(() => {
      Intercom.setLauncherVisibility(Visibility.VISIBLE);
      Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
      return () => Intercom.setLauncherVisibility(Visibility.GONE);
    }, []),
  );

  const hasCategories = useMemo(() => categories.ids.length > 1, [categories]);

  const TileSkeleton = useMemo(
    () => () => {
      return (
        <View style={[styles.tile, { maxWidth: screenWidth / 2 - 16 - 4, height: 66 }]}>
          <SkeletonContent
            containerStyle={{ flex: 1 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[{ key: 'title', width: 73, height: 18, borderRadius: 4 }]}
          />
        </View>
      );
    },
    [],
  );

  if (loading) {
    return (
      <Container>
        <FlatList
          data={Array.from({ length: 12 }).map((_, i) => i.toString())}
          keyExtractor={(item) => item}
          numColumns={2}
          renderItem={() => <TileSkeleton />}
          columnWrapperStyle={{ justifyContent: 'space-between' }}
          ListHeaderComponent={() => (
            <SkeletonContent
              containerStyle={{ flex: 1 }}
              boneColor={Theme.colors.grey[600]}
              isLoading={true}
              layout={[
                { key: 'spacer_1', width: 0, height: 32, borderRadius: 4 },
                { key: 'title', width: screenWidth - 32, height: 32, borderRadius: 4 },
                { key: 'spacer_2', width: 0, height: 24, borderRadius: 4 },
                { key: 'subtitle', width: 134, height: 20, borderRadius: 4 },
                { key: 'spacer_3', width: 0, height: 24, borderRadius: 4 },
              ]}
            />
          )}
        />
      </Container>
    );
  }

  if (!hasCategories) {
    return <SearchEmptyState />;
  }

  return (
    <View style={styles.container}>
      <SearchLandingScreen />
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
  tile: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
});

export default SearchScreenHOC;
