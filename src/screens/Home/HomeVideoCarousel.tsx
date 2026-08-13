import React, { useCallback, useRef, useState, useEffect, useMemo } from 'react';
import { useWindowDimensions, StyleSheet, View, Pressable } from 'react-native';
import Carousel, { ICarouselInstance } from 'react-native-reanimated-carousel';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { ResizeMode, Video } from 'react-native-video';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import CarouselDots from '@components/CarouselDots';

import { SEARCH_ROUTES } from '../../constants/routes';

const HomeCarousel = (props) => {
  const carouselRef = useRef<ICarouselInstance>(null);
  const navigation = useNavigation();
  const { isLoading } = props;
  const { width: screenWidth } = useWindowDimensions();
  const setSelectedCategory = useEventStore()?.setSelectedCategory;
  const selectedLanguage = useUserStore((state) => state.selectedLanguage);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playKeys, setPlayKeys] = useState<number[]>([0, 0]);
  const isFocused = useIsFocused();

  useEffect(() => {
    setPlayKeys((prev) => prev.map((k, i) => (i === currentIndex ? k + 1 : k)));
  }, [currentIndex]);

  const handleNavigateToCategory = useCallback((categoryId: string) => {
    navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
    setSelectedCategory(categoryId);
  }, []);

  const video_data = useMemo(
    () =>
      selectedLanguage?.code === 'el'
        ? [
            {
              id: 'sports_el',
              videoUrl: require('../../../assets/videos/sports_el.mp4'),
              onPress: () => handleNavigateToCategory('sports'),
            },
            {
              id: 'map_el',
              videoUrl: require('../../../assets/videos/map_el.mp4'),
              onPress: () => navigation.navigate(SEARCH_ROUTES.MAP_SCREEN),
            },
          ]
        : [
            {
              id: 'sports_en',
              videoUrl: require('../../../assets/videos/sports_en.mp4'),
              onPress: () => handleNavigateToCategory('sports'),
            },
            {
              id: 'map_en',
              videoUrl: require('../../../assets/videos/map_en.mp4'),
              onPress: () => navigation.navigate(SEARCH_ROUTES.MAP_SCREEN),
            },
          ],
    [selectedLanguage],
  );

  const video_ids = useMemo(() => video_data.map((video) => video.id), [video_data]);

  const currentIndexRef = useRef(0);

  const handleProgressChange = useCallback(
    (_: number, absoluteIndex: number) => {
      const snapped = Math.round(absoluteIndex) % video_ids.length;
      if (snapped !== currentIndexRef.current) {
        currentIndexRef.current = snapped;
        setCurrentIndex(snapped);
      }
    },
    [video_ids.length],
  );

  const handleVideoEnd = useCallback((itemIndex: number) => {
    if (itemIndex === currentIndexRef.current) {
      carouselRef.current?.next();
    }
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: string; index: number }) => {
      const tileWidth = screenWidth - 32;
      const video = video_data.find((v) => v.id === item);
      const isActive = index === currentIndex;
      const isPaused = !isFocused || !isActive;
      return (
        <Pressable
          style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && { opacity: 0.6 }]}
          onPress={video?.onPress}
        >
          <Video
            key={playKeys[index]}
            source={video?.videoUrl}
            style={[styles.video, { width: tileWidth }]}
            resizeMode={ResizeMode.COVER}
            repeat={false}
            muted
            paused={isPaused}
            playInBackground
            onEnd={() => handleVideoEnd(index)}
          />
        </Pressable>
      );
    },
    [currentIndex, isFocused, playKeys],
  );

  if (isLoading) return null;

  return (
    <>
      <Carousel
        ref={carouselRef}
        data={video_ids}
        renderItem={renderItem}
        width={screenWidth}
        height={(screenWidth - 32) / (16 / 9)}
        loop={true}
        enabled={video_ids.length > 1}
        autoPlay={false}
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
      <CarouselDots length={isLoading ? 0 : video_ids.length} currentIndex={currentIndex} />
      <Spacer spacing={16} />
    </>
  );
};

const styles = StyleSheet.create({
  tile: {
    height: 204,
    borderRadius: 8,
    overflow: 'hidden',
    marginHorizontal: 16,
  },
  video: {
    height: 204,
  },
});

export default HomeCarousel;
