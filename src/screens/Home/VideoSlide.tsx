import React, { useCallback, useRef, useState } from 'react';
import { Platform, StyleSheet, Pressable, GestureResponderEvent, View } from 'react-native';
import { ResizeMode, Video, VideoRef, ViewType } from 'react-native-video';

import CarouselItemSkeleton from './CarouselItemSkeleton';

type VideoSlideProps = {
  source: ReturnType<typeof require>;
  isActive: boolean;
  isFocused: boolean;
  tileWidth: number;
  onEnd: () => void;
  // iOS only — Android tap is handled at the carousel level via GestureDetector
  onPress?: () => void;
  isTransitioning?: React.RefObject<boolean>;
};

const SWIPE_THRESHOLD = 8;

const VideoSlide = React.memo(({ source, isActive, isFocused, tileWidth, onEnd, onPress, isTransitioning }: VideoSlideProps) => {
  const videoRef = useRef<VideoRef>(null);
  const [ready, setReady] = useState(false);
  const pressStartX = useRef<number>(0);
  const didSwipe = useRef(false);

  const handleEnd = useCallback(() => {
    videoRef.current?.seek(0);
    onEnd();
  }, [onEnd]);

  const handlePressIn = useCallback((e: GestureResponderEvent) => {
    pressStartX.current = e.nativeEvent.pageX;
    didSwipe.current = false;
  }, []);

  const handlePressOut = useCallback((e: GestureResponderEvent) => {
    if (Math.abs(e.nativeEvent.pageX - pressStartX.current) > SWIPE_THRESHOLD) {
      didSwipe.current = true;
    }
  }, []);

  const handlePress = useCallback(() => {
    if (!didSwipe.current && !isTransitioning?.current) {
      onPress?.();
    }
  }, [onPress, isTransitioning]);

  const video = (
    <Video
      ref={videoRef}
      source={source}
      style={[styles.video, { width: tileWidth }]}
      resizeMode={ResizeMode.COVER}
      repeat={false}
      muted
      paused={!isActive || !isFocused}
      playInBackground={false}
      disableFocus
      viewType={Platform.OS === 'android' ? ViewType.TEXTURE : undefined}
      pointerEvents="none"
      onEnd={handleEnd}
      onReadyForDisplay={() => setReady(true)}
      onLoad={() => setReady(true)}
    />
  );

  if (Platform.OS === 'ios') {
    return (
      <Pressable
        style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && { opacity: 0.6 }]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
      >
        {video}
        {!ready && <CarouselItemSkeleton />}
      </Pressable>
    );
  }

  return (
    <View style={[styles.tile, { width: tileWidth }]}>
      {video}
      {!ready && <CarouselItemSkeleton />}
    </View>
  );
});

const styles = StyleSheet.create({
  tile: {
    aspectRatio: 16 / 9,
    borderRadius: 8,
    overflow: 'hidden',
    marginHorizontal: 16,
  },
  video: {
    aspectRatio: 16 / 9,
  },
});

export default VideoSlide;
