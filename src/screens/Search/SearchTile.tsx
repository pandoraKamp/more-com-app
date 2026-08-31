import React, { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Video, { ResizeMode } from 'react-native-video';
import FastImage from 'react-native-fast-image';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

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

  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && { opacity: 0.6 }]}
      onPress={onPress}
    >
      {tile?.videoUrl ? (
        <>
          {!videoReady && (
            <SkeletonContent
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'tile', width: tileWidth, height: 100, borderRadius: 8 }]}
              containerStyle={[styles.skeleton, { width: tileWidth }]}
            />
          )}
          <Video
            source={{ uri: tile?.videoUrl }}
            style={[styles.video, { width: tileWidth }, !videoReady && styles.hidden]}
            resizeMode={ResizeMode.COVER}
            repeat
            muted
            paused={false}
            playInBackground
            onReadyForDisplay={() => setVideoReady(true)}
          />
        </>
      ) : (
        <FastImage
          source={imageError ? placeholderImage : { uri: tile?.imageUrl }}
          style={[styles.video, { width: tileWidth }]}
          resizeMode={ResizeMode.COVER}
          onError={() => setImageError(true)}
        />
      )}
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
  skeleton: {
    height: 100,
    backgroundColor: '#2a2a2a',
    position: 'absolute',
  },
  hidden: {
    opacity: 0,
  },
});
