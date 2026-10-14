import React, { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Video, { ResizeMode, ViewType } from 'react-native-video';
import FastImage from 'react-native-fast-image';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { SearchTileEntity } from '../../types/events';
import { Theme } from '@theme';

type SearchTileProps = {
  tile: SearchTileEntity;
  onPress: () => void;
};

const placeholderImage = require('../../../assets/images/placeholder.png');

const propsAreEqual = (prev: SearchTileProps, next: SearchTileProps) => prev.tile.id === next.tile.id;

const SearchTile = React.memo(({ tile, onPress }: SearchTileProps) => {
  const screenWidth = useWindowDimensions().width;
  const tileWidth = (screenWidth - 32 - 8) / 2;
  const [imageError, setImageError] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [focused, setFocused] = useState(true);

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  const tapGesture = Gesture.Tap().runOnJS(true).onEnd(() => {
    onPress();
  });

  const content = (
    <>
      {tile?.videoUrl ? (
        <>
          <Video
            source={{ uri: tile?.videoUrl }}
            style={[styles.video, { width: tileWidth }]}
            resizeMode={ResizeMode.COVER}
            repeat
            muted
            paused={!focused}
            disableFocus
            viewType={Platform.OS === 'android' ? ViewType.TEXTURE : undefined}
            onReadyForDisplay={() => setVideoReady(true)}
            onLoad={() => setVideoReady(true)}
          />
          {!videoReady && (
            <>
              <FastImage
                source={{ uri: tile?.imageUrl }}
                style={[styles.overlay, { width: tileWidth }]}
                resizeMode={FastImage.resizeMode.cover}
                onLoad={() => setImageLoaded(true)}
              />
              {!imageLoaded && (
                <SkeletonContent
                  isLoading={true}
                  boneColor={Theme.colors.grey[600]}
                  layout={[{ key: 'tile', width: tileWidth, height: 100, borderRadius: 8 }]}
                  containerStyle={{ ...styles.skeleton, width: tileWidth }}
                />
              )}
            </>
          )}
        </>
      ) : (
        <FastImage
          source={imageError ? placeholderImage : { uri: tile?.imageUrl }}
          style={[styles.video, { width: tileWidth }]}
          resizeMode={FastImage.resizeMode.cover}
          onError={() => setImageError(true)}
        />
      )}
    </>
  );

  if (Platform.OS === 'android') {
    return (
      <GestureDetector gesture={tapGesture}>
        <View collapsable={false} style={[styles.tile, { width: tileWidth }]}>
          {content}
        </View>
      </GestureDetector>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && { opacity: 0.6 }]}
      onPress={onPress}
    >
      {content}
    </Pressable>
  );
}, propsAreEqual);

export default SearchTile;

const styles = StyleSheet.create({
  tile: {
    height: 100,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
  },
  video: {
    height: 100,
  },
  overlay: {
    height: 100,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  skeleton: {
    height: 100,
    backgroundColor: '#2a2a2a',
    position: 'absolute',
  },
});
