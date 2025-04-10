import React, { useRef, useState } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import Carousel from 'react-native-reanimated-carousel';
import AnimatedDotsCarousel from 'react-native-animated-dots-carousel';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useEventStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  campaignEvents: string[];
  isLoading: boolean;
};

const HomeCarousel = (props: Props) => {
  const { campaignEvents, isLoading } = props;
  const { events } = useEventStore((state) => ({
    events: state.events,
  }));

  const { width: screenWidth } = Dimensions.get('window');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const skeletonItems = ['skeleton-1', 'skeleton-2', 'skeleton-3'];

  const renderItem = ({ item }: { item: string }) => {
    const event = events.entities[item];
    const uri = event?.imageUrl;

    const isImageLoaded = loadedImages.has(item);
    const opacity = useRef(new Animated.Value(0)).current;

    const handleImageLoad = () => {
      if (!isImageLoaded) {
        setLoadedImages((prev) => {
          const newSet = new Set(prev);
          newSet.add(item);
          return newSet;
        });

        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }
    };

    return (
      <View style={{ paddingHorizontal: 16 }}>
        <View style={styles.imageWrapper}>
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            useNativeDriver={false}
            layout={[{ key: 'carousel', width: screenWidth - 32, height: 204, borderRadius: 8 }]}
            containerStyle={StyleSheet.absoluteFillObject}
          />
          <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: isImageLoaded ? opacity : 0 }]}>
            <FastImage source={{ uri }} style={styles.image} onLoadEnd={handleImageLoad} />
          </Animated.View>
        </View>
      </View>
    );
  };

  return (
    <>
      <Carousel
        data={isLoading ? skeletonItems : campaignEvents}
        renderItem={renderItem}
        width={screenWidth}
        loop={true}
        autoPlay={true}
        autoPlayInterval={4000}
        containerStyle={{ maxHeight: 204 }}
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
  imageWrapper: {
    height: 204,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
});

export default HomeCarousel;
