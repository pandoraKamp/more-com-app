import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SectionList as RNSectionList } from 'react-native';
import { View, SectionList, StyleSheet, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserStore, useEventStore, useAuthStore } from '@store';

import Spacer from '@components/Spacer';
import HomeCarousel from './HomeCarousel';
import HomeSection from './HomeSection';
import HomeArtsSection from './HomeArtsSection';
import HomeBanner from './HomeBanner';
import CountrySelectModal from './CountrySelectModal';
import HomeHeader from './HomeHeader';
import HomeSectionHeader from './HomeSectionHeader';
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { Theme } from '@theme';
import { artSections, countries } from '../../constants/home';
import LoginPrompt from './LoginPrompt';
import { useHeartToggle } from '../../hooks/useHeartToggle';

const HomeScreen = () => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const sectionRef = useRef<RNSectionList<any>>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const favsRef = useRef<ActionSheetRef>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { selectedCountry } = useUserStore();
  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
  });
  const {
    favourites: favouriteEvents,
    homeEvents: events,
    carouselEvents,
    loading: isLoading,
    error,
  } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const popularEvents = events.ids.filter((eventId) => events.byId[eventId].isPopular);
  const featuredEvents = events.ids.filter((eventId) => events.byId[eventId].isFeatured);
  const recentlyAddedEvents = events.ids.filter((eventId) => events.byId[eventId].isRecentlyAdded);
  const theatreEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 1);
  const musicEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 2);
  const cinemaEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 6);

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [selectedCountry, countries]);

  useEffect(() => {
    if (isAuthenticated) {
      favsRef?.current?.hide();
    }
  }, [isAuthenticated]);

  const SectionListHeader = useMemo(
    () => () => {
      return (
        <HomeHeader
          selectedCountryName={selected?.name || 'Greece'}
          onCountryPress={openCountryModal}
          isLoading={isLoading}
        />
      );
    },
    [selected, isLoading],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ title, id, categoryId, events }: { title: string; id: string; categoryId?: number; events: string[] }) => {
        {
          if (events?.length === 0 && !isLoading) return null;
          return id === 'carousel' || id === 'banner' ? null : (
            <HomeSectionHeader id={id} title={title} isLoading={isLoading} categoryId={categoryId} />
          );
        }
      },
    [isLoading],
  );

  const renderCarousel = useMemo(
    () => () => {
      return <HomeCarousel campaignEvents={carouselEvents.ids} isLoading={isLoading} />;
    },
    [carouselEvents, isLoading],
  );

  const renderBanner = () => <HomeBanner isLoading={isLoading} />;

  const renderItem = useMemo(
    () =>
      ({ id, events }: { id: string; events: any }) => {
        return artSections.includes(id) ? (
          <HomeArtsSection sectionEvents={events} onPressHeart={onHeartPress} isLoading={isLoading} />
        ) : (
          <HomeSection sectionEvents={events} onPressHeart={onHeartPress} isLoading={isLoading} />
        );
      },
    [isLoading, recentlyAddedEvents, featuredEvents, popularEvents, favouriteEvents],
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

  if (error) {
    return <ErrorScreen onPressTryAgain={() => {}} />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={{ flex: 1 }}>
        <SectionList
          ref={sectionRef}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          sections={[
            { id: 'carousel', title: '', data: [''] },
            { id: 'popular', title: t('Popular'), data: [''], events: popularEvents },
            { id: 'featured', title: t('Featured'), data: [''], events: featuredEvents },
            { id: 'recently_added', title: t('Recently Added'), data: [''], events: recentlyAddedEvents },
            { id: 'banner', title: '', data: [''] },
            { id: 'theatre', title: t('Theatre'), data: [''], events: theatreEvents, categoryId: 'theater' },
            { id: 'music', title: t('Music'), data: [''], events: musicEvents, categoryId: 'music' },
            { id: 'cinema', title: t('Cinema'), data: [''], events: cinemaEvents, categoryId: 'cinema' },
          ]}
          renderItem={({ section: { events, id } }) =>
            id === 'carousel' ? renderCarousel() : id === 'banner' ? renderBanner() : renderItem({ id, events })
          }
          renderSectionHeader={({ section: { id, title, categoryId, events } }) =>
            renderSectionHeader({ title, id, categoryId, events })
          }
          ListHeaderComponent={SectionListHeader}
          ListFooterComponent={SectionListFooter}
        />
      </View>
      <CountrySelectModal ref={actionSheetRef} onDismiss={closeCountryModal} isOpen={isOpen} />
      <LoginPrompt ref={favsRef} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default HomeScreen;
