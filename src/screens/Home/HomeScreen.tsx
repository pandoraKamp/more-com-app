import { useEffect, useMemo } from 'react';
import { Theme } from '@theme';
import { Text, SafeAreaView, StyleSheet, View, TouchableOpacity, SectionList } from 'react-native';
import { useT } from '@transifex/react';

import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import FilterChips from './FilterChips';
import HomeCarousel from './HomeCarousel';
import HomeSection from './HomeSection';
import { MoreIcons } from '@components/icons';
import HomeArtsSection from './HomeArtsSection';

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
  const theatreEvents = events.ids.filter((eventId) => events.entities[eventId].categoryId === 101);
  const musicEvents = events.ids.filter((eventId) => events.entities[eventId].categoryId === 102);
  const cinemaEvents = events.ids.filter((eventId) => events.entities[eventId].categoryId === 111);
  const favouriteEvents = [201, 202, 204];
  const artSections = ['theatre', 'music', 'cinema'];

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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingRight: 10 }}>
              <Text style={styles.sectionTitle}>{t(title)}</Text>
              {artSections.includes(id) ? (
                <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text
                    style={{
                      color: Theme.colors.purple[500],
                      fontFamily: Theme.fonts.fontFamily.semibold,
                      fontSize: Theme.fonts.fontSize.body2,
                      lineHeight: 16,
                    }}
                  >
                    {t('See all')}
                  </Text>
                  <Spacer spacing={8} horizontal />
                  <MoreIcons name="chevron-right" size={20} color={Theme.colors.purple[500]} />
                </TouchableOpacity>
              ) : null}
            </View>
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
      ({ id, events }: { id: string; events: any }) => {
        return artSections.includes(id) ? (
          <HomeArtsSection sectionEvents={events} favorites={favouriteEvents} />
        ) : (
          <HomeSection sectionEvents={events} favorites={favouriteEvents} />
        );
      },
    [],
  );

  const SectionListFooter = useMemo(
    () => () => {
      return <Spacer spacing={82} />;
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
            { id: 'featured', title: t('Featured'), data: [''], events: featuredEvents },
            { id: 'recently_added', title: t('Recently Added'), data: [''], events: recentlyAddedEvents },
            { id: 'theatre', title: t('Theatre'), data: [''], events: theatreEvents },
            { id: 'music', title: t('Music'), data: [''], events: musicEvents },
            { id: 'cinema', title: t('Cinema'), data: [''], events: cinemaEvents },
          ]}
          renderItem={({ section: { events, id } }) =>
            id === 'carousel' ? renderCarousel() : renderItem({ id, events })
          }
          renderSectionHeader={({ section: { id, title } }) => renderSectionHeader({ title, id })}
          ListHeaderComponent={SectionListHeader}
          ListFooterComponent={SectionListFooter}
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
    fontFamily: Theme.fonts.fontFamily.semibold,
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
