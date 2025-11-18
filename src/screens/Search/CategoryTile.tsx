import React from 'react';
import { useT } from '@transifex/react';
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_TILE_IMAGES, CATEGORY_TILE_TITLES } from '../../constants/search';
import { Theme } from '@theme';

const screenWidth = Dimensions.get('window').width;

const propsAreEqual = (prev, next) => prev.categoryId === next.categoryId;

const CategoryTile = React.memo(({ categoryId, onPress }: { categoryId: string; onPress: () => void }) => {
  const t = useT();
  const tileImage = CATEGORY_TILE_IMAGES[categoryId];
  const handlePress = () => onPress(categoryId);

  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { maxWidth: screenWidth / 2 - 16 - 4 }, pressed && { opacity: 0.6 }]}
      onPress={handlePress}
    >
      <View style={styles.row}>
        <Text style={styles.tileTitle} numberOfLines={2}>{t(CATEGORY_TILE_TITLES[categoryId])}</Text>
        <Image source={tileImage} style={{ width: 49, height: 48 }} />
      </View>
    </Pressable>
  );
}, propsAreEqual);

export default CategoryTile;

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tileTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    maxWidth: 96,
  },
  tileSubtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.purple[500],
  },
});
