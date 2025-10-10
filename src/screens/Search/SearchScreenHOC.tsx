import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import useEventStore from '../../store/useEventsStore';
import SearchLandingScreen from './SearchLandingScreen';
import SearchSkeleton from './SearchSkeleton';

import { Theme } from '@theme';

const SearchScreenHOC = () => {
  const { venues, categories, loading } = useEventStore();
  const { top } = useSafeAreaInsets();
  const hasCategories = useMemo(() => categories.ids.length > 1, [categories]);
  const showSkeleton = loading && venues.ids.length === 0 && !hasCategories;

  if (showSkeleton) {
    return <SearchSkeleton topInset={top} />;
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
});

export default SearchScreenHOC;
