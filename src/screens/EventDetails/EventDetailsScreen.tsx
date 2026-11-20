import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';

import { useEventDetailsStore, useUserStore, useReservationStore } from '@store';
import useEventStore from '../../store/useEventsStore';
import useEventDetailsData from '../Home/hooks/useEventDetailsData';
import useArtistDetailsData from './hooks/useArtistDetailsData';
import { useEventDetailsScroll } from './hooks/useEventDetailsScroll';
import { useEventDetailsBanner } from './hooks/useEventDetailsBanner';
import { useEventFavourite } from './hooks/useEventFavourite';

import EventDetailsHeader from '../Home/components/EventDetailsHeader';
import EventDetailsInfo from './components/EventDetailsInfo';
import ArtistDetailsInfo from './components/ArtistDetailsInfo';
import DetailsLayout from './components/DetailsLayout';
import EventDetailsSkeleton from './components/EventDetailsSkeleton';
import LoginPrompt from '@screens/Home/LoginPrompt';
import { BottomSheetRef } from '@components/BottomSheet';

import { Theme } from '@theme';
import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../constants/routes';

const HEADER_HEIGHT = 60;

const EventDetailsScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: eventUrl } = useUserStore();
  const { selectedEntityType = 'event', selectedArtistNodeId } = useEventStore();
  const dates = useEventDetailsStore((state) => state.dates);
  // An artist opened from an event's ArtistSection is passed via route params, so the
  // shared store (still describing the event underneath) is left untouched.
  const routeArtistNodeId: number | undefined = route?.params?.artistNodeId;
  const isArtist = !!routeArtistNodeId || selectedEntityType === 'artist';
  const artistNodeId = routeArtistNodeId ?? selectedArtistNodeId;

  const { loading: eventLoading, mappedContent } = useEventDetailsData({ enabled: !routeArtistNodeId });

  const favouritesLoginRef = useRef<BottomSheetRef>(null);
  const {
    eventId,
    isFavorite,
    isPending: favoritePending,
    toggleFavorite,
  } = useEventFavourite({ onAuthRequired: () => favouritesLoginRef.current?.show() });
  // Only events can be favourited, and only when they're in the loaded events list.
  const canFavorite = !isArtist && eventId != null;
  const media = useEventDetailsStore((s) => s.media);
  const { loading: artistLoading, artist, eventGroups } = useArtistDetailsData(isArtist ? artistNodeId : null);

  const setActivatedCoupon = useReservationStore((s) => s.setActivatedCoupon);
  useEffect(
    () => () => {
      // Don't clear the coupon of the event this artist screen was pushed on top of.
      if (routeArtistNodeId) return;
      const url = Config.BASE_URL_HOME_API as string;
      setActivatedCoupon(null);
      for (const name of ['ActivatedCoupon', 'ActivatedCouponCategory', 'ActivatedMemberEmail']) {
        CookieManager.clearByName(url, name);
      }
    },
    [routeArtistNodeId, setActivatedCoupon],
  );

  const [infoContentBottom, setInfoContentBottom] = useState(0);

  const { scrollRef, scrollY, handleScroll } = useEventDetailsScroll(insets.top + HEADER_HEIGHT);

  const bannerSourceUrl = isArtist ? artist?.profileImg ?? undefined : mappedContent?.bannerUrl ?? undefined;

  const { bannerImageUrl, bannerHeight, isDarkImage, statusBarBg } = useEventDetailsBanner(bannerSourceUrl, scrollY);

  const onReservationCreated = (reservationId: string) =>
    navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, sourceStack: 'home' });

  const handleButtonPress = () =>
    dates.length > 1
      ? navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES)
      : navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: dates[0] });

  const loading = isArtist ? artistLoading : eventLoading;
  const headerTitle = isArtist ? artist?.title : mappedContent?.title;
  const spacerHeight = Math.max(infoContentBottom - bannerHeight, 0) + 24;
  const headerOffset = insets.top + HEADER_HEIGHT;

  // Entity-specific config
  const buyButtonLabel = isArtist
    ? eventGroups.length > 0
      ? 'Buy Tickets'
      : null
    : mappedContent?.buyButtonLabel ?? null;

  return (
    <View style={[styles.root, { paddingBottom: Platform.OS === 'android' ? 16 : insets.bottom }]}>
      <Animated.View
        style={[styles.statusBar, { height: insets.top, backgroundColor: statusBarBg }]}
        pointerEvents="none"
      />
      {loading ? (
        <EventDetailsSkeleton />
      ) : (
        <>
          <EventDetailsHeader
            onBackPress={() => navigation.goBack()}
            scrollY={scrollY}
            threshold={bannerHeight}
            title={headerTitle}
            isDarkImage={isDarkImage}
            isFavorite={isFavorite}
            favoriteDisabled={favoritePending}
            onFavoritePress={canFavorite ? toggleFavorite : undefined}
          />
          <DetailsLayout
            scrollRef={scrollRef}
            handleScroll={handleScroll}
            spacerHeight={spacerHeight}
            headerOffset={headerOffset}
            eventUrl={eventUrl}
            onReservationCreated={onReservationCreated}
            buyButtonLabel={buyButtonLabel}
            onButtonPress={handleButtonPress}
          >
            {isArtist ? (
              artist && (
                <ArtistDetailsInfo
                  artist={artist}
                  eventGroups={eventGroups}
                  bannerImageUrl={bannerImageUrl}
                  bannerHeight={bannerHeight}
                  onContentHeight={setInfoContentBottom}
                />
              )
            ) : (
              <EventDetailsInfo
                bannerImageUrl={bannerImageUrl ?? undefined}
                bannerHeight={bannerHeight}
                bannerUrl={mappedContent?.bannerUrl ?? undefined}
                title={mappedContent?.title}
                subtitle={mappedContent?.subtitle}
                venueCity={mappedContent?.venueCity}
                venue={mappedContent?.playVenue}
                venueAddress={mappedContent?.venueAddress ?? undefined}
                multipleVenues={mappedContent?.multipleVenues}
                description={mappedContent?.description}
                isMovie={mappedContent?.documentType?.toLowerCase().includes('movie')}
                trailerUrl={
                  (media?.videos.find((v) => v.title.toLowerCase().includes('official trailer')) ?? media?.videos[0])
                    ?.url
                }
                onContentHeight={setInfoContentBottom}
              />
            )}
          </DetailsLayout>
        </>
      )}
      <LoginPrompt ref={favouritesLoginRef} onDismiss={() => favouritesLoginRef.current?.hide()} />
    </View>
  );
};

const styles = StyleSheet.create({
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 99 },
  root: { flex: 1, backgroundColor: Theme.colors.white },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 172 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

export default EventDetailsScreen;
