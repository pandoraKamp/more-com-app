import React, { useCallback, useRef, useState, useEffect } from 'react';
import { useWindowDimensions, StyleSheet, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { useIsFocused } from '@react-navigation/native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import CarouselDots from '@components/CarouselDots';
import CarouselItem from './CarouselItem';
import CarouselItemSkeleton from './CarouselItemSkeleton';
import { logBannerView, logBannerClick } from '../../helpers/analyticsHelper';

type Props = {
  campaignEvents: string[];
  isLoading: boolean;
  isVisible?: boolean;
};

const SECTION_NAME = 'carousel';

const HomeCarousel = (props: Props) => {
  const carouselRef = useRef(null);
  const { campaignEvents, isLoading, isVisible = true } = props;
  const { carouselEvents: events } = useEventStore((state) => ({
    carouselEvents: state.carouselEvents,
  }));
  const { width: screenWidth } = useWindowDimensions();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  // Use ref to track loaded images for stable callback (prevents infinite loop in onLoadEnd)
  const loadedImagesRef = useRef<Set<string>>(new Set());
  const skeletonItems = ['skeleton-1', 'skeleton-2', 'skeleton-3'];
  const { selectedLanguage, selectedCountry } = useUserStore();
  const data = isLoading ? skeletonItems : campaignEvents;
  const [isDragging, setIsDragging] = useState(false);
  const isFocused = useIsFocused();
  const viewedIndicesRef = useRef<Set<number>>(new Set());

  // Track banner view when carousel slide becomes visible
  useEffect(() => {
    const currentEventId = campaignEvents[currentIndex];
    const isImageLoaded = loadedImages.has(currentEventId);

    // Only log when carousel is visible in viewport, image is loaded, and not already viewed
    if (
      isVisible &&
      isFocused &&
      !isLoading &&
      campaignEvents.length > 0 &&
      currentIndex >= 0 &&
      currentIndex < campaignEvents.length &&
      isImageLoaded &&
      !viewedIndicesRef.current.has(currentIndex)
    ) {
      viewedIndicesRef.current.add(currentIndex);
      const currentEvent = (events.byId as any)[currentEventId];
      const eventTitle = currentEvent?.name || '';
      logBannerView(eventTitle, SECTION_NAME, currentIndex);
    }
  }, [currentIndex, isLoading, campaignEvents, events.byId, isFocused, isVisible, loadedImages]);

  const handleBannerClick = useCallback(
    (eventTitle: string, url: string) => {
      logBannerClick(eventTitle, SECTION_NAME, url);
    },
    [],
  );

  const handleProgressChange = useCallback(
    (_offset: number, absoluteProgress: number) => {
      const rawIndex = Math.round(absoluteProgress);
      // Wrap index to handle looping carousel
      const index = campaignEvents.length > 0 ? rawIndex % campaignEvents.length : 0;
      setCurrentIndex((prev) => (prev !== index ? index : prev));
    },
    [campaignEvents.length],
  );

  const renderItem = useCallback(
    ({ item }: { item: string }) => {
      const event = (events.byId as any)[item];
      const uri = event?.imageUrl;
      const code = event?.code;
      const eventTitle = event?.name || '';
      const url = `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
        event?.redirectUrl
      }`;

      const isImageLoaded = loadedImages.has(item);

      const handleImageLoad = () => {
        // Use ref to check if already loaded (prevents infinite loop)
        // The ref check is stable and doesn't cause re-renders
        if (!loadedImagesRef.current.has(item)) {
          loadedImagesRef.current.add(item);
          setLoadedImages((prev) => new Set(prev).add(item));
        }
      };

      return (
        <CarouselItem
          uri={uri}
          code={code}
          isImageLoaded={isImageLoaded}
          onLoad={handleImageLoad}
          url={url}
          eventTitle={eventTitle}
          isCarouselDragging={isDragging}
          onBannerClick={handleBannerClick}
        />
      );
    },
    [events, loadedImages, selectedLanguage, selectedCountry, isDragging, handleBannerClick],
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
        height={(screenWidth - 32) / (16 / 9)}
        loop={true}
        enabled={data.length > 1}
        autoPlay={isFocused && !isLoading && data.length > 1}
        autoPlayInterval={4000}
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
        onConfigurePanGesture={(g) => g.activeOffsetX([-10, 10]).failOffsetY([-5, 5])}
      />
      <Spacer spacing={8} />
      <CarouselDots length={isLoading ? 0 : data.length} currentIndex={currentIndex} />
      <Spacer spacing={16} />
    </>
  );
};

const styles = StyleSheet.create({});

export default HomeCarousel;
