import React from 'react';
import { ScrollView, View } from 'react-native';

import EventDetailsButton from './EventDetailsButton';

export type DetailsLayoutProps = {
  scrollRef: React.RefObject<ScrollView | null>;
  handleScroll: (...args: any[]) => void;
  spacerHeight: number;
  headerOffset: number;
  buyButtonLabel: string | null;
  onButtonPress: () => void;
  buyLoading?: boolean;
  children: React.ReactNode;
};

const DetailsLayout: React.FC<DetailsLayoutProps> = ({
  scrollRef,
  handleScroll,
  spacerHeight,
  buyButtonLabel,
  onButtonPress,
  buyLoading,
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
    {buyButtonLabel ? <EventDetailsButton label={buyButtonLabel} onPress={onButtonPress} loading={buyLoading} /> : null}
  </>
);

export default DetailsLayout;
