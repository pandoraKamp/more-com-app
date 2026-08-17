import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, Pressable } from 'react-native';
import { ResizeMode, Video, VideoRef } from 'react-native-video';

import CarouselItemSkeleton from './CarouselItemSkeleton';

type VideoSlideProps = {
  source: ReturnType<typeof require>;
  isActive: boolean;
  isFocused: boolean;
  tileWidth: number;
  onPress: () => void;
  onEnd: () => void;
};

const VideoSlide = React.memo(({ source, isActive, isFocused, tileWidth, onPress, onEnd }: VideoSlideProps) => {
  const videoRef = useRef<VideoRef>(null);
  const [ready, setReady] = useState(false);

  const handleEnd = useCallback(() => {
    videoRef.current?.seek(0);
    onEnd();
  }, [onEnd]);

  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && { opacity: 0.6 }]}
      onPress={onPress}
    >
      <Video
        ref={videoRef}
        source={source}
        style={[styles.video, { width: tileWidth }]}
        resizeMode={ResizeMode.COVER}
        repeat={false}
        muted
        paused={!isActive || !isFocused}
        playInBackground={false}
        onEnd={handleEnd}
        onReadyForDisplay={() => setReady(true)}
      />
      {!ready && (
       <CarouselItemSkeleton />
      )}
    </Pressable>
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
