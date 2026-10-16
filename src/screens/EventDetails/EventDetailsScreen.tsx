import React, { useState } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventDetailsStore, useUserStore } from '@store';
import useEventStore from '../../store/useEventsStore';
import useEventDetailsData from '../Home/hooks/useEventDetailsData';
import useArtistDetailsData from './hooks/useArtistDetailsData';
import { useEventDetailsScroll } from './hooks/useEventDetailsScroll';
import { useEventDetailsBanner } from './hooks/useEventDetailsBanner';

import EventDetailsHeader from '../Home/components/EventDetailsHeader';
import EventDetailsInfo from './components/EventDetailsInfo';
import ArtistDetailsInfo from './components/ArtistDetailsInfo';
import DetailsLayout from './components/DetailsLayout';

import { Theme } from '@theme';
import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import type { MappedEventDate } from '../../api/getEventDetails';

const HEADER_HEIGHT = 60;

const EventDetailsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: eventUrl } = useUserStore();
  const { selectedEntityType = 'event', selectedArtistNodeId } = useEventStore();
  const isArtist = selectedEntityType === 'artist';

  const { loading: eventLoading, mappedContent } = useEventDetailsData();
  const media = useEventDetailsStore((s) => s.media);
  const { loading: artistLoading, artist, eventGroups } = useArtistDetailsData(isArtist ? selectedArtistNodeId : null);

  const [infoContentBottom, setInfoContentBottom] = useState(0);

  const { scrollRef, scrollY, bookingPanelY, showButton, handleScroll } =
    useEventDetailsScroll(insets.top + HEADER_HEIGHT);

  const bannerSourceUrl = isArtist ? artist?.profileImg ?? undefined : mappedContent?.bannerUrl ?? undefined;

  const { bannerImageUrl, bannerHeight, isDarkImage, statusBarBg } = useEventDetailsBanner(bannerSourceUrl, scrollY);

  const onReservationCreated = (reservationId: string) =>
    navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, sourceStack: 'home' });

  const onDateSelected = (date: MappedEventDate) =>
    navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date });

  const handleButtonPress = () =>
    navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES);

  const loading = isArtist ? artistLoading : eventLoading;
  const headerTitle = isArtist ? artist?.title : mappedContent?.title;
  const spacerHeight = Math.max(infoContentBottom - bannerHeight, 0) + 24;
  const headerOffset = insets.top + HEADER_HEIGHT;

  // Entity-specific config
  const showBookingPanel = isArtist ? eventGroups.length > 0 : true;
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
      <EventDetailsHeader
        onBackPress={() => navigation.goBack()}
        scrollY={scrollY}
        threshold={bannerHeight}
        title={headerTitle}
        isDarkImage={isDarkImage}
      />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Theme.colors.purple[500]} />
        </View>
      ) : (
        <DetailsLayout
          scrollRef={scrollRef}
          handleScroll={handleScroll}
          spacerHeight={spacerHeight}
          bookingPanelY={bookingPanelY}
          headerOffset={headerOffset}
          eventUrl={eventUrl}
          onReservationCreated={onReservationCreated}
          onDateSelected={onDateSelected}
          showBookingPanel={showBookingPanel}
          showButton={showButton}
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
                (media?.videos.find((v) => v.title.toLowerCase().includes('official trailer')) ??
                  media?.videos[0])?.url
              }
              onContentHeight={setInfoContentBottom}
            />
          )}
        </DetailsLayout>
      )}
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
