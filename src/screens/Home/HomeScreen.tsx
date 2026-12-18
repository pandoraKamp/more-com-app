import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  SectionList,
  StyleSheet,
  RefreshControl,
  Platform,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Dimensions,
} from 'react-native';
import { useT } from '@transifex/react';
import { BottomSheetRef } from '@components/BottomSheet';
import Toast from 'react-native-toast-message';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';

import { getFavourites } from '@api';
import { mapFavourites } from '../../mappings/getFavourites';
import { useUserStore, useEventStore, useAuthStore } from '@store';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import useRemoteConfig from '../../hooks/useRemoteConfig';

import HomeCarousel from './HomeCarousel';
import HomeSection from './HomeSection';
import HomeArtsSection from './HomeArtsSection';
import HomeBanner from './HomeBanner';
import CountrySelectModal from './CountrySelectModal';
import HomeHeader from './HomeHeader';
import HomeSectionHeader from './HomeSectionHeader';
import ErrorScreen from '@components/errorHandling/ErrorScreen';
import EmptyState from './EmptyState';
import LoginPrompt from './LoginPrompt';
import NearbyEventsWrapper from './NearbyEventsWrapper';
import Spacer from '@components/Spacer';
import SafeView from '@components/SafeView';
import HomeVideoCarousel from './HomeVideoCarousel';
import SportsBanner from './SportsBanner';
import AllwynBanner from './AllwynBanner';

import { artSections, getCountries } from '../../constants/home';

import { HomeToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { Theme } from '@theme';

const HomeScreen = () => {
  const t = useT();
  const sectionRef = useRef<SectionList<any>>(null);
  const actionSheetRef = useRef<BottomSheetRef>(null);
  const lottieRef = useRef<LottieView>(null);
  const favsRef = useRef<BottomSheetRef>(null);
  const { selectedCountry, isHuaweiDevice, user } = useUserStore();
  const [isCarouselVisible, setIsCarouselVisible] = useState(true);
  const { width: screenWidth } = Dimensions.get('window');
  const carouselHeight = (screenWidth - 32) / (16 / 9);
  const { top: safeAreaTop } = useSafeAreaInsets();
  const countries = useMemo(() => getCountries(t), [t]);

  // Allwyn banner on/off from Remote Config (allwyn_banner_enabled); re-read when new values are activated
  const { isInitialized: isRemoteConfigReady, configVersion, isAllwynBannerEnabled } = useRemoteConfig();
  const showAllwynBanner = useMemo(
    () => isAllwynBannerEnabled(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isRemoteConfigReady, configVersion, isAllwynBannerEnabled],
  );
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
    isRefetching,
    error,
    refetchAllData,
    setFavourites,
  } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const eventsById = events.byId as any;
  const popularEvents = useMemo(
    () => events.ids.filter((eventId) => eventsById[eventId]?.isPopular).slice(0, 20),
    [events.ids, eventsById],
  );
  const featuredEvents = useMemo(
    () => events.ids.filter((eventId) => eventsById[eventId]?.isFeatured),
    [events.ids, eventsById],
  );
  const recentlyAddedEvents = useMemo(
    () => events.ids.filter((eventId) => eventsById[eventId]?.isRecentlyAdded),
    [events.ids, eventsById],
  );
  const theatreEvents = useMemo(
    () => events.ids.filter((eventId) => eventsById[eventId]?.categoryId === 1 && eventsById[eventId]?.isPopular),
    [events.ids, eventsById],
  );
  const musicEvents = useMemo(
    () => events.ids.filter((eventId) => eventsById[eventId]?.categoryId === 2 && eventsById[eventId]?.isPopular),
    [events.ids, eventsById],
  );
  const sportsEvents = useMemo(
    () =>
      events.ids
        .filter((eventId) => eventsById[eventId]?.categoryId === 3 && eventsById[eventId]?.isPopular)
        .sort((a, b) => {
          const dateA = eventsById[a]?.dates?.[0] ?? '';
          const dateB = eventsById[b]?.dates?.[0] ?? '';
          return dateA.localeCompare(dateB);
        }),
    [events.ids, eventsById],
  );
  const cinemaEvents = useMemo(
    () => events.ids.filter((eventId) => eventsById[eventId]?.categoryId === 6 && eventsById[eventId]?.isPopular),
    [events.ids, eventsById],
  );
  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [selectedCountry, countries]);
  const { mutate: fetchFavourites } = useMutation({
    mutationFn: getFavourites,
    retry: 2,
    onSuccess: (favourites) => {
      const normalized = (mapFavourites(favourites) as { byId: any; ids: number[] } | undefined) ?? {
        byId: {},
        ids: favourites ?? [],
      };
      setFavourites(normalized);
    },
    onError: () => {},
  });

  useEffect(() => {
    if (isAuthenticated) {
      fetchFavourites();
    }
  }, [isAuthenticated, fetchFavourites]);

  const tabBarHeight = useBottomTabBarHeight();

  useEffect(() => {
    if (isAuthenticated) {
      favsRef?.current?.hide();
    }
  }, [isAuthenticated]);

  const onEndReached = () => lottieRef?.current?.play();

  // Track carousel visibility based on scroll position
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      // Carousel is visible if scroll offset is less than carousel height
      const visible = offsetY < carouselHeight;
      setIsCarouselVisible(visible);
    },
    [carouselHeight],
  );

  // iOS pull-to-refresh: trigger refresh when user releases after pulling down
  const handleScrollEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (Platform.OS === 'ios' && !isRefetching) {
        const offsetY = event.nativeEvent.contentOffset.y;
        // Trigger refresh if pulled down past threshold (negative offset)
        if (offsetY < -80) {
          refetchAllData();
        }
      }
    },
    [isRefetching, refetchAllData],
  );

  const showSkeleton =
    (isLoading || carouselEvents.ids.length === 0 || events.ids.length === 0) && eventGroups.ids.length === 0;

  const SectionListHeader = useMemo(
    () => () => {
      return <HomeHeader isLoading={showSkeleton} />;
    },
    [showSkeleton, user],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ title, id, categoryId, events }: { title: string; id: string; categoryId?: number; events: string[] }) => {
        {
          if (id === 'nearby') {
            return null;
          }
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
      return (
        <HomeCarousel campaignEvents={carouselEvents.ids} isLoading={showSkeleton} isVisible={isCarouselVisible} />
      );
    },
    [carouselEvents, showSkeleton, isCarouselVisible],
  );

  const renderVideoCarousel = useMemo(
    () => () => {
      return <HomeVideoCarousel isLoading={showSkeleton} isVisible={isCarouselVisible} />;
    },
    [showSkeleton, isCarouselVisible],
  );

  const renderBanner = () => <HomeBanner isLoading={showSkeleton} onCountryPress={openCountryModal} />;

  const renderSportsBanner = () => <SportsBanner isLoading={showSkeleton} />;

  const renderAllwynBanner = () => (
    <AllwynBanner
      isLoading={showSkeleton}
      onScrollLock={(locked) =>
        sectionRef.current?.getScrollResponder()?.getNativeScrollRef?.()?.setNativeProps({ scrollEnabled: !locked })
      }
    />
  );

  const renderItem = useMemo(
    () =>
      ({ id, events }: { id: string; events: any }) => {
        if (id === 'nearby') {
          return <NearbyEventsWrapper onPressHeart={onHeartPress} isLoading={showSkeleton} />;
        }
        return artSections.includes(id) ? (
          <HomeArtsSection
            sectionEvents={events}
            onPressHeart={onHeartPress}
            isLoading={showSkeleton}
            sectionName={id}
          />
        ) : (
          <HomeSection sectionEvents={events} onPressHeart={onHeartPress} isLoading={showSkeleton} sectionName={id} />
        );
      },
    [onHeartPress, showSkeleton, isAuthenticated],
  );

  const SectionListFooter = useMemo(
    () => () =>
      (
        <>
          <HomeBanner isLoading={showSkeleton} onCountryPress={openCountryModal} />
          <Spacer spacing={tabBarHeight + 74} />
        </>
      ),
    [showSkeleton],
  );

  const SectionListFooterForeign = useMemo(() => () => <Spacer spacing={tabBarHeight + 74} />, [tabBarHeight]);

  const foreignSections = useMemo(
    () => [
      { id: 'carousel', title: '', data: [''] },
      { id: 'events', title: t('Events'), data: [''], events: events.ids },
      { id: 'banner', title: '', data: [''] },
    ],
    [t, events.ids],
  );

  const closeCountryModal = () => {
    actionSheetRef.current?.hide();
  };

  // A failed refetch on a flaky network must not replace content the user is already looking at
  const hasContent = events.ids.length > 0 || carouselEvents.ids.length > 0;
  useEffect(() => {
    if (error && hasContent) {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const openCountryModal = () => {
    actionSheetRef.current?.show();
  };

  if (error && !hasContent) {
    return (
      <ErrorScreen
        title={t('Oops! Something went wrong while loading the app.')}
        subtitle={t('Try again in a few seconds or check your connection.')}
        label={t('Try again')}
        onPressTryAgain={refetchAllData}
      />
    );
  }

  if (!isLoading && events.ids.length === 0 && carouselEvents.ids.length === 0) {
    return <EmptyState onPressCountry={openCountryModal} selectedCountry={selected?.name} />;
  }

  return (
    <View style={styles.container}>
      <SafeView style={{ flex: 1 }}>
        {selectedCountry === 'GR' ? (
          <SectionList
            ref={sectionRef}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            sections={[
              { id: 'carousel', title: '', data: [''] },
              ...(showAllwynBanner ? [{ id: 'allwyn_banner', title: '', data: [''], events: [] }] : []),
              { id: 'popular', title: t('Popular'), data: [''], events: popularEvents },
              { id: 'video', title: '', data: [''], events: [] },
              { id: 'nearby', title: t('Near You'), data: [''], events: [] },
              { id: 'featured', title: t('Featured'), data: [''], events: featuredEvents },
              { id: 'recently_added', title: t('Recently added'), data: [''], events: recentlyAddedEvents },
              { id: 'theatre', title: t('Theatre'), data: [''], events: theatreEvents, categoryId: 'theater' },
              { id: 'music', title: t('Music'), data: [''], events: musicEvents, categoryId: 'music' },
              { id: 'sports', title: t('Sports'), data: [''], events: sportsEvents, categoryId: 'sports' },
              { id: 'sports_banner', title: '', data: [''], events: [] },
              { id: 'cinema', title: t('Cinema'), data: [''], events: cinemaEvents, categoryId: 'cinema' },
            ]}
            keyExtractor={(item, index) => `${item}-${index}`}
            renderItem={({ section: { events, id } }) =>
              id === 'carousel'
                ? renderCarousel()
                : id === 'video'
                ? renderVideoCarousel()
                : id === 'sports_banner'
                ? renderSportsBanner()
                : id === 'allwyn_banner'
                ? renderAllwynBanner()
                : renderItem({ id, events })
            }
            renderSectionHeader={({ section: { id, title, categoryId, events } }) =>
              renderSectionHeader({ title, id, categoryId, events })
            }
            ListHeaderComponent={SectionListHeader}
            ListFooterComponent={SectionListFooter}
            contentContainerStyle={{ flexGrow: 1 }}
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
            onEndReached={onEndReached}
            onEndReachedThreshold={0.25}
            onScrollEndDrag={handleScrollEndDrag}
            refreshControl={
              Platform.OS === 'android' ? (
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={refetchAllData}
                  colors={[Theme.colors.purple[500]]}
                  progressViewOffset={safeAreaTop + 48}
                />
              ) : undefined
            }
          />
        ) : (
          <SectionList
            ref={sectionRef}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            sections={foreignSections}
            keyExtractor={(item, index) => `${item}-${index}`}
            renderItem={({ section: { events, id } }) =>
              id === 'carousel' ? renderCarousel() : id === 'banner' ? renderBanner() : renderItem({ id, events })
            }
            renderSectionHeader={({ section: { id, title, categoryId, events } }) =>
              renderSectionHeader({ title, id, categoryId, events })
            }
            ListHeaderComponent={SectionListHeader}
            ListFooterComponent={SectionListFooterForeign}
            contentContainerStyle={{ flexGrow: 1 }}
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
            onScrollEndDrag={handleScrollEndDrag}
            refreshControl={
              Platform.OS === 'android' ? (
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={refetchAllData}
                  colors={[Theme.colors.purple[500]]}
                  progressViewOffset={safeAreaTop + 48}
                />
              ) : undefined
            }
          />
        )}
        <CountrySelectModal ref={actionSheetRef} onDismiss={closeCountryModal} />
        <LoginPrompt ref={favsRef} onDismiss={() => favsRef?.current?.hide()} />
      </SafeView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
});

export default HomeScreen;
