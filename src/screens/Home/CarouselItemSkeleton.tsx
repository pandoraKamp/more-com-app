import { Theme } from '@theme';
import { memo } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

const CarouselItemSkeleton = memo(() => {
  const { width: screenWidth } = Dimensions.get('window');

  return (
    <SkeletonContent
      isLoading={true}
      boneColor={Theme.colors.grey[600]}
      layout={[{ key: 'carousel', width: screenWidth - 32, height: (screenWidth - 32) / (16 / 9), borderRadius: 8 }]}
      containerStyle={[StyleSheet.absoluteFillObject, { alignItems: 'center' }]}
    />
  );
});

export default CarouselItemSkeleton;
