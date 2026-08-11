import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserStore } from '@store';
import useEventDetailsData from '../Home/hooks/useEventDetailsData';

import EventDetailsHeader from '../Home/components/EventDetailsHeader';
import BookingPanel from '../Home/components/BookingPanel';
import EventDetailsInfo from './components/EventDetailsInfo';
import EventDetailsButton from './components/EventDetailsButton';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { RESERVATION_ROUTES } from '../../constants/routes';

const HEADER_HEIGHT = 60;

const EventDetailsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { currentUrl: eventUrl } = useUserStore();
  const scrollRef = useRef<ScrollView>(null);
  const bookingPanelY = useRef(0);
  const { loading, mappedContent } = useEventDetailsData();
  const [showButton, setShowButton] = useState(true);

  const onReservationCreated = (reservationId: string) => {
    navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId, sourceStack: 'home' });
  };

  const handleButtonPress = () => {
    setShowButton(false);
    scrollRef.current?.scrollTo({ y: bookingPanelY.current, animated: true });
  };

  const handleScroll = (e: any) => {
    const scrollY = e.nativeEvent.contentOffset.y;
    setShowButton(scrollY <= bookingPanelY.current - 16 );
  };

  return (
    <View
      style={[styles.root, { paddingBottom: Platform.OS === 'android' ? 16 : insets.bottom, paddingTop: insets.top }]}
    >
      <EventDetailsHeader onBackPress={() => navigation.goBack()} />
      <View style={[styles.safeAreaCover, { height: insets.top }]} />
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
              bannerUrl={mappedContent?.bannerUrl ?? undefined}
              title={mappedContent?.title}
              subtitle={mappedContent?.subtitle}
              venueCity={mappedContent?.venueCity}
              multipleVenues={mappedContent?.multipleVenues}
              description={mappedContent?.description}
            />
            <Spacer spacing={24} />
            <View onLayout={(e) => { bookingPanelY.current = e.nativeEvent.layout.y; }}>
              <BookingPanel
                url={eventUrl}
                scrollRef={scrollRef}
                panelY={bookingPanelY}
                headerOffset={insets.top + HEADER_HEIGHT}
                onReservationCreated={onReservationCreated}
              />
            </View>
          </ScrollView>
          {showButton && mappedContent?.buyButtonLabel && (
            <EventDetailsButton
              label={mappedContent.buyButtonLabel}
              onPress={handleButtonPress}
            />
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.white },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  safeAreaCover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    backgroundColor: Theme.colors.white,
  },
});

export default EventDetailsScreen;
