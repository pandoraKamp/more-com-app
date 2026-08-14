import React, { useState } from 'react';
import { ActivityIndicator, Animated, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserStore } from '@store';
import useEventDetailsData from '../Home/hooks/useEventDetailsData';
import { useEventDetailsScroll } from './hooks/useEventDetailsScroll';
import { useEventDetailsBanner } from './hooks/useEventDetailsBanner';

import EventDetailsHeader from '../Home/components/EventDetailsHeader';
import BookingPanel from '../Home/components/BookingPanel';
import EventDetailsInfo from './components/EventDetailsInfo';
import EventDetailsButton from './components/EventDetailsButton';

import { Theme } from '@theme';
import { RESERVATION_ROUTES } from '../../constants/routes';

const HEADER_HEIGHT = 60;

const EventDetailsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: eventUrl } = useUserStore();
  const { loading, mappedContent } = useEventDetailsData();
  const [infoContentBottom, setInfoContentBottom] = useState(0);

  const { scrollRef, scrollY, bookingPanelY, showButton, setShowButton, handleScroll, scrollToBookingPanel } =
    useEventDetailsScroll();

  const { bannerImageUrl, bannerHeight, isDarkImage, statusBarBg } = useEventDetailsBanner(
    mappedContent?.bannerUrl ?? undefined,
    scrollY,
  );

  const onReservationCreated = (reservationId: string) => {
    navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, sourceStack: 'home' });
  };

  const handleButtonPress = () => {
    setShowButton(false);
    scrollToBookingPanel();
  };

  return (
    <View style={[styles.root, { paddingBottom: Platform.OS === 'android' ? 16 : insets.bottom }]}>
      <Animated.View
        style={[
          styles.statusBar,
          {
            height: insets.top,
            backgroundColor: statusBarBg,
          },
        ]}
        pointerEvents="none"
      />
      <EventDetailsHeader
        onBackPress={() => navigation.goBack()}
        scrollY={scrollY}
        threshold={bannerHeight}
        title={mappedContent?.title}
        isDarkImage={isDarkImage}
      />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Theme.colors.purple[500]} />
        </View>
      ) : (
        <>
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            <EventDetailsInfo
              bannerImageUrl={bannerImageUrl}
              bannerHeight={bannerHeight}
              bannerUrl={mappedContent?.bannerUrl ?? undefined}
              title={mappedContent?.title}
              subtitle={mappedContent?.subtitle}
              venueCity={mappedContent?.venueCity}
              venue={mappedContent?.playVenue}
              venueAddress={mappedContent?.venueAddress}
              multipleVenues={mappedContent?.multipleVenues}
              description={mappedContent?.description}
              onContentHeight={setInfoContentBottom}
            />
            <View style={{ height: Math.max(infoContentBottom - bannerHeight, 0) + 24 }} />
            <View
              onLayout={(e) => {
                bookingPanelY.current = e.nativeEvent.layout.y;
              }}
            >
              <BookingPanel
                key={eventUrl}
                url={eventUrl}
                scrollRef={scrollRef}
                panelY={bookingPanelY}
                headerOffset={insets.top + HEADER_HEIGHT}
                onReservationCreated={onReservationCreated}
              />
            </View>
          </ScrollView>
          {showButton && mappedContent?.buyButtonLabel && (
            <EventDetailsButton label={mappedContent.buyButtonLabel} onPress={handleButtonPress} />
          )}
        </>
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
