import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import useEventStore from '../../store/useEventsStore';

import SearchEmptyState from './EmptyState';
import SearchScreen from './SearchScreen';

import { Theme } from '@theme';

const SearchScreenHOC = () => {
  const { categories, fetchData, loading, error } = useEventStore((state) => ({
    categories: state.categories,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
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

  const hasCategories = categories?.ids.length > 1;

  return <View style={styles.container}>{hasCategories ? <SearchScreen /> : <SearchEmptyState />}</View>;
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
