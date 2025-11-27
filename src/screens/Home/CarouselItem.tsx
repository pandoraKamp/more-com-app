import { memo } from 'react';
import { StyleSheet } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';
import { Pressable } from 'react-native-gesture-handler';

import CarouselItemSkeleton from './CarouselItemSkeleton';
import { useUserStore } from '@store';

const CarouselItem = memo(
  ({
    uri,
    url,
    isImageLoaded,
    isCarouselDragging,
    onLoad,
  }: {
    uri: string | undefined;
    url: string;
    isImageLoaded: boolean;
    isCarouselDragging: boolean;
    onLoad: () => void;
  }) => {
    const navigation = useNavigation();
    const { setCurrentUrl } = useUserStore();

    const handleOnPress = () => {
      if (isCarouselDragging) return;
      setCurrentUrl(url);
      navigation.navigate('EventDetails');
    };

    return (
      <Pressable style={styles.container} onPress={handleOnPress}>
        {!isImageLoaded && <CarouselItemSkeleton />}
        <FastImage
          source={{ uri, cache: FastImage.cacheControl.immutable }}
          style={styles.image}
          onLoadEnd={onLoad}
          resizeMode={FastImage.resizeMode.cover}
        />
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  image: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
  },
});

export default CarouselItem;
