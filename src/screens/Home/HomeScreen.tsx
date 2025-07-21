import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, View, SectionList, StyleSheet, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useMutation } from '@tanstack/react-query';

import { fetchEventGroups, fetchHomeEvents, fetchKeywords } from '../../api/home';
import { useUserStore, useEventStore } from '@store';
import {
  mapCategoriesData,
  mapEventGroups,
  mapHomeEventData,
  mapKeywordsData,
  mapSubCategoriesData,
} from '../../mappings/getEvents';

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
import { EventGroupResponse, HomeEventEntity, KeywordResponse } from '../../types/events';

const HomeScreen = () => {
  const t = useT();
  const { selectedCountry } = useUserStore();
  const {
    favorites: favouriteEvents,
    homeEvents: events,
    keyWords,
    categories,
    events: eventGroups,
    setCategories,
    setSubCategories,
    setEvents,
    setTags,
    setHomeEvents,
    setKeywords,
  } = useEventStore();

  const { mutate: getHomeEvents, isLoading: loading } = useMutation({
    mutationFn: fetchHomeEvents,
    onSuccess: (result: HomeEventEntity[]) => {
      setHomeEvents(mapHomeEventData(result));
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });
  const { mutate: getHomeKeywords, isLoading: keywordsLoading } = useMutation({
    mutationFn: fetchKeywords,
    onSuccess: (result: KeywordResponse) => {
      setKeywords(mapKeywordsData(result));
    },
    onError: (err) => {
      console.log('usemutation', { err });
    },
  });
  const { mutate: getEventGroups, isLoading: categoriesLoading } = useMutation({
    mutationFn: fetchEventGroups,
    onSuccess: (result: EventGroupResponse) => {
      setEvents(mapEventGroups(result));
      setCategories(mapCategoriesData(result.categories, result.categoryRelations));
      setSubCategories(mapSubCategoriesData(result.categoryRelations));
      setTags(result.tags);
      console.log('groups successs');
    },
    onError: (err) => {
      console.log({ err });
    },
  });

  useEffect(() => {
    getHomeEvents();
  }, [selectedCountry]);

  useEffect(() => {
    if (categories.ids.length === 0) getEventGroups();
  }, [categories]);

  useEffect(() => {
    if (keyWords.ids.length === 0) getHomeKeywords();
  }, [selectedCountry]);

  const isLoading = useMemo(() => loading || eventGroups.ids.length === 0 || events.ids.length === 0, [events, loading, eventGroups]);
  const carouselEvents = events.ids.filter((eventId) => events.byId[eventId].isCarousel);
  const popularEvents = events.ids.filter((eventId) => events.byId[eventId].isPopular);
  const featuredEvents = events.ids.filter((eventId) => events.byId[eventId].isFeatured);
  const recentlyAddedEvents = events.ids.filter((eventId) => events.byId[eventId].isRecentlyAdded);
  const theatreEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 1);
  const musicEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 2);
  const cinemaEvents = events.ids.filter((eventId) => events.byId[eventId].categoryId === 6);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const [isOpen, setIsOpen] = useState(false);
  const tabBarHeight = useBottomTabBarHeight();
  
  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
  });

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [selectedCountry, countries]);

  const SectionListHeader = useMemo(
    () => () => {
      return (
        <HomeHeader selectedCountryName={selected?.name} onCountryPress={openCountryModal} isLoading={isLoading} />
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
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1 }}>
        <SectionList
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default HomeScreen;
