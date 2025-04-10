import React, { useState } from 'react';
import { Pressable, Dimensions, StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import Carousel from 'react-native-reanimated-carousel';
import AnimatedDotsCarousel from 'react-native-animated-dots-carousel';

import { useEventStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  campaignEvents: string[];
};

const HomeCarousel = (props: Props) => {
  const { campaignEvents } = props;
  const { events } = useEventStore((state) => ({
    events: state.events,
  }));

  const { width: screenWidth } = Dimensions.get('window');
  const [currentIndex, setCurrentIndex] = useState(0);

  const renderItem = ({ item }: { item: string }) => {
    const event = events.entities[item];

    return (
      <Pressable style={{ paddingHorizontal: 16 }}>
        <FastImage source={{ uri: event.imageUrl }} style={styles.image} />
      </Pressable>
    );
  };

  return (
    <>
      <Carousel
        data={campaignEvents}
        renderItem={renderItem}
        width={screenWidth}
        loop={true}
        autoPlay={true}
        autoPlayInterval={4000}
        containerStyle={{ maxHeight: 204 }}
        // onSnapToItem={(index) => setCurrentIndex(index)}
        onProgressChange={(_, offsetProgress) => {
          const index = Math.round(offsetProgress);
          if (index !== currentIndex) {
            setCurrentIndex(index);
          }
        }}
      />
      <Spacer spacing={8} />
      <View style={styles.dotsContainer}>
        <AnimatedDotsCarousel
          length={campaignEvents.length}
          currentIndex={currentIndex}
          maxIndicators={3}
          interpolateOpacityAndColor={true}
          activeIndicatorConfig={styles.activeDots}
          inactiveIndicatorConfig={styles.inactiveDots}
          decreasingDots={[
            {
              config: styles.mediumDots,
              quantity: 2,
            },
            {
              config: styles.smallDots,
              quantity: 1,
            },
          ]}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  image: {
    height: 204,
    borderRadius: 8,
    overflow: 'hidden',
  },
  dotsContainer: { alignItems: 'center' },
  activeDots: {
    color: Theme.colors.purple[500],
    margin: 3.33,
    opacity: 1,
    size: 6.66,
  },
  inactiveDots: {
    color: Theme.colors.grey[600],
    margin: 3.33,
    opacity: 1,
    size: 6.66,
  },
  mediumDots: { color: Theme.colors.grey[600], margin: 3.33, opacity: 1, size: 4.44 },
  smallDots: { color: Theme.colors.grey[600], margin: 3.33, opacity: 1, size: 2.22 },
});

export default HomeCarousel;
