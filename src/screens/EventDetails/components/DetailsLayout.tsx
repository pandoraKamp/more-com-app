import React from 'react';
import { ScrollView, View } from 'react-native';

import BookingPanel from '@screens/Home/components/BookingPanel';
import EventDetailsButton from './EventDetailsButton';

export type DetailsLayoutProps = {
  scrollRef: React.RefObject<ScrollView | null>;
  handleScroll: (...args: any[]) => void;
  spacerHeight: number;
  bookingPanelY: React.RefObject<number>;
  headerOffset: number;
  eventUrl: string;
  onReservationCreated: (id: string) => void;
  showBookingPanel: boolean;
  showButton: boolean;
  buyButtonLabel: string | null;
  onButtonPress: () => void;
  children: React.ReactNode;
};

const DetailsLayout: React.FC<DetailsLayoutProps> = ({
  scrollRef,
  handleScroll,
  spacerHeight,
  bookingPanelY,
  headerOffset,
  eventUrl,
  onReservationCreated,
  showBookingPanel,
  showButton,
  buyButtonLabel,
  onButtonPress,
  children,
}) => (
  <>
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 172 }}
      showsVerticalScrollIndicator={false}
      bounces={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
    >
      {children}
      <View style={{ height: spacerHeight }} />
      {showBookingPanel && (
        <View onLayout={(e) => { bookingPanelY.current = e.nativeEvent.layout.y; }}>
          <BookingPanel
            key={eventUrl}
            url={eventUrl}
            scrollRef={scrollRef}
            panelY={bookingPanelY}
            headerOffset={headerOffset}
            onReservationCreated={onReservationCreated}
          />
        </View>
      )}
    </ScrollView>
    {showButton && !!buyButtonLabel && (
      <EventDetailsButton label={buyButtonLabel} onPress={onButtonPress} />
    )}
  </>
);

export default DetailsLayout;
