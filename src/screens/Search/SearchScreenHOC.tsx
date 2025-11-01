import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import useEventStore from '../../store/useEventsStore';
import SearchLandingScreen from './SearchLandingScreen';
import SearchSkeleton from './SearchSkeleton';
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { Theme } from '@theme';

const SearchScreenHOC = () => {
  const t = useT();
  const { venues, categories, loading, events, error } = useEventStore();
  const { top } = useSafeAreaInsets();
  const showSkeleton = loading && (venues.ids.length === 0 || events.ids.length === 0 || categories.ids.length === 0);

  if (showSkeleton) {
    return <SearchSkeleton topInset={top} />;
  }

    if (error) {
    return (
      <ErrorScreen
        title={t('Oops! Something went wrong while loading the app.')}
        subtitle={t('Try again in a few seconds or check your connection.')}
      />
    );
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
