import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text, SafeAreaView, View, SectionList } from 'react-native';
import { useT } from '@transifex/react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import FastImage from 'react-native-fast-image';

import { useUserStore, useEventStore } from '@store';

import Spacer from '@components/Spacer';
import HomeCarousel from './HomeCarousel';
import HomeSection from './HomeSection';
import HomeArtsSection from './HomeArtsSection';
import HomeBanner from './HomeBanner';
import CountrySelectModal from './CountrySelectModal';
import HomeHeader from './HomeHeader';
import HomeSectionHeader from './HomeSectionHeader';

import { Theme } from '@theme';
import { artSections, countries } from '../../constants/home';

const HomeScreen = () => {
  const t = useT();
  const { selectedCountry } = useUserStore();
  const { categories, events, fetchData, loading, error } = useEventStore((state) => ({
    categories: state.categories,
    events: state.events,
    fetchData: state.fetchData,
    loading: state.loading,
    error: state.error,
  }));
  const [isLoading, setIsLoading] = useState(true);
  const carouselEvents = events.ids.filter((eventId) => events.entities[eventId].isCampaign);
  const popularEvents = events.ids.filter((eventId) => events.entities[eventId].isPopular);
  const featuredEvents = events.ids.filter((eventId) => events.entities[eventId].isFeatured);
  const recentlyAddedEvents = events.ids.filter((eventId) => events.entities[eventId].isRecentlyAdded);
  const theatreEvents = events.ids.filter((eventId) => events.entities[eventId].categoryId === 101);
  const musicEvents = events.ids.filter((eventId) => events.entities[eventId].categoryId === 102);
  const cinemaEvents = events.ids.filter((eventId) => events.entities[eventId].categoryId === 111);
  const favouriteEvents = [201, 214, 204, 205, 211, 222, 216];
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (events.ids.length > 0) {
      setIsLoading(false)
    }
  }, [events]);

  useEffect(() => {
    if (carouselEvents?.length) {
      const urls = carouselEvents.map(id => ({ uri: events.entities[id]?.imageUrl }));
      FastImage.preload(urls);
    }
  }, [carouselEvents]);

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [selectedCountry, countries]);

  const SectionListHeader = useMemo(
    () => () => {
      return (
        <HomeHeader 
          selectedCountryName={selected?.name}
          onCountryPress={() => actionSheetRef.current?.show()}
          isLoading={isLoading}
        />
      );
    },
    [selected, isLoading],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ title, id }: { title: string; id: string }) => {
        return id === 'carousel' || id === 'banner' ? null : (
          <HomeSectionHeader id={id} title={title} isLoading={isLoading} />
        );
      },
    [isLoading],
  );

  const renderCarousel = useMemo(
    () => () => {
      return <HomeCarousel campaignEvents={carouselEvents} isLoading={isLoading} />;
    },
    [carouselEvents, isLoading],
  );

  const renderBanner = useMemo(
    () => () => {
      return <HomeBanner isLoading={isLoading}/>;
    },
    [isLoading],
  );

  const renderItem = useMemo(
    () =>
      ({ id, events }: { id: string; events: any }) => {
        return artSections.includes(id) ? (
          <HomeArtsSection sectionEvents={events} favorites={favouriteEvents} isLoading={isLoading} />
        ) : (
          <HomeSection sectionEvents={events} favorites={favouriteEvents} isLoading={isLoading} />
        );
      },
    [isLoading],
  );

  const SectionListFooter = useMemo(
    () => () => {
      return <Spacer spacing={112} />;
    },
    [],
  );

  const closeCountryModal = () => {
    actionSheetRef.current?.hide();
    setTimeout(() => setIsOpen(false), 1000);
  };

  const openCountryModal = () => {
    actionSheetRef.current?.show();
    setIsOpen(true);
  };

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
            { id: 'banner', title: '', data: [''] },
            { id: 'theatre', title: t('Theatre'), data: [''], events: theatreEvents },
            { id: 'music', title: t('Music'), data: [''], events: musicEvents },
            { id: 'cinema', title: t('Cinema'), data: [''], events: cinemaEvents },
          ]}
          renderItem={({ section: { events, id } }) =>
            id === 'carousel' ? renderCarousel() : id === 'banner' ? renderBanner() : renderItem({ id, events })
          }
          renderSectionHeader={({ section: { id, title } }) => renderSectionHeader({ title, id })}
          ListHeaderComponent={SectionListHeader}
          ListFooterComponent={SectionListFooter}
        />
      </View>
      <CountrySelectModal ref={actionSheetRef} onDismiss={closeCountryModal} isOpen={isOpen} />
    </SafeAreaView>
  );
};

export default HomeScreen;
