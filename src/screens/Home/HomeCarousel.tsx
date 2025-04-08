import React from 'react';
import { TouchableOpacity, Dimensions, StyleSheet } from 'react-native';
import FastImage from 'react-native-fast-image';
import Carousel from 'react-native-reanimated-carousel';

import { useEventStore } from '@store';
import Spacer from '@components/Spacer';

type Props = {
  campaignEvents: string[];
};

const HomeCarousel = (props: Props) => {
  const { campaignEvents } = props;
  const { events } = useEventStore((state) => ({
    events: state.events,
  }));

  const { width: screenWidth } = Dimensions.get('window');

  const renderItem = ({ item }: { item: string }) => {
    const event = events.entities[item];

    return (
      <TouchableOpacity style={{ paddingHorizontal: 16 }}>
        <FastImage source={{ uri: event.imageUrl }} style={styles.image} />
      </TouchableOpacity>
    );
  };

  return (
    <Carousel
      data={campaignEvents}
      renderItem={renderItem}
      width={screenWidth}
      loop={true}
      autoPlay={true}
      autoPlayInterval={4000}
      containerStyle={{ maxHeight: 204 }}
    />
  );
};

const styles = StyleSheet.create({
  image: {
    height: 204,
    borderRadius: 8,
    overflow: 'hidden',
  },
});

export default HomeCarousel;
