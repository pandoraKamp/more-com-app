import React from 'react';
import { StyleSheet, Text, Pressable, Image } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useT } from '@transifex/react';

import { useUserStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { CATEGORY_TILE_IMAGES, CATEGORY_TILE_TITLES, Category } from '../../constants/search';

type Props = {
  categoryId: Category;
  isLoading: boolean;
  onPress: () => void;
};

const CategoryChip = (props: Props) => {
  const { categoryId, isLoading, onPress } = props;
  const t = useT();
  const tileImage = CATEGORY_TILE_IMAGES[categoryId];
  const { fontScale } = useUserStore();

  const handlePress = () => onPress(categoryId);

  return isLoading ? (
    <SkeletonContent
      containerStyle={{ paddingLeft: 8, paddingBottom: 24 }}
      boneColor={Theme.colors.grey[600]}
      isLoading={true}
      layout={[{ key: 'chip', width: 77, height: 24, borderRadius: 4 }]}
    />
  ) : (
    <Pressable style={styles.container} onPress={handlePress}>
      <Image source={tileImage} style={{ width: 24 * fontScale, height: 24 * fontScale }} />
      <Spacer spacing={4} horizontal />
      <Text style={styles.title}>{t(CATEGORY_TILE_TITLES[categoryId])}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    paddingVertical: 4,
    paddingRight: 8,
    paddingLeft: 4,
    borderRadius: 8,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default CategoryChip;
