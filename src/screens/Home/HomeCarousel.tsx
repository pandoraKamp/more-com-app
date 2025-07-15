import React, { useCallback, useRef, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import AnimatedDotsCarousel from 'react-native-animated-dots-carousel';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import CarouselItem from './CarouselItem';
import CarouselItemSkeleton from './CarouselItemSkeleton';

import { Theme } from '@theme';
import { useSharedValue } from 'react-native-reanimated';

type Props = {
  campaignEvents: string[];
  isLoading: boolean;
};

const HomeCarousel = (props: Props) => {
  const carouselRef = useRef(null);
  const { campaignEvents, isLoading } = props;
  const { homeEvents: events } = useEventStore((state) => ({
    homeEvents: state.homeEvents,
  }));
  const { width: screenWidth } = Dimensions.get('window');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const skeletonItems = ['skeleton-1', 'skeleton-2', 'skeleton-3'];
  const { selectedLanguage, selectedCountry } = useUserStore();

  const renderItem = useCallback(
    ({ item }: { item: string }) => {
      const event = events.byId[item];
      const uri = event?.imageUrl;
      const url = `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
        event?.redirectUrl
      }`;

      const isImageLoaded = loadedImages.has(item);

      const handleImageLoad = () => {
        if (!isImageLoaded) {
          setLoadedImages((prev) => {
            const newSet = new Set(prev);
            newSet.add(item);
            return newSet;
          });
        }
      };

      return <CarouselItem uri={uri} isImageLoaded={isImageLoaded} onLoad={handleImageLoad} url={url} />;
    },
    [events, loadedImages, isLoading, selectedLanguage, selectedCountry],
  );

  return (
    <>
      {isLoading ? <CarouselItemSkeleton /> : null}
      <Carousel
        ref={carouselRef}
        keyExtractor={(item: string) => item}
        data={isLoading ? skeletonItems : campaignEvents}
        renderItem={renderItem}
        width={screenWidth}
        loop={true}
        autoPlay={true}
        autoPlayInterval={4000}
        containerStyle={{ maxHeight: 204 }}
        onProgressChange={(_offsetProgress: number, absoluteProgress: number) => {
          const current = carouselRef.current?.getCurrentIndex() || 0;
          setCurrentIndex((prevIndex) => {
            return current !== prevIndex ? current : prevIndex;
          });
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
