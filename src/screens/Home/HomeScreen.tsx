import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SectionList as RNSectionList } from 'react-native';
import { SafeAreaView, View, SectionList, StyleSheet, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useMutation } from '@tanstack/react-query';

import { fetchHomeEvents, fetchKeywords } from '../../api/home';
import { useUserStore, useEventStore } from '@store';
import { mapHomeEventData, mapKeywordsData } from '../../mappings/getEvents';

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
import { HomeEventEntity, KeywordResponse } from '../../types/events';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const HomeScreen = () => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const sectionRef = useRef<RNSectionList<any>>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const [isOpen, setIsOpen] = useState(false);
  const tabBarHeight = useBottomTabBarHeight();
  const { selectedCountry, selectedLanguage } = useUserStore();
  const { favorites: favouriteEvents, homeEvents: events, keyWords, setHomeEvents, setKeywords } = useEventStore();
  const carouselEvents = events.ids.filter((eventId) => events.byId[eventId].isCarousel);
  const popularEvents = events.ids.filter((eventId) => events.byId[eventId].isPopular);
  const featuredEvents = events.ids.filter((eventId) => events.byId[eventId].isFeatured);
  const recentlyAddedEvents = events.ids.filter((eventId) => events.byId[eventId].isRecentlyAdded);
  const theatreEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 1);
  const musicEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 2);
  const cinemaEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 6);

  const { mutate: getHomeEvents, isLoading: loading } = useMutation({
    mutationFn: fetchHomeEvents,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
      console.log('home events successs');
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });
  const { mutate: getHomeKeywords, isLoading: keywordsLoading } = useMutation({
    mutationFn: fetchKeywords,
    onSuccess: (result: KeywordResponse) => {
      setKeywords(mapKeywordsData(result));
      console.log('keywords successs');
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
  });

  useEffect(() => {
    if (events.ids.length === 0) getHomeEvents();
  }, [events, selectedLanguage]);

  useEffect(() => {
    if (keyWords.ids.length === 0) getHomeKeywords();
  }, [selectedCountry, selectedLanguage]);

  const isLoading = useMemo(
    () => keywordsLoading || loading || events.ids.length === 0,
    [keywordsLoading, events, loading],
  );

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [selectedCountry, countries]);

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
      ({ title, id, categoryId }: { title: string; id: string; categoryId?: number }) => {
        return id === 'carousel' || id === 'banner' ? null : (
          <HomeSectionHeader id={id} title={title} isLoading={isLoading} categoryId={categoryId} />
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
      return <HomeBanner isLoading={isLoading} />;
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
          renderSectionHeader={({ section: { id, title, categoryId } }) =>
            renderSectionHeader({ title, id, categoryId })
          }
          ListHeaderComponent={SectionListHeader}
          ListFooterComponent={SectionListFooter}
        />
      </View>
      <CountrySelectModal ref={actionSheetRef} onDismiss={closeCountryModal} isOpen={isOpen} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default HomeScreen;
