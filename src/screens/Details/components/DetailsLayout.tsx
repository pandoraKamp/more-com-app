import React from 'react';
import { ScrollView, View } from 'react-native';

import EventDetailsButton from './EventDetailsButton';
import type { MappedEventDate } from '../../../types/eventDetails';

export type DetailsLayoutProps = {
  scrollRef: React.RefObject<ScrollView | null>;
  handleScroll: (...args: any[]) => void;
  spacerHeight: number;
  headerOffset: number;
  buyButtonLabel: string | null;
  onButtonPress: () => void;
  buyLoading?: boolean;
  /** Dates for the buy button; omit to use the event group's dates from the store. */
  buyDates?: MappedEventDate[];
  children: React.ReactNode;
};

const DetailsLayout: React.FC<DetailsLayoutProps> = ({
  scrollRef,
  handleScroll,
  spacerHeight,
  buyButtonLabel,
  onButtonPress,
  buyLoading,
  buyDates,
  children,
}) => (
  <>
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: buyButtonLabel ? 172 : 0 }}
      showsVerticalScrollIndicator={false}
      bounces={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
    >
      {children}
      <View style={{ height: spacerHeight }} />
    </ScrollView>
    {buyButtonLabel ? <EventDetailsButton label={buyButtonLabel} onPress={onButtonPress} loading={buyLoading} dates={buyDates} /> : null}
  </>
);

export default DetailsLayout;
