import React, { useCallback, useRef, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import AnimatedDotsCarousel from 'react-native-animated-dots-carousel';
import { useIsFocused } from '@react-navigation/native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import CarouselItem from './CarouselItem';
import CarouselItemSkeleton from './CarouselItemSkeleton';

import { Theme } from '@theme';

type Props = {
  campaignEvents: string[];
  isLoading: boolean;
};

const HomeCarousel = (props: Props) => {
  const carouselRef = useRef(null);
  const { campaignEvents, isLoading } = props;
  const { carouselEvents: events } = useEventStore((state) => ({
    carouselEvents: state.carouselEvents,
  }));
  const { width: screenWidth } = Dimensions.get('window');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const skeletonItems = ['skeleton-1', 'skeleton-2', 'skeleton-3'];
  const { selectedLanguage, selectedCountry } = useUserStore();
  const data = isLoading ? skeletonItems : campaignEvents;
  const [isDragging, setIsDragging] = useState(false);
  const isFocused = useIsFocused();

  const handleProgressChange = useCallback((_offset: number, absoluteProgress: number) => {
    const index = Math.round(absoluteProgress);
    setCurrentIndex((prev) => (prev !== index ? index : prev));
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: string }) => {
      const event = events.byId[item];
      const uri = event?.imageUrl;
      const url = `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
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

      return (
        <CarouselItem
          uri={uri}
          isImageLoaded={isImageLoaded}
          onLoad={handleImageLoad}
          url={url}
          isCarouselDragging={isDragging}
        />
      );
    },
    [events, loadedImages, isLoading, selectedLanguage, selectedCountry, isDragging],
  );

  if (events.ids.length === 0 && !isLoading) return null;

  return (
    <>
      {isLoading ? <CarouselItemSkeleton /> : null}
      <Carousel
        ref={carouselRef}
        data={data}
        renderItem={renderItem}
        width={screenWidth}
        loop={true}
        enabled={data.length > 1}
        autoPlay={isFocused && !isLoading && data.length > 1}
        autoPlayInterval={4000}
        containerStyle={{ maxHeight: 204 }}
        onScrollStart={() => setIsDragging(true)}
        onScrollEnd={() => setIsDragging(false)}
        onProgressChange={handleProgressChange}
        mode="parallax"
        modeConfig={{
          parallaxScrollingScale: 1,
          parallaxScrollingOffset: 0,
        }}
        pagingEnabled={true}
        withAnimation={{
          type: 'timing',
          config: {
            duration: 300,
          },
        }}
      />
      <Spacer spacing={8} />
      {events.ids.length > 1 ? (
        <View style={styles.dotsContainer}>
          <AnimatedDotsCarousel
            length={isLoading ? 0 : data.length}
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
      ) : null}
      <Spacer spacing={24} />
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
