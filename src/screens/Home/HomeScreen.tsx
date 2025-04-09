import { useEffect, useMemo } from 'react';
import { Theme } from '@theme';
import { Text, SafeAreaView, StyleSheet, View, TouchableOpacity, SectionList } from 'react-native';
import { useT } from '@transifex/react';

import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import FilterChips from './FilterChips';
import HomeCarousel from './HomeCarousel';
import HomeSection from './HomeSection';

const HomeScreen = () => {
  const t = useT();
  const { categories, events, fetchData, loading, error } = useEventStore((state) => ({
    categories: state.categories,
    events: state.events,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));

  const carouselEvents = events.ids.filter((eventId) => events.entities[eventId].isCampaign);
  const popularEvents = events.ids.filter((eventId) => events.entities[eventId].isPopular);
  const featuredEvents = events.ids.filter((eventId) => events.entities[eventId].isFeatured);
  const recentlyAddedEvents = events.ids.filter((eventId) => events.entities[eventId].isRecentlyAdded);
  const favouriteEvents = [201, 202, 204];

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const SectionListHeader = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={23} />
          <View style={styles.header}>
            <Text style={styles.title}>{t('Welcome to more.com')}</Text>
            <View style={styles.row}>
              <Text style={styles.subtitle}>{t('Events in ')}</Text>
              <TouchableOpacity>
                <Text style={[styles.subtitle, { textDecorationLine: 'underline' }]}>{t('Greece')}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Spacer spacing={24} />
          <FilterChips />
        </>
      );
    },
    [],
  );
  
  const renderSectionHeader = useMemo(
    () =>
      ({ title, id }: { title: string; id: string }) => {
        return id === 'carousel' ? null : (
          <>
            <Spacer spacing={24} />
            <Text style={styles.sectionTitle}>{t(title)}</Text>
            <Spacer spacing={16} />
          </>
        );
      },
    [],
  );

  const renderCarousel = useMemo(
    () => () => {
      return <HomeCarousel campaignEvents={carouselEvents} />;
    },
    [carouselEvents],
  );

  const renderItem = useMemo(
    () =>
      ({ events }: { events: any }) => {
        return <HomeSection sectionEvents={events} favorites={favouriteEvents} />;
      },
    [],
  );

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: Theme.colors.grey[300] }}>
        <SectionList
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          sections={[
            { id: 'carousel', title: '', data: [''] },
            { id: 'popular', title: t('Popular'), data: [''], events: popularEvents },
            { id: 'featured', title: t('Featured'), data: featuredEvents },
            { id: 'recently_added', title: t('Recently Added'), data: recentlyAddedEvents },
            { id: 'theatre', title: t('Theatre'), data: [''] },
            { id: 'music', title: t('Music'), data: [''] },
            { id: 'cinema', title: t('Cinema'), data: [''] },
          ]}
          renderItem={({ section: { events, id } }) => (id === 'carousel' ? renderCarousel() : renderItem({ events }))}
          renderSectionHeader={({ section: { id, title } }) => renderSectionHeader({ title, id })}
          ListHeaderComponent={SectionListHeader}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.h6,
    color: Theme.colors.black,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    paddingHorizontal: 16,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
  },
});

export default HomeScreen;
