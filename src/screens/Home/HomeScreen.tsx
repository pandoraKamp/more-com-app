import { Theme } from '@theme';
import { Text, SafeAreaView, StyleSheet, View, TouchableOpacity, ScrollView } from 'react-native';

import { useAuthStore } from '../../store/useAuthStore';
import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import FilterChips from './FilterChips';
import { useEffect } from 'react';
import HomeCarousel from './HomeCarousel';

const HomeScreen = () => {
  const { user } = useAuthStore();
  const { categories, events, fetchData, loading, error } = useEventStore((state) => ({
    categories: state.categories,
    events: state.events,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));

  const campaignEvents = events.ids.filter((eventId) => events.entities[eventId].isCampaign);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <SafeAreaView style={styles.safeAreaViewContainer}>
      <Spacer spacing={23} />
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Welcome {user?.name}</Text>
        <View style={styles.row}>
          <Text style={styles.subtitle}>Events in {''}</Text>
          <TouchableOpacity>
            <Text style={[styles.subtitle, { textDecorationLine: 'underline' }]}>Greece</Text>
          </TouchableOpacity>
        </View>
        <Spacer spacing={26} />
        <FilterChips />
        <Spacer spacing={27} />
        <HomeCarousel campaignEvents={campaignEvents} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeAreaViewContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.h6,
    color: '#000000',
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: '#000000',
    lineHeight: 20,
  },
  tile: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    marginHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tileTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
});

export default HomeScreen;
