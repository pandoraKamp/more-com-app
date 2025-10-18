import React, { useEffect, useMemo, useRef } from 'react';
import type { SectionList as RNSectionList } from 'react-native';
import { View, SectionList, StyleSheet, Image, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { useUserStore, useEventStore, useAuthStore } from '@store';
import { useFavourites } from '../../hooks/useFavourites';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import Spacer from '@components/Spacer';
import HomeCarousel from './HomeCarousel';
import HomeSection from './HomeSection';
import HomeArtsSection from './HomeArtsSection';
import HomeBanner from './HomeBanner';
import CountrySelectModal from './CountrySelectModal';
import HomeHeader from './HomeHeader';
import HomeSectionHeader from './HomeSectionHeader';
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { artSections, getCountries } from '../../constants/home';
import LoginPrompt from './LoginPrompt';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import EmptyState from './EmptyState';
import { getToastConfig } from '@components/toasts/toastConfig';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

import { HomeToastTypes } from '../../constants/toast';
import { Theme } from '@theme';

const homepage_gradient = require('../../../assets/images/Gradients_homepage.png');

const HomeScreen = () => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const sectionRef = useRef<RNSectionList<any>>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const favsRef = useRef<ActionSheetRef>(null);
  const { selectedCountry, isHuaweiDevice } = useUserStore();
  const countries = useMemo(() => getCountries(t), [t]);
  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const {
    homeEvents: events,
    events: eventGroups,
    carouselEvents,
    loading: isLoading,
    error,
    refetchAllData,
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
  const toastConfig = getToastConfig(t);
  const {} = useFavourites({ autoLoad: true });
  const tabBarHeight = useBottomTabBarHeight();

  useEffect(() => {
    if (isAuthenticated) {
      favsRef?.current?.hide();
    }
  }, [isAuthenticated]);

  const showSkeleton = isLoading && (events.ids.length === 0 || eventGroups.ids.length === 0);

  const SectionListHeader = useMemo(
    () => () => {
      return <HomeHeader isLoading={showSkeleton} />;
    },
    [selected, showSkeleton],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ title, id, categoryId, events }: { title: string; id: string; categoryId?: number; events: string[] }) => {
        {
          if (events?.length === 0 && !showSkeleton) return null;
          return id === 'carousel' || id === 'banner' ? null : (
            <HomeSectionHeader id={id} title={title} isLoading={showSkeleton} categoryId={categoryId} />
          );
        }
      },
    [showSkeleton],
  );

  const renderCarousel = useMemo(
    () => () => {
      return <HomeCarousel campaignEvents={carouselEvents.ids} isLoading={showSkeleton} />;
    },
    [carouselEvents, showSkeleton],
  );

  const renderBanner = () => <HomeBanner isLoading={showSkeleton} onCountryPress={openCountryModal} />;

  const renderItem = useMemo(
    () =>
      ({ id, events }: { id: string; events: any }) => {
        return artSections.includes(id) ? (
          <HomeArtsSection sectionEvents={events} onPressHeart={onHeartPress} isLoading={showSkeleton} />
        ) : (
          <HomeSection sectionEvents={events} onPressHeart={onHeartPress} isLoading={showSkeleton} />
        );
      },
    [onHeartPress, showSkeleton, isAuthenticated],
  );

  const SectionListFooter = useMemo(
    () => () => {
      return <Spacer spacing={tabBarHeight + 74} />;
    },
    [tabBarHeight],
  );

  const closeCountryModal = () => {
    actionSheetRef.current?.hide();
  };

  const openCountryModal = () => {
    actionSheetRef.current?.show();
  };

  if (error) {
    return <ErrorScreen onPressTryAgain={refetchAllData} />;
  }

  if (!isLoading && events.ids.length === 0 && carouselEvents.ids.length === 0) {
    return <EmptyState onPressCountry={openCountryModal} selectedCountry={selected?.name} />;
  }

  return (
    <View style={styles.container}>
      <Image source={homepage_gradient} style={styles.image} resizeMode="contain" />
      <View style={{ flex: 1 }}>
        {selectedCountry === 'GR' ? (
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
            keyExtractor={(item, index) => `${item}-${index}`}
            renderItem={({ section: { events, id } }) =>
              id === 'carousel' ? renderCarousel() : id === 'banner' ? renderBanner() : renderItem({ id, events })
            }
            renderSectionHeader={({ section: { id, title, categoryId, events } }) =>
              renderSectionHeader({ title, id, categoryId, events })
            }
            ListHeaderComponent={SectionListHeader}
            ListFooterComponent={SectionListFooter}
            removeClippedSubviews={false}
            maxToRenderPerBatch={20}
            windowSize={25}
            initialNumToRender={20}
            onContentSizeChange={() => {
              // Force layout recalculation when content size changes
              sectionRef.current?.flashScrollIndicators();
            }}
            onLayout={() => {
              // Force re-render on Huawei after layout
              if (isHuaweiDevice && !isLoading) {
                setTimeout(() => sectionRef.current?.flashScrollIndicators(), 50);
              }
            }}
          />
        ) : (
          <SectionList
            ref={sectionRef}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            sections={[
              { id: 'carousel', title: '', data: [''] },
              { id: 'events', title: t('Events'), data: [''], events: events.ids },
              { id: 'banner', title: '', data: [''] },
            ]}
            keyExtractor={(item, index) => `${item}-${index}`}
            renderItem={({ section: { events, id } }) =>
              id === 'carousel' ? renderCarousel() : id === 'banner' ? renderBanner() : renderItem({ id, events })
            }
            renderSectionHeader={({ section: { id, title, categoryId, events } }) =>
              renderSectionHeader({ title, id, categoryId, events })
            }
            ListHeaderComponent={SectionListHeader}
            ListFooterComponent={SectionListFooter}
            removeClippedSubviews={isHuaweiDevice ? false : false}
            maxToRenderPerBatch={isHuaweiDevice ? 10 : 2}
            windowSize={isHuaweiDevice ? 21 : 5}
            initialNumToRender={isHuaweiDevice ? 10 : 5}
            onContentSizeChange={() => {
              // Force layout recalculation when content size changes
              sectionRef.current?.flashScrollIndicators();
            }}
            onLayout={() => {
              // Force re-render on Huawei after layout
              if (isHuaweiDevice && !isLoading) {
                setTimeout(() => sectionRef.current?.flashScrollIndicators(), 50);
              }
            }}
          />
        )}
        <CountrySelectModal ref={actionSheetRef} onDismiss={closeCountryModal} />
        <LoginPrompt ref={favsRef} onDismiss={() => favsRef?.current?.hide()} />
        <Toast config={toastConfig} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  image: {
    width: 1215,
    height: 1079,
    top: Platform.OS === 'android' ? -750 : -700,
    left: -550,
    position: 'absolute',
  },
});

export default HomeScreen;
