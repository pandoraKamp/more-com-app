import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

import useEventStore from '../../store/useEventsStore';

import SearchEmptyState from './EmptyState';
import SearchLandingScreen from './SearchLandingScreen';

import { Theme } from '@theme';

const SearchScreenHOC = () => {
  const { categories, fetchData, loading, error } = useEventStore((state) => ({
    categories: state.categories,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));

  const tabBarHeight = useBottomTabBarHeight();
  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  const hasCategories = categories?.ids.length > 1;

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (!hasCategories && loading) {
    return (
      <View style={styles.centered}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text>Error: {error}</Text>
      </View>
    );
  }

  return <View style={styles.container}>{hasCategories ? <SearchLandingScreen /> : <SearchEmptyState />}</View>;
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
