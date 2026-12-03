import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { useWindowDimensions, Platform, View } from 'react-native';
import Carousel, { ICarouselInstance } from 'react-native-reanimated-carousel';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';
import { logBannerClick } from '../../helpers/analyticsHelper';

import Spacer from '@components/Spacer';
import CarouselDots from '@components/CarouselDots';
import VideoSlide from './VideoSlide';
import useRemoteConfig from '../../hooks/useRemoteConfig';

import { COMMON_ROUTES, SEARCH_ROUTES } from '../../constants/routes';
import { VODAFONE_URL } from '../../constants/home';

const VIDEO_CAROUSEL_SECTION_NAME = 'video_carousel';

const HomeCarousel = (props) => {
  const carouselRef = useRef<ICarouselInstance>(null);
  const navigation = useNavigation();
  const { isLoading } = props;
  const { width: screenWidth } = useWindowDimensions();
  const setSelectedCategory = useEventStore()?.setSelectedCategory;
  const [currentIndex, setCurrentIndex] = useState(-1);
  const isFocused = useIsFocused();
  const setCurrentUrl = useUserStore((state) => state.setCurrentUrl);
  const selectedCountry = useUserStore((state) => state.selectedCountry.toLowerCase());
  const selectedLanguage = useUserStore((state) => state.selectedLanguage?.code.toLowerCase());
  const { isInitialized: isRemoteConfigReady, configVersion, isVodafoneBannerEnabled } = useRemoteConfig();
  // Re-read after the first fetch and after every real-time update, so the banner can be
  // switched off from the console while the app is open
  const showVodafoneBanner = useMemo(
    () => isVodafoneBannerEnabled(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isRemoteConfigReady, configVersion, isVodafoneBannerEnabled],
  );

  const handleNavigateToCategory = useCallback((categoryId: string) => {
    navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
    setSelectedCategory(categoryId);
  }, []);

  const handleVodafonePress = () => {
    const url = `${Config.MINI_SITE_URL}/${selectedCountry}-${selectedLanguage}${VODAFONE_URL}`;
    logBannerClick('Vodafone 1+1', VIDEO_CAROUSEL_SECTION_NAME, url);
    setCurrentUrl(url);
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
  };

  const video_data = useMemo(
    () =>
      (selectedLanguage === 'el'
        ? [
            {
              id: 'vodafone_el',
              videoUrl: require('../../../assets/videos/vodafone-1plus1-gr.mp4'),
              onPress: handleVodafonePress,
            },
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
              id: 'vodafone_en',
              videoUrl: require('../../../assets/videos/vodafone-1plus1-en.mp4'),
              onPress: handleVodafonePress,
            },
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
          ]
      ).filter((video) => showVodafoneBanner || !video.id.startsWith('vodafone')),
    [selectedLanguage, showVodafoneBanner],
  );

  const video_ids = useMemo(() => video_data.map((video) => video.id), [video_data]);
  const carouselKey = video_ids.join('|');

  const currentIndexRef = useRef(0);
  const isTransitioning = useRef(false);

  // The slide list changed while mounted (e.g. a slide switched off from Remote Config):
  // the carousel is remounted via its key, so restart from the first slide
  const isFirstSlideList = useRef(true);
  useEffect(() => {
    if (isFirstSlideList.current) {
      isFirstSlideList.current = false;
      return;
    }
    currentIndexRef.current = 0;
    isTransitioning.current = false;
    setCurrentIndex(0);
  }, [carouselKey]);

  const handleCarouselPress = useCallback(() => {
    if (isTransitioning.current) return;
    const video = video_data[currentIndexRef.current];
    video?.onPress?.();
  }, [video_data]);

  const tapGesture = useMemo(() => Gesture.Tap().onEnd(() => runOnJS(handleCarouselPress)()), [handleCarouselPress]);

  // Trigger a paused→playing transition for the first slide on Android
  useEffect(() => {
    const id = setTimeout(() => setCurrentIndex(0), 0);
    return () => clearTimeout(id);
  }, []);

  const handleProgressChange = useCallback(
    (_: number, absoluteIndex: number) => {
      const snapped = Math.round(absoluteIndex) % video_ids.length;
      const isSettled = Math.abs(absoluteIndex - Math.round(absoluteIndex)) < 0.01;
      if (snapped !== currentIndexRef.current) {
        currentIndexRef.current = snapped;
        setCurrentIndex(snapped);
      }
      if (isSettled) {
        isTransitioning.current = false;
      }
    },
    [video_ids.length],
  );

  const handleVideoEnd = useCallback((itemIndex: number) => {
    if (itemIndex === currentIndexRef.current && !isTransitioning.current) {
      isTransitioning.current = true;
      carouselRef.current?.next();
    }
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: string; index: number }) => {
      const video = video_data.find((v) => v.id === item);
      return (
        <VideoSlide
          source={video?.videoUrl}
          isActive={index === currentIndex}
          isFocused={isFocused}
          tileWidth={screenWidth - 32}
          onEnd={() => handleVideoEnd(index)}
          onPress={video?.onPress}
          isTransitioning={isTransitioning}
        />
      );
    },
    [currentIndex, isFocused, video_data],
  );

  if (isLoading) return null;

  return (
    <>
      <GestureDetector gesture={Platform.OS === 'android' ? tapGesture : Gesture.Tap()}>
        <View collapsable={false}>
          <Carousel
            key={carouselKey}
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
            onConfigurePanGesture={(g) => g.activeOffsetX([-10, 10]).failOffsetY([-5, 5])}
          />
        </View>
      </GestureDetector>
      <Spacer spacing={8} />
      <CarouselDots length={isLoading ? 0 : video_ids.length} currentIndex={currentIndex} />
      <Spacer spacing={8} />
    </>
  );
};

export default HomeCarousel;
