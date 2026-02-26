import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import FastImage from 'react-native-fast-image';

import { SearchTileEntity } from '../../types/events';

type SearchTileProps = {
  tile: SearchTileEntity;
  onPress: () => void;
};

const propsAreEqual = (prev: SearchTileProps, next: SearchTileProps) => prev.tile.id === next.tile.id;

const SearchTile = React.memo(({ tile, onPress }: SearchTileProps) => {
  const screenWidth = useWindowDimensions().width;
  const tileWidth = (screenWidth - 32 - 8) / 2;
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && { opacity: 0.6 }]}
      onPress={onPress}
    >
      <FastImage
        source={{ uri: tile.imageUrl, priority: FastImage.priority.high }}
        style={styles.image}
        resizeMode={FastImage.resizeMode.cover}
      />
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
  image: {
    height: 100,
  },
});
