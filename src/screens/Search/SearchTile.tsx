import React from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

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
      <Image source={{ uri: tile.imageUrl }} style={styles.image} resizeMode="cover" />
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
