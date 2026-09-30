import React from 'react';
import { ScrollView, View } from 'react-native';

import EventDatesPanel from '@screens/NativeBooking/EventDatesPanel';
import EventDetailsButton from './EventDetailsButton';
import type { MappedEventDate } from '../../../api/getEventDetails';

export type DetailsLayoutProps = {
  scrollRef: React.RefObject<ScrollView | null>;
  handleScroll: (...args: any[]) => void;
  spacerHeight: number;
  bookingPanelY: React.RefObject<number>;
  headerOffset: number;
  /** @deprecated Kept for API compat; no longer used now that booking is native. */
  eventUrl: string;
  /** @deprecated Kept for API compat; reservation is now navigated from EventDatesPanel. */
  onReservationCreated: (id: string) => void;
  showBookingPanel: boolean;
  showButton: boolean;
  buyButtonLabel: string | null;
  onButtonPress: () => void;
  onDateSelected: (date: MappedEventDate) => void;
  children: React.ReactNode;
};

const DetailsLayout: React.FC<DetailsLayoutProps> = ({
  scrollRef,
  handleScroll,
  spacerHeight,
  bookingPanelY,
  showBookingPanel,
  showButton,
  buyButtonLabel,
  onButtonPress,
  onDateSelected,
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
          <EventDatesPanel onDateSelected={onDateSelected} />
        </View>
      )}
    </ScrollView>
    {showButton && !!buyButtonLabel && (
      <EventDetailsButton label={buyButtonLabel} onPress={onButtonPress} />
    )}
  </>
);

export default DetailsLayout;
